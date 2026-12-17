import express from 'express';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { promisify } from 'node:util';
import { db, tx, PHOTO_DIR } from './db.js';
import { CATEGORY_TIPS, QUESTIONS, questionForDay } from './questions.js';
import { notifyOnce, randomToken, VAPID_PUBLIC_KEY } from './push.js';
import { daysBetween, localParts, parseHM, validTz } from './util.js';

const scrypt = promisify(crypto.scrypt);
const LANGS = ['en', 'fa', 'sr'];
const SESSION_MS = 1000 * 60 * 60 * 24 * 60;
const CODE_ALPHABET = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'; // no 0/O/1/I

class HttpError extends Error {
  constructor(status, code) { super(code); this.status = status; this.code = code; }
}
const bad = (code = 'bad_input') => new HttpError(400, code);

// ---------- passwords & sessions ----------
async function hashPassword(pw) {
  const salt = crypto.randomBytes(16);
  const key = await scrypt(pw, salt, 64);
  return `${salt.toString('hex')}:${key.toString('hex')}`;
}
const DUMMY_HASH = await hashPassword('not-a-real-password');
async function verifyPassword(pw, stored) {
  const [s, k] = stored.split(':');
  const key = await scrypt(pw, Buffer.from(s, 'hex'), 64);
  return crypto.timingSafeEqual(key, Buffer.from(k, 'hex'));
}
const sha = (s) => crypto.createHash('sha256').update(s).digest('hex');

function parseCookies(h = '') {
  return Object.fromEntries(h.split(';').map((p) => p.trim().split('=')).filter((p) => p[0]).map(([k, ...v]) => [k, v.join('=')]));
}

// ---------- tiny in-memory rate limiter ----------
const hits = new Map();
function limit(key, max, windowMs) {
  const now = Date.now();
  const h = hits.get(key);
  if (!h || h.reset < now) { hits.set(key, { n: 1, reset: now + windowMs }); return; }
  if (++h.n > max) throw new HttpError(429, 'rate_limited');
}
setInterval(() => { const n = Date.now(); for (const [k, v] of hits) if (v.reset < n) hits.delete(k); }, 60_000).unref();

// ---------- domain helpers ----------
const publicUser = (u) => ({
  id: u.id, name: u.name, email: u.email, lang: u.lang, tz: u.tz,
  notify_enabled: !!u.notify_enabled, notify_time: u.notify_time,
});

function coupleOf(user) {
  if (!user.couple_id) throw new HttpError(409, 'not_in_couple');
  return db.prepare('SELECT * FROM couples WHERE id=?').get(user.couple_id);
}
function partnerOf(user) {
  return db.prepare('SELECT id, name, lang FROM users WHERE couple_id=? AND id<>?').get(user.couple_id, user.id);
}
/** The one question both partners see right now — decided by the couple's own time zone, never by a device clock. */
export function dayInfo(couple, now = new Date()) {
  const qdate = localParts(now, couple.tz).ymd;
  const q = questionForDay(`couple-${couple.id}-${couple.created_at}`, daysBetween(couple.start_date, qdate));
  return { qdate, q };
}
const questionOut = (q) => ({ id: q.id, cat: q.cat, text: q.text, tip: CATEGORY_TIPS[q.cat] });

function dayState(user, couple, qdate) {
  const rows = db.prepare('SELECT * FROM answers WHERE couple_id=? AND qdate=?').all(couple.id, qdate);
  const mine = rows.find((r) => r.user_id === user.id);
  const theirs = rows.find((r) => r.user_id !== user.id);
  const revealed = !!(mine && !mine.skipped && theirs && !theirs.skipped);
  const out = {
    mine: mine ? { text: mine.skipped ? '' : mine.text, skipped: !!mine.skipped } : null,
    partnerAnswered: !!(theirs && !theirs.skipped),
    revealed,
    partnerText: null,
    reactions: null,
  };
  if (revealed) {
    out.partnerText = theirs.text; // the ONLY place a partner's answer leaves the database
    const rs = db.prepare('SELECT user_id FROM reactions WHERE couple_id=? AND qdate=?').all(couple.id, qdate);
    out.reactions = { mine: rs.some((r) => r.user_id === user.id), partner: rs.some((r) => r.user_id !== user.id) };
  }
  return out;
}

const PHOTO_TYPES = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp' };
function sniffImage(buf) {
  if (buf.length > 12 && buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) return 'jpg';
  if (buf.length > 12 && buf.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return 'png';
  if (buf.length > 12 && buf.subarray(0, 4).toString() === 'RIFF' && buf.subarray(8, 12).toString() === 'WEBP') return 'webp';
  return null;
}
const PHOTO_MIME = { jpg: 'image/jpeg', png: 'image/png', webp: 'image/webp' };

export function createApp() {
  const app = express();
  app.disable('x-powered-by');
  if (process.env.TRUST_PROXY) app.set('trust proxy', process.env.TRUST_PROXY === '1' ? 1 : process.env.TRUST_PROXY);

  app.use((req, res, next) => {
    res.set({
      'Content-Security-Policy': "default-src 'self'; img-src 'self' blob: data:; style-src 'self'; script-src 'self'; connect-src 'self'; frame-ancestors 'none'; base-uri 'none'; form-action 'self'",
      'X-Content-Type-Options': 'nosniff',
      'Referrer-Policy': 'no-referrer',
      'X-Frame-Options': 'DENY',
      'Permissions-Policy': 'camera=(), microphone=(), geolocation=()',
    });
    next();
  });

  const pub = path.join(import.meta.dirname, '..', 'public');
  app.get('/sw.js', (req, res) => { res.set('Cache-Control', 'no-cache'); res.sendFile(path.join(pub, 'sw.js')); });
  app.use(express.static(pub, { maxAge: '1h', etag: true }));

  // ---------- API plumbing ----------
  const api = express.Router();
  api.use((req, res, next) => {
    res.set('Cache-Control', 'no-store');
    // SameSite=Strict cookies + a custom header that browsers will not send cross-site without a CORS preflight.
    if (req.method !== 'GET' && req.get('X-Requested-With') !== 'us') return next(new HttpError(403, 'forbidden'));
    next();
  });
  api.use((req, res, next) => {
    const tok = parseCookies(req.headers.cookie).us_session;
    if (tok) {
      const row = db.prepare(`SELECT u.* FROM sessions s JOIN users u ON u.id=s.user_id
                              WHERE s.token_hash=? AND s.expires_at>?`).get(sha(tok), Date.now());
      if (row) req.user = row;
    }
    next();
  });
  const json = express.json({ limit: '20kb' });
  const needUser = (req, res, next) => (req.user ? next() : next(new HttpError(401, 'unauthorized')));

  function startSession(req, res, userId) {
    const token = randomToken();
    db.prepare('INSERT INTO sessions(token_hash,user_id,expires_at) VALUES(?,?,?)').run(sha(token), userId, Date.now() + SESSION_MS);
    const secure = req.secure || process.env.COOKIE_SECURE === '1';
    res.append('Set-Cookie', `us_session=${token}; HttpOnly; SameSite=Strict; Path=/; Max-Age=${SESSION_MS / 1000}${secure ? '; Secure' : ''}`);
  }

  // ---------- auth ----------
  api.post('/auth/register', json, async (req, res) => {
    limit(`reg:${req.ip}`, Number(process.env.REGISTER_LIMIT_PER_HOUR || 10), 3600_000);
    const { email, password, name, lang, tz } = req.body || {};
    if (typeof email !== 'string' || !/^[^\s@]{1,64}@[^\s@]{1,255}\.[^\s@]{2,}$/.test(email)) throw bad('bad_email');
    if (typeof password !== 'string' || password.length < 8 || password.length > 200) throw bad('weak_password');
    if (typeof name !== 'string' || !name.trim() || name.trim().length > 40) throw bad('bad_name');
    if (db.prepare('SELECT 1 FROM users WHERE email=?').get(email)) throw new HttpError(409, 'email_taken');
    const id = db.prepare(`INSERT INTO users(email,name,pass_hash,lang,tz,created_at) VALUES(?,?,?,?,?,?)`)
      .run(email.trim(), name.trim(), await hashPassword(password), LANGS.includes(lang) ? lang : 'en', validTz(tz) ? tz : 'UTC', Date.now()).lastInsertRowid;
    startSession(req, res, id);
    res.status(201).json({ ok: true });
  });

  api.post('/auth/login', json, async (req, res) => {
    const { email, password } = req.body || {};
    if (typeof email !== 'string' || typeof password !== 'string') throw bad();
    limit(`login:${req.ip}:${email.toLowerCase()}`, 10, 15 * 60_000);
    const u = db.prepare('SELECT * FROM users WHERE email=?').get(email.trim());
    const ok = await verifyPassword(password, u ? u.pass_hash : DUMMY_HASH);
    if (!u || !ok) throw new HttpError(401, 'invalid_credentials');
    startSession(req, res, u.id);
    res.json({ ok: true });
  });

  api.post('/auth/logout', (req, res) => {
    const tok = parseCookies(req.headers.cookie).us_session;
    if (tok) db.prepare('DELETE FROM sessions WHERE token_hash=?').run(sha(tok));
    res.append('Set-Cookie', 'us_session=; HttpOnly; SameSite=Strict; Path=/; Max-Age=0');
    res.json({ ok: true });
  });

  // ---------- me & couple ----------
  function meOut(user) {
    let couple = null;
    if (user.couple_id) {
      const c = db.prepare('SELECT * FROM couples WHERE id=?').get(user.couple_id);
      const p = partnerOf(user);
      couple = { partnerName: p ? p.name : null, inviteCode: p ? null : c.invite_code };
    }
    return { user: publicUser(user), couple, vapidKey: VAPID_PUBLIC_KEY };
  }
  api.get('/me', needUser, (req, res) => res.json(meOut(req.user)));

  api.patch('/me', needUser, json, (req, res) => {
    const b = req.body || {};
    const u = req.user;
    const next = {
      name: u.name, lang: u.lang, tz: u.tz, notify_enabled: u.notify_enabled, notify_time: u.notify_time,
    };
    if (b.name !== undefined) { if (typeof b.name !== 'string' || !b.name.trim() || b.name.trim().length > 40) throw bad('bad_name'); next.name = b.name.trim(); }
    if (b.lang !== undefined) { if (!LANGS.includes(b.lang)) throw bad(); next.lang = b.lang; }
    if (b.tz !== undefined) { if (!validTz(b.tz)) throw bad(); next.tz = b.tz; }
    if (b.notify_enabled !== undefined) next.notify_enabled = b.notify_enabled ? 1 : 0;
    if (b.notify_time !== undefined) { if (parseHM(b.notify_time) == null) throw bad(); next.notify_time = b.notify_time; }
    db.prepare('UPDATE users SET name=?, lang=?, tz=?, notify_enabled=?, notify_time=? WHERE id=?')
      .run(next.name, next.lang, next.tz, next.notify_enabled, next.notify_time, u.id);
    res.json(meOut(db.prepare('SELECT * FROM users WHERE id=?').get(u.id)));
  });

  api.post('/couple', needUser, (req, res) => {
    if (req.user.couple_id) throw new HttpError(409, 'already_in_couple');
    const tz = validTz(req.user.tz) ? req.user.tz : 'UTC';
    tx(() => {
      let code;
      do { code = Array.from(crypto.randomBytes(8), (b) => CODE_ALPHABET[b % CODE_ALPHABET.length]).join(''); }
      while (db.prepare('SELECT 1 FROM couples WHERE invite_code=?').get(code));
      const cid = db.prepare('INSERT INTO couples(invite_code,tz,start_date,created_at) VALUES(?,?,?,?)')
        .run(code, tz, localParts(new Date(), tz).ymd, Date.now()).lastInsertRowid;
      db.prepare('UPDATE users SET couple_id=? WHERE id=?').run(cid, req.user.id);
    });
    res.status(201).json(meOut(db.prepare('SELECT * FROM users WHERE id=?').get(req.user.id)));
  });

  api.post('/couple/join', needUser, json, (req, res) => {
    limit(`join:${req.user.id}`, 8, 15 * 60_000);
    if (req.user.couple_id) throw new HttpError(409, 'already_in_couple');
    const code = String(req.body?.code || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
    if (code.length !== 8) throw bad('invalid_code');
    tx(() => {
      const c = db.prepare('SELECT * FROM couples WHERE invite_code=?').get(code);
      if (!c) throw bad('invalid_code');
      const n = db.prepare('SELECT COUNT(*) n FROM users WHERE couple_id=?').get(c.id).n;
      if (n >= 2) throw new HttpError(409, 'couple_full'); // a space is only ever for two
      db.prepare('UPDATE users SET couple_id=? WHERE id=?').run(c.id, req.user.id);
    });
    res.json(meOut(db.prepare('SELECT * FROM users WHERE id=?').get(req.user.id)));
  });

  // ---------- today ----------
  api.get('/today', needUser, (req, res) => {
    const couple = coupleOf(req.user);
    const { qdate, q } = dayInfo(couple);
    const p = partnerOf(req.user);
    res.json({
      date: qdate, question: questionOut(q), hasPartner: !!p,
      partnerName: p?.name ?? null, ...dayState(req.user, couple, qdate),
    });
  });

  api.post('/answer', needUser, json, (req, res) => {
    const couple = coupleOf(req.user);
    const text = typeof req.body?.text === 'string' ? req.body.text.trim() : '';
    if (!text || text.length > 1500) throw bad('bad_answer');
    const { qdate, q } = dayInfo(couple);
    tx(() => {
      const ex = db.prepare('SELECT * FROM answers WHERE couple_id=? AND user_id=? AND qdate=?').get(couple.id, req.user.id, qdate);
      if (ex && !ex.skipped) throw new HttpError(409, 'already_answered'); // answers are final, so the reveal stays fair
      if (ex) db.prepare('UPDATE answers SET text=?, skipped=0, created_at=? WHERE id=?').run(text, Date.now(), ex.id);
      else db.prepare('INSERT INTO answers(couple_id,user_id,qdate,qid,text,created_at) VALUES(?,?,?,?,?,?)').run(couple.id, req.user.id, qdate, q.id, text, Date.now());
    });
    const state = dayState(req.user, couple, qdate);
    afterAnswer(req.user, couple, qdate, state.revealed);
    res.json({ date: qdate, question: questionOut(q), hasPartner: !!partnerOf(req.user), ...state });
  });

  // Fire-and-forget; every send is individually de-duplicated in notifyOnce().
  function afterAnswer(user, couple, qdate, revealed) {
    const p = partnerOf(user);
    if (!p) return;
    const jobs = [];
    if (revealed) {
      jobs.push(notifyOnce(user.id, 'reveal', qdate), notifyOnce(p.id, 'reveal', qdate));
    } else {
      const theirs = db.prepare('SELECT 1 FROM answers WHERE couple_id=? AND user_id=? AND qdate=?').get(couple.id, p.id, qdate);
      if (!theirs) jobs.push(notifyOnce(p.id, 'partner', qdate)); // only if they haven't answered or skipped
    }
    Promise.all(jobs).catch((e) => console.warn('notify', e.message));
  }

  api.post('/skip', needUser, (req, res) => {
    const couple = coupleOf(req.user);
    const { qdate, q } = dayInfo(couple);
    db.prepare(`INSERT OR IGNORE INTO answers(couple_id,user_id,qdate,qid,text,skipped,created_at) VALUES(?,?,?,?,'',1,?)`)
      .run(couple.id, req.user.id, qdate, q.id, Date.now());
    res.json({ date: qdate, question: questionOut(q), hasPartner: !!partnerOf(req.user), ...dayState(req.user, couple, qdate) });
  });

  api.post('/react', needUser, json, (req, res) => {
    const couple = coupleOf(req.user);
    const qdate = typeof req.body?.date === 'string' ? req.body.date : dayInfo(couple).qdate;
    if (!dayState(req.user, couple, qdate).revealed) throw new HttpError(403, 'not_revealed');
    const on = req.body?.on !== false;
    if (on) db.prepare('INSERT OR IGNORE INTO reactions(couple_id,qdate,user_id,created_at) VALUES(?,?,?,?)').run(couple.id, qdate, req.user.id, Date.now());
    else db.prepare('DELETE FROM reactions WHERE couple_id=? AND qdate=? AND user_id=?').run(couple.id, qdate, req.user.id);
    res.json({ reactions: dayState(req.user, couple, qdate).reactions });
  });

  // Earlier days where BOTH answered — nothing else is ever listed.
  api.get('/moments', needUser, (req, res) => {
    const couple = coupleOf(req.user);
    const p = partnerOf(req.user);
    if (!p) return res.json({ moments: [], partnerName: null });
    const { qdate: today } = dayInfo(couple);
    const rows = db.prepare(`SELECT * FROM answers WHERE couple_id=? AND skipped=0 AND qdate<? ORDER BY qdate DESC LIMIT 400`).all(couple.id, today);
    const byDay = new Map();
    for (const r of rows) { if (!byDay.has(r.qdate)) byDay.set(r.qdate, []); byDay.get(r.qdate).push(r); }
    const moments = [];
    for (const [date, rs] of byDay) {
      const mine = rs.find((r) => r.user_id === req.user.id), theirs = rs.find((r) => r.user_id !== req.user.id);
      if (!mine || !theirs) continue;
      const q = QUESTIONS.find((x) => x.id === mine.qid);
      const react = db.prepare('SELECT user_id FROM reactions WHERE couple_id=? AND qdate=?').all(couple.id, date);
      moments.push({
        date, question: questionOut(q), mine: mine.text, partnerText: theirs.text,
        reactions: { mine: react.some((r) => r.user_id === req.user.id), partner: react.some((r) => r.user_id !== req.user.id) },
      });
      if (moments.length >= 60) break;
    }
    res.json({ moments, partnerName: p.name });
  });

  // ---------- memories ----------
  const memOut = (m) => ({ id: m.id, title: m.title, body: m.body, date: m.mdate, hasPhoto: !!m.photo, mine: undefined });
  api.get('/memories', needUser, (req, res) => {
    const couple = coupleOf(req.user);
    const rows = db.prepare(`SELECT * FROM memories WHERE couple_id=? ORDER BY COALESCE(mdate, date(created_at/1000,'unixepoch')) DESC, id DESC`).all(couple.id);
    res.json({ memories: rows.map((m) => ({ ...memOut(m), mine: m.user_id === req.user.id })) });
  });

  api.post('/memories', needUser, express.json({ limit: '8mb' }), (req, res) => {
    const couple = coupleOf(req.user);
    const b = req.body || {};
    const title = String(b.title ?? '').trim().slice(0, 80);
    const body = String(b.body ?? '').trim().slice(0, 1500);
    const mdate = b.date == null || b.date === '' ? null : String(b.date);
    if (mdate && !/^\d{4}-\d{2}-\d{2}$/.test(mdate)) throw bad();
    let photo = null;
    if (b.photo) {
      const m = /^data:(image\/(?:jpeg|png|webp));base64,([A-Za-z0-9+/=]+)$/.exec(String(b.photo));
      if (!m) throw bad('bad_image');
      const buf = Buffer.from(m[2], 'base64');
      if (buf.length > 5 * 1024 * 1024) throw new HttpError(413, 'too_large');
      const ext = sniffImage(buf);
      if (!ext || PHOTO_TYPES[m[1]] !== ext) throw bad('bad_image');
      photo = `${crypto.randomBytes(16).toString('hex')}.${ext}`;
      fs.writeFileSync(path.join(PHOTO_DIR, photo), buf, { mode: 0o600 });
    }
    if (!title && !body && !photo) throw bad();
    const id = db.prepare('INSERT INTO memories(couple_id,user_id,title,body,mdate,photo,created_at) VALUES(?,?,?,?,?,?,?)')
      .run(couple.id, req.user.id, title, body, mdate, photo, Date.now()).lastInsertRowid;
    res.status(201).json({ memory: { ...memOut(db.prepare('SELECT * FROM memories WHERE id=?').get(id)), mine: true } });
  });

  api.get('/memories/:id/photo', needUser, (req, res) => {
    const couple = coupleOf(req.user);
    const m = db.prepare('SELECT photo FROM memories WHERE id=? AND couple_id=?').get(Number(req.params.id), couple.id);
    if (!m?.photo) throw new HttpError(404, 'not_found');
    const ext = m.photo.split('.').pop();
    res.set({ 'Content-Type': PHOTO_MIME[ext], 'Cache-Control': 'private, max-age=86400' });
    res.sendFile(path.join(PHOTO_DIR, m.photo));
  });

  api.delete('/memories/:id', needUser, (req, res) => {
    const couple = coupleOf(req.user);
    const m = db.prepare('SELECT * FROM memories WHERE id=? AND couple_id=?').get(Number(req.params.id), couple.id);
    if (!m) throw new HttpError(404, 'not_found');
    db.prepare('DELETE FROM memories WHERE id=?').run(m.id);
    if (m.photo) fs.rm(path.join(PHOTO_DIR, m.photo), { force: true }, () => {});
    res.json({ ok: true });
  });

  // ---------- evening check-in (private unless shared) ----------
  const MOODS = ['close', 'okay', 'distant', 'hurt'], UNSAID = ['no', 'little', 'yes'], NEEDS = ['heard', 'closeness', 'help', 'time', 'thanks', 'space', 'none'];
  const ckOut = (r) => ({ date: r.qdate, mood: r.mood, unsaid: r.unsaid, needs: JSON.parse(r.needs), note: r.note, shared: !!r.shared });
  api.get('/checkins', needUser, (req, res) => {
    const couple = coupleOf(req.user);
    const p = partnerOf(req.user);
    const mine = db.prepare('SELECT * FROM checkins WHERE user_id=? ORDER BY qdate DESC LIMIT 120').all(req.user.id).map(ckOut);
    // the partner's rows are filtered IN SQL: unshared check-ins never leave the database
    const theirs = p ? db.prepare('SELECT * FROM checkins WHERE user_id=? AND couple_id=? AND shared=1 ORDER BY qdate DESC LIMIT 120').all(p.id, couple.id).map(ckOut) : [];
    res.json({ mine, theirs, partnerName: p?.name ?? null });
  });
  api.put('/checkin', needUser, json, (req, res) => {
    const couple = coupleOf(req.user);
    const b = req.body || {};
    const needs = Array.isArray(b.needs) ? [...new Set(b.needs)].filter((n) => NEEDS.includes(n)) : [];
    const note = typeof b.note === 'string' ? b.note.trim().slice(0, 1000) : '';
    if (!MOODS.includes(b.mood) || !UNSAID.includes(b.unsaid) || !needs.length) throw bad();
    const { qdate } = dayInfo(couple);
    db.prepare(`INSERT INTO checkins(couple_id,user_id,qdate,mood,unsaid,needs,note,shared,updated_at) VALUES(?,?,?,?,?,?,?,?,?)
                ON CONFLICT(user_id,qdate) DO UPDATE SET mood=excluded.mood, unsaid=excluded.unsaid, needs=excluded.needs, note=excluded.note, shared=excluded.shared, updated_at=excluded.updated_at`)
      .run(couple.id, req.user.id, qdate, b.mood, b.unsaid, JSON.stringify(needs), note, b.shared ? 1 : 0, Date.now());
    res.json({ checkin: ckOut(db.prepare('SELECT * FROM checkins WHERE user_id=? AND qdate=?').get(req.user.id, qdate)) });
  });

  // ---------- dreams ----------
  const goalOut = (g, me) => ({ id: g.id, kind: g.kind, text: g.text, done: !!g.done, mine: g.user_id === me, by: g.by });
  api.get('/goals', needUser, (req, res) => {
    const couple = coupleOf(req.user);
    const rows = db.prepare(`SELECT g.*, u.name AS by FROM goals g JOIN users u ON u.id=g.user_id WHERE g.couple_id=? ORDER BY g.done, g.id DESC`).all(couple.id);
    res.json({ goals: rows.map((g) => goalOut(g, req.user.id)) });
  });
  api.post('/goals', needUser, json, (req, res) => {
    const couple = coupleOf(req.user);
    const kind = req.body?.kind, text = typeof req.body?.text === 'string' ? req.body.text.trim() : '';
    if (!['goal', 'exp', 'have'].includes(kind) || !text || text.length > 200) throw bad();
    const id = db.prepare('INSERT INTO goals(couple_id,user_id,kind,text,created_at) VALUES(?,?,?,?,?)').run(couple.id, req.user.id, kind, text, Date.now()).lastInsertRowid;
    const g = db.prepare('SELECT g.*, u.name AS by FROM goals g JOIN users u ON u.id=g.user_id WHERE g.id=?').get(id);
    res.status(201).json({ goal: goalOut(g, req.user.id) });
  });
  api.patch('/goals/:id', needUser, json, (req, res) => {
    const couple = coupleOf(req.user);
    const r = db.prepare('UPDATE goals SET done=? WHERE id=? AND couple_id=?').run(req.body?.done ? 1 : 0, Number(req.params.id), couple.id);
    if (!r.changes) throw new HttpError(404, 'not_found');
    res.json({ ok: true });
  });
  api.delete('/goals/:id', needUser, (req, res) => {
    const couple = coupleOf(req.user);
    const r = db.prepare('DELETE FROM goals WHERE id=? AND couple_id=?').run(Number(req.params.id), couple.id);
    if (!r.changes) throw new HttpError(404, 'not_found');
    res.json({ ok: true });
  });

  // ---------- push subscription ----------
  api.post('/push', needUser, json, (req, res) => {
    const s = req.body?.subscription;
    let ok = false;
    try { ok = new URL(s.endpoint).protocol === 'https:' && s.keys?.p256dh && s.keys?.auth; } catch { /* invalid */ }
    if (!ok) throw bad();
    db.prepare(`INSERT INTO push_subs(user_id,endpoint,data) VALUES(?,?,?)
                ON CONFLICT(endpoint) DO UPDATE SET user_id=excluded.user_id, data=excluded.data`)
      .run(req.user.id, s.endpoint, JSON.stringify({ endpoint: s.endpoint, keys: { p256dh: s.keys.p256dh, auth: s.keys.auth } }));
    res.json({ ok: true });
  });
  api.delete('/push', needUser, json, (req, res) => {
    if (typeof req.body?.endpoint === 'string') db.prepare('DELETE FROM push_subs WHERE user_id=? AND endpoint=?').run(req.user.id, req.body.endpoint);
    res.json({ ok: true });
  });

  app.use('/api', api);
  app.use('/api', (req, res, next) => next(new HttpError(404, 'not_found')));

  // eslint-disable-next-line no-unused-vars
  app.use((err, req, res, next) => {
    if (err instanceof HttpError) return res.status(err.status).json({ error: err.code });
    if (err.type === 'entity.too.large') return res.status(413).json({ error: 'too_large' });
    if (err.type === 'entity.parse.failed') return res.status(400).json({ error: 'bad_input' });
    console.error(err);
    res.status(500).json({ error: 'server' });
  });
  return app;
}
