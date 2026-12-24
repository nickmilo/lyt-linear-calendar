// Build main.js (the shared markup as APP_HTML, core.js, ui.js, then the plugin platform) and styles.css from src/core (shared with the web app) and src/plugin.
// The core is plain JS included as source into one closure with the plugin shell, so no bundler or dependencies are needed: `npm run build` (or `node tools/build.mjs`).
// styles.css scopes the core's styles to the view as .lytlc:not(#lytlc-x): the :not(#…) adds an id's weight, so the calendar's own rules beat
// Obsidian's (its buttons are inline-flex and centred, its inputs rounded) wherever both set something. A reset (src/plugin/reset.css) goes first to undo
// the Obsidian button and field styles the web app never sets. It leaves out rules Obsidian's review flags (!important, :has, clip-path, text-decoration,
// scrollbar-width, all:) and the web page's print and body rules.
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const R = join(dirname(fileURLToPath(import.meta.url)), '..');
const read = (p) => readFileSync(join(R, p), 'utf8');
const P = '.lytlc:not(#lytlc-x)';

const core = 'var APP_HTML=' + JSON.stringify(read('src/core/app.html')) + ';\n' + read('src/core/core.js') + '\n' + read('src/core/ui.js');
const shell = read('src/plugin/shell.js').replace('module.exports = LinearCalendarPlugin;', () => read('src/plugin/unlock.js') + 'module.exports = LinearCalendarPlugin;');
writeFileSync(join(R, 'main.js'), '/* LYT Linear Calendar for Obsidian. GPL-3.0. Built by tools/build.mjs from src/core and src/plugin; edit those, not this file. */\n(function () {\n' + core + '\n' + shell + '\n})();\n');

const BANNED = /!important|:has\(|clip-path|text-decoration|scrollbar-width|(^|[;{\s])all\s*:/;
function scope(sel) {
  sel = sel.trim();
  if ([':root', 'html', 'body', 'html,body'].includes(sel)) return P;
  let m = sel.match(/^(\[data-font="\w+"\])(\s+body)?(\s.*)?$/);
  if (m) return P + m[1] + (m[3] || '');
  m = sel.match(/^body((?:\.[\w-]+)+)(.*)$/);
  if (m) return P + m[1] + m[2];
  if (sel.startsWith('body') || sel.includes(' body') || sel.startsWith('html')) return null;
  if (sel === '*') return P + ' *';
  m = sel.match(/^(\[data-lc-theme="\w+"\])(.*)$/);
  if (m) return P + m[1] + m[2];
  return P + ' ' + sel;
}
function rules(css) {
  let i = 0; const out = [];
  css = css.replace(/\/\*[\s\S]*?\*\//g, '');
  while (i < css.length) {
    const j = css.indexOf('{', i);
    if (j < 0) break;
    const head = css.slice(i, j).trim();
    if (head.startsWith('@')) {
      let depth = 1, k = j + 1;
      while (depth && k < css.length) { depth += css[k] === '{' ? 1 : css[k] === '}' ? -1 : 0; k++; }
      if (!head.startsWith('@media print')) {
        const inner = rules(css.slice(j + 1, k - 1));
        if (inner.length) out.push(head + '{' + inner.join('') + '}');
      }
      i = k; continue;
    }
    const k = css.indexOf('}', j); const body = css.slice(j + 1, k); i = k + 1;
    if (BANNED.test(body)) continue;
    const sels = head.split(',').map(scope).filter(Boolean);
    if (sels.length) out.push(sels.join(',') + '{' + body.trim() + '}\n');
  }
  return out;
}
const weigh = (s) => s.replace(/\.lytlc(?![\w-])/g, P);
const css = weigh(read('src/plugin/reset.css')) + rules(read('src/core/core.css')).join('') + weigh(read('src/plugin/plugin.css'));
// The calendar's font, Recursive, from Google Fonts (disclosed in the README). An @import here, not a <link> the code adds (Obsidian's review forbids that).
const FONT = "@import url('https://fonts.googleapis.com/css2?family=Recursive:slnt,wght,CASL,CRSV,MONO@-15..0,300..1000,0..1,0..1,0..1&display=swap');\n";
writeFileSync(join(R, 'styles.css'), '/* LYT Linear Calendar for Obsidian. GPL-3.0. Built by tools/build.mjs; edit src/core/core.css or src/plugin/plugin.css. */\n' + FONT + css);
const bad = css.split('\n').filter((l) => BANNED.test(l));
console.log('built main.js and styles.css; lint-flagged rules left: ' + bad.length);
