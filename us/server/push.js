import { createRequire } from 'node:module';
const webpush = createRequire(import.meta.url)('web-push');
import crypto from 'node:crypto';
import { db } from './db.js';

// ---- VAPID keys: generated once, kept in the database (or taken from env) ----
function loadVapid() {
  if (process.env.VAPID_PUBLIC_KEY && process.env.VAPID_PRIVATE_KEY)
    return { publicKey: process.env.VAPID_PUBLIC_KEY, privateKey: process.env.VAPID_PRIVATE_KEY };
  const row = db.prepare("SELECT value FROM settings WHERE key='vapid'").get();
  if (row) return JSON.parse(row.value);
  const keys = webpush.generateVAPIDKeys();
  db.prepare("INSERT INTO settings(key,value) VALUES('vapid',?)").run(JSON.stringify(keys));
  return keys;
}
const vapid = loadVapid();
export const VAPID_PUBLIC_KEY = vapid.publicKey;
webpush.setVapidDetails(process.env.VAPID_SUBJECT || 'mailto:admin@example.com', vapid.publicKey, vapid.privateKey);

// Transport is swappable (tests, PUSH_DISABLED=1 for local dev).
let transport = (sub, payload) => webpush.sendNotification(sub, payload, { TTL: 60 * 60 * 12, urgency: 'normal' });
if (process.env.PUSH_DISABLED === '1') transport = async () => {};
export function setTransport(fn) { transport = fn; }

// ---- Notification copy, written natively per language ----
const TITLE = 'Us ♡';
const COPY = {
  en: {
    daily: ['Your daily question is waiting for you ❤️', 'A little moment for the two of you.'],
    partner: 'Your partner has answered today’s question. Waiting for you!',
    revealTitle: 'You have a new moment to share ❤️',
    reveal: 'Today’s answers are ready. Discover what is in each other’s hearts.',
  },
  fa: {
    daily: ['سؤال امروزت منتظرته ❤️', 'یک لحظه‌ی کوچک برای شما دو نفر.'],
    partner: 'عشقت به سؤال امروز جواب داده. منتظر توئه!',
    revealTitle: 'یک لحظه‌ی تازه برای به‌اشتراک‌گذاشتن دارید ❤️',
    reveal: 'پاسخ‌های امروز آماده‌اند. ببینید در دل هم چه می‌گذرد.',
  },
  sr: {
    daily: ['Tvoje dnevno pitanje te čeka ❤️', 'Mali trenutak za vas dvoje.'],
    partner: 'Osoba koju voliš je odgovorila na današnje pitanje. Čeka te!',
    revealTitle: 'Imate novi trenutak za deljenje ❤️',
    reveal: 'Današnji odgovori su spremni. Otkrijte šta vam je u srcima.',
  },
};

export function buildMessage(kind, lang, seed = 0) {
  const c = COPY[lang] || COPY.en;
  if (kind === 'daily') return { title: TITLE, body: c.daily[Math.abs(seed) % c.daily.length], tag: 'daily' };
  if (kind === 'partner') return { title: TITLE, body: c.partner, tag: 'partner' };
  if (kind === 'reveal') return { title: c.revealTitle, body: c.reveal, tag: 'reveal' };
  throw new Error('unknown kind ' + kind);
}

/**
 * Claim (user, kind, dayKey) exactly once, then deliver. The claim is the
 * duplicate guard: a second call for the same key does nothing.
 * Returns true if this call performed the send.
 */
export async function notifyOnce(userId, kind, dayKey, seed = 0) {
  const user = db.prepare('SELECT id, lang, notify_enabled FROM users WHERE id=?').get(userId);
  if (!user || !user.notify_enabled) return false;
  const claim = db.prepare('INSERT OR IGNORE INTO notif_log(user_id,kind,day_key,created_at) VALUES(?,?,?,?)')
    .run(userId, kind, dayKey, Date.now());
  if (claim.changes !== 1) return false;
  const payload = JSON.stringify({ ...buildMessage(kind, user.lang, seed), url: '/' });
  const subs = db.prepare('SELECT id, data FROM push_subs WHERE user_id=?').all(userId);
  await Promise.all(subs.map(async (s) => {
    try { await transport(JSON.parse(s.data), payload); }
    catch (e) {
      if (e.statusCode === 404 || e.statusCode === 410) db.prepare('DELETE FROM push_subs WHERE id=?').run(s.id);
      else console.warn('push failed', e.statusCode || e.message);
    }
  }));
  return true;
}

export const randomToken = () => crypto.randomBytes(32).toString('base64url');
