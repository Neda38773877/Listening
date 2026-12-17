import { db } from './db.js';
import { notifyOnce } from './push.js';
import { localParts, parseHM } from './util.js';

const WINDOW_MIN = 45; // if the server was briefly down, still send within 45 min of the chosen time, never later

/**
 * One scheduler tick. Safe to run as often as you like: every send is guarded by
 * the notif_log primary key, so a user gets at most one daily nudge per question day.
 */
export async function tick(now = new Date()) {
  const users = db.prepare(`
    SELECT u.id, u.tz, u.notify_time, c.id AS cid, c.tz AS ctz
    FROM users u JOIN couples c ON c.id = u.couple_id
    WHERE u.notify_enabled = 1`).all();
  let sent = 0;
  for (const u of users) {
    const target = parseHM(u.notify_time);
    if (target == null) continue;
    const mine = localParts(now, u.tz);
    const diff = mine.minutes - target;
    if (diff < 0 || diff >= WINDOW_MIN) continue;
    const qdate = localParts(now, u.ctz).ymd;
    // No pressure: nothing if they already answered or skipped today …
    const done = db.prepare('SELECT 1 FROM answers WHERE couple_id=? AND user_id=? AND qdate=?').get(u.cid, u.id, qdate);
    if (done) continue;
    // … and nothing extra if their partner's answer already pinged them today.
    const pinged = db.prepare("SELECT 1 FROM notif_log WHERE user_id=? AND kind='partner' AND day_key=?").get(u.id, qdate);
    if (pinged) continue;
    if (await notifyOnce(u.id, 'daily', qdate, Number(qdate.slice(-2)))) sent++;
  }
  return sent;
}

export function startScheduler() {
  const run = () => tick().catch((e) => console.error('scheduler', e));
  const t = setInterval(run, 30_000);
  t.unref();
  run();
  return t;
}
