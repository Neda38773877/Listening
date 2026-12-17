// Browser smoke test: two people, two languages, one reveal.  Run: node test/e2e.cjs http://localhost:3111 [shotsDir]
const { chromium } = require('playwright');
const base = process.argv[2] || 'http://localhost:3111';
const shots = process.argv[3];
const assert = require('node:assert/strict');
const uniq = Date.now().toString(36);

(async () => {
  const browser = await chromium.launch();
  const mk = async (locale, tz) => { const c = await browser.newContext({ viewport: { width: 400, height: 860 }, deviceScaleFactor: 2, locale, timezoneId: tz }); const p = await c.newPage(); p.on('pageerror', (e) => { throw e; }); p.on('console', (m) => m.type() === 'error' && console.log('console.error:', m.text())); return p; };
  const shot = async (p, n) => { if (!shots) return; await p.waitForTimeout(700); await p.screenshot({ path: `${shots}/${n}.png` }); };
  const A = await mk('sr-RS', 'Europe/Belgrade'), B = await mk('fa-IR', 'Asia/Tehran');

  // --- Ana (Serbian) registers, creates the space
  await A.goto(base);
  await A.waitForSelector('form');
  assert.equal(await A.getAttribute('html', 'lang'), 'sr-Latn');
  await shot(A, '01-auth-sr');
  await A.click('text=Prvi put ovde');
  await A.fill('#nm', 'Ana'); await A.fill('#em', `ana-${uniq}@x.io`); await A.fill('#pw', 'blossom-1234');
  await A.click('button[type=submit]');
  await A.waitForSelector('text=Napravi naš prostor');
  await shot(A, '02-setup-sr');
  await A.click('text=Napravi naš prostor');
  await A.waitForSelector('.code');
  const code = (await A.textContent('.code')).replace('-', '');
  await shot(A, '03-invite-sr');

  // --- Reza (Persian, RTL) registers and joins through the invite link
  await B.goto(`${base}/#/join/${code}`);
  await B.waitForSelector('form');
  assert.equal(await B.getAttribute('html', 'dir'), 'rtl');
  assert.equal(await B.getAttribute('html', 'lang'), 'fa');
  await shot(B, '04-auth-fa');
  await B.click('text=تازه آمده‌ای');
  await B.fill('#nm', 'رضا'); await B.fill('#em', `reza-${uniq}@x.io`); await B.fill('#pw', 'blossom-1234');
  await B.click('button[type=submit]');
  await B.waitForSelector('#cd');
  assert.equal((await B.inputValue('#cd')).toUpperCase(), code); // code prefilled from link
  await B.click('button:has-text("پیوستن")');
  await B.waitForSelector('.question');
  const qfa = await B.textContent('.question'); const qsr = await A.reload().then(() => A.waitForSelector('.question')).then(() => A.textContent('.question'));
  assert.match(qfa, /[\u0600-\u06FF]/); assert.doesNotMatch(qsr, /[\u0600-\u06FF]/);
  await shot(A, '05-today-sr'); await shot(B, '06-today-fa');

  // --- Ana answers: Reza sees only "answered", never the words
  await A.fill('#ans', 'Kad mi doneseš kafu u krevet ☕');
  await A.click('button:has-text("Podeli odgovor")');
  await A.waitForSelector('text=siguran');
  await shot(A, '07-answered-sr');
  await B.reload(); await B.waitForSelector('.question');
  assert.ok(!(await B.content()).includes('kafu'));
  assert.match(await B.textContent('#status'), /پاسخ داده/);

  // --- Reza answers -> reveal for both
  await B.fill('#ans', 'وقتی دستم را می‌گیری و چیزی نمی‌گویی');
  await B.click('button:has-text("ثبت پاسخ")');
  await B.waitForSelector('.cards2');
  assert.match(await B.textContent('.cards2'), /kafu/);
  await shot(B, '08-revealed-fa');
  await B.click('.heart-btn');
  await A.reload(); await A.waitForSelector('.cards2');
  assert.match(await A.textContent('.cards2'), /دستم را می‌گیری/);
  await A.waitForSelector('.got');
  await shot(A, '09-revealed-sr');

  // --- check-in (private) then history
  await A.click('.checkin .chip:text-is("Blizu")'); await A.click('.checkin .chip:text-is("Ne")'); await A.click('.checkin .chip:text-is("Bliskost")');
  await A.click('.checkin button[type=submit]'); await A.waitForSelector('.checkin .ck-sum');
  await B.reload(); await B.waitForSelector('.checkin');
  assert.ok(!(await B.content()).includes('ck-sum'));
  await shot(A, '09a-checkin-sr');
  // --- dreams (shared list, both see it)
  await A.waitForSelector('.gesture');
  await A.click('nav.tabs a:nth-child(2)');
  await A.fill('section:nth-of-type(1) form input', 'Kupiti malu kuću sa baštom'); await A.press('section:nth-of-type(1) form input', 'Enter');
  await A.waitForSelector('.dreams li');
  await shot(A, '09b-dreams-sr');
  await B.click('nav.tabs a:nth-child(2)'); await B.waitForSelector('.dreams li');
  assert.match(await B.textContent('.dreams'), /baštom/);
  await A.click('nav.tabs a:nth-child(1)');
  // --- memories + settings
  await A.click('nav.tabs a:nth-child(3)');
  await A.click('.fab');
  await A.fill('#mt', 'Lisabon'); await A.fill('#mb', 'Tramvaj 28, sladoled.'); await A.fill('#md', '2024-05-01');
  await A.setInputFiles('#ph', { name: 'p.png', mimeType: 'image/png', buffer: Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==', 'base64') });
  await A.waitForSelector('.photo-pick img');
  await A.click('button:has-text("Sačuvaj")');
  await A.waitForSelector('article.mem');
  await shot(A, '10-memories-sr');
  await B.click('nav.tabs a:nth-child(3)');
  await B.waitForSelector('article.mem h3');
  assert.equal(await B.textContent('article.mem h3'), 'Lisabon');
  await A.click('nav.tabs a:has-text("Podešavanja")');
  await A.waitForSelector('.switch');
  await shot(A, '11-settings-sr');
  await A.click('button[lang=en]'); // Ana switches her own language only
  await A.waitForSelector('text=Notifications');
  await B.goto(base + '/#/'); await B.reload(); await B.waitForSelector('.question');
  assert.equal(await B.getAttribute('html', 'lang'), 'fa');
  // offline banner
  await A.context().setOffline(true);
  await A.evaluate(() => window.dispatchEvent(new Event('offline')));
  await A.waitForSelector('#offline:not([hidden])');
  await shot(A, '12-offline-en');
  console.log('E2E OK');
  await browser.close();
})().catch((e) => { console.error(e); process.exit(1); });
