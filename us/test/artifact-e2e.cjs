// Runs the single-file link edition against an in-memory mock of the page database (two "users" share it).
const { chromium } = require('playwright'); const assert = require('node:assert/strict'); const path = require('node:path');
const file = 'file://' + path.resolve(__dirname, '../artifact/dist/index.html');
const mock = ({ uid }) => {
  const KEY = 'mockdb', read = () => JSON.parse(localStorage.getItem(KEY) || '{}'), write = (o) => localStorage.setItem(KEY, JSON.stringify(o));
  const docsOf = (col) => { const db = read(); return Object.keys(db).filter((p) => p.startsWith(col + '/') && !p.slice(col.length + 1).includes('/')).map((p) => ({ id: p.slice(col.length + 1), data: () => db[p] })); };
  const dbApi = {
    doc: (p) => ({ set: async (v) => { const d = read(); d[p] = JSON.parse(JSON.stringify(v)); write(d); }, delete: async () => { const d = read(); delete d[p]; write(d); } }),
    collection: (c) => ({ onSnapshot: (cb) => { let last = ''; const tick = () => { const docs = docsOf(c); const s = JSON.stringify(docs.map((d) => [d.id, d.data()])); if (s !== last) { last = s; cb({ docs }); } }; tick(); const i = setInterval(tick, 120); return () => clearInterval(i); } }),
  };
  const sample = async (prompt) => ({ text: '«TR» ' + prompt.split('TEXT:\n')[1] });
  window.claude = { use: async (n) => (n === 'db' ? dbApi : n === 'user' ? { id: async () => uid } : n === 'sample' ? sample : null) };
};
(async () => {
  const b = await chromium.launch(); const ctx = await b.newContext({ viewport: { width: 400, height: 860 }, deviceScaleFactor: 2 });
  const A = await ctx.newPage(), B = await ctx.newPage(), C = await ctx.newPage();
  for (const [p, uid] of [[A, 'uA'], [B, 'uB'], [C, 'uC']]) { await p.addInitScript(mock, { uid }); p.on('pageerror', (e) => { console.error('PAGEERROR', e); process.exit(1); }); }
  await A.goto(file); await A.waitForSelector('#nm'); await A.fill('#nm', 'Ana'); await A.click('button:has-text("Continue")');
  await A.waitForSelector('.question');
  await B.goto(file); await B.waitForSelector('#nm'); await B.click('button[lang=fa]'); await B.fill('#nm', 'رضا'); await B.click('button[type=submit]');
  await B.waitForSelector('.question');
  assert.equal(await B.getAttribute('html', 'dir'), 'rtl');
  // a third person is turned away
  await C.goto(file); await C.waitForSelector('text=already belongs');
  // same question id for both (texts differ by language)
  await A.fill('#ans', 'Your morning coffee ☕'); await A.click('button:has-text("Share my answer")'); await A.waitForSelector('.note');
  // nothing readable yet: the raw database must not contain the plaintext of A's answer in any PUBLIC path
  const dump = await A.evaluate(() => JSON.parse(localStorage.getItem('mockdb')));
  const pub = Object.entries(dump).filter(([k]) => !k.startsWith('data/users/'));
  assert.ok(!JSON.stringify(pub).includes('coffee'), 'plaintext leaked into shared data');
  await B.waitForSelector('#status .dot.on');
  assert.ok(!(await B.content()).includes('coffee'));
  await B.fill('#ans', 'وقتی دستم را می‌گیری'); await B.click('button:has-text("ثبت پاسخ")');
  await B.waitForSelector('.cards2', { timeout: 8000 }); await A.waitForSelector('.cards2', { timeout: 8000 });
  assert.match(await B.textContent('.cards2'), /coffee/); assert.match(await A.textContent('.cards2'), /دستم را می‌گیری/);
  // the whole UI flips with the header switch
  await A.click('.langbar button[lang=sr]'); await A.waitForSelector('nav.tabs a:has-text("Snovi")'); assert.equal(await A.getAttribute('html', 'lang'), 'sr-Latn');
  await A.click('.langbar button[lang=en]'); await A.waitForSelector('nav.tabs a:has-text("Dreams")');
  // translation is opt-in; A (English) reads B's Persian answer in English
  await A.waitForSelector('text=Translate your partner’s writing'); assert.ok(!(await A.content()).includes('«TR»'));
  await A.click('button:has-text("Yes, translate")'); await A.waitForSelector('.cards2 .tr-note'); assert.match(await A.textContent('.cards2'), /«TR»/);
  await A.click('.cards2 .tr-note button'); assert.match(await A.textContent('.cards2'), /دستم را می‌گیری/);
  await B.click('.heart-btn'); await A.waitForSelector('.got');
  await A.screenshot({ path: process.argv[2] || '/tmp/artifact-a.png' });
  await A.waitForSelector('.gesture');
  // check-in: private first
  await A.click('.checkin .chip:has-text("Hurt")'); await A.click('.checkin .chip:has-text("A little")'); await A.click('.checkin .chip:has-text("To be heard")');
  await A.fill('.checkin textarea', 'I felt unheard at dinner'); await A.click('.checkin button:has-text("Save check-in")'); await A.waitForSelector('.checkin .ck-sum');
  let db2 = await A.evaluate(() => JSON.parse(localStorage.getItem('mockdb')));
  assert.ok(Object.keys(db2).some((k) => k.startsWith('data/users/uA/c_')));
  assert.ok(!Object.keys(db2).some((k) => k.startsWith('shares/')), 'private check-in leaked into shares');
  // then share it
  await A.click('.checkin button:has-text("Edit")'); await A.click('.ck-share input'); await A.click('.checkin button:has-text("Save check-in")');
  await B.waitForSelector('text=مرور با تو به اشتراک گذاشت');
  await B.click('button.link:has-text("مرورها")'); await B.waitForSelector('text=unheard'); await B.click('nav.tabs a:nth-child(1)');
  // dreams: shared instantly
  await A.click('nav.tabs a:nth-child(2)'); await A.fill('.card:nth-of-type(1) input[type=text], section:nth-of-type(1) form input', 'Own a small house with a garden'); await A.press('section:nth-of-type(1) form input', 'Enter');
  await B.click('nav.tabs a:nth-child(2)'); await B.waitForSelector('text=Own a small house');
  await B.click('.dreams .check'); await B.waitForSelector('.dreams li.done');
  await A.click('nav.tabs a:nth-child(1)');
  // memories
  await A.click('nav.tabs a:nth-child(3)'); await A.click('.fab'); await A.fill('#mt', 'Lisbon'); await A.fill('#mb', 'Tram 28'); await A.click('button:has-text("Save")');
  await B.click('nav.tabs a:nth-child(3)'); await B.waitForSelector('article.mem h3'); assert.equal(await B.textContent('article.mem h3'), 'Lisbon');
  console.log('ARTIFACT E2E OK'); await b.close();
})().catch((e) => { console.error(e); process.exit(1); });
