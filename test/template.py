#!/usr/bin/env python3
"""Template for new notes: a new item's note takes the template's properties and layout, and nothing the calendar does later clears them.
Run: python3 test/template.py   (needs Playwright and Chrome). It borrows the stand-in for Obsidian from smoke.py; every case starts afresh."""
import json, pathlib, re, sys
from playwright.sync_api import sync_playwright
R=pathlib.Path(__file__).resolve().parent.parent
MAIN=(R/'main.js').read_text(); CSS=(R/'styles.css').read_text(); src=(R/'test/smoke.py').read_text()
ns={}; exec(src[src.index('FILES={'):src.index('ok=True')],{},ns); FILES,STUB=ns['FILES'],ns['STUB']
HTML=re.search(r"pg\.set_content\('(.*?)'\+CSS\+'(.*?)'\)",src).groups()
FILES=dict(FILES)
FILES['x/Event.md']='---\ntype:\n  - calendar\nyear: {{year}}\nname: {{title}}\nlocation:\ncategory: Nonsense\nup: "[[Mine]]"\nstart:\nend:\n---\n## Plan\nPack for {{title}}\n\n## Reflection\n\n## Links\n* {{date}} {{other}}\n'
FILES['x/Bare.md']='# {{title}}\n\n# Notes\n'
FILES['x/Windows.md']='---\r\ntype: event\r\n---\r\n## Plan\r\n\r\n## Reflection\r\n'
un=(R/'test/unlock.py').read_text(); STUB+=un[un.index('window.__obs.Setting=class'):un.index('if(window.__phone)')]   # settings that can be worked
STUB+=r"""
window.__obs.SuggestModal=class{ constructor(a){ this.app=a; } setPlaceholder(){} open(){ window.__pick=this; } };
window.__app.vault.configDir='.obsidian'; window.__app.vault.adapter.read=async function(p){ if(p!=='.obsidian/templates.json'||window.__tfolder==null)throw new Error('ENOENT'); return JSON.stringify({folder:window.__tfolder}); };
window.__obs.Plugin.prototype.loadData=async function(){ return JSON.parse(JSON.stringify(window.__disk)); }; window.__obs.Plugin.prototype.saveData=async function(d){ window.__disk=JSON.parse(JSON.stringify(d)); };
"""
ok=True
def check(name,cond,more=''):
  global ok; ok=ok and bool(cond); print(('PASS ' if cond else 'FAIL ')+name+('' if cond else ' '+repr(more)))
with sync_playwright() as p:
  b=p.chromium.launch(executable_path='/usr/bin/google-chrome'); errs=[]
  def start(template):
    c=b.new_context(viewport={'width':1300,'height':900}); c.route('**/*',lambda r:r.abort() if 'test.local' not in r.request.url else r.fulfill(content_type='text/html',body=HTML[0]+CSS+HTML[1])); pg=c.new_page(); pg.on('pageerror',lambda e:errs.append(str(e))); pg.goto('https://test.local/')
    d={'folder':'Linear','year':2027}
    if template: d['template']=template
    pg.add_script_tag(content='window.__disk='+json.dumps(d)+';window.__files='+json.dumps(FILES)+';'+STUB)
    pg.evaluate("async src=>{ window.activeDocument=document; var module={exports:null}; new Function('require','module',src)(function(){ return window.__obs; },module); var pl=new module.exports(window.__app); await pl.onload(); window.__v=window.__view({app:window.__app}); await window.__v.onOpen(); }",MAIN); pg.wait_for_timeout(300)
    return pg
  files=lambda pg,name:[f for f in pg.evaluate("Object.keys(window.__F)") if name in f]
  text=lambda pg,f:pg.evaluate("f=>window.__F[f]&&window.__F[f].text",f)
  def add(pg,name,a,z):
    A,Z=[pg.locator('.day[data-date="%s"]'%d).bounding_box() for d in (a,z)]; x=lambda q:(q['x']+q['width']/2,q['y']+q['height']/2)
    pg.mouse.move(*x(A)); pg.mouse.down(); pg.mouse.move(x(A)[0]+15,x(A)[1],steps=3); pg.mouse.move(*x(Z),steps=5); pg.mouse.up()
    pg.keyboard.type(name); pg.wait_for_timeout(200); pg.keyboard.press('Escape'); pg.wait_for_timeout(1200)
    f=files(pg,name.split(':')[0]); return f[0] if len(f)==1 else ''
  def key(pg,k): pg.evaluate("document.activeElement&&document.activeElement.blur()"); pg.keyboard.press(k); pg.wait_for_timeout(1200)

  pg=start('x/Event.md'); f=add(pg,'Gala: night','2027-06-15','2027-06-17'); t=text(pg,f) or ''
  check('the template’s properties and layout, filled in',all(x in t for x in ['type:\n  - calendar\n','year: 2027\n','name: Gala night\n','location:\n','up: "[[Mine]]"\n','Pack for Gala: night\n','## Links\n* 2027-06-15 {{other}}\n']),t)
  check('dates and category come from the item','start: 2027-06-15\n' in t and 'end: 2027-06-17\n' in t and 'Nonsense' not in t,t)
  check('each property once, and Note properties adds what the template lacks',all(t.count('\n'+k+':')==1 for k in ['start','end','category','up','year','collections']),t)
  key(pg,'Control+z'); gone=not files(pg,'Gala'); key(pg,'Control+Shift+z'); back=files(pg,'Gala')
  check('undo takes the note away and redo brings it back whole',gone and len(back)==1 and text(pg,back[0])==t,(gone,back,back and text(pg,back[0])))
  # move it, then undo the move: only the dates change, never the template's words
  f=back[0] if back else f; s=pg.locator('.seg',has_text='Gala').first.bounding_box(); w=pg.locator('.day[data-date="2027-06-16"]').bounding_box()['width']; y=s['y']+s['height']/2; x=s['x']+s['width']/2
  pg.mouse.move(x,y); pg.mouse.down(); pg.mouse.move(x+w,y,steps=6); pg.mouse.move(x+2*w,y,steps=6); pg.mouse.up(); pg.wait_for_timeout(1200)
  m=files(pg,'Gala'); mt=text(pg,m[0]) if m else ''
  # Obsidian reports the change and the calendar reads the note back in between (it ignores its own writes for 2.5 seconds)
  pg.wait_for_timeout(2600); pg.evaluate("f=>window.__fire('meta','changed',window.__F[f])",m[0] if m else ''); pg.wait_for_timeout(1300); key(pg,'Control+z'); u=files(pg,'Gala'); ut=text(pg,u[0]) if u else ''
  body=lambda q:q.split('\n---\n',1)[-1]
  check('moving it, and undoing that, keep the words',('start: 2027-06-15' not in mt) and 'start: 2027-06-15' in ut and body(mt)==body(ut)==body(t),(mt,ut))

  pg=start('x/Bare.md'); f=add(pg,'Quiet days','2027-06-15','2027-06-16'); t=text(pg,f) or ''
  check('a template without properties or Plan keeps its layout','start: 2027-06-15\n' in t and t.endswith('---\n# Quiet days\n\n# Notes\n'),t)
  key(pg,'Control+z'); key(pg,'Control+Shift+z'); back=files(pg,'Quiet'); check('and comes back whole too',len(back)==1 and text(pg,back[0])==t,back and text(pg,back[0]))

  pg=start('x/Windows.md'); t=text(pg,add(pg,'From Windows','2027-06-15','2027-06-16')) or ''
  check('a template with Windows line ends','\ntype: event\n' in t and '\r' not in t and t.count('\n---\n')==1,t)
  pg=start('x/Gone.md'); t=text(pg,add(pg,'Plain days','2027-06-15','2027-06-16')) or ''
  check('a missing template says so, and the note gets the usual layout','x/Gone.md' in (pg.evaluate('window.__notice') or '') and t.endswith('---\n## Plan\n\n## Reflection\n'),t)
  pg=start(None); t0=text(pg,add(pg,'Plain days','2027-06-15','2027-06-16')) or ''
  check('no template: the same note as ever',t0==t and t0!='' and not pg.evaluate('window.__notice'),t0)
  # Choose: the notes in Obsidian's own Templates folder, or every note without one
  choose=lambda folder:(pg.evaluate("f=>{ window.__tfolder=f; window.__pick=null; window.__tab.display(); [].slice.call(window.__tab.containerEl.querySelectorAll('.set')).filter(x=>x.dataset.name==='Template for new notes')[0].querySelector('button').click(); }",folder),pg.wait_for_timeout(100),pg.evaluate("q=>window.__pick.getSuggestions(q).map(f=>f.path)",''))[2]
  every=pg.evaluate("Object.keys(window.__F).length")
  got=choose('x'); check('Choose lists the Templates folder',got==['x/Bare.md','x/Event.md','x/Windows.md'],got)
  got=pg.evaluate("window.__pick.getSuggestions('ev').map(f=>f.path)"); check('and searches in it',got==['x/Event.md'],got)
  pg.evaluate("window.__pick.onChooseSuggestion(window.__F['x/Event.md'])"); pg.wait_for_timeout(500); check('the chosen template is kept',pg.evaluate('window.__disk.template')=='x/Event.md')
  got=[len(choose(f)) for f in (None,'','nowhere')]; check('without a folder, or with an empty one, it lists every note',got==[every]*3,(got,every))
  check('no page errors',not errs,errs[:3])
print('ALL PASS' if ok else 'SOME FAILED'); sys.exit(0 if ok else 1)
