/* LYT Linear Calendar for Obsidian: opening what comes with the book (Dec 24). GPL-3.0.
   One way in: a LYT Pass from lytpass.com (Nick, Dec 25: order numbers go there, not here). The paste box also takes an unlock code. Both are checked here, on the device; nothing is sent.
   Connect opens lytpass.com in the browser; its "Open Obsidian" button brings the pass back through obsidian://lyt-linear-calendar (Nick, Dec 25: like Readwise's).
   Only what's open is kept (in the plugin's data, so it follows the vault). The pass is not: vaults get shared. */
var BOOK_URL = 'https://lytlinearcalendar.com/book/', PASS_URL = 'https://lytpass.com';
var ASK = { key: '', open: false };   /* what's typed so far; the card is redrawn often */

function ownNow() { return { any: !!S.unlockAny, hard: !!S.unlockHard, all: !!S.unlocked }; }
/* adds, never takes away: another device may have opened more since this one last looked */
function ownAdd(o) { if (!o) return; var was = bonusOn(); if (o.any) S.unlockAny = true; if (o.hard) S.unlockHard = true; if (o.all) S.unlocked = true; if (PLUGIN && PLUGIN.ready && !was && bonusOn()) advSettle(); }

/* Advanced comes with the book, any edition, as on the web (Nick, Dec 24). Without it these are off. What was on is remembered and comes back with the unlock.
   Notes are never touched: Life Trends stay in them. At a glance, Focus and Places are free (Dec 26) and sit in Display itself. "Hide all event names" is left as it is, so no name ever appears by surprise. */
var ADV = ['vert', 'kindFilter', 'moreMarks', 'lifeOn', 'half', 'oneColor', 'offOn'];
var ADVNAMES = ['Vertical view', 'Your own shaded days', 'Hide event names', 'Filter by category marks', 'More special category marks', 'Life Trends'];
function advSettle() {
  var w = S.set.advWas || [], free = HDRBTNS.map(function (b) { return b[0]; });
  w.forEach(function (k) { if (free.indexOf(k) >= 0) S.set[k] = true; });   /* switched off while they came with the book: on again, once */
  w = w.filter(function (k) { return free.indexOf(k) < 0; }); if (w.length) S.set.advWas = w; else delete S.set.advWas;
  if (bonusOn()) { ADV.forEach(function (k) { if (w.indexOf(k) >= 0) S.set[k] = true; }); delete S.set.advWas; }
  else { ADV.forEach(function (k) { if (S.set[k] && w.indexOf(k) < 0) w.push(k); S.set[k] = false; }); if (w.length) S.set.advWas = w; if (S.set.view === 'life' || (S.set.view === 'lived' && !S.set.btnPlaces)) S.set.view = 'year'; }
  if (PLUGIN) PLUGIN.ready = true;
  if (VIEW && $('advBtn')) { livedSync(); lifeSync(); shapeSync(); renderCats(); renderYear(); }
}
/* Where you've lived comes and goes with Places */
function livedSync() { $('advBtn').hidden = !(bonusOn() || S.set.btnPlaces); }
CHK_AFTER.btnPlaces = function (on) { livedSync(); if (!on && S.set.view === 'lived') setView('year'); };
/* locks it all again: for testing, and for someone who used the wrong account. The one time a save doesn't keep what the file already had */
var RESET = false;
function ownReset() { S.unlockAny = S.unlockHard = S.unlocked = false; ASK = { key: '', open: false }; RESET = true; advSettle(); save(); }

/* a pass is for connecting right after signing in. A day covers a page left open or a clock that's off; after that a copied one opens no new vault (Nick, Dec 25: sharing). What's already open stays open */
var PASS_DAY = 86400;
function tooOld(b) { return !(b.iat > Date.now() / 1000 - PASS_DAY); }

/* answers with an empty string when it worked, or with what to say when it didn't */
async function claimKey(v) {
  v = v.trim(); if (!v) return 'Paste your LYT Pass first.';
  if (v.split('.').length === 3) v = v.replace(/\s+/g, '');   /* a pass copied out of an email can carry line breaks */
  else { if (!await checkCode(v)) return 'That isn’t a LYT Pass. Copy yours at lytpass.com and paste all of it.'; ownAdd({ all: true }); save(); return ''; }
  var b = null; try { b = await readPass(v); } catch (e) { b = null; }
  if (!b) return 'That LYT Pass didn’t work. Open lytpass.com, copy it again and paste all of it.';
  if (tooOld(b)) return 'That LYT Pass is more than a day old. Connect again to get a new one.';
  var hard = b.unlocks.indexOf('book-hardcover') >= 0; if (!hard && b.unlocks.indexOf('book') < 0) return 'That LYT Pass has no book on it yet. Add your book at lytpass.com first.';
  ownAdd({ any: true, hard: hard }); save(); return '';
}
function opened() { return hardOn() ? 'All 8 colors and the Advanced features are open.' : '4 colors and the Advanced features are open.'; }

/* the vault's name goes along after the #, which browsers never send, so the pass comes back to this vault and not the last one open */
function vaultHash() { return '#vault=' + encodeURIComponent(PLUGIN ? PLUGIN.app.vault.getName() : ''); }
function connectUrl() { return PASS_URL + '/?app=obsidian' + vaultHash(); }
function bookUrl() { return BOOK_URL + '?from=obsidian' + vaultHash(); }   /* its LYT Pass button then leads back to this vault too */
/* the pass coming back. It's checked like a pasted one, so a made-up link opens nothing */
function fromPass(q, tab) {
  claimKey(String((q && q.pass) || '')).then(function (t) {
    new obsidian.Notice(t || 'LYT Pass connected. ' + opened(), 8000); if (t) return;
    ASK = { key: '', open: false }; PASTE = false; if (VIEW) { pickNote = null; refresh(); if (PF.root && PF.root.querySelector('.setdd.open') && setTab === 'cal') openSettings('cal'); }
    if (tab && tab.containerEl && tab.containerEl.isConnected) tab.display();
  });
}

/* the way in: Connect, and after it a box for the pass in case the browser didn't come back. again() redraws the card it sits in, won() runs once something opened */
function askForm(n, hard, again, won) {
  var msg = el('div', 'umsg'); msg.setAttribute('aria-live', 'polite');
  function btn(c, t, go) { var b = el('button', c, t); b.type = 'button'; b.onclick = function (e) { e.stopPropagation(); go(); }; return b; }
  n.appendChild(el('div', '', hard ? 'Add your hardcover to your LYT Pass, then choose Open Obsidian there.' : 'Sign in to LYT Pass, add your book, then choose Open Obsidian there.'));
  var top = el('div', 'urow'); top.appendChild(btn('ugo', 'Connect LYT Pass', function () { window.open(connectUrl()); if (!ASK.open) { ASK.open = true; again(); } })); n.appendChild(top);
  if (ASK.open) {
    var go = function () { claimKey(ASK.key).then(function (t) { if (t) { msg.textContent = t; return; } ASK = { key: '', open: false }; toast(opened()); won(); }); };
    var i = el('input'), r = el('div', 'urow'); i.type = 'text'; i.placeholder = 'Paste your LYT Pass'; i.setAttribute('aria-label', i.placeholder); i.value = ASK.key; i.autocomplete = 'off'; i.spellcheck = false;
    i.oninput = function () { ASK.key = i.value; msg.textContent = ''; }; i.onkeydown = function (e) { if (e.key === 'Enter') { e.preventDefault(); e.stopPropagation(); go(); } };
    n.appendChild(el('div', 'uback', 'Obsidian didn’t open? On the LYT Pass page, choose Copy my pass. Then paste it here.')); r.appendChild(i); r.appendChild(btn('ugo', 'Unlock', go)); n.appendChild(r);
  }
  n.appendChild(msg);
  var f = el('div', 'ulinks'), l = btn('ulink', 'Pre-order the book', function () { window.open(bookUrl()); }); l.setAttribute('role', 'link'); f.appendChild(l); n.appendChild(f);   /* a button, so a vault's theme can't restyle it */
}

/* under a locked mark in a category's card */
OFFER = function (pk, c, onPick, mark) {
  var hard = HARDCOVER.indexOf(mark) >= 0, n = el('div', 'mnote uoffer');
  n.appendChild(el('div', 'uhead', hard ? 'This one comes with the hardcover.' : 'This one comes with the book.'));
  askForm(n, hard, function () { onPick(null); }, function () {
    if (mark && (hard ? hardOn() : bonusOn())) { c.mark = mark; pickNote = null; save(); renderCats(); renderYear(); onPick(mark); } else { if (hardOn()) pickNote = null; onPick(null); } });
  pk.appendChild(n);
};

/* Display's Advanced section, until the book opens it: one frame around all of it, as on the web, and "Comes with the book" said once, on its bar */
ADVOFFER = function (p) {
  var open = !!S.set.advOpen, adv = el('div', 'advsec advframe'), h = el('button', 'advhd'), w = el('span', 'uwith'), again = function () { openSettings('cal'); };
  h.type = 'button'; h.setAttribute('aria-expanded', open); w.appendChild(svgEl(LOCK)); w.appendChild(activeDocument.createTextNode('Comes with the book'));
  h.replaceChildren(svgEl(chev(open ? 'd' : 'r')), el('span', '', 'Advanced'), w);
  h.onclick = function () { S.set.advOpen = !open; save(); again(); }; adv.appendChild(h); p.appendChild(adv);
  if (!open && !S.set.noNames) return;
  var bd = el('div', 'advin'); adv.appendChild(bd);
  if (S.set.noNames) CHK(bd)(['noNames', 'Hide all event names (so you see only marks and lines)']);
  if (!open) return;
  var l = el('ul', 'ulist'); ADVNAMES.forEach(function (t) { l.appendChild(el('li', '', t)); }); bd.appendChild(l);
  var n = el('div', 'uoffer'); askForm(n, false, again, again); bd.appendChild(n);
};
var LOCK = '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/></svg>';

/* Obsidian's settings (Nick, Dec 25: it wasn't clear what's unlocked). First what's open and what isn't, with LYT Pass's own words and marks; then the ways to open the rest; Reset last */
var PARTS = [['Book colors', 'Purple light, Golden hour, Cosmic blue and Cosmic pink', bonusOn, 'Any edition'],
  ['Advanced features', 'Vertical view, your own shaded days, hiding event names, filtering by category marks, more category marks and Life Trends', bonusOn, 'Any edition'],
  ['Hardcover colors', 'Citrus, Ink, Terracotta, and X’s and O’s', hardOn, 'Hardcover']];
/* the author's note, word for word: please don't reword it. Shown until everything is open. A paragraph is text, or a list where [text, link] is a link */
var NOTE = [['I hope this does not seem like too strange of a request but I have just spent the past 7 years of my life working on Linking Your Thinking. It has culminated in ', ['the Linking Your Thinking book', 'https://www.amazon.com/dp/1668224909'], ' and I truly believe it is a perfect book for anyone who uses Obsidian.'],
  'I\'m providing extra colors and advanced features for those of you who may be so kind as to pre-order the book. When you do that, you are supporting me, lifting my spirits, and ensuring that I continue to add even more advanced features to lovingly crafted tools like this one.', 'Thank you,\nNick'];
/* and at the very bottom, always there: where to go for help. Also word for word */
var HELP = ['For any trouble accessing your bonuses, please email ', ['hello@linkingyourthinking.com', 'mailto:hello@linkingyourthinking.com'], '. (I am new at a lot of this stuff, and if you happen to have a poor experience, I\'m sorry and ask for your patience.) For any bug-related issues, please go to the ', ['GitHub page', 'https://github.com/nickmilo/lyt-linear-calendar/issues'], ' (as usual with Obsidian plugins) and submit an issue there.'];
var PASTE = false;   /* the paste box: only after Connect, when it can be of use (Nick, Dec 25: a "Paste instead" button said nothing) */
/* why it's theirs (Nick, Dec 25). Any edition opens the first two, so those say the book */
function why(hard) { return hard ? S.unlockHard ? 'the hardcover' : 'a code' : S.unlockAny || S.unlockHard ? 'the book' : 'a code'; }
function linked(box, parts) {
  var p = box.appendChild(el('p'));
  parts.forEach(function (t) { if (typeof t === 'string') { p.appendChild(activeDocument.createTextNode(t)); return; } var l = p.appendChild(el('a', 'external-link', t[0])); l.href = t[1]; l.target = '_blank'; l.rel = 'noopener'; });
}
function bookSettings(c, again) {
  new obsidian.Setting(c).setName(!hardOn() ? 'Unlock more by pre-ordering my book' : S.unlockHard ? 'Unlocked with a book order' : 'Unlocked').setHeading();   /* one heading for all of it (Nick, Dec 25) */
  if (!hardOn()) { var note = c.appendChild(el('div', 'lcal-note')); NOTE.forEach(function (t) { linked(note, [].concat(t)); }); }
  PARTS.forEach(function (x) { var on = x[2](), s = new obsidian.Setting(c).setName(x[0]).setDesc(x[1]); s.controlEl.appendChild(el('span', on ? 'lcal-own is-yours' : 'lcal-own', on ? '✓ Yours with ' + why(x[2] === hardOn) : x[3])); });
  var any = bonusOn(), key = '';
  function said(t) { if (t) { new obsidian.Notice(t); return; } PASTE = false; new obsidian.Notice(opened()); if (VIEW) refresh(); again(); }
  if (!hardOn()) {
    new obsidian.Setting(c).setName('LYT Pass').setDesc(any ? 'Connect opens your browser. Add your hardcover there, then choose Open Obsidian.' : 'Connect opens your browser. Sign in, add your book, then choose Open Obsidian.')
      .addButton(function (b) { b.setButtonText('Connect').setCta().onClick(function () { window.open(connectUrl()); PASTE = true; again(); }); });
    if (PASTE) new obsidian.Setting(c).setName('Obsidian didn’t open?').setDesc('On the LYT Pass page, choose Copy my pass. Then paste it here.')
      .addText(function (t) { t.setPlaceholder('Paste your LYT Pass').onChange(function (v) { key = v; }); })
      .addButton(function (b) { b.setButtonText('Unlock').onClick(function () { claimKey(key).then(said); }); });
    new obsidian.Setting(c).setName(any ? 'Don’t have the hardcover yet?' : 'Don’t have the book yet?').setDesc('Pre-order it from any store, then add it to your LYT Pass.')
      .addButton(function (b) { b.setButtonText('Pre-order the book').onClick(function () { window.open(bookUrl()); }); });
  }
  if (any) new obsidian.Setting(c).setName('Reset').setDesc('Locks all of this again in this vault. Your notes and settings stay as they are.')
    .addButton(function (b) { b.setButtonText('Reset').onClick(function () { ownReset(); new obsidian.Notice('Locked again.'); again(); }); });
  linked(c.appendChild(el('div', 'lcal-note lcal-help')), HELP);
}
