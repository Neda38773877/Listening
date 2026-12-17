// Shared by the full app and the link edition (inlined by artifact/build.mjs). No imports on purpose.
// Evening check-in: 3 taps + an optional note, private by default, shareable per entry. Needs-based wording
// (feelings and needs rather than blame) follows emotionally focused and nonviolent-communication practice.
const MOODS = ['close', 'okay', 'distant', 'hurt'];
const UNSAID = ['no', 'little', 'yes'];
const NEEDS = ['heard', 'closeness', 'help', 'time', 'thanks', 'space', 'none'];

export function checkinSummary({ h, t, tx }, c, fromPartner = false) {
  return h('div', { class: 'ck-sum' },
    h('div', { class: 'chips' },
      h('span', { class: 'chip on' }, t('m_' + c.mood)),
      c.unsaid !== 'no' && h('span', { class: 'chip' }, t('cUnsaid').replace(/\?$/, '') + ': ' + t('u_' + c.unsaid)),
      (c.needs || []).filter((n) => n !== 'none').map((n) => h('span', { class: 'chip' }, t('n_' + n)))),
    c.note && (fromPartner && tx ? tx(c.note, 'font-size:16px;margin-top:10px') : h('p', { class: 'answer', dir: 'auto', style: 'font-size:16px;margin-top:10px' }, c.note)));
}

function chipRow({ h }, options, label, selected, multi, onChange) {
  const row = h('div', { class: 'chips', role: 'group', 'aria-label': label });
  const draw = () => row.replaceChildren(...options.map(([value, text]) => {
    const on = multi ? selected.includes(value) : selected === value;
    return h('button', { type: 'button', class: 'chip' + (on ? ' on' : ''), 'aria-pressed': String(on), onclick: () => {
      if (multi) { selected = on ? selected.filter((v) => v !== value) : [...selected.filter((v) => v !== 'none' && value !== 'none'), value]; }
      else selected = value;
      onChange(selected); draw();
    } }, text);
  }));
  draw();
  return row;
}

/** Form (or, once saved, a summary with an Edit button). onSave(data) must return a promise. */
export function checkinCard(deps, existing, onSave) {
  const { h, t } = deps;
  const host = h('section', { class: 'card checkin' });
  let editing = !existing;
  const show = () => {
    host.replaceChildren();
    host.append(h('div', { class: 'eyebrow' }, t('checkTitle')));
    if (!editing) {
      host.append(checkinSummary(deps, existing),
        h('div', { class: 'row', style: 'margin-top:12px' }, h('span', { class: 'small' }, existing.shared ? t('cSavedShared') : t('cSaved')),
          h('button', { class: 'link', onclick: () => { editing = true; show(); } }, t('cEdit'))));
      return;
    }
    const d = { mood: existing?.mood || null, unsaid: existing?.unsaid || null, needs: [...(existing?.needs || [])], note: existing?.note || '', shared: !!existing?.shared };
    const save = h('button', { class: 'btn', type: 'submit', disabled: !(d.mood && d.unsaid) }, t('cSave'));
    const refresh = () => { save.disabled = !(d.mood && d.unsaid); };
    const err = h('div', { class: 'err', role: 'alert' });
    const note = h('textarea', { dir: 'auto', maxlength: 1000, placeholder: t('cNoteHint'), 'aria-label': t('cNote'), style: 'min-height:92px' });
    note.value = d.note; note.addEventListener('input', () => { d.note = note.value; });
    const share = h('input', { type: 'checkbox', checked: d.shared, onchange: (e) => { d.shared = e.target.checked; } });
    host.append(h('p', { class: 'small', style: 'margin:-4px 0 6px' }, t('checkLead')),
      h('form', { onsubmit: async (ev) => {
        ev.preventDefault(); if (!(d.mood && d.unsaid)) return; save.disabled = true; err.textContent = '';
        try { existing = await onSave({ mood: d.mood, unsaid: d.unsaid, needs: d.needs.length ? d.needs : ['none'], note: d.note.trim(), shared: d.shared }); editing = false; show(); }
        catch (e) { err.textContent = e?.message || ''; save.disabled = false; }
      } },
        h('label', { style: 'margin-top:8px' }, t('cMood')), chipRow(deps, MOODS.map((m) => [m, t('m_' + m)]), t('cMood'), d.mood, false, (v) => { d.mood = v; refresh(); }),
        h('label', null, t('cUnsaid')), chipRow(deps, UNSAID.map((m) => [m, t('u_' + m)]), t('cUnsaid'), d.unsaid, false, (v) => { d.unsaid = v; refresh(); }),
        h('label', null, t('cNeeds')), chipRow(deps, NEEDS.map((m) => [m, t('n_' + m)]), t('cNeeds'), d.needs, true, (v) => { d.needs = v; }),
        h('label', { for: 'ckn' }, t('cNote')), note,
        h('label', { class: 'ck-share' }, share, h('span', null, h('strong', null, t('cShare')), h('span', { class: 'small', style: 'display:block' }, t('cShareHint')))),
        err, h('div', { style: 'margin-top:14px' }, save)));
  };
  show();
  return host;
}

/** History list: days newest first. mine = [{date,...}], theirs = shared entries from the partner. */
export function checkinHistory(deps, mine, theirs, partnerName, fmtDate) {
  const { h, t } = deps;
  const dates = [...new Set([...mine.map((c) => c.date), ...theirs.map((c) => c.date)])].sort().reverse();
  if (!dates.length) return h('div', { class: 'card soft center' }, h('p', { class: 'lead', style: 'margin:0' }, t('cEmpty')));
  return h('div', null, dates.map((d) => {
    const m = mine.find((c) => c.date === d), p = theirs.find((c) => c.date === d);
    return h('section', { class: 'card' }, h('div', { class: 'eyebrow' }, fmtDate(d)),
      m && h('div', null, h('div', { class: 'who' }, t('cMine') + ' · ' + (m.shared ? t('cShared') : t('cPrivate'))), checkinSummary(deps, m)),
      m && p && h('div', { class: 'sep' }),
      p && h('div', null, h('div', { class: 'who' }, h('bdi', null, partnerName), ' · ' + t('cShared')), checkinSummary(deps, p, true)));
  }));
}
