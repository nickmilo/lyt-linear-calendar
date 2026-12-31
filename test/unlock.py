#!/usr/bin/env python3
"""What the book opens, with a LYT Pass or a code, from a category's card and from Obsidian's settings; and that it's all still open after a restart.
Run: python3 test/unlock.py [folder for screenshots]   (needs Playwright and Chrome). It borrows the stand-in for Obsidian from smoke.py."""
import json, pathlib, re, sys
from playwright.sync_api import sync_playwright
R=pathlib.Path(__file__).resolve().parent.parent; SH=sys.argv[1] if len(sys.argv)>1 else None
MAIN=(R/'main.js').read_text(); CSS=(R/'styles.css').read_text(); src=(R/'test/smoke.py').read_text()
ns={}; exec(src[src.index('FILES={'):src.index('ok=True')],{},ns); FILES,STUB=ns['FILES'],ns['STUB']
HTML=re.search(r"pg\.set_content\('(.*?)'\+CSS\+'(.*?)'\)",src).groups()
# a settings tab that can be worked, a data file that survives a restart, and a phone when asked
STUB+=r"""
window.__disk=window.__disk||{folder:'Linear'};
window.__app.vault.getName=()=>'My Vault & Co'; window.__obs.Plugin.prototype.registerObsidianProtocolHandler=function(a,f){ window.__proto=[a,f]; }; window.open=function(u){ window.__opened=u; };
window.__obs.Plugin.prototype.loadData=async function(){ return JSON.parse(JSON.stringify(window.__disk)); }; window.__obs.Plugin.prototype.saveData=async function(d){ window.__disk=JSON.parse(JSON.stringify(d)); };
window.__obs.Setting=class{ constructor(c){ this.el=document.createElement('div'); this.el.className='set'; c.appendChild(this.el); this.controlEl=document.createElement('div'); this.el.appendChild(this.controlEl); } setName(t){ this.n=t; this.el.dataset.name=t; return this; } setDesc(t){ this.el.dataset.desc=t; return this; } setHeading(){ return this; }
  addText(f){ var i=document.createElement('input'), o={setPlaceholder(){return o},setValue(v){i.value=v;return o},onChange(g){i.oninput=function(){g(i.value)};return o}}; this.el.appendChild(i); f(o); return this; }
  addDropdown(f){ var i=document.createElement('select'), o={addOption(k,t){var x=document.createElement('option');x.value=k;x.textContent=t;i.appendChild(x);return o},setValue(v){i.value=v;return o},onChange(g){i.onchange=function(){g(i.value)};return o}}; this.el.appendChild(i); f(o); return this; }
  addButton(f){ var i=document.createElement('button'), o={setButtonText(t){i.textContent=t;return o},setCta(){i.className='mod-cta';return o},onClick(g){i.onclick=g;return o}}; this.el.appendChild(i); f(o); return this; } };
if(window.__phone)window.__obs.Platform={isMobile:true};
"""
n=0
def check(name,cond,more=''):
  global n; n+=1; print(('PASS ' if cond else 'FAIL ')+name+(' '+str(more) if not cond else ''))
  if not cond: sys.exit(1)
with sync_playwright() as p:
  b=p.chromium.launch(executable_path='/usr/bin/google-chrome'); errs=[]; out=[]
  def start(disk=None,w=1300,phone=False,theme='play',main=MAIN):
    c=b.new_context(viewport={'width':w,'height':900}); c.route('**/*',lambda r:(out.append(r.request.url),r.abort()) if 'test.local' not in r.request.url else r.fulfill(content_type='text/html',body=HTML[0]+CSS+HTML[1])); pg=c.new_page(); pg.on('pageerror',lambda e:errs.append(str(e))); pg.goto('https://test.local/')
    d=disk or {'folder':'Linear'}; d.setdefault('set',{})['theme']=theme
    pg.add_script_tag(content='window.__disk='+json.dumps(d)+';window.__phone='+json.dumps(phone)+';window.__files='+json.dumps(FILES)+';'+STUB)
    # passes made with a key of our own, which stands in for LYT Pass's
    jwk=pg.evaluate("async()=>{ var k=await crypto.subtle.generateKey({name:'ECDSA',namedCurve:'P-256'},true,['sign','verify']); window.__k=k.privateKey; var j=await crypto.subtle.exportKey('jwk',k.publicKey); return {x:j.x,y:j.y}; }")
    m=re.sub(r"x:'aGU5[^']+',y:'[^']+'","x:'%s',y:'%s'"%(jwk['x'],jwk['y']),main)
    pg.evaluate("async src=>{ window.activeDocument=document; var module={exports:null}; new Function('require','module',src)(function(){ return window.__obs; },module); var pl=new module.exports(window.__app); await pl.onload(); window.__v=window.__view({app:window.__app}); await window.__v.onOpen(); }",m); pg.wait_for_timeout(250); return pg
  def mint(pg,unl,iss='lytpass.com',ago=0): return pg.evaluate("async([u,iss,ago])=>{ var e=function(o){ return btoa(typeof o==='string'?o:JSON.stringify(o)).replace(/\\+/g,'-').replace(/\\//g,'_').replace(/=+$/,''); }, h=e({alg:'ES256',kid:'8b6004c0'})+'.'+e({iss:iss,sub:'user_1',unlocks:u,...(ago==null?{}:{iat:Math.floor(Date.now()/1000)-ago})}); var s=new Uint8Array(await crypto.subtle.sign({name:'ECDSA',hash:'SHA-256'},window.__k,new TextEncoder().encode(h))); return h+'.'+e(String.fromCharCode.apply(null,s)); }",[unl,iss,ago])
  disk=lambda pg:(pg.wait_for_timeout(450),pg.evaluate('window.__disk'))[1]
  def card(pg):
    if pg.locator('#cats .chip[data-cat]').first.is_visible() is False: pg.evaluate("()=>{ var o=document.querySelector('#catsOpener')||document.querySelector('.catsopen'); o&&o.click(); }"); pg.wait_for_timeout(150)
    pg.locator('#cats .chip[data-cat]').first.click(button='right'); pg.wait_for_selector('.mpick')
  locked=lambda pg:pg.locator('.mpick .locked').count()
  # a mark only the book opens
  pg=start(); card(pg); check('12 book marks and 12 hardcover marks start locked',locked(pg)>=24,locked(pg)); pg.locator('.mpick [title^="Purple light"],.mpick .locked').first.click(); pg.wait_for_selector('.uoffer')
  check('it says how, and never promises a code by email','comes with the book' in pg.inner_text('.uoffer') and 'receipt' not in pg.inner_text('.uoffer') and (pg.click('text=Pre-order the book'),pg.evaluate('window.__opened'))[1]=='https://lytlinearcalendar.com/book/?from=obsidian#vault=My%20Vault%20%26%20Co')
  PH='[placeholder="Paste your LYT Pass"]'
  def paste(pg,v):
    if not pg.locator(PH).count(): pg.click('text=Connect LYT Pass')
    pg.fill(PH,v); pg.locator('.uoffer .ugo').nth(1).click(); pg.wait_for_timeout(300)
  check('LYT Pass is the only way in',pg.locator('.uoffer input').count()==0 and 'order number' not in pg.inner_text('.uoffer').lower() and pg.locator('.uoffer .ugo').all_inner_texts()==['Connect LYT Pass'])
  if SH: pg.locator('.uoffer').screenshot(path=SH+'/plug-1.png')
  before=locked(pg); paste(pg,mint(pg,['book'])); d=disk(pg)
  check('an ebook opens the four colors, not the hardcover’s',d['own']=={'any':True,'hard':False,'all':False} and 0<locked(pg)<before,d['own'])
  check('the mark they clicked is on',pg.locator('.uoffer').count()==0 and pg.locator('.mpick .on.locked').count()==0 and pg.locator('.mpick .on').count()==1)
  pg=start(d); card(pg); check('still open after a restart',0<locked(pg)<before,(locked(pg),before)); pg.locator('.mpick .locked').first.click(); check('a hardcover mark says so','comes with the hardcover' in pg.inner_text('.uoffer') and 'Add your hardcover' in pg.inner_text('.uoffer'))
  paste(pg,mint(pg,['book','book-hardcover'])); d=disk(pg); check('the hardcover opens everything',d['own']['hard'] and locked(pg)==0); pg=start(d); card(pg); check('and it lasts',locked(pg)==0)
  r=pg.locator('.glowtog').bounding_box(); check('the glows link sits on one line, clear of the marks',r['width']>100 and r['height']<34,r)
  # a LYT Pass
  pg=start(); card(pg); pg.locator('.mpick .locked').first.click(); check('no paste box before Connect',pg.locator('[placeholder="Paste your LYT Pass"]').count()==0); pg.click('text=Connect LYT Pass'); check('after Connect, it says what to do if Obsidian didn’t open','Obsidian didn’t open?' in pg.inner_text('.uoffer')); key=lambda v:(pg.fill('[placeholder="Paste your LYT Pass"]',v),pg.locator('.uoffer .ugo').nth(1).click(),pg.wait_for_timeout(200))
  key('nope'); check('something that isn’t a pass is refused','isn’t a LYT Pass' in pg.inner_text('.umsg'))
  good=mint(pg,['book','book-hardcover']); h,by,sg=good.split('.'); weak=mint(pg,['book'])
  for nm,v in (('changed',weak.split('.')[0]+'.'+by+'.'+weak.split('.')[2]),('cut short',good[:-9]),('from somewhere else',mint(pg,['book'],'evil.com')),('nonsense','a.b.c')): key(v); check('a pass that’s '+nm+' is refused','LYT Pass didn’t work' in pg.inner_text('.umsg') and not any(disk(pg).get('own',{}).values()))
  
  for nm,ago in (('two days old',172800),('with no date',None)): key(mint(pg,['book','book-hardcover'],ago=ago)); check('a pass '+nm+' opens nothing','more than a day old' in pg.inner_text('.umsg') and not any(disk(pg).get('own',{}).values()))
  key(mint(pg,[])); check('a pass with no book says so','no book on it yet' in pg.inner_text('.umsg')); key(good[:60]+'\n '+good[60:]); d=disk(pg); check('a hardcover pass opens everything, line breaks and all',d['own']['hard'] and locked(pg)==0); check('the pass isn’t kept',sg not in json.dumps(d))
  # Connect: out to LYT Pass, and back through Obsidian's own link
  pg=start(json.loads(json.dumps({'folder':'Linear','set':{'lifeOn':True,'advOpen':True}}))); card(pg); pg.locator('.mpick .locked').first.click(); pg.click('text=Connect LYT Pass'); href=pg.evaluate('window.__opened'); check('Connect names the vault after the #, which is never sent',href=='https://lytpass.com/?app=obsidian#vault=My%20Vault%20%26%20Co',href)
  back=lambda pg,v:(pg.evaluate("v=>window.__proto[1]({action:'lyt-linear-calendar',vault:'My Vault & Co',pass:v})",v),pg.wait_for_timeout(300)); check('it listens for the way back',pg.evaluate('window.__proto[0]')=='lyt-linear-calendar')
  back(pg,mint(pg,['book'],ago=172800)); check('nor does an old link','day old' in pg.evaluate('window.__notice') and not any(disk(pg).get('own',{}).values()))
  w=mint(pg,['book']); back(pg,w[:-6]+'AAAAAA'); check('a forged link opens nothing','didn’t work' in pg.evaluate('window.__notice') and not any(disk(pg).get('own',{}).values())); back(pg,''); check('nor does an empty one',not any(disk(pg).get('own',{}).values()))
  back(pg,w); d=disk(pg); check('the pass connects, says so, and Advanced comes back','LYT Pass connected' in pg.evaluate('window.__notice') and d['own']=={'any':True,'hard':False,'all':False} and pg.locator('#lifeBtn').is_visible()); back(pg,mint(pg,['book','book-hardcover'])); d=disk(pg); check('connecting again after adding the hardcover opens the rest',d['own']['hard']); pg=start(d); check('and it lasts after a restart',disk(pg).get('own',d['own'])['hard'])
  # Obsidian's settings
  pg=start(); pg.evaluate("()=>{ window.__tab.display(); document.body.appendChild(window.__tab.containerEl); }"); S=lambda t:pg.locator('.set[data-name="%s"]'%t); act=lambda x:x.evaluate('e=>e.click()')
  st=lambda pg:pg.locator('.lcal-own').all_inner_texts(); names=lambda pg:pg.eval_on_selector_all('.set','e=>e.map(x=>x.dataset.name)')
  check('settings: nothing is open yet, and it says what opens each',st(pg)==['Any edition','Any edition','Hardcover'],st(pg)); check('settings: in order, with no Reset and the paste box folded',names(pg)[2:]==['Unlock more by pre-ordering my book','Book colors','Advanced features','Hardcover colors','LYT Pass','Don’t have the book yet?'],names(pg)); act(S('Don’t have the book yet?').locator('button')); check('settings: Pre-order goes to the book',pg.evaluate('window.__opened')=='https://lytlinearcalendar.com/book/?from=obsidian#vault=My%20Vault%20%26%20Co')
  check('settings: the note sits between the heading and the list',pg.locator('.lcal-note:not(.lcal-help) p').count()==3 and pg.locator('.lcal-note p').nth(2).text_content()=='Thank you,\nNick' and pg.locator('.lcal-note p').first.text_content()=='I hope this does not seem like too strange of a request but I have just spent the past 7 years of my life working on Linking Your Thinking. It has culminated in the Linking Your Thinking book and I truly believe it is a perfect book for anyone who uses Obsidian.' and pg.eval_on_selector_all('.lcal-note:not(.lcal-help) a','e=>e.map(x=>x.textContent+x.href)')==['the Linking Your Thinking bookhttps://www.amazon.com/dp/1668224909'] and pg.evaluate("()=>{ var n=document.querySelector('.lcal-note'); return n.previousElementSibling.dataset.name+'|'+n.nextElementSibling.dataset.name; }")=='Unlock more by pre-ordering my book|Book colors')
  back(pg,mint(pg,['book'])); pg.evaluate("()=>window.__tab.display()"); d=disk(pg); check('settings: an ebook shows what’s yours and what isn’t',d['own']=={'any':True,'hard':False,'all':False} and st(pg)==['✓ Yours with the book']*2+['Hardcover'] and names(pg)[-7:]==['Unlock more by pre-ordering my book','Book colors','Advanced features','Hardcover colors','LYT Pass','Don’t have the hardcover yet?','Reset'],names(pg))
  act(S('LYT Pass').locator('.mod-cta')); check('settings: the paste box comes only after Connect',S('Obsidian didn’t open?').count()==1 and S('LYT Pass').locator('button').count()==1); check('settings: Connect opens LYT Pass',pg.evaluate('window.__opened').startswith('https://lytpass.com/?app=obsidian#vault='))
  v=mint(pg,['book','book-hardcover']); S('Obsidian didn’t open?').locator('input').evaluate("(e,v)=>{ e.value=v; e.oninput(); }",v); act(S('Obsidian didn’t open?').locator('button')); pg.wait_for_timeout(300); check('settings: a pass adds the hardcover, and the boxes go away',st(pg)==['✓ Yours with the book']*2+['✓ Yours with the hardcover'] and names(pg)[-5]=='Unlocked with a book order' and names(pg)[-1]=='Reset' and S('LYT Pass').count()==0 and pg.locator('.lcal-note:not(.lcal-help)').count()==0 and S('Obsidian didn’t open?').count()==0)
  pg=start({'folder':'Linear','own':{'all':True}}); pg.evaluate("()=>{ window.__tab.display(); document.body.appendChild(window.__tab.containerEl); }"); check('settings: a code says so',st(pg)==['✓ Yours with a code']*3,st(pg))
  for own in ({},{'any':True},{'all':True}):
    pg=start({'folder':'Linear','own':dict(own)}); pg.evaluate("()=>{ window.__tab.display(); document.body.appendChild(window.__tab.containerEl); }")
    check('settings: help is the last thing, whatever is open '+str(own),pg.evaluate("()=>window.__tab.containerEl.lastElementChild.classList.contains('lcal-help')") and pg.locator('.lcal-help').text_content()=="For any trouble accessing your bonuses, please email hello@linkingyourthinking.com. (I am new at a lot of this stuff, and if you happen to have a poor experience, I'm sorry and ask for your patience.) For any bug-related issues, please go to the GitHub page (as usual with Obsidian plugins) and submit an issue there." and pg.eval_on_selector_all('.lcal-help a','e=>e.map(x=>x.href)')==['mailto:hello@linkingyourthinking.com','https://github.com/nickmilo/lyt-linear-calendar/issues'])
  # Advanced comes with the book: off without it, remembered, and back with any edition; the notes never change
  ADV=['kindFilter','moreMarks','lifeOn']; FREE=['btnGlance','btnFocus','btnPlaces']
  mine={'folder':'Linear','set':dict({k:True for k in ADV},view='life',advOpen=True,noNames=True)}; notes=lambda pg:pg.evaluate("()=>JSON.stringify(Object.values(window.__F).map(f=>[f.path,f.text]))")
  hid=lambda pg:[pg.locator('#'+x).is_visible() for x in ('lifeBtn',)]; free=lambda pg:[pg.locator('#'+x).is_visible() for x in ('glanceBtn','focusBtn','placesBtn','advBtn')]
  def display(pg):
    if not pg.locator('.setdd.open').count(): pg.click('.setbar [data-tab=cal]')
    pg.wait_for_selector('.setdd.open .advsec')
  pg=start(json.loads(json.dumps(mine))); was=notes(pg); check('without the book: no extra buttons, and the year is showing',not any(hid(pg)) and pg.locator('#year .day').count()>300,hid(pg))
  display(pg); check('Advanced says what it holds and how to open it','Comes with the book' in pg.inner_text('.advsec') and pg.locator('.ulist li').count()==6 and pg.locator('.advsec .uoffer').count()==1); check('hidden names stay hidden, and can be shown again',pg.locator('.advsec input[type=checkbox]').count()==1 and pg.locator('.advsec input[type=checkbox]').is_checked())
  if SH: pg.locator('.setdd').screenshot(path=SH+'/plug-adv.png')
  check('Advanced is one frame, and says it comes with the book once',pg.inner_text('.advframe').lower().count('with the book')==1 and pg.locator('.advframe .uoffer').count()==1 and pg.locator('.advframe').evaluate("e=>e.compareDocumentPosition(document.querySelector('.hdrbtns'))&4"))
  pg.locator('.advsec input[type=checkbox]').click(); pg.wait_for_timeout(150); d=disk(pg); check('what was on is remembered',sorted(d['set']['advWas'])==sorted(ADV) and not d['set']['noNames'],d['set'].get('advWas'))
  pg=start(d); check('still off after a restart',not any(hid(pg)) and sorted(disk(pg)['set'].get('advWas',ADV))==sorted(ADV)); display(pg); paste(pg,mint(pg,['book'])); pg.wait_for_timeout(200); d=disk(pg)
  check('any edition opens Advanced and brings it all back',all(d['set'][k] for k in ADV) and 'advWas' not in d['set'] and all(hid(pg)),hid(pg)); check('the usual Advanced section is there',pg.locator('.advsec .uoffer').count()==0 and pg.locator('.advsec input[type=checkbox]').count()>=7 and pg.locator('.hdrbtns input').count()==3 and pg.locator('.advsec',has_text='Places button').count()==0)
  pg=start(d); check('and after a restart',all(hid(pg)),hid(pg)); check('no note was changed',notes(pg)==was)
  # your own shaded days, and the calendar file at the end of Note properties (Dec 31)
  pg=start({'folder':'Linear','own':{'any':True},'set':{'advOpen':True}}); display(pg); pg.locator('.chk',has_text='Choose which days are shaded').click(); pg.wait_for_timeout(300); pg.click('.offrow button[title=Friday]'); pg.wait_for_timeout(200)
  check('your own shaded days',pg.evaluate("[...new Set([...document.querySelectorAll('#year .day.we')].map(x=>new Date(x.dataset.date+'T12:00').getDay()))].sort().join()")=='0,5,6'); pg.locator('.offrow').scroll_into_view_if_needed(); pg.screenshot(path='/tmp/plug_off.png')
  pg.click('.setbar [data-tab=export]'); pg.wait_for_timeout(300); pg.locator('.icsfld').scroll_into_view_if_needed(); pg.screenshot(path='/tmp/plug_ics.png')
  check('the calendar file comes last in Note properties',pg.locator('#setdd .body>.fld').last.inner_text().startswith('Other calendar apps'))
  with pg.expect_download() as dl: pg.locator('.icsfld .linkbtn').click()
  t=open(dl.value.path(),encoding='utf-8').read(); check('the calendar file downloads',dl.value.suggested_filename=='LYT Linear Calendar.ics' and 'BEGIN:VEVENT' in t)
  pg=start({'folder':'Linear','own':{'any':True},'set':{'advOpen':True}}); display(pg); pg.locator('.chk',has_text='Vertical view').click(); check('the vertical view turns, with the menu stepping back',pg.locator('.flybox').count()==1 and (pg.wait_for_timeout(450),float(pg.evaluate("getComputedStyle(document.querySelector('.setdd')).opacity"))<.3)[1])
  pg.wait_for_timeout(2300); check('and lands: twelve columns, every day, nothing left over',pg.locator('.year.vert .mrow.vm').count()==12 and pg.locator('.year.vert .day[data-date]').count()==365 and pg.locator('.flybox').count()==0 and pg.evaluate("getComputedStyle(document.querySelector('.setdd')).opacity")=='1'); check('triangles point down',pg.evaluate("()=>[...document.querySelectorAll('.cats .mk.t')].every(x=>getComputedStyle(x).rotate==='180deg')"))
  if len(sys.argv)>1: pg.screenshot(path=sys.argv[1]+'/vertical.png')
  u=pg.locator('.chk.sub'); check('a button for the header is offered under it',u.count()==1 and u.inner_text()=='Add toggle button to header bar' and not pg.locator('#turnBtn').is_visible())
  u.click(); pg.wait_for_timeout(200); pg.keyboard.press('Escape'); pg.wait_for_timeout(300); pg.click('#turnBtn'); fly=pg.locator('.flybox').count(); pg.wait_for_timeout(2300); check('and turns the year from there, with no menu open',fly==1 and pg.locator('.year.vert').count()==0 and pg.locator('#turnBtn').is_visible())
  if len(sys.argv)>1: pg.screenshot(path=sys.argv[1]+'/button.png')
  pg=start({'folder':'Linear','own':{'any':True}}); display(pg); check('nothing in Display can clear the vault’s notes','Clear the calendar' not in pg.inner_text('.setdd') and 'browser' not in pg.inner_text('.setdd'))
  # At a glance, Focus and Places are free (Dec 26)
  pg=start(); display(pg); check('free: the buttons start off, in Display itself',not any(free(pg)) and pg.locator('.hdrbtns input').count()==3)
  for x in ('At a glance','Focus','Places'): pg.locator('.hdrbtns .chk',has_text=x).click(); pg.wait_for_timeout(100)
  check('free: each adds its button, with no book',all(free(pg)) and not any(hid(pg)),free(pg)); pg.wait_for_timeout(700); d=disk(pg); pg=start(d); check('free: still there after a restart',all(free(pg)),free(pg))
  pg=start({'folder':'Linear','set':{'btnFocus':True}}); check('free: Focus alone doesn’t bring Where you’ve lived',free(pg)==[False,True,False,False],free(pg))
  pg=start({'folder':'Linear','set':{'advWas':['btnFocus','lifeOn']}}); d=disk(pg); check('free: what 0.4.0 switched off is on again, and the rest still waits',free(pg)[1] and not any(hid(pg)),free(pg))
  # Reset: locked again, for good, with nothing else changed; and it can be opened again
  pg=start({'folder':'Linear','set':{'lifeOn':True},'own':{'any':True,'hard':True,'all':False}}); was=notes(pg); pg.evaluate("()=>{ window.__tab.display(); document.body.appendChild(window.__tab.containerEl); }"); act(S('Reset').locator('button')); d=disk(pg); check('Reset leaves the notes alone and remembers Advanced',notes(pg)==was and d['set'].get('advWas')==['lifeOn']); check('Reset locks it all again',not any(d['own'].values()) and S('LYT Pass').count()==1 and S('Reset').count()==0,d['own']); pg=start(d); card(pg); check('still locked after a restart',locked(pg)>=24 and not any(disk(pg)['own'].values()))
  pg.locator('.mpick .locked').first.click(); paste(pg,mint(pg,['book','book-hardcover'])); check('and it opens again',disk(pg)['own']['hard'])
  # two devices on one vault: the one that's behind never closes what the other opened
  pg=start(); pg.evaluate("()=>{ window.__disk.own={any:true,hard:true,all:false}; }"); card(pg); pg.locator('.mpick button:not(.locked):not(.on)').first.click(); check('another device’s unlock survives this one saving',disk(pg)['own']['hard'])
  # looks: three themes, and a phone
  for t in ('play','paper','dark'):
    pg=start(theme=t); card(pg); pg.locator('.mpick .locked').first.click(); paste(pg,'12345')
    if SH: pg.locator('.uoffer').screenshot(path=SH+'/plug-%s.png'%t)
  if SH:
    for t in ('play','paper','dark'):
      pg=start({'folder':'Linear','set':{'advOpen':True}},theme=t); display(pg); pg.wait_for_timeout(200); pg.locator('.setdd').screenshot(path=SH+'/adv-%s.png'%t)
    pg.click('.advhd'); pg.wait_for_timeout(200); pg.locator('.setdd').screenshot(path=SH+'/adv-shut.png')
  pg=start(w=390,phone=True); card(pg); pg.locator('.mpick .locked').first.click(); r=pg.locator('.uoffer').bounding_box(); check('it fits a phone',r['x']>=0 and r['x']+r['width']<=390,r)
  if SH: pg.locator('.uoffer').scroll_into_view_if_needed(); pg.screenshot(path=SH+'/plug-phone.png')
  # an update: Obsidian starts the code before it adds styles.css. The year must come out as if they had been there all along
  bare=re.sub(r'@import[^\n]*\n','',CSS); at=dict(FILES)
  for i,d in enumerate(('2026-02-07','2026-02-12','2026-03-10','2026-06-08','2026-12-04')): at['Linear/late%d.md'%i]='---\nstart: '+d+'\n---\n'
  def update(delay):
    pg=b.new_page(viewport={'width':1300,'height':900}); pg.on('pageerror',lambda e:errs.append(str(e))); pg.set_content(HTML[0]+(bare if delay is None else '')+HTML[1])
    pg.add_script_tag(content="window.__disk={folder:'Linear',set:{scroll:true}};window.__files="+json.dumps(at)+';'+STUB+"window.__app.loadLocalStorage=k=>k==='lytlc.at'?'{\"k\":\"2026-5-0\",\"off\":-10}':null; window.__app.saveLocalStorage=()=>{};")
    pg.evaluate("async src=>{ window.activeDocument=document; var module={exports:null}; new Function('require','module',src)(function(){ return window.__obs; },module); var pl=new module.exports(window.__app); await pl.onload(); window.__v=window.__view({app:window.__app}); window.__v.onOpen(); }",MAIN)
    if delay: pg.wait_for_timeout(delay); pg.evaluate("c=>{ var s=document.createElement('style'); s.textContent=c; document.head.appendChild(s); }",bare)
    pg.wait_for_timeout(900); return pg.evaluate("()=>[...document.querySelectorAll('#year .seg svg')].map(e=>{ var r=e.getBoundingClientRect(); return [Math.round(r.left),Math.round(r.top)]; }).concat([[document.querySelector('#ylab').textContent,getComputedStyle(document.querySelector('.view-content')).visibility]])")
  want=update(None)
  for ms in (100,600,2600): got=update(ms); check('an update with the styles %d ms late looks the same'%ms,len(want)>5 and got==want,(want[:3],got[:3],got[-1]))
  check('nothing was sent anywhere',not [u for u in out if 'fonts.g' not in u],out[:3]); check('no page errors',not errs,errs); print('ALL PASS',n)
