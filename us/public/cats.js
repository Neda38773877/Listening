// Little cartoon cats — flat shapes, soft outline, same cream / blush / sage palette as the app.
const INK = '#3d3433', BLUSH = '#e9b4b0', ROSE = '#b9777a';
const HEART = 'M0 9C-14 -1 -18 -7 -18 -13c0-6 4-10 9-10 4 0 7 2 9 6 2-4 5-6 9-6 5 0 9 4 9 10 0 6-4 12-18 22z';

// head centred on (0,0); `eyes`: 'happy' | 'sleep'
const head = (fill, eyes = 'happy') => `
  <path d="M-25-12L-24-42-6-27zM25-12L24-42 6-27z" fill="${fill}" stroke="${INK}" stroke-width="2.6" stroke-linejoin="round"/>
  <path d="M-21-17L-21-34-11-25zM21-17L21-34 11-25z" fill="${BLUSH}"/>
  <ellipse cx="0" cy="0" rx="30" ry="26" fill="${fill}" stroke="${INK}" stroke-width="2.6"/>
  <g fill="none" stroke="${INK}" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round">
    ${eyes === 'happy' ? '<path d="M-15-2q5-7 10 0M5-2q5-7 10 0"/>' : '<path d="M-15-3q5 5 10 0M5-3q5 5 10 0"/>'}
    <path d="M0 8q-4 5-8 2M0 8q4 5 8 2"/>
    <path d="M-31 5h-12M-30 11l-11 4M31 5h12M30 11l11 4" opacity=".6"/>
  </g>
  <path d="M-3.5 4.5h7L0 9z" fill="${ROSE}"/>
  <circle cx="-19" cy="8" r="5" fill="${BLUSH}" opacity=".7"/><circle cx="19" cy="8" r="5" fill="${BLUSH}" opacity=".7"/>`;

const body = (fill, tail) => `
  <path d="${tail}" fill="none" stroke="${INK}" stroke-width="12" stroke-linecap="round"/>
  <path d="${tail}" fill="none" stroke="${fill}" stroke-width="7.4" stroke-linecap="round"/>
  <ellipse cx="0" cy="46" rx="27" ry="27" fill="${fill}" stroke="${INK}" stroke-width="2.6"/>
  <ellipse cx="-10" cy="68" rx="9" ry="5" fill="${fill}" stroke="${INK}" stroke-width="2.4"/>
  <ellipse cx="10" cy="68" rx="9" ry="5" fill="${fill}" stroke="${INK}" stroke-width="2.4"/>`;

const cat = (fill, tail, eyes) => body(fill, tail) + head(fill, eyes);
const svg = (vb, cls, inner, label = '') => `<svg class="${cls}" viewBox="${vb}" role="${label ? 'img' : 'presentation'}" ${label ? `aria-label="${label}"` : 'aria-hidden="true"'}>${inner}</svg>`;

/** Tiny cat face for the wordmark. */
export const catFace = () => svg('-36 -46 72 70', 'catface', head('#fffdf9'));

/** Two cats sitting close with a heart between them — used on welcome / setup / empty screens. */
export const coupleCats = () => svg('0 0 250 150', 'cats', `
  <ellipse cx="125" cy="140" rx="95" ry="6" fill="#eadfd3"/>
  <g transform="translate(82 56) rotate(-5)">${cat('#fffdf9', 'M24 62q34-2 26-34')}</g>
  <g transform="translate(168 56) scale(-1 1) rotate(-5)">${cat('#cfdac8', 'M24 62q34-2 26-34')}</g>
  <g transform="translate(125 26) scale(.55)"><path d="${HEART}" fill="${ROSE}" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/></g>`);

/** A sleepy cat for quiet states (errors, nothing here yet). */
export const sleepyCat = () => svg('0 0 150 150', 'cats small', `
  <ellipse cx="75" cy="140" rx="48" ry="6" fill="#eadfd3"/>
  <g transform="translate(75 56)">${cat('#fffdf9', 'M24 62q34-2 26-34', 'sleep')}</g>
  <g fill="${ROSE}" font-family="Georgia,serif" font-style="italic" font-size="16"><text x="112" y="30">z</text><text x="124" y="18" font-size="12">z</text></g>`);

/** Cat on the app icon (used to build icon.svg). */
export const iconMarkup = () => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-60 -62 120 112"><rect x="-60" y="-62" width="120" height="112" fill="#faf6f0"/><circle cx="0" cy="-4" r="52" fill="#f1dad4"/><g transform="translate(0 -2) scale(1.1)">${head('#fffdf9')}</g><g transform="translate(0 40) scale(.5)"><path d="${HEART}" fill="${ROSE}"/></g></svg>`;
