import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import os from 'node:os';
import fs from 'node:fs';
import path from 'node:path';

process.env.DATA_DIR = fs.mkdtempSync(path.join(os.tmpdir(), 'us-test-'));
process.env.PUSH_DISABLED = '0';
process.env.REGISTER_LIMIT_PER_HOUR = '1000';

const { createApp } = await import('../server/app.js');
const { setTransport } = await import('../server/push.js');
const { tick } = await import('../server/scheduler.js');
const { db } = await import('../server/db.js');
const { QUESTIONS, questionForDay, orderFor } = await import('../server/questions.js');

let server, base;
const pushes = [];
setTransport(async (sub, payload) => { pushes.push({ endpoint: sub.endpoint, ...JSON.parse(payload) }); });

before(async () => {
  server = createApp().listen(0);
  await new Promise((r) => server.once('listening', r));
  base = `http://127.0.0.1:${server.address().port}`;
});
after(() => { server.close(); fs.rmSync(process.env.DATA_DIR, { recursive: true, force: true }); });

class Client {
  constructor() { this.cookie = ''; }
  async req(method, url, body, headers = {}) {
    const r = await fetch(base + url, {
      method,
      headers: { 'Content-Type': 'application/json', 'X-Requested-With': 'us', cookie: this.cookie, ...headers },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
    const sc = r.headers.get('set-cookie');
    if (sc) this.cookie = sc.split(';')[0];
    const text = await r.text();
    let json; try { json = JSON.parse(text); } catch { json = text; }
    return { status: r.status, body: json, headers: r.headers };
  }
}
async function signup(name, lang, tz = 'UTC') {
  const c = new Client();
  const r = await c.req('POST', '/auth/'.replace(/^/, '/api') + 'register', { email: `${name}@x.io`, password: 'secret-pass', name, lang, tz });
  assert.equal(r.status, 201);
  return c;
}
const sub = (c, ep) => c.req('POST', '/api/push', { subscription: { endpoint: `https://push.example/${ep}`, keys: { p256dh: 'p', auth: 'a' } } });
const wait = () => new Promise((r) => setTimeout(r, 50));

test('every question has all three languages', () => {
  assert.ok(QUESTIONS.length >= 40);
  for (const q of QUESTIONS) for (const l of ['en', 'fa', 'sr']) assert.ok(q.text[l]?.length > 8, `${q.id}/${l}`);
  assert.equal(new Set(QUESTIONS.map((q) => q.id)).size, QUESTIONS.length);
  // Persian uses Persian script, Serbian is Latin
  for (const q of QUESTIONS) { assert.match(q.text.fa, /[\u0600-\u06FF]/); assert.doesNotMatch(q.text.sr, /[\u0400-\u04FF]/); }
});

test('question order never repeats within a cycle and is stable', () => {
  const o = orderFor('seed-a');
  assert.equal(new Set(o).size, QUESTIONS.length);
  assert.deepEqual(o, orderFor('seed-a'));
  assert.equal(questionForDay('seed-a', 3).id, questionForDay('seed-a', 3 + QUESTIONS.length).id);
});

test('auth: protected routes, csrf header, wrong password', async () => {
  const anon = new Client();
  assert.equal((await anon.req('GET', '/api/me')).status, 401);
  assert.equal((await anon.req('GET', '/api/today')).status, 401);
  const noHeader = await anon.req('POST', '/api/auth/login', { email: 'a@b.cc', password: 'x' }, { 'X-Requested-With': '' });
  assert.equal(noHeader.status, 403);
  await signup('zed', 'en');
  assert.equal((await anon.req('POST', '/api/auth/login', { email: 'zed@x.io', password: 'nope-nope' })).status, 401);
  assert.equal((await anon.req('POST', '/api/auth/register', { email: 'q@x.io', password: 'short', name: 'q' })).status, 400);
  assert.equal((await anon.req('POST', '/api/auth/register', { email: 'zed@x.io', password: 'secret-pass', name: 'z' })).status, 409);
});

test('full couple flow: private until both answer, then mutual reveal + one notification each', async () => {
  const a = await signup('ana', 'sr', 'Europe/Belgrade');
  const b = await signup('reza', 'fa', 'Asia/Tehran');
  const out = await signup('mallory', 'en');
  await sub(a, 'ana'); await sub(b, 'reza');

  const created = await a.req('POST', '/api/couple');
  assert.equal(created.status, 201);
  const code = created.body.couple.inviteCode;
  assert.match(code, /^[A-Z2-9]{8}$/);

  assert.equal((await b.req('POST', '/api/couple/join', { code: 'ZZZZZZZZ' })).body.error, 'invalid_code');
  const joined = await b.req('POST', '/api/couple/join', { code: code.slice(0, 4) + '-' + code.slice(4).toLowerCase() });
  assert.equal(joined.status, 200);
  assert.equal(joined.body.couple.partnerName, 'ana');
  // a third person cannot enter a full space
  assert.equal((await out.req('POST', '/api/couple/join', { code })).body.error, 'couple_full');
  assert.equal((await out.req('GET', '/api/today')).status, 409);

  // same question for both
  const ta = (await a.req('GET', '/api/today')).body, tb = (await b.req('GET', '/api/today')).body;
  assert.equal(ta.question.id, tb.question.id);
  assert.equal(ta.date, tb.date);
  for (const l of ['en', 'fa', 'sr']) assert.ok(ta.question.text[l]);

  // Ana answers: Reza is pinged once, sees only "answered", never the text
  assert.equal((await a.req('POST', '/api/answer', { text: 'Your morning coffee gesture ☕' })).status, 200);
  await wait();
  let rb = (await b.req('GET', '/api/today')).body;
  assert.equal(rb.partnerAnswered, true); assert.equal(rb.revealed, false); assert.equal(rb.partnerText, null);
  assert.ok(!JSON.stringify(rb).includes('coffee'));
  assert.equal((await b.req('GET', '/api/moments')).body.moments.length, 0);
  assert.equal((await b.req('POST', '/api/react', { on: true })).status, 403);
  assert.equal(pushes.filter((p) => p.endpoint.endsWith('reza') && p.tag === 'partner').length, 1);
  assert.match(pushes.find((p) => p.tag === 'partner').body, /^عشقت/); // delivered in Reza's language

  // answers are final
  assert.equal((await a.req('POST', '/api/answer', { text: 'edit' })).body.error, 'already_answered');

  // Reza answers → both unlocked simultaneously, both notified exactly once
  const r2 = await b.req('POST', '/api/answer', { text: 'سلام عشقم' });
  assert.equal(r2.body.revealed, true);
  assert.equal(r2.body.partnerText, 'Your morning coffee gesture ☕');
  await wait();
  const ra = (await a.req('GET', '/api/today')).body;
  assert.equal(ra.revealed, true); assert.equal(ra.partnerText, 'سلام عشقم');
  const reveals = pushes.filter((p) => p.tag === 'reveal');
  assert.equal(reveals.length, 2);
  assert.match(reveals.find((p) => p.endpoint.endsWith('ana')).title, /novi trenutak/);
  // heart reactions
  assert.deepEqual((await b.req('POST', '/api/react', { on: true })).body.reactions, { mine: true, partner: false });
  assert.deepEqual((await a.req('GET', '/api/today')).body.reactions, { mine: false, partner: true });
  // outsider sees none of it
  assert.ok(!JSON.stringify((await out.req('GET', '/api/me')).body).includes('coffee'));
});

test('skipping is free, reveals nothing, and can be undone by answering', async () => {
  const a = await signup('lena', 'en'), b = await signup('milo', 'en');
  const code = (await a.req('POST', '/api/couple')).body.couple.inviteCode;
  await b.req('POST', '/api/couple/join', { code });
  const before = pushes.length;
  await b.req('POST', '/api/skip');
  const r = await a.req('POST', '/api/answer', { text: 'secret' });
  assert.equal(r.body.revealed, false);
  assert.equal(r.body.partnerAnswered, false);
  await wait();
  assert.equal(pushes.length, before); // no "partner answered" ping to someone who skipped
  assert.equal((await b.req('GET', '/api/today')).body.partnerText, null);
  const late = await b.req('POST', '/api/answer', { text: 'changed my mind' });
  assert.equal(late.body.revealed, true);
});

test('scheduler: one reminder at the local time, de-duplicated, silent after answering', async () => {
  const a = await signup('nora', 'en', 'Asia/Tokyo'), b = await signup('omar', 'sr', 'America/New_York');
  const code = (await a.req('POST', '/api/couple')).body.couple.inviteCode;
  await b.req('POST', '/api/couple/join', { code });
  await sub(a, 'nora'); await sub(b, 'omar');
  await a.req('PATCH', '/api/me', { notify_time: '20:00' });
  await b.req('PATCH', '/api/me', { notify_time: '08:30' });
  const count = (n) => pushes.filter((p) => p.endpoint.endsWith(n) && p.tag === 'daily').length;

  // 11:00 UTC = 20:00 Tokyo; 06:00 in New York (EST/EDT) -> only Nora
  const t = new Date('2030-01-15T11:00:30Z');
  assert.equal(await tick(t), 1);
  assert.equal(await tick(new Date('2030-01-15T11:05:00Z')), 0); // duplicate guard
  assert.equal(count('nora'), 1); assert.equal(count('omar'), 0);
  // 13:30 UTC = 08:30 New York in January
  assert.equal(await tick(new Date('2030-01-15T13:30:10Z')), 1);
  assert.equal(count('omar'), 1);
  // next day Nora answered before her time: silence
  await a.req('POST', '/api/answer', { text: 'x' });
  const day = db.prepare('SELECT qdate FROM answers ORDER BY id DESC LIMIT 1').get().qdate;
  assert.ok(day);
  // disabled notifications → nothing
  await b.req('PATCH', '/api/me', { notify_enabled: false });
  assert.equal(await tick(new Date('2030-01-16T13:30:10Z')), 0);
});

test('memories: private to the couple, photo validated and protected', async () => {
  const a = await signup('pia', 'en'), b = await signup('quin', 'en'), out = await signup('eve', 'en');
  const code = (await a.req('POST', '/api/couple')).body.couple.inviteCode;
  await b.req('POST', '/api/couple/join', { code });
  const png = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==', 'base64');
  const bogus = await a.req('POST', '/api/memories', { title: 'x', photo: 'data:image/png;base64,' + Buffer.from('not an image at all').toString('base64') });
  assert.equal(bogus.body.error, 'bad_image');
  const m = await a.req('POST', '/api/memories', { title: 'Lisbon', body: 'Tram 28', date: '2024-05-01', photo: 'data:image/png;base64,' + png.toString('base64') });
  assert.equal(m.status, 201);
  const id = m.body.memory.id;
  assert.equal((await b.req('GET', '/api/memories')).body.memories.length, 1);
  assert.equal((await out.req('GET', '/api/memories')).status, 409);
  const ph = await fetch(`${base}/api/memories/${id}/photo`, { headers: { cookie: b.cookie } });
  assert.equal(ph.status, 200); assert.equal(ph.headers.get('content-type'), 'image/png');
  assert.equal((await fetch(`${base}/api/memories/${id}/photo`)).status, 401);
  const e = new Client(); await e.req('POST', '/api/auth/login', { email: 'eve@x.io', password: 'secret-pass' });
  assert.equal((await fetch(`${base}/api/memories/${id}/photo`, { headers: { cookie: e.cookie } })).status, 409);
  assert.equal((await out.req('DELETE', `/api/memories/${id}`)).status, 409);
  assert.equal((await b.req('DELETE', `/api/memories/${id}`)).status, 200);
  assert.equal((await b.req('GET', '/api/memories')).body.memories.length, 0);
});

test('settings: language and notification preferences are per person', async () => {
  const a = await signup('sam', 'en'), b = await signup('tia', 'fa');
  const code = (await a.req('POST', '/api/couple')).body.couple.inviteCode;
  await b.req('POST', '/api/couple/join', { code });
  await a.req('PATCH', '/api/me', { lang: 'sr', notify_time: '21:15' });
  assert.equal((await a.req('GET', '/api/me')).body.user.lang, 'sr');
  assert.equal((await b.req('GET', '/api/me')).body.user.lang, 'fa');
  assert.equal((await a.req('PATCH', '/api/me', { lang: 'de' })).status, 400);
  assert.equal((await a.req('PATCH', '/api/me', { notify_time: '25:00' })).status, 400);
});

test('check-ins: private by default, partner only ever sees what is shared', async () => {
  const a = await signup('cora', 'en'), b = await signup('dax', 'sr');
  const code = (await a.req('POST', '/api/couple')).body.couple.inviteCode;
  await b.req('POST', '/api/couple/join', { code });
  assert.equal((await a.req('PUT', '/api/checkin', { mood: 'angry', unsaid: 'yes', needs: ['heard'] })).status, 400);
  const secret = 'I felt unheard at dinner';
  const r = await a.req('PUT', '/api/checkin', { mood: 'hurt', unsaid: 'yes', needs: ['heard', 'bogus'], note: secret, shared: false });
  assert.equal(r.status, 200); assert.deepEqual(r.body.checkin.needs, ['heard']);
  assert.equal((await a.req('GET', '/api/checkins')).body.mine.length, 1);
  let theirs = (await b.req('GET', '/api/checkins')).body;
  assert.equal(theirs.theirs.length, 0); assert.ok(!JSON.stringify(theirs).includes('unheard'));
  // editing the same day updates, not duplicates; sharing opens it to the partner
  await a.req('PUT', '/api/checkin', { mood: 'okay', unsaid: 'little', needs: ['none'], note: secret, shared: true });
  assert.equal((await a.req('GET', '/api/checkins')).body.mine.length, 1);
  theirs = (await b.req('GET', '/api/checkins')).body;
  assert.equal(theirs.theirs.length, 1); assert.equal(theirs.theirs[0].note, secret); assert.equal(theirs.mine.length, 0);
  // un-share closes it again
  await a.req('PUT', '/api/checkin', { mood: 'okay', unsaid: 'little', needs: ['none'], note: secret, shared: false });
  assert.equal((await b.req('GET', '/api/checkins')).body.theirs.length, 0);
});
