import { LANGS, STR } from './i18n.js';
import { catFace, coupleCats, sleepyCat } from './cats.js';
import { checkinCard, checkinHistory } from './checkin-ui.js';

// ---------- tiny DOM helper (never uses innerHTML for dynamic text) ----------
function h(tag, attrs, ...kids) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs || {})) {
    if (v == null || v === false) continue;
    if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
    else if (k === 'class') el.className = v;
    else if (k === 'style') el.style.cssText = v; // CSSOM is allowed by our strict CSP; style attributes are not
    else if (v === true) el.setAttribute(k, '');
    else el.setAttribute(k, v);
  }
  const add = (c) => {
    if (c == null || c === false) return;
    if (Array.isArray(c)) return c.forEach(add);
    el.append(c.nodeType ? c : document.createTextNode(String(c)));
  };
  kids.forEach(add);
  return el;
}
const icon = (markup) => { const s = document.createElement('span'); s.innerHTML = markup; return s.firstChild; }; // static strings only
const HEART_PATH = 'M12 20.5C5 15.3 3 12 3 8.9 3 6.5 4.8 4.8 7 4.8c1.9 0 3.5 1.1 5 3 1.5-1.9 3.1-3 5-3 2.2 0 4 1.7 4 4.1 0 3.1-2 6.4-9 11.6z';
const heartSvg = (cls = '') => icon(`<svg class="${cls}" viewBox="0 0 24 24" aria-hidden="true"><path d="${HEART_PATH}"/></svg>`);
const ICONS = {
  today: `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${HEART_PATH}"/></svg>`,
  memories: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3.5" y="4.5" width="17" height="15" rx="3"/><circle cx="9" cy="10" r="1.6"/><path d="M4 17l5-4.5 4 3.5 3-2.5 4 3.5"/></svg>',
  dreams: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3l2.2 5.6L20 9.3l-4.4 3.8 1.4 5.8L12 15.9 7 18.9l1.4-5.8L4 9.3l5.8-.7z"/></svg>',
  settings: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h10M18 7h2M4 17h2M10 17h10"/><circle cx="16" cy="7" r="2"/><circle cx="8" cy="17" r="2"/></svg>',
};

// ---------- state ----------
const S = {
  booting: true, me: null, couple: null, vapid: null, today: null, memories: null, moments: null, goals: null, checkins: null,
  error: null, route: '', push: 'unknown', lang: null, busy: false,
};
const $app = document.getElementById('app');
const $toast = document.getElementById('toast');
const $offline = document.getElementById('offline');
const LS = {
  get: (k) => { try { return localStorage.getItem(k); } catch { return null; } },
  set: (k, v) => { try { localStorage.setItem(k, v); } catch { /* private mode */ } },
  del: (k) => { try { localStorage.removeItem(k); } catch { /* ignore */ } },
};

function detectLang() {
  const saved = LS.get('us.lang');
  if (saved && STR[saved]) return saved;
  const n = (navigator.language || 'en').toLowerCase();
  return n.startsWith('fa') ? 'fa' : n.startsWith('sr') || n.startsWith('hr') || n.startsWith('bs') ? 'sr' : 'en';
}
const lang = () => S.me?.user.lang || S.lang || 'en';
const meta = () => LANGS.find((l) => l.code === lang());
const t = (key, vars = {}) => (STR[lang()][key] ?? STR.en[key] ?? key).replace(/\{(\w+)\}/g, (_, k) => vars[k] ?? '');
const errText = (code) => STR[lang()].err[code] || STR[lang()].err.generic;
function applyLang() {
  const m = meta();
  document.documentElement.lang = m.code === 'sr' ? 'sr-Latn' : m.code;
  document.documentElement.dir = m.dir;
  LS.set('us.lang', m.code);
}
function fmtDate(ymd, opts) {
  const [y, mo, d] = ymd.split('-').map(Number);
  return new Intl.DateTimeFormat(meta().locale, opts).format(new Date(y, mo - 1, d, 12));
}
const longDate = (ymd) => fmtDate(ymd, { weekday: 'long', day: 'numeric', month: 'long' });
const fullDate = (ymd) => fmtDate(ymd, { day: 'numeric', month: 'long', year: 'numeric' });

let toastTimer;
function toast(msg) {
  $toast.textContent = msg; $toast.hidden = false;
  clearTimeout(toastTimer); toastTimer = setTimeout(() => { $toast.hidden = true; }, 4200);
}
function setOffline(off) {
  $offline.hidden = !off;
  if (off) $offline.textContent = STR[lang()].offline;
}
window.addEventListener('offline', () => setOffline(true));
window.addEventListener('online', () => { setOffline(false); refresh(); });

// ---------- api ----------
async function api(method, url, body) {
  let r;
  try {
    r = await fetch('/api' + url, {
      method, credentials: 'same-origin',
      headers: { 'Content-Type': 'application/json', 'X-Requested-With': 'us' },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  } catch { setOffline(true); throw { offline: true }; }
  setOffline(false);
  let data = null;
  try { data = await r.json(); } catch { /* empty */ }
  if (!r.ok) {
    if (r.status === 401 && !url.startsWith('/auth')) { S.me = null; S.couple = null; render(); }
    throw { status: r.status, code: data?.error || 'generic' };
  }
  return data;
}
function setMe(d) { S.me = { user: d.user }; S.couple = d.couple; S.vapid = d.vapidKey; }

// ---------- boot / data ----------
async function boot() {
  S.booting = true; S.error = null; render();
  try {
    setMe(await api('GET', '/me'));
    applyLang();
    syncTimezone();
    if (S.couple) await loadToday();
    initPush();
  } catch (e) {
    if (e.status === 401) { S.me = null; S.lang = detectLang(); applyLang(); }
    else S.error = e;
  }
  S.booting = false; render();
}
async function syncTimezone() {
  const tz = Intl.DateTimeFormat().resolvedOptions().timeZone;
  if (tz && S.me && tz !== S.me.user.tz) { try { setMe(await api('PATCH', '/me', { tz })); } catch { /* try next time */ } }
}
async function loadToday() { S.today = await api('GET', '/today'); S.checkins = await api('GET', '/checkins').catch(() => S.checkins); }
async function refresh() {
  if (!S.me || !S.couple) return;
  try {
    if (!S.couple.partnerName) setMe(await api('GET', '/me'));
    const before = S.today;
    await loadToday();
    const changed = JSON.stringify(before) !== JSON.stringify(S.today);
    if (!changed) return;
    if (!before?.revealed && S.today.revealed) toast(t('newMoment'));
    const typing = (document.activeElement?.tagName === 'TEXTAREA' && !S.today.mine) || !!document.activeElement?.closest?.('.checkin');
    if (S.route === '' && typing && before?.date === S.today.date) patchStatus(); else render();
  } catch { /* offline banner already shown */ }
}
setInterval(() => { if (!document.hidden) refresh(); }, 40_000);
document.addEventListener('visibilitychange', () => { if (!document.hidden) refresh(); });

// ---------- push (real Web Push where supported, in-app updates otherwise) ----------
const pushSupported = () => 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;
const b64ToBytes = (s) => Uint8Array.from(atob((s + '='.repeat((4 - (s.length % 4)) % 4)).replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0));
async function currentSub() {
  const reg = await navigator.serviceWorker.ready;
  return reg.pushManager.getSubscription();
}
async function initPush() {
  if (!pushSupported()) { S.push = 'unsupported'; return; }
  if (Notification.permission === 'denied') { S.push = 'denied'; return; }
  try {
    const sub = await currentSub();
    if (sub && S.me.user.notify_enabled) { api('POST', '/push', { subscription: sub.toJSON() }).catch(() => {}); S.push = 'active'; }
    else S.push = sub ? 'active' : 'ready';
  } catch { S.push = 'unsupported'; }
  render();
}
async function enablePush() {
  if (!pushSupported()) return false;
  const perm = await Notification.requestPermission();
  if (perm !== 'granted') { S.push = perm === 'denied' ? 'denied' : 'ready'; render(); return false; }
  try {
    const reg = await navigator.serviceWorker.ready;
    const sub = (await reg.pushManager.getSubscription())
      || (await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: b64ToBytes(S.vapid) }));
    await api('POST', '/push', { subscription: sub.toJSON() });
    S.push = 'active'; render(); return true;
  } catch { S.push = 'unsupported'; render(); return false; }
}
async function disablePush() {
  try { const sub = await currentSub(); if (sub) { await api('DELETE', '/push', { endpoint: sub.endpoint }); await sub.unsubscribe(); } } catch { /* ignore */ }
  S.push = Notification.permission === 'denied' ? 'denied' : 'ready';
}
if ('serviceWorker' in navigator) navigator.serviceWorker.register('/sw.js').catch(() => {});

// ---------- routing ----------
function parseRoute() {
  const hash = location.hash.replace(/^#\/?/, '');
  const m = /^join\/([A-Za-z0-9-]+)/.exec(hash);
  if (m) { try { sessionStorage.setItem('us.join', m[1]); } catch { /* ignore */ } history.replaceState(null, '', location.pathname); S.route = ''; return; }
  S.route = hash.split('/')[0];
}
window.addEventListener('hashchange', () => { parseRoute(); render(); window.scrollTo(0, 0); });
const nav = (r) => { location.hash = r ? `#/${r}` : '#/'; };

// ---------- views ----------
function brand() { return h('div', { class: 'brand' }, 'Us', icon(catFace())); }

function langSwitch(onPick, current) {
  return h('div', { class: 'seg', role: 'group', 'aria-label': t('language') },
    LANGS.map((l) => h('button', { type: 'button', 'aria-pressed': String(l.code === current), lang: l.code, dir: l.dir, onclick: () => onPick(l.code) }, l.label)));
}

function loadingView() {
  return h('div', { class: 'card', 'aria-busy': 'true' }, h('div', { class: 'skel', style: 'width:40%' }), h('div', { class: 'skel', style: 'width:90%;height:28px;margin:22px 0' }), h('div', { class: 'skel', style: 'width:70%' }), h('span', { class: 'small' }, t('loading')));
}
function errorView(retry) {
  return h('div', { class: 'card center' }, icon(sleepyCat()), h('h2', null, t('errorTitle')), h('p', { class: 'lead' }, t('errorText')),
    h('button', { class: 'btn', onclick: retry }, t('retry')));
}

function authView() {
  let mode = 'login';
  const wrap = h('div');
  const draw = () => {
    wrap.replaceChildren();
    const err = h('div', { class: 'err', role: 'alert' });
    const f = h('form', { class: 'card', novalidate: true },
      mode === 'register' && [h('label', { for: 'nm' }, t('yourName')), h('input', { id: 'nm', name: 'name', autocomplete: 'given-name', maxlength: 40, required: true })],
      h('label', { for: 'em' }, t('email')), h('input', { id: 'em', name: 'email', type: 'email', autocomplete: 'email', dir: 'ltr', required: true }),
      h('label', { for: 'pw' }, t('password')), h('input', { id: 'pw', name: 'password', type: 'password', autocomplete: mode === 'login' ? 'current-password' : 'new-password', minlength: 8, dir: 'ltr', required: true }),
      mode === 'register' && h('div', { class: 'small', style: 'margin:6px 2px 0' }, t('passwordHint')),
      err,
      h('div', { style: 'margin-top:18px' }, h('button', { class: 'btn block', type: 'submit' }, mode === 'login' ? t('signIn') : t('createAccount'))));
    f.addEventListener('submit', async (ev) => {
      ev.preventDefault();
      const d = Object.fromEntries(new FormData(f));
      const btn = f.querySelector('button'); btn.disabled = true; err.textContent = '';
      try {
        await api('POST', mode === 'login' ? '/auth/login' : '/auth/register',
          mode === 'login' ? d : { ...d, lang: S.lang, tz: Intl.DateTimeFormat().resolvedOptions().timeZone });
        await boot();
      } catch (e) { err.textContent = e.offline ? t('offline') : errText(e.code); btn.disabled = false; }
    });
    wrap.append(f, h('div', { class: 'center' }, h('button', { class: 'link', type: 'button', onclick: () => { mode = mode === 'login' ? 'register' : 'login'; draw(); } },
      mode === 'login' ? t('noAccount') : t('haveAccount'))));
  };
  draw();
  return h('div', null,
    h('div', { class: 'center', style: 'margin:30px 0 26px' }, h('div', { class: 'brand', style: 'justify-content:center;font-size:48px' }, 'Us', icon(catFace())),
      h('div', { class: 'center' }, icon(coupleCats())),
      h('p', { class: 'lead', style: 'margin:10px 0 0' }, t('tagline'))),
    h('div', { style: 'margin-bottom:22px' }, langSwitch((c) => { S.lang = c; applyLang(); render(); }, lang())),
    wrap);
}

function setupView() {
  let pending = null;
  try { pending = sessionStorage.getItem('us.join'); } catch { /* ignore */ }
  const err = h('div', { class: 'err', role: 'alert' });
  const input = h('input', { id: 'cd', placeholder: t('codePlaceholder'), dir: 'ltr', autocapitalize: 'characters', autocomplete: 'off', maxlength: 12, value: pending || '', style: 'text-align:center;letter-spacing:.14em' });
  const act = async (fn) => { err.textContent = ''; try { setMe(await fn()); try { sessionStorage.removeItem('us.join'); } catch { /* ignore */ } await loadToday(); nav(''); render(); } catch (e) { err.textContent = e.offline ? t('offline') : errText(e.code); } };
  return h('div', null,
    h('div', { class: 'top' }, brand()),
    h('div', { class: 'center' }, icon(coupleCats())), h('h1', null, t('setupTitle')), h('p', { class: 'lead' }, t('setupLead')),
    h('div', { class: 'card stack' },
      h('button', { class: 'btn block', onclick: () => act(() => api('POST', '/couple')) }, t('createSpace')),
      h('div', { class: 'center small' }, t('orJoin')),
      h('label', { for: 'cd', style: 'margin-top:0' }, t('haveCode')), input,
      h('button', { class: 'btn sage block', onclick: () => act(() => api('POST', '/couple/join', { code: input.value })) }, t('join')),
      err));
}

function inviteCard() {
  const code = S.couple.inviteCode;
  const pretty = `${code.slice(0, 4)}-${code.slice(4)}`;
  const link = `${location.origin}/#/join/${code}`;
  const copy = async (btn) => { try { await navigator.clipboard.writeText(link); btn.textContent = t('copied'); } catch { toast(link); } };
  const copyBtn = h('button', { class: 'btn ghost', onclick: (e) => copy(e.currentTarget) }, t('copyLink'));
  return h('div', { class: 'card' }, h('div', { class: 'center' }, icon(coupleCats())), h('h2', null, t('inviteTitle')), h('p', { class: 'lead', style: 'margin:8px 0 18px' }, t('inviteLead')),
    h('div', { class: 'code', 'aria-label': t('code') }, pretty),
    h('div', { class: 'row', style: 'margin-top:16px;justify-content:center' }, copyBtn,
      navigator.share && h('button', { class: 'btn', onclick: () => navigator.share({ title: 'Us ♡', url: link }).catch(() => {}) }, t('share'))));
}

// Names can be in another script than the UI language: isolate them with <bdi> so the sentence order stays right.
function withName(key, name) {
  const [a, b = ''] = t(key, { name: '\u0000' }).split('\u0000');
  return [a, h('bdi', null, name), b];
}
function statusText(T) {
  if (!T.hasPartner) return t('waitingInvite');
  const name = T.partnerName || t('partnerFallback');
  return withName(T.partnerAnswered ? 'partnerDone' : 'partnerNone', name);
}
function statusLine(T) {
  return h('div', { class: 'status', id: 'status' }, h('span', { class: 'dot' + (T.partnerAnswered ? ' on' : '') }), h('span', null, statusText(T)));
}
function patchStatus() { const el = document.getElementById('status'); if (el && S.today) el.replaceWith(statusLine(S.today)); }

function heartRow(T, date) {
  const r = T.reactions || { mine: false, partner: false };
  const btn = h('button', { class: 'heart-btn' + (r.mine ? ' on' : ''), 'aria-pressed': String(r.mine), onclick: async (e) => {
    const b = e.currentTarget; b.disabled = true;
    try {
      const res = await api('POST', '/react', { on: !r.mine, date });
      T.reactions = res.reactions; render();
      if (res.reactions.mine) document.querySelector('.heart-btn')?.classList.add('pop');
    } catch { b.disabled = false; }
  } }, heartSvg(), r.mine ? t('heartSent') : t('heartSend'));
  return h('div', { class: 'hearts' }, btn, r.partner && h('span', { class: 'got' }, '♡ ', withName('heartGot', T.partnerName || t('partnerFallback'))));
}

function checkinBlock(T) {
  const c = S.checkins; if (!c) return null;
  const mine = c.mine.find((x) => x.date === T.date) || null;
  const theirsToday = c.theirs.find((x) => x.date === T.date);
  return h('div', null, checkinCard({ h, t }, mine, async (data) => {
    try { const r = await api('PUT', '/checkin', data); S.checkins.mine = [r.checkin, ...S.checkins.mine.filter((x) => x.date !== r.checkin.date)]; return r.checkin; }
    catch (e) { throw new Error(e.offline ? t('offline') : errText(e.code)); }
  }), theirsToday && h('div', { class: 'note', style: 'margin-bottom:18px' }, t('cPartnerShared', { name: c.partnerName || t('partnerFallback') })),
  h('div', { class: 'center', style: 'margin-bottom:6px' }, h('button', { class: 'link', onclick: () => nav('checkins') }, t('cHistory'))));
}
function checkinsView() {
  const c = S.checkins;
  const wrap = h('div', null, h('div', { class: 'top' }, brand(), h('button', { class: 'link', onclick: () => nav('') }, t('back'))), h('h2', { style: 'margin-bottom:18px' }, t('cHistoryTitle')));
  wrap.append(c ? checkinHistory({ h, t }, c.mine, c.theirs, c.partnerName || t('partnerFallback'), fullDate) : loadingView());
  return wrap;
}

function gestureCard(T) {
  const tip = T.question.tip?.[lang()];
  return tip ? h('div', { class: 'card soft gesture' }, h('div', { class: 'eyebrow' }, t('gestureTitle')), h('p', { class: 'answer', style: 'font-size:16px' }, tip)) : null;
}

function dreamsView() {
  const wrap = h('div', null, h('div', { class: 'top' }, brand()), h('h2', null, t('dreamsTitle')), h('p', { class: 'lead', style: 'margin-top:6px' }, t('dreamsLead')));
  if (!S.goals) {
    wrap.append(loadingView());
    api('GET', '/goals').then((d) => { S.goals = d.goals; if (S.route === 'dreams') render(); }).catch(() => { S.goals = []; if (S.route === 'dreams') render(); });
    return wrap;
  }
  for (const [kind, title, ph] of [['goal', t('kGoal'), t('phGoal')], ['exp', t('kExp'), t('phExp')], ['have', t('kHave'), t('phHave')]]) {
    const items = S.goals.filter((g) => g.kind === kind);
    const input = h('input', { maxlength: 200, placeholder: ph, 'aria-label': title, dir: 'auto' });
    const add = async (ev) => {
      ev.preventDefault(); const text = input.value.trim(); if (!text) return;
      try { const r = await api('POST', '/goals', { kind, text }); S.goals = [r.goal, ...S.goals]; render(); } catch (e) { toast(e.offline ? t('offline') : errText(e.code)); }
    };
    wrap.append(h('section', { class: 'card' }, h('div', { class: 'eyebrow' }, title),
      items.length ? h('ul', { class: 'dreams' }, items.map((g) => h('li', { class: g.done ? 'done' : '' },
        h('label', { class: 'check' }, h('input', { type: 'checkbox', checked: g.done, 'aria-label': t('markDone'), onchange: async (e) => {
          try { await api('PATCH', `/goals/${g.id}`, { done: e.target.checked }); g.done = e.target.checked; render(); } catch { e.target.checked = g.done; } } }), h('span', null)),
        h('div', { class: 'txt' }, h('div', { dir: 'auto' }, g.text), h('div', { class: 'small' }, t('byWho', { name: g.by }))),
        h('button', { class: 'link', 'aria-label': t('del'), onclick: async () => { try { await api('DELETE', `/goals/${g.id}`); S.goals = S.goals.filter((x) => x.id !== g.id); render(); } catch { /* ignore */ } } }, '×')))) : h('p', { class: 'small', style: 'margin:0 0 12px' }, t('dreamsEmpty')),
      h('form', { class: 'row', style: 'flex-wrap:nowrap;margin-top:10px', onsubmit: add }, input, h('button', { class: 'btn', type: 'submit', style: 'padding-inline:18px' }, t('addItem')))));
  }
  return wrap;
}

function todayView() {
  if (S.error) return errorView(boot);
  const T = S.today;
  if (!T) return loadingView();
  const q = T.question.text[lang()];
  const draftKey = `us.draft.${T.date}`;
  const out = [h('div', { class: 'top' }, brand(), h('div', { class: 'date' }, longDate(T.date)))];
  if (S.couple.inviteCode) out.push(inviteCard());

  const questionCard = (inner) => h('section', { class: 'card' }, h('div', { class: 'eyebrow' }, T.revealed ? t('revealedTitle') : t('today')), h('h1', { class: 'question' }, q), inner);

  if (T.revealed) {
    out.push(questionCard(null));
    out.push(h('div', { class: 'cards2' },
      h('div', { class: 'card' }, h('div', { class: 'who' }, t('you')), h('p', { class: 'answer', dir: 'auto' }, T.mine.text)),
      h('div', { class: 'card' }, h('div', { class: 'who' }, h('bdi', null, T.partnerName || t('partnerFallback'))), h('p', { class: 'answer', dir: 'auto' }, T.partnerText))));
    out.push(heartRow(T, T.date));
    out.push(gestureCard(T));
  } else if (T.mine && !T.mine.skipped) {
    out.push(questionCard(h('div', null, h('div', { class: 'who' }, t('you')), h('p', { class: 'answer', dir: 'auto' }, T.mine.text), h('div', { class: 'note', style: 'margin-top:18px' }, t('saved')))));
    out.push(statusLine(T));
    out.push(gestureCard(T));
  } else {
    const err = h('div', { class: 'err', role: 'alert' });
    const ta = h('textarea', { id: 'ans', dir: 'auto', maxlength: 1500, placeholder: t('placeholder'), 'aria-label': q });
    ta.value = LS.get(draftKey) || '';
    const send = h('button', { class: 'btn', type: 'submit', disabled: !ta.value.trim() }, t('submit'));
    ta.addEventListener('input', () => { LS.set(draftKey, ta.value); send.disabled = !ta.value.trim(); });
    const form = h('form', { onsubmit: async (ev) => {
      ev.preventDefault(); send.disabled = true; err.textContent = '';
      try { S.today = await api('POST', '/answer', { text: ta.value }); LS.del(draftKey); if (S.today.revealed) toast(t('newMoment')); render(); }
      catch (e) { err.textContent = e.offline ? t('offline') : errText(e.code); send.disabled = false; }
    } }, ta, err,
      h('div', { class: 'row', style: 'margin-top:14px' }, send,
        !T.mine && h('button', { class: 'link', type: 'button', onclick: async () => { try { S.today = await api('POST', '/skip'); render(); } catch (e) { err.textContent = e.offline ? t('offline') : errText(e.code); } } }, t('skip'))));
    out.push(questionCard(h('div', null, T.mine?.skipped && h('div', { class: 'note', style: 'margin-bottom:14px' }, t('skippedMsg')), form)));
    out.push(statusLine(T));
  }

  out.push(checkinBlock(T));
  // one gentle, dismissible offer — only after they've taken part today
  if (T.mine && S.push === 'ready' && S.me.user.notify_enabled && !LS.get('us.nudge')) {
    out.push(h('div', { class: 'card soft nudge' }, h('span', null, t('nudgeText', { time: S.me.user.notify_time })),
      h('div', { class: 'row', style: 'justify-content:flex-start' },
        h('button', { class: 'btn sage', onclick: async () => { LS.set('us.nudge', '1'); await enablePush(); } }, t('nudgeYes')),
        h('button', { class: 'link', onclick: () => { LS.set('us.nudge', '1'); render(); } }, t('nudgeNo')))));
  }
  out.push(h('div', { class: 'center', style: 'margin-top:8px' }, h('button', { class: 'link', onclick: () => nav('moments') }, t('earlier'))));
  return h('div', null, out);
}

function momentsView() {
  const wrap = h('div', null, h('div', { class: 'top' }, brand(), h('button', { class: 'link', onclick: () => nav('') }, t('back'))), h('h2', { style: 'margin-bottom:18px' }, t('earlier')));
  if (!S.moments) {
    wrap.append(loadingView());
    api('GET', '/moments').then((d) => { S.moments = d; if (S.route === 'moments') render(); }).catch(() => { S.momErr = true; if (S.route === 'moments') render(); });
    return wrap;
  }
  const { moments, partnerName } = S.moments;
  if (!moments.length) wrap.append(h('div', { class: 'card soft center' }, icon(sleepyCat()), h('p', { class: 'lead', style: 'margin:0' }, t('noEarlier'))));
  for (const m of moments) {
    wrap.append(h('section', { class: 'card' }, h('div', { class: 'eyebrow' }, fullDate(m.date)),
      h('h2', { class: 'question', style: 'font-size:24px' }, m.question.text[lang()]),
      h('div', { class: 'who' }, t('you')), h('p', { class: 'answer', dir: 'auto' }, m.mine),
      h('div', { class: 'sep' }),
      h('div', { class: 'who' }, partnerName || t('partnerFallback')), h('p', { class: 'answer', dir: 'auto' }, m.partnerText),
      (m.reactions.mine || m.reactions.partner) && h('div', { class: 'got', style: 'margin-top:12px' }, '♡'.repeat(Number(m.reactions.mine) + Number(m.reactions.partner)))));
  }
  return wrap;
}

// resize + re-encode on the device: small uploads, and EXIF location data is stripped
async function prepPhoto(file) {
  const bmp = await createImageBitmap(file, { imageOrientation: 'from-image' });
  const k = Math.min(1, 1400 / Math.max(bmp.width, bmp.height));
  const c = document.createElement('canvas'); c.width = Math.round(bmp.width * k); c.height = Math.round(bmp.height * k);
  c.getContext('2d').drawImage(bmp, 0, 0, c.width, c.height);
  return c.toDataURL('image/jpeg', 0.82);
}

function memoriesView() {
  const wrap = h('div', null, h('div', { class: 'top' }, brand()), h('h2', { style: 'margin-bottom:18px' }, t('memTitle')));
  if (!S.memories) {
    wrap.append(loadingView());
    api('GET', '/memories').then((d) => { S.memories = d.memories; if (S.route === 'memories') render(); }).catch(() => { S.memErr = true; if (S.route === 'memories') render(); });
    return wrap;
  }
  const formHost = h('div');
  const addBtn = h('button', { class: 'fab', onclick: () => { addBtn.hidden = true; formHost.replaceChildren(form()); } }, '♡  ' + t('memAdd'));
  function form() {
    let photo = null;
    const err = h('div', { class: 'err', role: 'alert' });
    const prev = h('div', { class: 'photo-pick' });
    const file = h('input', { type: 'file', id: 'ph', accept: 'image/*', onchange: async (e) => {
      const f = e.target.files[0]; if (!f) return;
      try { photo = await prepPhoto(f); prev.replaceChildren(h('img', { src: photo, alt: '' })); pickBtn.textContent = t('memChange'); } catch { err.textContent = errText('bad_image'); }
    } });
    const pickBtn = h('label', { class: 'btn ghost', for: 'ph', style: 'margin:0;color:var(--ink)' }, t('memPhoto'));
    const f = h('form', { class: 'card', onsubmit: async (ev) => {
      ev.preventDefault(); err.textContent = '';
      const d = Object.fromEntries(new FormData(ev.target));
      try {
        const r = await api('POST', '/memories', { title: d.title, body: d.body, date: d.date || null, photo });
        S.memories = null; render(); void r;
      } catch (e) { err.textContent = e.offline ? t('offline') : errText(e.code); }
    } },
      h('label', { for: 'mt', style: 'margin-top:0' }, t('memTitleField')), h('input', { id: 'mt', name: 'title', maxlength: 80 }),
      h('label', { for: 'mb' }, t('memBody')), h('textarea', { id: 'mb', name: 'body', dir: 'auto', maxlength: 1500, style: 'min-height:96px' }),
      h('label', { for: 'md' }, t('memDate')), h('input', { id: 'md', name: 'date', type: 'date', dir: 'ltr' }),
      h('div', { style: 'margin-top:16px' }, h('div', { class: 'photo-pick' }, pickBtn, prev), file),
      err,
      h('div', { class: 'row', style: 'margin-top:18px' }, h('button', { class: 'btn', type: 'submit' }, t('memSave')),
        h('button', { class: 'link', type: 'button', onclick: () => { formHost.replaceChildren(); addBtn.hidden = false; } }, t('cancel'))));
    return f;
  }
  wrap.append(addBtn, formHost);
  if (!S.memories.length) wrap.append(h('div', { class: 'card soft center' }, icon(coupleCats()), h('p', { class: 'lead', style: 'margin:0' }, t('memEmpty'))));
  for (const m of S.memories) {
    let confirming = false;
    const delSlot = h('span');
    const drawDel = () => delSlot.replaceChildren(confirming
      ? h('span', null, h('button', { class: 'link', onclick: async () => { try { await api('DELETE', `/memories/${m.id}`); S.memories = S.memories.filter((x) => x.id !== m.id); render(); } catch { /* ignore */ } } }, t('yes')), h('button', { class: 'link', onclick: () => { confirming = false; drawDel(); } }, t('cancel')))
      : h('button', { class: 'link', 'aria-label': t('del'), onclick: () => { confirming = true; drawDel(); } }, t('del')));
    drawDel();
    wrap.append(h('article', { class: 'card mem' },
      m.hasPhoto && h('img', { src: `/api/memories/${m.id}/photo`, alt: m.title || '', loading: 'lazy' }),
      m.title && h('h3', { dir: 'auto' }, m.title),
      m.date && h('div', { class: 'when' }, fullDate(m.date)),
      m.body && h('p', { class: 'answer', dir: 'auto', style: 'font-size:16px' }, m.body),
      h('div', { class: 'row', style: 'margin-top:8px;justify-content:flex-end' }, delSlot)));
  }
  return wrap;
}

function settingsView() {
  const u = S.me.user;
  const save = async (patch, quiet) => {
    try { setMe(await api('PATCH', '/me', patch)); applyLang(); if (!quiet) toast(t('savedToast')); } catch (e) { toast(e.offline ? t('offline') : errText(e.code)); }
  };
  const name = h('input', { id: 'sn', value: u.name, maxlength: 40, autocomplete: 'given-name', onchange: async (e) => { if (e.target.value.trim()) await save({ name: e.target.value }); } });
  const time = h('input', { id: 'rt', type: 'time', value: u.notify_time, disabled: !u.notify_enabled, onchange: async (e) => { if (e.target.value) { await save({ notify_time: e.target.value }); render(); } } });
  const toggle = h('label', { class: 'switch', style: 'margin:0' }, h('input', { type: 'checkbox', checked: u.notify_enabled, 'aria-label': t('dailyReminder'), onchange: async (e) => {
    const on = e.target.checked;
    await save({ notify_enabled: on }, true);
    if (on && S.push === 'ready') await enablePush(); else if (!on && S.push === 'active') await disablePush();
    render();
  } }), h('span'));
  let pushRow;
  if (S.push === 'unsupported') pushRow = h('p', { class: 'small' }, t('pushUnsupported'));
  else if (S.push === 'denied') pushRow = h('p', { class: 'small' }, t('pushBlocked'));
  else if (S.push === 'active') pushRow = h('p', { class: 'small' }, '✓ ' + t('pushActive'));
  else if (S.push === 'ready' && u.notify_enabled) pushRow = h('button', { class: 'btn sage', onclick: enablePush }, t('pushOn'));
  return h('div', null, h('div', { class: 'top' }, brand()), h('h2', { style: 'margin-bottom:18px' }, t('setTitle')),
    h('div', { class: 'card' },
      h('label', { for: 'sn', style: 'margin-top:0' }, t('nameLabel')), name,
      h('div', { class: 'sep' }),
      h('label', { style: 'margin-top:0' }, t('language')), langSwitch(async (c) => { await save({ lang: c }, true); render(); }, u.lang)),
    h('div', { class: 'card' },
      h('div', { class: 'eyebrow' }, t('notifications')),
      h('div', { class: 'row' }, h('span', null, t('dailyReminder')), toggle),
      h('div', { class: 'row', style: 'margin-top:14px' }, h('label', { for: 'rt', style: 'margin:0' }, t('reminderTime')), time),
      pushRow && h('div', { style: 'margin-top:14px' }, pushRow)),
    h('p', { class: 'small center', style: 'margin:0 8px 18px' }, t('about')),
    h('div', { class: 'center' }, h('button', { class: 'btn ghost', onclick: async () => {
      try { if (S.push === 'active') await disablePush(); await api('POST', '/auth/logout'); } catch { /* ignore */ }
      S.me = null; S.couple = null; S.today = S.memories = S.moments = S.goals = S.checkins = null; S.lang = detectLang(); applyLang(); nav(''); render();
    } }, t('signOut'))));
}

const SHORT = { en: 'EN', fa: 'فا', sr: 'SR' };
const langBar = () => h('div', { class: 'langbar' }, h('div', { class: 'pill', role: 'group', 'aria-label': t('language') }, LANGS.map((l) => h('button', { type: 'button', lang: l.code, 'aria-pressed': String(l.code === lang()), title: l.label,
  onclick: async () => { try { setMe(await api('PATCH', '/me', { lang: l.code })); render(); } catch (e) { toast(e.offline ? t('offline') : errText(e.code)); } } }, SHORT[l.code]))));

function tabs() {
  const items = [['', 'today', t('navToday')], ['dreams', 'dreams', t('navDreams')], ['memories', 'memories', t('navMemories')], ['settings', 'settings', t('navSettings')]];
  return h('nav', { class: 'tabs', 'aria-label': 'Main' }, h('div', { class: 'bar' },
    items.map(([r, ic, label]) => h('a', { href: r ? `#/${r}` : '#/', 'aria-current': (S.route === r || (r === '' && (S.route === 'moments' || S.route === 'checkins'))) ? 'page' : null }, icon(ICONS[ic]), label))));
}

// ---------- render ----------
let rendering = 0;
function render() {
  const id = ++rendering;
  applyLang();
  $offline.textContent = STR[lang()].offline;
  $app.className = '';
  let view;
  if (S.booting) view = loadingView();
  else if (S.error && !S.me) view = errorView(boot);
  else if (!S.me) { $app.className = 'noav'; view = authView(); }
  else if (!S.couple) { $app.className = 'noav'; view = setupView(); }
  else if (S.route === 'dreams') view = dreamsView();
  else if (S.route === 'checkins') view = checkinsView();
  else if (S.route === 'memories') view = S.memErr ? errorView(() => { S.memErr = false; S.memories = null; render(); }) : memoriesView();
  else if (S.route === 'settings') view = settingsView();
  else if (S.route === 'moments') view = S.momErr ? errorView(() => { S.momErr = false; S.moments = null; render(); }) : momentsView();
  else view = todayView();
  if (id === rendering) $app.replaceChildren(S.me && S.couple ? langBar() : '', view, S.me && S.couple ? tabs() : '');
}

parseRoute();
S.lang = detectLang();
applyLang();
boot();
