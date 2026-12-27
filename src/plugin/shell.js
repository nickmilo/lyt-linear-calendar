/* LYT Linear Calendar for Obsidian: the platform. GPL-3.0.
   The shared interface (src/core/ui.js) runs inside the view, as in the web app. This file gives it a place to live (PF),
   keeps settings in the plugin's data, and keeps the calendar and the vault's notes in step:
   every note with a start date (or a month, for Sometime) is an item, wherever it lives. New items become notes in the Calendar/Linear folder (set in the plugin's settings). */
var obsidian = require('obsidian');
var VIEW_TYPE = 'lyt-linear-calendar';
var S = { year: now.getFullYear(), notes: [], years: {}, cats: JSON.parse(JSON.stringify(DEF_CATS)), hidden: [], trends: [],
  set: { font: 'recursive', theme: 'auto', weekends: true, past: false, lineColor: true, condensed: true } };
var EX = { year: true, past: true };
var PLUGIN = null, VIEW = null, FOLDER = 'Calendar/Linear';   /* the ACE home for it: Calendar */
var TEMPLATE = '', TPLGONE = null;   /* the note new notes start from ('' is none), and the one last reported missing */

/* ---------- the place the interface lives ---------- */
var PF = { mac: !!(obsidian.Platform && (obsidian.Platform.isMacOS || obsidian.Platform.isIosApp)), get advanced() { return bonusOn() || !!(S && S.set && (S.set.btnPlaces || S.set.btnFocus)); },   /* Places and Focus carry their own extras (efforts, Where you've lived): on while one of them is, as on the web */
  root: null, layer: null, themeEl: null, scroller: null, scrollEl: null, signal: null, canExport: false,
  sy: function () { return PF.scroller.scrollTop; },
  vh: function () { return PF.scroller.clientHeight; },
  active: function () { return !!(PLUGIN && VIEW && PLUGIN.app.workspace.getActiveViewOfType(LinearCalendarView) === VIEW); },
  openExport: function () {},
  folder: function () { return FOLDER; },
  hasFile: function (id) { return !!FILE[id]; },
  /* the item panel shows the note's properties as Obsidian would, not raw Markdown: what the calendar writes, plus any you added yourself */
  notePreview: function (n, box) {
    box.textContent = '';
    var txt = noteText(n), m = txt.match(/^---\n([\s\S]*?)\n---/), rows = [], last = null;
    (m ? m[1].split('\n') : []).forEach(function (l) { var li = l.match(/^\s+-\s+(.*)$/);
      if (li && last) { last.v.push(unq(li[1])); return; }
      var kv = l.match(/^([^:\s][^:]*):\s*(.*)$/); if (kv) { last = { k: kv[1], v: kv[2] ? [unq(kv[2])] : [] }; rows.push(last); } });
    var path = FILE[n.id], f = path && PLUGIN.app.vault.getAbstractFileByPath(path), fc = f && PLUGIN.app.metadataCache.getFileCache(f), extra = (fc && fc.frontmatter) || {};
    var have = rows.map(function (r) { return r.k; });
    Object.keys(extra).forEach(function (k) { if (k === 'position' || have.indexOf(k) >= 0) return; var v = extra[k]; rows.push({ k: k, v: v == null ? [] : Array.isArray(v) ? v.map(String) : [String(v)] }); });
    rows.forEach(function (r) {
      var k = activeDocument.createElement('div'); k.className = 'pk'; k.textContent = r.k; box.appendChild(k);
      var v = activeDocument.createElement('div'); v.className = 'pv';
      if (!r.v.length) { var e = activeDocument.createElement('span'); e.className = 'empty'; e.textContent = 'Empty'; v.appendChild(e); }
      r.v.forEach(function (x) { var wl = String(x).match(/^\[\[([^\]|]+)(?:\|([^\]]+))?\]\]$/), t = activeDocument.createElement('span');
        if (wl) { t.className = 'plink'; t.textContent = wl[2] || wl[1]; t.title = 'Open ' + wl[1]; t.onclick = function () { PLUGIN.app.workspace.openLinkText(wl[1], path || '', 'tab'); }; }
        else { t.className = r.v.length > 1 || /^(category|collections|tags)$/i.test(r.k) ? 'tag' : ''; t.textContent = x; }
        v.appendChild(t); });
      box.appendChild(v); });
    if (f) { var o = activeDocument.createElement('button'); o.className = 'popen'; o.textContent = 'Open the full note'; o.title = path; o.onclick = function () { PLUGIN.app.workspace.getLeaf('tab').openFile(f); }; box.appendChild(o); }
    function unq(x) { x = x.trim(); if (/^".*"$/.test(x)) { try { return JSON.parse(x); } catch (e) { /* fine to skip */ } } return x; }
  },
  /* Plan, Reflection and the year note's fields show rendered, by Obsidian's own Markdown renderer */
  renderMd: function (md, el, src) { var path = FILE[src] || '', MR = obsidian.MarkdownRenderer; el.classList.add('markdown-rendered');
    try { if (MR.render) MR.render(PLUGIN.app, md, el, path, VIEW || PLUGIN); else MR.renderMarkdown(md, el, path, VIEW || PLUGIN); } catch (e) { el.textContent = md; }
    /* links in rendered text open in a tab (Cmd-click and the rest follow Obsidian's own keys), never in place of the calendar (Dec 6) */
    if (!el.__links) { el.__links = 1; el.addEventListener('click', function (e) { var a = e.target.closest && e.target.closest('a.internal-link'); if (!a) return; e.preventDefault(); e.stopPropagation();
      var to = a.getAttribute('data-href') || a.getAttribute('href'), how = obsidian.Keymap && obsidian.Keymap.isModEvent ? obsidian.Keymap.isModEvent(e) : false; PLUGIN.app.workspace.openLinkText(to, path || '', how || 'tab'); }, true);
      el.addEventListener('auxclick', function (e) { var a = e.target.closest && e.target.closest('a.internal-link'); if (!a || e.button !== 1) return; e.preventDefault(); PLUGIN.app.workspace.openLinkText(a.getAttribute('data-href') || a.getAttribute('href'), path || '', 'tab'); }, true); } },
  /* the note itself, in a real Obsidian editor (Live Preview, properties, other plugins), inside the item panel. The leaf lives in a
     split of our own that isn't part of the workspace layout (the Hover Editor technique, as Maps of the Ideaverse does it). It floats
     over a slot in the panel rather than inside it, so the calendar's styles never reach Obsidian's editor */
  noteEditor: function (n, slot) { return edShow(n, slot); },
  /* the folder new notes go to, picked from the vault's folders the way Obsidian's own settings do it */
  pickFolder: function (done) { if (!PLUGIN || !obsidian.FuzzySuggestModal) return; new FolderPick(PLUGIN.app, function (path) { FOLDER = path; save(); if (VIEW) { readVault(PLUGIN.app).then(refresh); } if (done) done(); }).open(); },
  /* the Year menu's review note: pick any note in the vault, open it in a tab */
  /* every note's name and folder, for effort suggestions; cached until the vault changes */
  noteNames: function () { if (!PLUGIN) return []; if (!NAMES) NAMES = PLUGIN.app.vault.getMarkdownFiles().map(function (f) { return { name: f.basename, folder: f.parent ? f.parent.path : '' }; }); return NAMES; },
  pickNote: function (done) { if (!PLUGIN || !obsidian.FuzzySuggestModal) return; new NotePick(PLUGIN.app, done).open(); },
  openPath: function (path) { var f = PLUGIN && PLUGIN.app.vault.getAbstractFileByPath(path); if (f) PLUGIN.app.workspace.getLeaf('tab').openFile(f); else if (PLUGIN) new obsidian.Notice('Can\u2019t find ' + path); },
  openFile: function (id) { var f = FILE[id] && PLUGIN.app.vault.getAbstractFileByPath(FILE[id]); if (f) PLUGIN.app.workspace.getLeaf('tab').openFile(f); },
  /* Auto: Play when Obsidian is light, LYT Mode when it is dark */
  themeName: function (t) { if (t === 'play' || t === 'paper' || t === 'dark') return t; return activeDocument.body.classList.contains('theme-dark') ? 'dark' : 'play'; } };
function download(blob, name) { var a = activeDocument.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; activeDocument.body.appendChild(a); a.click(); window.setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 1000); }

var ED = null, NAMES = null;   /* NAMES: the vault's note names for effort suggestions */
function edClose() { if (!ED) return; window.cancelAnimationFrame(ED.raf); try { ED.leaf.detach(); } catch (e) { /* fine to skip */ } ED.host.remove(); ED = null; }
function edShow(n, slot) {
  var app = PLUGIN && PLUGIN.app, path = FILE[n.id], f = path && app && app.vault.getAbstractFileByPath(path);
  var W = app && app.workspace;
  if (!f || !W || !W.rootSplit || typeof W.createLeafInParent !== 'function') { edClose(); return false; }
  if (!ED || ED.id !== n.id) {
    edClose();
    try {
      var Split = W.rootSplit.constructor, split = new Split(W, 'vertical');
      split.getRoot = function () { return W.rootSplit; }; split.getContainer = function () { return W.rootSplit; };
      var host = activeDocument.body.appendChild(activeDocument.createElement('div')); host.className = 'lytlc-ed'; host.appendChild(split.containerEl);
      var leaf = W.createLeafInParent(split, 0);
      ED = { id: n.id, path: path, split: split, leaf: leaf, host: host, slot: slot, raf: 0 };
      leaf.openFile(f, { state: { mode: 'source', source: false }, active: false });
    } catch (e) { console.error('LYT Linear Calendar: the note editor could not open', e); edClose(); return false; }
  }
  ED.slot = slot; edTick(); return true;
}
/* keep the editor over its slot while the panel scrolls, moves or rebuilds; close it once the slot is gone or the panel shuts */
function edTick() {
  if (!ED) return; window.cancelAnimationFrame(ED.raf);
  var s = ED.slot, aside = s && s.isConnected && s.closest('aside'), panel = aside && aside.classList.contains('open') ? aside : null;
  /* a panel that is still opening (or rebuilding) gets a moment before the editor lets go */
  if (!panel) { ED.host.classList.add('is-off'); if (!aside || (ED.off = ED.off || Date.now(), Date.now() - ED.off > 400)) { edClose(); return; } ED.raf = window.requestAnimationFrame(edTick); return; }
  ED.off = 0;
  var r = s.getBoundingClientRect(), pr = panel.getBoundingClientRect(), top = Math.max(r.top, pr.top), bot = Math.min(r.bottom, pr.bottom), h = ED.host;
  if (bot - top < 4) h.classList.add('is-off'); else {
    h.classList.remove('is-off');
    h.style.setProperty('--ed-x', r.left + 'px'); h.style.setProperty('--ed-y', top + 'px'); h.style.setProperty('--ed-w', r.width + 'px');
    h.style.setProperty('--ed-h', (bot - top) + 'px'); h.style.setProperty('--ed-full', r.height + 'px'); h.style.setProperty('--ed-shift', (r.top - top) + 'px');
  }
  ED.raf = window.requestAnimationFrame(edTick);
}

/* settings live in the plugin's data; the notes live in the vault */
var saveTimer = null;
function save() {
  window.clearTimeout(saveTimer);
  /* what the book opened is saved too (Dec 24: it wasn't, so a code had to be typed again after every restart). Whatever another device opened meanwhile is read first and kept */
  saveTimer = window.setTimeout(async function () { var p = PLUGIN; if (!p) return; if (RESET) RESET = false; else try { ownAdd(((await p.loadData()) || {}).own); } catch (e) { /* no data yet */ }
    await p.saveData({ year: S.year, cats: S.cats, hidden: S.hidden, set: S.set, folder: FOLDER, template: TEMPLATE, own: ownNow() }); }, 300);
  SYNC.later();
}

/* ---------- the vault ---------- */
var FILE = {}, PATHID = {}, SNAP = {}, SECS = {}, YSNAP = {}, TFILE = {}, TSNAP = {}, WROTE = {}, FOCF = {}, FSNAP = {};   /* Focus: effort -> its note, and what was last written there */
function snapNote(n) { return JSON.stringify([n.title || '', n.start || '', n.end || '', n.month || '', n.category || '', n.hide === true ? true : (n.hide || ''), n.plan || '', n.reflection || '', (n.effort || []).join('\u0001'), (n.landmark ? 'l' : '') + (n.milestone ? 'm' : '') + (n.spark ? 's' : '') + (n.live ? 'v' : '') + (n.show ? 'w' : '') + (n.launch ? 'r' : '') + (n.occasion ? (n.once ? 'O' : 'o') + (n.skip || []).join(',') : '')]); }
function snapYear(y) { var v = S.years[y] || {}; return JSON.stringify([v.intentions || '', v.reflection || '']); }
function inFolder(p) { return p.indexOf(FOLDER + '/') === 0; }
function mine(p) { WROTE[p] = Date.now(); }
var DBGLOG = null;   /* set by the black box: a line in debug.log */
function ours(p) { return WROTE[p] && Date.now() - WROTE[p] < 2500; }
function hasDates(fm) { if (!fm) return false; var k = [pkey('start'), 'start', pkey('month'), 'month'];
  return k.some(function (x) { var v = fm[x]; return v != null && /^\d{4}-\d{2}/.test(String(v)); }); }
/* read every dated note, the year notes and the Life Trends threads */
/* Category colors and shapes live in a note beside the events, so every device (and anyone reading the vault) sees the same ones */
var CATS_NOTE = 'Linear Calendar categories.md', CSNAP = null;
function catsPath() { return FOLDER + '/' + CATS_NOTE; }
function catsText() {
  return 'The categories of the LYT Linear Calendar and the mark each one draws. The calendar reads this note on every device: change a category in the calendar or here.\n\n' +
    '| Category | Mark | Looks like |\n| --- | --- | --- |\n' +
    S.cats.map(function (c) { return '| ' + c.name.replace(/\|/g, '/') + ' | `' + c.mark + '` | ' + markName(c.mark) + ' |'; }).join('\n') + '\n' +
    /* a legend for the Mark column (Nov 30). It's a list, not a table, so the calendar never reads it as categories */
    '\n## Legend\n\nEach mark is a shape letter followed by a colour code.\n\n' +
    '- **Shapes:** `c` is a circle, `t` is a triangle, and no letter means a square.\n' +
    '- **X\u2019s and O\u2019s:** `xo` alone draws an X, `c xo` draws an O, and `t xo` draws a triangle.\n' +
    '- **Colours:**\n' + Object.keys(MKNAME).map(function (k) { return '    - `' + k + '` ' + MKNAME[k]; }).join('\n') + '\n';
}
function readCats(text) {
  var out = [];
  text.split('\n').forEach(function (l) { if (!/^\s*\|/.test(l)) return; var c = l.split('|').slice(1, -1).map(function (x) { return x.trim(); });
    if (c.length < 2 || /^-+$/.test(c[0].replace(/[:\s]/g, '')) || /^category$/i.test(c[0])) return;
    var mk = c[1].replace(/`/g, '').trim(); if (!c[0] || !mk) return; out.push({ name: c[0], mark: mk }); });
  return out;
}
/* the categories note, found by name wherever it sits (Nov 30): each device keeps its own folder setting, so a
   laptop still set to an older folder would otherwise never see it. With more than one, the one whose folder holds
   the most notes wins (a stray copy a device wrote into an empty folder loses), then the newest; and the calendar
   adopts that note's folder, so every device writes to the same place */
function findCatsNote(app) {
  var md = app.vault.getMarkdownFiles(), all = md.filter(function (f) { return f.name === CATS_NOTE; });
  if (!all.length) return null;
  var dirOf = function (f) { return f.parent && f.parent.path && f.parent.path !== '/' ? f.parent.path : ''; };
  var held = function (f) { var d = dirOf(f) + '/'; return md.filter(function (g) { return g.path.indexOf(d) === 0; }).length; };
  all.sort(function (x, y) { return (held(y) - held(x)) || ((y.stat && y.stat.mtime || 0) - (x.stat && x.stat.mtime || 0)); });
  var f = all[0], dir = dirOf(f);
  if (dir && dir !== FOLDER) { FOLDER = dir; save(); }
  return f;
}
async function readCatsNote(app) {
  var f = findCatsNote(app); if (!f) return;
  var list; try { list = readCats(await app.vault.cachedRead(f)); } catch (e) { return; }
  if (!list.length) return;
  var next = list.map(function (c) { var old = S.cats.filter(function (k) { return k.name.toLowerCase() === c.name.toLowerCase(); })[0]; return Object.assign({}, old || {}, { id: old ? old.id : uid(), name: c.name, mark: c.mark }); });   /* keeps this device's own flags, such as tucked behind More… */
  S.cats.forEach(function (k) { if (!next.some(function (c) { return c.name.toLowerCase() === k.name.toLowerCase(); })) next.push(k); });
  S.cats = next; CSNAP = catsText();
}
async function readVault(app) {
  await readCatsNote(app);
  var notes = [], years = {}, trends = [], file = {}, pathid = {}, snap = {}, secs = {}, ysnap = {}, tfile = {}, tsnap = {}, focus = [], focf = {}, fsnap = {};
  var oldT = {}; Object.keys(TFILE).forEach(function (id) { oldT[TFILE[id]] = id; });
  var list = app.vault.getMarkdownFiles().filter(function (f) {
    var fm = (app.metadataCache.getFileCache(f) || {}).frontmatter;
    return hasDates(fm) || (fm && fm.focus != null) || (inFolder(f.path) && (/^\d{4} Linear(?: Calendar)?$/.test(f.basename) || (/\/Trends\//.test('/' + f.path.slice(FOLDER.length)) && fm && fm.stretches)));
  });
  for (var i = 0; i < list.length; i++) {
    var f = list[i], text;
    var ffm = (app.metadataCache.getFileCache(f) || {}).frontmatter;
    if (ffm && ffm.focus != null) {   /* an effort's note: its focus stretches (Nov 30) */
      var fl = focusParse(f.basename, ffm.focus); focus = focus.concat(fl); focf[f.basename] = f.path; fsnap[f.basename] = JSON.stringify(fl.map(focusLine));
      if (!hasDates(ffm)) continue; }
    try { text = await app.vault.cachedRead(f); } catch (e) { continue; }
    var r = parseMd(inFolder(f.path) ? f.path.slice(FOLDER.length + 1) : f.path, text); if (!r) continue;
    if (r.year) { if (!inFolder(f.path)) continue; years[r.year] = { intentions: r.intentions, reflection: r.reflection }; ysnap[r.year] = JSON.stringify([r.intentions || '', r.reflection || '']); continue; }
    if (r.trend) {
      var tc = r.trend.cat, c = tc ? S.cats.filter(function (k) { return k.name.toLowerCase() === tc.toLowerCase(); })[0] : null;
      if (tc && !c) { var used = S.cats.map(function (k) { return k.mark; }); c = { id: uid(), name: tc, mark: MARKS.filter(function (x) { return used.indexOf(x) < 0; })[0] || MARKS[0] }; S.cats.push(c); }
      var t = { id: oldT[f.path] || uid(), cat: c ? c.id : '', name: r.trend.name, stretches: r.trend.stretches }; if (r.trend.color) t.color = r.trend.color;
      trends.push(t); tfile[t.id] = f.path; continue; }
    r.id = PATHID[f.path] || r.id; notes.push(r);
    file[r.id] = f.path; pathid[f.path] = r.id; snap[r.id] = snapNote(r); secs[r.id] = /^##\s+(Plan|Reflection)\s*$/mi.test(text);
  }
  S.notes = notes; S.years = years; S.trends = trends; S.focus = focus; FOCF = focf; FSNAP = fsnap;
  FILE = file; PATHID = pathid; SNAP = snap; SECS = secs; YSNAP = ysnap; TFILE = tfile;
  TSNAP = {}; trendFiles().forEach(function (x) { TSNAP[x.id] = x.text; });
}
/* the Life Trends files, written the way the web app exports them */
function trendFiles() {
  var out = [];
  (S.trends || []).forEach(function (t) { var one = S.trends; S.trends = [t]; var f = buildFiles({ year: false, past: true }).filter(function (x) { return x.trend; })[0]; S.trends = one;
    if (f) out.push({ id: t.id, path: FOLDER + '/' + f.name.replace(/^Linear\//, ''), text: f.text }); });
  return out;
}
/* put text under a "## Heading" in a note, leaving everything else as it is */
function putSection(text, head, val) {
  val = (val || '').trim();
  var m = text.match(/^---\r?\n[\s\S]*?\r?\n---\r?\n?/), fm = m ? m[0] : '', body = text.slice(fm.length);
  var rx = new RegExp('(^##\\s+' + head + '\\s*$)([\\s\\S]*?)(?=^#{1,2}\\s|(?![\\s\\S]))', 'mi');
  if (rx.test(body)) body = body.replace(rx, function (all, h, rest, at) { var last = at + all.length >= body.length; return h + '\n' + (val ? val + '\n' : '') + (last ? '' : '\n'); });
  else if (val) body = body.replace(/\s*$/, '') + (body.trim() ? '\n\n' : '') + '## ' + head + '\n' + val + '\n';
  return fm + body;
}
/* ---------- a template for new notes ---------- */
/* Settings → Template for new notes: a note whose properties and layout every new note starts from. {{title}}, {{date}}, {{start}}, {{end}}, {{month}},
   {{year}} and {{category}} are filled in from the item. No template, or one that can't be found: notes are written as before */
async function templateText() {
  if (!TEMPLATE) return null;
  var f = PLUGIN.app.vault.getAbstractFileByPath(TEMPLATE);
  if (!f || f.extension !== 'md') { if (TPLGONE !== TEMPLATE) { TPLGONE = TEMPLATE; new obsidian.Notice('Linear Calendar can’t find the template ' + TEMPLATE + '. New notes get the usual layout.'); } return null; }
  TPLGONE = null; return (await PLUGIN.app.vault.cachedRead(f)).replace(/\r\n/g, '\n');
}
/* the notes to choose a template from: those in the folder set in Obsidian's own Templates settings, or every note when there is no such folder */
async function pickTemplate(done) {
  var app = PLUGIN.app, dir = '';
  try { dir = String(JSON.parse(await app.vault.adapter.read(app.vault.configDir + '/templates.json')).folder || '').replace(/^\/+|\/+$/g, ''); } catch (e) { /* the Templates plugin was never set up */ }
  var list = dir ? app.vault.getMarkdownFiles().filter(function (f) { return f.path.indexOf(dir + '/') === 0; }) : [];
  new NotePick(app, done, list.length ? list : null).open();
}
/* properties as [name, lines], so a template's own formatting stays as it was written */
function propBlocks(fm) {
  var out = [];
  fm.split('\n').forEach(function (l) { var m = l.match(/^("[^"]+"|'[^']+'|[^\s#:-][^:]*):(?=\s|$)/);
    if (m) out.push([m[1].replace(/^(["'])(.*)\1$/, '$2').trim(), l]); else if (out.length) out[out.length - 1][1] += '\n' + l; else if (l.trim()) out.push(['', l]); });
  return out;
}
function fillTemplate(text, n, yaml) {
  var t = tokens(n); if (!yaml) t.title = n.title || '';
  var fill = function (s) { return s.replace(/\{\{\s*(\w+)\s*\}\}/g, function (m, k) { return Object.prototype.hasOwnProperty.call(t, k) ? t[k] : m; }); };
  if (!yaml) return fill(text);
  return text.split('\n').map(function (l) { var m = l.match(/^(\s*(?:-|[^\s#:-][^:]*:)\s+)([^"'[].*)$/), v = m && fill(m[2]); return m && v !== m[2] ? m[1] + yv(v) : fill(l); }).join('\n');   /* a filled-in value that needs quotes gets them */
}
/* the template with this item in it. The calendar's own properties (dates, category and so on) always come from the item. The others
   come from the template, and Note properties fills in what the template leaves empty or doesn't have */
function fromTemplate(n, tpl) {
  var rx = /^---\n(?:([\s\S]*?)\n)?---(?:\n|$)/, own = [pkey('start'), pkey('end'), pkey('month'), pkey('category'), pkey('hide'), 'kind', 'effort', 'yearly', 'skip'];
  var m = tpl.match(rx), body = fillTemplate(m ? tpl.slice(m[0].length) : tpl, n), mine0 = propBlocks(noteText(n).match(rx)[1] || ''), used = {};
  var rows = propBlocks(fillTemplate((m && m[1]) || '', n, true)).map(function (b) {
    var k = b[0], c = mine0.filter(function (x) { return x[0] === k; })[0]; used[k] = 1;
    if (own.indexOf(k) >= 0) return c ? c[1] : k + ':';
    return c && /^[^\n]*:\s*$/.test(b[1]) ? c[1] : b[1]; });
  mine0.forEach(function (x) { if (!used[x[0]]) rows.push(x[1]); });
  var text = '---\n' + rows.join('\n') + '\n---\n' + body, r = parseMd('x.md', text) || {}, plan = (n.plan || '').trim(), refl = (n.reflection || '').trim();
  /* words the item already has (a copy, or a deletion undone) go in their place; a note without Plan and Reflection: its body is the Plan */
  if (plan && plan !== r.plan) text = hasSecs(text) || refl ? putSection(text, 'Plan', plan) : text.slice(0, text.length - body.length) + plan + '\n';
  if (refl && refl !== r.reflection) text = putSection(text, 'Reflection', refl);
  return text;
}
function hasSecs(text) { return /^##\s+(Plan|Reflection)\s*$/mi.test(text); }
/* what the template put under Plan and Reflection is the item's now, in the steps undo and redo go through too: else the next change, or an undo, would clear it from the note */
function takeText(n, path, text) {
  var r = parseMd(inFolder(path) ? path.slice(FOLDER.length + 1) : path, text), was = [n.plan || '', n.reflection || '']; if (!r) return;
  var put = function (x) { if ((x.plan || '') === was[0]) x.plan = r.plan; if ((x.reflection || '') === was[1]) x.reflection = r.reflection; return x; };
  put(n);
  HIST.u.concat(HIST.r).forEach(function (s) { var p = s.n[n.id]; if (p) s.n[n.id] = p.map(function (j) { return j && JSON.stringify(put(JSON.parse(j))); }); });
  if (HIST.last && HIST.last.n[n.id]) HIST.last.n[n.id] = JSON.stringify(put(JSON.parse(HIST.last.n[n.id])));
}
function freePath(p) { var vault = PLUGIN.app.vault, base = p.replace(/\.md$/, ''), i = 2; while (vault.getAbstractFileByPath(p)) { p = base + ' ' + i + '.md'; i++; } return p; }
async function ensureFolder(p) { var dir = p.split('/').slice(0, -1).join('/'), vault = PLUGIN.app.vault, acc = '';
  for (var part of dir.split('/')) { acc = acc ? acc + '/' + part : part; if (!vault.getAbstractFileByPath(acc)) { try { await vault.createFolder(acc); } catch (e) { /* fine to skip */ } } } }
function typing() { var a = activeDocument.activeElement; return !!(a && (a.tagName === 'INPUT' || a.tagName === 'TEXTAREA') && ((PF.layer && PF.layer.contains(a)) || (PF.root && PF.root.contains(a)))); }

var SYNC = {
  timer: null, busy: false, again: false,
  later: function () { window.clearTimeout(SYNC.timer); SYNC.timer = window.setTimeout(SYNC.run, 700); },
  run: async function () {
    if (!PLUGIN || !SYNC.ready) return;
    if (SYNC.busy) { SYNC.again = true; return; }
    SYNC.busy = true;
    try { await SYNC.write(); } catch (e) { console.error('LYT Linear Calendar', e); new obsidian.Notice('Linear Calendar couldn’t save a note: ' + e.message); }
    SYNC.busy = false;
    if (SYNC.again) { SYNC.again = false; SYNC.later(); }
  },
  write: async function () {
    var app = PLUGIN.app, vault = app.vault, fmgr = app.fileManager, held = typing(), e = exo(), live = {}, retry = false;
    for (var n of S.notes.slice()) {
      live[n.id] = 1;
      var p = FILE[n.id], f = p && vault.getAbstractFileByPath(p);
      if (!f) {   /* a new item: a note once it has a name and nobody is typing it */
        if (!(n.title || '').trim() || held) continue;
        /* a file already at this name that is the same item (same name, dates and category: the calendar read it back in under another id
           before this one was linked) is adopted, never doubled as "Name 2" (Dec 8: launches in YT came out twice, one without its mark) */
        var bp = FOLDER + '/' + fileName(n, {}), bf = vault.getAbstractFileByPath(bp), tw = bf && PATHID[bp] && find(PATHID[bp]);
        if (bf && (!PATHID[bp] || (tw && tw !== n && (tw.title || '') === (n.title || '') && tw.start === n.start && tw.end === n.end && tw.category === n.category))) {
          if (tw && tw !== n) { S.notes = S.notes.filter(function (x) { return x !== tw; }); SNAP[n.id] = SNAP[tw.id]; SECS[n.id] = SECS[tw.id]; delete FILE[tw.id]; delete SNAP[tw.id]; }
          FILE[n.id] = bp; PATHID[bp] = n.id; f = bf; if (typeof DBGLOG === 'function') DBGLOG('adopted ' + bp + (tw ? ' (a twin was read back in)' : ''));
        } else {
        var tpl = await templateText(), np = freePath(bp), txt = tpl == null ? noteText(n) : fromTemplate(n, tpl);
        await ensureFolder(np); mine(np); f = await vault.create(np, txt);
        if (typeof DBGLOG === 'function') DBGLOG('created ' + np + (np !== bp ? ' (name taken)' : ''));
        FILE[n.id] = np; PATHID[np] = n.id; if (tpl != null) takeText(n, np, txt); SNAP[n.id] = snapNote(n); SECS[n.id] = hasSecs(txt); continue; } }
      if (SNAP[n.id] === snapNote(n)) continue;
      var old = JSON.parse(SNAP[n.id] || '[]');
      if (old[1] !== (n.start || '') || old[2] !== (n.end || '') || old[3] !== (n.month || '') || old[4] !== (n.category || '') || old[5] !== (n.hide === true ? true : (n.hide || '')) || (old[8] || '') !== (n.effort || []).join('\u0001') || (old[9] || '') !== (n.landmark ? 'l' : '') + (n.milestone ? 'm' : '') + (n.spark ? 's' : '') + (n.live ? 'v' : '') + (n.show ? 'w' : '') + (n.launch ? 'r' : '') + (n.occasion ? (n.once ? 'O' : 'o') + (n.skip || []).join(',') : '')) {
        mine(f.path);
        await fmgr.processFrontMatter(f, function (fm) {
          function put(id, def, v) { var k = pkey(id) || def; if (v) fm[k] = v; else delete fm[k]; if (k !== def && fm[def] != null && !v) delete fm[def]; }
          put('start', 'start', n.start || ''); put('end', 'end', n.start && n.end && n.end !== n.start ? n.end : '');
          put('month', 'month', !n.start && n.month ? n.month : '');
          var c = cat(n.category); put('category', 'category', c ? [e.catAs === 'link' ? '[[' + clean(c.name) + ']]' : c.name] : '');
          put('hide', 'hide-name', n.hide === true ? true : (n.hide || ''));   /* true, or a stand-in name shown in place of the title */
          put('kind', 'kind', dayKind(n) || '');   /* one property: kind is landmark, milestone or occasion (Nov 30) */
          delete fm.landmark; delete fm.milestone; delete fm.occasion; delete fm.spark; delete fm.live; delete fm.show; delete fm.launch;
          if (n.occasion && n.once) fm.yearly = false; else delete fm.yearly; if (n.occasion && n.skip && n.skip.length) fm.skip = n.skip.slice(); else delete fm.skip;   /* years an occasion moved for that year only */   /* occasions repeat every year; yearly: false only for a one-time one (Nov 30) */   /* the short-lived booleans move into kind */
          put('effort', 'effort', n.effort && n.effort.length ? n.effort.map(function (x) { return '[[' + x + ']]'; }) : '');   /* efforts, as links (Nov 30) */
        });
      }
      if (old[6] !== (n.plan || '') || old[7] !== (n.reflection || '')) {
        var hadSecs = SECS[n.id]; mine(f.path);
        await vault.process(f, function (text) {
          if (!hadSecs && old[7] === (n.reflection || '')) {   /* a note without Plan and Reflection: its body is the Plan */
            var m = text.match(/^---\r?\n[\s\S]*?\r?\n---\r?\n?/), fm = m ? m[0] : ''; return fm + (n.plan || '').trim() + '\n'; }
          return putSection(putSection(text, 'Plan', n.plan), 'Reflection', n.reflection); });
        if (!hadSecs && old[7] !== (n.reflection || '')) SECS[n.id] = true;
      }
      /* the name (or Sometime and back) changed: the file follows, and Obsidian updates links to it */
      /* the file follows the name and dates only while it still carries the name the calendar gave it; names you chose stay */
      if (!held && (n.title || '').trim()) {
        var on = { title: old[0], category: old[4] }; if (old[1]) { on.start = old[1]; if (old[2]) on.end = old[2]; } else on.month = old[3];
        var was = f.path, oldName = fileName(on, {}), newName = fileName(n, {});
        var wb = was.split('/').pop().replace(/\.md$/, ''), ok = was.slice(-oldName.split('/').pop().length) === oldName.split('/').pop();
        /* a calendar-style name whose date went stale (the date changed in the note's properties) still follows the name (Nov 30) */
        if (!ok && old[0] && titleFrom(wb, on.start ? (on.end && on.end > on.start ? 'span' : 'one') : 'some') === old[0] && wb !== clean(old[0])) ok = true;
        if (oldName !== newName && ok) {
          var want = inFolder(was) ? FOLDER + '/' + newName : was.replace(/[^/]*$/, '') + newName.split('/').pop();
          if (want !== was) { want = freePath(want); await ensureFolder(want); mine(was); mine(want); if (typeof DBGLOG === 'function') DBGLOG('renamed ' + was + ' -> ' + want); await fmgr.renameFile(f, want);
            delete PATHID[was]; FILE[n.id] = want; PATHID[want] = n.id; } }
      }
      /* while someone is typing, a new name waits: keep the old name in the snapshot so the file is renamed once typing stops (Nov 30: renames were being dropped) */
      if (held && (n.title || '') !== old[0]) { var sn = JSON.parse(snapNote(n)); sn[0] = old[0]; SNAP[n.id] = JSON.stringify(sn); retry = true; }
      else SNAP[n.id] = snapNote(n);
    }
    if (retry) SYNC.later();
    /* the categories note follows the calendar's categories (written once there is a note to sit beside) */
    var ct = catsText();
    if (ct !== CSNAP && (S.notes.length || vault.getAbstractFileByPath(catsPath()))) { var cp = catsPath(), cf = vault.getAbstractFileByPath(cp); mine(cp);
      if (cf) await vault.modify(cf, ct); else { await ensureFolder(cp); await vault.create(cp, ct); } CSNAP = ct; }
    /* deleted in the calendar: the note goes to the trash (Obsidian's or the system's, as set in Obsidian) */
    for (var id of Object.keys(FILE)) { if (live[id]) continue;
      var df = vault.getAbstractFileByPath(FILE[id]); if (df) { mine(df.path); await fmgr.trashFile(df); }
      delete PATHID[FILE[id]]; delete FILE[id]; delete SNAP[id]; delete SECS[id]; }
    /* year notes */
    for (var y of Object.keys(S.years)) { if (YSNAP[y] === snapYear(y)) continue;
      var yp = FOLDER + '/' + yearNote(y) + '.md', yold = FOLDER + '/' + y + ' Linear.md', yf = vault.getAbstractFileByPath(yp) || vault.getAbstractFileByPath(yold); if (yf) yp = yf.path; var v = S.years[y] || {}; mine(yp);
      if (yf) await vault.process(yf, function (text) { return putSection(putSection(text, 'Intentions', v.intentions), 'Reflection', v.reflection); });
      else if ((v.intentions || '').trim() || (v.reflection || '').trim()) { await ensureFolder(yp); await vault.create(yp, yearText(y)); }
      YSNAP[y] = snapYear(y); }
    /* Life Trends threads: these files belong to the calendar, so they are written whole */
    var tl = {};
    for (var tf of trendFiles()) { tl[tf.id] = 1; if (TSNAP[tf.id] === tf.text) continue;   /* a thread is only written when it changed in the calendar */
      var cur = TFILE[tf.id] && vault.getAbstractFileByPath(TFILE[tf.id]);
      if (cur && cur.path !== tf.path) { var to = freePath(tf.path); await ensureFolder(to); mine(cur.path); mine(to); await fmgr.renameFile(cur, to); tf.path = to; }
      mine(tf.path);
      if (cur) await vault.modify(cur, tf.text); else { var ex = vault.getAbstractFileByPath(tf.path); if (ex) await vault.modify(ex, tf.text); else { await ensureFolder(tf.path); await vault.create(tf.path, tf.text); } }
      TFILE[tf.id] = tf.path; TSNAP[tf.id] = tf.text; }
    /* Focus: each effort's stretches go on the effort's own note as a focus property; a note is made in Efforts/ only when none exists */
    var fg = {}; (S.focus || []).forEach(function (x) { (fg[x.eff] = fg[x.eff] || []).push(x); });
    var effs = Object.keys(fg).concat(Object.keys(FSNAP).filter(function (k) { return !fg[k]; }));
    for (var eff of effs) {
      var lines = (fg[eff] || []).slice().sort(function (a, b) { return a.from < b.from ? -1 : 1; }).map(focusLine), ser = JSON.stringify(lines);
      if (FSNAP[eff] === ser) continue;
      var ef = FOCF[eff] && vault.getAbstractFileByPath(FOCF[eff]);
      if (!ef) ef = app.metadataCache.getFirstLinkpathDest(eff, '');
      if (!ef) { if (!lines.length) { delete FSNAP[eff]; continue; } var npf = freePath(FOLDER + '/Efforts/' + clean(eff) + '.md'); await ensureFolder(npf); mine(npf); ef = await vault.create(npf, '---\nfocus:\n---\n'); }
      mine(ef.path); await fmgr.processFrontMatter(ef, function (fm) { if (lines.length) fm.focus = lines; else delete fm.focus; });
      if (!lines.length && ef.path.indexOf(FOLDER + '/Efforts/') === 0) { var left = (await vault.read(ef)).replace(/^---\s*---\s*/, '').trim(); if (!left || /^---\s*\n---$/.test(left)) { mine(ef.path); await fmgr.trashFile(ef); } }   /* a note the calendar made, now empty, goes to the trash */
      if (lines.length) { FOCF[eff] = ef.path; FSNAP[eff] = ser; } else { delete FOCF[eff]; delete FSNAP[eff]; } }
    for (var tid of Object.keys(TFILE)) { if (tl[tid]) continue; var tff = vault.getAbstractFileByPath(TFILE[tid]); if (tff) { mine(tff.path); await fmgr.trashFile(tff); } delete TFILE[tid]; delete TSNAP[tid]; }
  }
};

/* ---------- the view ---------- */
var FLOATING = ['panel', 'setdd', 'veil', 'toast'];
/* Obsidian shows a tooltip for anything with an aria-label (a pop-up said "Edit item" under the mouse). The web app's names stay
   for screen readers: an element with a title keeps the title as its name; others point to a hidden label instead. */
var TIPS = {}, tipN = 0;
function untip(box, labels) {
  box.querySelectorAll('[aria-label]').forEach(function (x) {
    var s = x.getAttribute('aria-label'); x.removeAttribute('aria-label');
    if (x.getAttribute('title')) return;
    var id = TIPS[s]; if (!id || !activeDocument.getElementById(id)) { id = TIPS[s] = 'lytlc-lbl-' + (++tipN); var sp = labels.appendChild(activeDocument.createElement('span')); sp.id = id; sp.className = 'sr'; sp.textContent = s; }
    x.setAttribute('aria-labelledby', id); });
}
function refresh() { if (!VIEW) return; histBase(); renderCats(); renderYear(); if (typeof shapeSync === 'function') shapeSync(); }

/* the Year menu's review note: notes ranked by their name, not their path (Nov 30), so typing 2026 puts a
   note called "2026" first, then names starting with 2026, then everything else that matches */
class NotePick extends (obsidian.SuggestModal || class {}) {
  constructor(app, cb, only) { super(app); this.cb = cb; this.only = only; this.setPlaceholder && this.setPlaceholder(only ? 'Choose a template' : 'Type a note name'); this.limit = 60; }   /* only: pick from these notes instead of the whole vault */
  getSuggestions(q) {
    q = (q || '').trim().toLowerCase(); var files = this.only ? this.only.slice() : this.app.vault.getMarkdownFiles();
    if (!q && this.only) return files.sort(function (a, b) { return a.path.localeCompare(b.path); });
    if (!q) return files.sort(function (a, b) { return b.stat.mtime - a.stat.mtime; }).slice(0, 60);
    var out = [];
    files.forEach(function (f) { var n = f.basename.toLowerCase(), p = f.path.toLowerCase(), r;
      if (n === q) r = 0; else if (n.indexOf(q) === 0) r = 1; else if (n.indexOf(q) >= 0) r = 2; else if (p.indexOf(q) >= 0) r = 3; else return;
      out.push({ f: f, r: r, l: n.length }); });
    out.sort(function (a, b) { return a.r - b.r || a.l - b.l || a.f.path.localeCompare(b.f.path); });
    return out.slice(0, 60).map(function (x) { return x.f; });
  }
  renderSuggestion(f, el) { el.createDiv({ text: f.basename }); var d = f.parent && f.parent.path !== '/' ? f.parent.path : ''; if (d) el.createEl('small', { text: d, cls: 'lytlc-pick-dir' }); }
  onChooseSuggestion(f) { this.cb(f.path); }
}
class FolderPick extends (obsidian.FuzzySuggestModal || class {}) {
  constructor(app, cb) { super(app); this.cb = cb; this.setPlaceholder && this.setPlaceholder('Choose the folder for new notes'); }
  getItems() { return this.app.vault.getAllLoadedFiles().filter(function (f) { return f.children && f.path && f.path !== '/'; }); }
  getItemText(f) { return f.path; }
  onChooseItem(f) { this.cb(f.path); }
}
/* styles.css is in: it sets this on the view (plugin.css) */
function styled(c) { return getComputedStyle(c).getPropertyValue('--lytlc-styled').trim() === '1'; }
class LinearCalendarView extends obsidian.ItemView {
  constructor(leaf, plugin) { super(leaf); this.plugin = plugin; this.timer = null; }
  getViewType() { return VIEW_TYPE; }
  getDisplayText() { return 'Linear calendar'; }
  getIcon() { return 'calendar-range'; }
  async onOpen() {
    var self = this, c = this.contentEl;
    if (VIEW && VIEW !== this) { c.empty(); c.createDiv({ text: 'The linear calendar is open in another tab.' }); return; }
    VIEW = this; this.ac = new AbortController();
    c.empty(); c.addClass('lytlc');
    /* the calendar's fixed skeleton (src/core/app.html, built in, no user text), parsed and added as elements (Dec 23) */
    c.prepend.apply(c, Array.from(new DOMParser().parseFromString(APP_HTML, 'text/html').body.childNodes));
    /* pop-ups and cards float over the whole window, so they live outside the pane */
    var layer = activeDocument.body.appendChild(activeDocument.createElement('div')); layer.className = 'lytlc lytlc-layer';
    FLOATING.forEach(function (id) { var x = c.querySelector('#' + id); if (x) layer.appendChild(x); });
    this.layer = layer;
    var mirror = function () { ['data-lc-theme', 'data-font'].forEach(function (a) { var v = c.getAttribute(a); if (v) layer.setAttribute(a, v); }); layer.style.cssText = c.style.cssText; };
    this.mo = new MutationObserver(mirror); this.mo.observe(c, { attributes: true, attributeFilter: ['data-lc-theme', 'data-font', 'style'] });
    var labels = layer.appendChild(activeDocument.createElement('div')); labels.hidden = true;
    var tidy = function () { untip(c, labels); untip(layer, labels); };
    this.tips = new MutationObserver(tidy); [c, layer].forEach(function (x) { self.tips.observe(x, { subtree: true, childList: true, attributes: true, attributeFilter: ['aria-label'] }); });
    /* renaming a focus effort: a note the calendar made in Efforts/ is renamed with it (links follow); any other note keeps its name and the focus moves to the new name's note */
    PF.renameEffort = function (a, b) { var p = FOCF[a], f = p && self.app.vault.getAbstractFileByPath(p); if (!f || p.indexOf(FOLDER + '/Efforts/') !== 0 || self.app.metadataCache.getFirstLinkpathDest(b, '')) return;
      var to = freePath(FOLDER + '/Efforts/' + clean(b) + '.md'); mine(p); mine(to); FOCF[b] = to; FSNAP[b] = FSNAP[a]; delete FOCF[a]; delete FSNAP[a]; self.app.fileManager.renameFile(f, to); };
    PF.root = c; PF.themeEl = c; PF.mobile = !!(obsidian.Platform && obsidian.Platform.isMobile); PF.desktop = !(obsidian.Platform && obsidian.Platform.isMobile); var ap = this.app, mem = {}; PF.lsGet = function (k) { return ap.loadLocalStorage ? ap.loadLocalStorage(k) : mem[k]; }; PF.lsSet = function (k, v) { if (ap.saveLocalStorage) ap.saveLocalStorage(k, v); else mem[k] = v; };   /* Obsidian's per-vault storage, not the browser's (Dec 23) */   /* phones and tablets: header and categories fold behind carets (Dec 5) */ PF.scroller = c; PF.scrollEl = c; PF.layer = layer; PF.signal = this.ac.signal;
    layer.addEventListener('focusout', function () { SYNC.later(); }, { signal: this.ac.signal });
    /* after an update Obsidian starts this code before it adds styles.css. Drawn then, the year was measured without its styles: every event sat far to the
       right and the calendar opened in the wrong year. So it waits for them, out of sight; if they never come, it draws anyway */
    var bare = !styled(c); if (bare) { c.style.visibility = 'hidden'; layer.hidden = true; }
    await readVault(this.app);
    for (var tries = 0; !styled(c) && tries < 60; tries++) await new Promise(function (r) { window.setTimeout(r, 25); });
    if (VIEW !== this) return;
    if (bare) { c.style.visibility = ''; layer.hidden = false; }
    SYNC.ready = true;
    initUI(); livedSync(); mirror(); tidy();
    /* the debug black box (Dec 6–8) was removed before the community submission (Dec 23): no Node fs, no log file. */
    /* only a change to a note the calendar reads brings a reload (Dec 6: typing in any other note beside the calendar re-read the whole
       vault and redrew the year every couple of seconds, which slowed typing and once blanked Obsidian's window) */
    var matters = function (f, data, cache) { if (!f || !f.path) return true; if (f.extension && f.extension !== 'md') return false; if (PATHID[f.path] || inFolder(f.path)) return true;
      var fm = (cache || self.app.metadataCache.getFileCache(f) || {}).frontmatter; if (hasDates(fm) || (fm && fm.focus != null)) return true;
      var cn = findCatsNote(self.app); if (cn && cn.path === f.path) return true;
      return Object.keys(FOCF).some(function (k) { return FOCF[k] === f.path; }) || Object.keys(TFILE).some(function (k) { return TFILE[k] === f.path; }); };
    /* one calendar note changed: read just that note. Only Plan or Reflection changed? Nothing to redraw. Its dates, name or
       category changed? Redraw, still without re-reading the vault (Dec 6) */
    var quick = async function (f) { var id = PATHID[f.path], n = id && find(id); if (!n) return false;
      var fm = (self.app.metadataCache.getFileCache(f) || {}).frontmatter; if (!hasDates(fm) || (fm && fm.focus != null)) return false;
      var text; try { text = await self.app.vault.cachedRead(f); } catch (e) { return false; }
      var r = parseMd(inFolder(f.path) ? f.path.slice(FOLDER.length + 1) : f.path, text); if (!r || r.year || r.trend) return false;
      r.id = id; var ns = snapNote(r), os = SNAP[id]; SECS[id] = /^##\s+(Plan|Reflection)\s*$/mi.test(text); if (ns === os) return true;
      var a = JSON.parse(os || '[]'), b = JSON.parse(ns); a[6] = b[6]; a[7] = b[7]; var onlyText = JSON.stringify(a) === ns;
      Object.keys(n).forEach(function (k) { delete n[k]; }); Object.assign(n, r); SNAP[id] = ns;
      if (!onlyText) { histBase(); renderYear(); } return true; };
    var pend = {};
    var later = function (f, data, cache) { if (f && ours(f.path)) return; if (!matters(f, data, cache)) return; if (f && f.path) pend[f.path] = f; else pend['*'] = 1; window.clearTimeout(self.timer); self.timer = window.setTimeout(async function again() {
      if (drag || typing() || SYNC.busy) { self.timer = window.setTimeout(again, 800); return; }
      var ps = Object.keys(pend), fs = ps.map(function (k) { return pend[k]; }); pend = {};
      if (ps.length && ps.length <= 3 && ps.indexOf('*') < 0) { var all = true; for (var i = 0; i < fs.length; i++) { if (!(await quick(fs[i]))) { all = false; break; } } if (all) return; }
      readVault(self.app).then(refresh); }, 900); };
    this.registerEvent(this.app.metadataCache.on('changed', later));
    this.registerEvent(this.app.vault.on('create', function () { NAMES = null; }));
    this.registerEvent(this.app.vault.on('delete', function () { NAMES = null; }));
    this.registerEvent(this.app.vault.on('rename', function () { NAMES = null; }));
    this.registerEvent(this.app.vault.on('create', function (f) { if (f.extension === 'md') later(f); }));
    this.registerEvent(this.app.vault.on('delete', later));
    this.registerEvent(this.app.vault.on('rename', function (f, oldPath) {
      var id = PATHID[oldPath]; if (id) { delete PATHID[oldPath]; PATHID[f.path] = id; FILE[id] = f.path; }
      Object.keys(TFILE).forEach(function (k) { if (TFILE[k] === oldPath) TFILE[k] = f.path; });
      later(f); }));
    this.registerEvent(this.app.workspace.on('css-change', function () { applySet(); }));
  }
  onResize() { if (VIEW === this && typeof relayout === 'function') relayout(); }
  async onClose() {
    if (VIEW !== this) return;
    window.clearTimeout(this.timer); window.clearTimeout(SYNC.timer); await SYNC.run();
    if (this.ac) this.ac.abort(); if (this.mo) this.mo.disconnect(); if (this.tips) this.tips.disconnect(); if (this.layer) this.layer.remove();
    edClose(); VIEW = null; SYNC.ready = false; PF.signal = null;
  }
}

class LinearCalendarPlugin extends obsidian.Plugin {
  async onload() {
    PLUGIN = this;
    var d = (await this.loadData()) || {};
    if (d.cats) S.cats = d.cats; if (d.hidden) S.hidden = d.hidden; if (d.year) S.year = d.year; if (d.folder) FOLDER = d.folder; TEMPLATE = d.template || '';
    ownAdd(d.own);
    if (d.set) Object.keys(d.set).forEach(function (k) { S.set[k] = d.set[k]; });
    if (S.set.colors) delete S.set.colors; delete S.set.harp;
    advSettle();
    var self = this;
    this.registerView(VIEW_TYPE, function (leaf) { return new LinearCalendarView(leaf, self); });
    this.addRibbonIcon('calendar-range', 'Open linear calendar', function () { self.open(); });
    this.addCommand({ id: 'open', name: 'Open linear calendar', callback: function () { self.open(); } });
    var tab = this.tab = new LinearCalendarSettings(this.app, this); this.addSettingTab(tab);
    this.registerObsidianProtocolHandler('lyt-linear-calendar', function (q) { fromPass(q, tab); });   /* LYT Pass's "Open Obsidian" lands here */
  }
  onunload() { ['lc-mkdefs'].forEach(function (id) { var x = activeDocument.getElementById(id); if (x) x.remove(); }); }
  async open() {
    var ws = this.app.workspace, leaf = ws.getLeavesOfType(VIEW_TYPE)[0];
    if (!leaf) { leaf = ws.getLeaf(true); await leaf.setViewState({ type: VIEW_TYPE, active: true }); }
    ws.revealLeaf(leaf);
  }
}
/* Obsidian's settings: only what the calendar's own settings can't hold */
class LinearCalendarSettings extends obsidian.PluginSettingTab {
  constructor(app, plugin) { super(app, plugin); }
  display() {
    var c = this.containerEl; c.empty();
    new obsidian.Setting(c).setName('Folder for new notes').setDesc('New items become notes here. Notes elsewhere with a start date or month show too, and stay where they are.')
      .addText(function (t) { t.setPlaceholder('Calendar/Linear').setValue(FOLDER).onChange(function (v) { v = (v || '').trim().replace(/^\/+|\/+$/g, ''); if (!v) return; FOLDER = v; save(); }); });
    new obsidian.Setting(c).setName('Template for new notes').setDesc('Optional. New notes start with this note’s properties and layout. Choose lists the notes in your Templates folder, if Obsidian has one set. A template can use {{title}}, {{date}}, {{start}}, {{end}}, {{month}}, {{year}} and {{category}}. Keep the headings “## Plan” and “## Reflection” so the calendar can find them.')
      .addText(function (t) { t.setPlaceholder('None').setValue(TEMPLATE).onChange(function (v) { v = (v || '').trim().replace(/^\/+|\/+$/g, ''); TEMPLATE = v && !/\.md$/i.test(v) ? v + '.md' : v; save(); }); })
      .addButton((b) => { b.setButtonText('Choose').onClick(() => pickTemplate((path) => { TEMPLATE = path; save(); this.display(); })); });
    new obsidian.Setting(c).setName('Theme').setDesc('Auto uses Play when Obsidian is light and LYT Mode when it is dark. The calendar’s own Theme card picks one for good.')
      .addDropdown(function (d) { d.addOption('auto', 'Auto').addOption('play', 'Play').addOption('paper', 'Soft Paper').addOption('dark', 'LYT Mode').setValue(S.set.theme || 'auto').onChange(function (v) { S.set.theme = v; save(); if (VIEW) applySet(); }); });
    bookSettings(c, () => this.display());
  }
}
module.exports = LinearCalendarPlugin;
