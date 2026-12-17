// ===== Us ♡ — link edition (runs inside a claude.ai page; storage = the page's shared database) =====
// Privacy without a server: each answer is AES-encrypted on the device BEFORE it is saved. The key stays in the
// writer's private area (invisible even to the page owner) and is only published once the partner's answer exists.
// So nobody — partner, owner, anyone with the link — can read an answer before both have answered.

const X = {
  en: { pickName: 'What should we call you?', cont: 'Continue', full: 'This space already belongs to two people.',
    share: 'Your partner isn’t here yet. Share this page with them (Share → their email, as someone who can edit). They’ll appear here when they open it.',
    wait: 'You’ve both answered ✓ Your answers unlock the moment {name} opens the app.', lite: 'This link edition updates live while it’s open. Reminders arrive with the full installable app.',
    loadFail: 'Couldn’t open the shared space. Please reload.', writeFail: 'That couldn’t be saved. Please try again.', hint: 'Both answers unlock together.',
    trOffer: 'Translate your partner’s writing into your language automatically? The text is sent to Claude only to be translated.', trYes: 'Yes, translate', trNo: 'No thanks', trSetting: 'Translate my partner’s writing', trLabel: 'Translated', trOriginal: 'Original', trShow: 'Translation',
    needEdit: 'Your account can only view this page, so nothing can be saved. Ask the owner to share it with you again as someone who can edit.' },
  fa: { pickName: 'چه صدایت کنیم؟', cont: 'ادامه', full: 'این فضا از قبل دو نفر دارد.',
    share: 'عشقت هنوز اینجا نیست. این صفحه را برایش بفرست (Share ← ایمیلش، با دسترسی ویرایش). وقتی بازش کند اینجا ظاهر می‌شود.',
    wait: 'هر دو پاسخ داده‌اید ✓ پاسخ‌ها همین‌که {name} برنامه را باز کند، باز می‌شوند.', lite: 'این نسخه‌ی لینکی تا وقتی باز است زنده به‌روز می‌شود. یادآوری‌ها با نسخه‌ی کامل نصب‌شدنی می‌آیند.',
    loadFail: 'فضای مشترک باز نشد. صفحه را دوباره بارگذاری کن.', writeFail: 'ذخیره نشد. دوباره امتحان کن.', hint: 'پاسخ هر دو با هم باز می‌شود.',
    trOffer: 'نوشته‌های عشقت خودکار به زبان تو ترجمه شود؟ متن فقط برای ترجمه به Claude فرستاده می‌شود.', trYes: 'بله، ترجمه کن', trNo: 'نه، ممنون', trSetting: 'ترجمه‌ی نوشته‌های عشقم', trLabel: 'ترجمه‌شده', trOriginal: 'متن اصلی', trShow: 'ترجمه',
    needEdit: 'حساب تو فقط اجازه‌ی دیدن این صفحه را دارد و چیزی ذخیره نمی‌شود. از صاحب صفحه بخواه دوباره آن را با دسترسی «ویرایش» برایت به اشتراک بگذارد.' },
  sr: { pickName: 'Kako da te zovemo?', cont: 'Nastavi', full: 'Ovaj prostor već pripada dvoje.',
    share: 'Osoba koju voliš još nije ovde. Podeli ovu stranicu sa njom (Share → njena e-pošta, kao osoba koja može da menja). Pojaviće se ovde kad je otvori.',
    wait: 'Oboje ste odgovorili ✓ Odgovori se otključavaju čim {name} otvori aplikaciju.', lite: 'Ova verzija preko linka se osvežava uživo dok je otvorena. Podsetnici stižu uz punu aplikaciju koja se instalira.',
    loadFail: 'Nije moguće otvoriti zajednički prostor. Osveži stranicu.', writeFail: 'Nije sačuvano. Pokušaj ponovo.', hint: 'Oba odgovora se otključavaju zajedno.',
    trOffer: 'Želiš li da se tekstovi osobe koju voliš automatski prevode na tvoj jezik? Tekst se šalje Claude-u samo radi prevoda.', trYes: 'Da, prevedi', trNo: 'Ne, hvala', trSetting: 'Prevedi tekstove osobe koju volim', trLabel: 'Prevedeno', trOriginal: 'Original', trShow: 'Prevod',
    needEdit: 'Tvoj nalog može samo da gleda ovu stranicu, pa se ništa ne može sačuvati. Zamoli vlasnika da je ponovo podeli sa tobom kao osobom koja može da menja.' },
};

// ---------- helpers ----------
function h(tag, attrs, ...kids) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs || {})) {
    if (v == null || v === false) continue;
    if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
    else if (k === 'class') el.className = v;
    else if (k === 'style') el.style.cssText = v;
    else if (v === true) el.setAttribute(k, ''); else el.setAttribute(k, v);
  }
  const add = (c) => { if (c == null || c === false) return; if (Array.isArray(c)) return c.forEach(add); el.append(c.nodeType ? c : document.createTextNode(String(c))); };
  kids.forEach(add);
  return el;
}
const icon = (m) => { const s = document.createElement('span'); s.innerHTML = m; return s.firstChild; }; // static strings only
const HEART_PATH = 'M12 20.5C5 15.3 3 12 3 8.9 3 6.5 4.8 4.8 7 4.8c1.9 0 3.5 1.1 5 3 1.5-1.9 3.1-3 5-3 2.2 0 4 1.7 4 4.1 0 3.1-2 6.4-9 11.6z';
const heartSvg = () => icon(`<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${HEART_PATH}"/></svg>`);
const ICONS = {
  today: `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${HEART_PATH}"/></svg>`,
  memories: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3.5" y="4.5" width="17" height="15" rx="3"/><circle cx="9" cy="10" r="1.6"/><path d="M4 17l5-4.5 4 3.5 3-2.5 4 3.5"/></svg>',
  dreams: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3l2.2 5.6L20 9.3l-4.4 3.8 1.4 5.8L12 15.9 7 18.9l1.4-5.8L4 9.3l5.8-.7z"/></svg>',
  settings: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h10M18 7h2M4 17h2M10 17h10"/><circle cx="16" cy="7" r="2"/><circle cx="8" cy="17" r="2"/></svg>',
};
const b64 = (buf) => { let s = ''; for (const b of new Uint8Array(buf)) s += String.fromCharCode(b); return btoa(s); };
const unb64 = (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));
async function seal(text) {
  const key = await crypto.subtle.generateKey({ name: 'AES-GCM', length: 256 }, true, ['encrypt', 'decrypt']);
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const ct = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, new TextEncoder().encode(text));
  return { cipher: b64(ct), iv: b64(iv), key: b64(await crypto.subtle.exportKey('raw', key)) };
}
async function unseal(cipher, iv, keyB64) {
  const key = await crypto.subtle.importKey('raw', unb64(keyB64), 'AES-GCM', false, ['decrypt']);
  return new TextDecoder().decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: unb64(iv) }, key, unb64(cipher)));
}
function localYmd(date, tz) {
  const p = new Intl.DateTimeFormat('en-CA', { timeZone: tz, year: 'numeric', month: '2-digit', day: '2-digit' }).formatToParts(date);
  const g = (t) => p.find((x) => x.type === t).value; return `${g('year')}-${g('month')}-${g('day')}`;
}
const daysBetween = (a, b) => { const t = (s) => { const [y, m, d] = s.split('-').map(Number); return Date.UTC(y, m - 1, d); }; return Math.round((t(b) - t(a)) / 864e5); };

// ---------- state ----------
const S = { ready: false, fatal: null, uid: null, lang: null, name: '', members: [], entries: [], keys: [], hearts: [], memories: [], goals: [], shares: [], priv: {}, plain: {}, route: 'today', draft: '', form: null };
const $app = document.getElementById('app'), $toast = document.getElementById('toast'), $off = document.getElementById('offline');
let db = null, toastT, canWrite = null;
const lang = () => S.lang || 'en';
const meta = () => LANGS.find((l) => l.code === lang());
const t = (k, v = {}) => (STR[lang()][k] ?? STR.en[k] ?? k).replace(/\{(\w+)\}/g, (_, n) => v[n] ?? '');
const x = (k, v = {}) => (X[lang()][k] ?? X.en[k]).replace(/\{(\w+)\}/g, (_, n) => v[n] ?? '');
const toast = (m) => { $toast.textContent = m; $toast.hidden = false; clearTimeout(toastT); toastT = setTimeout(() => { $toast.hidden = true; }, 4200); };
const fmt = (ymd, o) => { const [y, m, d] = ymd.split('-').map(Number); return new Intl.DateTimeFormat(meta().locale, o).format(new Date(y, m - 1, d, 12)); };
const longDate = (d) => fmt(d, { weekday: 'long', day: 'numeric', month: 'long' });
const fullDate = (d) => fmt(d, { day: 'numeric', month: 'long', year: 'numeric' });
function applyLang() { const m = meta(); document.documentElement.lang = m.code === 'sr' ? 'sr-Latn' : m.code; document.documentElement.dir = m.dir; }
function detectLang() { const n = (navigator.language || 'en').toLowerCase(); return n.startsWith('fa') ? 'fa' : /^(sr|hr|bs)/.test(n) ? 'sr' : 'en'; }
window.addEventListener('offline', () => { $off.hidden = false; $off.textContent = STR[lang()].offline; });
window.addEventListener('online', () => { $off.hidden = true; });

// ---------- translation of the partner's writing into MY language (opt-in, via the viewer's own Claude access) ----------
const LANGNAME = { en: 'English', fa: 'Persian (Farsi)', sr: 'Serbian in Latin script' };
const TR = new Map(), TRBUSY = new Map(), TRFAIL = new Set();
let sampleNs;                       // undefined = not asked yet, null = unavailable
let trChain = Promise.resolve();
const djb = (str) => { let h = 5381; for (let i = 0; i < str.length; i++) h = ((h << 5) + h + str.charCodeAt(i)) | 0; return (h >>> 0).toString(36) + str.length; };
const trKey = (text) => lang() + '|' + djb(text);
const lsGet = (k) => { try { return localStorage.getItem(k); } catch { return null; } };
const lsSet = (k, v) => { try { localStorage.setItem(k, v); } catch { /* ignore */ } };
const arabicScript = (s) => (s.match(/[\u0600-\u06FF]/g) || []).length > s.replace(/\s/g, '').length * 0.4;
const trOn = () => S.priv.settings?.translate === true;
function trPeek(text) { const k = trKey(text); return TR.get(k) ?? lsGet('us.tr.' + k); }
function translate(text) {
  const k = trKey(text), hit = trPeek(text); if (hit != null) return Promise.resolve(hit);
  if (TRFAIL.has(k)) return Promise.resolve(null);
  if (lang() === 'fa' && arabicScript(text)) return Promise.resolve(null); // already Persian
  if (TRBUSY.has(k)) return TRBUSY.get(k);
  const run = trChain.then(async () => {
    try {
      if (sampleNs === undefined) sampleNs = await claude.use('sample');
      if (!sampleNs) return null;
      const r = await sampleNs(`You translate short messages between two partners in love. Translate the TEXT into ${LANGNAME[lang()]}, keeping the tone, warmth and meaning. If it is already written in that language, return it exactly unchanged. Output only the translation, nothing else.\n\nTEXT:\n${text}`, { modelTier: 'quick' });
      const out = (r.text || '').trim(); if (!out) throw new Error('empty');
      TR.set(k, out); lsSet('us.tr.' + k, out); return out;
    } catch { TRFAIL.add(k); return null; } finally { TRBUSY.delete(k); }
  });
  trChain = run.catch(() => {}); TRBUSY.set(k, run); return run;
}
/** Partner text: shown in my language when translation is on, with a one-tap way back to the original. */
function trText(text, style, tag = 'p') {
  const para = (txt) => h(tag, { class: tag === 'p' ? 'answer' : null, dir: 'auto', style: style || null }, txt);
  const plain = para(text); if (!trOn() || !text) return plain;
  const wrap = h('div', { class: 'trwrap' }, plain);
  const showTranslated = (tr) => {
    let orig = false;
    const draw = () => wrap.replaceChildren(para(orig ? text : tr), h('div', { class: 'small tr-note' }, '🌐 ' + (orig ? t('trOriginal') : x('trLabel')) + ' · ',
      h('button', { class: 'link', type: 'button', onclick: () => { orig = !orig; draw(); } }, orig ? x('trShow') : x('trOriginal'))));
    draw();
  };
  const ok = (tr) => tr && tr.trim() !== text.trim();
  const cached = trPeek(text);
  if (cached != null) { if (ok(cached)) showTranslated(cached); return wrap; }
  translate(text).then((tr) => { if (ok(tr) && wrap.isConnected) showTranslated(tr); else if (ok(tr)) render(); });
  return wrap;
}
const setTranslate = (on) => saveSettings({ translate: on });

// ---------- derived data ----------
const couple = () => {
  const ms = [...S.members].sort((a, b) => a.at - b.at || a.uid.localeCompare(b.uid)).slice(0, 2);
  const me = ms.find((m) => m.uid === S.uid) || null;
  return { ms, me, partner: ms.find((m) => m.uid !== S.uid) || null, first: ms[0] || null, full: !me && ms.length >= 2 };
};
function today() {
  const c = couple(); if (!c.first) return null;
  const qdate = localYmd(new Date(), c.first.tz || 'UTC');
  const q = questionForDay(`couple-${c.first.uid}-${c.first.at}`, daysBetween(c.first.startDate, qdate));
  return { qdate, q };
}
const entry = (date, uid) => S.entries.find((e) => e.date === date && e.uid === uid);
const keyOf = (date, uid) => S.keys.find((k) => k.date === date && k.uid === uid);
function dayState(date) {
  const c = couple(), mine = entry(date, S.uid), theirs = c.partner && entry(date, c.partner.uid);
  const both = !!(mine && !mine.skipped && theirs && !theirs.skipped);
  const myText = S.priv['k_' + date]?.text ?? null;
  const theirText = both ? S.plain[date + '_' + c.partner.uid] ?? null : null;
  return { mine, theirs, both, revealed: both && theirText != null && myText != null, myText, theirText,
    hearts: { mine: S.hearts.some((r) => r.date === date && r.uid === S.uid), partner: !!c.partner && S.hearts.some((r) => r.date === date && r.uid === c.partner.uid) } };
}

// ---------- the reveal engine: runs on every data change ----------
let working = false, again = false;
async function reveals() {
  if (working) { again = true; return; }
  working = true;
  try {
    const c = couple(); if (!c.me || !c.partner) return;
    for (const e of S.entries.filter((e) => e.uid === S.uid && !e.skipped)) {
      const theirs = entry(e.date, c.partner.uid);
      const k = S.priv['k_' + e.date];
      if (theirs && !theirs.skipped && k && !keyOf(e.date, S.uid)) await db.doc(`keys/${e.date}_${S.uid}`).set({ uid: S.uid, date: e.date, key: k.key }); // publish MY key only after theirs is committed
    }
    let changed = false;
    for (const e of S.entries.filter((e) => e.uid === c.partner.uid && !e.skipped)) {
      const id = e.date + '_' + e.uid, k = keyOf(e.date, e.uid);
      if (k && S.plain[id] == null && entry(e.date, S.uid) && !entry(e.date, S.uid).skipped) {
        try { S.plain[id] = await unseal(e.cipher, e.iv, k.key); changed = true; } catch { S.plain[id] = '…'; changed = true; }
      }
    }
    if (changed) render();
  } catch (err) { console.warn('reveal', err); } finally { working = false; if (again) { again = false; reveals(); } }
}

// ---------- data wiring ----------
function listen(path, fn) {
  return db.collection(path).onSnapshot((snap) => { fn(snap.docs.map((d) => ({ id: d.id, ...d.data() }))); onData(); }, () => { S.fatal = 'loadFail'; render(); });
}
let prevRevealed = null;
function onData() {
  const T = today();
  if (T) { const r = dayState(T.qdate).revealed; if (prevRevealed === false && r) toast(t('newMoment')); prevRevealed = r; }
  const ae = document.activeElement, typing = ae?.tagName === 'TEXTAREA' || (ae?.tagName === 'INPUT' && !/checkbox|file|radio|button|submit/.test(ae.type)) || !!ae?.closest?.('.checkin');
  if (!typing) render(); else patchStatus();
  reveals();
}
async function start(hot = {}) {
  S.draft = hot.draft || '';
  S.lang = detectLang(); applyLang(); render();
  try {
    const user = await claude.use('user');
    db = await claude.use('db');
    if (!db || !user) { S.fatal = 'loadFail'; return render(); }
    S.uid = String(await user.id());
    try { canWrite = await user.can('data.write'); } catch { canWrite = null; }
    claude.use('sample').then((v) => { sampleNs = v; render(); }).catch(() => { sampleNs = null; });
    listen('members', (r) => { S.members = r; });
    listen('entries', (r) => { S.entries = r; });
    listen('keys', (r) => { S.keys = r; });
    listen('hearts', (r) => { S.hearts = r; });
    listen('shares', (r) => { S.shares = r; });
    listen('goals', (r) => { S.goals = r.sort((a, b) => Number(a.done) - Number(b.done) || b.at - a.at); });
    listen('memories', (r) => { S.memories = r.sort((a, b) => (b.mdate || '').localeCompare(a.mdate || '') || b.at - a.at); });
    db.collection('data/users/' + S.uid).onSnapshot((snap) => {
      S.priv = Object.fromEntries(snap.docs.map((d) => [d.id, d.data()]));
      if (S.priv.settings?.lang && STR[S.priv.settings.lang]) { S.lang = S.priv.settings.lang; applyLang(); }
      S.name = S.priv.settings?.name || S.name; S.ready = true; onData();
    }, () => { S.fatal = 'loadFail'; render(); });
    setTimeout(() => { if (!S.ready) { S.ready = true; render(); } }, 10000);
  } catch { S.fatal = 'loadFail'; render(); }
}
const failMsg = () => x(canWrite === false ? 'needEdit' : 'writeFail');
async function safely(fn) { try { await fn(); } catch { toast(failMsg()); } }
const saveSettings = (patch) => safely(async () => { await db.doc(`data/users/${S.uid}/settings`).set({ ...(S.priv.settings || {}), ...patch }); });

// ---------- views ----------
const brand = () => h('div', { class: 'brand' }, 'Us', icon(catFace()));
function loading() { return h('div', { class: 'card', 'aria-busy': 'true' }, h('div', { class: 'skel', style: 'width:40%' }), h('div', { class: 'skel', style: 'width:90%;height:28px;margin:22px 0' }), h('div', { class: 'skel', style: 'width:70%' }), h('span', { class: 'small' }, t('loading'))); }
function langSwitch(cur, pick) { return h('div', { class: 'seg', role: 'group', 'aria-label': t('language') }, LANGS.map((l) => h('button', { type: 'button', 'aria-pressed': String(l.code === cur), lang: l.code, dir: l.dir, onclick: () => pick(l.code) }, l.label))); }

const SHORT = { en: 'EN', fa: 'فا', sr: 'SR' };
const langBar = () => h('div', { class: 'langbar' }, h('div', { class: 'pill', role: 'group', 'aria-label': t('language') }, LANGS.map((l) => h('button', { type: 'button', lang: l.code, 'aria-pressed': String(l.code === lang()), title: l.label,
  onclick: () => { S.lang = l.code; applyLang(); render(); saveSettings({ lang: l.code }); } }, SHORT[l.code]))));

function introView() {
  const input = h('input', { id: 'nm', maxlength: 40, autocomplete: 'given-name', value: S.name || '' });
  const err = h('div', { class: 'err', role: 'alert' }, canWrite === false ? x('needEdit') : '');
  const go = async () => {
    const name = input.value.trim(); if (!name) return; err.textContent = '';
    try {
    const tz = Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC';
    const c = couple();
    await db.doc(`members/${S.uid}`).set({ uid: S.uid, name, tz, at: Date.now(), startDate: c.first ? c.first.startDate : localYmd(new Date(), tz) });
    await saveSettings({ name, lang: lang() });
    } catch { err.textContent = x('needEdit'); } // the first write only fails for accounts held to view level
  };
  return h('div', null,
    h('div', { class: 'center', style: 'margin:26px 0 22px' }, h('div', { class: 'brand', style: 'justify-content:center;font-size:48px' }, 'Us', icon(catFace())), icon(coupleCats()), h('p', { class: 'lead', style: 'margin:8px 0 0' }, t('tagline'))),
    h('div', { style: 'margin-bottom:20px' }, langSwitch(lang(), (c) => { S.lang = c; applyLang(); render(); })),
    h('form', { class: 'card', onsubmit: (e) => { e.preventDefault(); go(); } }, h('label', { for: 'nm', style: 'margin-top:0' }, x('pickName')), input, err,
      h('div', { style: 'margin-top:18px' }, h('button', { class: 'btn block', type: 'submit' }, x('cont')))));
}

function statusLine(T, st) {
  const c = couple();
  let txt;
  if (!c.partner) txt = t('waitingInvite');
  else { const name = c.partner.name || t('partnerFallback'); const [a, b = ''] = t(st.theirs && !st.theirs.skipped ? 'partnerDone' : 'partnerNone', { name: '\u0000' }).split('\u0000'); txt = [a, h('bdi', null, name), b]; }
  return h('div', { class: 'status', id: 'status' }, h('span', { class: 'dot' + (st.theirs && !st.theirs.skipped ? ' on' : '') }), h('span', null, txt));
}
function patchStatus() { const T = today(); const el = document.getElementById('status'); if (T && el) el.replaceWith(statusLine(T, dayState(T.qdate))); }

const gesture = (q) => { const tip = CATEGORY_TIPS[q.cat]?.[lang()]; return tip ? h('div', { class: 'card soft gesture' }, h('div', { class: 'eyebrow' }, t('gestureTitle')), h('p', { class: 'answer', style: 'font-size:16px' }, tip)) : null; };

function dreamsView() {
  const wrap = h('div', null, h('div', { class: 'top' }, brand()), h('h2', null, t('dreamsTitle')), h('p', { class: 'lead', style: 'margin-top:6px' }, t('dreamsLead')));
  const nameOf = (uid) => S.members.find((m) => m.uid === uid)?.name || t('partnerFallback');
  for (const [kind, title, ph] of [['goal', t('kGoal'), t('phGoal')], ['exp', t('kExp'), t('phExp')], ['have', t('kHave'), t('phHave')]]) {
    const items = S.goals.filter((g) => g.kind === kind);
    const input = h('input', { maxlength: 200, placeholder: ph, 'aria-label': title, dir: 'auto' });
    wrap.append(h('section', { class: 'card' }, h('div', { class: 'eyebrow' }, title),
      items.length ? h('ul', { class: 'dreams' }, items.map((g) => h('li', { class: g.done ? 'done' : '' },
        h('label', { class: 'check' }, h('input', { type: 'checkbox', checked: g.done, 'aria-label': t('markDone'), onchange: (e) => safely(() => db.doc('goals/' + g.id).set({ uid: g.uid, kind: g.kind, text: g.text, at: g.at, done: e.target.checked })) }), h('span', null)),
        h('div', { class: 'txt' }, g.uid !== S.uid ? trText(g.text, 'font-size:16px;margin:0') : h('div', { dir: 'auto' }, g.text), h('div', { class: 'small' }, t('byWho', { name: nameOf(g.uid) }))),
        h('button', { class: 'link', 'aria-label': t('del'), onclick: () => safely(() => db.doc('goals/' + g.id).delete()) }, '×')))) : h('p', { class: 'small', style: 'margin:0 0 12px' }, t('dreamsEmpty')),
      h('form', { class: 'row', style: 'flex-wrap:nowrap;margin-top:10px', onsubmit: (ev) => { ev.preventDefault(); const text = input.value.trim(); if (!text) return;
        safely(() => db.doc('goals/g' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6)).set({ uid: S.uid, kind, text, done: false, at: Date.now() })); input.value = ''; } },
        input, h('button', { class: 'btn', type: 'submit', style: 'padding-inline:18px' }, t('addItem')))));
  }
  return wrap;
}

function translateOffer() {
  if (S.priv.settings?.translate !== undefined || sampleNs === null) return null;
  return h('div', { class: 'card soft nudge' }, h('span', null, x('trOffer')), h('div', { class: 'row', style: 'justify-content:flex-start' },
    h('button', { class: 'btn sage', onclick: () => setTranslate(true) }, x('trYes')), h('button', { class: 'link', onclick: () => setTranslate(false) }, x('trNo'))));
}

function checkinBlock(T) {
  const c = couple();
  const mine = S.priv['c_' + T.qdate] || null;
  const theirsToday = c.partner && S.shares.find((x) => x.date === T.qdate && x.uid === c.partner.uid);
  return h('div', null, checkinCard({ h, t }, mine && { ...mine, date: T.qdate }, async (data) => {
    const rec = { ...data, date: T.qdate, at: Date.now() };
    try {
      await db.doc(`data/users/${S.uid}/c_${T.qdate}`).set(rec);               // always saved privately first
      if (data.shared) await db.doc(`shares/${T.qdate}_${S.uid}`).set({ ...rec, uid: S.uid }); // a shared copy only if chosen
      else await db.doc(`shares/${T.qdate}_${S.uid}`).delete();
      return rec;
    } catch { throw new Error(x('writeFail')); }
  }), theirsToday && h('div', { class: 'note', style: 'margin-bottom:18px' }, t('cPartnerShared', { name: c.partner.name || t('partnerFallback') })),
  h('div', { class: 'center', style: 'margin-bottom:6px' }, h('button', { class: 'link', onclick: () => { S.route = 'checkins'; render(); } }, t('cHistory'))));
}
function checkinsView() {
  const c = couple();
  const mine = Object.entries(S.priv).filter(([k]) => k.startsWith('c_')).map(([, v]) => v);
  const theirs = c.partner ? S.shares.filter((x) => x.uid === c.partner.uid) : [];
  return h('div', null, h('div', { class: 'top' }, brand(), h('button', { class: 'link', onclick: () => { S.route = 'today'; render(); } }, t('back'))), h('h2', { style: 'margin-bottom:18px' }, t('cHistoryTitle')),
    checkinHistory({ h, t, tx: trText }, mine, theirs, c.partner?.name || t('partnerFallback'), fullDate));
}

function todayView() {
  const T = today(), c = couple(); if (!T) return loading();
  const st = dayState(T.qdate), q = T.q.text[lang()], pname = c.partner?.name || t('partnerFallback');
  const out = [h('div', { class: 'top' }, brand(), h('div', { class: 'date' }, longDate(T.qdate)))];
  if (!c.partner) out.push(h('div', { class: 'card' }, h('div', { class: 'center' }, icon(coupleCats())), h('p', { class: 'lead', style: 'margin:0' }, x('share'))));
  const qcard = (inner) => h('section', { class: 'card' }, h('div', { class: 'eyebrow' }, st.revealed ? t('revealedTitle') : t('today')), h('h1', { class: 'question' }, q), inner);
  if (st.revealed) {
    out.push(qcard(null));
    out.push(h('div', { class: 'cards2' }, h('div', { class: 'card' }, h('div', { class: 'who' }, t('you')), h('p', { class: 'answer', dir: 'auto' }, st.myText)),
      h('div', { class: 'card' }, h('div', { class: 'who' }, h('bdi', null, pname)), trText(st.theirText))));
    out.push(translateOffer());
    const hearts = h('div', { class: 'hearts' }, h('button', { class: 'heart-btn' + (st.hearts.mine ? ' on' : ''), 'aria-pressed': String(st.hearts.mine), onclick: () => safely(async () => {
      const ref = db.doc(`hearts/${T.qdate}_${S.uid}`); if (st.hearts.mine) await ref.delete(); else await ref.set({ uid: S.uid, date: T.qdate });
    }) }, heartSvg(), st.hearts.mine ? t('heartSent') : t('heartSend')), st.hearts.partner && h('span', { class: 'got' }, '♡ ' + t('heartGot', { name: pname })));
    out.push(hearts, gesture(T.q));
  } else if (st.mine && !st.mine.skipped) {
    out.push(qcard(h('div', null, h('div', { class: 'who' }, t('you')), h('p', { class: 'answer', dir: 'auto' }, st.myText ?? ''),
      h('div', { class: 'note', style: 'margin-top:18px' }, st.both ? x('wait', { name: pname }) : t('saved')))));
    out.push(statusLine(T, st), gesture(T.q));
  } else {
    const err = h('div', { class: 'err', role: 'alert' });
    const ta = h('textarea', { id: 'ans', dir: 'auto', maxlength: 1500, placeholder: t('placeholder'), 'aria-label': q }); ta.value = S.draft;
    const send = h('button', { class: 'btn', type: 'submit', disabled: !ta.value.trim() }, t('submit'));
    ta.addEventListener('input', () => { S.draft = ta.value; send.disabled = !ta.value.trim(); });
    const form = h('form', { onsubmit: async (ev) => {
      ev.preventDefault(); const text = ta.value.trim(); if (!text) return; send.disabled = true;
      try {
        const sealed = await seal(text);
        await db.doc(`data/users/${S.uid}/k_${T.qdate}`).set({ key: sealed.key, text });          // private first …
        await db.doc(`entries/${T.qdate}_${S.uid}`).set({ uid: S.uid, date: T.qdate, qid: T.q.id, skipped: false, cipher: sealed.cipher, iv: sealed.iv, at: Date.now() }); // … then the sealed answer
        S.draft = '';
      } catch { err.textContent = x('writeFail'); send.disabled = false; }
    } }, ta, err, h('div', { class: 'row', style: 'margin-top:14px' }, send,
      !st.mine && h('button', { class: 'link', type: 'button', onclick: () => safely(() => db.doc(`entries/${T.qdate}_${S.uid}`).set({ uid: S.uid, date: T.qdate, qid: T.q.id, skipped: true, at: Date.now() })) }, t('skip'))));
    out.push(qcard(h('div', null, st.mine?.skipped && h('div', { class: 'note', style: 'margin-bottom:14px' }, t('skippedMsg')), form)));
    out.push(statusLine(T, st));
  }
  out.push(checkinBlock(T));
  out.push(h('div', { class: 'center', style: 'margin-top:8px' }, h('button', { class: 'link', onclick: () => { S.route = 'moments'; render(); } }, t('earlier'))));
  return h('div', null, out);
}

function momentsView() {
  const c = couple(), T = today();
  const wrap = h('div', null, h('div', { class: 'top' }, brand(), h('button', { class: 'link', onclick: () => { S.route = 'today'; render(); } }, t('back'))), h('h2', { style: 'margin-bottom:18px' }, t('earlier')));
  const days = [...new Set(S.entries.map((e) => e.date))].filter((d) => T && d < T.qdate).sort().reverse().map((d) => ({ d, st: dayState(d) })).filter((m) => m.st.revealed);
  if (!days.length) wrap.append(h('div', { class: 'card soft center' }, icon(sleepyCat()), h('p', { class: 'lead', style: 'margin:0' }, t('noEarlier'))));
  for (const { d, st } of days) {
    const q = QUESTION_BY_ID.get(st.mine.qid);
    wrap.append(h('section', { class: 'card' }, h('div', { class: 'eyebrow' }, fullDate(d)), q && h('h2', { class: 'question', style: 'font-size:24px' }, q.text[lang()]),
      h('div', { class: 'who' }, t('you')), h('p', { class: 'answer', dir: 'auto' }, st.myText), h('div', { class: 'sep' }),
      h('div', { class: 'who' }, h('bdi', null, c.partner?.name || t('partnerFallback'))), trText(st.theirText),
      (st.hearts.mine || st.hearts.partner) && h('div', { class: 'got', style: 'margin-top:12px' }, '♡'.repeat(Number(st.hearts.mine) + Number(st.hearts.partner)))));
  }
  return wrap;
}

async function prepPhoto(file) {
  const bmp = await createImageBitmap(file, { imageOrientation: 'from-image' });
  const k = Math.min(1, 900 / Math.max(bmp.width, bmp.height));
  const cv = document.createElement('canvas'); cv.width = Math.round(bmp.width * k); cv.height = Math.round(bmp.height * k);
  cv.getContext('2d').drawImage(bmp, 0, 0, cv.width, cv.height);
  return cv.toDataURL('image/jpeg', 0.68); // re-encoded on the device: small, and location data is dropped
}
function memoriesView() {
  const wrap = h('div', null, h('div', { class: 'top' }, brand()), h('h2', { style: 'margin-bottom:18px' }, t('memTitle')));
  const host = h('div');
  const addBtn = h('button', { class: 'fab', onclick: () => { S.form = { photo: null }; addBtn.hidden = true; host.replaceChildren(form()); } }, '♡  ' + t('memAdd'));
  function form() {
    const err = h('div', { class: 'err', role: 'alert' }), prev = h('div', { class: 'photo-pick' });
    const pickBtn = h('label', { class: 'btn ghost', for: 'ph', style: 'margin:0;color:var(--ink)' }, t('memPhoto'));
    const file = h('input', { type: 'file', id: 'ph', accept: 'image/*', onchange: async (e) => { const f = e.target.files[0]; if (!f) return;
      try { S.form.photo = await prepPhoto(f); prev.replaceChildren(h('img', { src: S.form.photo, alt: '' })); pickBtn.textContent = t('memChange'); } catch { err.textContent = STR[lang()].err.bad_image; } } });
    return h('form', { class: 'card', onsubmit: async (ev) => {
      ev.preventDefault(); const d = Object.fromEntries(new FormData(ev.target));
      if (!d.title.trim() && !d.body.trim() && !S.form.photo) return;
      try { const id = 'm' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
        await db.doc('memories/' + id).set({ uid: S.uid, title: d.title.trim().slice(0, 80), body: d.body.trim().slice(0, 1500), mdate: d.date || '', photo: S.form.photo || '', at: Date.now() }); S.form = null; render();
      } catch { err.textContent = x('writeFail'); } } },
      h('label', { for: 'mt', style: 'margin-top:0' }, t('memTitleField')), h('input', { id: 'mt', name: 'title', maxlength: 80 }),
      h('label', { for: 'mb' }, t('memBody')), h('textarea', { id: 'mb', name: 'body', dir: 'auto', maxlength: 1500, style: 'min-height:96px' }),
      h('label', { for: 'md' }, t('memDate')), h('input', { id: 'md', name: 'date', type: 'date', dir: 'ltr' }),
      h('div', { style: 'margin-top:16px' }, h('div', { class: 'photo-pick' }, pickBtn, prev), file), err,
      h('div', { class: 'row', style: 'margin-top:18px' }, h('button', { class: 'btn', type: 'submit' }, t('memSave')), h('button', { class: 'link', type: 'button', onclick: () => { S.form = null; host.replaceChildren(); addBtn.hidden = false; } }, t('cancel'))));
  }
  wrap.append(addBtn, host);
  if (!S.memories.length) wrap.append(h('div', { class: 'card soft center' }, icon(coupleCats()), h('p', { class: 'lead', style: 'margin:0' }, t('memEmpty'))));
  for (const m of S.memories) {
    let sure = false; const slot = h('span');
    const draw = () => slot.replaceChildren(sure ? h('span', null, h('button', { class: 'link', onclick: () => safely(() => db.doc('memories/' + m.id).delete()) }, t('yes')), h('button', { class: 'link', onclick: () => { sure = false; draw(); } }, t('cancel')))
      : h('button', { class: 'link', onclick: () => { sure = true; draw(); } }, t('del')));
    draw();
    wrap.append(h('article', { class: 'card mem' }, m.photo && h('img', { src: m.photo, alt: m.title || '' }), m.title && (m.uid !== S.uid ? trText(m.title, null, 'h3') : h('h3', { dir: 'auto' }, m.title)), m.mdate && h('div', { class: 'when' }, fullDate(m.mdate)),
      m.body && (m.uid !== S.uid ? trText(m.body, 'font-size:16px') : h('p', { class: 'answer', dir: 'auto', style: 'font-size:16px' }, m.body)), h('div', { class: 'row', style: 'margin-top:8px;justify-content:flex-end' }, slot)));
  }
  return wrap;
}

function settingsView() {
  const c = couple();
  const name = h('input', { id: 'sn', value: S.name, maxlength: 40, onchange: (e) => { const v = e.target.value.trim(); if (!v) return; S.name = v;
    safely(async () => { await saveSettings({ name: v }); if (c.me) await db.doc(`members/${S.uid}`).set({ ...c.me, name: v }); toast(t('savedToast')); }); } });
  return h('div', null, h('div', { class: 'top' }, brand()), h('h2', { style: 'margin-bottom:18px' }, t('setTitle')),
    h('div', { class: 'card' }, h('label', { for: 'sn', style: 'margin-top:0' }, t('nameLabel')), name, h('div', { class: 'sep' }), h('label', { style: 'margin-top:0' }, t('language')),
      langSwitch(lang(), (l) => { S.lang = l; applyLang(); render(); saveSettings({ lang: l }); })),
    sampleNs !== null && h('div', { class: 'card' }, h('div', { class: 'row' }, h('span', null, x('trSetting')),
      h('label', { class: 'switch', style: 'margin:0' }, h('input', { type: 'checkbox', checked: trOn(), 'aria-label': x('trSetting'), onchange: (e) => setTranslate(e.target.checked) }), h('span')))),
    h('p', { class: 'soft-note' }, t('about')), h('p', { class: 'soft-note' }, x('lite')));
}

function tabs() {
  const items = [['today', t('navToday')], ['dreams', t('navDreams')], ['memories', t('navMemories')], ['settings', t('navSettings')]];
  return h('nav', { class: 'tabs', 'aria-label': 'Main' }, h('div', { class: 'bar' }, items.map(([r, label]) => h('a', { href: '#', role: 'button', 'aria-current': (S.route === r || (r === 'today' && (S.route === 'moments' || S.route === 'checkins'))) ? 'page' : null, onclick: (e) => { e.preventDefault(); S.route = r; render(); window.scrollTo(0, 0); } }, icon(ICONS[r]), label))));
}

function render() {
  applyLang();
  const focusId = document.activeElement?.id, ss = document.activeElement?.selectionStart;
  let view, nav = false;
  const c = couple();
  if (S.fatal) view = h('div', { class: 'card center' }, icon(sleepyCat()), h('h2', null, t('errorTitle')), h('p', { class: 'lead' }, x(S.fatal)), h('button', { class: 'btn', onclick: () => location.reload() }, t('retry')));
  else if (!S.ready) view = loading();
  else if (c.full) view = h('div', { class: 'card center' }, icon(sleepyCat()), h('p', { class: 'lead', style: 'margin:0' }, x('full')));
  else if (!c.me) view = introView();
  else { nav = true; view = S.route === 'dreams' ? dreamsView() : S.route === 'checkins' ? checkinsView() : S.route === 'memories' ? memoriesView() : S.route === 'settings' ? settingsView() : S.route === 'moments' ? momentsView() : todayView(); }
  $app.replaceChildren(nav ? langBar() : '', view, nav ? tabs() : '');
  if (focusId) { const el = document.getElementById(focusId); if (el) { el.focus(); try { el.setSelectionRange(ss, ss); } catch { /* not text */ } } }
}

const hot = window.claude?.hot;
hot?.snapshot?.(() => ({ draft: S.draft }));
if (hot?.ready) hot.ready(start); else start(hot?.data ?? {});
