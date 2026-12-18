#!/usr/bin/env python3
"""Smoke test for the built plugin (main.js, styles.css) in headless Chrome, with a stand-in for Obsidian's API and a
writable vault in memory. It drives the shared interface the way a person would and checks the notes it writes.
Run: python3 test/smoke.py   (needs Playwright and Chrome)"""
import pathlib, json, sys
from playwright.sync_api import sync_playwright
R=pathlib.Path(__file__).resolve().parent.parent
MAIN=(R/'main.js').read_text(); CSS=(R/'styles.css').read_text()
FILES={
 'Calendar/Dentist.md':'---\nstart: 2027-03-14\ncategory: Work\nup: "[[Home]]"\n---\n\n## Plan\nBring forms.\n\n## Reflection\n\n## Notes\nKeep this.\n',
 'Linear/2027-03-20 Ski trip.md':'---\nstart: 2027-03-20\nend: 2027-03-24\ncategory: Travel\n---\n\n## Plan\n\n## Reflection\n',
 'Linear/2027-07-04 NYC » HLN.md':'---\nstart: 2027-07-04\ncategory: "[[Travel]]"\n---\n',
 'Linear/Sometime/2027-06 Paint the porch.md':'---\nmonth: 2027-06\ncategory: Family\n---\nJust some words.\n',
 'Atlas/Some idea.md':'---\nup: "[[Home]]"\n---\nNo dates here.\n',
 'Linear/2027 Linear.md':'---\nyear: 2027\n---\n\n## Intentions\nWrite the book.\n\n## Reflection\n',
 'Efforts/LYT Book.md':'---\nfocus:\n  - "2027-02-01 → 2027-02-05"\n---\nThe book.\n',
 'Linear/Trends/Work/LYT.md':'---\ncategory: Work\ncolor: "#5b2e91"\nstretches:\n  - "2027-01 → 2027-06 · 60%"\n---\n',
}
STUB=r"""
window.__log=[]; var F={};
function yamlParse(s){ var o={},last=null; s.split('\n').forEach(function(l){ var li=l.match(/^\s+-\s+(.*)$/); if(li&&last){ if(!Array.isArray(o[last]))o[last]=[]; var v=li[1].trim(); try{ if(/^"/.test(v))v=JSON.parse(v);}catch(e){} o[last].push(v); return; }
  var m=l.match(/^([^:\s][^:]*):\s*(.*)$/); if(!m)return; last=m[1]; var v=m[2].trim(); if(v==='')o[last]=null; else { if(/^"/.test(v)){try{v=JSON.parse(v)}catch(e){}} else if(v==='true')v=true; o[last]=v; } }); return o; }
function yamlOut(o){ return Object.keys(o).map(function(k){ var v=o[k]; if(Array.isArray(v))return k+':\n'+v.map(function(x){return '  - '+JSON.stringify(x)}).join('\n'); if(v==null)return k+':'; if(typeof v==='string'&&/^\[\[|[:#]/.test(v))return k+': '+JSON.stringify(v); return k+': '+v; }).join('\n'); }
function fmOf(t){ var m=t.match(/^---\n([\s\S]*?)\n---\n?/); return m?yamlParse(m[1]):null; }
function mkf(p,t){ var b=p.split('/').pop(); F[p]={path:p,basename:b.replace(/\.md$/,''),extension:'md',name:b,text:t,parent:{path:p.split('/').slice(0,-1).join('/')||'/'},stat:{mtime:Date.now()}}; return F[p]; } window.__mkf=mkf;
Object.keys(window.__files).forEach(function(p){ mkf(p,window.__files[p]); });
var H={}; function on(n){ return function(ev,fn){ (H[n+':'+ev]=H[n+':'+ev]||[]).push(fn); return {}; }; }
window.__fire=function(n,ev,a,b){ (H[n+':'+ev]||[]).forEach(function(f){f(a,b);}); };
var vault={ adapter:{ write:function(p,t){ window.__dbg=window.__dbg||{}; window.__dbg[p]=t; return Promise.resolve(); } }, getMarkdownFiles:function(){ return Object.values(F); }, getAbstractFileByPath:function(p){ return F[p]||(window.__dirs[p]?{path:p}:null); },
  cachedRead:async function(f){ return f.text; }, read:async function(f){ return f.text; }, create:async function(p,t){ if(F[p])throw new Error('exists '+p); __log.push('create '+p); return mkf(p,t); },
  modify:async function(f,t){ __log.push('modify '+f.path); f.text=t; }, process:async function(f,fn){ __log.push('process '+f.path); f.text=fn(f.text); return f.text; },
  createFolder:async function(p){ window.__dirs[p]=1; }, on:on('vault') };
window.__dirs={};
var fileManager={ processFrontMatter:async function(f,fn){ __log.push('fm '+f.path); var m=f.text.match(/^---\n([\s\S]*?)\n---\n?/), o=m?yamlParse(m[1]):{}; fn(o); f.text='---\n'+yamlOut(o)+'\n---\n'+(m?f.text.slice(m[0].length):f.text); },
  renameFile:async function(f,to){ __log.push('rename '+f.path+' -> '+to); var was=f.path; delete F[was]; f.path=to; f.name=to.split('/').pop(); f.basename=f.name.replace(/\.md$/,''); F[to]=f; window.__fire('vault','rename',f,was); },
  trashFile:async function(f){ __log.push('trash '+f.path); delete F[f.path]; } };
var VIEWREF={v:null};
var app={vault:vault,fileManager:fileManager, metadataCache:{getFileCache:function(f){ return {frontmatter:fmOf(f.text)}; },getFirstLinkpathDest:function(n){ return Object.values(F).filter(function(f){ return f.basename===n; })[0]||null; },on:on('meta')},
  workspace:{get rootSplit(){ if(!window.__edOn)return null; function Split(){ this.containerEl=document.createElement('div'); this.containerEl.className='workspace-split'; } return window.__RS||(window.__RS=new Split()); },
    createLeafInParent:function(sp){ var l=document.createElement('div'); l.className='workspace-leaf'; sp.containerEl.appendChild(l); return {openFile:async function(f){ var e=document.createElement('div'); e.className='fake-editor'; e.contentEditable='true'; e.textContent=f.text; l.appendChild(e); window.__edFile=f.path; }, detach:function(){ l.remove(); window.__edFile=null; }}; },
    getLeavesOfType:function(){return [];},getActiveViewOfType:function(){ return window.__inactive?null:VIEWREF.v; },getLeaf:function(){return {setViewState:async function(){},openFile:function(f){window.__opened=f.path;}};},revealLeaf:function(){},on:on('ws')}};
function deco(el){ el.empty=function(){ el.textContent=''; }; el.addClass=function(c){ el.classList.add(c); }; el.setAttr=function(k,v){ el.setAttribute(k,v); };
  el.createEl=function(tag,o){ var x=document.createElement(tag); o=o||{}; if(o.text)x.textContent=o.text; if(o.cls)x.className=o.cls; el.appendChild(x); return deco(x); };
  el.createDiv=function(o){ return el.createEl('div',o); }; return el; }
var obs={ItemView:class{constructor(leaf){this.leaf=leaf;this.app=app;this.contentEl=deco(document.createElement('div'));this.contentEl.className='view-content';document.querySelector('.workspace-leaf-content').appendChild(this.contentEl);VIEWREF.v=this;} registerEvent(){} },
  Notice:class{constructor(m){window.__notice=m;}},
  PluginSettingTab:class{constructor(a,p){this.app=a;this.plugin=p;this.containerEl=deco(document.createElement('div'));}}, Setting:class{constructor(){} setName(){return this} setDesc(){return this} addDropdown(){return this} addToggle(){return this} addText(){return this}},
  MarkdownRenderer:{render:async function(app,md,el){ var ul=null; md.split('\n').forEach(function(l){ var m=l.match(/^- (.*)/); if(m){ if(!ul){ul=document.createElement('ul');el.appendChild(ul);} var li=document.createElement('li'); li.textContent=m[1]; ul.appendChild(li);} else if(l.trim()){ ul=null; var q=document.createElement('p'); q.textContent=l; el.appendChild(q);} }); }},
  Plugin:class{constructor(a){this.app=a;} async loadData(){return {folder:'Linear'};} async saveData(d){window.__saved=d;} registerView(t,f){window.__view=f;} addRibbonIcon(){} addCommand(c){window.__cmd=c;} addSettingTab(t){window.__tab=t;} }};
window.__app=app; window.__obs=obs; window.__F=F;
"""
ok=True
def check(name,cond):
  global ok; ok=ok and bool(cond); print(('PASS ' if cond else 'FAIL ')+name)
with sync_playwright() as p:
  b=p.chromium.launch(executable_path='/usr/bin/google-chrome')
  pg=b.new_page(viewport={'width':1300,'height':900}); errs=[]; pg.on('pageerror',lambda e:errs.append(str(e)))
  pg.set_content('<!doctype html><html><head><style>button{display:inline-flex;align-items:center;justify-content:center;gap:4px;padding:4px 12px;height:30px;font-weight:500;background:#eee;border:0;border-radius:8px;box-shadow:0 2px 3px rgba(0,0,0,.3);white-space:nowrap} button:not(.clickable-icon):hover{background:#ddd;box-shadow:0 2px 3px rgba(0,0,0,.5)} input[type=text],input:not([type]),textarea{height:30px;border-radius:5px;padding:4px 8px;background:#f3f3f3;border:1px solid #ccc;font-size:13px} input:focus{box-shadow:0 0 0 2px #88f} .workspace-leaf-content{position:absolute;left:220px;top:40px;right:0;bottom:0;display:flex;flex-direction:column} .view-content{flex:1;min-height:0}</style><style>'+CSS+'</style></head><body class="theme-light"><div class="workspace-leaf-content"></div></body></html>')
  pg.add_script_tag(content='window.__files='+json.dumps(FILES)+';'+STUB)
  pg.evaluate("src=>{ var module={exports:null}; new Function('require','module',src)(function(m){ return m==='obsidian'||!window.__node?window.__obs:window.__node(m); },module); window.__P=module.exports; }",MAIN)
  pg.evaluate("async()=>{ var pl=new window.__P(window.__app); await pl.onload(); var v=window.__view({app:window.__app}); window.__v=v; await v.onOpen(); }")
  pg.wait_for_timeout(300)
  text=lambda p_: pg.evaluate("p=>window.__F[p]&&window.__F[p].text",p_)
  log=lambda: pg.evaluate("window.__log.slice()")
  def box(sel):
    bb=pg.locator(sel).first.bounding_box(); return bb['x']+bb['width']/2, bb['y']+bb['height']/2
  def settle(ms=1400): pg.wait_for_timeout(ms)
  def edit(sel): pg.evaluate("(s)=>{ var t=document.querySelector(s); if(t&&t.hidden&&t.nextSibling)t.nextSibling.click(); }", sel)
  check('the web app’s header: year, Life Trends, toolbar icons', pg.locator('.lytlc header #ylab').count()==1 and pg.locator('#lifeBtn').count()==1 and pg.locator('#setbar button').count()>=4)
  check('the categories bar', pg.locator('#cats .chip').count()>=5)
  check('pop-ups and cards sit in a layer outside the pane', pg.evaluate("document.querySelector('.lytlc-layer #setdd')!==null&&document.querySelector('.lytlc-layer #panel')!==null"))
  while pg.text_content('#ylab')!='2027':
    pg.click('#next' if int(pg.text_content('#ylab') or 0)<2027 else '#prev'); pg.wait_for_timeout(60)
  titles=pg.eval_on_selector_all('.seg .lab',"e=>e.map(x=>x.textContent)")
  check('dated notes from anywhere in the vault draw', any('Dentist' in t for t in titles) and any('Ski trip' in t for t in titles))
  check('a note without dates stays out', not any('Some idea' in t for t in titles))
  check('Sometime note sits in June', pg.locator('.mrow[data-m="5"] .sch').count()>=1)
  g=pg.evaluate("""()=>{ var s=[...document.querySelectorAll('.seg')].filter(x=>/Ski trip/.test(x.textContent))[0], b=s.querySelector('.bar'), m=b.querySelectorAll('svg.mk'), sr=s.getBoundingClientRect(), br=b.getBoundingClientRect();
    return {sw:sr.width, bw:br.width, l:m[0].getBoundingClientRect().left-sr.left, r:sr.right-m[m.length-1].getBoundingClientRect().right}; }""")
  check('a span’s line runs its full length, marks at both ends ('+str(g)+')', abs(g['bw']-g['sw'])<6 and g['l']<14 and g['r']<14)
  check('route draws with a tilted triangle', pg.locator('.seg .lab.route').count()>=1)
  bg=pg.evaluate("getComputedStyle(document.querySelector('.view-content.lytlc')).backgroundColor")
  check('Auto theme is Play in a light Obsidian', bg=='rgb(255, 255, 255)' and pg.get_attribute('.view-content.lytlc','data-lc-theme')=='play')
  check('the layer carries the theme too', pg.get_attribute('.lytlc-layer','data-lc-theme')=='play')
  ff=pg.evaluate("getComputedStyle(document.querySelector('.view-content.lytlc')).fontFamily")
  check('Recursive', ff.startswith('Recursive'))
  check('Obsidian button chrome stays out', pg.evaluate("getComputedStyle(document.querySelector('#prev')).boxShadow")=='none')
  # pop-up and Open note
  pg.locator('.seg', has_text='Dentist').first.click(); pg.wait_for_timeout(200)
  check('click opens the item pop-up, as on the web', pg.locator('.lytlc-layer .pop').count()==1)
  check('no aria-label for Obsidian to turn into tooltips', pg.evaluate("document.querySelectorAll('.lytlc [aria-label],.lytlc-layer [aria-label]').length")==0 and pg.evaluate("!!document.querySelector('.pop[aria-labelledby]')"))
  pg.locator('.pop button', has_text='Open note').click()
  check('Open note opens the file', pg.evaluate('window.__opened')=='Calendar/Dentist.md')
  # settings card
  pg.click('.setbar [data-tab=cal]'); pg.wait_for_timeout(200)
  sd=pg.locator('#setdd').bounding_box(); vc=pg.locator('.view-content').bounding_box()
  check('the settings card opens inside the pane ('+str(int(sd['x']))+')', pg.locator('#setdd.open').count()==1 and sd['x']>=vc['x'] and sd['x']+sd['width']<=vc['x']+vc['width']+1)
  check('no Import tab (the vault is the data)', not pg.locator('.setbar [data-tab=data]').is_visible())
  pg.click('.setbar [data-tab=cal]'); pg.wait_for_timeout(200)
  # new note by dragging across days
  a=box('.day[data-date="2027-02-08"]'); z=box('.day[data-date="2027-02-11"]')
  pg.mouse.move(*a); pg.mouse.down(); pg.mouse.move(a[0]+20,a[1],steps=3); pg.mouse.move(*z,steps=5); pg.mouse.up()
  pg.keyboard.type('Writing week'); settle(1000)
  check('no file while the name is being typed', not any('Writing' in l for l in log()))
  pg.keyboard.press('Escape'); settle()
  np='Linear/2027-02-08 → 2027-02-11 Writing week.md'
  made=[l for l in log() if l.startswith('create') and 'Writing' in l]
  check('a new item becomes a note in Linear ('+(made[0] if made else 'none')+')', len(made)==1)
  np=made[0][7:] if made else np
  t=text(np) or ''
  check('the note has start, end, Plan and Reflection', 'start: 2027-02-08' in t and 'end: 2027-02-11' in t and '## Plan' in t)
  # move it: drag the bar two days
  seg=pg.locator('.seg', has_text='Writing week').first; bb=seg.bounding_box(); d9=box('.day[data-date="2027-02-09"]'); d11=box('.day[data-date="2027-02-11"]')
  sy=bb['y']+bb['height']/2; pg.mouse.move(d9[0],sy); pg.mouse.down(); pg.mouse.move(d11[0],sy,steps=8); pg.mouse.up(); settle()
  cur=[pth for pth in pg.evaluate("Object.keys(window.__F)") if 'Writing week' in pth]
  t=text(cur[0]) if cur else ''
  check('moving it updates the dates ('+(cur[0] if cur else '')+')', 'start: 2027-02-10' in t and 'end: 2027-02-13' in t)
  check('and the file name follows', cur and '2027-02-10' in cur[0])
  # edit the plan of a note that has other sections
  pg.locator('.seg', has_text='Dentist').first.click(); pg.wait_for_timeout(200)
  pg.locator('.pop button', has_text='Expand').click(); pg.wait_for_timeout(200)
  edit('#f-plan'); pg.fill('#f-plan','Bring forms and the card.'); pg.locator('#f-plan').blur(); settle()
  t=text('Calendar/Dentist.md') or ''
  check('editing the Plan writes only that section', 'Bring forms and the card.' in t and '## Notes\nKeep this.' in t and 'up: "[[Home]]"' in t)
  check('a note outside Linear stays where it is', 'Calendar/Dentist.md' in pg.evaluate("Object.keys(window.__F)"))
  pg.keyboard.press('Escape'); pg.wait_for_timeout(300)
  # delete
  pg.locator('.seg', has_text='Writing week').first.click(); pg.wait_for_timeout(200)
  dl=pg.locator('.pop button.danger'); dl.click(); dl.click(); settle()
  check('Delete moves the note to the trash', any(l.startswith('trash') and 'Writing week' in l for l in log()))
  # a change made in Obsidian shows up
  pg.evaluate("()=>{ var f=window.__F['Linear/2027-03-20 Ski trip.md']; f.text=f.text.replace('start: 2027-03-20','start: 2027-04-20').replace('end: 2027-03-24','end: 2027-04-24'); window.__fire('meta','changed',f); }"); settle(900)
  check('an edit in Obsidian redraws the calendar', pg.locator('.mrow[data-m="3"] .seg', has_text='Ski trip').count()>=1)
  # renaming in the small card while the name field keeps focus: the file follows once typing stops (Nov 30)
  def rn(a,b_):
    pg.locator('.seg', has_text=a).first.click(); pg.wait_for_timeout(300); f=pg.locator('.pop input').first; f.fill(b_); pg.wait_for_timeout(1600)
    pg.keyboard.press('Escape'); settle(1800)
    return [l for l in pg.evaluate("window.__log") if l.startswith('rename') and l.endswith(b_+'.md')]
  r1=rn('Ski trip','Ski weekend')
  check('a rename made while typing reaches the file ('+str(r1)+')', len(r1)==1)
  rn('Ski weekend','Ski trip')
  # At a glance in the floating panel: the month rows name a stretch on hover (Nov 30)
  pg.click('.setbar [data-tab=cal]'); pg.wait_for_timeout(200)
  if not pg.locator('label.chk', has_text='Show an At a glance button').is_visible(): pg.locator('#setdd .advsec .advh, #setdd summary, #setdd button', has_text='Advanced').first.click(); pg.wait_for_timeout(150)
  pg.locator('label.chk', has_text='Show an At a glance button').click(); pg.wait_for_timeout(150); pg.keyboard.press('Escape'); pg.wait_for_timeout(150); pg.click('#glanceBtn'); pg.wait_for_timeout(400)
  pg.locator('#panel .gmonths .gsr[data-air]').first.hover(); pg.wait_for_timeout(200)
  check('a stretch in At a glance names itself on hover', pg.locator('.airtip').count()>0 and pg.locator('.airtip').first.is_visible())
  pg.keyboard.press('Escape'); pg.wait_for_timeout(200)
  # phones (Dec 5): header controls and categories fold behind carets, and the carets open them
  pg.set_viewport_size({'width':390,'height':800}); pg.wait_for_timeout(400)
  shut=pg.locator('#yearNote').is_hidden() and pg.locator('#cats .chip').first.is_hidden()
  pg.click('#hdrCaret'); pg.click('#catsOpener'); pg.wait_for_timeout(300)   # folded categories open from the header (Dec 7)
  check('on a phone the carets fold and open the header and categories', shut and pg.locator('#yearNote').is_visible() and pg.locator('#cats .chip').first.is_visible())
  pg.click('#hdrCaret'); pg.click('#cats .catcaret'); pg.set_viewport_size({'width':1300,'height':900}); pg.wait_for_timeout(400)
  # Focus (Nov 30): read from the effort's note, painted, and a new stretch is written back to it
  check('the Focus button waits for Advanced (Dec 7)', not pg.locator('#focusBtn').is_visible())
  pg.click('.setbar [data-tab=cal]'); pg.wait_for_timeout(200)
  if not pg.locator('label.chk', has_text='Show a Focus button').is_visible(): pg.locator('#setdd .advsec .advh, #setdd summary, #setdd button', has_text='Advanced').first.click(); pg.wait_for_timeout(150)
  pg.locator('label.chk', has_text='Show a Focus button').click(); pg.wait_for_timeout(150); pg.keyboard.press('Escape'); pg.wait_for_timeout(150)
  pg.click('#focusBtn'); pg.wait_for_timeout(300)
  check('focus stretches read from the effort note paint their days', pg.locator('.day.focused').count()==5)
  def fdrag(d1,d2):
    a=pg.locator('.day[data-date="%s"]'%d1).bounding_box(); z=pg.locator('.day[data-date="%s"]'%d2).bounding_box()
    pg.mouse.move(a['x']+5,a['y']+5); pg.mouse.down(); pg.mouse.move(z['x']+5,z['y']+5,steps=6); pg.mouse.up(); pg.wait_for_timeout(250)
  fdrag('2027-03-02','2027-03-03'); pg.click('.fpop .fch button:has-text("LYT Book")'); settle()
  fdrag('2027-03-10','2027-03-11'); pg.fill('.fpop input','New Push'); pg.keyboard.press('Enter'); settle()
  tx=pg.evaluate("window.__F['Efforts/LYT Book.md'].text"); nf=pg.evaluate("Object.keys(window.__F).filter(function(p){return /New Push/.test(p)})")
  check('focus is written to the effort note and a new effort gets a note ('+repr(tx[:90])+' '+str(nf)+')', '2027-03-02 → 2027-03-03' in tx and 'The book.' in tx and len(nf)==1)
  pg.click('.plegend .pli:has-text("New Push")'); pg.wait_for_timeout(150); pg.fill('.ppick .prename','Big Push'); pg.keyboard.press('Enter'); settle()
  nf=pg.evaluate("Object.keys(window.__F).filter(function(p){return /Push/.test(p)})")
  check('renaming a focus effort renames the note the calendar made ('+str(nf)+')', nf==['Linear/Efforts/Big Push.md'])
  pg.click('.plegend .pli:has-text("Big Push")'); pg.wait_for_timeout(150); pg.click('.ppick .pdel'); pg.click('.ppick .pdel'); settle()
  nf=pg.evaluate("Object.keys(window.__F).filter(function(p){return /Push/.test(p)})")
  check('deleting a focus effort clears it and trashes the empty note the calendar made ('+str(nf)+')', nf==[] and pg.locator('.plegend .pli:has-text("Big Push")').count()==0)
  pg.click('#focusBtn'); pg.wait_for_timeout(200)
  # the item panel draws properties, not raw Markdown
  pg.locator('.seg', has_text='Ski trip').first.click(); pg.wait_for_timeout(300); pg.locator('.pop button', has_text='Expand').click(); pg.wait_for_timeout(300)
  pk=pg.locator('aside .props .pk').all_text_contents()
  check('the item panel shows properties ('+', '.join(pk)+')', 'start' in pk and 'end' in pk and pg.locator('aside pre.pre').count()==0)
  pg.locator('aside .props').scroll_into_view_if_needed(); pg.screenshot(path='/tmp/props.png')
  pg.keyboard.press('Escape'); pg.wait_for_timeout(300)
  # the export icon is the note-properties tab in Obsidian, with the three presets
  pg.locator('.setbar [data-tab="export"]').click(); pg.wait_for_timeout(300)
  check('settings tab reads Note properties, with Minimal, LYT Style and Custom', pg.locator('#setdd .sdh').text_content()=='Note properties' and all(pg.locator('#setdd button', has_text=x).count()>=1 for x in ['Minimal','LYT Style','Custom']))
  pg.keyboard.press('Escape'); pg.wait_for_timeout(300)
  # year note
  pg.click('#yearNote'); pg.wait_for_timeout(200)
  edit('#y-intentions'); ta=pg.locator('#y-intentions'); ta.fill('Write the book. Ship the plugin.'); ta.blur(); settle()
  t=text('Linear/2027 Linear.md') or ''
  check('the year note’s Intentions are written', 'Ship the plugin.' in t)
  pg.keyboard.press('Escape'); pg.wait_for_timeout(300)
  # Plan renders as Markdown until you click into it
  pg.locator('.seg', has_text='Ski trip').first.click(); pg.wait_for_timeout(300); pg.locator('.pop button', has_text='Expand').click(); pg.wait_for_timeout(300)
  edit('#f-plan'); pg.fill('#f-plan','Pack:\n- skis\n- boots'); pg.locator('#f-plan').blur(); pg.wait_for_timeout(200)
  check('Plan shows rendered once you leave it', pg.locator('aside .mdview li').count()==2 and pg.locator('#f-plan').is_hidden())
  pg.locator('aside .mdview').first.click(); pg.wait_for_timeout(100)
  check('clicking the rendered Plan opens the text to edit', pg.locator('#f-plan').is_visible() and pg.evaluate("document.activeElement.id")=='f-plan')
  pg.locator('#f-plan').blur(); pg.keyboard.press('Escape'); pg.wait_for_timeout(300)
  # with Obsidian's editor available, the note itself is edited in the panel
  pg.evaluate("window.__edOn=true")
  pg.locator('.seg', has_text='Ski trip').first.click(); pg.wait_for_timeout(300); pg.locator('.pop button', has_text='Expand').click(); pg.wait_for_timeout(500)
  er=pg.evaluate("(()=>{ var h=document.querySelector('.lytlc-ed'), s=document.querySelector('aside .noteslot'); if(!h||!s)return null; var a=h.getBoundingClientRect(), b=s.getBoundingClientRect(); return [Math.round(a.left-b.left),Math.round(a.top-b.top),Math.round(a.width-b.width), !!document.querySelector('#f-plan'), window.__edFile]; })()")
  check('the note opens in an editor over its slot in the panel ('+str(er)+')', er is not None and abs(er[0])<=1 and abs(er[1])<=1 and abs(er[2])<=1 and not er[3] and er[4] and er[4].endswith('Ski trip.md'))
  pg.click('.lytlc-ed .fake-editor'); pg.wait_for_timeout(300)
  check('clicking into the editor keeps the panel open', pg.evaluate("document.querySelector('aside').classList.contains('open') && !!document.querySelector('.lytlc-ed')"))
  pg.click('.lytlc-ed .fake-editor'); pg.keyboard.press('ArrowRight'); pg.wait_for_timeout(100)
  pg.mouse.click(5,300); pg.wait_for_timeout(900)
  check('closing the panel closes the editor', pg.evaluate("!document.querySelector('.lytlc-ed') && !window.__edFile"))
  pg.evaluate("window.__edOn=false")
  # the categories note: written beside the events, and read back when it changes
  ct=text('Linear/Linear Calendar categories.md') or ''
  check('the categories note lists each category with its mark', '| Travel |' in ct and '`' in ct)
  pg.evaluate("()=>{ var f=window.__F['Linear/Linear Calendar categories.md']; f.text=f.text.replace(/\\| Travel \\| `[^`]*`/,'| Travel | `t xo`'); window.__fire('meta','changed',f); }"); settle(1600)
  check('a mark changed in the categories note shows in the calendar', pg.evaluate("document.querySelectorAll('#cats .mk.xo').length")>0)
  # a year note with the new name reads too
  # keys only when the calendar is the active tab
  pg.evaluate("window.__inactive=true"); y0=pg.text_content('#ylab'); pg.keyboard.press('ArrowRight'); pg.wait_for_timeout(100)
  check('keys are left alone when another tab is active', pg.text_content('#ylab')==y0)
  pg.evaluate("window.__inactive=false")
  check('Life Trends thread read from its file', pg.evaluate("Object.keys(window.__F).some(p=>p.indexOf('Trends/Work/LYT')>0)") and not any('Trends' in l for l in log()))
  pg.screenshot(path=str(R/'test/smoke-light.png'))
  # a stray copy of the categories note that another device wrote into an empty folder is ignored,
  # even though it's newer (Nov 30): the copy beside the calendar's notes wins
  before=[c['mark'] for c in pg.evaluate("()=>(window.__saved||{}).cats||[]") if c['name']=='Travel']
  pg.evaluate("()=>{ var t=window.__F['Linear/Linear Calendar categories.md'].text.replace(/\\| Travel \\| `[^`]*`/,'| Travel | `t rc`'); var f=window.__mkf('Stray/Linear Calendar categories.md',t); f.stat.mtime=Date.now()+60000; window.__fire('meta','changed',f); }"); settle(1200)
  sv=pg.evaluate("()=>window.__saved||{}")
  check('a stray categories note in an empty folder is ignored', sv.get('folder','Linear')=='Linear' and not any(c['name']=='Travel' and c['mark']=='t rc' for c in sv.get('cats',[])))
  # efforts (Nov 30): an effort set in the small card is written as a link list; one in a vault note is read back
  pg.locator('.seg', has_text='Ski trip').first.click(); pg.wait_for_timeout(250)
  pg.evaluate("()=>{ window.__mkf('Efforts/On/LYT Book.md','# LYT Book\\n'); window.__mkf('Atlas/Bookshelf.md','x'); }")
  pg.fill('.pop .effbox input','book'); pg.wait_for_timeout(150)
  sg=pg.locator('.effsug .esi:not(.esnew) .en').all_inner_texts(); check('effort suggestions come from vault notes, Efforts first', sg[:2]==['LYT Book','Bookshelf'])
  pg.keyboard.press('Enter'); pg.wait_for_timeout(150); pg.keyboard.press('Escape'); settle()
  t=[v for k,v in pg.evaluate("()=>Object.fromEntries(Object.entries(window.__F).map(([k,f])=>[k,f.text]))").items() if 'Ski trip' in k][0]
  check('an effort is written as a link', 'effort:' in t and '[[LYT Book]]' in t)
  pg.evaluate("()=>{ var f=window.__mkf('Linear/2027-08-03 Launch week.md','---\\nstart: 2027-08-03\\nend: 2027-08-07\\ncategory:\\n  - Work\\neffort:\\n  - \"[[LYT Book]]\"\\n---\\n'); window.__fire('meta','changed',f); }"); settle(1200)
  check('an effort in a note is read', pg.locator('.seg', has_text='Launch week').locator('.etag').count()>=1)
  # undo (Nov 30): Cmd+Z takes the effort back off Ski trip and rewrites its file; the note added from outside stays
  pg.mouse.click(5,700); pg.keyboard.press('ControlOrMeta+z'); settle(1200)
  t=[v for k,v in pg.evaluate("()=>Object.fromEntries(Object.entries(window.__F).map(([k,f])=>[k,f.text]))").items() if 'Ski trip' in k][0]
  check('undo rewrites the note', 'LYT Book' not in t)
  check('undo leaves outside changes alone', pg.locator('.seg', has_text='Launch week').count()>=1)
  pg.keyboard.press('ControlOrMeta+Shift+z'); settle(1200)
  t=[v for k,v in pg.evaluate("()=>Object.fromEntries(Object.entries(window.__F).map(([k,f])=>[k,f.text]))").items() if 'Ski trip' in k][0]
  check('redo puts it back', '[[LYT Book]]' in t)
  # airport tip (Nov 30): hovering a code in a flight's label names the airport, inside Obsidian too
  sp=pg.locator('.lab.route span[data-air]').first
  if sp.count(): sp.hover(); pg.wait_for_timeout(100); check('airport tip shows on hover', pg.locator('.airtip').is_visible() and len(pg.locator('.airtip').inner_text())>5)
  pg.mouse.move(5,5)
  # kind (Nov 30): one property for landmark, milestone or occasion; an old landmark: true reads and moves into kind
  pg.evaluate("()=>{ var f=window.__mkf('Linear/2027-09-09 Old summit.md','---\\nstart: 2027-09-09\\ncategory:\\n  - Work\\nlandmark: true\\n---\\n'); window.__fire('meta','changed',f); }"); settle(1200)
  check('an old landmark: true reads', pg.locator('.seg', has_text='Old summit').locator('.mk.peak').count()>=1)
  pg.locator('.seg', has_text='Old summit').first.click(); pg.wait_for_timeout(250); pg.locator('.pop .kind', has_text='Occasion').click(); pg.wait_for_timeout(200); pg.keyboard.press('Escape'); settle()
  t=[v for k,v in pg.evaluate("()=>Object.fromEntries(Object.entries(window.__F).map(([k,f])=>[k,f.text]))").items() if 'Old summit' in k][0]
  check('kind is one property', 'kind: occasion' in t and 'landmark' not in t)
  # print (Nov 30): the button opens a preview inside the plugin's styles; Escape closes it
  pg.click('#printBtn'); pg.wait_for_timeout(600)
  check('print preview draws the year', pg.frame_locator('.prvframe').locator('.lytlc .pr-sheet .mrow').count()==12)
  # Print in Obsidian prints the window itself with only the sheet showing (a frame's print came out blank, Nov 30)
  # Print in Obsidian goes to the web browser: the finished sheet is saved as its own page and opened (Dec 18)
  pg.evaluate("""()=>{ window.__out=null; window.__node=function(m){ if(m==='fs')return {writeFileSync:function(p,h){ window.__out={p:p,h:h}; }}; if(m==='os')return {tmpdir:function(){ return '/tmp'; }}; if(m==='path')return {join:function(a,b){ return a+'/'+b; }}; if(m==='electron')return {shell:{openPath:function(p){ window.__opened=p; }}}; }; }""")
  pg.click('.prvgo'); pg.wait_for_timeout(300)
  out=pg.evaluate("window.__out")
  check('Print saves the sheet as a page and opens it in the browser', bool(out) and pg.evaluate("window.__opened")==out['p'] and 'pr-sheet' in out['h'] and out['p'].endswith('LYT Linear Calendar.html'))
  open('/tmp/lc_print.html','w').write(out['h'] if out else '')
  pg.evaluate("()=>{ delete window.__node; }")
  pg.evaluate("()=>{ window.__wp=0; window.print=()=>{ window.__wp++; }; }")
  pg.add_style_tag(content='body{background-color:rgb(26,125,164)} body.theme-light{background-color:rgb(26,125,164)}')   # a theme that colors the body (Soft Paper's frame)
  pg.click('.prvgo'); pg.wait_for_timeout(300)
  check('Print uses the window in Obsidian', pg.evaluate("window.__wp")==1 and pg.locator('#lytlc-print .pr-sheet .mrow').count()==12)
  pg.emulate_media(media='print'); pg.wait_for_timeout(300); pg.screenshot(path='/tmp/obs_print.png')
  check('no theme color around the printed sheet', pg.evaluate("getComputedStyle(document.querySelector('#lytlc-print>div')).backgroundColor") in ('rgb(255, 255, 255)','rgba(0, 0, 0, 0)') and pg.evaluate("getComputedStyle(document.body).backgroundColor+getComputedStyle(document.documentElement).backgroundColor")=='rgb(255, 255, 255)rgb(255, 255, 255)')
  check('only the sheet shows in print', pg.locator('#lytlc-print').is_visible() and not pg.locator('.workspace-leaf-content').is_visible())
  pg.emulate_media(media='screen'); pg.evaluate("()=>window.dispatchEvent(new Event('afterprint'))"); pg.wait_for_timeout(100)
  check('the sheet stays (hidden) after printing is reported done', pg.locator('#lytlc-print').count()==1 and not pg.locator('#lytlc-print').is_visible())
  pg.keyboard.press('Escape'); pg.wait_for_timeout(150); check('closing the preview takes the sheet away', pg.locator('#lytlc-print').count()==0)
  pg.keyboard.press('Escape'); pg.wait_for_timeout(200); check('Escape closes the preview', pg.locator('.prv').count()==0)
  # Escape closes the small card and goes no further, so Obsidian can't also take it and switch tabs (Nov 30)
  if pg.locator('aside.open').count(): pg.keyboard.press('Escape'); pg.wait_for_timeout(250)
  pg.evaluate("()=>{ window.__esc=0; document.addEventListener('keydown',function(e){ if(e.key==='Escape')window.__esc++; }); }")
  pg.locator('.day[data-date="2027-05-10"]').click(); pg.wait_for_timeout(250)
  had=pg.locator('.pop').count()
  pg.keyboard.press('Escape'); pg.wait_for_timeout(250)
  check('Escape closes the card and stays in the calendar', had==1 and pg.locator('.pop').count()==0 and pg.evaluate('window.__esc')==0)
  # Dec 6 audit: a mark set and cleared, then a category merged, leave the rest of the note alone
  for _ in range(3):
    if pg.locator('.pop').count() or pg.locator('#setdd.open').count(): pg.keyboard.press('Escape'); pg.wait_for_timeout(150)
  while pg.text_content('#ylab')!='2027':
    pg.click('#next' if int(pg.text_content('#ylab') or 0)<2027 else '#prev'); pg.wait_for_timeout(60)
  ws=pg.evaluate("()=>[...document.querySelectorAll('#cats .chip[data-cat]')].map(x=>[x.dataset.cat,x.textContent.trim()])")
  print('cats',ws)
  pg.locator('.seg', has_text='Dentist').first.click(); pg.wait_for_timeout(200)
  k=pg.locator('.pop .kind', has_text='Milestone'); print('kinds',k.count())
  k.click(); pg.wait_for_timeout(150); settle(); t1=text('Calendar/Dentist.md') or ''
  pg.locator('.pop .kind', has_text='Milestone').click(); pg.wait_for_timeout(150)
  pg.keyboard.press('Escape'); settle()
  wk=[c[0] for c in ws if c[1].startswith('Work')][0]; tv=[c for c in ws if c[1].startswith('Family')][0]
  pg.locator('#cats .chip[data-cat="%s"]'%wk).click(button='right'); pg.wait_for_timeout(250)
  pg.locator('.pop.cat button', has_text='Merge with').click(); pg.wait_for_timeout(100)
  tg=pg.locator('.pop.cat .catpick .chip', has_text=tv[1]); tg.click(); pg.wait_for_timeout(100); tg.click(); settle()
  t=text('Calendar/Dentist.md') or ''
  check('a mark is written as kind ('+t1.replace(chr(10),' / ')[:90]+')', 'kind: milestone' in t1)
  check('a mark cleared and a merge keep the rest of the note ('+t.replace(chr(10),' / ')[:160]+')', 'up: "[[Home]]"' in t and 'Keep this.' in t and 'Bring forms' in t and 'kind' not in t and ('Family' in t) and 'Work' not in t)
  # the theme orb (Dec 8): shows the theme you're on, lists three, picking one switches and closes
  pg.click('#thOrb'); pg.wait_for_timeout(150)
  rows=pg.eval_on_selector_all('.thpop .throw','e=>e.map(x=>x.textContent)')
  pg.click('.thpop .throw[data-th="paper"]'); pg.wait_for_timeout(150)
  st=pg.evaluate("()=>({th:document.getElementById('thOrb').dataset.th,open:!!document.querySelector('.thpop'),lc:document.querySelector('[data-lc-theme]').getAttribute('data-lc-theme')})")
  pg.click('#thOrb'); pg.wait_for_timeout(100); pg.keyboard.press('Escape'); pg.wait_for_timeout(100)
  gone=pg.evaluate("()=>!document.querySelector('.thpop')")
  check('theme orb: '+str(rows)+' '+str(st)+' esc closes '+str(gone), rows==['Play','Soft Paper','LYT Mode'] and st['th']=='paper' and not st['open'] and st['lc']=='paper' and gone)
  # every settings tab opens on one click, whatever was open before (Dec 6: Nick, settings sometimes wouldn't open)
  def sopen(): return pg.evaluate("()=>{var d=document.getElementById('setdd'); return !!d&&d.classList.contains('open')&&d.getBoundingClientRect().height>20}")
  tabs=[t for t in pg.eval_on_selector_all('.setbar button[data-tab]','e=>e.filter(x=>x.offsetParent).map(x=>x.dataset.tab)')]
  pre={'nothing':lambda:None,'card':lambda:pg.locator('.day[data-date="2027-05-10"]').click(),'item':lambda:pg.locator('#year .seg').first.click(),
       'catpop':lambda:pg.locator('#cats .chip[data-cat]').first.click(button='right'),'effcaret':lambda:None,'other tab':lambda:pg.click('.setbar [data-tab=export]'),'theme orb':lambda:pg.click('#thOrb')}
  bad=[]
  for nm,f in pre.items():
    for t in tabs:
      for _ in range(3):
        if sopen(): pg.keyboard.press('Escape'); pg.wait_for_timeout(120)
        if pg.locator('.pop').count(): pg.keyboard.press('Escape'); pg.wait_for_timeout(120)
      f(); pg.wait_for_timeout(200)
      if nm=='other tab' and t=='export': continue
      pg.click('.setbar [data-tab="%s"]'%t); pg.wait_for_timeout(200)
      if not sopen(): bad.append(nm+'→'+t)
  check('every settings tab opens in one click '+', '.join(bad), not bad)
  for _ in range(2):
    if sopen() or pg.locator('.pop').count(): pg.keyboard.press('Escape'); pg.wait_for_timeout(120)
  pg.evaluate("async()=>{ await window.__v.onClose(); }"); pg.wait_for_timeout(200)
  dbg=pg.evaluate("()=>window.__dbg||{}")
  check('the black box writes debug.log on close ('+str(list(dbg.keys()))+' '+(list(dbg.values())[0][:120] if dbg else '')+')', any(k.endswith('debug.log') for k in dbg))
  pg.evaluate("async()=>{ var v=window.__view({app:window.__app}); window.__v=v; await v.onOpen(); }"); pg.wait_for_timeout(300)
  pg.evaluate("async()=>{ await window.__v.onClose(); }")
  check('closing removes the layer', pg.locator('.lytlc-layer').count()==0)
  check('no page errors '+('; '.join(errs[:3])), not errs)
  print('log:', log())
  print('ALL PASS' if ok else 'SOME FAILED'); sys.exit(0 if ok else 1)
