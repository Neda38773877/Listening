// Builds ONE self-contained page (artifact/dist/index.html) from the same questions, strings, cats and styles as the full app.
import fs from 'node:fs';
import path from 'node:path';
const here = import.meta.dirname, root = path.join(here, '..');
const read = (p) => fs.readFileSync(path.join(root, p), 'utf8');
const lib = (p) => read(p).replace(/^export /gm, '');
let css = read('public/style.css').replace(/\/\* ---------- fonts[\s\S]*?\/\* ---------- tokens/, '/* ---------- tokens');
css += `
main{padding-bottom:calc(110px + env(safe-area-inset-bottom))}
.soft-note{font-size:13.5px;color:var(--muted);text-align:center;margin:14px 8px}
body{overscroll-behavior:none}
`;
const js = [lib('server/questions.js'), lib('public/i18n.js'), lib('public/cats.js'), lib('public/checkin-ui.js'), fs.readFileSync(path.join(here, 'app.js'), 'utf8')].join('\n');
fs.mkdirSync(path.join(here, 'dist'), { recursive: true });
fs.writeFileSync(path.join(here, 'dist/index.html'), fs.readFileSync(path.join(here, 'template.html'), 'utf8').replace('/*CSS*/', () => css).replace('/*JS*/', () => js.replace(/<\/script/gi, '<\\/script')));
console.log('built', (fs.statSync(path.join(here, 'dist/index.html')).size / 1024).toFixed(0) + ' KB');
