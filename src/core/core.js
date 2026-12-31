/* LYT Linear Calendar core, shared by the web app and the Obsidian plugin.
   GPL-3.0. (c) Linking Your Thinking.
   Included as source into each shell's closure at build time (no modules, no bundler).
   A shell must define: S (state, with notes, cats, hidden, trends, years, set), save(), EX (export options),
   COLW, drag, pickedId, LD, hovDate, hovId, and the hooks the drawing calls: renderCats, refreshPanel,
   strandColorPop, closeLifePop, openNote, itemPop. Element ids used: year, ylab. */
var MARKS=['c v','c m','c g','v','m','g','t v','t m','t g'];
var BONUS=['c p','p','t p','c y','y','t y','c cy','cy','t cy','c pk','pk','t pk'];
/* hardcover only (Citrus, Ink, X's and O's, terracotta and ochre) and Word of Mouth (pink, cyan, warm yellow, lavender and mint); the same code unlocks all three */
var HARDCOVER=['c ct','ct','t ct','c ik','ik','t ik','c to','to','t to','c xo','xo','t xo'];   /* X's and O's last, not beside Ink */
var RADIALS=['c vs','c ff','c em','c rf','c lg','c nb'];
var REDS=['c rd','tr rd','rd'];
var ALTS=['c ma','ma','t ma'];   /* magenta to yellow, alt: halfway between the default and a magenta-heavy first try (Nick, Dec 10: "split the difference") */   /* red, barely fading to white at the lower right; circle, right-pointing triangle, square (Nick, Dec 8) */
var READER=['c rp','rp','t rp','c rc','rc','t rc','c ry','ry','t ry','c pe','pe','t pe'];
/* the fourth Word of Mouth colorway (pe) replaced lavender into mint (Nov 29): a category still marked lm draws as pe */
function mcol(k){ return k==='lm'?'pe':k; }
/* Travel and Location start behind More… (with Holidays), so a new calendar opens on the four everyday categories (Nov 30) */
var DEF_CATS=[{id:'k1',name:'Work',mark:'c v'},{id:'k2',name:'Personal',mark:'m'},{id:'k3',name:'Health',mark:'g'},{id:'k4',name:'Interests',mark:'v',more:true},{id:'k5',name:'Travel',mark:'t g',more:true},{id:'k6',name:'Location',mark:'s xo',more:true}];
var now=new Date(); var TODAY=iso(now);
/* ---------- dates ---------- */
function pad(n){return (n<10?'0':'')+n}
function iso(d){return d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate())}
function parse(s){var p=s.split('-');return new Date(+p[0],+p[1]-1,+p[2])}
function addDays(s,n){var d=parse(s);d.setDate(d.getDate()+n);return iso(d)}
function diff(a,b){return Math.round((parse(b)-parse(a))/864e5)}
var MN=['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
var MNL=['January','February','March','April','May','June','July','August','September','October','November','December'];
var WD=['Sun','Mon','Tue','Wed','Thu','Fri','Sat'];
function nice(s){var d=parse(s);return WD[d.getDay()]+', '+MN[d.getMonth()]+' '+d.getDate()+', '+d.getFullYear()}

/* ---------- helpers ---------- */
function $(id){return activeDocument.getElementById(id)}
function el(tag,cls,txt){var e=activeDocument.createElement(tag);if(cls)e.className=cls;if(txt!=null)e.textContent=txt;return e}
/* our own SVG markup (icons, chevrons, print bands) as elements: parsed as SVG, never inserted as HTML (Dec 23) */
function svgEl(m){ if(!/^<svg[^>]*xmlns=/.test(m))m=m.replace('<svg','<svg xmlns="http://www.w3.org/2000/svg"'); return activeDocument.importNode(new DOMParser().parseFromString(m,'image/svg+xml').documentElement,true); }
function svgKids(t,m){ var s=svgEl('<svg>'+m+'</svg>'); while(s.firstChild)t.appendChild(s.firstChild); return t; }
function uid(){return 'n'+Date.now().toString(36)+Math.random().toString(36).slice(2,7)}
function cat(id){for(var i=0;i<S.cats.length;i++)if(S.cats[i].id===id)return S.cats[i];return null}
/* single days can be marked a landmark (peak), milestone (flag) or occasion (gift), drawn in their category's gradient (Nov 30) */
/* Dec 6 (Nick): Milestone is a mountain with a flag on top (the sparkle was too small to see); Spark, a full star, marks a meaningful entry or idea */
var KINDS={landmark:{shape:'peak',name:'Landmark'},milestone:{shape:'summit',name:'Milestone'},occasion:{shape:'gift',name:'Occasion'},spark:{shape:'star',name:'Spark'},live:{shape:'tent',name:'Live Event',more:true},show:{shape:'ticket',name:'Show',more:true},launch:{shape:'rocket',name:'Launch',more:true}};
KINDS.landmark.more=true;   /* Dec 6 (Nick): Landmark and Live Event come with Advanced; Sick went (people are sick over spans, not single days) */
function kindsShown(n){ return Object.keys(KINDS).filter(function(k){ return !KINDS[k].more||S.set.moreMarks||(n&&n[k]); }); }
function dayKind(n){ if(!n.start||(n.end&&n.end!==n.start))return null; for(var k in KINDS)if(n[k])return k; return null; }
/* occasions repeat every year after their first, unless set to once (Nov 30); Feb 29 falls on Feb 28 */
function yearly(n,y){ if(!n.occasion||n.once||dayKind(n)!=='occasion'||+n.start.slice(0,4)>=y||(n.skip||[]).indexOf(y)>=0)return null; var md=n.start.slice(5); if(md==='02-29'&&new Date(y,1,29).getMonth()!==1)md='02-28'; return y+'-'+md; }
/* Advanced → one color for every event (Nick, Dec 6): each keeps its shape, all wear the chosen palette (core orange to start); X's and O's stay black */
function oneColor(m){ if(!S.set.oneColor)return m; var k=m.split(' '), col=mcol(k[k.length-1]); if(col==='xo')return m; var sh=k.length>1?k[0]:(k[0]==='none'?'c':'s'); return sh+' '+(S.set.oneCol||'m'); }
/* what the book has unlocked (Dec 23): the code unlocks everything (S.unlocked); a claim unlocks its own edition. The hardcover is an edition too, so it opens the any-edition colors as well */
function bonusOn(){ return !!(S.unlocked||S.unlockAny||S.unlockHard); }
function hardOn(){ return !!(S.unlocked||S.unlockHard); }
/* the glows and red are tucked away (Dec 23): a small link at the end of the mark picker shows them, and a category already wearing one keeps it */
function glowsOn(){ return !!(S.set&&S.set.glows); }
function paletteKeys(){ var seen={}, out=[]; MARKS.concat(bonusOn()?BONUS:[],hardOn()?HARDCOVER:[],S.unlocked?READER:[],(S.unlocked||glowsOn())?RADIALS.concat(REDS):[]).forEach(function(m){ var k=mcol(m.split(' ').pop()); if(k!=='xo'&&!seen[k]){ seen[k]=1; out.push(k); } }); return out; }
function markOf(n){var c=cat(n.category), m=oneColor(c?c.mark:'none'); var kd=dayKind(n); if(kd){ var k=mcol(m.split(' ').pop()); return KINDS[kd].shape+' '+(MKG[k]?k:'g'); } return m}   /* a landmark day draws as a peak in its category's gradient (Nov 30) */
/* marks are inline SVG (Obsidian's lint rules out clip-path): shape from the first token, gradient from the last */
var MKG={ma:[['#ed3982',0],['#ed3982',.22],['#f5805f',.61],['#ffcf34',1]],rd:[['#e3242b',0],['#e3242b',.6],['#f6c4c5',1]],v:[['#6c2f90',0],['#13b6e3',1]],m:[['#ed3982',0],['#ffcf34',1]],g:[['#03ae4b',0],['#7cd2f6',1]],p:[['#7a3a9e',0],['#a57be3',1]],y:[['#ffcf34',0],['#ffcf34',.45],['#9a5c73',1]],cy:[['#13b6e3',0],['#13b6e3',.45],['#c64e98',1]],pk:[['#ed3982',0],['#ed3982',.45],['#3a9ad3',1]],
  ct:[['#03ae4b',0],['#ffcf34',1]],ik:[['#161616',0],['#6c2f90',1]],to:[['#c4623a',0],['#c4623a',.4],['#d9a441',1]],
  rp:[['#f646a4',0],['#fa99cd',1]],rc:[['#37a2b9',0],['#72c3d5',1]],ry:[['#c7b341',0],['#dbce84',1]],pe:[['#0bbd4f',0],['#0bbd4f',.34],['#1f5cff',.34],['#1f5cff',.66],['#ff8a00',.66],['#ff8a00',1]],
  vs:[['#fff27a',0.0],['#f2b632',0.27],['#7a3fd0',0.53],['#3a1670',1]],ff:[['#fff27a',0.0],['#e8b322',0.27],['#3a2a08',0.53],['#101010',1]],em:[['#fff0a8',0.0],['#ff7a2f',0.4],['#4a1222',1]],rf:[['#e9ff70',0.0],['#2fbf5f',0.4],['#0c3a3a',1]],lg:[['#c8fff4',0.0],['#22b8c8',0.4],['#0a2a4a',1]],nb:[['#fff36b',0.0],['#ff4fd8',0.4],['#3b1d8f',1]]};   /* Dec 6 (Nick): the radials, circles only, in Word of Mouth */
/* these draw as a glow from the middle instead of a corner-to-corner blend */
var MKRAD={vs:1,ff:1,em:1,rf:1,lg:1,nb:1};   /* Poison dart frog (pe) is hard bands, no blend; it replaced Peacock eye, which glowed from the middle */
function mkDefs(){ if(activeDocument.getElementById('lc-mkdefs'))return; var NS='http://www.w3.org/2000/svg', sv=activeDocument.createElementNS(NS,'svg'); sv.id='lc-mkdefs'; sv.setAttribute('aria-hidden','true'); sv.setAttribute('width','0'); sv.setAttribute('height','0'); sv.classList.add('lc-defs');   /* lives in <body>, outside the calendar, so its class is styled outside it too (Dec 23: in Obsidian it sat in the page flow and pushed the window down) */
  var d=activeDocument.createElementNS(NS,'defs'); Object.keys(MKG).forEach(function(k){ var g; if(MKRAD[k]){ g=activeDocument.createElementNS(NS,'radialGradient'); g.setAttribute('cx','.5');g.setAttribute('cy','.5');g.setAttribute('r','.65'); } else { g=activeDocument.createElementNS(NS,'linearGradient'); g.setAttribute('x1','0');g.setAttribute('y1','0');g.setAttribute('x2','1');g.setAttribute('y2','1'); } g.id='lc-g-'+k;
    MKG[k].forEach(function(st){ var o=activeDocument.createElementNS(NS,'stop'); o.setAttribute('offset',st[1]); o.setAttribute('stop-color',st[0]); g.appendChild(o); }); d.appendChild(g);
    var gv=activeDocument.createElementNS(NS,'linearGradient'); gv.id='lc-gv-'+k; gv.setAttribute('x1','0');gv.setAttribute('y1','1');gv.setAttribute('x2','0');gv.setAttribute('y2','0');   /* rising: the first color at the base */
    MKG[k].forEach(function(st){ var o=activeDocument.createElementNS(NS,'stop'); o.setAttribute('offset',st[1]); o.setAttribute('stop-color',st[0]); gv.appendChild(o); }); d.appendChild(gv); }); sv.appendChild(d); activeDocument.body.prepend(sv); }
function mk(m,extra,leg){ var NS='http://www.w3.org/2000/svg', k=(m||'none').split(' '), shape=k.length>1?k[0]:(k[0]==='none'?'c':'s'), col=mcol(k[k.length-1]);
  var sv=activeDocument.createElementNS(NS,'svg'); sv.setAttribute('class','mk '+m+(extra?' '+extra:'')); sv.setAttribute('viewBox','0 0 100 100'); sv.setAttribute('preserveAspectRatio','none'); sv.setAttribute('aria-hidden','true');
  if(shape==='gift'){   /* occasion (Nov 30): a gift box with a white ribbon and a bow, for birthdays and anniversaries */
    var fillv=MKG[col]?'url(#lc-gv-'+col+')':'currentColor', gg=activeDocument.createElementNS(NS,'g'); gg.setAttribute('transform','translate(54 48) scale(1.12) translate(-50 -54)'); sv.appendChild(gg); sv.classList.add('u-overflow-visible');   /* measured (Dec 8): the box filled out and centred like the circle */
    [['rect',{x:12,y:44,width:76,height:54}],['rect',{x:6,y:30,width:88,height:18}],['path',{d:'M50 30C40 6 18 12 28 28C34 34 50 30 50 30ZM50 30C60 6 82 12 72 28C66 34 50 30 50 30Z'}]].forEach(function(d){ var e=activeDocument.createElementNS(NS,d[0]); Object.keys(d[1]).forEach(function(k2){ e.setAttribute(k2,d[1][k2]); }); e.setAttribute('class','mkshape'); e.setAttribute('fill',fillv); gg.appendChild(e); });
    [['rect',{x:44,y:30,width:12,height:68}],['rect',{x:12,y:48,width:76,height:6}]].forEach(function(d){ var e=activeDocument.createElementNS(NS,d[0]); Object.keys(d[1]).forEach(function(k2){ e.setAttribute(k2,d[1][k2]); }); e.setAttribute('class','mkcap'); e.setAttribute('fill','#fff'); gg.appendChild(e); });
    return sv; }
  if(shape==='flag'||shape==='spark'){   /* milestone (Nick, Nov 30: the sparkle): a four-point star; old flag marks draw as it too */
    var sp=activeDocument.createElementNS(NS,'path'); sp.setAttribute('d','M50 -6C57 30 70 43 106 50C70 57 57 70 50 106C43 70 30 57 -6 50C30 43 43 30 50 -6Z'); sv.classList.add('u-overflow-visible');   /* fuller and a touch larger, to match the other marks */ sp.setAttribute('class','mkshape'); if(MKG[col])sp.setAttribute('fill','url(#lc-g-'+col+')'); sv.appendChild(sp); return sv; }
  if(shape==='summit'){   /* milestone: a mountain, its pole and a pennant at the top */
    var fs=MKG[col]?'url(#lc-gv-'+col+')':'currentColor', mo=activeDocument.createElementNS(NS,'polygon'); mo.setAttribute('points','50,34 100,100 0,100'); mo.setAttribute('class','mkshape'); mo.setAttribute('fill',fs); sv.appendChild(mo);
    var po=activeDocument.createElementNS(NS,'rect'); po.setAttribute('x','46'); po.setAttribute('y','0'); po.setAttribute('width','8'); po.setAttribute('height','40'); po.setAttribute('class','mkshape'); po.setAttribute('fill',fs); sv.appendChild(po);
    var pn=activeDocument.createElementNS(NS,'polygon'); pn.setAttribute('points','54,0 92,11 54,23'); pn.setAttribute('class','mkshape'); pn.setAttribute('fill',MKG[col]?'url(#lc-g-'+col+')':'currentColor'); sv.appendChild(pn); return sv; }
  if(shape==='star'){   /* spark (Dec 6, Nick: a heart with a star, like 💖): a heart in the category's gradient with two white sparkles */
    var hg=sv;   /* Dec 6 (Nick): the heart stays the size of the other marks; only its sparkles grow */
    var ht=activeDocument.createElementNS(NS,'path'); ht.setAttribute('d','M50 96C18 72 2 54 2 32C2 15 15 4 29 4C39 4 46 10 50 18C54 10 61 4 71 4C85 4 98 15 98 32C98 54 82 72 50 96Z'); sv.classList.add('u-overflow-visible');
    ht.setAttribute('class','mkshape'); if(MKG[col])ht.setAttribute('fill','url(#lc-g-'+col+')'); hg.appendChild(ht);
    [['M70 18C72 28 74 30 84 32C74 34 72 36 70 46C68 36 66 34 56 32C66 30 68 28 70 18Z','70 32'],['M34 46C35 51 36 52 41 53C36 54 35 55 34 60C33 55 32 54 27 53C32 52 33 51 34 46Z','34 53']].forEach(function(d){ var s2=activeDocument.createElementNS(NS,'path'); s2.setAttribute('d',d[0]); s2.setAttribute('transform','translate('+d[1]+') scale(1.3) translate('+d[1].replace(/(\S+) (\S+)/,'-$1 -$2')+')'); s2.setAttribute('class','mkcap'); s2.setAttribute('fill','#fff'); hg.appendChild(s2); });
    return sv; }
  if(shape==='rocket'){   /* launch (Nick, Dec 8: off the diagonal 🚀): a rocket tilted up and to the right, white window, a flame behind */
    var rg=activeDocument.createElementNS(NS,'g'); rg.setAttribute('transform','translate(2.3 -3.4) rotate(45 50 50) translate(50 52) scale(1.34) translate(-50 -52)');   /* measured (Dec 8): as wide and as centred as the circle */ sv.appendChild(rg); var rf=MKG[col]?'url(#lc-g-'+col+')':'currentColor';
    [['path',{d:'M50 2C67 16 71 40 66 70H34C29 40 33 16 50 2Z'}],['path',{d:'M34 48L16 74L34 70Z'}],['path',{d:'M66 48L84 74L66 70Z'}],['path',{d:'M41 76H59L50 98Z'}]].forEach(function(d){ var e=activeDocument.createElementNS(NS,d[0]); e.setAttribute('d',d[1].d); e.setAttribute('class','mkshape'); e.setAttribute('fill',rf); rg.appendChild(e); });
    var wn=activeDocument.createElementNS(NS,'circle'); wn.setAttribute('cx','50'); wn.setAttribute('cy','34'); wn.setAttribute('r','9'); wn.setAttribute('class','mkcap'); wn.setAttribute('fill','#fff'); rg.appendChild(wn); sv.classList.add('u-overflow-visible');
    return sv; }
  if(shape==='ticket'){   /* show (Nick, Dec 6: fashioned off a movie ticket): notched sides, a white tear line and a white star */
    var tk=activeDocument.createElementNS(NS,'path'); tk.setAttribute('d','M2 16H98V39A11 11 0 0 0 98 61V84H2V61A11 11 0 0 0 2 39Z'); tk.setAttribute('class','mkshape'); tk.setAttribute('fill',MKG[col]?'url(#lc-g-'+col+')':'currentColor'); sv.appendChild(tk);
    [24,36,48,60,72].forEach(function(y){ var d=activeDocument.createElementNS(NS,'rect'); d.setAttribute('x','69'); d.setAttribute('y',String(y)); d.setAttribute('width','5'); d.setAttribute('height','6'); d.setAttribute('class','mkcap'); d.setAttribute('fill','#fff'); sv.appendChild(d); });
    var st=activeDocument.createElementNS(NS,'polygon'); st.setAttribute('points','36,30 41,44 56,44 44,53 48,68 36,59 24,68 28,53 16,44 31,44'); st.setAttribute('class','mkcap'); st.setAttribute('fill','#fff'); sv.appendChild(st);
    return sv; }
  if(shape==='tent'){   /* live event (Nick, Dec 6: fashioned off 🎪): a big top in the category's gradient, white stripes and door, a pennant on top */
    var ft=MKG[col]?'url(#lc-gv-'+col+')':'currentColor', fg=MKG[col]?'url(#lc-g-'+col+')':'currentColor';
    [['polygon',{points:'50,14 98,54 2,54'},fg],['rect',{x:12,y:52,width:76,height:46},ft],['rect',{x:47,y:0,width:6,height:16},fg],['polygon',{points:'53,0 76,6 53,12'},fg]].forEach(function(d){ var e=activeDocument.createElementNS(NS,d[0]); Object.keys(d[1]).forEach(function(k2){ e.setAttribute(k2,d[1][k2]); }); e.setAttribute('class','mkshape'); e.setAttribute('fill',d[2]); sv.appendChild(e); });
    [['polygon',{points:'50,20 40,52 46,52'}],['polygon',{points:'50,20 60,52 54,52'}],['polygon',{points:'50,64 36,98 64,98'}]].forEach(function(d){ var e=activeDocument.createElementNS(NS,d[0]); Object.keys(d[1]).forEach(function(k2){ e.setAttribute(k2,d[1][k2]); }); e.setAttribute('class','mkcap'); e.setAttribute('fill','#fff'); sv.appendChild(e); });
    return sv; }
  if(shape==='peak'){ var mt=activeDocument.createElementNS(NS,'polygon'); mt.setAttribute('points','50,2 98,98 2,98'); mt.setAttribute('class','mkshape'); if(MKG[col])mt.setAttribute('fill','url(#lc-gv-'+col+')'); sv.appendChild(mt);
    var cap=activeDocument.createElementNS(NS,'polygon'); cap.setAttribute('points','50,26 67,61 59,55 50,64 41,54 33,61');   /* inside the peak, so a rim of the gradient outlines the white on a white page */ cap.setAttribute('class','mkcap'); cap.setAttribute('fill','#fff'); sv.appendChild(cap); return sv; }
  var sh=shape==='c'?activeDocument.createElementNS(NS,'circle'):(shape==='t'||shape==='tr')?activeDocument.createElementNS(NS,'polygon'):activeDocument.createElementNS(NS,'rect');
  if(shape==='c'){ sh.setAttribute('cx','50');sh.setAttribute('cy','50');sh.setAttribute('r',col==='none'?'46':'50'); } else if(shape==='t'){ sh.setAttribute('points',leg?'50,0 76,75 24,75':'50,0 100,100 0,100'); } else if(shape==='tr'){ sh.setAttribute('points','0,0 100,50 0,100'); } else { sh.setAttribute('width','100');sh.setAttribute('height','100'); }
  if(col==='xo'){ if(shape==='s'){ sh=activeDocument.createElementNS(NS,'path'); sh.setAttribute('d','M14 14L86 86M86 14L14 86'); sh.setAttribute('class','mkshape mkx'); }
    else { if(shape==='c')sh.setAttribute('r','44'); else sh.setAttribute('points',leg?'50,6 72,72 28,72':'50,8 94,94 6,94'); sh.setAttribute('class','mkshape mko'); }
    sv.appendChild(sh); return sv; }
  sh.setAttribute('class','mkshape'); if(MKG[col])sh.setAttribute('fill','url(#lc-g-'+col+')');
  sv.appendChild(sh); return sv; }
function route(t){ var m=(t||'').match(/^\s*([^»>→–—«←<]{1,24}?)\s*(<-|->|«|←|<|»|→|>|—|–)\s*([^»>→–—«←<]{1,24}?)\s*$/); if(!(m&&m[1]&&m[3]))return null; return [m[1],m[3],/^(<-|«|←|<)$/.test(m[2])?'l':'r']; }
/* "NYC to HLN" counts as a leg too, but only for travel (a Travel category or a triangle mark), so "Talk to Sam" stays one line */
function travelish(n){ var c=cat(n.category); return !!c&&(/^travel$/i.test((c.name||'').trim())||c.mark.split(' ')[0]==='t'); }
function rt(n){ var r=route(n.title); if(r)return r; if(!travelish(n))return null; var m=(n.title||'').match(/^\s*([^»>→–—«←<]{1,24}?)\s+to\s+([^»>→–—«←<]{1,24}?)\s*$/i); return m?[m[1],m[2],'r']:null; }
/* ---------- where was I (Nov 30): flights decide, Location notes fill in ----------
   Every flight lands you at its destination; every Location note puts you in its place from its start.
   Each day takes the most recent of those (a Location note wins a same-day tie: it names the place more
   closely, Beyul rather than ASE), so a guessed Location note is corrected
   by a later flight, and a drive or move after landing is told by a later Location note. */
/* airport codes, so a hover says what a code was (Nov 30). Every code in Nick's notes, plus the big ones */
var AIRPORTS={NYC:'New York City',LA:'Los Angeles',MT:'Montana',
  HLN:'Helena, Montana',LAX:'Los Angeles International',BUR:'Hollywood Burbank, California',BZN:'Bozeman Yellowstone, Montana',AUS:'Austin, Texas',GTF:'Great Falls, Montana',
  DEN:'Denver International',ATL:'Atlanta Hartsfield–Jackson',ASE:'Aspen, Colorado',SFO:'San Francisco International',RNO:'Reno–Tahoe, Nevada',MEM:'Memphis, Tennessee',
  LHR:'London Heathrow',LGW:'London Gatwick',BOI:'Boise, Idaho',ABQ:'Albuquerque, New Mexico',SEA:'Seattle–Tacoma',SAT:'San Antonio, Texas',PVR:'Puerto Vallarta, Mexico',
  MSP:'Minneapolis–St. Paul',DCA:'Washington Reagan National',CHA:'Chattanooga, Tennessee',LAS:'Las Vegas',FCO:'Rome Fiumicino',DFW:'Dallas/Fort Worth',ARN:'Stockholm Arlanda',
  TPA:'Tampa, Florida',SNA:'Orange County (John Wayne), California',SLC:'Salt Lake City',SJD:'Los Cabos, Mexico',SJC:'San José, California',ROC:'Rochester, New York',
  PHX:'Phoenix Sky Harbor',ORD:'Chicago O’Hare',OMA:'Omaha, Nebraska',NCE:'Nice, France',MSY:'New Orleans',MSO:'Missoula, Montana',MIA:'Miami International',
  MCO:'Orlando International',ILM:'Wilmington, North Carolina',ICT:'Wichita, Kansas',GEG:'Spokane, Washington',FCA:'Glacier Park (Kalispell), Montana',EGE:'Eagle County (Vail), Colorado',
  DXB:'Dubai International',BNA:'Nashville',BIL:'Billings, Montana',BAH:'Bahrain International',AMS:'Amsterdam Schiphol',LGB:'Long Beach, California',BTM:'Butte, Montana',BEG:'Belgrade, Serbia',
  JFK:'New York JFK',LGA:'New York LaGuardia',EWR:'Newark Liberty',BOS:'Boston Logan',IAD:'Washington Dulles',BWI:'Baltimore/Washington',IAH:'Houston Bush Intercontinental',HOU:'Houston Hobby',
  CLT:'Charlotte',PHL:'Philadelphia',DTW:'Detroit',SAN:'San Diego',PDX:'Portland, Oregon',HNL:'Honolulu',OGG:'Maui (Kahului)',OAK:'Oakland',SMF:'Sacramento',ONT:'Ontario, California',
  PSP:'Palm Springs',MDW:'Chicago Midway',STL:'St. Louis',MCI:'Kansas City',CVG:'Cincinnati',PIT:'Pittsburgh',RDU:'Raleigh–Durham',FLL:'Fort Lauderdale',JAC:'Jackson Hole, Wyoming',
  ANC:'Anchorage',CDG:'Paris Charles de Gaulle',ORY:'Paris Orly',FRA:'Frankfurt',MUC:'Munich',MAD:'Madrid',BCN:'Barcelona',DUB:'Dublin',LIS:'Lisbon',ZRH:'Zurich',IST:'Istanbul',
  KEF:'Reykjavík Keflavík',CPH:'Copenhagen',OSL:'Oslo',BER:'Berlin',VIE:'Vienna',ATH:'Athens',YYZ:'Toronto Pearson',YVR:'Vancouver',YUL:'Montréal',MEX:'Mexico City',CUN:'Cancún',
  NRT:'Tokyo Narita',HND:'Tokyo Haneda',ICN:'Seoul Incheon',SIN:'Singapore',HKG:'Hong Kong',SYD:'Sydney',MEL:'Melbourne',AKL:'Auckland',DOH:'Doha',GRU:'São Paulo',EZE:'Buenos Aires',LIM:'Lima',BOG:'Bogotá'};
/* mark an element so the hover tip names its airport (titles are slow or missing in Obsidian, Nov 30) */
function airAttr(e,code){ var n=airportName(code); if(n)e.dataset.air=String(code).trim()+' \u00b7 '+n; return e; }
function airportName(code){ var k=String(code||'').trim().split(/\s+/)[0].toUpperCase(); return AIRPORTS[k]||''; }
var PLACEOF={LAX:'LA',BUR:'LA',LGB:'LA',SNA:'LA',ONT:'LA',JFK:'NYC',LGA:'NYC',EWR:'NYC',HLN:'MT',BZN:'MT',GTF:'MT',MSO:'MT',FCA:'MT',BTM:'MT',BIL:'MT',Montana:'MT',BOI:'Boise'};
function placeOf(x){ x=(x||'').replace(/\s*\(?\b(drive|driving|car|train|bus)\b\)?\s*$/i,'').trim(); return PLACEOF[x]||PLACEOF[x.toUpperCase()]||x; }
function isLocation(n){ var c=cat(n.category); return !!c&&/locat|place|where/i.test(c.name||''); }
function whereEvents(){ var ev=[];
  S.notes.forEach(function(n){ if(!n.start)return;
    var r=travelish(n)&&rt(n); if(r){ ev.push({d:n.start,p:placeOf(r[2]==='l'?r[0]:r[1]),k:0}); return; }
    if(isLocation(n)&&(n.title||'').trim()) ev.push({d:n.start,p:placeOf(n.title),k:1,z:n.end&&n.end>n.start?n.end:''}); });
  return ev.sort(function(a,b){ var x=a.z||'9999', y=b.z||'9999'; return a.d<b.d?-1:a.d>b.d?1:a.k-b.k||(x>y?-1:x<y?1:0); }); }   /* starting together, the shorter stay is the closer one */
/* one entry per day of year y: the place, or '' when nothing says. The latest arrival counts. A Location with an end date is over after it (Dec 28: it used to shade on to the end of the year),
   and you're back where you were before; one without an end lasts until the next */
function whereDays(y){ var ev=whereEvents(), out=[], i=0, on=[], d=new Date(Date.UTC(y,0,1));
  while(d.getUTCFullYear()===y){ var k=d.toISOString().slice(0,10);
    while(i<ev.length&&ev[i].d<=k){ if(!ev[i].z)on=[]; on.push(ev[i]); i++; }
    while(on.length&&on[on.length-1].z&&on[on.length-1].z<k)on.pop();
    out.push({day:k,place:on.length?on[on.length-1].p:''}); d.setUTCDate(d.getUTCDate()+1); }
  return out; }
/* the arrow in the name sets the leg: NYC > HLN points up (out), NYC < HLN points down (back) */
function legMark(n,m){ var k=m.split(' '), c=cat(n.category), leg=rt(n)&&n.start&&(!n.end||n.end===n.start)&&(k[0]==='t'||(c&&/^travel$/i.test((c.name||'').trim())));
  if(!leg)return mk(m); var e=mk('t '+k[k.length-1],null,true); e.classList.add(rt(n)[2]==='l'?'ret':'out'); return e; }
var PRINTING=false;   /* true while the print sheet is drawn */
function named(n){ return !S.set.noNames&&(n.hide!==true||!!S.set.showPriv); }
/* Private events (Nick, Dec 16): hide-name can be true (no name at all) or a stand-in, e.g. "Gathering", shown on the calendar in place of the title.
   "Show private names" in Advanced brings the titles back for you. */
function ttl(n){ return (typeof n.hide==='string'&&n.hide&&!S.set.showPriv)?n.hide:(n.title||'Untitled'); }
/* event tags after a title (Dec 10): LIVE, a red dot; LAUNCH, a purple rocket */
function ETAGS(n){ var a=[]; if(n.liveTag)a.push(['live','LIVE']); if(n.launchTag)a.push(['launch','LAUNCH']); return a; }
function TAGW(n){ return ETAGS(n).reduce(function(w,x){ return w+(w?7:0)+12+TW(x[1])*.72; },0); }
var ROCKET='<svg viewBox="0 0 100 100" width="9" height="9" aria-hidden="true"><g transform="rotate(45 50 50)" fill="currentColor"><path d="M50 2C67 16 71 40 66 70H34C29 40 33 16 50 2Z"/><path d="M34 48L16 74L34 70Z"/><path d="M66 48L84 74L66 70Z"/><path d="M41 76H59L50 98Z"/><circle cx="50" cy="34" r="9" fill="#fff"/></g></svg>';
/* text width in the one-day title font, measured on a canvas (Dec 10): Smart wrap lays out by real widths, not letter counts */
var TWc=null, TWf=null; function TW(t){ if(typeof activeDocument==='undefined')return t.length*5.8; if(!TWf){ var g=activeDocument.createElement('div'); g.className='seg one'; g.classList.add('u-position-absolute','u-visibility-hidden','u-left-9999px','u-top-0'); var l=activeDocument.createElement('span'); l.className='lab'; g.appendChild(l); (activeDocument.getElementById('year')||activeDocument.body).appendChild(g); var cs=getComputedStyle(l); TWf=cs.fontWeight+' '+cs.fontSize+' '+cs.fontFamily; g.parentNode.removeChild(g); TWc=activeDocument.createElement('canvas').getContext('2d'); } TWc.font=TWf; return TWc.measureText(t).width; }
function labEl(n){ if(!named(n))return el('span','lab hid'); var r=ttl(n)===n.title?rt(n):null, l=el('span','lab'); if(r){ l.classList.add('route'); [r[0],r[1]].forEach(function(c){ l.appendChild(airAttr(el('span','',c),c)); }); l.setAttribute('aria-label',n.title); } else if(ETAGS(n).length){ l.classList.add('haslive'); l.appendChild(el('span','lt',ttl(n))); l.appendChild(activeDocument.createTextNode(' ')); var tg=el('span','livetag'); ETAGS(n).forEach(function(x){ var e2=el('span','tg tg-'+x[0]); if(x[0]==='launch')e2.appendChild(svgEl(ROCKET)); e2.appendChild(activeDocument.createTextNode(x[1])); tg.appendChild(e2); }); l.appendChild(tg); } else l.textContent=ttl(n); return l; }
function closeBtn(){var b=el('button','ghost icon close');b.appendChild(svgEl('<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>'));return b}
function toast(t){var e=$('toast');e.textContent=t;e.classList.add('show');window.clearTimeout(toast.h);toast.h=window.setTimeout(function(){e.classList.remove('show')},2600)}
/* a hidden category's second click (Nov 30): even its faint traces go */
/* items with no category (or one that's gone) form their own group, '__none', so filters reach them too (Nick, Nov 30) */
function catKey(n){ return n.category&&cat(n.category)?n.category:'__none'; }
function goneCat(n){ return (S.set.gone||[]).indexOf(catKey(n))>=0; }
/* the kinds of mark shown alone, whatever their category (Nick, Dec 6; Dec 7: Cmd-click several). An older single kind reads as a list of one */
function kindSel(){ var k=S.set.kindOnly; return (!S.set.kindFilter||!k)?[]:[].concat(k).filter(function(x){ return KINDS[x]; }); }
var PRINTSKIP=null;   /* events left off one print (Nick, Dec 18) */
function visible(n){ if(PRINTING&&PRINTSKIP&&PRINTSKIP[n.id])return false; var ks=kindSel(); if(ks.length)return ks.some(function(k){ return !!n[k]; });
  if(S.hidden.indexOf(catKey(n))>=0)return false;
  var he=S.set.hiddenEff||[]; if(n.effort&&n.effort.length&&he.length&&n.effort.every(function(x){return he.indexOf(x)>=0}))return false;
  return true; }
/* the efforts in use, each under the category most of its items carry */
/* effort suggestions as you type (Nov 30): efforts already in use, then notes in an Efforts folder, then any other note.
   Names that start with what you typed come first, then a word that starts with it, then anywhere in the name */
function effortSuggest(q,have){ q=q.toLowerCase().replace(/^\[\[/,''); if(!q)return [];
  var seen={}, out=[]; (have||[]).forEach(function(h){ seen[h.toLowerCase()]=1; });
  var pool=effortsAll().map(function(x){ return {name:x.name,where:'in use',src:0}; });
  ((PF.noteNames&&PF.noteNames())||[]).forEach(function(x){ pool.push({name:x.name,where:x.folder,src:/(^|\/)efforts(\/|$)/i.test(x.folder||'')?1:2}); });
  pool.forEach(function(x){ var k=x.name.toLowerCase(), i=k.indexOf(q); if(i<0||seen[k])return; seen[k]=1;
    x.rank=x.src*3+(i===0?0:/[\s\-_([]/.test(k.charAt(i-1))?1:2); out.push(x); });
  out.sort(function(a,b){ return a.rank-b.rank||a.name.length-b.name.length||a.name.localeCompare(b.name); });
  return out.slice(0,8); }
function effortsAll(){ var tally={}; S.notes.forEach(function(n){ (n.effort||[]).forEach(function(x){ var t=tally[x]||(tally[x]={}); t[n.category||'']=(t[n.category||'']||0)+1; }); });
  return Object.keys(tally).sort().map(function(x){ var t=tally[x], best=Object.keys(t).sort(function(a,b){return t[b]-t[a]})[0]; return {name:x,cat:best}; }); }
function effortsOf(cid){ return effortsAll().filter(function(e){ return e.cat===cid; }).map(function(e){ return e.name; }); }

/* ---------- year grid ---------- */
var Y;
/* Line up the weekends (Dec 26, Display): each month starts under its own weekday, so Saturdays and Sundays stack down the year. leadOf is how many
   blank days come before the 1st; 37 columns fit any month (6 blank + 31). Weeks run Monday to Sunday, so every weekend is one stripe. The half-month shape doesn't use it */
var WKCOLS=37;
/* Vertical view (Dec 27, Display, in Advanced: it comes with the book): the months run left to right and the days top to bottom, always with the weekends lined up. Not on a special calendar.
   On paper the print window decides: PAPERV is the room on the sheet, {w, h, ts}, when it's printing this way */
var PAPERV=null;
function vertOn(){ return (PRINTING?!!PAPERV:!!S.set.vert)&&!(typeof SP!=='undefined'&&SP); }
function wkOn(){ return !!S.set.align&&(vertOn()||!S.set.half); }
/* which weekdays are shaded: Saturday and Sunday, or your own (Dec 31, Advanced: a reader's idea, for people whose week runs differently). 0 is Sunday */
function offDay(wd){ var o=S.set.offOn&&Array.isArray(S.set.offDays)?S.set.offDays:[6,0]; return o.indexOf(wd)>=0; }
function leadOf(y,m){ return wkOn()?(new Date(y,m,1).getDay()+6)%7:0; }
function segsFor(y,m,d0,d1){
  d0=d0||1; var len=new Date(y,m+1,0).getDate(); d1=Math.min(d1||31,len); var LEAD=leadOf(y,m), dR=wkOn()?WKCOLS-LEAD:d1, dL=d0-LEAD;   /* names may run into the blank days on either side */
  var first=iso(new Date(y,m,d0)), last=iso(new Date(y,m,d1));
  var out=[];
  S.notes.forEach(function(n){
    var gh=!visible(n); if(!n.start||(gh&&(S.set.ghost===false||goneCat(n))))return;
    var ry=yearly(n,y); if(ry){ if(ry>=first&&ry<=last){ var rd=parse(ry).getDate(); out.push({n:n,ghost:gh,a:rd,b:rd,head:true,tail:true,one:true,rep:ry}); } return; }
    var e=n.end||n.start;
    if(e<first||n.start>last)return;
    var a=n.start<first?first:n.start, b=e>last?last:e;
    out.push({n:n,ghost:gh,a:parse(a).getDate(),b:parse(b).getDate(),head:n.start>=first,tail:e<=last,one:!n.end||n.end===n.start});
  });
  // while resizing, the item keeps the row it started in (sort by its original dates)
  var rz=drag&&drag.kind==='resize'&&drag.orig?drag:null;
  out.forEach(function(x){ x.ka=x.a; x.kb=x.b;
    if(rz&&x.n.id===rz.id){ var os=rz.orig.start, oe=rz.orig.end||rz.orig.start; x.ka=os<first?d0:(os>last?d1:parse(os).getDate()); x.kb=oe>last?d1:(oe<first?d0:parse(oe).getDate()); } });
  var LG=(typeof LANEGROUP==='function')?LANEGROUP:null; out.forEach(function(s){ s.grp=(LG&&s.one)?LG(s.n):0; });   /* row groups (a special calendar's view, Dec 15): each group of one-day events starts below the groups before it */
  out.sort(function(p,q){return (p.one-q.one)||(p.grp-q.grp)||p.ka-q.ka||(S.notes.indexOf(p.n)-S.notes.indexOf(q.n))});
  var ghosts=out.filter(function(s){return s.ghost}); out=out.filter(function(s){return !s.ghost});
  var tl=[];
  ghosts.forEach(function(s){ for(var i=0;i<tl.length;i++){ if(tl[i]<s.a){tl[i]=s.b;s.lane=i;return;} } s.lane=Math.min(tl.length,2); if(tl.length<3)tl.push(s.b); else tl[2]=Math.max(tl[2],s.b); });
  var held=null;
  if(drag&&drag.orig&&drag.lane0!=null){ held=out.filter(function(x){return x.n.id===drag.id})[0]||null; if(held)out=out.filter(function(x){return x!==held}); }
  var occ=[];   // per row: the day ranges already taken
  function wrapLen(t){ var w=t.split(/\s+/), best=t.length; for(var k=1;k<w.length;k++){ var a1=w.slice(0,k).join(' ').length, b1=w.slice(k).join(' ').length; best=Math.min(best,Math.max(a1,b1)); } return best; }   /* the longer line of the best two-line split */
  function split2(t){ var w=t.split(/\s+/), best=[t,'',TW(t),0]; for(var k=1;k<w.length;k++){ var a1=w.slice(0,k).join(' '), b1=w.slice(k).join(' '), wa=TW(a1), wb=TW(b1); if(Math.max(wa,wb)<Math.max(best[2],best[3]))best=[a1,b1,wa,wb]; } return best; }   /* the most balanced two-line split, measured in the real font */
  function tagSplit(t,n){ if(n&&ETAGS(n).length)return [t+' TAG',t,'TAG']; return t.match(/^(.*\S)\s+(\[[^\]]+\]|\([^)]+\))$/); }   /* a LIVE tag (Dec 10) counts as a closing tag */
  function labDays(s){ if(s.n.spotW)return Math.max(1,Math.ceil((COLW+14+s.n.spotW)/COLW)); /* a spotlight day with its title on the right (Dec 31) keeps those days free */ if(!named(s.n))return 1; var r=ttl(s.n)===s.n.title?rt(s.n):null, t=ttl(s.n)+ETAGS(s.n).map(function(x){ return ' • '+x[1]; }).join(''), px;
    if(r)px=22+Math.max(r[0].length,r[1].length)*6;
    else if(s.lv){ var tt=ttl(s.n), L=split2(tt), ast=s.n.exact?0:TW('*')+1, LW=TAGW(s.n); px=35+(s.lv==='a'?Math.max(TW(tt)+ast,LW):s.lv==='b'?Math.max(L[2],L[3]+ast+LW):Math.max(L[2],L[3]+ast)); }   /* LIVE beneath a one-line title, or at the end of line two, or on line three (Dec 10) */
    else if(s.n.wrap&&s.one&&!s.nw){ var m3=s.w3&&tagSplit(ttl(s.n),s.n), as2=s.n.exact?0:TW('*')+1, S2; if(m3){ S2=split2(m3[1]); px=35+Math.max(S2[2],S2[3],TW(m3[2])+as2); } else { S2=split2(ttl(s.n)); px=35+Math.max(S2[2],S2[3]+as2); } }   /* measured in the real font (Dec 10): 30px to the title, 5px padding after it */
    else px=22+t.length*6.6;
    if(s.lv||(s.n.wrap&&s.one&&!s.nw))px-=10;   /* the next day's mark starts about 9px into its day and the title has 5px of padding, so it may reach that far (Dec 10) */
    return Math.max(1,Math.ceil(px/COLW)); }
  function rows(s){ return s.n.spotW?2:s.n.wrap&&s.one&&!s.nw&&named(s.n)?2:1; }   /* a wrapped title (special calendars, Dec 10) is two lines tall: it takes its lane and the next, only as wide as its longer line */
  /* condensed (Nick, Dec 2): a span too short to show at least six letters of its name puts the name outside, to the right or left, like a single day */
  function shortOut(s){ if(!S.set.condensed||s.one||!s.head||!s.tail||!named(s.n))return false; var t=ttl(s.n); return (s.b-s.a+1)*COLW-49 < Math.max(29,Math.min(t.length,6)*7.4+10); }
  function span_(s,side){ if(s.out){ var w2=labDays(s); return side==='l'?[Math.max(d0,s.a-w2),s.b]:[s.a,Math.min(d1,s.b+w2)]; } if(!s.one)return [s.a,s.b]; var w=labDays(s); if(side==='l')return [Math.max(d0,s.a-w+1),s.a]; return [s.a,Math.min(d1,s.a+w-1)]; }
  function free(i,a,b,h){ for(var j=i;j<i+(h||1);j++){ if((occ[j]||[]).some(function(r){return a<=r[1]&&b>=r[0];}))return false; } return true; }
  if(held){ var hs=span_(held,held.side); while(occ.length<=drag.lane0)occ.push([]); occ[drag.lane0].push(hs); }
  /* names may run into the Sometime Sidebar, but not when it holds items of its own (Nick, Dec 2) */
  var mk=y+'-'+pad(m+1), someFull=d1===len&&(PRINTING||!S.set.someMin&&S.notes.some(function(n){ return !n.start&&n.month===mk&&(visible(n)||(S.set.ghost!==false&&!goneCat(n))); }));   /* on paper nothing runs past the month's last day: late-month names go left (Nick, Dec 18) */
  var grpTop={}, gapAfter={};
  out.forEach(function(s){ if(!s.n.spotW||!s.one)return; var q=span_(s,'r'); s.lane=0; s.side='r'; for(var k=0;k<2;k++){ while(occ.length<=k)occ.push([]); var q2=q.slice(); q2.own=s; q2.second=k>0; occ[k].push(q2); } });   /* a spotlight day is drawn at the top of its month, so its room is kept before anything else is placed (Dec 31) */
  out.forEach(function(s){ if(s.n.spotW&&s.one)return;
    var i=0, sp;
    if(LG&&s.one){ Object.keys(grpTop).forEach(function(g){ if(+g<s.grp)i=Math.max(i,grpTop[g]+1); }); if(i>0)gapAfter[i-1]=1; }   /* a little air between row groups (Nick, Dec 15) */
    /* a name to the right that would run over the next day's item goes to the left instead, when there's room, so back-to-back days share a line (Nick, Nov 30) */
    s.out=shortOut(s);
    /* smart wrap: a closing [TAG] takes a third line only when that frees the day of an event coming after it (Nick, Dec 10) */
    /* smart wrap wraps only when the one-line title would run into a later event's day (Nick, Dec 10: Super Session 1 took two lines' room and never wrapped) */
    s.nw=false; s.lv=null; s.lvTight=false;
    /* smart wrap with a LIVE tag (Nick, Dec 10): LIVE goes beneath a one-line title; when the title must wrap, LIVE ends line two if it has room, else takes line three */
    if(s.n.wrap&&s.one&&ETAGS(s.n).length&&named(s.n)){ var L2=split2(ttl(s.n)); s.lv=!L2[1]?'a':(L2[3]+(s.n.exact?0:TW('*')+1)+TAGW(s.n)<=L2[2]?'b':'c'); }   /* Smart wrap with a tag (Nick, Dec 10): the title always on its two balanced lines, the tag at the end of line two when it fits, else on line three; a one-word title keeps the tag beneath */
    else if(s.n.wrap&&s.one){ s.nw=true; var d1l=labDays(s); s.nw=!out.some(function(o){ return o!==s&&o.a>s.a&&o.a<=s.a+d1l-1; }); }
    if(!s.lv&&s.n.wrap&&s.one&&!s.nw&&tagSplit(ttl(s.n),s.n)){ s.w3=false; var w2d=labDays(s); s.w3=true; var w3d=labDays(s); s.w3=out.some(function(o){ return o!==s&&o.a>s.a+w3d-1&&o.a<=s.a+w2d-1; }); }
    var lo=s.one||s.out, e0=s.out?s.b:s.a, w=lo?labDays(s)-(s.out?0:1):0;
    var over=lo&&e0+w>dR&&someFull, crowd=lo&&!s.n.spotW&&(s.n.side==='l'||over||out.some(function(o){ return o!==s&&o.a>e0&&o.a<=e0+w+(s.lv||(s.n.wrap&&!s.nw)?1:0); }))   /* a wrapped title that ends right at the next event's day goes left, so the next can share its line (Nick, Dec 10) */, canL=lo&&s.a-w>=dL;
    for(;;i++){
      var rp=span_(s), lp=lo?span_(s,'l'):null;
      var h=rows(s);
      if(crowd&&canL&&free(i,lp[0],lp[1],h)){ sp=lp; s.side='l'; break; }
      if(free(i,rp[0],rp[1],h)&&!(over&&canL)){ sp=rp; s.side='r'; break; }   /* never run into the Sometime Sidebar when a lower line has room on the left */
      if(canL&&free(i,lp[0],lp[1],h)){ sp=lp; s.side='l'; break; }
    }
    for(var j2=i;j2<i+rows(s);j2++){ while(occ.length<=j2)occ.push([]); var sp2=sp.slice(); sp2.own=s; sp2.second=j2>i; occ[j2].push(sp2); } s.lane=i;
    if(LG&&s.one)grpTop[s.grp]=Math.max(grpTop[s.grp]==null?-1:grpTop[s.grp],i+rows(s)-1);
  });
  /* LIVE beneath never makes a month taller on its own (Nick, Dec 10): a last lane holding only such tag lines is given back */
  function inlineFits(x){ x.lv=null; x.nw=true; var q=span_(x,x.side), ok=(occ[x.lane]||[]).every(function(r){ return r.own===x||!(q[0]<=r[1]&&q[1]>=r[0]); }); x.lv='a'; x.nw=false; return ok; }
  while(occ.length>1){ last=occ[occ.length-1]; if(!last.length||!last.every(function(r){ return r.second&&r.own.lv==='a'; }))break;
    last.forEach(function(r){ r.own.lvTight=true; }); occ.pop(); }   /* LIVE/LAUNCH still go beneath (Nick: Smart wrap always drops the tag), drawn in the month's bottom margin rather than a new lane */
  var lanes=occ;
  if(held){ held.lane=drag.lane0; out.push(held); }
  return {segs:out,ghosts:ghosts,lanes:Math.max(1,lanes.length,held?held.lane+1:0),gapAfter:gapAfter};
}
/* scrolling months: a run of months across years (absolute month index = year*12 + month) */
var SCR=null;
function monthsToDraw(){ if(!S.set.scroll){ SCR=null; var a=[]; for(var m=0;m<12;m++)a.push([Y,m]); return a; }
  if(!SCR)SCR={from:(S.year-1)*12,to:(S.year+1)*12+11};
  a=[]; for(var i=SCR.from;i<=SCR.to;i++)a.push([Math.floor(i/12),i%12]); return a; }
/* ---------- holidays (Nov 30): a Holidays category, off by default and kept behind More…, with the standard
   US holidays drawn for every year. They are drawn, not stored: no notes, nothing exported, nothing to click.
   Your own notes in the Holidays category sit beside them. */
/* a one-day event's ring (special calendars, Dec 10): on unless it's a holiday; ring:true or false on the note decides */
function ringOn(n){ if(n.ring!=null)return !!n.ring; var h=holCat(); return !(h&&n.category===h.id); }
function holCat(){ for(var i=0;i<S.cats.length;i++) if(/^holidays?$/i.test((S.cats[i].name||'').trim())) return S.cats[i]; return null; }
function nthDow(y,m,dow,n){ var d=new Date(Date.UTC(y,m,1)); var off=(dow-d.getUTCDay()+7)%7; if(n>0) return new Date(Date.UTC(y,m,1+off+7*(n-1))); var last=new Date(Date.UTC(y,m+1,0)); return new Date(Date.UTC(y,m,last.getUTCDate()-((last.getUTCDay()-dow+7)%7))); }
function holidays(y){ var iso=function(d){ return d.toISOString().slice(0,10); }, p=function(m,d){ return y+'-'+String(m).padStart(2,'0')+'-'+String(d).padStart(2,'0'); };
  return [['New Year’s Day',p(1,1)],['Memorial Day',iso(nthDow(y,4,1,-1))],['Independence Day',p(7,4)],['Labor Day',iso(nthDow(y,8,1,1))],['Thanksgiving',iso(nthDow(y,10,4,4))],['Christmas',p(12,25)]]; }
/* deleting a holiday takes it off every year. "Bring back" is on the Holidays category's card */
function holDrop(n){ var c=holCat(), t=(n.title||'').trim(); if(!c||n.category!==c.id||!n.start||!holidays(+n.start.slice(0,4)).some(function(h){ return h[0]===t; }))return false; var L=S.set.holOff=S.set.holOff||[]; if(L.indexOf(t)<0)L.push(t); return true; }
function holidayNotes(){ var c=holCat(); if(!c||S.hidden.indexOf(c.id)>=0) return [];   /* switched off: not even the faint ghosts */ var ys={}; monthsToDraw().forEach(function(mm){ ys[mm[0]]=1; });
  /* yours comes first: one of your own in Holidays on the same day, or with the same name that year, so a holiday can be moved (Dec 28: Labor Day is May 1 in Brazil). As an occasion, it's moved every year. The ones you deleted stay away (S.set.holOff, by name) */
  var mine={}, named={}, off=S.set.holOff||[], low=function(t){ return (t||'').trim().toLowerCase(); }; S.notes.forEach(function(n){ if(n.category!==c.id||!n.start)return; mine[n.start]=1; Object.keys(ys).forEach(function(y){ if(n.start.slice(0,4)===y||yearly(n,+y))named[y+low(n.title)]=1; }); });
  var out=[]; Object.keys(ys).forEach(function(y){ holidays(+y).forEach(function(h){ if(!mine[h[1]]&&!named[y+low(h[0])]&&off.indexOf(h[0])<0) out.push({id:'hol-'+h[1],title:h[0],start:h[1],category:c.id,virtual:true}); }); });
  return out; }
/* the month at the top stays put through any redraw: filtering, muting, Show all again (Nick, Dec 8: "that top should not change").
   Only going to a year (the arrows, the year picker) moves it, and those scroll after the redraw. While the vault loads in, atRestore keeps your place instead */
function renderYear(){ var an=(typeof topAnchor==='function')?topAnchor():null; renderYearAll(); if(typeof atPinned==='function'&&atPinned())atRestore(); else if(an)topRestore(an); }
function renderYearAll(){ if(S.set.view!=='life'&&S.set.view!=='lived'&&(!S.set.scroll||Y==null))Y=S.year; var real=S.notes, hn=(S.set.view==='life'||S.set.view==='lived')?[]:holidayNotes(); if(!hn.length){ renderYear0(); effortMarks(); placeColors(); return; }
  S.notes=real.concat(hn); try{ renderYear0(); } finally{ S.notes=real; } effortMarks(); placeColors(); }
/* efforts on the calendar (Nov 30): a small tag before the name (Display can hide the tags), and Cmd-click an
   effort to show it alone: everything else fades but keeps its place */
/* Places (Nov 30): every day takes the color of where you were. Each place keeps one gradient, the same on every one of its days,
   running top to bottom and weighted to the top color. Click a place in the legend to choose its gradient (S.set.placeColor) */
/* the one chevron (Taste, pre-flight 3): a stroked SVG, 16px in full ink (14px in quiet fold labels); dir r, l, d */
function chev(dir,px){ px=px||16; var r={r:0,d:90,l:180,u:270}[dir||'r']; return '<svg class="chev" width="'+px+'" height="'+px+'" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="transform:rotate('+r+'deg)"><path d="M9 6l6 6-6 6"/></svg>'; }
/* the places palette (Nov 30): near-solids (one color, a touch of shade) for the few places that matter, the dark one for the rest,
   the original gradients, and the psychedelic set from the canvas. Everything runs north to south; radials glow from the center */
var PLACEPAL={
  'sv':{n:'violet',t:'lin',c:['#8a4fc4','#7340a8']},'sg':{n:'gold',t:'lin',c:['#e3c04a','#cfa632']},'ss':{n:'sky',t:'lin',c:['#3fb2e6','#2a93cc']},'sp':{n:'pink',t:'lin',c:['#f2639f','#dc4686']},
  'sn':{n:'green',t:'lin',c:['#33b86b','#239a56']},'so':{n:'orange',t:'lin',c:['#f2913f','#de7428']},'st':{n:'teal',t:'lin',c:['#2bb5a8','#1d968b']},'sr':{n:'coral red',t:'lin',c:['#ee5a52','#d4433c']},
  'dk':{n:'dark',t:'lin',c:['#3b3b3b','#1f1f1f']},
  'b1':{n:'Bioluminescent tide',t:'lin',c:['#1b2a8f','#2fd0c6','#b6ff4d']},'b2':{n:'Peacock eye',t:'rad',c:['#f5e04a','#1fb59a','#1d3b8a']},
  'b3':{n:'Magic mushroom',t:'lin',c:['#6b3e1f','#d98c3a','#f4e7c5','#5b6cff']},'b4':{n:'Aurora borealis',t:'lin',c:['#0b3d2e','#18c58f','#a26bff','#ff4fa3']},
  'b5':{n:'Beetle shell',t:'lin',c:['#1a6b3c','#3ac0e8','#8e44ff','#e8b10f']},'b6':{n:'Poison dart frog',t:'band',c:['#0bbd4f','#1f5cff','#ff8a00']},
  'b7':{n:'Coral reef',t:'lin',c:['#ff5e7e','#ffb347','#2ad1c9']},'b8':{n:'Nebula bloom',t:'rad',c:['#fff36b','#ff4fd8','#3b1d8f']},
  'b9':{n:'Moss sunrise',t:'lin',c:['#3f6b1f','#c9e84a','#ff6ad5']},'b10':{n:'Dragonfly wing',t:'lin',c:['#2fd5ff','#b3ff5c','#ff7bd8','#6a4cff']},
  'b11':{n:'Tiger lily',t:'band',c:['#ff6a13','#3a1240']},'b12':{n:'Rainforest',t:'rad',c:['#e9ff70','#2fbf5f','#0c3a3a']}};
/* Dec 6 (Nick): flat hues with just a little gradient; textures only checks and vertical stripes; of the psychedelic set, the five kept plus three radials like Rainforest */
var HUES=[['f1','violet','#7d4fd1','#9a70e6'],['f2','blue','#3d63e0','#5c8df2'],['f3','sky','#2ea6e0','#52c6ee'],['f4','teal','#1fa89a','#3dc9b1'],['f5','green','#2fa860','#55c470'],['f6','lime','#86c23a','#b2db50'],
  ['f7','gold','#dcb12c','#efcb54'],['f8','orange','#ec8632','#f6a658'],['f9','coral red','#e0514b','#ef7262'],['f10','pink','#e6508e','#f378ac'],['f11','magenta','#b23cbe','#cf62d6'],['f12','slate','#5b6478','#7b8498']];
HUES.forEach(function(h){ PLACEPAL[h[0]]={n:h[1],t:'lin',c:[h[2],h[3]]}; PLACEPAL['c'+h[0]]={n:h[1]+' checks',t:'chk',c:[h[2],h[3]]}; PLACEPAL['v'+h[0]]={n:h[1]+' stripes',t:'vst',c:[h[2],h[3]]}; });
PLACEPAL.r4={n:'Violet sun',t:'rad',c:['#fff27a','#f2b632','#7a3fd0','#3a1670']}; PLACEPAL.r5={n:'Firefly',t:'rad',c:['#fff27a','#e8b322','#3a2a08','#101010']};   /* Dec 6 (Nick): yellow at the center, purple or black outside */
PLACEPAL.r1={n:'Lagoon',t:'rad',c:['#c8fff4','#22b8c8','#0a2a4a']}; PLACEPAL.r2={n:'Ember',t:'rad',c:['#fff0a8','#ff7a2f','#4a1222']}; PLACEPAL.r3={n:'Orchid',t:'rad',c:['#ffe6ff','#c552e8','#2c1050']};
var HUEKEYS=HUES.map(function(h){ return h[0]; });
var PLACEROWS=[HUEKEYS.concat(['dk']),['cf1','cf3','cf5','cf7','cf9','cf11','vf2','vf4','vf6','vf8','vf10','vf12'],['b12','r1','r2','r3','r4','r5','b8','b10','b7','b4']];
/* the two textures: a light-and-dark overlay on the color, so they read in light and dark themes */
var TEX={chk:'url("data:image/svg+xml,%3Csvg xmlns=%27http://www.w3.org/2000/svg%27 width=%278%27 height=%278%27%3E%3Cpath d=%27M0 0h4v4H0z%27 fill=%27%23fff%27 fill-opacity=%27.2%27/%3E%3Cpath d=%27M4 4h4v4H4z%27 fill=%27%23000%27 fill-opacity=%27.1%27/%3E%3C/svg%3E")',
  vst:'repeating-linear-gradient(180deg,rgba(255,255,255,.18) 0 4px,rgba(0,0,0,.08) 4px 8px)'};   /* Dec 6: wide horizontal stripes; the thin vertical ones read as noise */
function placePal(k){ if(PLACEPAL[k])return PLACEPAL[k]; var g=GRAD[k]||GRAD.none; return {n:k,t:'lin',c:[g[0],g[0],g[1]]}; }   /* the originals hold their first color a little longer */
/* a background for the key; tint mixes each stop toward the page color for the calendar's days */
function placeBg(k,tint){ var P=placePal(k), n=P.c.length, col=function(c){ return tint?'color-mix(in srgb,'+c+' '+tint+'%,var(--bg))':c; };
  if(TEX[P.t])return TEX[P.t]+',linear-gradient(180deg,'+col(P.c[0])+','+col(P.c[1])+')';
  if(P.t==='band'){ var st=[]; P.c.forEach(function(c,i){ st.push(col(c)+' '+Math.round(i*100/n)+'%',col(c)+' '+Math.round((i+1)*100/n)+'%'); }); return 'linear-gradient(180deg,'+st.join(',')+')'; }
  var stops=P.c.map(function(c,i){ return col(c)+' '+Math.round(i*100/(n-1))+'%'; }).join(',');
  return P.t==='rad'?'radial-gradient(circle at 50% 50%,'+stops+')':'linear-gradient(180deg,'+stops+')'; }
/* stops for drawing a place in a stripe or bar: top to bottom; a radial is mirrored so it glows from the middle; bands stay hard (Nov 30) */
function shade(h,f){ var x=parseInt(h.slice(1),16), r=x>>16, g=x>>8&255, b=x&255; return 'rgb('+Math.round(r*f)+','+Math.round(g*f)+','+Math.round(b*f)+')'; }
function placeStops(k){ var P=placePal(k), c=P.c, n=c.length;
  if(!PLACEPAL[k]&&k!=='pe'&&/^#[0-9a-f]{6}$/i.test(c[0]))return [[c[0],0],[shade(c[0],.86),1]];   /* the basic colors: one color, a touch of shade (Nick, Nov 30) */
  if(P.t==='rad'){ var r=c.slice().reverse().concat(c.slice(1)), m=r.length; return r.map(function(x,i){ return [x,i/(m-1)]; }); }
  if(P.t==='band'){ var o=[]; c.forEach(function(x,i){ o.push([x,i/n],[x,(i+1)/n]); }); return o; }
  return c.map(function(x,i){ return [x,n>1?i/(n-1):0]; }); }
function placeBar(k){ return 'linear-gradient(180deg,'+placeStops(k).map(function(st){ return st[0]+' '+Math.round(st[1]*1000)/10+'%'; }).join(',')+')'; }
function placeOrder(){ var c={}; whereEvents().forEach(function(e){ if(e.p)c[e.p]=(c[e.p]||0)+1; });
  return Object.keys(c).sort(function(a,b){ return c[b]-c[a]||a.localeCompare(b); }); }
/* your own choices first; then the top four places get a near-solid each, and the rest the dark one */
/* a place keeps its color (Dec 6, Nick: "I change the MT color and the rest change too"): your pick, else the one it was first given,
   remembered in placeAuto; a pick never moves another place's color. The first four places get colors, the rest the dark one */
function placeKeys(order){ var pc=S.set.placeColor||{}, pa=S.set.placeAuto=S.set.placeAuto||{}, used={}, out={}, top=['f1','f7','f3','f10','f5','f8','f4','f9','f2','f6','f11','f12'], k=0, grew=false; order=order||placeOrder();
  var ok=function(x){ return !!(x&&(PLACEPAL[x]||GRAD[x])); };
  order.forEach(function(p){ if(ok(pc[p]))used[pc[p]]=1; else if(ok(pa[p]))used[pa[p]]=1; });
  order.forEach(function(p,i){ if(ok(pc[p])){ out[p]=pc[p]; return; } if(ok(pa[p])){ out[p]=pa[p]; return; } if(i>=4){ out[p]='dk'; return; }
    while(k<top.length&&used[top[k]])k++; out[p]=top[k]||'dk'; if(top[k]){ used[top[k]]=1; pa[p]=top[k]; grew=true; } k++; });
  if(grew)save(); return out; }
function placeDays(){ var ys={}; PF.root.querySelectorAll('#year .day[data-date]').forEach(function(c){ ys[c.dataset.date.slice(0,4)]=1; });
  var all=[]; Object.keys(ys).sort().forEach(function(y){ all=all.concat(whereDays(+y)); });
  var map={}, i=0; while(i<all.length){ var j=i; while(j+1<all.length&&all[j+1].place===all[i].place)j++;
    for(var k=i;k<=j;k++)map[all[k].day]={place:all[k].place,len:j-i+1}; i=j+1; }
  return map; }
/* Threads (Nick, Dec 7): Places and Focus each have their own button, one click on and off; each button shows only once it's switched on in Advanced */
var HLICON={places:'<path d="M20 10c0 4.993-5.539 10.193-7.399 11.799a1 1 0 0 1-1.202 0C9.539 20.193 4 14.993 4 10a8 8 0 0 1 16 0"/><circle cx="12" cy="10" r="3"/>',
  focus:'<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1.2" fill="currentColor"/>'};
function hlMode(){ return S.set.hl==='focus'?'focus':'places'; }
function threadOn(m){ return !!PF.advanced&&!!S.set[m==='focus'?'btnFocus':'btnPlaces']; }   /* its button is switched on in Advanced */
function placeColors(){ var root=$('year'), mode=hlMode(), vis=!!PF.advanced&&S.set.view!=='life'&&S.set.view!=='lived'&&threadOn(mode);
  var has=!!PF.advanced&&(mode==='focus'||whereEvents().length>0), on=vis&&!!S.set.places&&has;
  [['places','placesBtn'],['focus','focusBtn']].forEach(function(o){ var b=$(o[1]); if(!b)return; var lit=on&&mode===o[0]; b.hidden=!threadOn(o[0]); b.classList.toggle('on',lit); b.setAttribute('aria-pressed',lit); });
  var gb=$('glanceBtn'), ab=$('advBtn'), anyPlace=whereEvents().length>0, anyFocus=!!PF.advanced&&focusList().length>0;
  if(gb){ gb.hidden=!S.set.btnGlance; gb.classList.toggle('dim',!anyPlace&&!anyFocus&&!(EXTRA&&S.notes.some(function(n){ return !!n.start; }))); }   /* grayed until Places or Focus has something (Nick, Dec 7) */
  if(ab)ab.classList.toggle('dim',!anyPlace&&S.set.view!=='lived');   /* Where you've lived reads your places */
  var s1=$('hsep1'), s2=$('hsep2'); if(s1)s1.hidden=$('placesBtn').hidden&&$('focusBtn').hidden; if(s2)s2.hidden=(!ab||ab.hidden)&&(!gb||gb.hidden);
  root.classList.toggle('focusing',on&&mode==='focus'); if(on&&mode==='focus'){ root.classList.remove('places'); placeLegend.k=null; focusPaint(); placeLegend(); return; }
  root.classList.toggle('places',on); placeLegend.k=null;
  if(!on||!has){ placeLegend(); return; } var order=placeOrder(), keys=placeKeys(order), map=placeDays();
  root.querySelectorAll('.day[data-date]').forEach(function(c){ var w=map[c.dataset.date]; if(!w||!w.place)return; var k=keys[w.place];
    c.style.setProperty('--p0',placePal(k).c[0]); c.style.backgroundImage=(S.set.weekends&&c.classList.contains('we')?'linear-gradient(color-mix(in srgb,var(--ink) 9%,transparent),color-mix(in srgb,var(--ink) 9%,transparent)),':'')+(spotMute(w.place)?SPOTBG:placeBg(k,S.set.spot?Math.min(90,(S.set.placeTint||45)+20):(S.set.placeTint||45))); c.classList.add('placed'); c.dataset.place=w.place; c.title=nice(c.dataset.date)+' · '+w.place+' ('+w.len+(w.len===1?' day':' days')+')'; });
  placeLegend(); }
/* ---------- Focus (Nick, Nov 30): where your intense attention went, painted day by day for an effort; a layer of its own, never events.
   Stretches live on the effort's own note as a focus property, one line each: 2026-04-10 → 2026-04-17, with · 60% when shared */
function focusList(){ return S.focus=S.focus||[]; }
function focusAt(ds){ var on=focusList().filter(function(f){ return f.from<=ds&&ds<=(f.to||f.from); }); if(!on.length)return [];
  var known=0, unk=0; on.forEach(function(f){ if(f.share>0)known+=f.share; else unk++; }); var rest=unk?Math.max(0,100-known)/unk:0;
  var w=on.map(function(f){ return {f:f,w:f.share>0?f.share:(rest||100/on.length)}; }), sum=w.reduce(function(a,x){return a+x.w;},0)||1; w.forEach(function(x){ x.w=x.w/sum; }); return w; }
function focusOrder(){ var c={}, mine=S.set.focusOrder||[]; focusList().forEach(function(f){ c[f.eff]=(c[f.eff]||0)+diff(f.from,f.to||f.from)+1; }); return Object.keys(c).sort(function(a,b){ var ia=mine.indexOf(a), ib=mine.indexOf(b); if(ia>=0||ib>=0)return (ia<0?1e9:ia)-(ib<0?1e9:ib); return c[b]-c[a]||a.localeCompare(b); }); }
/* an effort keeps its color: your pick, or the one it got when it first appeared, remembered (Nick, Nov 30: colors kept changing as days were added) */
function focusKeys(){ if(S.set.focusAutoV!==2){ S.set.focusAuto={}; S.set.focusAutoV=2; } var fc=S.set.focusColor||{}, fa=S.set.focusAuto=S.set.focusAuto||{}, used={}, out={}, pool=['f1','f3','f8','f5','f10','f7','f4','f11','f2','f9','f6','f12','cf1','vf3','cf8','vf5'], k=0, grew=false;
  var first={}; focusList().forEach(function(f){ if(!first[f.eff]||f.from<first[f.eff])first[f.eff]=f.from; }); var order=Object.keys(first).sort(function(a,b){ return first[a]<first[b]?-1:first[a]>first[b]?1:a.localeCompare(b); });
  order.forEach(function(e){ var x=PLACEPAL[fc[e]]||GRAD[fc[e]]?fc[e]:(PLACEPAL[fa[e]]||GRAD[fa[e]]?fa[e]:null); if(x){ out[e]=x; used[x]=1; } });
  order.forEach(function(e){ if(out[e])return; while(k<pool.length&&used[pool[k]])k++; out[e]=pool[k%pool.length]||'dk'; used[out[e]]=1; fa[e]=out[e]; grew=true; k++; });
  if(grew)save(); return out; }
/* Spotlight (Dec 6): Cmd-click a name in the Threads legend; only a chip at the legend's end shows it's on */
function spotSet(k){ S.set.spot=S.set.spot===k?null:k; placeLegend.k=null; save(); renderYear(); }
function spotMute(k){ return S.set.spot&&k!==S.set.spot; }
var SPOTBG='linear-gradient(color-mix(in srgb,var(--ink) 5%,transparent),color-mix(in srgb,var(--ink) 5%,transparent))';
function spotChip(lg){ if(!S.set.spot)return; var x=el('button','pli spotx','Spotlight: '+S.set.spot+' \u2715'); x.title='Show every thread again'; x.onclick=function(e){ e.stopPropagation(); spotSet(S.set.spot); }; lg.appendChild(x); }
function focusRename(a,b){ focusList().forEach(function(f){ if(f.eff===a)f.eff=b; }); ['focusColor','focusAuto'].forEach(function(k){ var m=S.set[k]; if(m&&m[a]){ if(!m[b])m[b]=m[a]; delete m[a]; } });
  if(PF.renameEffort)PF.renameEffort(a,b); save(); renderYear(); toast('Renamed '+a+' to '+b); }
function focusLine(f){ return f.from+(f.to&&f.to!==f.from?' → '+f.to:'')+(f.share>0?' · '+f.share+'%':''); }
function focusParse(eff,v){ return (Array.isArray(v)?v:[v]).map(function(x){ var m=String(x||'').trim().match(/^(\d{4}-\d{2}-\d{2})(?:\s*(?:→|->|–|—|-|to)\s*(\d{4}-\d{2}-\d{2}))?(?:\s*[·|,]?\s*(\d{1,3})\s*%)?$/);
  if(!m)return null; var a=m[1], b=m[2]||m[1]; if(b<a){ var t=a; a=b; b=t; } var f={eff:eff,from:a,to:b}; if(m[3]&&+m[3]>0&&+m[3]<100)f.share=+m[3]; return f; }).filter(Boolean); }
function focusPaint(){ var keys=focusKeys(), tint=S.set.placeTint||45, col=function(k){ return 'color-mix(in srgb,'+placePal(k).c[0]+' '+tint+'%,var(--bg))'; };
  $('year').querySelectorAll('.day[data-date]').forEach(function(c){ var w=focusAt(c.dataset.date); if(!w.length)return;
    var we=S.set.weekends&&c.classList.contains('we')?'linear-gradient(color-mix(in srgb,var(--ink) 9%,transparent),color-mix(in srgb,var(--ink) 9%,transparent)),':'', bg;
    if(S.set.spot&&w.every(function(x){ return spotMute(x.f.eff); }))bg=SPOTBG; else if(S.set.spot)bg=placeBg(keys[S.set.spot],Math.min(90,tint+20)); else if(w.length===1)bg=placeBg(keys[w[0].f.eff],tint); else { var at=0, st=[]; w.forEach(function(x){ var cc=col(keys[x.f.eff]); st.push(cc+' '+Math.round(at*100)+'%'); at+=x.w; st.push(cc+' '+Math.round(at*100)+'%'); }); bg='linear-gradient(180deg,'+st.join(',')+')'; }
    c.style.backgroundImage=we+bg; c.classList.add('placed','focused'); c.dataset.focus=w.map(function(x){ return x.f.eff; }).join(' + ');
    c.title=nice(c.dataset.date)+' · '+w.map(function(x){ return x.f.eff+(w.length>1?' '+Math.round(x.w*100)+'%':''); }).join(' + '); }); }
function focusLegend(bar,old){ var keys=focusKeys(), seen={}; $('year').querySelectorAll('.day.focused').forEach(function(c){ focusAt(c.dataset.date).forEach(function(x){ seen[x.f.eff]=1; }); });
  var list=focusOrder().filter(function(e){ return seen[e]; }), k='F|'+list.map(function(e){ return e+'='+keys[e]; }).join('|');
  if(old&&placeLegend.k===k)return; placeLegend.k=k;
  var lg=el('div','plegend'); list.forEach(function(e){ var it=el('button','pli'); it.dataset.place=e; it.title='Click or right-click to choose a color for '+e; var sw=el('span','psw'); sw.style.backgroundImage=placeBg(keys[e]); it.appendChild(sw); it.appendChild(activeDocument.createTextNode(e));
    var pick=function(ev){ ev.preventDefault(); ev.stopPropagation(); if(ev.type==='click'&&(ev.metaKey||ev.ctrlKey)){ spotSet(e); return; } placePick(it,e,keys[e],'focusColor'); }; it.onclick=pick; it.oncontextmenu=pick; if(S.set.spot===e)it.classList.add('lit');
    /* drag a name left or right to reorder; the order also stacks shared days and the summary (Nick, Nov 30) */
    it.draggable=true; it.ondragstart=function(ev){ ev.dataTransfer.setData('text/plain',e); ev.dataTransfer.effectAllowed='move'; it.classList.add('lifting'); }; it.ondragend=function(){ it.classList.remove('lifting'); };
    it.ondragover=function(ev){ ev.preventDefault(); var r=it.getBoundingClientRect(); it.classList.toggle('dropl',ev.clientX<r.left+r.width/2); it.classList.toggle('dropr',ev.clientX>=r.left+r.width/2); };
    it.ondragleave=function(){ it.classList.remove('dropl','dropr'); };
    it.ondrop=function(ev){ ev.preventDefault(); var from=ev.dataTransfer.getData('text/plain'), after=it.classList.contains('dropr'); it.classList.remove('dropl','dropr'); if(!from||from===e)return;
      var o=focusOrder().filter(function(x){ return x!==from; }), at=o.indexOf(e)+(after?1:0); o.splice(at,0,from); S.set.focusOrder=o; placeLegend.k=null; save(); renderYear(); };
    lg.appendChild(it); });
  spotChip(lg);
  if(!list.length)lg.appendChild(el('span','pli','Drag across days to mark where your focus went'));
  else { var gl=el('button','plopen','Focus at a glance \u2192'); gl.onclick=function(e){ e.stopPropagation(); openGlance(Y); }; lg.appendChild(gl); }
  if(old)old.replaceWith(lg); else bar.appendChild(lg); }
/* the legend sits in the categories bar, so it stays in sight; with scrolling months it names only the places in the months on screen */
function placeLegend(){ var bar=$('cats'), root=$('year'), on=root.classList.contains('places'), old=bar.querySelector('.plegend');
  /* in Where you've lived the same legend stays, and the link in the same spot leads back (Nick, Nov 30: back and forth without moving the mouse) */
  if(S.set.view==='lived'&&PF.advanced){ var L=placeLegend.last||[], ks=placeKeys(), lg0=el('div','plegend');
    L.forEach(function(p){ var it=airAttr(el('span','pli'),p), sw=el('span','psw'); sw.style.backgroundImage=placeBg(ks[p]); it.appendChild(sw); it.appendChild(activeDocument.createTextNode(p)); lg0.appendChild(it); });
    var bk=el('button','plopen','\u2190 Back to the calendar'); bk.onclick=function(e){ e.stopPropagation(); setView('year'); }; lg0.appendChild(bk);
    if(old)old.replaceWith(lg0); else bar.appendChild(lg0); placeLegend.k=null; return; }
  if(root.classList.contains('focusing')){ focusLegend(bar,old); return; }
  if(!on){ if(old)old.remove(); placeLegend.k=null; return; }
  var seen={}, top=bar.getBoundingClientRect().bottom, vh=PF.vh();
  root.querySelectorAll('.mrow').forEach(function(r){ if(S.set.scroll){ var b=r.getBoundingClientRect(); if(b.bottom<top||b.top>vh+(PF.scroller===window?0:PF.scroller.getBoundingClientRect().top))return; }
    r.querySelectorAll('.day.placed').forEach(function(c){ seen[c.dataset.place]=1; }); });
  var order=placeOrder(), keys=placeKeys(order), list=order.filter(function(p){ return seen[p]; }), k=list.map(function(p){ return p+'='+keys[p]; }).join('|'); placeLegend.last=list;
  if(old&&placeLegend.k===k&&!old.querySelector('.ppick'))return; if(old&&old.querySelector('.ppick')&&placeLegend.k===k)return; placeLegend.k=k;
  var lg=el('div','plegend'); list.forEach(function(p){ var it=airAttr(el('button','pli'),p); it.dataset.place=p; it.setAttribute('aria-description','Click or right-click to choose a color for '+p);
    var sw=el('span','psw'); sw.style.backgroundImage=placeBg(keys[p]); it.appendChild(sw); it.appendChild(activeDocument.createTextNode(p));
    it.onclick=it.oncontextmenu=function(e){ e.preventDefault(); e.stopPropagation(); if(e.type==='click'&&(e.metaKey||e.ctrlKey)){ spotSet(p); return; } placePick(it,p,keys[p]); }; if(S.set.spot===p)it.classList.add('lit'); lg.appendChild(it); });
  spotChip(lg);
  var ay=el('button','plopen','Across the years \u2192'); ay.onclick=function(e){ e.stopPropagation(); openPlacesLife(); }; lg.appendChild(ay);
  if(old)old.replaceWith(lg); else bar.appendChild(lg); }
function placePick(anchor,p,cur,store){ store=store||'placeColor'; var old=PF.root.querySelector('.ppick'); if(old){ var same=old.dataset.place===p; old.remove(); if(same)return; }
  var pk=el('div','ppick'); pk.dataset.place=p; pk.setAttribute('role','group'); pk.setAttribute('aria-label','Color for '+p);
  if(store==='focusColor'){ var rn=el('input','prename'); rn.value=p; rn.setAttribute('aria-label','Rename '+p); rn.title='Rename this focus effort (Enter)';   /* rename a focus effort (Nick, Nov 30) */
    rn.onkeydown=function(e){ if(e.key==='Enter'){ e.preventDefault(); var v=rn.value.trim(); if(v&&v!==p){ focusRename(p,v); pk.remove(); } } }; pk.appendChild(rn); }
  PLACEROWS.forEach(function(row){ var r=el('div','prow2'); row.forEach(function(k){ var b=el('button','pswatch'+(k===cur?' on':'')); b.style.backgroundImage=placeBg(k); b.title=placePal(k).n; b.setAttribute('aria-label',placePal(k).n);
    b.onclick=function(e){ e.stopPropagation(); S.set[store]=S.set[store]||{}; S.set[store][p]=k; save(); renderYear(); }; r.appendChild(b); }); pk.appendChild(r); });
  if(store==='focusColor'){ var n=focusList().filter(function(f){ return f.eff===p; }).length, dl=el('button','pauto pdel','Delete');   /* delete a focus effort and its stretches (Nick, Nov 30) */
    dl.onclick=function(e){ e.stopPropagation(); if(!dl.dataset.sure){ dl.dataset.sure=1; dl.textContent='Delete '+p+' and its '+n+(n===1?' stretch':' stretches')+'?'; return; }
      S.focus=focusList().filter(function(f){ return f.eff!==p; }); ['focusColor','focusAuto'].forEach(function(k){ if(S.set[k])delete S.set[k][p]; }); if(S.set.focusOrder)S.set.focusOrder=S.set.focusOrder.filter(function(x){ return x!==p; });
      pk.remove(); save(); renderYear(); toast('Deleted '+p); }; }
  if((S.set[store]||{})[p]){ var a=el('button','pauto','Automatic'); a.onclick=function(e){ e.stopPropagation(); delete S.set[store][p]; save(); renderYear(); }; pk.appendChild(a); }
  if(dl){ var fr=el('div','pfoot'); if(a)fr.appendChild(a); fr.appendChild(dl); pk.appendChild(fr); }
  anchor.parentNode.appendChild(pk); pk.style.left=anchor.offsetLeft+'px'; pk.style.top=(anchor.offsetTop+anchor.offsetHeight+4)+'px'; }
function effortMarks(){ if(!PF.advanced||S.set.view==='life'||S.set.view==='lived')return; var solo=S.set.effSolo, root=$('year'); root.classList.toggle('effsolo',!!solo);
  S.notes.forEach(function(n){ if(!n.effort||!n.effort.length)return;
    PF.root.querySelectorAll('#year [data-id="'+n.id+'"]').forEach(function(x){ x.classList.add('eff'); if(solo&&n.effort.indexOf(solo)>=0)x.classList.add('effon');
      if(S.set.effTagsOff||S.set.noNames)return; var lab=x.querySelector('.lab'); if(!lab||lab.querySelector('.etag'))return;
      var t=n.effort[0], txt=Array.from(t.trim().split(/\s+/).map(function(w){return Array.from(w)[0]||''}).join('')).slice(0,3).join('');   /* initials everywhere, spans too (Nick, Nov 30); by characters, so an emoji stays whole */
      var tg=activeDocument.createElement('span'); tg.className='etag'; tg.textContent=txt; tg.title='Effort: '+n.effort.join(', '); lab.insertBefore(tg,lab.firstChild); }); }); }
function renderYear0(){
  if(S.set.view==='life'){ renderLife(); return; }
  if(S.set.view==='lived'&&PF.advanced){ renderLived(); return; }
  turnSync(); $('year').classList.remove('livedv');
  $('year').classList.remove('life');
  hovDate=null; hovId=null;
  var cw=PF.root.querySelector('.day[data-date]'); if(cw&&cw.offsetWidth&&!$('year').classList.contains('vert'))COLW=cw.offsetWidth;
  if(!S.set.scroll||Y==null)Y=S.year; $('ylab').textContent=Y;
  var root=$('year');root.textContent='';
  root.classList.toggle('vert',vertOn()); PF.root.classList.toggle('vertv',vertOn()); if(vertOn()){ renderVert(root); return; }
  var HALF=!!S.set.half, WK=wkOn(), NC=HALF?16:WK?WKCOLS:31, COLS='44px repeat('+NC+',minmax(0,1fr)) '+(S.set.someMin?'34px':'var(--somew,150px)'); PF.root.style.setProperty('--somew',Math.max(90,Math.min(480,S.set.someW||150))+'px');
  root.classList.toggle('scrolly',!!S.set.scroll);
  root.classList.toggle('half',HALF); root.classList.toggle('wk',WK); root.classList.toggle('cond',!!S.set.condensed);
  root.style.setProperty('--ho',Math.max(0,Math.round(COLW/2-5.5))+'px');
  var h=el('div','heads');h.style.gridTemplateColumns=COLS;h.appendChild(el('div'));
  function letters(box,on){ for(var i=1;i<=NC;i++)box.appendChild(el('div',on&&offDay(i%7)?'hwe':'',on?'SMTWTFS'.charAt(i%7):'')); }   /* M T W T F S S over the columns */
  letters(h,WK&&!S.set.scroll);
  function someFold(lab){   /* the Sometime column folds to a sliver: a quiet ‹ to fold, › to open */
    var b=el('button','sfold'); var sar=el('span','sar'); sar.setAttribute('aria-hidden','true'); sar.appendChild(svgEl(chev(S.set.someMin?'r':'l',14))); b.replaceChildren.apply(b,(lab&&!S.set.someMin?[activeDocument.createTextNode(((typeof SP!=='undefined'&&SP&&SP.someLabel)||'Sometime')+' ')]:[]).concat([sar]));
    b.title=S.set.someMin?'Show the Sometime column':'Fold the Sometime column'; b.setAttribute('aria-expanded',!S.set.someMin); b.setAttribute('aria-label',b.title);
    b.onclick=function(e){ e.stopPropagation(); S.set.someMin=!S.set.someMin; save(); renderYear(); }; return b; }
  var sl=el('div','sl'), sb=someFold(true);
  sl.appendChild(sb); if(typeof SP!=='undefined'&&SP&&SP.intro){ var pq=el('button','poeq','?'); pq.type='button'; pq.title='About the monthly themes'; pq.setAttribute('aria-label',pq.title); sl.appendChild(pq); }   /* a special calendar explains its column (Dec 10) */
  h.appendChild(sl); root.appendChild(h);
  var BANDS=HALF?[[1,15],[16,31]]:[[1,31]];
  monthsToDraw().forEach(function(mm){ var yy=mm[0], m=mm[1]; BANDS.forEach(function(bd,bi){
    var d0=bd[0], d1=bd[1], lead=leadOf(yy,m), off=d0-1-lead;
    var row=el('div','mrow'+(bi?' h2':''));row.dataset.m=m;row.dataset.y=yy;row.dataset.k=yy+'-'+m+'-'+bi;if(S.set.scroll&&m===0&&!bi){ row.classList.add('ystart'); var yf=someFold(false); yf.classList.add('yfold'); yf.style.width=S.set.someMin?'34px':'150px'; row.appendChild(yf); if(WK){ var wb=el('div','wkbar'); wb.setAttribute('aria-hidden','true'); wb.style.gridTemplateColumns=COLS; wb.appendChild(el('div')); letters(wb,true); row.appendChild(wb); } }if(S.set.scroll&&yy%2)row.classList.add('yodd');row.dataset.d0=d0;row.dataset.d1=d1;row.dataset.lead=lead;row.style.gridTemplateColumns=COLS;
    var len=new Date(yy,m+1,0).getDate();
    var L=segsFor(yy,m,d0,d1);
    if(drag&&drag.orig&&drag.lanes){   // rows hold their height during a drag; the lifted item may overlap others
      var fz=drag.lanes[row.dataset.k]||1; L.lanes=fz; L.segs.forEach(function(x){ if(x.lane>=fz)x.lane=fz-1; });
    }
    /* traces: alone on their days → just under the numbers, where an event would sit; sharing days with events → a strip below them */
    function pack(list){ var tl=[]; list.sort(function(x,y){return x.a-y.a}).forEach(function(g){ for(var i=0;i<tl.length;i++){ if(tl[i]<g.a){tl[i]=g.b;g.lane=i;return;} } g.lane=Math.min(tl.length,2); if(tl.length<3)tl.push(g.b); else tl[2]=Math.max(tl[2],g.b); }); return tl.length; }
    var gTop=[], gLow=[]; L.ghosts.forEach(function(g){ (L.segs.some(function(v){return v.a<=g.b&&v.b>=g.a;})?gLow:gTop).push(g); g.top=gLow.indexOf(g)<0; });
    pack(gTop); var gl=pack(gLow);
    var lH=(typeof SP!=='undefined'&&SP&&SP.laneH)||(S.set.condensed?'19px':'31px'), lT=[]; for(var li=0;li<L.lanes;li++)lT.push(L.gapAfter&&L.gapAfter[li]&&li<L.lanes-1?'calc('+lH+' + 10px)':lH);
    row.dataset.lanes=L.lanes;   /* a drag freezes each row at this many lanes (the template no longer says repeat(N), Dec 15) */
    row.style.gridTemplateRows='24px '+lT.join(' ')+(gl?' '+(gl*6)+'px':'')+' minmax(4px,auto)';   /* the last track grows when the Sometime Sidebar holds more than the days need (Nick, Dec 2) */
    var nm=el('div','mname',bi?'':MN[m]);nm.dataset.m=m;nm.dataset.ym=yy+'-'+pad(m+1);if(S.set.scroll&&!bi&&(m===0||(SCR&&yy*12+m===SCR.from)))nm.appendChild(el('span','myr num',yy));row.appendChild(nm);
    for(var d=d0-lead;d<d0-lead+NC;d++){
      var c=el('div','day');c.style.gridColumn=(d-off+1);
      if(d<d0||d>len||d>d1){c.classList.add('nil');row.appendChild(c);continue;}
      var ds=yy+'-'+pad(m+1)+'-'+pad(d), wd=new Date(yy,m,d).getDay();
      c.dataset.date=ds;c.title=nice(ds);
      if(S.set.weekends&&offDay(wd))c.classList.add('we');
      if(ds===TODAY&&!PRINTING)c.classList.add('today');   /* paper never marks today (Nick, Dec 21) */
      var sp=el('span','num',d);c.appendChild(sp);
      row.appendChild(c);
    }
    L.segs.forEach(function(s){
      var b=el('button','seg'+(s.rep?' rep':'')+(s.one?' one':'')+(s.head?' head':' cont')+(s.tail?' tail':'')+(s.ghost?' ghost':'')+(s.n.id===pickedId?' picked':'')+(s.n.exact?' exact':'')+(s.n.wrap?' wrap':'')+(s.nw?' nw':'')+(s.w3?' w3':'')+(s.lv?' lv'+s.lv:'')+(s.lvTight?' lvtight':''));if(s.ghost){b.tabIndex=-1;b.setAttribute('aria-hidden','true');}
      b.style.gridColumn=(s.a-off+1)+' / '+(s.b-off+2);b.style.gridRow=(s.lane+2);
      b.dataset.id=s.n.id; if(s.rep)b.dataset.rep=s.rep;
      if(S.set.past&&(s.n.end||s.n.start)<TODAY&&!(drag&&drag.id===s.n.id))b.classList.add('old');
      var m2=markOf(s.n);
      if(S.set.lineColor||s.n.band){ var lk=GRAD[s.n.band]?s.n.band:mcol(m2.split(' ').pop()), lg=gcss(lk,'90deg'); if(lg)b.style.setProperty('--lc',lg); }   /* the line takes its ends' colors (Nov 30) */
      b.title=ttl(s.n)+' · '+(s.rep?nice(s.rep)+' · every year since '+s.n.start.slice(0,4):s.one?nice(s.n.start):nice(s.n.start)+' – '+nice(s.n.end));
      var isRt=s.one&&rt(s.n);
      if(s.one){ if(s.side==='l')b.classList.add('lft'); if(isRt)b.classList.add('rt'); var rg=ringOn(s.n)&&gcss(GRAD[s.n.band]?s.n.band:mcol(m2.split(' ').pop()),'120deg'); if(rg)b.style.setProperty('--ring',rg);   /* a special calendar rings it (Dec 10) */ var lm=legMark(s.n,m2); if(rg){ var rw=el('span','ringwrap'); rw.appendChild(lm); lm=rw; }   /* the ring sits on a wrapper, so the mark itself is never padded or clipped (Safari) */ b.appendChild(lm); b.appendChild(labEl(s.n)); }
      else if(S.set.condensed){
        b.classList.add('flat');
        var bar=el('span','bar');
        if(s.head)bar.appendChild(mk(m2)); else bar.appendChild(el('i')).classList.add('u-flex-0-0-10px');
        bar.appendChild(el('span','lab',named(s.n)&&!s.out?ttl(s.n):''));bar.appendChild(el('i'));
        if(s.tail)bar.appendChild(mk(m2));
        b.appendChild(bar);
        if(s.out){ b.classList.add('out',s.side==='l'?'outl':'outr'); b.appendChild(el('span','olab',ttl(s.n))); }
      }
      else{
        b.appendChild(el('span','lab',named(s.n)?ttl(s.n):''));
        bar=el('span','bar');bar.appendChild(mk(m2,s.head?'':'gone'));bar.appendChild(el('i'));bar.appendChild(mk(m2,s.tail?'':'gone'));
        b.appendChild(bar);
      }
      if(s.head){var hl=el('span','rh rl');hl.setAttribute('aria-hidden','true');b.appendChild(hl);}
      if(s.tail){var hr=el('span','rh rr');hr.setAttribute('aria-hidden','true');b.appendChild(hr);}
      row.appendChild(b);
    });
    L.ghosts.forEach(function(s){
      var t=el('div','trace'+(s.one?'':(s.head?' head':'')+(s.tail?' tail':'')));t.dataset.id=s.n.id;t.dataset.air=ttl(s.n)+' \u00b7 '+(s.rep?nice(s.rep):s.one?nice(s.n.start):nice(s.n.start)+' \u2013 '+nice(s.n.end));t.style.gridColumn=(s.a-off+1)+' / '+(s.b-off+2);if(s.top){t.classList.add('u-grid-row-2');t.classList.add('u-align-self-start');t.style.marginTop=(4+s.lane*6)+'px';} else {t.style.gridRow=(L.lanes+2);t.classList.add('u-align-self-start');t.style.marginTop=(s.lane*6)+'px';}t.setAttribute('aria-hidden','true');
      var m3=markOf(s.n);
      if(s.one){t.appendChild(legMark(s.n,m3));t.classList.add('u-justify-content-center');
        /* a muted trip sits by the day's number, upper right, out of the event rows (Nick, Dec 7) */
        if(rt(s.n)){ var dup=row.querySelectorAll('.trace.legup[data-col="'+s.a+'"]').length; t.classList.add('legup'); t.dataset.col=s.a; t.classList.add('u-grid-row-1'); t.classList.add('u-align-self-start'); t.style.marginTop=(5+dup*7)+'px'; t.classList.add('u-justify-content-flex-end'); t.classList.add('u-padding-right-6px'); t.classList.add('u-height-auto'); } }
      else{t.appendChild(mk(m3,s.head?'':'gone'));t.appendChild(el('i'));t.appendChild(mk(m3,s.tail?'':'gone'));}
      row.appendChild(t);
    });
    var so=el('div','some'+(S.set.someMin?' mini':''));so.dataset.m=m;so.dataset.ym=yy+'-'+pad(m+1);so.style.gridColumn=(NC+2); if(!S.set.someMin){ var sg=el('div','somegrip'); sg.title='Drag to widen or narrow the Sometime Sidebar · double-click to reset'; so.appendChild(sg); }
    if(bi){ row.appendChild(so); root.appendChild(row); return; }
    var mkey=yy+'-'+pad(m+1);
    var shown=0, extra=0, names=[];
    S.notes.forEach(function(n){
      var gh=!visible(n); if(n.start||n.month!==mkey||(gh&&(S.set.ghost===false||goneCat(n))))return;
      if(!gh)names.push(ttl(n));
      if(S.set.someMin){ if(gh)return; if(shown>=2){extra++;return;} shown++; }
      var x=el('button','sch'+(gh?' ghost':'')+(n.id===pickedId?' picked':''));if(gh){x.tabIndex=-1;x.setAttribute('aria-hidden','true');}x.dataset.id=n.id;x.title=ttl(n)+' · sometime in '+MNL[m];
      var sgc=gcss(mcol(markOf(n).split(' ').pop()),'120deg'), sgb=GRAD[n.band]&&gcss(n.band,'120deg'); if(sgc)x.style.setProperty('--sg',sgc); if(sgb)x.style.setProperty('--sgb',sgb);   /* a band goes round the outside, the category keeps the fill (Nick, Dec 15) */   /* a special calendar fills each box with it (Dec 10) */
      x.appendChild(mk(markOf(n)));x.appendChild(el('span','',ttl(n)));so.appendChild(x);
    });
    if(extra)so.appendChild(el('span','smore num','+'+extra));
    if(S.set.someMin)so.title=names.length?MNL[m]+', sometime: '+names.join(', ')+'. Click to show the column.':'Nothing for '+MNL[m]+' yet. Click to show the column.';
    var SPC=(typeof SP!=='undefined'&&SP)?SP:null, add=el('button','add',SPC?'+':'+ Sometime');add.dataset.month=mkey;add.title=SPC&&SPC.someLabel?'Add a '+SPC.someLabel.replace(/s$/,'').toLowerCase()+' for '+MNL[m]:'Add a plan for '+MNL[m]+' without a day yet'; if(SPC)add.setAttribute('aria-label',add.title);so.appendChild(add);
    row.appendChild(so);
    root.appendChild(row);
  }); });
  var nw=PF.root.querySelector('.day[data-date]'); if(nw&&nw.offsetWidth)root.style.setProperty('--ho',Math.max(0,(nw.getBoundingClientRect().width/2-5.5))+'px');
  if(nw&&nw.offsetWidth&&Math.abs(nw.offsetWidth-COLW)>COLW*.15&&!renderYear.again){ renderYear.again=true; renderYear(); renderYear.again=false; }
}

/* ---------- vertical view: a column per month, a line per day ----------
   It uses the same pieces as the year grid (.mrow, .day[data-date], .seg, .some), so clicks, drags, Focus and Places work as they do there.
   A span is a line in a thin lane beside the numbers. Its name sits on the first of its days with nothing else on it. A long name takes more lines while the days below are free */
/* its header button (Dec 27): on when someone who has the vertical view asks for it in Display */
function turnSync(){ var b=$('turnBtn'); if(!b||PRINTING)return; var v=vertOn(); b.hidden=!(S.set.btnVert&&bonusOn())||(typeof SP!=='undefined'&&!!SP); b.setAttribute('aria-pressed',v); b.title=v?'Turn the year horizontal':'Turn the year vertical'; }
function renderVert(root){
  ['scrolly','half','cond'].forEach(function(k){ root.classList.remove(k); }); root.classList.add('wk'); root.classList.toggle('scrolly',!!S.set.scroll);
  var WK=wkOn(), NR=WK?WKCOLS:31;   /* weekends lined up: 37 lines, each a weekday. Otherwise 31, each a day of the month (Dec 27) */
  var top=(typeof topLine==='function')?topLine():110, DH=Math.max(20,Math.min(32,Math.floor((PF.vh()-Math.max(0,top)-70)/NR))), LH=13, MW=(Math.max(1140,root.clientWidth||0)-24)/12, ROWS='26px repeat('+NR+','+DH+'px) auto', box=null, yr=null;
  var FS=11, MINF=PRINTING?6:9.5, NW=PRINTING?17:20, some={}, most=0, SP0=0;
  if(PRINTING){   /* paper: the 37 lines fill the sheet, and the names take what a line can hold */
    if(!PAPERV.blank)S.notes.forEach(function(n){ if(!n.start&&n.month&&+n.month.slice(0,4)===Y&&visible(n)){ some[n.month]=(some[n.month]||0)+1; most=Math.max(most,some[n.month]); } });
    SP0=!most?0:S.set.someMin?20:12+most*22; DH=Math.max(10,(PAPERV.h-28-SP0)/NR); MW=(PAPERV.w-24)/12; FS=Math.max(6,Math.min(DH-4.5,10.5*PAPERV.ts)); LH=Math.ceil(FS*1.15*10)/10; ROWS='26px repeat('+NR+','+DH+'px)'+(most?' auto':' 0px'); }
  ['--vfs','--vlh'].forEach(function(k,i){ if(PRINTING)root.style.setProperty(k,[FS,LH][i]+'px'); else root.style.removeProperty(k); });
  root.classList.toggle('nosome',PRINTING&&!most);
  root.style.setProperty('--vday',DH+'px');
  /* how a name fits: how many lines it takes at a size, word by word, and whether its longest word is too wide */
  function lines(t,w,fs){ var n=1, x=0, f=fs/11, sp=(TW('a a')-TW('aa'))*f, wide=false; t.split(/\s+/).forEach(function(q){ var k=TW(q)*f; if(k>w)wide=true; if(x&&x+sp+k>w){ n++; x=k; } else x+=(x?sp:0)+k; }); return {n:n,wide:wide}; }
  /* full size if it fits in the days it may use; otherwise a little smaller, step by step, so words stay whole. rows: how many days it may cover */
  function fitName(t,w,rows){ for(var f=FS;;f-=.5){ if(f<MINF)f=MINF; var L=lines(t,w,f), lh=f===11?13:Math.ceil(f*11.5)/10, need=L.n*lh<=DH?1:Math.ceil((L.n*lh+Math.max(0,(DH-lh)/2)-1)/DH); if((!L.wide&&need<=rows)||f<=MINF)return {f:f,lh:lh,n:L.n,rows:Math.max(1,Math.min(rows,need))}; } }
  function gutter(){ var g=el('div','vgut'); g.style.gridTemplateRows=ROWS; g.setAttribute('aria-hidden','true');
    if(WK)for(var i=0;i<NR;i++){ var c=el('div',offDay((i+1)%7)?'hwe':'','MTWTFSS'.charAt(i%7)); c.style.gridRow=i+2; g.appendChild(c); }
    var b=el('button','sfold vfold'); b.appendChild(svgEl(chev(S.set.someMin?'d':'u',14))); b.style.gridRow=NR+2; b.title=S.set.someMin?'Show the Sometime row':'Fold the Sometime row'; b.setAttribute('aria-label',b.title); g.removeAttribute('aria-hidden');
    b.onclick=function(e){ e.stopPropagation(); S.set.someMin=!S.set.someMin; save(); renderYear(); }; g.appendChild(b); return g; }
  monthsToDraw().forEach(function(mm){ var yy=mm[0], m=mm[1], lead=leadOf(yy,m), len=new Date(yy,m+1,0).getDate(), key=yy+'-'+pad(m+1);
    if(yy!==yr){ yr=yy; if(S.set.scroll)root.appendChild(el('div','vybar num',yy)); box=el('div','vyear'); box.appendChild(gutter()); root.appendChild(box); }
    var row=el('div','mrow vm'); row.dataset.m=m; row.dataset.y=yy; row.dataset.k=yy+'-'+m+'-0'; row.dataset.d0=1; row.dataset.d1=31; row.dataset.lead=lead; row.dataset.lanes=1;
    var at=function(d){ return d+lead+1; }, L=segsFor(yy,m,1,31), spans=L.segs.filter(function(s){ return !s.one; }), ones=L.segs.filter(function(s){ return s.one; }), ends=[];
    spans.sort(function(p,q){ return p.a-q.a||q.b-p.b; }).forEach(function(s){ for(var i=0;i<ends.length;i++)if(ends[i]<s.a)break; ends[i]=s.b; s.vl=i; });
    var NL=ends.length, LW=NL?Math.min(PRINTING?10:12,Math.floor(MW*.45/NL)):0, W=MW-NW-NL*LW-6;
    row.style.gridTemplateRows=ROWS; row.style.gridTemplateColumns=NW+'px '+(NL?'repeat('+NL+','+LW+'px) ':'')+'minmax(0,1fr)';
    var nm=el('div','mname',MN[m]); nm.dataset.m=m; nm.dataset.ym=key; row.appendChild(nm);
    for(var i=0;i<NR;i++){ var d=i-lead+1, c=el('div','day'); c.style.gridRow=i+2; if(d<1||d>len){ c.classList.add('nil'); row.appendChild(c); continue; }
      var ds=key+'-'+pad(d), wd=new Date(yy,m,d).getDay(); c.dataset.date=ds; c.title=nice(ds); if(S.set.weekends&&offDay(wd))c.classList.add('we'); if(ds===TODAY&&!PRINTING)c.classList.add('today'); c.appendChild(el('span','num',d)); row.appendChild(c); }
    function item(s,cls){ var b=el('button','seg '+cls+(s.rep?' rep':'')+(s.head?' head':' cont')+(s.tail?' tail':'')+(s.n.id===pickedId?' picked':'')); b.dataset.id=s.n.id; if(s.rep)b.dataset.rep=s.rep;
      if(S.set.past&&(s.n.end||s.n.start)<TODAY&&!(drag&&drag.id===s.n.id))b.classList.add('old');
      b.title=ttl(s.n)+' \u00b7 '+(s.rep?nice(s.rep)+' \u00b7 every year since '+s.n.start.slice(0,4):s.one?nice(s.n.start):nice(s.n.start)+' \u2013 '+nice(s.n.end)); return b; }
    var on={}; function put(d,s){ (on[d]=on[d]||[]).push(s); }
    ones.forEach(function(s){ put(s.a,s); });
    spans.forEach(function(s){ var m2=markOf(s.n), b=item(s,'vs'), bar=el('span','bar'); b.style.gridRow=at(s.a)+' / '+(at(s.b)+1); b.style.gridColumn=s.vl+2;
      if(S.set.lineColor||s.n.band){ var lk=GRAD[s.n.band]?s.n.band:mcol(m2.split(' ').pop()), lg=gcss(lk,'180deg'); if(lg)b.style.setProperty('--lc',lg); }
      if(s.head)bar.appendChild(mk(m2)); bar.appendChild(el('i')); if(s.tail)bar.appendChild(mk(m2)); b.appendChild(bar);
      if(s.head)b.appendChild(el('span','rh rl')); if(s.tail)b.appendChild(el('span','rh rr')); row.appendChild(b);
      if(!named(s.n))return; var f=s.a; for(var q=s.a;q<=s.b;q++)if(!on[q]){ f=q; break; } put(f,s); });
    var MW1=PRINTING?12:16;   /* a mark and the space after it */
    Object.keys(on).map(Number).sort(function(a,b){ return a-b; }).forEach(function(d){ var list=on[d], one=list.length===1&&list[0], tight=list.length>1&&W/list.length<48, rows=1;
      if(one&&named(one.n)){ var stop=one.one?len:one.b; while(rows<4&&d+rows<=stop&&!on[d+rows])rows++; }
      var w=el('div','vday'+(tight?' tight':'')), n=1; w.style.gridColumn=NL+2;   /* no room for every name: the first keeps its name, the rest show their marks */
      list.forEach(function(s,i){ var b=item(s,s.one?'one stk v1':'vl'); if(s.one)b.appendChild(legMark(s.n,markOf(s.n))); else b.tabIndex=-1;
        if(named(s.n)&&(!tight||!i&&W-(list.length-1)*(MW1-1)-MW1>=20)){ var room=(tight?W-(list.length-1)*(MW1-1):W/list.length)-(s.one?MW1:3), l=el('span','lab',ttl(s.n)), F=tight?{f:Math.min(FS,PRINTING?7.5:10),lh:PRINTING?9:12,n:1,rows:1}:fitName(ttl(s.n),room,one?rows:1); n=Math.max(n,F.rows);
          var show=Math.max(1,Math.min(F.n,Math.floor((F.rows*DH+1)/F.lh))), mt=Math.max(0,(F.rows===1&&show>1?DH-show*F.lh:DH-F.lh)/2);
          if(F.f!==FS){ l.style.setProperty('--vfs',F.f+'px'); l.style.setProperty('--vlh',F.lh+'px'); } if(show>1){ l.classList.add('more'); l.style.maxHeight=show*F.lh+'px'; l.style.marginTop=mt+'px'; } b.appendChild(l); } w.appendChild(b); });
      w.style.gridRow=at(d)+' / span '+n; row.appendChild(w); });
    L.ghosts.forEach(function(s){ var t=el('div','trace vt'+(s.one?' vt1':'')); t.dataset.id=s.n.id; t.dataset.air=ttl(s.n)+' \u00b7 '+(s.rep?nice(s.rep):s.one?nice(s.n.start):nice(s.n.start)+' \u2013 '+nice(s.n.end)); t.setAttribute('aria-hidden','true');
      t.style.gridRow=at(s.a)+' / '+(at(s.b)+1); if(s.one)t.appendChild(legMark(s.n,markOf(s.n))); else { t.style.marginRight=Math.min(2,s.lane||0)*6+'px'; t.appendChild(el('i')); } row.appendChild(t); });
    var so=el('div','some'+(S.set.someMin?' mini':'')); so.dataset.m=m; so.dataset.ym=key; so.style.gridRow=NR+2; var names=[];
    S.notes.forEach(function(n){ var gh=!visible(n); if(n.start||n.month!==key||(gh&&(S.set.ghost===false||goneCat(n)||S.set.someMin)))return; if(!gh)names.push(ttl(n));
      var x=el('button','sch'+(gh?' ghost':'')+(n.id===pickedId?' picked':'')); if(gh){ x.tabIndex=-1; x.setAttribute('aria-hidden','true'); } x.dataset.id=n.id; x.title=ttl(n)+' \u00b7 sometime in '+MNL[m]; x.appendChild(mk(markOf(n))); x.appendChild(el('span','',ttl(n))); so.appendChild(x); });
    if(S.set.someMin)so.title=(names.length?MNL[m]+', sometime: '+names.join(', '):'Nothing for '+MNL[m]+' yet')+'. Click to show the row.';
    var add=el('button','add','+ Sometime'); add.dataset.month=key; add.title='Add a plan for '+MNL[m]+' without a day yet'; so.appendChild(add); row.appendChild(so);
    box.appendChild(row); });
}

/* ---------- Life Trends: a row per year, a band per category, strands sharing each month ---------- */
/* a CSS gradient for bands, rings and boxes; GSTOP holds the stops of gradients with more than two (Dec 10) */
var GSTOP={ma:'#ed3982 0%,#ed3982 45%,#f5805f 72%,#ffcf34 100%'};
function gcss(k,deg){ var g=GRAD[k]; if(!g)return null; var mg=MKG[k], st=GSTOP[k]||(mg?mg.map(function(x){ return x[0]+' '+Math.round(x[1]*100)+'%'; }).join(','):g[0]+','+g[1]); return 'linear-gradient('+deg+','+st+')'; }   /* the mark's own colours (MKG), so a box or line matches its mark: Book bonus magenta→blue no longer fades to pale pink (Nick, Dec 15) */
var GRAD={ma:['#ed3982','#ffcf34'],rd:['#e3242b','#ef7b7e'],v:['#6c2f90','#13b6e3'],m:['#ed3982','#ffcf34'],g:['#03ae4b','#7cd2f6'],p:['#7a3a9e','#a57be3'],y:['#c99700','#ffe17a'],cy:['#0b86ad','#97def5'],pk:['#c8175f','#f6a3c6'],ct:['#03ae4b','#ffcf34'],ik:['#161616','#6c2f90'],xo:['#161616','#8a8a8a'],to:['#c4623a','#d9a441'],rp:['#f646a4','#fa99cd'],rc:['#37a2b9','#72c3d5'],ry:['#c7b341','#dbce84'],pe:['#0bbd4f','#ff8a00'],vs:['#f2b632','#7a3fd0'],ff:['#e8b322','#3a2a08'],em:['#ff7a2f','#ff7a2f'],rf:['#2fbf5f','#2fbf5f'],lg:['#22b8c8','#22b8c8'],nb:['#ff4fd8','#ff4fd8'],none:['#8a8a8a','#c8c8c8']};
function mixHex(a,b,t){ var x=parseInt(a.slice(1),16), y=parseInt(b.slice(1),16); function ch(s){ return Math.round(((x>>s)&255)*(1-t)+((y>>s)&255)*t); } return 'rgb('+ch(16)+','+ch(8)+','+ch(0)+')'; }
function catGrad(c){ var k=c?mcol(c.mark.split(' ').pop()):'none'; return GRAD[k]||GRAD.none; }
function strandsOf(cid){ return S.trends.filter(function(t){return t.cat===cid}); }
function strandColor(t){ if(t.color)return t.color; var list=strandsOf(t.cat), i=list.indexOf(t), n=list.length, g=catGrad(cat(t.cat)); return mixHex(g[0],g[1],n<=1?0.25:i/(n-1)); }
function mi(ym){ return +ym.slice(0,4)*12+(+ym.slice(5,7))-1; }
function ymOf(i){ return Math.floor(i/12)+'-'+pad(i%12+1); }
function ymNice(ym){ return MN[+ym.slice(5,7)-1]+' '+ym.slice(0,4); }
/* the strands in one category for one month, with their widths */
function mixAt(cid,i){ var parts=[]; strandsOf(cid).forEach(function(t){ t.stretches.forEach(function(s,k){ if(mi(s.from)<=i&&i<=mi(s.to)){ var ym=ymOf(i), o=s.at&&s.at[ym]!=null?s.at[ym]:s.share; parts.push({t:t,s:s,k:k,share:o}); } }); });
  if(!parts.length)return parts;
  var fixed=parts.filter(function(p){return p.share!=null&&p.share!==''}), sum=fixed.reduce(function(a,p){return a+(+p.share)},0), free=parts.length-fixed.length;
  var rest=Math.max(0,100-sum), each=free?rest/free:0, scale=sum>100?100/sum:1;
  if(free&&rest<100/parts.length){ each=100/parts.length; scale=sum?(100-each*free)/sum:1; }   /* a full month makes room for a new thread */
  parts.forEach(function(p){ p.w=(p.share!=null&&p.share!=='')?(+p.share)*scale:each; });
  return parts; }
function lifeRange(){ var lo=null, hi=null, now=new Date().getFullYear();
  S.trends.forEach(function(t){ t.stretches.forEach(function(s){ var a=+s.from.slice(0,4), b=+s.to.slice(0,4); lo=lo==null?a:Math.min(lo,a); hi=hi==null?b:Math.max(hi,b); }); });
  var from=S.born?S.born:(lo!=null?Math.min(lo,now-10):now-10), to=Math.max(now,hi||now);
  return [from,to]; }
function renderLife(){
  var root=$('year');root.textContent='';root.classList.add('life');
  var cats=S.cats.filter(function(c){return S.hidden.indexOf(c.id)<0});
  var top=el('div','lhead');
  var bl=el('label','lborn');bl.appendChild(activeDocument.createTextNode('Born'));var bi=el('input');bi.className='num';bi.inputMode='numeric';bi.placeholder='year';bi.value=S.born||'';bi.setAttribute('aria-label','Year you were born');
  bi.onchange=function(){ var v=parseInt(bi.value,10); S.born=(v>1900&&v<=new Date().getFullYear())?v:null; save(); renderYear(); };bl.appendChild(bi);top.appendChild(bl);
  var lg=el('div','llegend');
  cats.forEach(function(c){ var g=el('div','lg');var h=el('b','',c.name);h.prepend(mk(c.mark));g.appendChild(h);
    strandsOf(c.id).forEach(function(t){ var s=el('button','lst');s.title='Rename '+t.name+' or change its colour';var sw=el('i');sw.style.background=strandColor(t);s.appendChild(sw);s.appendChild(activeDocument.createTextNode(t.name));s.onclick=function(e){ e.stopPropagation(); var r=s.getBoundingClientRect(); strandColorPop(t,r.left,r.bottom); };g.appendChild(s); });
    lg.appendChild(g); });
  top.appendChild(lg);
  top.appendChild(el('div','small lhint','Drag across months in a band to add a stretch. Click a stretch to change it.'));
  root.appendChild(top);
  var mh=el('div','lgrid lmonths');mh.appendChild(el('span'));MN.forEach(function(m){mh.appendChild(el('span','',m));});root.appendChild(mh);
  var r=lifeRange(), NOW=new Date(), nowI=NOW.getFullYear()*12+NOW.getMonth();
  for(var y=r[0];y<=r[1];y++){
    var row=el('div','lgrid lrow'+(y===NOW.getFullYear()?' lnow':''));row.dataset.y=y;
    var lab=el('span','lyl num');lab.appendChild(el('b','',y));if(S.born)lab.appendChild(el('span','',y-S.born));row.appendChild(lab);
    for(var m=0;m<12;m++){ var i=y*12+m, cell=el('div','lcell'+(i>nowI?' lfut':''));
      cats.forEach(function(c){ var b=el('div','lband');b.dataset.cat=c.id;b.dataset.i=i;
        var mix=mixAt(c.id,i), tip=[];
        mix.forEach(function(p,j){ var sg=el('i','lseg');sg.style.width=p.w+'%';sg.style.background=strandColor(p.t);sg.dataset.tid=p.t.id;sg.dataset.k=p.k;
          if(j===0&&mi(p.s.from)===i){ var hl=el('b','lh ll');hl.setAttribute('aria-hidden','true');sg.appendChild(hl); }
          var hr=el('b','lh lr'+(mi(p.s.to)===i?' lend':''));hr.dataset.j=j;hr.setAttribute('aria-hidden','true');hr.title=j<mix.length-1?'Drag to trade share with the next thread this month':'Drag to change this month’s share'+(mi(p.s.to)===i?'; past the month to extend':'');sg.appendChild(hr);
          if(LD&&LD.moved&&LD.tid===p.t.id&&LD.k===p.k)sg.classList.add('llift');
          b.appendChild(sg); tip.push(p.t.name+' '+Math.round(p.w)+'%'); });
        b.title=ymNice(ymOf(i))+' · '+c.name+(tip.length?': '+tip.join(', '):'');
        cell.appendChild(b); });
      row.appendChild(cell); }
    root.appendChild(row); }
}
/* ---------- push one item to a calendar app (one way, no sync) ---------- */
function calDates(n){ var a=n.start.replace(/-/g,''), b=addDays(n.end||n.start,1).replace(/-/g,''); return [a,b]; }   /* all-day; the end is exclusive */
function calText(n){ return (n.plan||'').trim(); }
function gcalUrl(n){ var d=calDates(n); return 'https://calendar.google.com/calendar/render?action=TEMPLATE&text='+encodeURIComponent(n.title||'Untitled')+'&dates='+d[0]+'/'+d[1]+(calText(n)?'&details='+encodeURIComponent(calText(n)):''); }
function outlookUrl(n){ return 'https://outlook.live.com/calendar/0/action/compose?subject='+encodeURIComponent(n.title||'Untitled')+'&startdt='+n.start+'&enddt='+addDays(n.end||n.start,1)+'&allday=true'+(calText(n)?'&body='+encodeURIComponent(calText(n)):''); }
function icsEsc(t){ return String(t).replace(/\\/g,'\\\\').replace(/;/g,'\\;').replace(/,/g,'\\,').replace(/\r?\n/g,'\\n'); }
/* one all-day event (switched on Dec 31). A private event goes out as its stand-in name, or "Busy", with no plan or category, whatever the calendar is showing;
   an occasion repeats every year; nothing blocks time in the other calendar */
function icsEvent(n){ var d=calDates(n), now=new Date().toISOString().replace(/[-:]/g,'').replace(/\.\d+/,''), pv=!!n.hide, c=cat(n.category);
  var L=['BEGIN:VEVENT','UID:'+n.id+'@lytlinearcalendar.com','DTSTAMP:'+now,'DTSTART;VALUE=DATE:'+d[0],'DTEND;VALUE=DATE:'+d[1],'SUMMARY:'+icsEsc(pv?(typeof n.hide==='string'?n.hide:'Busy'):(n.title||'Untitled')),'TRANSP:TRANSPARENT'];
  if(n.occasion&&!n.once&&dayKind(n)==='occasion'){ L.push('RRULE:FREQ=YEARLY'+(n.start.slice(5)==='02-29'?';BYMONTH=2;BYMONTHDAY=-1':'')); (n.skip||[]).forEach(function(y){ var o=yearly({occasion:n.occasion,start:n.start,end:n.end},y); if(o)L.push('EXDATE;VALUE=DATE:'+o.replace(/-/g,'')); }); }
  if(c&&!pv)L.push('CATEGORIES:'+icsEsc(c.name)); if(calText(n)&&!pv)L.push('DESCRIPTION:'+icsEsc(calText(n))); L.push('END:VEVENT'); return L; }
/* the format's lines stop at 75 bytes; a longer one goes on after a line break and a space */
function icsFold(l){ var out='', w=0; Array.from(l).forEach(function(ch){ var c=ch.codePointAt(0), b=c<128?1:c<2048?2:c<65536?3:4; if(w+b>75){ out+='\r\n '; w=1; } out+=ch; w+=b; }); return out; }
function icsFile(list){ var L=['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//LYT Linear Calendar//EN','CALSCALE:GREGORIAN']; list.forEach(function(n){ L=L.concat(icsEvent(n)); }); L.push('END:VCALENDAR'); return L.map(icsFold).join('\r\n')+'\r\n'; }
var MKNAME={rd:'red',vs:'Violet sun',ff:'Firefly',em:'Ember',rf:'Rainforest',lg:'Lagoon',nb:'Nebula bloom',v:'violet to blue',m:'magenta to yellow',g:'green to sky blue',p:'Purple light',y:'Golden hour',cy:'Cosmic blue',pk:'Cosmic pink',ct:'Citrus',ik:'Ink',xo:'X\u2019s and O\u2019s',to:'Terracotta',rp:'pink',rc:'CyberCyan',ry:'warm yellow',pe:'Poison dart frog'};
function markName(m){var k=m.split(' ');var c2=mcol(k[k.length-1]);var xo=c2==='xo';var sh=k[0]==='c'?(xo?'O':'Circle'):k[0]==='t'?'Triangle':k[0]==='tr'?'Right triangle':k[0]==='peak'?'Peak':k[0]==='flag'||k[0]==='spark'?'Sparkle':k[0]==='summit'?'Mountain flag':k[0]==='star'?'Sparkling heart':k[0]==='gift'?'Gift':k[0]==='tent'?'Big top':k[0]==='ticket'?'Ticket':k[0]==='rocket'?'Rocket':(xo?'X':'Square');return sh+', '+(c2==='ma'?'magenta to yellow (alt)':(MKNAME[c2]||'green to sky blue'))}
/* ---------- Markdown ---------- */
/* ---------- export format: properties, file names, folders (Settings → Export) ---------- */
/* the year note: "2026 Linear Calendar" (older exports used "2026 Linear", which still reads back) */
function yearNote(y){ return y+' Linear Calendar'; }
var PROPDEF=[
  {id:'up',key:'up',lyt:1,val:'[[{year} Linear Calendar]]',hint:'{year} becomes the item’s year'},
  {id:'related',key:'related',lyt:1,hint:'left empty'},
  {id:'created',key:'created',lyt:1,hint:'the export date'},
  {id:'collections',key:'collections',lyt:1,val:'[[Linear Calendar]]',hint:'comma-separate several'},
  {id:'start',key:'start',req:1,hint:'first day'},
  {id:'end',key:'end',req:1,hint:'last day, spans only'},
  {id:'month',key:'month',req:1,hint:'Sometime items'},
  {id:'category',key:'category',hint:''},
  {id:'hide',key:'hide-name',hint:'only when a name is hidden'}];
var NAMEPAT={one:'{date} {title}',span:'{start} {title}',some:'{month} {title}'};
function propsFor(preset){ return PROPDEF.map(function(d){ return {id:d.id,key:d.key,val:d.val||'',on:preset==='lyt'?true:!d.lyt}; }); }
function exDefaults(){ return {preset:'lyt',props:propsFor('lyt'),extra:[],perCat:{},catAs:'text',catNotes:true,names:JSON.parse(JSON.stringify(NAMEPAT)),folders:'flat',ics:false}; }
function exo(){ var e=S.set.ex; if(!e||!e.props){ e=S.set.ex=exDefaults(); }
  PROPDEF.forEach(function(d){ if(!e.props.some(function(p){return p.id===d.id}))e.props.push({id:d.id,key:d.key,val:d.val||'',on:e.preset==='lyt'||!d.lyt}); });
  e.props.forEach(function(p){ if(p.id==='up'&&!p.val)p.val='[[{year} Linear Calendar]]'; });   /* up gained a value (Nov 29): it links to the year note unless you say otherwise */
  e.ics=false;   /* no .ics inside the zip (Nov 29); it's its own small download at the end of Export (Dec 31) */
  e.names=e.names||JSON.parse(JSON.stringify(NAMEPAT)); e.extra=e.extra||[]; e.perCat=e.perCat||{};
  if(e.extra.length){ e.extra.forEach(function(x){ e.props.push({id:'x'+uid(),key:x.key,val:x.value,on:true,extra:true}); }); e.extra=[]; }
  return e; }
function pkey(id){ var p=exo().props.filter(function(x){return x.id===id})[0], d=PROPDEF.filter(function(d){return d.id===id})[0]; return (p&&(p.key||'').trim())||(d?d.key:id); }
function kindOf(n){ return !n.start?'some':(n.end&&n.end!==n.start?'span':'one'); }
function clean(s){return (s||'Untitled').replace(/\s*(->|>)\s*/g,' » ').replace(/\s*(<-|<)\s*/g,' « ').replace(/[\\/:*?"<>|#^[\]]/g,' ').replace(/\s+/g,' ').trim()||'Untitled'}
function tokens(n){ var c=cat(n.category), st=n.start||'', mo=n.month||st.slice(0,7);
  return {date:st,start:st,end:n.end||st,month:mo,year:(st||mo).slice(0,4),title:clean(n.title),category:c?clean(c.name):''}; }
function fillPat(pat,n){ var t=tokens(n); return (pat||'').replace(/\{(\w+)\}/g,function(m,k){return t[k]!=null?t[k]:m;}); }
function fileName(n,seen){
  var e=exo(), k=kindOf(n), base=fillPat(e.names[k]||NAMEPAT[k],n).replace(/[\\/:*?"<>|#^[\]{}]/g,' ').replace(/\s+/g,' ').trim()||clean(n.title);
  var y=(n.start||n.month||'').slice(0,4), dir='';
  if(e.folders==='year'||e.folders==='month')dir=y+'/';   /* 'month' was an option; it now reads as by year */
  if(!n.start)dir=(e.folders==='flat'?'':y+'/')+'Sometime/';
  var name=dir+base+'.md', i=2;
  while(seen[name.toLowerCase()]){name=dir+base+' '+i+'.md';i++;}
  seen[name.toLowerCase()]=1;return name;
}
function yv(v){return /[:#[\]{},&*!|>'"%@`]|^\s|\s$/.test(v)?JSON.stringify(v):v}
function yl(k,v){ /* one property: '' is empty, an array is a list */
  if(Array.isArray(v))return v.length?k+':\n'+v.map(function(x){return '  - '+JSON.stringify(x)}).join('\n'):k+':';
  return v===''||v==null?k+':':k+': '+v; }
function parseExtra(t){ return String(t||'').split(/\r?\n/).map(function(l){var i=l.indexOf(':');return i>0?{key:l.slice(0,i).trim(),value:l.slice(i+1).trim()}:null}).filter(function(x){return x&&x.key}); }
function noteText(n){
  var e=exo(), c=cat(n.category), fmk=[], fmv={};
  function put(k,v){ if(!k)return; if(!(k in fmv)){ fmk.push(k); fmv[k]=v; return; }
    var cur=fmv[k]; if(Array.isArray(cur)){ (Array.isArray(v)?v:[v]).forEach(function(x){ if(x!==''&&cur.indexOf(x)<0)cur.push(x); }); } else if(cur===''||cur==null)fmv[k]=v; }
  e.props.forEach(function(p){ if(!p.on)return; var k=(p.key||'').trim(); if(!k)return;
    switch(p.id){
      case 'up': put(k,EX.year!==false?(p.val||'[[{year} Linear Calendar]]').replace(/\{year\}/g,tokens(n).year).split(',').map(function(x){return x.trim()}).filter(Boolean):''); break;
      case 'related': put(k,''); break;
      case 'created': put(k,TODAY); break;
      case 'collections': put(k,(p.val||'').split(',').map(function(x){return x.trim()}).filter(Boolean)); break;
      case 'start': if(n.start)put(k,n.start); break;
      case 'end': if(n.start&&n.end&&n.end!==n.start)put(k,n.end); break;
      case 'month': if(!n.start&&n.month)put(k,n.month); break;
      case 'category': if(c)put(k,[e.catAs==='link'?'[['+clean(c.name)+']]':c.name]); break;   /* a list, as Nick prefers (Nov 29); text from older notes still reads */
      case 'hide': if(n.hide)put(k,n.hide===true?'true':yv(n.hide)); break;
      default: if(p.extra){ var xv=(p.val||'').trim(); put(k,/^\[\[.*\]\]$/.test(xv)?JSON.stringify(xv):(xv?yv(xv):'')); } } });
  if(dayKind(n))put('kind',dayKind(n));
  if(n.effort&&n.effort.length)put('effort',n.effort.map(function(x){ return '[['+x+']]'; }));
  var more=(c&&e.perCat[c.id]?parseExtra(e.perCat[c.id]):[]);
  more.forEach(function(x){ var k=(x.key||'').trim(), v=(x.value||'').trim(); if(!k)return;
    if(Array.isArray(fmv[k])){ put(k,v.replace(/^"(.*)"$/,'$1')); return; }   /* adds to a list, like collections */
    put(k,/^\[\[.*\]\]$/.test(v)?JSON.stringify(v):(v?yv(v):'')); });
  var fm=['---'].concat(fmk.map(function(k){ return yl(k,fmv[k]); }));
  fm.push('---','');
  var body='## Plan\n'+((n.plan||'').trim()?n.plan.trim()+'\n':'')+'\n## Reflection\n'+((n.reflection||'').trim()?n.reflection.trim()+'\n':'');
  return fm.join('\n')+body;
}
function yearText(y){var yn=S.years[y]||{};return '---\nyear: '+y+'\n---\n\n## Intentions\n'+((yn.intentions||'').trim()?yn.intentions.trim()+'\n':'')+'\n## Reflection\n'+((yn.reflection||'').trim()?yn.reflection.trim()+'\n':'');}
function baseText(){ var st=pkey('start'), en=pkey('end'), mo=pkey('month'), ca=pkey('category');
  return 'filters:\n  and:\n    - file.folder.contains("Linear")\nviews:\n  - type: table\n    name: Year\n    filters:\n      and:\n      - '+st+'\n    order:\n      - file.name\n      - '+st+'\n      - '+en+'\n      - '+ca+'\n    sort:\n      - property: '+st+'\n        direction: ASC\n  - type: table\n    name: Sometime\n    filters:\n      and:\n        - file.folder.contains("Sometime")\n    order:\n      - file.name\n      - '+mo+'\n      - '+ca+'\n    sort:\n      - property: '+mo+'\n        direction: ASC\n'; }
function buildFiles(opts){
  var seen={}, files=[], e=exo();
  var years={};
  S.notes.forEach(function(n){ if(!(n.title||'').trim()&&!(n.plan||'').trim()&&!(n.reflection||'').trim())return;
    if(opts.past===false&&n.start&&(n.end||n.start)<TODAY)return;
    var y=(n.start||n.month||'').slice(0,4); if(y)years[y]=1;
    files.push({name:'Linear/'+fileName(n,seen),text:noteText(n),n:n}); });
  Object.keys(S.years).forEach(function(y){var v=S.years[y];if((v.intentions||'').trim()||(v.reflection||'').trim())years[y]=1;});
  years[Y]=1;
  files.sort(function(a,b){var x=a.n&&!a.n.start, y=b.n&&!b.n.start; return x-y||(a.name<b.name?-1:1)});
  if(e.catAs==='link'&&e.catNotes){ var usedC={}; files.forEach(function(f){ var c=f.n&&cat(f.n.category); if(c)usedC[c.id]=c; });
    Object.keys(usedC).forEach(function(id){ files.push({name:'Linear/Categories/'+clean(usedC[id].name)+'.md',text:'',catNote:1}); }); }
  if(opts.year!==false) Object.keys(years).sort().forEach(function(y){files.unshift({name:'Linear/'+yearNote(y)+'.md',text:yearText(y),year:y});});
  (S.trends||[]).forEach(function(t){ if(!t.stretches.length)return; var c=cat(t.cat), cn=c?clean(c.name):'Uncategorised', ck=pkey('category');
    var txt='---\n'+(c?yl(ck,[e.catAs==='link'?'[['+clean(c.name)+']]':c.name])+'\n':'')+(t.color?'color: "'+t.color+'"\n':'')+'stretches:\n'+t.stretches.map(function(s){ return '  - '+JSON.stringify(s.from+' → '+s.to+(s.share!=null&&s.share!==''?' · '+s.share+'%':'')+(s.at?Object.keys(s.at).sort().map(function(ym){return ' · '+ym+' '+s.at[ym]+'%'}).join(''):'')); }).join('\n')+'\n---\n';
    files.push({name:'Linear/Trends/'+cn+'/'+clean(t.name)+'.md',text:txt,trend:1}); });
  files.unshift({name:'Linear/Linear.base',text:baseText()});
  if(e.ics){ var dated=files.filter(function(f){return f.n&&f.n.start}).map(function(f){return f.n}); if(dated.length)files.push({name:'Linear.ics',text:icsFile(dated),ics:1}); }
  return files;
}

/* ---------- zip (store) ---------- */
var CRC=(function(){var t=[];for(var n=0;n<256;n++){var c=n;for(var k=0;k<8;k++)c=c&1?0xEDB88320^(c>>>1):c>>>1;t[n]=c>>>0;}return t;})();
function crc32(u){var c=0xFFFFFFFF;for(var i=0;i<u.length;i++)c=CRC[(c^u[i])&255]^(c>>>8);return (c^0xFFFFFFFF)>>>0}
function zip(files){
  var enc=new TextEncoder(), parts=[], central=[], off=0;
  var d=new Date(), time=(d.getHours()<<11)|(d.getMinutes()<<5)|(d.getSeconds()>>1), date=((d.getFullYear()-1980)<<9)|((d.getMonth()+1)<<5)|d.getDate();
  files.forEach(function(f){
    var nm=enc.encode(f.name), data=enc.encode(f.text), crc=crc32(data);
    var h=new DataView(new ArrayBuffer(30));
    h.setUint32(0,0x04034b50,true);h.setUint16(4,20,true);h.setUint16(6,0x0800,true);h.setUint16(8,0,true);h.setUint16(10,time,true);h.setUint16(12,date,true);
    h.setUint32(14,crc,true);h.setUint32(18,data.length,true);h.setUint32(22,data.length,true);h.setUint16(26,nm.length,true);h.setUint16(28,0,true);
    parts.push(new Uint8Array(h.buffer),nm,data);
    var c=new DataView(new ArrayBuffer(46));
    c.setUint32(0,0x02014b50,true);c.setUint16(4,20,true);c.setUint16(6,20,true);c.setUint16(8,0x0800,true);c.setUint16(10,0,true);c.setUint16(12,time,true);c.setUint16(14,date,true);
    c.setUint32(16,crc,true);c.setUint32(20,data.length,true);c.setUint32(24,data.length,true);c.setUint16(28,nm.length,true);
    c.setUint32(42,off,true);
    central.push(new Uint8Array(c.buffer),nm);
    off+=30+nm.length+data.length;
  });
  var csize=central.reduce(function(s,a){return s+a.length},0);
  var e=new DataView(new ArrayBuffer(22));
  e.setUint32(0,0x06054b50,true);e.setUint16(8,files.length,true);e.setUint16(10,files.length,true);e.setUint32(12,csize,true);e.setUint32(16,off,true);
  return new Blob(parts.concat(central,[new Uint8Array(e.buffer)]),{type:'application/zip'});
}
/* ---------- import ---------- */
/* the title back out of a file name, using the same pattern the export used */
function titleFrom(base,kind){
  var pat=exo().names[kind]||NAMEPAT[kind];
  var rx='^'+pat.replace(/[.*+?^$()|[\]\\]/g,'\\$&').replace(/\s+/g,'\\s+').replace(/\{(\w+)\}/g,function(m,k){
    return k==='title'?'(.+?)':(k==='date'||k==='start'||k==='end')?'\\d{4}-\\d{2}-\\d{2}':k==='month'?'\\d{4}-\\d{2}':k==='year'?'\\d{4}':'.*?'; })+'$';
  var m=null; try{ m=base.match(new RegExp(rx)); }catch(e){ /* not valid: keep it as text */ }
  if(m&&m[1])return m[1];
  return base.replace(/^\d{4}-\d{2}(-\d{2})?\s+/,''); }

function F0(fm,id){ var k=pkey(id), v=fm[k]!=null&&fm[k]!==''?fm[k]:fm[id]; return Array.isArray(v)?v[0]:v; }   /* a list (category) reads as its first item */
function parseMd(name,text){
  var fm={}, body=text;
  var m=text.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n?/);
  if(m){ body=text.slice(m[0].length); var lastK=null; m[1].split(/\r?\n/).forEach(function(l){ var li=l.match(/^\s+-\s+(.*)$/); if(li&&lastK){ var lv=li[1].trim(); if(/^".*"$/.test(lv)){try{lv=JSON.parse(lv)}catch(e){ /* not valid: keep it as text */ }} if(!Array.isArray(fm[lastK]))fm[lastK]=[]; fm[lastK].push(lv); return; } var i=l.indexOf(':');if(i>0){ lastK=l.slice(0,i).trim();var k=l.slice(0,i).trim(),v=l.slice(i+1).trim();if(/^".*"$/.test(v)){try{v=JSON.parse(v)}catch(e){ /* not valid: keep it as text */ }}else v=v.replace(/^'(.*)'$/,'$1');fm[k]=v;}}); }
  function sec(h){var r=new RegExp('^##\\s+'+h+'\\s*$([\\s\\S]*?)(?=^##\\s|$(?![\\s\\S]))','mi');var x=body.match(r);return x?x[1].trim():null;}
  var base=name.split('/').pop().replace(/\.md$/i,'');
  if(Array.isArray(fm.stretches)&&/(^|\/)Trends\//.test(name)){ var tc=F0(fm,'category'); var sts=fm.stretches.map(function(x){ var mm=String(x).match(/^(\d{4}-\d{2})\s*(?:→|->|–|-|to)\s*(\d{4}-\d{2})(?:\s*·\s*(\d+(?:\.\d+)?)%)?/); if(!mm)return null; var o={from:mm[1],to:mm[2],share:mm[3]!=null?+mm[3]:null}, rest=String(x).slice(mm[0].length), ov, rx=/(\d{4}-\d{2})\s+(\d+(?:\.\d+)?)%/g; while((ov=rx.exec(rest))){ o.at=o.at||{}; o.at[ov[1]]=+ov[2]; } return o; }).filter(Boolean);
    return sts.length?{trend:{color:/^#[0-9a-f]{6}$/i.test(fm.color||'')?fm.color.toLowerCase():null,cat:tc?String(tc).replace(/^\[\[([^\]|]*)(\|[^\]]*)?\]\]$/,'$1').trim():'',name:base,stretches:sts}}:null; }
  var ym=base.match(/^(\d{4}) Linear(?: Calendar)?$/);
  if(ym){ return {year:ym[1],intentions:sec('Intentions')||'',reflection:sec('Reflection')||''}; }
  function F(id,def){ var k=pkey(id), v=fm[k]!=null&&fm[k]!==''?fm[k]:fm[def]; return Array.isArray(v)?v[0]:v; }
  var fs=F('start','start'), fe=F('end','end'), fmo=F('month','month'), fc=F('category','category'), fh=F('hide','hide-name');
  var start=/^\d{4}-\d{2}-\d{2}$/.test(fs||'')?fs:null, month=/^\d{4}-\d{2}$/.test(fmo||'')?fmo:null;
  if(!start&&!month)return null;
  var title=titleFrom(base,start?(fe&&fe>start?'span':'one'):'some');
  var plan=sec('Plan'), refl=sec('Reflection');
  if(plan===null&&refl===null)plan=body.trim();
  var cid='';
  if(fc){ fc=String(fc).replace(/^\[\[([^\]|]*)(\|[^\]]*)?\]\]$/,'$1').trim(); var c=S.cats.filter(function(k){return k.name.toLowerCase()===fc.toLowerCase()})[0];
    if(!c){ var used=S.cats.map(function(k){return k.mark}); c={id:uid(),name:fc,mark:MARKS.filter(function(x){return used.indexOf(x)<0})[0]||MARKS[0]}; S.cats.push(c);} cid=c.id; }
  var n={id:uid(),title:title,category:cid,plan:plan||'',reflection:refl||''};
  if(String(fh).toLowerCase()==='true')n.hide=true; else if(typeof fh==='string'&&fh.trim()&&String(fh).toLowerCase()!=='false')n.hide=fh.trim();
  /* one property, kind: landmark, milestone or occasion (Nick, Nov 30: not three properties); an old landmark: true still reads */
  var fk=String(fm.kind||'').toLowerCase().trim(); if(KINDS[fk])n[fk]=true; if(fk==='occasion'&&String(fm.yearly).toLowerCase()==='false')n.once=true; if(fk==='occasion'&&fm.skip!=null){ var sk=(Array.isArray(fm.skip)?fm.skip:[fm.skip]).map(Number).filter(function(x){return x>1000;}); if(sk.length)n.skip=sk; } else if(String(fm.landmark).toLowerCase()==='true')n.landmark=true;
  /* efforts (Nov 30): effort is a list of links (or plain names) on the note; a link needn't have a note behind it */
  var fef=fm[pkey('effort')]!=null?fm[pkey('effort')]:fm.effort;
  if(fef!=null&&fef!==''){ var efl=(Array.isArray(fef)?fef:[fef]).map(function(x){ return String(x).replace(/^\[\[([^\]|]*)(\|[^\]]*)?\]\]$/,'$1').trim(); }).filter(Boolean); if(efl.length)n.effort=efl; }
  if(start){n.start=start; if(/^\d{4}-\d{2}-\d{2}$/.test(fe||'')&&fe>start)n.end=fe;} else n.month=month;
  return n;
}
function unzip(buf){
  var dv=new DataView(buf), out=[], i=buf.byteLength-22;
  while(i>=0&&dv.getUint32(i,true)!==0x06054b50)i--;
  if(i<0)return Promise.reject(new Error('Not a zip file'));
  var cnt=dv.getUint16(i+10,true), p=dv.getUint32(i+16,true), dec=new TextDecoder();
  var jobs=[];
  for(var k=0;k<cnt;k++){
    var method=dv.getUint16(p+10,true), csz=dv.getUint32(p+20,true), nl=dv.getUint16(p+28,true), el2=dv.getUint16(p+30,true), cl=dv.getUint16(p+32,true), lo=dv.getUint32(p+42,true);
    var name=dec.decode(new Uint8Array(buf,p+46,nl)); p+=46+nl+el2+cl;
    var ln=dv.getUint16(lo+26,true), le=dv.getUint16(lo+28,true), data=new Uint8Array(buf,lo+30+ln+le,csz);
    if(!/\.md$/i.test(name)||/(^|\/)(__MACOSX|\.)/.test(name))continue;
    (function(name,method,data){
      if(method===0)jobs.push(Promise.resolve({name:name,text:dec.decode(data)}));
      else if(method===8&&typeof DecompressionStream!=='undefined'){
        jobs.push(new Response(new Blob([data]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).text().then(function(t){return {name:name,text:t}}));
      }
    })(name,method,data);
  }
  return Promise.all(jobs);
}

/* ---------- what the book opens, checked right here: nothing is sent anywhere (shared by the web app and the plugin, Dec 24) ---------- */
/* Order numbers (Dec 24): turns away made-up ones, on the shape alone; no store lets us look an order up. Amazon and Audible are 3-7-7 digits, or D01-7-7 for digital orders.
   Other stores' shapes aren't known for sure, so those only have to not look invented. The same function is here (the web app and the plugin), in LYT Write (index.html) and in LYT Pass (lib/order.mjs): change all three together. */
function badOrder(v,ed){
  var s=String(v||'').trim().toUpperCase().replace(/[\u2010-\u2015\u2212]/g,'-').replace(/^(ORDER|NUMBER|NO\.|ID|[#:\s])+/,'').replace(/\s*-\s*/g,'-'), d=s.replace(/\D/g,''), plain=!/[A-Z]/.test(s.replace(/^(D\d\d-|R(?=\d))/,'')), up='01234567890123456789012345';
  function fake(x){ return x.length>3&&(/^(\d)\1+$/.test(x)||up.indexOf(x)>=0||up.indexOf(x.split('').reverse().join(''))>=0); }
  if(s.length<4||s.length>60||!d||/@/.test(s))return true;
  if(d==='9781668224915'&&ed==='ebook')return false;   /* a Readwise Books pre-order shows no order number, only the ebook's ISBN (Nick, Dec 25) */
  if(['9781668224908','9781668224915','1668224909'].indexOf(d)>=0||s==='B0HNJ9QVVC')return true;   /* the book's own numbers, not an order */
  if(plain&&fake(d))return true;
  if(/^D\d\d-/.test(s)||/^\d{3}-\d/.test(s)){ var m=/^(?:D\d\d|\d{3})-(\d{7})-?(\d{7})$/.exec(s); return !m||m[1]===m[2]||fake(m[1])||fake(m[2]); }
  return false;
}
var BAD_ORDER='Invalid order number. Please contact us at hello@linkingyourthinking.com for support.';
/* a LYT Pass: a signed list of someone's unlocks, checked with LYT Pass's public key */
var PASS_KEYS={'8b6004c0':{kty:'EC',crv:'P-256',x:'aGU5SYQOv8Mak7IZaEliXhKXEp9RC1kyRpmhdRslxT8',y:'51VHMbKQFoyHmS4h3w_YcF42IMRIaMDe5TDjAZFSURg'}};
function unb64(s){ return Uint8Array.from(atob(s.replace(/-/g,'+').replace(/_/g,'/')),function(x){ return x.charCodeAt(0); }); }
async function readPass(p){ var a=p.split('.'), dec=new TextDecoder(), key=PASS_KEYS[JSON.parse(dec.decode(unb64(a[0]))).kid]; if(a.length!==3||!key)return null;
  var k=await crypto.subtle.importKey('jwk',key,{name:'ECDSA',namedCurve:'P-256'},false,['verify']);
  if(!await crypto.subtle.verify({name:'ECDSA',hash:'SHA-256'},k,unb64(a[2]),new TextEncoder().encode(a[0]+'.'+a[1])))return null;
  var b=JSON.parse(dec.decode(unb64(a[1]))); return b.iss==='lytpass.com'&&Array.isArray(b.unlocks)?b:null; }
