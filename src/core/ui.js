var effSugClose=null;
/* ---------- Where you've lived, across the years (Nov 30): every day of every year as a thin stripe (like MOTI's Life in weeks,
   in days), or each year's share as one bar. Colors are the Places colors ---------- */
function openPlacesLife(){ setView('lived'); }
/* Where you've lived as a view of its own (Nov 30), from the Advanced menu */
function renderLived(){ var root=$('year'); root.textContent=''; root.className='year livedv'; var mode=S.set.lifeMode||'days', ev=whereEvents();
  var hd=el('div','plhd'); hd.appendChild(el('h2','','Where you’ve lived')); var sw=el('div','segrow');
  [['days','Every day'],['share','Share per year']].forEach(function(o){ var b=el('button',mode===o[0]?'on':'',o[1]); b.onclick=function(){ S.set.lifeMode=o[0]; save(); renderYear(); }; sw.appendChild(b); });
  hd.appendChild(sw); var bk=el('button','plback'); bk.replaceChildren(svgEl(chev('l')),el('span','','Calendar')); bk.onclick=function(){ setView('year'); }; hd.appendChild(bk); root.appendChild(hd);
  if(!ev.length){ root.appendChild(el('div','small','No flights or Location notes yet. Add Location notes, or flights in a Travel category, and where you’ve lived appears here.')); return; }
  livedBody(root,mode); }
function livedBody(box,mode){ var ev=whereEvents(), off=S.set.livedOff||[];   /* places clicked off in the legend: left out, the rest fill the bar */
  var y0=+ev[0].d.slice(0,4), y1=Math.max(new Date().getFullYear(),+ev[ev.length-1].d.slice(0,4)), order=placeOrder(), keys=placeKeys(order), col=function(p){ return p?placeBar(keys[p]):'transparent'; };
  var years=[]; for(var y=y0;y<=y1;y++)years.push({y:y,days:whereDays(y)});
  var body=el('div','plbody'); box.appendChild(body);
  var tally={}; years.forEach(function(Y0){ Y0.t={}; Y0.off=0; Y0.days.forEach(function(d){ if(d.place){ tally[d.place]=(tally[d.place]||0)+1; if(off.indexOf(d.place)>=0){ Y0.off++; return; } Y0.t[d.place]=(Y0.t[d.place]||0)+1; } }); });
  order=order.slice().sort(function(a,b){ return (tally[b]||0)-(tally[a]||0)||a.localeCompare(b); });   /* by days spent, most first (Nick, Nov 30: the old order by flights 'breaks apart') */
  if(mode==='days'){
    var LW=44, avail=Math.max(600,(box.clientWidth||1000)-LW-12), CW=avail/366, RH=18,   /* the same row height in both modes (Nov 30) */ cv=activeDocument.createElement('canvas'), W=LW+Math.ceil(366*CW)+8, H=22+years.length*RH, dpr=window.devicePixelRatio||1;
    cv.width=W*dpr; cv.height=H*dpr; cv.style.width=W+'px'; cv.style.height=H+'px'; var c=cv.getContext('2d'); c.scale(dpr,dpr);
    var cs=getComputedStyle(box); c.font='600 11px '+cs.fontFamily; c.fillStyle=cs.color;
    MN.forEach(function(m,i){ var d=Math.round((Date.UTC(2001,i,1)-Date.UTC(2001,0,1))/864e5); c.fillText(m,LW+d*CW,12); });
    years.forEach(function(Y0,r){ var top=20+r*RH; c.fillStyle=cs.color; c.fillText(String(Y0.y),2,top+12);
      var gr={}; Y0.days.forEach(function(d,i){ if(!d.place||off.indexOf(d.place)>=0)return; if(!gr[d.place]){ var g=c.createLinearGradient(0,top,0,top+RH-4); placeStops(keys[d.place]).forEach(function(st){ g.addColorStop(st[1],st[0]); }); gr[d.place]=g; } c.fillStyle=gr[d.place]; c.fillRect(Math.floor(LW+i*CW),top,Math.ceil(CW),RH-4); }); });
    var tip=el('div','pltip'); tip.hidden=true; var wrap=el('div','plcv'); wrap.appendChild(cv); wrap.appendChild(tip); body.appendChild(wrap);
    cv.onmousemove=function(e){ var r=cv.getBoundingClientRect(), xi=Math.floor((e.clientX-r.left-LW)/CW), yi=Math.floor((e.clientY-r.top-20)/RH), Y0=years[yi], d=Y0&&Y0.days[xi];
      if(!d){ tip.hidden=true; return; } tip.hidden=false; tip.textContent=nice(d.day)+' · '+(d.place||'unknown'); tip.style.left=Math.min(e.clientX+12,innerWidth-tip.offsetWidth-8)+'px'; tip.style.top=(e.clientY+28+tip.offsetHeight>innerHeight?e.clientY-tip.offsetHeight-10:e.clientY+16)+'px'; };   /* fixed, so it never adds scroll bars (Nov 30) */
    cv.onmouseleave=function(){ tip.hidden=true; };
    cv.__place=function(e){ var r=cv.getBoundingClientRect(), xi=Math.floor((e.clientX-r.left-LW)/CW), yi=Math.floor((e.clientY-r.top-20)/RH), Y0=years[yi], d=Y0&&Y0.days[xi]; return d&&d.place; };
  } else {
    years.forEach(function(Y0){ var row=el('div','plrow'); row.appendChild(el('span','num ply',String(Y0.y))); var bar=el('div','plbar'), tot=Y0.days.length-Y0.off, known=0; Object.keys(Y0.t).forEach(function(p){ known+=Y0.t[p]; });
      /* the bar is the whole year: days no note covers show as an empty stretch first, so a year with little data reads as one (Nov 30: 2004) */
      if(known<tot){ var nd=el('span','plseg plnone'), npc=(tot-known)/tot*100; nd.style.width=npc+'%'; nd.dataset.air=Y0.y+': no data for '+(tot-known)+' days'; if(npc>=9)nd.textContent='no data'; bar.appendChild(nd); }
      order.filter(function(p){ return Y0.t[p]; }).forEach(function(p){ var pc=Y0.t[p]/tot*100, seg=el('span','plseg'); seg.dataset.place=p; seg.dataset.air=p+(airportName(p)?' \u00b7 '+airportName(p):'')+' \u00b7 '+Y0.y+': '+Y0.t[p]+(Y0.t[p]===1?' day':' days')+' \u00b7 '+Math.round(pc)+'%'; seg.style.width=pc+'%'; seg.style.background=col(p);
        seg.title=p+' · '+Y0.t[p]+' days · '+Math.round(pc)+'%'; if(pc>=9)seg.textContent=p+' '+Math.round(pc)+'%'; bar.appendChild(seg); });
      if(!known)bar.classList.add('none'); row.appendChild(bar); body.appendChild(row); });
  }
  /* every place here is right-clickable (and clickable) for its color, as in the calendar's legend (Nov 30) */
  var lg=el('div','plleg'), items={}; order.filter(function(p){ return tally[p]; }).forEach(function(p){ var it=el('button','pli'); it.dataset.place=p; var s2=el('span','psw'); s2.style.background=col(p); it.appendChild(s2); it.appendChild(activeDocument.createTextNode(p+' · '+tally[p]+' d'));
    if(off.indexOf(p)>=0)it.classList.add('off'); it.dataset.air=p+(airportName(p)?' \u00b7 '+airportName(p):'')+' \u00b7 '+tally[p]+' days in all'; it.setAttribute('aria-description','Click to leave out or bring back; right-click for its color');
    it.onclick=function(e){ e.stopPropagation(); var L=S.set.livedOff=S.set.livedOff||[], i=L.indexOf(p); if(i>=0)L.splice(i,1); else L.push(p); save(); renderYear(); };
    it.oncontextmenu=function(e){ e.preventDefault(); e.stopPropagation(); placePick(it,p,keys[p]); }; items[p]=it; lg.appendChild(it); });
  box.appendChild(lg);
  var pickAt=function(p,e){ if(!p||!items[p])return; e.preventDefault(); e.stopPropagation(); placePick(items[p],p,keys[p]); items[p].scrollIntoView({block:'nearest'}); };
  /* hover a place, in a bar or the legend, and it lights up in both (Nov 30) */
  var hl=function(p){ box.classList.toggle('plhl',!!p); [].forEach.call(box.querySelectorAll('[data-place]'),function(x){ x.classList.toggle('lit',x.dataset.place===p); }); };
  box.onmouseover=function(e){ var t=e.target.closest&&e.target.closest('[data-place]'); hl(t?t.dataset.place:null); }; box.onmouseleave=function(){ hl(null); };
  body.oncontextmenu=function(e){ var sg=e.target.closest('.plseg'); if(sg){ pickAt(sg.dataset.place,e); return; } var cv=e.target.closest('canvas'); if(cv&&cv.__place)pickAt(cv.__place(e),e); }; }
/* the Advanced menu: views beyond the calendar and Life Trends */

/* ---------- Print (Nov 30): the year on one landscape page to write on, in color or in black and white.
   The look follows the Linking Your Thinking cover: the same gradient circles, squares and triangles, joined by
   thin black lines, some running off the page. In black and white every shape is white with a black outline.
   The year is drawn whole (12 rows) into a hidden frame with print styles, scaled to fit, and printed from there,
   so it works the same in the web app and in Obsidian ---------- */
function esc(t){ return String(t==null?'':t).replace(/[&<>"]/g,function(c){ return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]; }); }
function coverArt(bw,W,H){ var G=function(k){ return GRAD[k]; }, id=0, defs='', out='';
  function grad(c0,c1,x1,y1,x2,y2){ id++; defs+='<linearGradient id="pg'+id+'" x1="'+x1+'" y1="'+y1+'" x2="'+x2+'" y2="'+y2+'"><stop offset="0" stop-color="'+c0+'"/><stop offset="1" stop-color="'+c1+'"/></linearGradient>'; return 'url(#pg'+id+')'; }
  function paint(c0,c1,x1,y1,x2,y2){ return bw?'fill="#fff" stroke="#1f1d1e" stroke-width="1.4"':'fill="'+grad(c0,c1,x1,y1,x2,y2)+'"'; }
  var L='fill="none" stroke="#1f1d1e" stroke-width=".7"';
  /* small, in the corners, so the calendar leads (Nick, Nov 30: the first pass said the shapes mattered more than the calendar) */
  /* The header is an event span (Nick, Dec 18, M4 on the mockups canvas): it starts on the app's own mark (blue circle, orange square),
     with the name right after it like an event's label, the year centred on the line by itself, and the line ending in a green arrow. */
  var hy=22, e0=14, e1=W-14, gp=15, r=6;
  out+='<path d="M'+(e0+gp)+','+hy+' L'+(e1-r)+','+hy+'" '+L+'/>';
  out+='<circle cx="'+e0+'" cy="'+hy+'" r="'+r+'" '+paint('#6c2f90','#13b6e3',1,0,0,1)+'/>';
  out+='<rect x="'+(e0+gp-r)+'" y="'+(hy-r)+'" width="'+(2*r)+'" height="'+(2*r)+'" '+paint('#ed3982','#ffcf34',0,1,1,0)+'/>';
  out+='<polygon points="'+(e1+r+1)+','+hy+' '+(e1-r)+','+(hy-r-1)+' '+(e1-r)+','+(hy+r+1)+'" '+paint('#03ae4b','#7cd2f6',0,0,1,0)+'/>';
  var y=H-14; out+='<path d="M4,'+y+' L10,'+y+'" '+L+'/>';
  out+='<circle cx="16" cy="'+y+'" r="6" '+paint('#03ae4b','#7cd2f6',1,1,0,0)+'/>';
  out+='<circle cx="28" cy="'+y+'" r="6" '+paint('#ed3982','#ffcf34',1,0,0,1)+'/>';
  out+='<path d="M'+(W-20)+','+(y-2)+' C'+(W-12)+','+(y-1)+' '+(W-8)+','+(y+2)+' '+(W-6)+','+(y+8)+'" '+L+'/>';
  out+='<polygon points="'+(W-20)+','+(y-9)+' '+(W-20)+','+(y+5)+' '+(W-32)+','+(y-2)+'" '+paint('#13b6e3','#6c2f90',1,0,0,0)+'/>';
  return '<svg class="pr-cover" width="'+W+'" height="'+H+'" viewBox="0 0 '+W+' '+H+'" aria-hidden="true"><defs>'+defs+'</defs>'+out+'</svg>'; }
/* the calendar's own styles for the print frame. In Obsidian only ours: the app's own styles, copied into a bare page, left the preview blank (Nov 30, and again Dec 28 when this waited for a second stylesheet that no longer exists) */
function printCss(){ var all=[].slice.call(activeDocument.querySelectorAll('style,link[rel="stylesheet"]'));
  if(PF.root===activeDocument.body)return all.map(function(x){ return x.outerHTML; }).join('');
  var ours=all.filter(function(x){ return (x.tagName==='STYLE'&&x.textContent.indexOf('.lytlc')>=0)||(x.tagName==='LINK'&&/lyt-linear-calendar/.test(x.href||'')); });
  return (ours.length?ours:all).map(function(x){ return x.outerHTML; }).join(''); }
/* PDF viewers (macOS Preview and Quick Look) draw a thin gradient line as its first color only (Nick, Dec 18: blue spans came out purple).
   On paper each colored span line is cut into short solid slices that step through its colors, so every viewer shows the same thing. */
function sliceLines(root){ var hex=function(h){ h=h.replace('#',''); if(h.length===3)h=h.replace(/./g,'$&$&'); return [0,2,4].map(function(i){ return parseInt(h.substr(i,2),16); }); };
  [].forEach.call(root.querySelectorAll('.seg[style*="--lc"]'),function(sg){ var g=sg.style.getPropertyValue('--lc')||'', st=[], re=/#([0-9a-f]{3,6})\b(?:\s+([\d.]+)%)?/gi, m;
    while((m=re.exec(g)))st.push([hex(m[1]),m[2]!=null?+m[2]/100:null]); if(st.length<2)return;
    st.forEach(function(x,i){ if(x[1]==null)x[1]=i/(st.length-1); });
    var at=function(t){ for(var i=1;i<st.length;i++)if(t<=st[i][1]||i===st.length-1){ var a=st[i-1],b=st[i],k=b[1]>a[1]?Math.min(1,Math.max(0,(t-a[1])/(b[1]-a[1]))):0; return 'rgb('+a[0].map(function(v,j){ return Math.round(v+(b[0][j]-v)*k); }).join(',')+')'; } };
    [].forEach.call(sg.querySelectorAll('.bar i'),function(ln){ var N=24, w=''; ln.classList.add('lc-sliced'); var bs=[];
      for(var k=0;k<N;k++){ var b=ln.ownerDocument.createElement('b'); b.style.background=at((k+.5)/N); bs.push(b); } ln.replaceChildren.apply(ln,bs); }); }); }
/* The same viewers draw a small gradient mark as its first color too (Nick, Dec 18: blue dots came out purple). So on paper each event's mark,
   and its ring, keep their gradient built from thin solid bands cut to the mark's shape: no gradient left for a viewer to misdraw. */
var BANDS=10;
function bandColor(st,t){ var h=function(c){ c=c.replace('#',''); if(c.length===3)c=c.replace(/./g,'$&$&'); return [0,2,4].map(function(j){ return parseInt(c.substr(j,2),16); }); };
  t=Math.max(0,Math.min(1,t)); var i=1; while(i<st.length-1&&st[i][1]<t)i++; var A=st[i-1]||st[0], B=st[i]||A, k=B[1]>A[1]?Math.max(0,Math.min(1,(t-A[1])/(B[1]-A[1]))):0, x=h(A[0]), y=h(B[0]);
  return 'rgb('+x.map(function(v,j){ return Math.round(v+(y[j]-v)*k); }).join(',')+')'; }
/* bands along the axis p1→p2 (in a 100×100 box), padded past both ends with the end colors */
function bandRects(st,x1,y1,x2,y2,NS){ var dx=x2-x1, dy=y2-y1, L=Math.sqrt(dx*dx+dy*dy)||1, a=Math.atan2(dy,dx)*180/Math.PI, out='<g transform="translate('+x1+' '+y1+') rotate('+a+')">';
  out+='<rect x="-400" y="-400" width="400" height="800" fill="'+bandColor(st,0)+'"/><rect x="'+L+'" y="-400" width="400" height="800" fill="'+bandColor(st,1)+'"/>';
  for(var k=0;k<BANDS;k++)out+='<rect x="'+(k*L/BANDS-1)+'" y="-400" width="'+(L/BANDS+2)+'" height="800" fill="'+bandColor(st,(k+.5)/BANDS)+'"/>';
  return out+'</g>'; }
var bandSeq=0;
function bandMarks(root){ var defs=activeDocument.getElementById('lc-mkdefs'), NS='http://www.w3.org/2000/svg'; if(!defs)return;
  [].forEach.call(root.querySelectorAll('.seg svg, .sch svg, .cellmark svg'),function(sv){ [].forEach.call(sv.querySelectorAll('[fill^="url(#"]'),function(e){
    var m=/url\(#([^)]+)\)/.exec(e.getAttribute('fill')), g=m&&defs.querySelector('[id="'+m[1]+'"]'); if(!g)return;
    var st=[].map.call(g.querySelectorAll('stop'),function(x){ return [x.getAttribute('stop-color')||'#000',+(x.getAttribute('offset')||0)]; }); if(!st.length)return;
    var num=function(k,d){ var v=g.getAttribute(k); return v==null?d:parseFloat(v)*(/%/.test(v)?1:100); }, x1=num('x1',0), y1=num('y1',0), x2=num('x2',100), y2=num('y2',0);
    var id='lcb'+(++bandSeq), cp=activeDocument.createElementNS(NS,'clipPath'); cp.setAttribute('id',id); cp.appendChild(e.cloneNode(false)); cp.firstChild.removeAttribute('fill'); cp.firstChild.removeAttribute('class');
    var gg=activeDocument.createElementNS(NS,'g'); gg.setAttribute('clip-path','url(#'+id+')'); svgKids(gg,bandRects(st,x1,y1,x2,y2));
    var dd=sv.querySelector('defs')||sv.insertBefore(activeDocument.createElementNS(NS,'defs'),sv.firstChild); dd.appendChild(cp); e.parentNode.insertBefore(gg,e); e.setAttribute('fill','none'); }); });
  /* rings (special calendars): the ring's gradient as banded artwork under the white center */
  [].forEach.call(root.querySelectorAll('.seg[style*="--ring"]'),function(sg){ var g=sg.style.getPropertyValue('--ring')||'', st=[], re=/#([0-9a-f]{3,6})\b(?:\s+([\d.]+)%)?/gi, mm, an=/(-?[\d.]+)deg/.exec(g), A=an?+an[1]:180;
    while((mm=re.exec(g)))st.push(['#'+mm[1],mm[2]!=null?+mm[2]/100:null]); if(st.length<2)return; st.forEach(function(x,i){ if(x[1]==null)x[1]=i/(st.length-1); });
    var r=(A-90)*Math.PI/180, cx=50, cy=50, ux=Math.cos(r)*50, uy=Math.sin(r)*50;   /* CSS angles: 0deg points up, 90deg right */
    var svg='<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" preserveAspectRatio="none">'+bandRects(st,cx-ux,cy-uy,cx+ux,cy+uy)+'</svg>';
    sg.style.setProperty('--ring','url("data:image/svg+xml,'+encodeURIComponent(svg)+'")'); }); }
/* the sheet as a page of its own; o: {bw, blank, shapes, year, paper} */
/* paper: the sheet in pixels at 96 to the inch, inside 8mm margins, and how much larger it is drawn. 11 x 17 is wider for its height than Letter, so its days are wider;
   A3 is A4 at 141%, the same page exactly, so it has no layout of its own, only a line that says so (Dec 27) */
/* the vertical layout is on offer where the vertical view is */
function canVert(){ return (bonusOn()||!!S.set.vert)&&!(typeof SP!=='undefined'&&SP); }
var PAPERS={letter:{size:'letter landscape',W:990,H:730,z:1},tabloid:{size:'17in 11in',W:1200,H:746,z:1.3},a4:{size:'A4 landscape',W:1050,H:715,z:1},
  /* posters (Dec 28): the sizes office stores print, wide side across */
  p16:{size:'20in 16in',W:1004,H:796,z:1.85,poster:1},p18:{size:'24in 18in',W:1019,H:757,z:2.2,poster:1},p24:{size:'36in 24in',W:1170,H:773,z:2.9,poster:1}};
function printDoc(o){ var bw=!!o.bw, V=!!o.vert&&canVert(), PV=PAPERS[o.paper]||PAPERS.letter;
  var keep={hid:S.hidden,ghost:S.set.ghost,some:S.set.someMin,sy:PF.sy(),y:Y,scroll:S.set.scroll,half:S.set.half,places:S.set.places,view:S.set.view,year:S.year,cond:S.set.condensed}, y=o.year;
  S.set.scroll=false; S.set.half=false; S.set.places=false; S.set.view='year'; S.set.condensed=false; S.year=y; Y=y; if(o.someMin!=null)S.set.someMin=o.someMin; if(o.hidden){ S.hidden=o.hidden; S.set.ghost=false; }
  var html; try{ PRINTSKIP={}; (o.skip||[]).forEach(function(id){ PRINTSKIP[id]=1; }); PRINTING=true; PAPERV=V?{w:PV.W,h:PV.H-74,ts:o.ts||1,blank:!!o.blank}:null; renderYear(); PRINTING=false; PAPERV=null; PRINTSKIP=null; var cl=$('year').cloneNode(true); sliceLines(cl); bandMarks(cl); if(o.blank)[].forEach.call(cl.querySelectorAll('.seg,.cellmark,.sch,.trace,.ghost,.smore'),function(x){ x.remove(); }); var ts=o.ts||1; if(ts!==1&&!o.blank&&!V)[].forEach.call(cl.querySelectorAll('.mrow'),function(r,i){ var k=0; r.style.gridTemplateRows=(r.style.gridTemplateRows||'').replace(/([\d.]+)px/g,function(m,n){ var f=k++===0?1+(ts-1)*.5:ts; return Math.round(n*f)+'px'; }); });   /* rows grow with the text, so names never run into the day numbers */ html=cl.outerHTML; }
  finally{ PRINTING=false; PAPERV=null; S.hidden=keep.hid; S.set.ghost=keep.ghost; S.set.someMin=keep.some; S.set.scroll=keep.scroll; S.set.half=keep.half; S.set.places=keep.places; S.set.view=keep.view; S.set.condensed=keep.cond; S.year=keep.year; Y=keep.y; holdScroll=Date.now()+600; renderYear(); PF.scroller.scrollTo(0,keep.sy); }
  var PA=PAPERS[o.paper]||PAPERS.letter, W=PA.W, H=PA.H, css=printCss();
  var defs=activeDocument.getElementById('lc-mkdefs'), root=PF.root, te=PF.themeEl;
  var hid=o.hidden||S.hidden, legend=o.blank?'':S.cats.filter(function(c){ return hid.indexOf(c.id)<0&&!c.more; }).map(function(c){ return '<span class="pr-li">'+mk(c.mark).outerHTML+esc(c.name)+'</span>'; }).join('');
  var P='@page{size:'+PA.size+';margin:8mm}'+(PA.z!==1?'.pr-sheet{transform:scale('+PA.z+');transform-origin:0 0}':'')+'.bar i.lc-sliced{background:none!important;display:flex}.bar i.lc-sliced>b{flex:1 1 0;height:100%}html,body{margin:0;padding:0;background:#fff!important;-webkit-print-color-adjust:exact;print-color-adjust:exact;overflow:visible!important;height:auto!important}'+
    '.pr-sheet{position:relative;width:'+W+'px;height:'+H+'px;overflow:hidden;background:#fff;color:#1f1d1e;--bg:#fff!important;--ink:#1f1d1e!important;--title:#1f1d1e!important;--muted:#6b6b6b!important;--faint:#9a9a9a!important;--line:#dedede!important;--edge:#cfcfcf!important;--band:#f6f6f6!important;--weekend:'+(bw?'#f3f3f3':'#f6f5f8')+'!important;--sel:transparent!important}'+
    '.pr-cover{position:absolute;left:0;top:0;pointer-events:none}'+
    '.pr-head{position:absolute;left:0;right:0;top:0;height:44px;pointer-events:none}.pr-head>*{position:absolute;top:22px;background:#fff;line-height:1;white-space:nowrap}'+
    '.pr-head b{left:50%;transform:translate(-50%,-50%);padding:0 10px;font-size:24px;font-weight:800;letter-spacing:-.01em}.pr-head span{left:35px;transform:translateY(-50%);padding:0 8px;font-size:13px;font-weight:700;color:#1f1d1e}'+
    '.pr-body{position:absolute;left:0;right:0;top:44px;bottom:30px}.pr-body .year{min-width:0!important;width:100%;transform-origin:0 0}'+
    '.pr-foot{position:absolute;left:42px;bottom:7px;display:flex;align-items:center;gap:14px;font-size:10px;color:#555}.pr-foot b{font-size:11px;font-weight:800;color:#1f1d1e;margin-right:4px}'+
    '.pr-foot .pr-li{display:inline-flex;align-items:center;gap:5px}.pr-foot .mk{width:10px;height:10px}'+
    '.pr-sheet .some .add,.pr-sheet .sfold .sar,.pr-sheet .yfold,.pr-sheet .plegend{display:none!important}.pr-sheet .sfold{pointer-events:none}'+
    '.pr-sheet .year,.pr-sheet .pr-body,.pr-sheet main{overflow:hidden!important;scrollbar-width:none}.pr-sheet ::-webkit-scrollbar{display:none}.pr-sheet .seg.old{opacity:1!important}.pr-sheet .day.today{background:transparent!important;font-weight:inherit}.pr-sheet .day.today .num{box-shadow:none!important;padding:0;margin:0}'+
    '.pr-sheet .day{font-size:calc(12px*(1 + (var(--ts,1) - 1)*.5))!important}.pr-sheet .mname{font-size:calc(15px*var(--ts,1))!important}.pr-sheet .seg .lab,.pr-sheet .sch span:last-child{font-size:calc(13px*var(--ts,1))!important}.pr-sheet .lab.route{font-size:calc(11px*var(--ts,1))!important}.pr-sheet .etag{font-size:calc(9.5px*var(--ts,1))!important}'+
    '.pr-sheet.blank .pr-body .year:not(.vert){height:100%;display:flex;flex-direction:column}.pr-sheet.blank .mrow:not(.vm){flex:1 1 0;min-height:0!important;grid-template-rows:20px 1fr!important}.pr-sheet .day.nil{background:#f1f1f1!important;background-image:none!important}.pr-sheet .year.wk .day.nil{background:none!important}.pr-sheet .seg,.pr-sheet .sch,.pr-sheet .cellmark{cursor:default}.pr-sheet .mrow:not(.vm){min-height:46px}'+
    (V?'.pr-sheet .year.vert .vday .seg .lab,.pr-sheet .year.vert .sch span:last-child{font-size:var(--vfs)!important}.pr-sheet .year.vert .vm .day{font-size:calc(var(--vfs)*.95)!important}.pr-sheet .year.vert .mname{font-size:14px!important;padding-top:4px}.pr-sheet .vgut .sfold,.pr-sheet .year.nosome .some{display:none!important}.pr-sheet .vgut .hwe{color:#1f1d1e}.pr-sheet .year.vert .some.mini{min-height:0;padding:4px}.pr-sheet .year.vert .vs .bar i.lc-sliced{flex-direction:column}.pr-sheet .year.vert .vs .bar i.lc-sliced>b{width:100%;height:auto}.pr-sheet .vyear{border-bottom-color:var(--line)}.pr-sheet .year.vert .mk{width:9px;height:9px}.pr-sheet .year.vert .vday .seg{gap:2px;padding-left:1px}.pr-sheet .year.vert .vday .seg .mk{margin-top:calc((var(--vday) - 9px)/2)}.pr-sheet .year.vert .vs .bar{padding-top:calc((var(--vday) - 9px)/2);padding-bottom:calc((var(--vday) - 9px)/2)}.pr-sheet .year.vert .vs.cont .bar{padding-top:0}.pr-sheet .year.vert .vs:not(.tail) .bar{padding-bottom:0}.pr-sheet .year.vert .vm .day{padding-left:3px}.pr-sheet .year.vert .day.lbspot{box-shadow:none!important;animation:none}.pr-sheet .year.vert .lbday .lbbook{display:none}.pr-sheet .year.vert .lbday .lblab{left:18px}.pr-sheet .year.vert .lbday .lbtag{font-size:calc(var(--vfs)*.78);letter-spacing:0}.pr-foot .mk.t{rotate:180deg}':'')+
    (o.thick?'.pr-sheet .seg:not(.vs) .bar i{height:4px!important;border-radius:2px}.pr-sheet .year.vert .vs .bar i{width:4px;border-radius:2px}':'')+(o.someMin!==false?'.pr-sheet .year:not(.wk)>.heads{display:none!important}':'')+(bw?'.pr-sheet .day.lbspot{filter:grayscale(1)}.pr-sheet .mk .mkshape,.pr-sheet .mk .mkcap{fill:#fff!important;stroke:#1f1d1e!important;stroke-width:1.3px!important;vector-effect:non-scaling-stroke}.pr-sheet .mk .mkx,.pr-sheet .mk .mko{fill:none!important}.pr-sheet .etag{color:#1f1d1e!important;border-color:#1f1d1e!important;background:#fff!important}.pr-sheet *{text-shadow:none!important}.pr-sheet .seg .bar i,.pr-sheet .seg .bar i b{background:#1f1d1e!important}':'');   /* black and white reaches the span lines too (Nick, Dec 18) */
  return {css:css,P:P,W:Math.round(W*PA.z),H:Math.round(H*PA.z),z:PA.z,y:y,bw:bw,defs:defs?defs.outerHTML:'',body:'<div class="pr-sheet'+(bw?' bw':'')+(o.blank?' blank':'')+'" style="--ts:'+(o.ts||1)+'">'+(o.shapes===false?'':coverArt(bw,W,H))+'<div class="pr-head"><b>'+y+'</b><span>LYT Linear Calendar</span></div><div class="pr-body">'+html+'</div><div class="pr-foot">'+(o.shapes===false?'':'')+'<b>Linking Your Thinking</b>'+legend+'</div></div>'}; }
/* In Obsidian (Nick, Dec 18): printing the app's own window put the window's color (a theme's colorful frame) in the page margins, and no CSS reaches that.
   So the finished preview is saved as a page of its own and opened in the web browser, which prints it on plain white. Falls back to the window if it can't. */
function printInBrowser(f,O){ try{ if(typeof require!=='function'||PF.desktop===false)return false;   /* the desktop app only (PF.desktop from the plugin); phones fall back to printing in a window */ var fs=require('fs'), os=require('os'), path=require('path'), sh=require('electron').shell; if(!fs||!sh||!sh.openPath)return false;
  var d=f.contentDocument; if(!d)return false; var y=O.year||Y, fp=path.join(os.tmpdir(),y+' LYT Linear Calendar.html');
  var html='<!doctype html>'+d.documentElement.outerHTML.replace('</body>','<style>html,body{background:#fff!important}</style><script>window.addEventListener("load",function(){ window.setTimeout(function(){ window.print(); },500); });</scr'+'ipt></body>');
  fs.writeFileSync(fp,html,'utf8'); sh.openPath(fp); toast('Opening it in your browser to print'); return true; }catch(e){ return false; } }
/* fill a frame with the sheet, in the page's own styles and theme */
function escA(v){ return String(v).replace(/&/g,'&amp;').replace(/"/g,'&quot;').replace(/</g,'&lt;'); }
function fillFrame(f,D){ var d=f.contentDocument, root=PF.root, te=PF.themeEl, inner=root!==activeDocument.body;
  /* the whole sheet goes in with the page itself (Dec 23: no HTML inserted into an element afterwards, per Obsidian's review) */
  var hs=inner?'<div class="'+escA(root.className)+' lc-prhost" style="'+escA(root.getAttribute('style')||'')+'">':'', he=inner?'</div>':'';
  d.open(); d.write('<!doctype html><html><head><meta charset="utf-8"><title>'+D.y+' LYT Linear Calendar</title>'+D.css+'<style>'+D.P+'.lc-prhost{overflow:visible!important;height:auto!important}</style></head><body class="'+escA(activeDocument.body.className)+'">'+(D.defs||'')+hs+D.body+he+'</body></html>'); d.close();
  [].forEach.call(activeDocument.documentElement.attributes,function(a){ if(a.name!=='style')d.documentElement.setAttribute(a.name,a.value); });
  if(te&&te!==activeDocument.documentElement&&te!==root&&te.getAttribute('style'))d.documentElement.setAttribute('style',te.getAttribute('style'));
  if(activeDocument.documentElement.getAttribute('style'))d.documentElement.setAttribute('style',activeDocument.documentElement.getAttribute('style'));
  var fit=function(){ var yr=d.querySelector('.pr-body .year'), pb=d.querySelector('.pr-body'); if(yr&&pb){ yr.style.transform=''; yr.style.width=''; var k=Math.min(1,pb.clientHeight/yr.scrollHeight,pb.clientWidth/yr.scrollWidth); if(k<1){ yr.style.transform='scale('+k+')'; yr.style.width=(100/k)+'%'; } } };
  d.addEventListener('keydown',function(e){ if(e.key==='Escape')closePrint(); });
  fit(); if(d.fonts&&d.fonts.ready)d.fonts.ready.then(fit); return d; }
/* Print opens a preview first (Nick, Nov 30: system print dialogs are lacking), with the choices beside it; Print hands the finished page to the system */
/* In Obsidian the desktop app prints through the browser (printInBrowser). Phones and tablets have no print of their own, so there Print says so. */
var prv=null;
function closePrint(){ if(prv){ prv.remove(); prv=null; save(); } }   /* keeps the choices for next time */
function openPrint(){ if(prv){ closePrint(); return; } var O=S.set.print||{}; O={hidden:S.hidden.slice(),ts:O.ts||1,someMin:O.someMin!=null?!!O.someMin:true,bw:!!O.bw,thick:O.tk2?!!O.thick:true,skip:(O.skip||[]).slice(),blank:!!O.blank,shapes:true,paper:O.paper||'letter',year:Y||S.year,vert:!!S.set.vert&&canVert()};   /* the page starts the way the calendar is */
  var v=el('div','prv'), box=el('div','prvbox'), stage=el('div','prvstage'), side=el('div','prvside'), f=activeDocument.createElement('iframe'); f.className='prvframe'; f.setAttribute('title','Print preview');
  stage.appendChild(f); box.appendChild(stage); box.appendChild(side); v.appendChild(box); PF.layer.appendChild(v); prv=v;
  v.onclick=function(e){ if(e.target===v)closePrint(); };
  var a3=el('div','prva3'); function a3Say(){ var P=PAPERS[O.paper]||{}; a3.hidden=O.paper!=='a4'&&!P.poster; a3.textContent=P.poster?'In the print window, choose Save as PDF. Then take the PDF to a print shop.':'For A3, save as a PDF and print it at 141%.'; } a3Say();
  function draw(){ try{ draw0(); }catch(e){ console.error(e); toast('Preview failed: '+(e&&e.message||e)); } }
  var smL=null; function smName(){ if(smL)smL.textContent=O.vert?'Sometime row':'Sometime column'; side.classList.toggle('vert',!!(O.vert&&canVert())); }
  function draw0(){ var D=printDoc(O); smName(); a3Say(); f.style.width=D.W+'px'; f.style.height=D.H+'px'; fillFrame(f,D);
    var k=Math.min((stage.clientWidth-24)/D.W,(stage.clientHeight-24)/D.H); f.style.transform='scale('+k+')'; f.style.margin=((stage.clientHeight-D.H*k)/2)+'px 0 0 '+((stage.clientWidth-D.W*k)/2)+'px';
    S.set.print={bw:O.bw,blank:O.blank,paper:O.paper,ts:O.ts,someMin:O.someMin,thick:O.thick,tk2:1,skip:O.skip.slice()}; tsShow();
    /* click an event in the preview to leave it off this print; it's listed beside, to bring back (Nick, Dec 18) */
    var fd=f.contentDocument; if(fd){ fd.addEventListener('click',function(e){ var t=e.target.closest&&e.target.closest('.seg[data-id],.sch[data-id]'); if(!t)return; e.preventDefault(); if(O.skip.indexOf(t.dataset.id)<0)O.skip.push(t.dataset.id); drawSkip(); draw(); });
      var cs=fd.createElement('style'); cs.textContent='.pr-sheet .seg[data-id],.pr-sheet .sch[data-id]{cursor:pointer}.pr-sheet .seg[data-id]:hover{outline:1.5px dashed #b33;outline-offset:1px}'; fd.head.appendChild(cs); } }
  function group(label,opts,key){ var g=el('div','prvg'); g.appendChild(el('div','l',label)); var r=el('div','segrow');
    opts.forEach(function(x){ var b=el('button',O[key]===x[0]?'on':'',x[1]); b.onclick=function(){ O[key]=x[0]; [].forEach.call(r.children,function(c){ c.classList.remove('on'); }); b.classList.add('on'); draw(); }; r.appendChild(b); }); g.appendChild(r); side.appendChild(g); }
  var hd=el('div','prvhd'); hd.appendChild(el('h2','','Print')); var x=closeBtn(); x.setAttribute('aria-label','Close'); x.onclick=closePrint; hd.appendChild(x); side.appendChild(hd);
  var yg=el('div','prvg'); yg.appendChild(el('div','l','Year')); var yr=el('div','prvyr'), yp=el('button',''), yl=el('span','num',O.year), yn=el('button',''); yp.replaceChildren(svgEl(chev('l'))); yn.replaceChildren(svgEl(chev('r')));
  yp.onclick=function(){ O.year--; yl.textContent=O.year; draw(); }; yn.onclick=function(){ O.year++; yl.textContent=O.year; draw(); }; yr.appendChild(yp); yr.appendChild(yl); yr.appendChild(yn); yg.appendChild(yr); side.appendChild(yg);
  if(canVert())group('Layout',[[false,'Horizontal'],[true,'Vertical']],'vert');
  group('Ink',[[false,'Color'],[true,'Black and white']],'bw');
  group('On the page',[[false,'My calendar'],[true,'Blank, to write on']],'blank');
  /* text size: 1x in the middle; the point sizes are what lands on paper, after the page is fitted */
  var tg=el('div','prvg'); tg.appendChild(el('div','l','Text size')); var tr=el('div','prvts'), rg=activeDocument.createElement('input'); rg.type='range'; rg.min='0.5'; rg.max='2'; rg.step='0.25'; rg.value=String(O.ts); rg.setAttribute('aria-label','Text size');
  var tv=el('span','prvtv'), tpt=el('div','small prvpt'); rg.oninput=function(){ O.ts=+rg.value; draw(); }; tr.appendChild(rg); tr.appendChild(tv); tg.appendChild(tr); tg.appendChild(tpt); side.appendChild(tg);
  function tsShow(){ tv.textContent=O.ts+'\u00d7'; var d=f.contentDocument; if(!d)return; var yr=d.querySelector('.pr-body .year'), m=(yr&&yr.style.transform.match(/scale\(([\d.]+)\)/)), k=(m?+m[1]:1)*(PAPERS[O.paper]||PAPERS.letter).z;
    var pt=function(sel){ var e=d.querySelector(sel); return e?Math.round(parseFloat(getComputedStyle(e).fontSize)*k*0.75*2)/2:null; }, a=pt('.pr-sheet .seg .lab:not(.route)')||pt('.pr-sheet .sch span:last-child'), b=pt('.pr-sheet .day');
    tpt.textContent=(a?'Names '+a+' pt \u00b7 ':'')+(b?'day numbers '+b+' pt':''); }
  /* the categories on the page: they start as the calendar shows them; fewer means roomier rows and larger text (Nov 30) */
  var cg=el('div','prvg'); cg.appendChild(el('div','l','Categories')); var cw=el('div','prvcats'); cg.appendChild(cw); side.appendChild(cg);
  function drawCats(){ cw.textContent=''; S.cats.forEach(function(k){ var off=O.hidden.indexOf(k.id)>=0, b=el('button','chip'+(off?' off':'')); b.appendChild(mk(k.mark)); b.appendChild(activeDocument.createTextNode(k.name));
    b.onclick=function(){ var i=O.hidden.indexOf(k.id); if(i>=0)O.hidden.splice(i,1); else O.hidden.push(k.id); drawCats(); draw(); }; cw.appendChild(b); }); }
  drawCats();
  var sk=el('div','prvg'); sk.appendChild(el('div','l','Left off this print')); var skw=el('div','prvcats'); sk.appendChild(skw); side.appendChild(sk);
  function drawSkip(){ skw.textContent=''; O.skip=O.skip.filter(function(id){ return S.notes.some(function(n){ return n.id===id; }); });
    if(!O.skip.length){ skw.appendChild(el('div','small','Click an event in the preview to leave it off the page.')); return; }
    O.skip.forEach(function(id){ var n=S.notes.filter(function(x){ return x.id===id; })[0]; var b=el('button','chip'); b.textContent=(n.hide===true?'Private event':ttl(n))+' \u2715';   /* private events stay private here too (Nick, Dec 18) */ b.title='Put it back on the page';
      b.onclick=function(){ O.skip.splice(O.skip.indexOf(id),1); drawSkip(); draw(); }; skw.appendChild(b); });
    if(O.skip.length>1){ var all=el('button','linkish','Put them all back'); all.onclick=function(){ O.skip=[]; drawSkip(); draw(); }; skw.appendChild(all); } }
  drawSkip();
  group('Span lines',[[true,'Thick'],[false,'Thin']],'thick');   /* the defaults come first (Nick, Dec 18) */
  group('Sometime column',[[true,'Folded'],[false,'Shown']],'someMin'); smL=side.lastChild.firstChild; smName();
  group('Paper',[['letter','Letter'],['tabloid','11 \u00d7 17'],['a4','A4']],'paper'); var pap=side.lastChild; group('Poster',[['p16','16 \u00d7 20'],['p18','18 \u00d7 24'],['p24','24 \u00d7 36']],'paper'); var pos=side.lastChild; pos.appendChild(a3);
  [pap,pos].forEach(function(g,i){ g.addEventListener('click',function(e){ if(e.target.closest('.segrow button'))[].forEach.call([pos,pap][i].querySelectorAll('.segrow button'),function(b){ b.classList.remove('on'); }); }); });   /* one size at a time, across both rows */
  var go=el('button','primary prvgo','Print'); go.onclick=function(){ try{ if(PF.root===activeDocument.body){ f.contentWindow.focus(); f.contentWindow.print(); } else if(!printInBrowser(f,O))toast('Printing works in the desktop app'); }catch(e){ toast('Printing is not available here'); } go.focus(); }; side.appendChild(go);
  side.appendChild(el('div','small',PF.root===activeDocument.body||typeof require!=='function'?'Print opens your system\u2019s print window.':'Print opens the page in your web browser, ready to print or save as a PDF.'));
  window.requestAnimationFrame(draw); }

/* ---------- undo and redo (Nov 30): every save is a step; quick runs of saves (typing a title) count as one.
   Changes that come from outside (the vault) become the new starting point, so undo never takes back what you did elsewhere ---------- */
var HIST={u:[],r:[],last:null,t:0,busy:false};
/* a step holds only what it changed: notes by id, and the categories and trends whole, each as [before, after] */
function histSnap(){ var m={}; S.notes.forEach(function(n){ m[n.id]=JSON.stringify(n); }); return {n:m,c:JSON.stringify(S.cats),t:JSON.stringify(S.trends||[])}; }
function histBase(){ HIST.last=histSnap(); }
function histDiff(a,b){ var d={n:{}}, k=0; Object.keys(a.n).concat(Object.keys(b.n)).forEach(function(id){ var x=a.n[id]||null, y=b.n[id]||null; if(x!==y&&!(id in d.n)){ d.n[id]=[x,y]; k++; } });
  if(a.c!==b.c){ d.c=[a.c,b.c]; k++; } if(a.t!==b.t){ d.t=[a.t,b.t]; k++; } return k?d:null; }
function histTrack(){ if(HIST.busy)return; var cur=histSnap(); if(!HIST.last){ HIST.last=cur; return; } var d=histDiff(HIST.last,cur); HIST.last=cur; if(!d)return;
  var now=Date.now(), top=HIST.u[HIST.u.length-1];
  if(top&&now-HIST.t<800){ Object.keys(d.n).forEach(function(id){ if(top.n[id])top.n[id][1]=d.n[id][1]; else top.n[id]=d.n[id]; }); if(d.c)top.c=top.c?[top.c[0],d.c[1]]:d.c; if(d.t)top.t=top.t?[top.t[0],d.t[1]]:d.t; }
  else { HIST.u.push(d); if(HIST.u.length>100)HIST.u.shift(); }
  HIST.r=[]; HIST.t=now; }
if(!save.__hist){ (function(){ var s0=save; save=function(){ histTrack(); return s0.apply(this,arguments); }; save.__hist=1; })(); }
function histGo(dir){ if(popEl)closePop(); histTrack(); var from=dir<0?HIST.u:HIST.r, to=dir<0?HIST.r:HIST.u;
  if(!from.length){ toast(dir<0?'Nothing to undo':'Nothing to redo'); return; }
  var st=from.pop(), w=dir<0?0:1; to.push(st);
  Object.keys(st.n).forEach(function(id){ var v=st.n[id][w], i=-1; S.notes.forEach(function(n,k){ if(n.id===id)i=k; });
    if(v==null){ if(i>=0)S.notes.splice(i,1); } else if(i>=0)S.notes[i]=JSON.parse(v); else S.notes.push(JSON.parse(v)); });
  if(st.c)S.cats=JSON.parse(st.c[w]); if(st.t)S.trends=JSON.parse(st.t[w]);
  HIST.t=0; HIST.busy=true; try{ save(); } finally{ HIST.busy=false; } HIST.last=histSnap();
  renderCats(); renderYear(); refreshPanel(); toast(dir<0?'Undone':'Redone'); }
   /* closes the effort suggestions; Escape takes it first */
/* LYT Linear Calendar: the shared interface (header, categories, pop-ups, cards, dragging, settings, Life Trends editing).
   GPL-3.0. Runs in the web app and in the Obsidian plugin. Each platform defines, before calling initUI():
   S (state), save(), EX (export options) and PF:
     PF.root     element holding the app (web: activeDocument.body)       PF.layer   where pop-ups and cards go
     PF.themeEl  element carrying the theme attributes and --hdr    PF.scroller / PF.scrollEl  what scrolls, and what fires 'scroll'
     PF.sy()     how far it has scrolled                             PF.signal  AbortSignal that removes every listener
     PF.active() whether keystrokes belong to the app                PF.canExport  whether "Export to Obsidian" shows
     PF.openExport(), PF.vh() (visible height), optional PF.openFile(id)/PF.hasFile(id), PF.folder() */
/* every listener goes through ON, so a platform can remove them all at once, and keys only count while the app is active */
function ON(t,type,fn,opt){ var o=typeof opt==='object'&&opt?opt:{capture:!!opt}; if(PF.signal)o.signal=PF.signal;
  var f=(type==='keydown'||type==='keyup')?function(e){ if(PF.active&&!PF.active())return; if(e.target&&e.target.closest&&e.target.closest('.lytlc-ed'))return; /* typing in the note's own editor is the editor's */ return fn.call(this,e); }:fn; t.addEventListener(type,f,o); }

/* Pop-up menu see-through: in Display since the Theme panel became the orb (Dec 8) */
function seeRow(box){
  var see=S.set.see==null?22:S.set.see;
  var sl=el('label','chk small');sl.classList.add('u-margin-top-10px');sl.htmlFor='f-see';
  var sv=el('span','num',see+'%');
  sl.appendChild(activeDocument.createTextNode('Pop-up menu see-through'));
  var rg=el('input');rg.type='range';rg.min=0;rg.max=100;rg.step=2;rg.value=see;rg.id='f-see';rg.classList.add('u-flex-1','u-padding-0','u-border-0','u-accent-color-var-accent');
  rg.style.setProperty('--v',see+'%');rg.oninput=function(){S.set.see=+rg.value;rg.style.setProperty('--v',rg.value+'%');sv.textContent=rg.value+'%';applySet();save();};
  sl.appendChild(rg);sl.appendChild(sv);box.appendChild(sl); }
/* Theme (Dec 8, from Maps of the Ideaverse): one orb in the header, the theme you're on; it opens the three themes, each with its name */
var THEMES=[['play','Play'],['paper','Soft Paper'],['dark','LYT Mode']];
var thpop=null;
function themeNow(){ return PF.themeName?PF.themeName(S.set.theme):(S.set.theme||'play'); }
function orbSync(){ var b=$('thOrb'); if(!b)return; var t=themeNow(), n=THEMES.filter(function(x){return x[0]===t})[0];
  b.dataset.th=t; b.setAttribute('aria-label','Theme: '+(n?n[1]:t)); b.title='Theme: '+(n?n[1]:t); }
function closeThemes(){ if(thpop){ thpop.remove(); thpop=null; var b=$('thOrb'); if(b){ b.setAttribute('aria-expanded','false'); b.classList.remove('on'); } } }
function openThemes(){
  if(thpop){ closeThemes(); return; }
  if($('setdd').classList.contains('open'))closeSettings();
  var b=$('thOrb'), r=b.getBoundingClientRect(), m=el('div','thpop'); m.setAttribute('role','dialog'); m.setAttribute('aria-label','Theme');
  m.dataset.lcTheme=themeNow();
  m.appendChild(el('div','pt','Theme'));
  var now=themeNow();
  THEMES.forEach(function(o){ var x=el('button','throw'+(o[0]===now?' on':'')); x.dataset.th=o[0]; x.setAttribute('aria-pressed',o[0]===now);
    var i=el('i'); i.setAttribute('aria-hidden','true'); x.appendChild(i); x.appendChild(el('span','thn',o[1]));
    x.onclick=function(){ S.set.theme=o[0]; save(); applySet(); closeThemes(); }; m.appendChild(x); });
  PF.layer.appendChild(m);
  m.style.top=Math.round(r.bottom+6)+'px'; m.style.left=Math.round(Math.max(8,r.right-m.offsetWidth))+'px';
  thpop=m; b.setAttribute('aria-expanded','true'); b.classList.add('on');
  var f=m.querySelector('.throw.on')||m.querySelector('.throw'); if(f)f.focus();
}
/* Repeat (Dec 10, for KA): copies weekly, every other week or monthly, up to a date. Each copy is its own event, so moving one leaves the rest put. */
var NTH=['first','second','third','fourth','last'], WD=['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'];
function nthOf(s){ var d=parse(s), k=Math.floor((d.getDate()-1)/7), last=addDays(s,7).slice(5,7)!==s.slice(5,7); return {k:last&&k>=3?4:k, wd:d.getDay()}; }
function nthIn(y,m,o){ var d=new Date(y,m,1), c=[]; while(d.getMonth()===m){ if(d.getDay()===o.wd)c.push(iso(d)); d.setDate(d.getDate()+1); } return o.k===4?c[c.length-1]:c[o.k]||null; }
function repeatDates(s,how,until){ var out=[], d=s, i=0;
  if(how==='w'||how==='2w'){ var st=how==='w'?7:14; for(d=addDays(s,st);d<=until&&i<400;d=addDays(d,st),i++)out.push(d); return out; }
  var y=+s.slice(0,4), m=+s.slice(5,7)-1, day=+s.slice(8,10), o=nthOf(s);
  for(i=1;i<200;i++){ var mm=m+i, yy=y+Math.floor(mm/12); mm%=12; var x;
    if(how==='md'){ var dd=new Date(yy,mm,day); if(dd.getMonth()!==mm)continue; x=iso(dd); } else x=nthIn(yy,mm,o);
    if(!x)continue; if(x>until)break; out.push(x); }
  return out; }
function repeatRow(p,n,btn){
  var old=p.querySelector('.reprow'); if(old){ old.remove(); return; }
  var r=el('div','reprow'), o=nthOf(n.start), sel=el('select'); sel.setAttribute('aria-label','How often');
  [['w','Every week'],['2w','Every other week'],['mn','Monthly, on the '+NTH[o.k]+' '+WD[o.wd]],['md','Monthly, on the '+(+n.start.slice(8,10))+ordinal(+n.start.slice(8,10))]].forEach(function(x){ var op=el('option','',x[1]); op.value=x[0]; sel.appendChild(op); });
  var un=el('input'); un.type='date'; un.value=n.start.slice(0,4)+'-12-31'; un.min=addDays(n.start,1); un.setAttribute('aria-label','Until');
  var cnt=el('span','small'), go=el('button','primary','Make repeats');
  function upd(){ var k=repeatDates(n.start,sel.value,un.value||n.start).length; cnt.textContent=k+(k===1?' copy':' copies'); go.disabled=!k; }
  sel.onchange=upd; un.oninput=upd;
  go.onclick=function(e){ e.stopPropagation(); var len=n.end?diff(n.start,n.end):0, ds=repeatDates(n.start,sel.value,un.value);
    ds.forEach(function(d){ var c=JSON.parse(JSON.stringify(n)); c.id=uid(); c.start=d; if(n.end)c.end=addDays(d,len); else delete c.end; c.series=n.id; S.notes.push(c); });
    save(); renderYear(); toast('Made '+ds.length+' '+(ds.length===1?'copy':'copies')+' of '+(n.title||'Untitled')); r.remove(); };
  r.appendChild(el('span','l','Repeat')); r.appendChild(sel); r.appendChild(el('span','small','until')); r.appendChild(un); r.appendChild(cnt); r.appendChild(go);
  var acts=p.querySelector('.row.acts'); p.insertBefore(r,acts); upd(); sel.focus(); }
function ordinal(d){ return (d%100>=11&&d%100<=13)?'th':(['th','st','nd','rd'][d%10]||'th'); }
/* ---------- apply settings ---------- */
function applySet(){
  var r=PF.themeEl;
  r.setAttribute('data-lc-theme',PF.themeName?PF.themeName(S.set.theme):S.set.theme);
  r.setAttribute('data-font','recursive');
  r.style.setProperty('--panel-op',(100-(S.set.see==null?22:S.set.see))+'%');
  orbSync();
}

/* More… (Nick, Dec 7: your choice, not a count): only the categories you tuck behind More… go there (Holidays starts there,
   to hint at what's possible); every other category stays in the row. A chip that's chosen in a note's card comes back out */
var moreOpen=false;
function catsOverflow(box,chips,keep){
  var rest=chips.filter(function(c){ var k=cat(c.dataset.cat); return k&&k.more&&!(keep&&keep(c)); });
  if(!rest.length) return;
  var vis=chips.filter(function(c){ return rest.indexOf(c)<0; });
  rest.sort(function(a,b){ return chips.indexOf(a)-chips.indexOf(b); });
  var more=el('button','chip more','More…'); more.setAttribute('aria-haspopup','true'); more.setAttribute('aria-expanded','false');
  var pop=el('div','morecats'); pop.hidden=true; pop.setAttribute('role','group'); pop.setAttribute('aria-label','More categories');
  var spot=activeDocument.createComment(''); chips[0].before(spot);   /* where the row starts, in case every chip is tucked away (Dec 6 audit: that threw) */
  rest.forEach(function(c){ pop.appendChild(c); });
  (vis.length?vis[vis.length-1]:spot).after(more); more.after(pop); spot.remove();
  var bar=box.id==='cats';   /* in the bar, More… stays open while you toggle what's in it, until you click away (Nov 30) */
  function close(){ pop.hidden=true; more.setAttribute('aria-expanded','false'); if(bar)moreOpen=false; }
  function place(){ var br=box.getBoundingClientRect(), mr=more.getBoundingClientRect(); pop.style.left=Math.max(0,Math.min(mr.left-br.left,br.width-220))+'px'; pop.style.top=(mr.bottom-br.top+4)+'px'; }
  more.onclick=function(e){ e.stopPropagation(); pop.hidden=!pop.hidden; more.setAttribute('aria-expanded',String(!pop.hidden)); if(bar)moreOpen=!pop.hidden; if(!pop.hidden)place(); };
  if(bar&&moreOpen){ pop.hidden=false; more.setAttribute('aria-expanded','true'); window.requestAnimationFrame(place); }
  if(!bar)pop.addEventListener('click',function(){ window.setTimeout(close,0); });
}
/* ---------- categories bar ---------- */
function topLine(){ var h=PF.root.querySelector('header'), c=$('cats'), b=0; [h,c].forEach(function(x){ if(x&&x.offsetParent!==null)b=Math.max(b,x.getBoundingClientRect().bottom); }); return b; }   /* measured now, not from --hdr, which follows a step behind */
function topAnchor(){ var y=topLine(), rows=PF.root.querySelectorAll('.mrow:not(.h2)');
  for(var i=0;i<rows.length;i++){ var r=rows[i].getBoundingClientRect(); if(r.bottom>y+1)return {k:rows[i].dataset.k,off:r.top-y}; } return null; }
function topRestore(a){ var row=PF.root.querySelector('.mrow[data-k="'+a.k+'"]'); if(!row)return; var y=topLine(), d=row.getBoundingClientRect().top-y-a.off;
  if(Math.abs(d)>0.5){ holdScroll=Date.now()+300; PF.scroller.scrollBy(0,d); } }
function renderCats(){ var an=topAnchor(); renderCatsBar(); if(an&&!(typeof atPinned==='function'&&atPinned()))topRestore(an); }   /* the bar can grow or shrink a row: the month at the top stays (Dec 8) */
function renderCatsBar(){ renderCats0(); placeLegend.k=null; placeLegend(); }
function renderCats0(){
  var c=$('cats');c.textContent='';
  c.appendChild(el('span','lbl','Categories'));
  /* on a phone the categories fold away behind a caret (Nick, Dec 5); never on desktop */
  /* fold the categories away: on a phone (folded to start) and, since Dec 7 (Nick), on a desktop too (open to start), caret at the far right */
  var mob=isMob(), cOpen=mob?!!S.set.catsOpen:!S.set.catsShut, cc=el('button','icon catcaret'); cc.replaceChildren(svgEl(chev(cOpen?(mob?'d':'u'):(mob?'r':'d')))); cc.setAttribute('aria-expanded',cOpen); cc.setAttribute('aria-label',cOpen?'Hide the categories':'Show the categories'); cc.title=cc.getAttribute('aria-label');
  cc.onclick=catsToggle; c.appendChild(cc);
  /* "Only …" chips (Dec 6 audit: one helper): whatever is shown alone says so, and one click ends it (a phone has no Cmd-click) */
  /* filtering (Nick, Dec 7, option A): what's shown alone lights up and the rest fade; one small "Show all again" link at the end of the row
   undoes every filter at once (categories shown alone, kinds of mark, an effort). Mute all and Turn all off left the bar */
  var cs=catSolo(), ends=[];
  if(PF.advanced&&S.set.effSolo)ends.push(function(){ S.set.effSolo=null; });
  if(kindSel().length)ends.push(function(){ S.set.kindOnly=null; });
  if(cs)ends.push(function(){ soloEnd(); });   /* last: it saves and redraws */
  var pickCls=function(id){ return cs?(cs.indexOf(id)>=0?' picked':' unpicked'):''; };
  S.cats.forEach(function(k){
    var isGone=S.hidden.indexOf(k.id)>=0&&(S.set.gone||[]).indexOf(k.id)>=0, b=el('button','chip'+(cs?pickCls(k.id):(S.hidden.indexOf(k.id)>=0?' off':'')+(isGone?' gone':'')));b.dataset.cat=k.id;
    b.appendChild(mk(k.mark));b.appendChild(activeDocument.createTextNode(k.name));
    b.title=(S.hidden.indexOf(k.id)<0?'Click to hide '+k.name+(S.set.ghost===false?'':' (Option-click: no traces)'):'Click to show '+k.name)+' · double-click to show only '+k.name+' ('+(PF.mac?'\u2318':'Ctrl')+'-click to add more)'+' · drag to reorder · right-click to edit';
    b.setAttribute('aria-pressed',S.hidden.indexOf(k.id)<0);
    b.onclick=function(e){if(chipDrag.just){chipDrag.just=false;return;} if(e&&e.target.closest&&e.target.closest('.effcaret'))return;
      catClick(k.id,e); };
    c.appendChild(b);
    var efs=PF.advanced?effortsOf(k.id):[];
    /* the efforts toggle sits inside the chip, at a size you can see and hit (Nick, Nov 30: never tiny collapse arrows) */
    if(efs.length){ var open=!!(S.set.effOpen||{})[k.id], cr=el('span','effcaret'+(open?' open':'')); cr.replaceChildren(svgEl(chev(open?'d':'r')));
      cr.setAttribute('role','button'); cr.tabIndex=0; cr.title=(open?'Hide':'Show')+' the efforts in '+k.name; cr.setAttribute('aria-label',cr.title); cr.setAttribute('aria-expanded',String(open));
      var tog=function(e){ e.stopPropagation(); e.preventDefault(); S.set.effOpen=S.set.effOpen||{}; S.set.effOpen[k.id]=!open; save(); renderCats(); };
      cr.onclick=tog; cr.onkeydown=function(e){ if(e.key==='Enter'||e.key===' ')tog(e); }; cr.onpointerdown=function(e){ e.stopPropagation(); }; b.appendChild(cr);
      /* the efforts open as a drop-down under their category, like More…, instead of along the bar (Nick, Nov 30) */
      var ep=el('div','morecats effpop'); ep.setAttribute('role','group'); ep.setAttribute('aria-label','Efforts in '+k.name); ep.hidden=!open;
      if(open)window.requestAnimationFrame(function(){ var br=c.getBoundingClientRect(), r=b.getBoundingClientRect(); ep.style.left=Math.max(0,r.left-br.left)+'px'; ep.style.top=(r.bottom-br.top+4)+'px'; });
      c.appendChild(ep);
      if(open) efs.forEach(function(x){ var he=S.set.hiddenEff||[], solo=S.set.effSolo;
        var eb=el('button','chip effchip'+(he.indexOf(x)>=0?' off':'')+(solo===x?' solo':''),'↳ '+x); eb.dataset.eff=x;
        eb.title=x+' · click to show or hide · double-click to show it alone';
        eb.onclick=function(e){ if(twice('eff '+x,e,function(){ return (S.set.hiddenEff||[]).slice(); },function(w){ S.set.hiddenEff=w; })||e.metaKey||e.ctrlKey){ S.set.effSolo=S.set.effSolo===x?null:x; }
          else { var h=S.set.hiddenEff=S.set.hiddenEff||[], i=h.indexOf(x); if(i>=0)h.splice(i,1); else h.push(x); }
          save(); renderCats(); renderYear(); };
        ep.appendChild(eb); }); }
  });
  catsOverflow(c,[].slice.call(c.querySelectorAll('.chip[data-cat]')),function(x){ var solo=S.hidden.indexOf(x.dataset.cat)<0&&S.cats.every(function(k){return k.id===x.dataset.cat||S.hidden.indexOf(k.id)>=0}); return solo&&S.hidden.length>0; });
  /* None (Nick, Dec 6): the items with no category get a chip of their own, once there are any */
  if(S.notes.some(function(n){ return catKey(n)==='__none'; })){ var nOff=S.hidden.indexOf('__none')>=0, nGone=nOff&&(S.set.gone||[]).indexOf('__none')>=0, nb=el('button','chip nonecat'+(cs?pickCls('__none'):(nOff?' off':'')+(nGone?' gone':''))); nb.appendChild(mk('none')); nb.appendChild(activeDocument.createTextNode('None'));
    nb.title=nOff?'Click to show the items with no category':'Click to hide the items with no category'; nb.setAttribute('aria-pressed',!nOff);
    nb.title+=' · double-click to show only None';
    nb.onclick=function(e){ catClick('__none',e); }; c.appendChild(nb); }
  var add=el('button','chip addcat','+');add.title='Add a category';add.setAttribute('aria-label','Add a category');add.classList.add('u-border-style-dashed');add.onclick=function(){ var used=S.cats.map(function(k){ return k.mark; }), nc={id:uid(),name:'New category',mark:MARKS.filter(function(x){ return used.indexOf(x)<0; })[0]||MARKS[0]};   /* a new category opens its own card, name selected (Dec 7) */
    HOOKS.madeCat.forEach(function(f){ f(nc); }); S.cats.push(nc); save(); renderCats(); var ch=$('cats').querySelector('.chip[data-cat="'+nc.id+'"]'), r=ch?ch.getBoundingClientRect():add.getBoundingClientRect(); catPop(nc,r.left,r.bottom+4); };c.appendChild(add);
  /* the kinds of mark, quiet, after the categories (Nick, Dec 6): one click shows only that kind, across every category */
  if(S.set.kindFilter){ var kf=el('span','kindf'); kindsShown().forEach(function(k){ var sel=kindSel(), on=sel.indexOf(k)>=0, b=el('button','kfb'+(on?' on':'')); b.appendChild(mk(KINDS[k].shape+' g')); b.title=(on?'Show every mark again':'Show only '+KINDS[k].name+'s, in every category')+' \u00b7 '+(PF.mac?'\u2318':'Ctrl')+'-click to '+(on?'drop it':'add it'); b.setAttribute('aria-label',b.title); b.setAttribute('aria-pressed',on);
    b.onclick=function(e){ e.stopPropagation(); var set=(e.metaKey||e.ctrlKey)?(on?sel.filter(function(x){ return x!==k; }):sel.concat([k])):(on&&sel.length===1?[]:[k]); S.set.kindOnly=set.length?set:null; save(); renderCats(); renderYear(); }; kf.appendChild(b); }); c.appendChild(kf); }   /* Advanced → Filter by kind, off to start (Nick, Dec 6) */
  /* after the marks, so nothing moves when a filter starts (Nick, Dec 7) */
  if(ends.length){ var sa=el('button','showall','\u2715 Show all again'); sa.title='Undo the filter and bring back what you had'; sa.onclick=function(){ var dc=!!cs; ends.forEach(function(f){ f(); }); if(!dc){ save(); renderCats(); renderYear(); } }; c.appendChild(sa); }
}

/* drag a category chip to reorder */
var chipDrag={};
var SWATCH=['#ed3982','#c8175f','#f6a3c6','#6c2f90','#5b2e91','#13b6e3','#4072ba','#03ae4b','#7cd2f6','#ffcf34'];
/* a thread's colour: LYT colours, any colour, or Auto (a shade of its category) */
function colorRow(t,after){ var r=el('div','lcolors'); r.setAttribute('role','group'); r.setAttribute('aria-label','Colour for '+t.name);
  var au=el('button','lsw auto'+(t.color?'':' on'),'Auto');au.title='A shade of the category’s colours';au.onclick=function(e){e.stopPropagation(); delete t.color; save(); after(); };r.appendChild(au);
  SWATCH.forEach(function(c){ var b=el('button','lsw'+(t.color===c?' on':''));b.style.background=c;b.setAttribute('aria-label','Colour '+c);b.onclick=function(e){e.stopPropagation(); t.color=c; save(); after(); };r.appendChild(b); });
  var lab=el('label','lsw cust');lab.title='Any colour';var ci=el('input');ci.type='color';ci.value=t.color||'#ed3982';ci.setAttribute('aria-label','Any colour');ci.oninput=function(){ t.color=ci.value; save(); renderYear(); };ci.onchange=function(){ after(); };lab.appendChild(ci);r.appendChild(lab);
  return r; }
function strandColorPop(t,x,y){ closeLifePop(); var p=el('div','pop lpop');p.setAttribute('role','dialog');p.setAttribute('aria-label','Colour for '+t.name);
  var hd=el('div','row');hd.appendChild(el('b','','Thread'));var cb=closeBtn();cb.classList.add('u-margin-left-auto');cb.classList.add('u-width-30px');cb.classList.add('u-height-30px');cb.onclick=closeLifePop;hd.appendChild(cb);p.appendChild(hd);
  var rn=el('input');rn.value=t.name;rn.setAttribute('aria-label','Thread name');rn.classList.add('u-margin-bottom-4px');
  rn.onchange=function(){ var v=(rn.value||'').trim(); if(!v||v===t.name)return; var same=S.trends.filter(function(x){return x!==t&&x.cat===t.cat&&x.name.toLowerCase()===v.toLowerCase()})[0];
    if(same){ same.stretches=same.stretches.concat(t.stretches); S.trends=S.trends.filter(function(x){return x!==t}); toast('Merged into '+same.name); closeLifePop(); } else { t.name=v; } save(); renderYear(); };
  rn.onkeydown=function(e){ if(e.key==='Enter'){ e.preventDefault(); rn.blur(); } };
  p.appendChild(rn);
  p.appendChild(colorRow(t,function(){ renderYear(); strandColorPop(t,parseFloat(p.style.left),parseFloat(p.style.top)-12); }));
  PF.layer.appendChild(p); lpop=p; keepIn(p,x,y+12); }
/* drag across months to add a stretch; click a stretch to edit it */
var LD=null, lpop=null;
function lifeSel(){ PF.root.querySelectorAll('.lband.lsel').forEach(function(x){x.classList.remove('lsel')}); if(!LD)return; var a=Math.min(LD.a,LD.b), b=Math.max(LD.a,LD.b);
  PF.root.querySelectorAll('.lband[data-cat="'+LD.cat+'"]').forEach(function(x){ var i=+x.dataset.i; if(i>=a&&i<=b)x.classList.add('lsel'); }); }
function lifePrune(s){ if(!s.at)return; Object.keys(s.at).forEach(function(ym){ if(ym<s.from||ym>s.to||(s.share!=null&&s.share!==''&&+s.at[ym]===+s.share))delete s.at[ym]; }); if(!Object.keys(s.at).length)delete s.at; }
function lifeStretch(D){ var t=S.trends.filter(function(x){return x.id===D.tid})[0]; return t?{t:t,s:t.stretches[D.k]}:null; }
/* share grips: inside the month they set that month's shares; past the month they extend the stretch */
function lifeShareRestore(D){ D.parts.forEach(function(q){ if(q.at0)q.s.at=JSON.parse(JSON.stringify(q.at0)); else delete q.s.at; q.s.to=q.to0; }); }
function lifeShare(e,b){ var D=LD, ym=ymOf(D.at); lifeShareRestore(D);
  var same=b&&+b.dataset.i===D.at, tip=$('lpct'); if(!tip){ tip=el('div','lpct num');tip.id='lpct';PF.layer.appendChild(tip); }
  var mine=D.parts[D.j];
  if(!same&&b&&mine&&mi(mine.to0)===D.at&&+b.dataset.i>D.at){ mine.s.to=ymOf(+b.dataset.i); tip.textContent='Extend to '+ymNice(mine.s.to); }
  else {
    var cell=PF.root.querySelector('.lband[data-cat="'+D.cat+'"][data-i="'+D.at+'"]'); if(!cell)return; var r=cell.getBoundingClientRect();
    var step=e.shiftKey?1:5, pct=Math.round(((e.clientX-r.left)/r.width*100)/step)*step;
    D.parts.forEach(function(q){ q.s.at=q.s.at||{}; q.s.at[ym]=Math.round(q.w); });   /* this month's shares become explicit */
    var start=0; for(var j=0;j<D.j;j++)start+=Math.round(D.parts[j].w);
    if(D.j<D.parts.length-1){ var end=start+Math.round(D.parts[D.j].w)+Math.round(D.parts[D.j+1].w), nb=Math.max(start,Math.min(end,pct)); mine.s.at[ym]=nb-start; D.parts[D.j+1].s.at[ym]=end-nb; }
    else { var tot=0; D.parts.forEach(function(q,j){ if(j!==D.j)tot+=Math.round(q.w); }); mine.s.at[ym]=Math.max(0,Math.min(100-tot,pct-start)); }
    tip.textContent=ymNice(ym)+' · '+D.parts.map(function(q){ var t=S.trends.filter(function(x){return x.stretches.indexOf(q.s)>=0})[0]; return (t?t.name:'')+' '+q.s.at[ym]+'%'; }).join(' · ');
  }
  tip.style.left=(e.clientX+14)+'px'; tip.style.top=(e.clientY+16)+'px';
  renderYear(); }
function closeLifePop(){ if(lpop){lpop.remove();lpop=null;} PF.root.querySelectorAll('.lband.lsel').forEach(function(x){x.classList.remove('lsel')}); }
function lifePop(x,y,o){
  closeLifePop(); var c=cat(o.cat), editing=!!o.t, st=editing?o.t.stretches[o.k]:{from:o.from,to:o.to,share:null};
  var p=el('div','pop lpop');p.setAttribute('role','dialog');p.setAttribute('aria-label',editing?'Edit stretch':'New stretch');
  var hd=el('div','row');var dt=el('div','l num when');
  var f1=el('input','lym num');f1.value=st.from;f1.setAttribute('aria-label','From (year-month)');var f2=el('input','lym num');f2.value=st.to;f2.setAttribute('aria-label','To (year-month)');
  dt.appendChild(f1);dt.appendChild(activeDocument.createTextNode(' – '));dt.appendChild(f2);hd.appendChild(dt);
  var cn=el('span','small');cn.classList.add('u-margin-left-auto');cn.appendChild(mk(c?c.mark:'none'));cn.appendChild(activeDocument.createTextNode(' '+(c?c.name:'')));hd.appendChild(cn);
  var cb=closeBtn();cb.classList.add('u-width-30px');cb.classList.add('u-height-30px');cb.onclick=closeLifePop;hd.appendChild(cb);p.appendChild(hd);
  var nm=el('input');nm.placeholder='Thread, like LYT or Montana';nm.value=editing?o.t.name:'';nm.setAttribute('aria-label','Thread');
  if(editing){ var tt=el('div','ltitle');var tsw=el('i');tsw.style.background=strandColor(o.t);tt.appendChild(tsw);tt.appendChild(el('b','',o.t.name));p.appendChild(tt); } else p.appendChild(nm);
  var ex=strandsOf(o.cat); if(ex.length&&!editing){ var cp=el('div','catpick'); ex.forEach(function(t){ var b=el('button','chip'+(editing&&t===o.t?' on':''));var sw=el('i');sw.style.cssText='width:10px;height:10px;display:inline-block;background:'+strandColor(t);b.appendChild(sw);b.appendChild(activeDocument.createTextNode(t.name));b.onclick=function(){nm.value=t.name;cp.querySelectorAll('.chip').forEach(function(z){z.classList.toggle('on',z===b)});};cp.appendChild(b); }); p.appendChild(cp); }
  if(editing){ var cl=el('div','l small','Colour');cl.classList.add('u-margin-top-2px');p.appendChild(cl); var crow=null; var redo=function(){ renderYear(); var nr=colorRow(o.t,redo); crow.replaceWith(nr); crow=nr; }; crow=colorRow(o.t,redo); p.appendChild(crow); }
  var sh=el('label','chk');sh.classList.add('u-margin-top-2px');sh.appendChild(activeDocument.createTextNode('Share'));var si=el('input','num');si.type='number';si.min=0;si.max=100;si.placeholder='even';si.classList.add('u-width-70px');si.value=st.share==null?'':st.share;sh.appendChild(si);sh.appendChild(el('span','small','% of the month (blank splits evenly)'));p.appendChild(sh);
  var acts=el('div','row acts');var ok=el('button','primary',editing?'Done':'Add');
  function apply(){ var name=(nm.value||'').trim(); if(!name){nm.focus();return;} var a=f1.value.trim(), b=f2.value.trim(); if(!/^\d{4}-\d{2}$/.test(a)||!/^\d{4}-\d{2}$/.test(b))return toast('Dates are year-month, like 2016-01'); if(a>b){var z=a;a=b;b=z;}
    var share=si.value===''?null:Math.max(0,Math.min(100,+si.value));
    var t=editing?o.t:S.trends.filter(function(x){return x.cat===o.cat&&x.name.toLowerCase()===name.toLowerCase()})[0];
    if(editing){ o.t.stretches.splice(o.k,1); }
    if(!t){ t={id:uid(),cat:o.cat,name:name,stretches:[]}; S.trends.push(t); }
    var keepAt=editing&&st.at?JSON.parse(JSON.stringify(st.at)):null; t.stretches.push(keepAt?{from:a,to:b,share:share,at:keepAt}:{from:a,to:b,share:share}); lifePrune(t.stretches[t.stretches.length-1]); t.stretches.sort(function(x,y){return x.from<y.from?-1:1});
    save(); closeLifePop(); renderYear(); }
  ok.onclick=apply; [nm,si,f1,f2].forEach(function(i){ i.onkeydown=function(e){ if(e.key==='Enter'){e.preventDefault();apply();} }; });
  acts.appendChild(ok);
  if(editing){ var more=el('button','','+ Add another thread to these months');more.onclick=function(){ var r0=p.getBoundingClientRect(); lifePop(r0.left,r0.top-12,{cat:o.cat,from:f1.value.trim()||st.from,to:f2.value.trim()||st.to}); };acts.appendChild(more); }
  if(editing){ var dl=el('button','danger','Delete');dl.classList.add('u-margin-left-auto');dl.onclick=function(){ o.t.stretches.splice(o.k,1); if(!o.t.stretches.length)S.trends=S.trends.filter(function(x){return x!==o.t}); save(); closeLifePop(); renderYear(); }; acts.appendChild(dl); }
  p.appendChild(acts);
  PF.layer.appendChild(p); lpop=p;
  keepIn(p,x,y+12);
  if(editing)ok.focus(); else nm.focus();
}
function lifeSync(){ $('lifeBtn').hidden=!S.set.lifeOn; if(!S.set.lifeOn&&S.set.view==='life')setView('year'); }
function setView(v){ S.set.view=v; save(); PF.root.classList.toggle('lifeview',v==='life'||v==='lived'); PF.root.classList.toggle('livedview',v==='lived'); $('advBtn').classList.toggle('on',v==='lived'); $('lifeBtn').classList.toggle('on',v==='life'); $('lifeBtn').setAttribute('aria-pressed',v==='life'); closeLifePop(); if(v!=='life')$('year').classList.remove('life'); PF.scroller.scrollTo(0,0); if(v==='year'&&S.set.scroll){ SCR=null; renderYear(); goYear(S.year); } else renderYear(); }

/* ---------- whole ↔ half months, animated ---------- */
function shapeSync(){ PF.root.querySelectorAll('#shape button').forEach(function(b){ var on=(b.dataset.half==='1')===!!S.set.half; b.classList.toggle('on',on); b.setAttribute('aria-pressed',on); }); }
function keyed(){ var out={};
  PF.root.querySelectorAll('.day[data-date]').forEach(function(e){out['d'+e.dataset.date]=e;});
  PF.root.querySelectorAll('.mrow:not(.h2) .mname').forEach(function(e){out['n'+e.dataset.ym]=e;});
  PF.root.querySelectorAll('.mrow:not(.h2) .some').forEach(function(e){out['s'+e.dataset.ym]=e;});
  return out; }
function setShape(half){
  if(!!S.set.half===half)return;
  var still=window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches;
  var before={}, k0=keyed(), H=PF.vh(); Object.keys(k0).forEach(function(k){ var r=k0[k].getBoundingClientRect(); if(r.bottom>-50&&r.top<H+50)before[k]=r; });   /* only what's on screen moves */
  var hdr=parseFloat(getComputedStyle(PF.themeEl).getPropertyValue('--hdr'))||0, anchor=null, at=0;
  if(S.set.scroll){ var rows=PF.root.querySelectorAll('.mrow:not(.h2)'); for(var i=0;i<rows.length;i++){ var rb=rows[i].getBoundingClientRect(); if(rb.bottom>hdr){ anchor=rows[i].dataset.y+'-'+rows[i].dataset.m; at=rb.top; break; } } }
  S.set.half=half; save(); shapeSync(); renderYear();
  if(S.set.scroll)holdScroll=Date.now()+700;
  if(anchor){ var ar=PF.root.querySelector('.mrow[data-k="'+anchor+'-0"]'); if(ar)PF.scroller.scrollBy(0,ar.getBoundingClientRect().top-at); }
  if(still||!activeDocument.body.animate)return;
  var k1=keyed();
  Object.keys(k1).forEach(function(k){ var a=before[k]; if(!a)return; var e=k1[k], b=e.getBoundingClientRect();
    var dx=a.left-b.left, dy=a.top-b.top; if(!dx&&!dy)return;
    var col=k.charAt(0)==='d'?((+k.slice(-2)-1)%16):0;
    e.animate([{transform:'translate('+dx+'px,'+dy+'px)'},{transform:'none'}],{duration:560,delay:col*9,easing:'cubic-bezier(.2,.8,.2,1)',fill:'backwards'}); });
  PF.root.querySelectorAll('.seg,.trace,.cellmark').forEach(function(e){ e.animate([{opacity:0},{opacity:1}],{duration:320,delay:420,easing:'ease-out',fill:'backwards'}); });
}
/* ---------- horizontal ↔ vertical, animated (Dec 27) ----------
   Every day flies from its old place to its new one, in a wave that starts at January 1. The lines ride on their days, so a long event bends like a ribbon,
   and the triangles turn over on the way. The days, lines and names are drawn on one canvas over the calendar and the marks are copies of the drawn ones,
   while the calendar itself waits, already in its new shape, underneath. Nothing on it is held up: a click during the flight lands where it should. */
var FLY=null;
function yearShot(){ var o={day:{},mark:{},line:{},name:{}}, H=PF.vh();
  PF.root.querySelectorAll('#year .day[data-date]').forEach(function(e){ if(+e.dataset.date.slice(0,4)!==Y)return; var r=e.getBoundingClientRect(), n=e.querySelector('.num'), q=n?n.getBoundingClientRect():r; if(r.bottom<-400||r.top>H+400)return;
    o.day[e.dataset.date]={x:r.left,y:r.top,w:r.width,h:r.height,nx:q.left+q.width/2,ny:q.top+q.height/2,bg:getComputedStyle(e).backgroundColor}; });
  PF.root.querySelectorAll('#year .mname').forEach(function(e){ if(+e.dataset.ym.slice(0,4)!==Y||!e.firstChild)return; var g=activeDocument.createRange(); g.selectNodeContents(e.firstChild); var r=g.getBoundingClientRect(); o.name['m'+e.dataset.ym]={x:r.left,y:r.top+r.height/2,t:MN[+e.dataset.m],d:e.dataset.ym+'-01',big:true}; });
  PF.root.querySelectorAll('#year .seg:not(.ghost)').forEach(function(e){ var row=e.closest('.mrow'), ym=row.dataset.y+'-'+pad(+row.dataset.m+1), n=find(e.dataset.id)||holidayNotes().filter(function(h){ return h.id===e.dataset.id; })[0]; if(!n||!n.start||+row.dataset.y!==Y)return;
    var last=ym+'-'+pad(new Date(+row.dataset.y,+row.dataset.m+1,0).getDate()), a=e.dataset.rep||(n.start<ym+'-01'?ym+'-01':n.start), z=e.dataset.rep||(n.end||n.start), key=n.id+'|'+(e.dataset.rep||''); if(z>last)z=last;
    var mk=[].slice.call(e.querySelectorAll('.mk:not(.gone)')), i=e.querySelector('.bar i'), l=e.querySelector('.lab,.olab'), old=e.classList.contains('old')?.4:1;
    if(mk.length&&(e.classList.contains('head')||e.classList.contains('one')))o.mark[key+'h']={e:mk[0],d:a,o:old};
    if(e.classList.contains('tail')&&!e.classList.contains('one')&&mk.length&&(mk.length>1||!e.classList.contains('head')))o.mark[key+'t']={e:mk[mk.length-1],d:z,o:old};
    if(i){ var r=i.getBoundingClientRect(), c=(e.style.getPropertyValue('--lc')||'').match(/#[0-9a-f]{6}/gi); o.line[key+ym]={v:row.classList.contains('vm'),x:r.left+r.width/2,y:r.top+r.height/2,a:a,z:z,c:c&&c.length>1?[c[0],c[c.length-1]]:null,o:old,h:e.classList.contains('head'),t:e.classList.contains('tail')}; }
    if(l&&l.textContent&&!(e.classList.contains('out')&&l.classList.contains('lab'))){ var q=l.getBoundingClientRect(), cs=getComputedStyle(l), many=l.classList.contains('more'); if(q.width>2)o.name[key+ym]={x:q.left+(parseFloat(cs.paddingLeft)||0),y:many?q.top+6.5:q.top+q.height/2,w:q.width,t:l.textContent,d:a,o:old,it:cs.fontStyle==='italic'}; } });
  Object.keys(o.mark).forEach(function(k){ var m=o.mark[k], r=m.e.getBoundingClientRect(); m.x=r.left+r.width/2; m.y=r.top+r.height/2; m.w=r.width; m.h=r.height; m.r=parseFloat(getComputedStyle(m.e).rotate)||0; });
  return o; }
function turnYear(change){ var still=window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches;
  if(FLY)FLY();
  if(still||!LASTPT||S.set.view==='life'||S.set.view==='lived'||!activeDocument.body.animate){ change(); return; }   /* only when someone asked for it: not while the page is starting */
  var A=yearShot(), root=$('year'), main=root.parentNode; change(); var B=yearShot(), toV=root.classList.contains('vert'), days=Object.keys(B.day).filter(function(d){ return A.day[d]; }); if(!days.length)return;
  var W=innerWidth, H=innerHeight, dpr=Math.min(2,window.devicePixelRatio||1), box=el('div','flybox'), cv=el('canvas'), g=cv.getContext('2d'); PF.layer.appendChild(box); box.appendChild(cv); cv.width=W*dpr; cv.height=H*dpr; cv.style.width=W+'px'; cv.style.height=H+'px';
  var bx=box.getBoundingClientRect(), mr=main.getBoundingClientRect(), top=Math.max(0,topLine()); 
  var st=getComputedStyle(root), V=function(k,d){ return (st.getPropertyValue(k)||'').trim()||d; }, ink=V('--ink','#1f1d1e'), hair=V('--hair','#eee'), acc=V('--accent','#6c2f90'), fam=st.fontFamily||'sans-serif', title=V('--title',ink), ground=V('--bg','#fff');
  var DUR=720, D1=26, D2=7, END=DUR+11*D1+30*D2, t0=0, raf=0, dead=false;
  var P=function(d,now){ var m=+d.slice(5,7)-1, k=+d.slice(8)-1; return Math.max(0,Math.min(1,(now-m*D1-k*D2)/DUR)); };
  /* slow away, quick across, and a small settle past the spot. One axis leads the other, so the path is a curve */
  var E=function(p){ if(p<=0)return 0; if(p>=1)return 1; var s=p<.5?4*p*p*p:1-Math.pow(-2*p+2,3)/2; return s+Math.sin(p*Math.PI)*.045*Math.max(0,p*2-1)*2; }, XY=function(p){ var lead=E(Math.min(1,p*1.16)), lag=E(Math.max(0,p*1.16-.16)); return toV?[lead,lag]:[lag,lead]; }, mix=function(a,b,t){ return a+(b-a)*t; };
  var hx=function(c){ return [1,3,5].map(function(i){ return parseInt(c.substr(i,2),16); }); }, blend=function(a,b,t){ var x=hx(a), y=hx(b); return 'rgb('+x.map(function(v,i){ return Math.round(mix(v,y[i],t)); }).join(',')+')'; };
  var marks=Object.keys(B.mark).filter(function(k){ return A.mark[k]; }).map(function(k){ var a=A.mark[k], b=B.mark[k], c=b.e.cloneNode(true); c.classList.add('flymk'); c.style.width=b.w+'px'; c.style.height=b.h+'px'; c.style.opacity=b.o; box.appendChild(c); return {a:a,b:b,e:c}; });
  function at(L,s,d){ var c=s.day[d]; if(!c)return null; return L.v?[L.x,c.y+c.h/2]:[c.x+c.w/2,L.y]; }
  function frame(now){ if(dead)return; if(!t0)t0=now; var t=now-t0; g.setTransform(dpr,0,0,dpr,-bx.left*dpr,-bx.top*dpr); g.clearRect(bx.left,bx.top,W,H); g.save(); g.beginPath(); g.rect(mr.left,top,mr.width,H); g.clip();
    var pos={}; g.textAlign='center'; g.textBaseline='middle'; g.font='11px '+fam;
    days.forEach(function(d){ var a=A.day[d], b=B.day[d], p=P(d,t), q=XY(p), e=(q[0]+q[1])/2, hum=Math.sin(p*Math.PI), w=mix(a.w,b.w,e), h=mix(Math.min(a.h,60),b.h>60?Math.min(b.h,60):b.h,e), x=mix(a.x,b.x,q[0]), y=mix(a.y,b.y,q[1]);
      if(toV&&a.h>60&&p<.02)h=a.h; if(!toV&&b.h>60)h=mix(a.h,b.h,Math.max(0,e*1.6-.6));
      pos[d]=q; if(y>H+60||y+h<top-60)return; var pad1=hum*1.5, bg=p<.5?a.bg:b.bg;
      g.beginPath(); if(g.roundRect)g.roundRect(x+pad1,y+pad1,Math.max(2,w-pad1*2),Math.max(2,h-pad1*2),hum*5); else g.rect(x,y,w,h);
      if(bg&&bg!=='rgba(0, 0, 0, 0)'){ g.fillStyle=bg; g.fill(); }
      if(hum>.01){ g.globalAlpha=hum*.3; g.fillStyle=blend('#6c2f90','#13b6e3',(+d.slice(5,7)-1+ +d.slice(8)/31)/12); g.fill(); }
      g.globalAlpha=1; g.strokeStyle=hair; g.lineWidth=1; g.stroke();
      g.globalAlpha=.45+hum*.35; g.fillStyle=ink; g.fillText(String(+d.slice(8)),mix(a.nx,b.nx,q[0]),mix(a.ny,b.ny,q[1])); g.globalAlpha=1; });
    g.lineCap='round'; g.lineJoin='round';
    Object.keys(B.line).forEach(function(k){ var b=B.line[k], a=A.line[k]; if(!a)return; var list=[], n=diff(b.a,b.z)||1, prev=null; for(var i=0,d=b.a;d<=b.z&&i<32;i++,d=addDays(d,1))list.push(d);
      g.globalAlpha=b.o; g.lineWidth=2; list.forEach(function(d,i){ var u=at(a,A,d), v=at(b,B,d), q=pos[d]; if(!u||!v||!q){ prev=null; return; } var pt=[mix(u[0],v[0],q[0]),mix(u[1],v[1],q[1])];
        if(prev){ g.strokeStyle=b.c?blend(b.c[0],b.c[1],i/n):ink; g.beginPath(); g.moveTo(prev[0],prev[1]); g.lineTo(pt[0],pt[1]); g.stroke(); } prev=pt; }); g.globalAlpha=1; });
    g.textAlign='left'; Object.keys(B.name).forEach(function(k){ var b=B.name[k], a=A.name[k]; if(!a)return; var p=P(b.d,t), q=XY(p); g.font=(b.big?'700 13px ':(b.it?'italic ':'')+'600 11px ')+fam; g.fillStyle=b.big?title:ink; g.globalAlpha=(b.o||1)*(b.big?1:1-.55*Math.sin(p*Math.PI));
      var nx=mix(a.x,b.x,q[0]), ny=mix(a.y,b.y,q[1]); if(!b.big){ g.lineWidth=5; g.strokeStyle=ground; var ga=g.globalAlpha; g.globalAlpha=ga*(1-Math.sin(p*Math.PI)); g.strokeText(b.t,nx,ny); g.globalAlpha=ga; } g.fillText(b.t,nx,ny); });   /* a little ground behind each name, so its line doesn't run through it */ g.globalAlpha=1; g.restore();
    marks.forEach(function(m){ var p=P(m.b.d,t), q=XY(p), x=mix(m.a.x,m.b.x,q[0]), y=mix(m.a.y,m.b.y,q[1]); m.e.style.visibility=y<top?'hidden':'visible'; m.e.style.rotate=mix(m.a.r,m.b.r,E(p))+'deg'; m.e.style.transform='none'; m.e.style.left=x-bx.left-m.b.w/2+'px'; m.e.style.top=y-bx.top-m.b.h/2+'px'; m.e.style.scale=String(1+.45*Math.sin(p*Math.PI)); });
    if(t<END)raf=window.requestAnimationFrame(frame); else done(); }
  /* the real calendar fades up under the last frame, then the copy goes */
  function done(){ if(dead)return; root.classList.remove('flying'); var f=box.animate([{opacity:1},{opacity:0}],{duration:200,delay:60,easing:'ease-out',fill:'forwards'}); f.onfinish=clear; }
  function clear(){ dead=true; window.cancelAnimationFrame(raf); box.remove(); root.classList.remove('flying'); [PF.root,PF.layer].forEach(function(x){ x.classList.remove('turning'); }); if(FLY===clear)FLY=null; }
  FLY=clear; root.classList.add('flying'); [PF.root,PF.layer].forEach(function(x){ x.classList.add('turning'); }); raf=window.requestAnimationFrame(frame);
  window.setTimeout(function(){ if(FLY===clear)clear(); },END+1500);   /* a hidden tab draws no frames: never leave the calendar covered */
}
/* ---------- pointer: create, move, drop ---------- */
var drag=null, pickedId=null;
function dateAt(x,y){
  var e=activeDocument.elementFromPoint(x,y);
  while(e&&e!==activeDocument.body){ if(e.dataset&&e.dataset.date)return e.dataset.date;
    if(e.classList&&e.classList.contains('seg')){ /* look through segment to the day column */ var r=e.closest('.mrow'); return r?dayFromRow(r,x,y):null; }
    if(e.classList&&e.classList.contains('mrow'))return dayFromRow(e,x,y);
    e=e.parentNode; }
  return null;
}
function dayFromRow(row,x,y){
  var cells=row.querySelectorAll('.day[data-date]'), V=row.classList.contains('vm');   /* the vertical view: the days run down, so it goes by height */
  for(var i=0;i<cells.length;i++){var r=cells[i].getBoundingClientRect();if(V?y>=r.top&&y<r.bottom:x>=r.left&&x<r.right)return cells[i].dataset.date;}
  return null;
}
function bands(a,b,cls){
  PF.root.querySelectorAll('.band'+(cls?'.'+cls:':not(.hov)')).forEach(function(x){x.remove()});
  if(!a||!b)return; var lo=a<b?a:b, hi=a<b?b:a;
  PF.root.querySelectorAll('.mrow').forEach(function(row){
    var m=+row.dataset.m, ry=+row.dataset.y, r0=+row.dataset.d0||1, r1=Math.min(+row.dataset.d1||31,new Date(ry,m+1,0).getDate()), first=iso(new Date(ry,m,r0)), last=iso(new Date(ry,m,r1));
    if(hi<first||lo>last)return;
    var d1=parse(lo<first?first:lo).getDate(), d2=parse(hi>last?last:hi).getDate();
    var x=el('div','band'+(cls?' '+cls:''));var ld=+row.dataset.lead||0; x.style[row.classList.contains('vm')?'gridRow':'gridColumn']=(d1-r0+2+ld)+' / '+(d2-r0+3+ld);row.appendChild(x);
  });
}
function paintRange(a,b){ bands(a,b); if(a)bands(null,null,'hov'); }
var hovDate=null;
var hovId=null, COLW=34;
function hoverItem(id){ if(id===hovId)return; PF.root.querySelectorAll('.seg.hov,.sch.hov').forEach(function(x){x.classList.remove('hov')}); hovId=id;
  if(id)PF.root.querySelectorAll('.seg[data-id="'+id+'"],.sch[data-id="'+id+'"]').forEach(function(x){x.classList.add('hov')});
  PF.root.querySelectorAll('.cellmark .mk').forEach(function(m){ m.style.transform=(id&&m.dataset.id===id)?'scale(1.25)':''; }); }
var ghost=null;
/* the Sometime column under the pointer: its month as YYYY-MM */
function someAt(x,y){ var e=activeDocument.elementFromPoint(x,y), so=e&&e.closest&&e.closest('.some'); return so&&so.dataset.ym?so.dataset.ym:null; }
function markDrop(mo){ PF.root.querySelectorAll('.some.drop').forEach(function(x){x.classList.remove('drop')}); if(mo){ var so=PF.root.querySelector('.mrow:not(.h2) .some[data-ym="'+mo+'"]'); if(so)so.classList.add('drop'); } }
function liftSeg(id){ PF.root.querySelectorAll('.seg[data-id="'+id+'"],.sch[data-id="'+id+'"]').forEach(function(x){x.classList.add('lifted')}); }
/* a small floating card: one at a time; Esc, a click away or a choice closes it */
function floatCard(cls,x,y){ if(repClose)repClose(); var p=el('div',cls); PF.layer.appendChild(p);
  var away=function(e){ if(!p.contains(e.target))done(); }, done=function(){ p.remove(); if(repClose===done)repClose=null; activeDocument.removeEventListener('pointerdown',away,true); };
  repClose=done; window.setTimeout(function(){ activeDocument.addEventListener('pointerdown',away,true); },0);
  p.place=function(){ p.style.left=Math.max(8,Math.min(x,innerWidth-p.offsetWidth-8))+'px'; p.style.top=Math.max(8,Math.min(y,innerHeight-p.offsetHeight-8))+'px'; }; p.done=done; return p; }
function shortRange(a,b){ var A=parse(a), B=parse(b||a), m=function(d){ return MNL[d.getMonth()].slice(0,3)+' '+d.getDate(); }; return a===(b||a)?m(A):m(A)+' – '+(A.getMonth()===B.getMonth()?B.getDate():m(B)); }
function focusMode(){ return $('year').classList.contains('focusing'); }
/* mark days as focus on an effort: the efforts you've used, or type one */
function focusPick(a,b,x,y){ var p=floatCard('fpop',x-20,y+14); p.appendChild(el('div','rph','Focus on '+(a===b?nice(a):nice(a)+' – '+nice(b))));
  var add=function(eff){ eff=(eff||'').trim(); if(!eff)return; var L=focusList(), f={eff:eff,from:a,to:b};
    L.filter(function(o){ return o.eff===eff&&o.from<=addDays(b,1)&&addDays(o.to||o.from,1)>=a; }).forEach(function(o){ f.from=o.from<f.from?o.from:f.from; f.to=(o.to||o.from)>f.to?(o.to||o.from):f.to; if(o.share)f.share=o.share; L.splice(L.indexOf(o),1); });
    L.push(f); save(); p.done(); renderYear(); toast('Focus: '+eff); };
  var names={}; focusOrder().concat(effortsAll().map(function(e){ return e.name; })).forEach(function(n){ names[n]=1; });
  var keys=focusKeys(), ch=el('div','fch'); Object.keys(names).forEach(function(n){ var bt=el('button'); if(keys[n]){ var sw=el('span','fsw'); sw.style.backgroundImage=placeBg(keys[n]); bt.appendChild(sw); } bt.appendChild(activeDocument.createTextNode(n)); bt.onclick=function(){ add(n); }; ch.appendChild(bt); });
  if(ch.children.length)p.appendChild(ch);
  var inp=el('input'); inp.placeholder='or type an effort, then Enter'; inp.onkeydown=function(e){ if(e.key==='Enter'){ e.preventDefault(); add(inp.value); } }; p.appendChild(inp); p.place(); inp.focus(); }
/* right-click a focused day: the efforts on it, their shares when they overlap, and remove */
function focusDayMenu(ds,x,y){ var w=focusAt(ds); if(!w.length){ focusPick(ds,ds,x,y); return; } var keys=focusKeys(), p=floatCard('fpop',x,y); p.appendChild(el('div','rph',nice(ds)));
  w.forEach(function(o){ var f=o.f, r=el('div','frow'), nm=el('span','fn'), sw=el('span','fsw'); sw.style.backgroundImage=placeBg(keys[f.eff]); nm.appendChild(sw); nm.appendChild(activeDocument.createTextNode(f.eff+' · '+shortRange(f.from,f.to))); r.appendChild(nm);
    var rm=el('button','','Remove'); rm.title='Remove this stretch of focus'; rm.onclick=function(){ focusList().splice(focusList().indexOf(f),1); save(); p.done(); renderYear(); }; r.appendChild(rm); p.appendChild(r);
    if(w.length>1){ var sr=el('div','frow'); sr.appendChild(el('span','fn sm','Share of the days it overlaps'));
      [25,50,75].forEach(function(v){ var b=el('button',f.share===v?'on':'',v+'%'); b.onclick=function(){ f.share=f.share===v?undefined:v; if(!f.share)delete f.share; save(); p.done(); renderYear(); }; sr.appendChild(b); }); p.appendChild(sr); } });
  var more=el('div','frow'), ad=el('button','','+ Another effort on this day'); ad.onclick=function(){ p.done(); focusPick(ds,ds,x,y); }; more.appendChild(ad); p.appendChild(more); p.place(); }
var repClose=null;   /* Esc closes the repeat question (escKey runs first) */
function repAsk(n,rd,k,to,x,y){ var old=PF.root.querySelector('.reppop'); if(old)old.remove();
  var p=el('div','reppop'), yr=+rd.slice(0,4); p.setAttribute('role','dialog'); p.appendChild(el('div','rph','Move a repeating occasion'));
  var row=el('div','rpb'), done=function(){ p.remove(); repClose=null; activeDocument.removeEventListener('pointerdown',away,true); };
  var b1=el('button','','Only '+yr); b1.onclick=function(){ var cp=JSON.parse(JSON.stringify(n)); cp.id=uid(); cp.start=addDays(rd,k); delete cp.end; delete cp.skip; cp.once=true; S.notes.push(cp); n.skip=(n.skip||[]).concat([yr]).sort(); save(); renderYear(); done(); toast((n.title||'Untitled')+' moved in '+yr+' only'); };
  var b2=el('button','primary','Every year'); b2.onclick=function(){ n.start=to; save(); renderYear(); done(); toast((n.title||'Untitled')+' moved every year'); };
  var b3=el('button','','Cancel'); b3.onclick=done;
  row.appendChild(b1); row.appendChild(b2); row.appendChild(b3); p.appendChild(row); PF.layer.appendChild(p);
  p.style.left=Math.max(8,Math.min(x-40,innerWidth-p.offsetWidth-8))+'px'; p.style.top=Math.max(8,Math.min(y+14,innerHeight-p.offsetHeight-8))+'px'; b2.focus();
  function away(e){ if(!p.contains(e.target))done(); }
  repClose=done; window.setTimeout(function(){ activeDocument.addEventListener('pointerdown',away,true); },0); }
function revertDrag(D){ var n=find(D.id); if(!n||!D.orig)return; ['start','end','month'].forEach(function(k){ if(D.orig[k]!=null)n[k]=D.orig[k]; else delete n[k]; }); }
/* ---------- notes ---------- */
function find(id){for(var i=0;i<S.notes.length;i++)if(S.notes[i].id===id)return S.notes[i];return null}
/* a holiday is drawn, not stored: the first time it's clicked, dragged, right- or double-clicked it becomes a real event in Holidays, so it edits like any other (Nick, Dec 10) */
function findOrMake(id){ var n=find(id); if(n||!/^hol-/.test(id||''))return n; var h=holidayNotes().filter(function(x){ return x.id===id; })[0]; if(!h)return null; n={id:uid(),title:h.title,start:h.start,category:h.category,plan:'',reflection:''}; S.notes.push(n); save(); renderYear(); return n; }
function newNote(f){
  var lastCat=S.lastCat&&cat(S.lastCat)?S.lastCat:'';
  var n={id:uid(),title:'',category:lastCat,plan:'',reflection:''};
  if(f.start)n.start=f.start; if(f.end)n.end=f.end; if(f.month)n.month=f.month;
  HOOKS.made.forEach(function(f){ f(n); }); S.notes.push(n);save();
  if($('panel').classList.contains('open'))closePanel();
  renderYear();
  var it=PF.root.querySelector('.seg[data-id="'+n.id+'"],.sch[data-id="'+n.id+'"]');
  var r=it?it.getBoundingClientRect():{left:innerWidth/2-180,bottom:innerHeight/3};
  itemPop(n,r.left,r.bottom+8,true,it?r:null);
}
function dropEmpty(keep){ var before=S.notes.length; S.notes=S.notes.filter(function(n){return n.id===keep||(n.title||'').trim()||(n.plan||'').trim()||(n.reflection||'').trim()}); if(S.notes.length!==before)save(); }
/* No sidebar: an item's card opens beside the item, as tall as the window allows, with a small pointer to it
   (Nick, Nov 29: option 1 of three; never a centred peek). The year note and settings keep the top-right spot. */
var LASTPT=null, ANCHOR=null, ANCHORPT=null;
function itemEl(id){ var all=PF.root.querySelectorAll('.seg[data-id="'+id+'"]:not(.ghost),.sch[data-id="'+id+'"],.cellmark .mk[data-id="'+id+'"]'), best=null, bd=1e9;
  all.forEach(function(x){ var r=x.getBoundingClientRect(); if(!r.width&&!r.height)return; var d=LASTPT?Math.hypot(Math.max(r.left-LASTPT.x,0,LASTPT.x-r.right),Math.max(r.top-LASTPT.y,0,LASTPT.y-r.bottom)):0; if(d<bd){bd=d;best=x;} });
  return best; }
function unanchor(){ ANCHOR=null; var p=$('panel'); p.classList.remove('beside'); p.style.removeProperty('left'); p.style.removeProperty('right'); var q=$('panelptr'); if(q)q.remove(); }
function anchorPanel(id){
  var p=$('panel'), it=itemEl(id); if(!it){ unanchor(); return; }
  if(ANCHOR!==id)ANCHORPT=LASTPT; ANCHOR=id;
  var r=it.getBoundingClientRect(), b=PF.root.getBoundingClientRect(), w=p.offsetWidth||470, gap=16, m=12, left, side;
  if(r.right+gap+w<=b.right-m){ left=r.right+gap; side='r'; }
  else if(r.left-gap-w>=b.left+m){ left=r.left-gap-w; side='l'; }
  else { var x=LASTPT?LASTPT.x:(r.left+r.right)/2; if(x<(b.left+b.right)/2){ left=Math.min(x+gap,b.right-m-w); side='r'; } else { left=Math.max(x-gap-w,b.left+m); side='l'; } }
  p.classList.add('beside'); p.style.left=Math.round(left)+'px'; p.classList.add('u-right-auto');
  var q=$('panelptr'); if(!q){ q=el('div','panelptr'); q.id='panelptr'; PF.layer.appendChild(q); }
  var pr=p.getBoundingClientRect(), cy=(r.top+r.bottom)/2;
  if(cy<pr.top+14||cy>pr.bottom-14){ q.hidden=true; return; }
  q.hidden=false; q.className='panelptr '+side; q.style.top=Math.round(cy-8)+'px'; q.style.left=Math.round(side==='r'?left-9:left+w-1)+'px';
}
function closePanel(){
  var p=$('panel'); var id=pickedId; pickedId=null; delete p.dataset.fresh;
  if(id){ var n=find(id); if(n&&!(n.title||'').trim()&&!(n.plan||'').trim()&&!(n.reflection||'').trim()){ S.notes=S.notes.filter(function(x){return x.id!==id}); save(); } }
  p.classList.remove('open'); $('yearNote').classList.remove('on'); $('glanceBtn').classList.remove('on'); unanchor(); renderYear();
}
function openNote(id,fresh){ setHdr();
  $('yearNote').classList.remove('on');
  closeSettings();
  var keepScroll=($('panel').classList.contains('open')&&panelMode==='note'&&pickedId===id)?$('panel').scrollTop:0;
  dropEmpty(id); panelMode='note'; $('panel').dataset.mode='note';
  var n=find(id); if(!n)return; pickedId=id;
  var p=$('panel'); p.textContent='';
  var hd=el('div','ph');
  var t=el('input','ttl');t.value=n.title||'';t.placeholder='Name it';t.setAttribute('aria-label','Title');
  t.oninput=function(){n.title=t.value;save();renderYear();pv();};
  t.onkeydown=function(e){ if(e.key==='Enter'&&!e.isComposing){ e.preventDefault(); closePanel(); } };
  hd.appendChild(t);
  /* back to the small card: the details card and the item's quick card are one thing at two sizes */
  var sm=el('button','ghost icon');sm.title='Smaller';sm.setAttribute('aria-label','Back to the small card');
  sm.appendChild(svgEl('<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="4 14 10 14 10 20"/><polyline points="20 10 14 10 14 4"/><line x1="14" x2="21" y1="10" y2="3"/><line x1="3" x2="10" y1="21" y2="14"/></svg>'));
  sm.onclick=function(){ var pt=ANCHORPT, it=itemEl(n.id), r=it?it.getBoundingClientRect():null; closePanel(); itemPop(n, r?Math.min(Math.max(r.left,(pt?pt.x:r.left)-60),r.right):($('panel').getBoundingClientRect().left), r?r.bottom+8:120, false, r); };
  hd.appendChild(sm);
  var x=closeBtn();x.setAttribute('aria-label','Close');x.onclick=closePanel;hd.appendChild(x);
  p.appendChild(hd);

  var f=el('div','fld');f.appendChild(el('div','l','What it is'));
  var sg=el('div','seg3');
  [['one','Single date'],['span','Span'],['some','Sometime']].forEach(function(o){
    var b=el('button',kindOf(n)===o[0]?'on':'',o[1]);
    b.onclick=function(){
      var k=kindOf(n);
      if(o[0]==='one'){ if(!n.start){n.start=(n.month||Y+'-01')+'-01';} delete n.end; delete n.month; }
      if(o[0]==='span'){ if(!n.start){n.start=(n.month||Y+'-01')+'-01';} if(!n.end||n.end===n.start)n.end=addDays(n.start,2); delete n.month; }
      if(o[0]==='some'){ if(n.start)n.month=n.start.slice(0,7); delete n.start; delete n.end; }
      save();renderYear();openNote(n.id);
    };
    sg.appendChild(b);
  });
  f.appendChild(sg);p.appendChild(f);

  var k=kindOf(n);
  if(k==='some'){
    var fm=el('div','fld');var lm=el('label','','Month');var im=el('input','num');im.type='month';im.value=n.month||'';im.id='f-month';lm.htmlFor='f-month';
    im.onchange=function(){if(im.value){n.month=im.value;save();renderYear();pv();}};
    fm.appendChild(lm);fm.appendChild(im);fm.appendChild(el('div','small','Drag it from the Sometime column onto a day once you know the date.'));p.appendChild(fm);
  } else {
    var two=el('div','two');
    var f1=el('div','fld');var l1=el('label','','Start');var i1=el('input','num');i1.type='date';i1.value=n.start;i1.id='f-start';l1.htmlFor='f-start';
    i1.onchange=function(){ if(!i1.value)return; var len=n.end?diff(n.start,n.end):0; n.start=i1.value; if(n.end)n.end=addDays(n.start,len); save();renderYear();openNote(n.id); };
    f1.appendChild(l1);f1.appendChild(i1);two.appendChild(f1);
    if(k==='span'){
      var f2=el('div','fld');var l2=el('label','','End');var i2=el('input','num');i2.type='date';i2.value=n.end;i2.min=n.start;i2.id='f-end';l2.htmlFor='f-end';
      i2.onchange=function(){ if(!i2.value)return; n.end=i2.value<n.start?n.start:i2.value; if(n.end===n.start)delete n.end; save();renderYear();openNote(n.id); };
      f2.appendChild(l2);f2.appendChild(i2);two.appendChild(f2);
    }
    p.appendChild(two);
    p.appendChild(el('div','small num',k==='span'?(diff(n.start,n.end)+1)+' days':nice(n.start)));
  }

  var fc=el('div','fld');fc.appendChild(el('div','l','Category'));var cp=el('div','catpick');
  var none=el('button','chip'+(!n.category?' on':''),'None');none.onclick=function(){n.category='';save();renderYear();openNote(n.id)};cp.appendChild(none);
  S.cats.forEach(function(c){var b=el('button','chip'+(n.category===c.id?' on':''));b.dataset.cat=c.id;b.title='Right-click to edit';b.appendChild(mk(c.mark));b.appendChild(activeDocument.createTextNode(c.name));
    b.onclick=function(){n.category=c.id;S.lastCat=c.id;save();renderYear();openNote(n.id)};cp.appendChild(b);});
  var addc=el('button','chip','+');addc.classList.add('u-border-style-dashed');addc.classList.add('u-min-width-36px');addc.classList.add('u-justify-content-center');addc.title='New category';addc.setAttribute('aria-label','New category');
  addc.onclick=function(){ var used=S.cats.map(function(k){return k.mark}); var nc={id:uid(),name:'New category',mark:MARKS.filter(function(x){return used.indexOf(x)<0})[0]||MARKS[0]};
    HOOKS.madeCat.forEach(function(f){ f(nc,n); }); S.cats.push(nc); n.category=nc.id; S.lastCat=nc.id; save(); renderCats(); renderYear(); openNote(n.id);
    var chip=$('panel').querySelector('.chip[data-cat="'+nc.id+'"]'); var r=(chip||addc).getBoundingClientRect(); catPop(nc, r.left, r.bottom+6); };
  cp.appendChild(addc);
  fc.appendChild(cp);p.appendChild(fc);

  /* where the platform can put the note's own editor in the panel (Obsidian), the note is edited right there: properties, Plan, Reflection and anything else in it */
  var ed=false;
  if(PF.noteEditor){ var fe=el('div','fld');fe.appendChild(labWithGear('Note'));var slot=el('div','noteslot');fe.appendChild(slot);p.appendChild(fe); ed=PF.noteEditor(n,slot); if(!ed)fe.remove(); }
  if(!ed)  [['plan','Plan','What it is, what to prepare'],['reflection','Reflection','After it happens: what stood out?']].forEach(function(q){
    var ff=el('div','fld');var lb=el('label','',q[1]);var ta=el('textarea');ta.id='f-'+q[0];lb.htmlFor=ta.id;ta.placeholder=q[2];ta.value=n[q[0]]||'';
    ta.oninput=function(){n[q[0]]=ta.value;save();pv();};ff.appendChild(lb);ff.appendChild(ta);p.appendChild(ff);rich(ta,n.id);
  });

  /* the web app shows the Markdown it will export; a platform that lives next to the notes (Obsidian) draws the properties instead */
  var fp=el('div','fld'), pv;
  if(ed){ pv=function(){}; }
  else {
    if(PF.notePreview){ fp.appendChild(labWithGear('Properties')); var pbox=el('div','props'); fp.appendChild(pbox); pv=function(){ PF.notePreview(n,pbox); }; }
  else { fp.appendChild(labWithGear('In Obsidian, this becomes')); var pre=el('pre','pre num'); fp.appendChild(pre); pv=function(){ pre.textContent='Linear/'+fileName(n,{})+'\n'+noteText(n); }; }
  p.appendChild(fp);
  }
  pv();
  /* Private (Nick, Dec 16): keep the event, show a stand-in name on the calendar (e.g. "Gathering"), or no name at all. The note keeps its title. */
  var hn=el('label','chk');hn.classList.add('u-margin-top-14px');var hc=el('input');hc.type='checkbox';hc.checked=!!n.hide;
  var hw=el('div','privas'), hi=el('input'); hi.type='text'; hi.placeholder='Leave empty to show no name'; hi.value=typeof n.hide==='string'?n.hide:''; hi.setAttribute('aria-label','Show it on the calendar as');
  hw.appendChild(el('span','small','Show it on the calendar as')); hw.appendChild(hi); hw.hidden=!n.hide;
  hc.onchange=function(){ if(hc.checked){ n.hide=hi.value.trim()||true; hw.hidden=false; hi.focus(); } else { delete n.hide; hw.hidden=true; } save(); renderYear(); pv(); };
  hi.oninput=function(){ if(!hc.checked)return; n.hide=hi.value.trim()||true; save(); renderYear(); pv(); };
  hn.appendChild(hc);hn.appendChild(activeDocument.createTextNode('Keep it private on the calendar'));p.appendChild(hn);p.appendChild(hw);

  var ft=el('div','pfoot');
  var ok=el('button','primary');ok.appendChild(activeDocument.createTextNode(fresh||p.dataset.fresh===n.id?'Create':'Done'));ok.appendChild(el('span','kbd',KEYS()));
  if(fresh)p.dataset.fresh=n.id;
  ok.onclick=closePanel;
  var del=el('button','danger','Delete');
  del.onclick=function(){ if(del.dataset.sure){ var hd=holDrop(n); S.notes=S.notes.filter(function(x){return x.id!==n.id}); pickedId=null; save(); $('panel').classList.remove('open'); renderYear(); toast(hd?n.title.trim()+' is off your calendar, every year':'Deleted'); } else { del.dataset.sure=1; del.textContent='Delete for good?'; } };
  ft.appendChild(ok);ft.appendChild(del);p.appendChild(ft);

  p.classList.add('open'); renderYear(); p.scrollTop=keepScroll; anchorPanel(id);
  if(fresh)t.focus({preventScroll:true});
}

/* ---------- year note ---------- */
function openYear(){
  $('yearNote').classList.add('on');
  closeSettings();
  dropEmpty(); pickedId=null; panelMode='year'; $('panel').dataset.mode='year'; $('panel').scrollTop=0;
  var yn=S.years[Y]||(S.years[Y]={intentions:'',reflection:''});
  var p=$('panel');p.textContent='';
  var hd=el('div','ph');hd.appendChild(el('h2','',yearNote(Y)));var x=closeBtn();x.setAttribute('aria-label','Close');x.onclick=closePanel;hd.appendChild(x);p.appendChild(hd);
  p.appendChild(el('div','small','The note for the whole year. It exports as '+yearNote(Y)+'.md, so it never clashes with a '+Y+' note you already have.'));
  if(PF.pickNote){ var rv=(S.set.review||{})[Y], rr=el('div','small yrev');   /* the review note, here now that the year note has no menu (Dec 7) */
    if(rv){ var rl=el('a','',rv.replace(/^.*\//,'').replace(/\.md$/,'')); rl.href='#'; rl.onclick=function(e){ e.preventDefault(); PF.openPath(rv); }; rr.appendChild(activeDocument.createTextNode('Review note: ')); rr.appendChild(rl); rr.appendChild(activeDocument.createTextNode(' \u00b7 ')); }
    var ch=el('a','',rv?'change':'Choose a review note for '+Y+'\u2026'); ch.href='#'; ch.onclick=function(e){ e.preventDefault(); pickReview(); }; rr.appendChild(ch); p.appendChild(rr); }
  [['intentions','Intentions','Themes, hopes and anchors for '+Y],['reflection','Reflection','Looking back on '+Y]].forEach(function(q){
    var ff=el('div','fld');var lb=el('label','',q[1]);var ta=el('textarea');ta.id='y-'+q[0];lb.htmlFor=ta.id;ta.placeholder=q[2];ta.value=yn[q[0]]||'';ta.classList.add('u-min-height-160px');
    ta.oninput=function(){yn[q[0]]=ta.value;save();};ff.appendChild(lb);ff.appendChild(ta);p.appendChild(ff);rich(ta,'year:'+Y);
  });
  unanchor(); p.classList.add('open');renderYear();
}


/* ---------- the Year menu (Nov 30): the year note, the year at a glance, and one review note you pick per year ---------- */
function pickReview(){ PF.pickNote(function(path){ S.set.review=S.set.review||{}; S.set.review[Y]=path; save(); toast('Review note for '+Y+' set'); }); }

function focusGlance(y){ var tot={}, mon=[], any=0, ndays=0, keys=focusKeys(), d=new Date(y,0,1);
  for(var m=0;m<12;m++)mon.push({});
  while(d.getFullYear()===y){ var ds=iso(d), w=focusAt(ds); ndays++; if(w.length){ any++; w.forEach(function(x){ tot[x.f.eff]=(tot[x.f.eff]||0)+x.w; mon[d.getMonth()][x.f.eff]=(mon[d.getMonth()][x.f.eff]||0)+x.w; }); } d.setDate(d.getDate()+1); }
  if(!any)return null; var sum=Object.keys(tot).reduce(function(a,k){ return a+tot[k]; },0), order=Object.keys(tot).sort(function(a,b){ return tot[b]-tot[a]; });
  var f=el('div','fld gfocus gbox'), l=el('div','l','Focus '), HELP='Days you marked as focus on an effort. A day shared between efforts counts by its shares, so the percentages are of all your focus days.';
  var qb=el('button','qhelp','?'), qt=el('div','small qtext',HELP); qb.title=HELP; qb.setAttribute('aria-label','How this is worked out'); qt.hidden=true; qb.onclick=function(){ qt.hidden=!qt.hidden; }; l.appendChild(qb); f.appendChild(l); f.appendChild(qt);
  f.appendChild(el('div','small num',any+' of '+ndays+' days had a focus ('+Math.round(any/ndays*100)+'%)'));
  order.forEach(function(k){ var r=el('div','gbar'), nm=el('span','gname'), sw=el('span','fsw'); sw.style.backgroundImage=placeBg(keys[k]); nm.appendChild(sw); nm.appendChild(activeDocument.createTextNode(' '+k)); r.appendChild(nm);
    var t=el('span','gtrack'), fl=el('span','gfill'); fl.style.width=(tot[k]/sum*100).toFixed(1)+'%'; fl.style.backgroundImage=placeBar(keys[k]); t.appendChild(fl); r.appendChild(t);
    var dd=Math.round(tot[k]*10)/10; r.appendChild(el('span','gnum num',dd+' d · '+Math.round(tot[k]/sum*100)+'%')); f.appendChild(r); });
  /* day by day (Nick, Dec 16): twelve thin rows like Where you were, each day colored by its effort; a day shared between efforts splits by its shares */
  var st=el('div','gmonths gfdays'), sd=function(k){ return nice(k).replace(/^\w+, /,'').replace(/, \d{4}$/,''); };
  var dayW={}, dd0=new Date(y,0,1); while(dd0.getFullYear()===y){ var ds0=iso(dd0); dayW[ds0]=focusAt(ds0).map(function(x){ return {k:x.f.eff,w:x.w}; }); dd0.setDate(dd0.getDate()+1); }
  var sig=function(ds){ return (dayW[ds]||[]).map(function(x){ return x.k+':'+x.w; }).join('|'); };
  MNL.forEach(function(mn,m){ var row=el('div','gmr'); row.appendChild(el('span','gml',mn.slice(0,3))); var line=el('div','gml2'), dim=new Date(y,m+1,0).getDate(), d=1;
    while(d<=dim){ var ds=y+'-'+pad(m+1)+'-'+pad(d), sg=sig(ds), e=d; while(e<dim&&sig(y+'-'+pad(m+1)+'-'+pad(e+1))===sg)e++; var n=e-d+1, W=dayW[ds]||[];
      if(!W.length){ var z=el('span','gsr none'); z.style.flexGrow=n; line.appendChild(z); }
      else { var tw=W.reduce(function(a,x){ return a+x.w; },0); W.forEach(function(x){ var seg=el('span','gsr'); seg.style.flexGrow=n*x.w/tw; seg.style.backgroundImage=placeBar(keys[x.k]);
        seg.dataset.air=x.k+(W.length>1?' (shared)':'')+' \u00b7 '+n+(n===1?' day':' days')+' \u00b7 '+sd(ds)+(n>1?' \u2013 '+sd(y+'-'+pad(m+1)+'-'+pad(e)):''); line.appendChild(seg); }); }
      d=e+1; }
    if(dim<31){ var gap=el('span','gsr gap'); gap.style.flexGrow=31-dim; line.appendChild(gap); }
    row.appendChild(line); st.appendChild(row); });
  var stl=el('div','l','Your focus throughout the year'); stl.classList.add('u-margin-top-14px'); f.appendChild(stl); f.appendChild(st); return f; }
var GY=null;   /* the year the summary shows; ‹ › and the arrow keys step it */
function openGlance(y){ GY=y||Y; setHdr();
  closeSettings(); dropEmpty(); pickedId=null; panelMode='glance'; $('panel').dataset.mode='glance'; $('panel').scrollTop=0;
  $('glanceBtn').classList.add('on'); $('yearNote').classList.add('on');
  var p=$('panel'); p.textContent='';
  var hd=el('div','ph'); var gp=el('button','gstep'), gn=el('button','gstep'); gp.replaceChildren(svgEl(chev('l'))); gn.replaceChildren(svgEl(chev('r'))); gp.title='Previous year (\u2190)'; gn.title='Next year (\u2192)'; gp.setAttribute('aria-label','Previous year'); gn.setAttribute('aria-label','Next year'); gp.onclick=function(){ openGlance(GY-1); }; gn.onclick=function(){ openGlance(GY+1); };
  var gt=el('div','gtitle'); gt.appendChild(gp); gt.appendChild(el('h2','',GY+' at a glance')); gt.appendChild(gn); hd.appendChild(gt); var x=closeBtn(); x.setAttribute('aria-label','Close'); x.onclick=closePanel; hd.appendChild(x); p.appendChild(hd);
  /* Focus (Nick, Nov 30): where your attention went this year, by effort, weighted by shares; and month by month */
  var fsec=PF.advanced?focusGlance(GY):null; if(fsec)p.appendChild(fsec);   /* Focus always first, then Where you were (Nick, Dec 16) */
  var days=whereDays(GY), n=days.length, tally={}, unknown=0;
  days.forEach(function(d){ if(d.place) tally[d.place]=(tally[d.place]||0)+1; else unknown++; });
  var w=el('div','fld'), wl=el('div','l','Where you were '), HELP='These are calculated from the location category, and if you use the travel category (i.e., showing your flights to and from different locations), that will also inform the analysis of where you were.';
  var qb=el('button','qhelp','?'), qt=el('div','small qtext',HELP); qb.title=HELP; qb.setAttribute('aria-label','How this is worked out'); qb.setAttribute('aria-expanded','false'); qt.hidden=true;
  qb.onclick=function(){ qt.hidden=!qt.hidden; qb.setAttribute('aria-expanded',!qt.hidden); }; wl.appendChild(qb); if(PF.advanced){ var al=el('button','plopen','Across the years \u2192'); al.onclick=function(){ openPlacesLife(); }; wl.appendChild(al); } w.appendChild(wl); w.appendChild(qt);
  var pk0=placeKeys();
  var rows=Object.keys(tally).sort(function(a,b){ return tally[b]-tally[a]; });
  if(unknown) rows.push('');
  rows.forEach(function(k){ var c=k?tally[k]:unknown, r=el('div','gbar'+(k?'':' unknown'));
    var gnm=el('span','gname'+(k?' gpl':''),k?'':'Not known'); if(k){ var psw=el('span','fsw'); psw.style.backgroundImage=placeBg(pk0[k]||'dk'); gnm.appendChild(psw); gnm.appendChild(activeDocument.createTextNode(' '+k)); airAttr(gnm,k); } r.appendChild(gnm); var t=el('span','gtrack'); var f=el('span','gfill'); f.style.width=(c/n*100).toFixed(1)+'%'; if(k)f.style.backgroundImage=placeBar(pk0[k]||'dk'); t.appendChild(f); r.appendChild(t);   /* colored like every other bar here (Nick, Dec 16) */
    r.appendChild(el('span','gnum num',c+' d · '+Math.round(c/n*100)+'%')); w.appendChild(r); });
  var wbox=el('div','gbox'); wbox.appendChild(w); p.appendChild(wbox);   /* Focus and Where you were each sit in a soft box (Nick, Dec 16) */
  /* stretches (Nick, Nov 30): the whole year as one thin colored strip, a run per stretch; hover names it */
  var st=el('div','fld'); st.appendChild(el('div','l','Where you were throughout the year')); var strip=el('div','gstrip'), pk=placeKeys(), sd=function(k){ return nice(k).replace(/^\w+, /,'').replace(/, \d{4}$/,''); };
  /* twelve thin rows, one per month, day by day (Nick, Nov 30); a stretch running over a month's end carries on in the next row and hovers with its whole length */
  var runs=[], run=null; days.forEach(function(d){ if(run&&d.place===run.p){ run.to=d.day; run.n++; return; } run={p:d.place,from:d.day,to:d.day,n:1}; runs.push(run); });
  var byDay={}; runs.forEach(function(r){ var x=parse(r.from); for(var q=0;q<r.n;q++){ byDay[iso(x)]=r; x.setDate(x.getDate()+1); } });
  strip.className='gmonths';
  MNL.forEach(function(mn,m){ var row=el('div','gmr'); row.appendChild(el('span','gml',mn.slice(0,3))); var line=el('div','gml2'), dim=new Date(GY,m+1,0).getDate(), cur=null, seg=null;
    for(var dd=1;dd<=dim;dd++){ var r=byDay[GY+'-'+pad(m+1)+'-'+pad(dd)]; if(r!==cur||!seg){ cur=r; seg=el('span','gsr'+(r&&r.p?'':' none')); seg.classList.add('u-flex-grow-0'); if(r&&r.p)seg.style.backgroundImage=placeBar(pk[r.p]||'dk');
        if(r)seg.dataset.air=(r.p||'Not known')+' \u00b7 '+r.n+(r.n===1?' day':' days')+' \u00b7 '+sd(r.from)+(r.to!==r.from?' \u2013 '+sd(r.to):''); line.appendChild(seg); }
      seg.style.flexGrow=+seg.style.flexGrow+1; }
    if(dim<31){ var gap=el('span','gsr gap'); gap.style.flexGrow=31-dim; line.appendChild(gap); }
    row.appendChild(line); strip.appendChild(row); });
  st.appendChild(strip); wbox.appendChild(st);
  /* travel */
  var legs=S.notes.filter(function(n){ return n.start&&n.start.slice(0,4)==String(GY)&&travelish(n)&&rt(n); });
  var tdays={}; legs.forEach(function(n){ tdays[n.start]=1; });
  var tv=el('div','fld'); tv.appendChild(el('div','l','Travel')); tv.appendChild(el('div','num',legs.length+' flights on '+Object.keys(tdays).length+' days')); p.appendChild(tv);
  /* days per category */
  var cd={}, ys=GY+'-01-01', ye=GY+'-12-31';
  S.notes.forEach(function(n){ if(!n.start||!n.category)return; var a=n.start>ys?n.start:ys, b=(n.end||n.start)<ye?(n.end||n.start):ye; if(a>b)return;
    var k=Math.round((Date.parse(b)-Date.parse(a))/864e5)+1; cd[n.category]=(cd[n.category]||0)+k; });
  var cf=el('div','fld'); cf.appendChild(el('div','l','Days per category'));
  S.cats.forEach(function(c){ if(!cd[c.id])return; var r=el('div','gcat'); r.appendChild(mk(c.mark)); r.appendChild(el('span','',c.name)); r.appendChild(el('span','gnum num',cd[c.id]+' d')); cf.appendChild(r); });
  p.appendChild(cf);
  var ed={}; S.notes.forEach(function(n){ if(!n.start||!n.effort)return; var a=n.start>ys?n.start:ys, b=(n.end||n.start)<ye?(n.end||n.start):ye; if(a>b)return;
    var k=Math.round((Date.parse(b)-Date.parse(a))/864e5)+1; n.effort.forEach(function(x){ ed[x]=(ed[x]||0)+k; }); });
  if(PF.advanced&&Object.keys(ed).length){ var ef=el('div','fld'); ef.appendChild(el('div','l','Days per effort'));
    Object.keys(ed).sort(function(a,b){return ed[b]-ed[a]}).forEach(function(x){ var r=el('div','gcat'); r.appendChild(el('span','','↳')); r.appendChild(el('span','',x)); r.appendChild(el('span','gnum num',ed[x]+' d')); ef.appendChild(r); }); p.appendChild(ef); }
  unanchor(); p.classList.add('open'); renderYear();
}
/* ---------- settings ---------- */
var pickNote=null, panelMode=null;
/* a surface can add its own offer around what the book unlocks (the web app's unlock.js, Dec 24); null in the plugin and on special calendars */
var EXTRA=null;
/* the plugin's own offer under a locked mark (src/plugin/unlock.js, Dec 24): OFFER(box, category, onPick, mark) */
var OFFER=null, pickMark=null;
/* and its Advanced section for someone without the book: ADVOFFER(panel) */
var ADVOFFER=null;
function markGrid(c,onPick,noteKey){
  var pk=el('div','mpick');pk.setAttribute('role','group');pk.setAttribute('aria-label','Choose a mark for '+c.name);
  var ra=el('div','mrowp'), r1=el('div','mrowp'), r2=el('div','mrowp'), r3=el('div','mrowp'), r4=el('div','mrowp'), r5=el('div','mrowp'), r6=el('div','mrowp'), r7=el('div','mrowp'), r8=el('div','mrowp'), r9=el('div','mrowp');
  function opt(m,row,lock){var o=el('button',(m===c.mark?'on':'')+(lock?' locked':''));o.appendChild(mk(m));o.setAttribute('aria-label',markName(m)+(lock?' (book bonus, locked)':''));o.title=markName(m)+(lock?' · book bonus':'');
    o.onclick=function(){ if(lock){ if(EXTRA)EXTRA.wear(c,m); pickMark=m; pickNote=noteKey; onPick(null); return; } if(EXTRA)EXTRA.clear(); c.mark=m;pickNote=null;save();renderCats();renderYear();onPick(m);};row.appendChild(o);}
  MARKS.forEach(function(m){opt(m,r1,false)});
  ALTS.forEach(function(m){ if(m===c.mark)opt(m,ra,false); });   /* Alt retired (Nick, Dec 23): only a category already wearing one still shows it */
  BONUS.forEach(function(m,i){opt(m,i<6?r2:r3,!bonusOn())});
  HARDCOVER.forEach(function(m,i){opt(m,i<6?r4:r5,!hardOn())});
  READER.forEach(function(m,i){ if(m===c.mark)opt(m,i<6?r6:r7,false); });   /* Word of Mouth is saved for later (Nick, Dec 23): only a category already wearing one still shows it */
  RADIALS.forEach(function(m){ if(glowsOn()||m===c.mark)opt(m,r8,!bonusOn()&&m!==c.mark); });
  REDS.forEach(function(m){ if(glowsOn()||m===c.mark)opt(m,r9,!bonusOn()&&m!==c.mark); });
  function tag(s){ var x=el('div','tag',s); x.classList.add('u-margin-4px-0-0'); return x; }
  pk.appendChild(r1);if(ra.firstChild){ pk.appendChild(tag('Alt'));pk.appendChild(ra); }if(EXTRA)EXTRA.frame(pk,[r2,r3],[r4,r5]); else { pk.appendChild(tag('Book bonus'));pk.appendChild(r2);pk.appendChild(r3);
  pk.appendChild(tag('Hardcover'));pk.appendChild(r4);pk.appendChild(r5); }if(r6.firstChild||r7.firstChild){ pk.appendChild(r6);pk.appendChild(r7); } if(r8.firstChild||r9.firstChild){ pk.appendChild(tag('Glows and red'));pk.appendChild(r8);pk.appendChild(r9); }
  var gl=el('button','glowtog',glowsOn()?'Hide the glows and red':'Show the glows and red'); gl.type='button'; gl.onclick=function(e){ e.stopPropagation(); S.set.glows=!glowsOn(); save(); onPick(null); }; pk.appendChild(gl);
  if(EXTRA){ if(pickNote===noteKey)EXTRA.note(pk,c,onPick); }
  else if(OFFER){ if(pickNote===noteKey&&!(bonusOn()&&hardOn()))OFFER(pk,c,onPick,pickMark); }
  else if(pickNote===noteKey&&!(bonusOn()&&hardOn())){
    var nt=el('div','mnote');nt.appendChild(el('div','','Bonus marks come with the Linking Your Thinking book. Pre-order it, email your receipt, and we’ll send you a code.'));
    var pl=el('a','','See the LYT BookPass →');pl.href='https://lytlinearcalendar.com/pricing/';pl.target='_blank';pl.rel='noopener';pl.classList.add('u-display-inline-block','u-margin-top-6px','u-font-weight-700');nt.appendChild(pl);
    var cr=el('div','row');cr.classList.add('u-margin-top-8px');
    var ci=el('input');ci.placeholder='Have a code?';ci.setAttribute('aria-label','Unlock code');ci.classList.add('u-flex-1');ci.classList.add('u-min-width-0');ci.classList.add('u-padding-6px-8px');ci.classList.add('u-font-size-13px');
    var cb=el('button','','Unlock');cb.classList.add('u-padding-6px-12px');cb.classList.add('u-font-size-13px');cb.classList.add('u-flex-none');cb.classList.add('u-white-space-nowrap');   /* the field never squeezes the button */
    var msg=el('div','small');
    function tryCode(){ checkCode(ci.value).then(function(ok){ if(ok){ S.unlocked=true;S.unlockVia='code';pickNote=null;save();toast('Bonus marks unlocked');onPick(null); } else { msg.textContent='That code didn’t work.'; } }); }
    cb.onclick=tryCode; ci.onkeydown=function(e){if(e.key==='Enter'){e.preventDefault();e.stopPropagation();tryCode();}};
    cr.appendChild(ci);cr.appendChild(cb);nt.appendChild(cr);nt.appendChild(msg);pk.appendChild(nt);
  }
  return pk;
}
function refreshPanel(){ if(!$('panel').classList.contains('open'))return; if(panelMode==='note'&&pickedId)openNote(pickedId); else if($('setdd').classList.contains('open'))openSettings(); }
var CODES=['bd11ba115434b55ceff477bb8e61dc094bcfca09ece004db557973ba6289ca0e'];
function checkCode(v){
  v=(v||'').trim().toLowerCase(); if(!v||!window.crypto||!crypto.subtle)return Promise.resolve(false);
  return crypto.subtle.digest('SHA-256',new TextEncoder().encode(v)).then(function(b){var h=[].map.call(new Uint8Array(b),function(x){return ('0'+x.toString(16)).slice(-2)}).join('');return CODES.indexOf(h)>=0;});
}
function KEYS(){ return PF.mac?'⌘↵':'Ctrl ↵'; }
/* keep a pop-up on screen: placed once at (x,y), then re-fitted whenever its content grows (the unlock box, a date picker…) */
function keepIn(p,x,y){ function fit(){ if(!p.isConnected)return; if(mobTop(p))return; var r=p.getBoundingClientRect();
    p.style.left=Math.max(8,Math.min(x,innerWidth-r.width-8))+'px'; p.style.top=Math.max(8,Math.min(y,innerHeight-r.height-8))+'px'; }
  fit(); watchVV(fit,p); if(window.ResizeObserver){ var ro=new ResizeObserver(fit); ro.observe(p); } }
/* the small card never covers the item it belongs to (Nov 30): below and to the right when there's room,
   else to its right, else to its left, else above; only when none fits does it sit where it can */
/* on a phone a card sits at the top of what's visible, so the keyboard never covers it (Nick, Dec 5) */
function mobTop(p){ if(!isMob())return false; var vv=window.visualViewport, top=vv?vv.offsetTop:0, w=p.getBoundingClientRect().width; p.style.left=Math.max(8,(innerWidth-w)/2)+'px'; p.style.top=(top+8)+'px'; p.style.maxHeight=((vv?vv.height:innerHeight)-16)+'px'; p.classList.add('u-overflow-y-auto'); return true; }
function watchVV(fit,p){ var vv=window.visualViewport; if(!vv)return; var f=function(){ if(!p.isConnected){ vv.removeEventListener('resize',f); vv.removeEventListener('scroll',f); return; } fit(); }; vv.addEventListener('resize',f); vv.addEventListener('scroll',f); }
function keepNear(p,ar,x){ function fit(){ if(!p.isConnected)return; if(mobTop(p))return; var r=p.getBoundingClientRect(), w=r.width, h=r.height, W=innerWidth, H=innerHeight, g=8, L, T;
    var cx=function(v){return Math.max(g,Math.min(v,W-w-g))}, cy=function(v){return Math.max(g,Math.min(v,H-h-g))};
    if(ar.bottom+g+h<=H-g){ L=cx(x); T=ar.bottom+g; }
    else if(ar.right+g+w<=W-g){ L=ar.right+g; T=cy(ar.top); }
    else if(ar.left-g-w>=g){ L=ar.left-g-w; T=cy(ar.top); }
    else if(ar.top-g-h>=g){ L=cx(x); T=ar.top-g-h; }
    else { L=cx(x); T=cy(ar.bottom+g); }
    p.style.left=L+'px'; p.style.top=T+'px'; }
  fit(); watchVV(fit,p); if(window.ResizeObserver){ var ro=new ResizeObserver(fit); ro.observe(p); } }
var popEl=null;
function closePop(){ if(!popEl)return; if(EXTRA)EXTRA.drop(); if(popEl.__flush)popEl.__flush(); var fid=popEl.dataset.fresh; popEl.remove();popEl=null;
  if(fid){ var fn=find(fid); if(fn&&!(fn.title||'').trim()&&!(fn.plan||'').trim()&&!(fn.reflection||'').trim()){ S.notes=S.notes.filter(function(x){return x.id!==fid}); save(); } }pickNote=null;renderCats();renderYear();refreshPanel(); }
var cpEl=null;
function closeCat(){ if(!cpEl)return; if(EXTRA)EXTRA.drop(); cpEl.remove();cpEl=null;pickNote=null;renderCats();renderYear();refreshPanel(); if(popEl&&popEl._rebuild)popEl._rebuild(); }
function catPop(c,x,y){
  if(cpEl){cpEl.remove();cpEl=null;}
  var p=el('div','pop cat');p.classList.add('u-z-index-90');p.setAttribute('role','dialog');p.setAttribute('aria-label','Edit category');
  var hd=el('div','row');hd.appendChild(el('div','l','Edit category'));
  /* this category's state, on the same line (Nick, Nov 30): the current one is marked; the others read as what they would do */
  var st=el('span','catstate'); function drawState(){ st.textContent=''; var h=S.hidden.indexOf(c.id)>=0, g=(S.set.gone||[]).indexOf(c.id)>=0, cur=!h?'on':g?'off':'muted';
    [['on','On','On'],['muted','Mute','Mute'],['off','Off','Off']].forEach(function(o){ var b=el('button','alb'+(cur===o[0]?' on':''),cur===o[0]?o[1]:o[2]); b.setAttribute('aria-pressed',cur===o[0]);
      b.onclick=function(e){ e.stopPropagation(); var H=S.hidden.filter(function(x){return x!==c.id}), G=(S.set.gone||[]).filter(function(x){return x!==c.id}); if(o[0]!=='on')H.push(c.id); if(o[0]==='off')G.push(c.id); S.hidden=H; S.set.gone=G; save(); renderCats(); renderYear(); drawState(); }; st.appendChild(b); }); }
  drawState(); hd.appendChild(st);
  var cb=closeBtn();cb.classList.add('u-margin-left-auto');cb.classList.add('u-width-32px');cb.classList.add('u-height-32px');cb.onclick=closeCat;hd.appendChild(cb);p.appendChild(hd);
  var nm=el('input');nm.value=c.name;nm.setAttribute('aria-label','Category name');
  nm.oninput=function(){c.name=nm.value;save();renderCats();};
  nm.onkeydown=function(e){if(e.key==='Enter'){e.preventDefault();closeCat();}};
  p.appendChild(nm);
  p.appendChild(el('div','l','Shape and colour'));
  var holder=el('div');p.appendChild(holder);
  function draw(){holder.textContent='';holder.appendChild(markGrid(c,function(){draw();},'pop'));}
  draw();
  var used=S.notes.filter(function(n){return n.category===c.id}).length;
  var del=el('button','danger','Delete category');del.classList.add('u-align-self-flex-start');del.classList.add('u-margin-top-4px');
  var warn=el('div','small');
  del.onclick=function(){
    if(!del.dataset.sure){ del.dataset.sure=1; del.textContent='Delete “'+(c.name||'category')+'” for good';
      warn.textContent=used?used+(used===1?' item keeps its dates but loses this category.':' items keep their dates but lose this category.'):'Nothing uses it yet.'; return; }
    S.cats=S.cats.filter(function(k){return k.id!==c.id});
    S.notes.forEach(function(n){if(n.category===c.id)n.category='';});
    S.hidden=S.hidden.filter(function(h){return h!==c.id});
    if(S.lastCat===c.id)S.lastCat='';
    save(); toast('Deleted '+(c.name||'category')); closeCat();
  };
  /* how many events use it (Nick, Dec 7: so a leftover from another device can go with confidence) */
  var cnt=el('div','small catcount',(used===1?'1 event':used+' events')+' in this category'); cnt.classList.add('u-margin-top-10px'); p.appendChild(cnt);
  var hc=holCat(), hl=S.set.holOff||[]; if(hc&&hc.id===c.id&&hl.length){ var hb=el('button','u-align-self-flex-start','Bring back '+(hl.length===1?hl[0]:hl.length+' deleted holidays')); hb.title=hl.join(', '); hb.onclick=function(){ delete S.set.holOff; save(); renderYear(); hb.remove(); }; p.appendChild(hb); }
  /* Merge with… (Nick, Dec 6): every item in this category moves to the one you pick, then this one goes */
  var others=S.cats.filter(function(k){ return k.id!==c.id; });
  if(others.length){ var mg=el('button','ghost','Merge with\u2026'); mg.classList.add('u-align-self-flex-start'); mg.classList.add('u-margin-top-8px'); var mrow=el('div','catpick'); mrow.hidden=true; var mnote=el('div','small');
    mg.onclick=function(){ mrow.hidden=!mrow.hidden; mnote.textContent=mrow.hidden?'':(used?'Pick the category its '+used+(used===1?' item moves':' items move')+' to.':'Nothing uses it yet; pick one to fold it into.'); };
    others.forEach(function(k){ var b=el('button','chip'); b.appendChild(mk(k.mark)); b.appendChild(activeDocument.createTextNode(k.name));
      b.onclick=function(){ if(!b.dataset.sure){ [].forEach.call(mrow.children,function(x){ delete x.dataset.sure; x.classList.remove('on'); }); b.dataset.sure=1; b.classList.add('on'); mnote.textContent='Click '+k.name+' again to merge '+(c.name||'this category')+' into it'+(used?' ('+used+(used===1?' item).':' items).'):'.'); return; }
        S.notes.forEach(function(n){ if(n.category===c.id)n.category=k.id; });
        S.cats=S.cats.filter(function(x){ return x.id!==c.id; }); S.hidden=S.hidden.filter(function(h){ return h!==c.id; }); S.set.gone=(S.set.gone||[]).filter(function(h){ return h!==c.id; });
        if(S.lastCat===c.id)S.lastCat=k.id; save(); renderCats(); renderYear(); toast('Merged '+(c.name||'category')+' into '+k.name); closeCat(); };
      mrow.appendChild(b); });
    p.appendChild(mg); p.appendChild(mrow); p.appendChild(mnote); }
  p.appendChild(del);p.appendChild(warn);
  PF.layer.appendChild(p);cpEl=p;
  keepIn(p,x,y);
  nm.focus();nm.select();
}
/* a small month calendar for picking a date (the browser's own picker is blocked in some places) */
function miniCal(host,anchor,val,key,a0,b0,pick){
  var c=el('div','mcal'); c._key=key; c.setAttribute('role','dialog'); c.setAttribute('aria-label','Pick a date');
  var cur=parse(val); cur.setDate(1);
  function draw(){
    c.textContent='';
    var hd=el('div','mch'), pv=el('button','mcn','‹'), nx=el('button','mcn','›'), t=el('span','mct',MNL[cur.getMonth()]+' '+cur.getFullYear());
    pv.setAttribute('aria-label','Previous month'); nx.setAttribute('aria-label','Next month');
    pv.onclick=function(e){e.stopPropagation();cur.setMonth(cur.getMonth()-1);draw();}; nx.onclick=function(e){e.stopPropagation();cur.setMonth(cur.getMonth()+1);draw();};
    hd.appendChild(pv);hd.appendChild(t);hd.appendChild(nx);c.appendChild(hd);
    var g=el('div','mcg');
    ['S','M','T','W','T','F','S'].forEach(function(w){g.appendChild(el('span','mcw',w));});
    for(var i=0;i<cur.getDay();i++)g.appendChild(el('span'));
    var last=new Date(cur.getFullYear(),cur.getMonth()+1,0).getDate();
    for(var d=1;d<=last;d++){ (function(d){ var ds=iso(new Date(cur.getFullYear(),cur.getMonth(),d)), b=el('button','mcd num',d);
      if(ds===val)b.classList.add('on'); else if(ds>=a0&&ds<=b0)b.classList.add('inr'); if(ds===TODAY)b.classList.add('tdy');
      b.setAttribute('aria-label',nice(ds)); b.onclick=function(e){ e.stopPropagation(); c.remove(); pick(ds); }; g.appendChild(b); })(d); }
    c.appendChild(g);
  }
  draw(); host.appendChild(c);
  var hr=host.getBoundingClientRect(), ar=anchor.getBoundingClientRect();
  c.style.top=(ar.bottom-hr.top+6)+'px'; c.style.left=Math.max(8,Math.min(ar.left-hr.left,hr.width-c.offsetWidth-8))+'px';
  var on=c.querySelector('.mcd.on'); (on||c.querySelector('.mcd')).focus();
  return c;
}
function itemPop(n,x,y,fresh,ar){
  if(popEl){popEl.remove();popEl=null;}
  var p=el('div','pop');p.setAttribute('role','dialog');p.setAttribute('aria-label',fresh?'New item':'Edit item');if(fresh)p.dataset.fresh=n.id;
  var hd=el('div','row');var when=n.start?(n.end&&n.end!==n.start?nice(n.start).slice(5)+' – '+nice(n.end).slice(5):nice(n.start)):'Sometime in '+MNL[+n.month.slice(5,7)-1];
  var wh=el('div','l num when');
  /* each date opens a date picker */
  function setDate(key,v){
    if(key==='start'){ var len=n.end?diff(n.start,n.end):0; n.start=v; if(n.end)n.end=addDays(v,len); }
    else { if(v<n.start){ n.end=n.start; n.start=v; } else n.end=v; }
    if(n.end===n.start)delete n.end;
    if(+n.start.slice(0,4)!==Y)S.year=+n.start.slice(0,4);
    save(); renderYear(); if(typeof refreshPanel==='function')refreshPanel(); p._rebuild(); }
  function dbtn(key){ var b=el('button','dbtn',key==='start'?(n.end&&n.end!==n.start?nice(n.start).slice(5):nice(n.start)):nice(n.end).slice(5)); b.title='Pick a date'; b.setAttribute('aria-haspopup','dialog');
    b.onclick=function(e){ e.stopPropagation(); var open=p.querySelector('.mcal'); if(open){ var same=open._key===key; open.remove(); if(same)return; }
      miniCal(p,b,n[key]||n.start,key,n.start,n.end||n.start,function(v){ setDate(key,v); }); };
    return b; }
  if(n.start){ wh.appendChild(dbtn('start')); if(n.end&&n.end!==n.start){ wh.appendChild(activeDocument.createTextNode(' – ')); wh.appendChild(dbtn('end')); } }
  else wh.textContent=when;
  hd.appendChild(wh);var cb=closeBtn();cb.classList.add('u-margin-left-auto');cb.classList.add('u-width-32px');cb.classList.add('u-height-32px');cb.onclick=closePop;hd.appendChild(cb);p.appendChild(hd);
  var nm=el('input');nm.value=n.title||'';nm.placeholder='Name it';nm.setAttribute('aria-label','Title');
  /* typing stays instant (Nov 30: a full redraw per keystroke cost ~150 ms): the item's own labels change now, the save and redraw wait for a pause */
  nm.oninput=function(){ n.title=nm.value; PF.root.querySelectorAll('#year [data-id="'+n.id+'"] .lab:not(.route)').forEach(function(l){ var tg=l.querySelector('.etag'); l.textContent=n.title; if(tg)l.insertBefore(tg,l.firstChild); });
    window.clearTimeout(nm.__t); nm.__t=window.setTimeout(function(){ nm.__t=0; save(); renderYear(); },300); };
  p.__flush=function(){ if(nm.__t){ window.clearTimeout(nm.__t); nm.__t=0; save(); renderYear(); } };
  nm.onkeydown=function(e){if(e.key==='Enter'){e.preventDefault();closePop();}};
  p.appendChild(nm);
  var cp=el('div','catpick');   /* the category sits right under the name: you name a thing, say what kind it is, then act on it */
  S.cats.forEach(function(c){var b=el('button','chip'+(n.category===c.id?' on':''));b.dataset.cat=c.id;b.appendChild(mk(c.mark));b.appendChild(activeDocument.createTextNode(c.name));
    b.onclick=function(){n.category=n.category===c.id?'':c.id;if(n.category)S.lastCat=c.id;save();renderYear();cp.querySelectorAll('.chip[data-cat]').forEach(function(x){x.classList.toggle('on',x.dataset.cat===n.category);}); if(p.__kinds)p.__kinds();};cp.appendChild(b);});
  catsOverflow(cp,[].slice.call(cp.querySelectorAll('.chip[data-cat]')),function(x){ return x.dataset.cat===n.category; });
  var nn=el('button','chip'+(!n.category?' on':''));   /* None, like the panel (Nick, Dec 6) */ nn.appendChild(mk('none')); nn.appendChild(activeDocument.createTextNode('None'));
  nn.onclick=function(){ n.category=''; save(); renderYear(); cp.querySelectorAll('.chip[data-cat]').forEach(function(x){ x.classList.remove('on'); }); nn.classList.add('on'); if(p.__kinds)p.__kinds(); }; cp.appendChild(nn);
  cp.querySelectorAll('.chip[data-cat]').forEach(function(x){ x.addEventListener('click',function(){ nn.classList.toggle('on',!n.category); }); });
  p.appendChild(cp);
  /* Ring (Dec 10, special calendars): a one-day event's gradient ring, on or off */
  if(typeof SP!=='undefined'&&SP&&n.start&&(!n.end||n.end===n.start)){ var rl=el('label','chk exactrow'), rc=el('input'); rc.type='checkbox'; rc.checked=ringOn(n);
    rc.onchange=function(){ n.ring=rc.checked; var h=holCat(), dflt=!(h&&n.category===h.id); if(n.ring===dflt)delete n.ring; save(); renderYear(); };
    rl.appendChild(rc); rl.appendChild(activeDocument.createTextNode('Ring around the mark')); p.appendChild(rl); }
  /* Smart wrap (Dec 10, special calendars): a one-day title on 2 or 3 balanced lines */
  if(typeof SP!=='undefined'&&SP&&n.start&&(!n.end||n.end===n.start)){ var wl=el('label','chk exactrow'), wc=el('input'); wc.type='checkbox'; wc.checked=!!n.wrap;
    wc.onchange=function(){ if(wc.checked)n.wrap=true; else delete n.wrap; save(); renderYear(); };
    wl.appendChild(wc); wl.appendChild(activeDocument.createTextNode('Smart wrap title text')); p.appendChild(wl); }
  /* LIVE tag (Dec 10, option B from the canvas): a small red dot and LIVE after the title */
  if(typeof SP!=='undefined'&&SP&&n.start){ var ll=el('label','chk exactrow'), lc2=el('input'); lc2.type='checkbox'; lc2.checked=!!n.liveTag;
    lc2.onchange=function(){ if(lc2.checked)n.liveTag=true; else delete n.liveTag; save(); renderYear(); };
    ll.appendChild(lc2); ll.appendChild(activeDocument.createTextNode('LIVE tag')); p.appendChild(ll);
    /* LAUNCH tag (Dec 10): the same, in purple with a rocket */
    var la=el('label','chk exactrow'), lc3=el('input'); lc3.type='checkbox'; lc3.checked=!!n.launchTag;
    lc3.onchange=function(){ if(lc3.checked)n.launchTag=true; else delete n.launchTag; save(); renderYear(); };
    la.appendChild(lc3); la.appendChild(activeDocument.createTextNode('LAUNCH tag')); p.appendChild(la); }
  /* Tags (Dec 10, special calendars): every tag in use is a chip to click on or off, like Mark as below (Nick: "just click one");
     a dashed + adds a new one. An event can carry several, across categories; the header's view pills show events by tag */
  if(typeof SP!=='undefined'&&SP){ var tr=el('div','kindrow tagrow2'); tr.appendChild(el('span','l','Tags'));
    var drawTags=function(){ [].slice.call(tr.querySelectorAll('.chip,input')).forEach(function(x){ x.remove(); });
      var AL=S.tagAlias||{}, all={}; (SP.views||[]).forEach(function(v){ (v.tags||[]).forEach(function(t){ all[AL[t]||t]=1; }); }); S.notes.forEach(function(x){ (x.tags||[]).forEach(function(t){ all[t]=1; }); });
      Object.keys(all).forEach(function(t){ var on=(n.tags||[]).indexOf(t)>=0, b=el('button','chip kind tagchip2'+(on?' on':''),t); b.type='button'; b.setAttribute('aria-pressed',on);
        b.onclick=function(e){ e.stopPropagation(); n.tags=n.tags||[]; var k=n.tags.indexOf(t); if(k>=0)n.tags.splice(k,1); else n.tags.push(t); if(!n.tags.length)delete n.tags; save(); renderYear(); drawTags(); };
        /* right-click renames the tag everywhere (Nick, Dec 10); a view pill that looked for the old name follows it */
        b.oncontextmenu=function(e){ e.preventDefault(); e.stopPropagation(); var ri=el('input'); ri.type='text'; ri.className='tagnew'; ri.value=t; ri.style.width=Math.max(110,b.offsetWidth)+'px'; b.replaceWith(ri); ri.focus(); ri.select();
          var fin=false, done=function(keep){ if(fin)return; fin=true; var v=ri.value.trim(); if(keep&&v&&v!==t){
              S.notes.forEach(function(x){ if(!x.tags)return; var k=x.tags.indexOf(t); if(k<0)return; if(x.tags.indexOf(v)>=0)x.tags.splice(k,1); else x.tags[k]=v; });
              var al=S.tagAlias=S.tagAlias||{}; Object.keys(al).forEach(function(o){ if(al[o]===t)al[o]=v; }); (SP.views||[]).forEach(function(vw){ (vw.tags||[]).forEach(function(o){ if(o===t)al[o]=v; }); }); if(al[v]===v)delete al[v];
              save(); renderYear(); } drawTags(); };
          ri.onkeydown=function(ev){ ev.stopPropagation(); if(ev.key==='Enter'){ ev.preventDefault(); done(true); } else if(ev.key==='Escape'){ ev.preventDefault(); done(false); } }; ri.onblur=function(){ done(true); }; };
        b.title='Click to tag this event; right-click to rename'; tr.appendChild(b); });
      var ad=el('button','chip kind addtag','+'); ad.type='button'; ad.title='Add a tag'; ad.setAttribute('aria-label','Add a tag');
      ad.onclick=function(e){ e.stopPropagation(); var ti=el('input'); ti.type='text'; ti.className='tagnew'; ti.placeholder='New tag'; ad.replaceWith(ti); ti.focus();
        var fin=false, done=function(keep){ if(fin)return; fin=true; var v=ti.value.trim(); if(keep&&v){ n.tags=n.tags||[]; if(n.tags.indexOf(v)<0)n.tags.push(v); save(); renderYear(); } drawTags(); };
        ti.onkeydown=function(ev){ ev.stopPropagation(); if(ev.key==='Enter'){ ev.preventDefault(); done(true); } else if(ev.key==='Escape'){ ev.preventDefault(); done(false); } };
        ti.onblur=function(){ done(true); }; };
      tr.appendChild(ad); };
    drawTags(); p.appendChild(tr); }
  /* Approximate (Dec 10, special calendars): the asterisk is on unless the date is locked in */
  if(typeof SP!=='undefined'&&SP&&n.start){ var xl=el('label','chk exactrow'), xc=el('input'); xc.type='checkbox'; xc.checked=!!n.exact;
    xc.onchange=function(){ if(xc.checked)n.exact=true; else delete n.exact; save(); renderYear(); };
    xl.appendChild(xc); xl.appendChild(activeDocument.createTextNode('Date is locked in (no asterisk)')); p.appendChild(xl); }
  /* Video (Dec 10, special calendars): a monthly theme can carry a video link for its pop-up */
  if(typeof SP!=='undefined'&&SP&&!n.start&&n.month){ var vr=el('label','vidrow'); vr.appendChild(el('span','l','Video link')); var vi=el('input'); vi.type='url'; vi.placeholder='YouTube, Vimeo or a video file'; vi.value=n.video||'';
    vi.onchange=function(){ var v=vi.value.trim(); if(v)n.video=v; else delete n.video; save(); }; vr.appendChild(vi); p.appendChild(vr); }
  /* Band (Dec 10, special calendars): a span's band can wear one of Maya's three gradients, apart from its category's mark */
  if(typeof SP!=='undefined'&&SP&&(n.start||n.month)){ var br=el('div','bandrow'); br.appendChild(el('span','l','Band'));
    [['','Category'],['v','Violet to sky'],['m','Magenta to yellow'],['g','Green to sky']].forEach(function(o){ var b=el('button','chip bandc'+((n.band||'')===o[0]?' on':'')); b.setAttribute('aria-pressed',(n.band||'')===o[0]);
      if(o[0]){ var sw=el('i','bsw'); sw.style.background=gcss(o[0],'90deg'); b.appendChild(sw); }
      b.appendChild(activeDocument.createTextNode(o[1])); b.title=o[0]?'The band (or ring) in '+o[1].toLowerCase()+'; the mark keeps its category':'Follows the category';
      b.onclick=function(e){ e.stopPropagation(); if(o[0])n.band=o[0]; else delete n.band; save(); renderYear(); br.querySelectorAll('.bandc').forEach(function(x){ var on=x===b; x.classList.toggle('on',on); x.setAttribute('aria-pressed',on); }); };
      br.appendChild(b); });
    p.appendChild(br); }
  /* the effort: optional, any name; it's written as a link whether or not the note exists */
  var er=el('div','effrow'); er.appendChild(el('span','l','Effort'));
  var ebox=el('div','effbox'), ein=el('input'); ein.placeholder=(n.effort&&n.effort.length)?'add another…':'none · type a name'; ein.setAttribute('aria-label','Effort');
  var sug=el('div','effsug'), sugI=-1, sugL=[]; ein.setAttribute('autocomplete','off');
  function drawEff(){ [].slice.call(ebox.querySelectorAll('.effchip')).forEach(function(x){x.remove()});
    (n.effort||[]).forEach(function(x){ var ch=el('button','chip effchip','↳ '+x+' ×'); ch.title='Take '+x+' off this item'; ch.onclick=function(e){ e.stopPropagation(); n.effort=n.effort.filter(function(y){return y!==x}); if(!n.effort.length)delete n.effort; save(); renderYear(); renderCats(); drawEff(); }; ebox.insertBefore(ch,ein); });
    ein.placeholder=(n.effort&&n.effort.length)?'add another…':'none · type a name'; }
  function addEff(v){ v=(v||'').replace(/^\[\[|\]\]$/g,'').trim(); if(!v)return; n.effort=(n.effort||[]).filter(function(y){return y!==v}).concat([v]); ein.value=''; hideSug(); save(); renderYear(); renderCats(); drawEff(); ein.focus(); }
  function hideSug(){ sug.textContent=''; sugL=[]; sugI=-1; effSugClose=null; }
  function markSug(){ [].forEach.call(sug.querySelectorAll('.esi:not(.esnew)'),function(x,i){ x.classList.toggle('on',i===sugI); }); }
  function showSug(){ var q=ein.value.trim(); sugL=q?effortSuggest(q,n.effort||[]):[]; sug.textContent=''; sugI=sugL.length?0:-1;
    sugL.forEach(function(x,i){ var r=el('div','esi'); r.appendChild(el('span','en',x.name)); if(x.where)r.appendChild(el('span','ew',x.where));
      r.onmousedown=function(e){ e.preventDefault(); addEff(x.name); }; r.onmouseenter=function(){ sugI=i; markSug(); }; sug.appendChild(r); });
    if(q&&!sugL.some(function(x){ return x.name.toLowerCase()===q.toLowerCase(); })){ var nw=el('div','esi esnew'); nw.appendChild(el('span','en','Add \u201c'+q+'\u201d')); nw.appendChild(el('span','ew','\u21e7\u21b5'));
      nw.title='A new effort with just this name; no note is made'; nw.onmousedown=function(e){ e.preventDefault(); addEff(q); }; sug.insertBefore(nw,sug.firstChild); }   /* first, so it's in sight without scrolling */
    markSug(); effSugClose=sug.children.length?hideSug:null; }
  ein.oninput=showSug; ein.onblur=function(){ window.setTimeout(function(){ if(activeDocument.activeElement!==ein)hideSug(); },120); };
  ein.onkeydown=function(e){
    if((e.key==='ArrowDown'||e.key==='ArrowUp')&&sugL.length){ e.preventDefault(); sugI=(sugI+(e.key==='ArrowDown'?1:-1)+sugL.length)%sugL.length; markSug(); return; }
    if(e.key==='Enter'&&e.shiftKey){ e.preventDefault(); e.stopPropagation(); addEff(ein.value); return; }   /* exactly what you typed */
    if(e.key==='Enter'||(e.key==='Tab'&&sugI>=0)){ e.preventDefault(); e.stopPropagation(); addEff(sugI>=0?sugL[sugI].name:ein.value); } };
  ebox.appendChild(ein); er.appendChild(ebox); er.appendChild(sug); if(PF.advanced)p.appendChild(er); drawEff();
  /* Mark as (Nov 30): a single day can be a landmark, milestone or occasion; the icons wear the item's category gradient */
  if(n.start&&(!n.end||n.end===n.start)){ var kr=el('div','kindrow'); kr.appendChild(el('span','l','Mark as'));
    var drawKinds=function(){ [].slice.call(kr.querySelectorAll('.kind')).forEach(function(x){ x.remove(); }); var cm=cat(n.category), col=mcol((cm?cm.mark:'g').split(' ').pop()); if(!MKG[col])col='g';
      kindsShown(n).forEach(function(k){ var on=!!n[k], b=el('button','chip kind'+(on?' on':''));   /* the same chips as the categories above (Nick, Nov 30) */ b.setAttribute('aria-pressed',on); b.appendChild(mk(KINDS[k].shape+' '+col)); b.appendChild(activeDocument.createTextNode(KINDS[k].name));
        b.onclick=function(e){ e.stopPropagation(); var was=!!n[k]; Object.keys(KINDS).forEach(function(x){ delete n[x]; }); delete n.once; if(!was){ n[k]=true; if(k==='occasion')n.once=true; } save(); renderYear(); drawKinds(); };   /* a new occasion starts as one-time; Repeat every year turns it on (Nick, Nov 30) */ kr.appendChild(b); });
      /* occasions repeat every year by default, like birthdays in any calendar; one switch to make it a one-time thing (Nov 30) */
      var yr=kr.nextSibling&&kr.nextSibling.classList&&kr.nextSibling.classList.contains('yrow')?kr.nextSibling:null; if(yr)yr.remove();
      if(n.occasion){ yr=el('label','chk yrow'); var cb=el('input'); cb.type='checkbox'; cb.checked=!n.once; cb.onchange=function(){ if(cb.checked)delete n.once; else n.once=true; save(); renderYear(); }; yr.appendChild(cb); yr.appendChild(activeDocument.createTextNode('Repeat every year')); kr.parentNode&&kr.parentNode.insertBefore(yr,kr.nextSibling); p.__yr=yr; } };
    p.appendChild(kr); drawKinds(); p.__kinds=drawKinds; }
  var acts=el('div','row acts');
  if(fresh){ var addb=el('button','primary');addb.appendChild(activeDocument.createTextNode('Add'));addb.appendChild(el('span','kbd','↵'));addb.classList.add('u-display-flex');addb.classList.add('u-gap-8px');addb.classList.add('u-align-items-center');addb.onclick=closePop;acts.appendChild(addb); }
  function act(b,ic){ b.classList.add('act'); var sv=activeDocument.createElementNS('http://www.w3.org/2000/svg','svg'); sv.setAttribute('viewBox','0 0 24 24'); sv.setAttribute('aria-hidden','true'); svgKids(sv,ic); b.insertBefore(sv,b.firstChild); return b; }
  var IC={open:'<polyline points="15 3 21 3 21 9"/><polyline points="9 21 3 21 3 15"/><line x1="21" x2="14" y1="3" y2="10"/><line x1="3" x2="10" y1="21" y2="14"/>',
    dup:'<rect width="14" height="14" x="8" y="8" rx="2"/><path d="M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2"/>',
    some:'<rect width="18" height="18" x="3" y="4" rx="2"/><path d="M16 2v4M8 2v4M3 10h18M10 16h4"/>',
    del:'<path d="M3 6h18M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2"/>'};
  var op=el('button','','Expand');op.title='Open the larger card: dates, category and the note';op.onclick=function(){ if(popEl)delete popEl.dataset.fresh; closePop();openNote(n.id);};
  var du=el('button','','Duplicate');du.title=n.start?'A copy right after this one':'A copy in the same month';
  du.onclick=function(){ var cpy=JSON.parse(JSON.stringify(n)); cpy.id=uid(); if(n.start){ var len=n.end?diff(n.start,n.end):0; cpy.start=addDays(n.end||n.start,1); if(n.end)cpy.end=addDays(cpy.start,len); } S.notes.push(cpy); save(); toast('Duplicated '+(n.title||'Untitled')); closePop(); };
  var sm=null;
  if(n.start){ sm=el('button','','Move to the Sometime Sidebar');sm.title='Keep the month, drop the day';sm.onclick=function(){ n.month=n.start.slice(0,7); delete n.start; delete n.end; save(); closePop(); }; }
  var dl=el('button','danger','Delete');
  dl.onclick=function(){ if(!dl.dataset.sure){dl.dataset.sure=1;dl.lastChild.textContent='Delete for good?';return;} var hd=holDrop(n); S.notes=S.notes.filter(function(x){return x.id!==n.id}); if(pickedId===n.id){pickedId=null;$('panel').classList.remove('open');} save(); toast(hd?n.title.trim()+' is off your calendar, every year':'Deleted'); closePop(); };
  var rpb=null; if(n.start&&!fresh){ rpb=el('button','','Repeat');rpb.title='Make copies weekly, every other week or monthly; each is its own event after that'; rpb.onclick=function(e){ e.stopPropagation(); repeatRow(p,n,rpb); }; }
  acts.appendChild(op); if(!fresh){acts.appendChild(du);if(rpb)acts.appendChild(rpb);if(sm)acts.appendChild(sm);}
  if(!fresh&&PF.openFile&&PF.hasFile(n.id)){ var of=el('button','','Open note');of.title='Open the note in a new tab';of.onclick=function(){ closePop(); PF.openFile(n.id); }; acts.appendChild(act(of,IC.open)); }
  p.appendChild(acts);
  var ac=null, acRow=null;
  /* Add to calendar for one event (Google, Outlook, .ics) is switched off for now (Nov 29); the whole calendar goes out from Export (Dec 31); gcalUrl, outlookUrl and icsFile stay in the core */
  IC.cal='<rect width="18" height="18" x="3" y="4" rx="2"/><path d="M16 2v4M8 2v4M3 10h18M12 14v4M10 16h4"/>';
  act(op,IC.open);
  if(!fresh){ act(du,IC.dup); if(sm)act(sm,IC.some); if(ac)act(ac,IC.cal); act(dl,IC.del); }
  if(!fresh){ var dr=el('div','row sec');dr.appendChild(dl);p.appendChild(dr); }
  PF.layer.appendChild(p);popEl=p;
  p._id=n.id; p._t=Date.now();
  p._rebuild=function(){ if(!find(n.id))return; var it=itemEl(n.id); itemPop(n,x,y,fresh,it?it.getBoundingClientRect():ar); };
  if(ar&&ar.width!==undefined)keepNear(p,ar,x); else keepIn(p,x,y);
  nm.focus();nm.select();
}
/* Where the platform can render Markdown (Obsidian), a field shows its text rendered and turns back into
   plain text while you type in it: click (or Enter) to edit, and it renders again when you leave it */
function rich(ta,src){
  if(!PF.renderMd)return;
  var v=el('div','mdview');v.tabIndex=0;v.setAttribute('role','button');v.setAttribute('aria-label','Edit '+(ta.previousSibling&&ta.previousSibling.textContent||'text'));
  ta.parentNode.insertBefore(v,ta.nextSibling);
  function show(){ if(!ta.value.trim()){ v.hidden=true; ta.hidden=false; return; } v.textContent=''; PF.renderMd(ta.value,v,src); v.hidden=false; ta.hidden=true; }
  function edit(){ v.hidden=true; ta.hidden=false; ta.focus(); ta.setSelectionRange(ta.value.length,ta.value.length); }
  v.addEventListener('click',function(e){ if(e.target.closest('a'))return; e.preventDefault(); edit(); });
  v.addEventListener('keydown',function(e){ if(e.key==='Enter'){ e.preventDefault(); edit(); } });
  ta.addEventListener('blur',show);
  show();
}
/* a small gear beside "Note" or "Properties": straight to the settings that decide which properties a note gets */
function propsGear(){ var g=el('button','ghost icon gear');g.title='Note properties';g.setAttribute('aria-label','Note properties settings');
  g.appendChild(svgEl('<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12.22 2h-.44a2 2 0 0 0-2 2v.18a2 2 0 0 1-1 1.73l-.43.25a2 2 0 0 1-2 0l-.15-.08a2 2 0 0 0-2.73.73l-.22.38a2 2 0 0 0 .73 2.73l.15.1a2 2 0 0 1 1 1.72v.51a2 2 0 0 1-1 1.74l-.15.09a2 2 0 0 0-.73 2.73l.22.38a2 2 0 0 0 2.73.73l.15-.08a2 2 0 0 1 2 0l.43.25a2 2 0 0 1 1 1.73V20a2 2 0 0 0 2 2h.44a2 2 0 0 0 2-2v-.18a2 2 0 0 1 1-1.73l.43-.25a2 2 0 0 1 2 0l.15.08a2 2 0 0 0 2.73-.73l.22-.39a2 2 0 0 0-.73-2.73l-.15-.08a2 2 0 0 1-1-1.74v-.5a2 2 0 0 1 1-1.74l.15-.09a2 2 0 0 0 .73-2.73l-.22-.38a2 2 0 0 0-2.73-.73l-.15.08a2 2 0 0 1-2 0l-.43-.25a2 2 0 0 1-1-1.73V4a2 2 0 0 0-2-2z"/><circle cx="12" cy="12" r="3"/></svg>'));
  g.onclick=function(e){ e.stopPropagation(); openSettings('export'); }; return g; }
function labWithGear(t){ var r=el('div','l lgear'); r.appendChild(activeDocument.createTextNode(t)); r.appendChild(propsGear()); return r; }
var setTab=null;
/* what a checkbox does besides storing itself (Dec 6 audit: one table instead of a growing if-chain) */
var CHK_AFTER={
  scroll:function(on){ SCR=null; Y=S.year; renderYear(); if(on)goYear(Y); else PF.scroller.scrollTo(0,0); return true; },
  lifeOn:function(){ lifeSync(); },
  oneColor:function(){ openSettings('cal'); },
  offOn:function(on){ if(on)S.set.weekends=true; openSettings('cal'); },   /* picking days turns the shading back on */
  moreMarks:function(on){ if(!on){ var ks=kindSel().filter(function(k){ return !KINDS[k].more; }); S.set.kindOnly=ks.length?ks:null; } renderCats(); },
  kindFilter:function(on){ if(!on)S.set.kindOnly=null; renderCats(); },
  align:function(on){ if(on&&S.set.half){ S.set.half=false; shapeSync(); openSettings('cal'); } },
  vert:function(on){ if(on&&S.set.half){ S.set.half=false; shapeSync(); } turnYear(function(){ SCR=null; Y=S.year; renderYear(); if(S.set.scroll)goYear(Y); else PF.scroller.scrollTo(0,0); }); vertSub(); return true; },
  btnVert:function(){ turnSync(); vertSub(); return true; },   /* one shape at a time */
  half:function(on){ if(on&&(S.set.align||S.set.vert)){ S.set.align=false; S.set.vert=false; openSettings('cal'); } S.set.half=!on; setShape(on); return true; }   /* Whole · Half left the header for Advanced (Nick, Dec 8) */
};
function CHK(box){ return function(o){ var l=el('label','chk'), c=el('input'); c.type='checkbox'; c.checked=o[3]===true?!S.set[o[0]]:!!S.set[o[0]];   /* o[3]: the box turns something off, so it starts empty (Nick, Dec 24) */
  /* a new header button can wrap the header onto a second line: the menu holds still, so the checkbox stays under the cursor */
  c.onchange=function(){ var d=$('setdd'); if(d.classList.contains('open')&&!d.style.top)d.style.top=getComputedStyle(d).top; S.set[o[0]]=o[3]===true?!c.checked:c.checked; var f=CHK_AFTER[o[0]], done=f&&f(c.checked); save(); if(!done)renderYear(); };
  l.appendChild(c); l.appendChild(activeDocument.createTextNode(o[1]));
  if(o[2]){ var sy=el('span','chksym'); o[2]().forEach(function(k){ sy.appendChild(mk(KINDS[k].shape+' g')); }); l.appendChild(sy); }   /* the marks it's about, faded (Nick, Dec 6) */
  box.appendChild(l); if(o[0]==='vert'){ l.classList.add('hasvert'); window.requestAnimationFrame(vertSub); } if(o[0]==='offOn'&&S.set.offOn){ l.classList.add('hasoff'); window.requestAnimationFrame(offSub); } }; }
/* the seven days under their checkbox, Monday first like the lined-up year: click one to shade it or not (Dec 31) */
function offSub(){ var l=PF.layer.querySelector('.chk.hasoff')||PF.root.querySelector('.chk.hasoff'); if(!l||(l.nextElementSibling&&l.nextElementSibling.classList.contains('offrow')))return;
  var r=el('div','segrow offrow'); r.setAttribute('role','group'); r.setAttribute('aria-label','Shaded days');
  [1,2,3,4,5,6,0].forEach(function(wd){ var nm=['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'][wd], b=el('button',offDay(wd)?'on':'',nm.charAt(0)); b.type='button'; b.title=nm; b.setAttribute('aria-label',nm); b.setAttribute('aria-pressed',offDay(wd)?'true':'false');
    b.onclick=function(){ var d=[0,1,2,3,4,5,6].filter(function(x){ return x===wd?!offDay(x):offDay(x); }); S.set.offDays=d; S.set.weekends=true; save(); b.classList.toggle('on',offDay(wd)); b.setAttribute('aria-pressed',offDay(wd)?'true':'false'); renderYear(); }; r.appendChild(b); }); l.after(r); }
/* under the vertical view's own checkbox, once it's on (or the button is): a button for the header, so the turn can be watched with this menu closed */
function vertSub(){ var l=PF.layer.querySelector('.chk.hasvert')||PF.root.querySelector('.chk.hasvert'); if(!l)return; var n=l.nextElementSibling, has=n&&n.classList.contains('sub'), want=bonusOn()&&!!(S.set.vert||S.set.btnVert);
  if(want&&!has){ var t=el('div'); CHK(t)(['btnVert','Add toggle button to header bar']); var c=t.firstChild; c.classList.add('sub'); l.after(c); } else if(!want&&has)n.remove(); }
/* the header's free buttons, in plain view in Display (Dec 26): At a glance, Focus and Places no longer come with the book */
var HDRBTNS=[['btnGlance','At a glance (your year, added up)','glanceBtn'],['btnFocus','Focus (where your attention went)','focusBtn'],['btnPlaces','Places (where you were)','placesBtn']];
function hdrButtons(p){ var f=el('div','fld hdrbtns'); f.appendChild(el('div','l','Add an analysis button to the header'));
  HDRBTNS.forEach(function(b){ CHK(f)(b.slice(0,2)); var l=f.lastChild, ic=$(b[2]).querySelector('svg').cloneNode(true); ic.setAttribute('class','hbic'); l.insertBefore(ic,l.childNodes[1]); });
  f.appendChild(el('div','small hbguide','These are all covered in the Implementation Guide.')); p.appendChild(f); }
var TABS=[['cal','Display'],['export','Export'],['data','Import']];   /* Theme is the orb now (Dec 8) */
/* in Obsidian there is nothing to export: the same tab sets the properties new notes get */
function tabName(t){ return t[0]==='export'&&!PF.canExport?'Note properties':t[1]; }
/* Settings → Export: the format of the notes */
function exportTab(p){
  var e=exo();
  var top=el('div','fld');
  var ex=el('button','primary','Export to Obsidian');ex.classList.add('u-align-self-flex-start');ex.onclick=function(){closeSettings();openExport();};
  top.appendChild(ex); top.appendChild(el('div','small','A Linear folder of Markdown notes for your vault, written the way you set below.')); if(PF.canExport)p.appendChild(top);
  else p.appendChild(el('div','small','How new notes are written in your vault’s '+PF.folder()+' folder. Notes you already have keep their names and places.'));

  var preview=el('pre','pre num exprev'), exKind=S.set.exKind||'one';
  var SAMPLE={one:{id:'x1',title:'Dentist',start:Y+'-03-14',category:(S.cats[0]||{}).id||''},span:{id:'x2',title:'Ski trip',start:Y+'-02-08',end:Y+'-02-13',category:(S.cats[0]||{}).id||''},some:{id:'x3',title:'Paint the porch',month:Y+'-06',category:(S.cats[0]||{}).id||''}};
  function upd(){ save(); var n=S.notes.filter(function(x){ return kindOf(x)===exKind&&(x.title||'').trim(); })[0]||SAMPLE[exKind];
    var full=(PF.canExport?'Linear':PF.folder())+'/'+(e.folders==='year'?tokens(n).year+'/':'')+fileName(n,{}), parts=full.split('/'), file=parts.pop();
    /* the path reads easier as crumbs: quiet folders, spaced slashes, the note's name on its own line (Nov 30) */
    preview.textContent=''; var ph=el('span','expath'); parts.forEach(function(f){ ph.appendChild(el('span','exdir',f)); ph.appendChild(el('span','exsep','/')); });
    var fn=el('span','exfile',file.replace(/\.md$/,'')); fn.appendChild(el('span','exext','.md')); ph.appendChild(fn); preview.appendChild(ph);
    preview.appendChild(activeDocument.createTextNode(noteText(n).split('\n## Plan')[0].trim())); }
  function custom(){ if(e.preset!=='custom'){ e.preset='custom'; segs.querySelectorAll('button').forEach(function(b){b.classList.toggle('on',b.dataset.v==='custom')}); } }
  function seg(opts,cur,on){ var r=el('div','row segrow'); opts.forEach(function(o){ var b=el('button',cur===o[0]?'on':'',o[1]); b.dataset.v=o[0]; b.onclick=function(){ on(o[0]); }; r.appendChild(b); }); return r; }

  /* properties */
  var fp=el('div','fld');var fph=el('div','row');fph.classList.add('u-align-items-center');fph.appendChild(el('div','l','Properties'));fp.appendChild(fph);
  /* Reset order: the presets' order (PROPDEF), your own properties last; back to the preset's name if nothing else differs */
  var defIds=PROPDEF.map(function(d){return d.id}), curIds=e.props.map(function(q){return q.id}), sorted=e.props.filter(function(q){return !q.extra}).sort(function(a,b){return defIds.indexOf(a.id)-defIds.indexOf(b.id)}).concat(e.props.filter(function(q){return q.extra}));
  if(sorted.some(function(q,i){return q.id!==curIds[i]})){ var ro=el('button','linkbtn','Reset order');ro.title='Put the properties back in the preset order';ro.classList.add('u-margin-left-auto');
    ro.onclick=function(){ e.props=sorted; var same=function(pre){ var ref=propsFor(pre); return e.props.length===ref.length&&e.props.every(function(q,i){ return q.id===ref[i].id&&q.key===ref[i].key&&!!q.on===!!ref[i].on&&(q.val||'')===(ref[i].val||''); }); };
      if(same('basic'))e.preset='basic'; else if(same('lyt'))e.preset='lyt'; save(); openSettings(); };
    fph.appendChild(ro); }
  var segs=seg([['lyt','LYT Style'],['basic','Minimal'],['custom','Custom']],e.preset,function(v){ if(v!=='custom'){ e.props=propsFor(v); } e.preset=v; save(); openSettings(); });
  fp.appendChild(segs);
  fp.appendChild(el('div','small',e.preset==='basic'?'Dates and category only.':e.preset==='lyt'?'Your LYT header first (up, related, created, collections), then the dates.':'Rename, switch off or add properties. Import reads the same names back.'));
  var plist=el('div','plist');
  e.props.forEach(function(pr,pi){ var d=PROPDEF.filter(function(x){return x.id===pr.id})[0]||{key:'',hint:''}, extra=!!pr.extra; var r=el('div','prow');r.dataset.pid=pr.id;
    var g=el('span','pgrip');g.appendChild(svgEl('<svg width="12" height="14" viewBox="0 0 12 14" aria-hidden="true"><circle cx="3" cy="3" r="1.3"/><circle cx="9" cy="3" r="1.3"/><circle cx="3" cy="7" r="1.3"/><circle cx="9" cy="7" r="1.3"/><circle cx="3" cy="11" r="1.3"/><circle cx="9" cy="11" r="1.3"/></svg>'));g.title='Drag to reorder';r.appendChild(g);
    var c=el('input');c.type='checkbox';c.checked=!!pr.on||!!d.req;c.disabled=!!d.req;c.title=d.req?'Needed to read the notes back':'Include';c.className='pchk';
    c.onchange=function(){ pr.on=c.checked; custom(); upd(); };
    var k=el('input');k.value=pr.key;k.placeholder='property';k.setAttribute('aria-label','Property name'+(d.key?' for '+d.key:''));k.oninput=function(){ pr.key=k.value; custom(); upd(); };
    r.appendChild(c); r.appendChild(k);
    if(pr.id==='collections'||pr.id==='up'||extra){ var w=el('div','row');w.classList.add('u-gap-4px');w.classList.add('u-flex-wrap-nowrap');var v=el('input');v.value=pr.val||'';v.placeholder=extra?'value':'';v.setAttribute('aria-label',extra?'Value':pr.id==='up'?'Up':'Collections');if(pr.id==='up')v.title='{year} becomes the item’s year';v.oninput=function(){ pr.val=v.value; custom(); upd(); }; w.appendChild(v);
      if(extra){ var rm=closeBtn();rm.classList.add('u-width-28px');rm.classList.add('u-height-28px');rm.setAttribute('aria-label','Remove property');rm.onclick=function(){ e.props.splice(pi,1); save(); openSettings(); }; w.appendChild(rm); }
      r.appendChild(w); }
    else r.appendChild(el('span','small',d.hint||''));
    plist.appendChild(r); });
  fp.appendChild(plist);
  /* drag a row by its grip to reorder: the frontmatter follows this order */
  plist.addEventListener('pointerdown',function(ev){ var g=ev.target.closest('.pgrip'); if(!g)return; ev.preventDefault(); var row=g.parentNode; row.classList.add('pdrag'); PF.root.classList.add('pmoving');
    function mv(e2){ var rows=[].slice.call(plist.children).filter(function(x){return x!==row}), before=null; for(var q=0;q<rows.length;q++){ var rb=rows[q].getBoundingClientRect(); if(e2.clientY<rb.top+rb.height/2){ before=rows[q]; break; } } plist.insertBefore(row,before); }
    function up(){ window.removeEventListener('pointermove',mv); window.removeEventListener('pointerup',up); row.classList.remove('pdrag'); PF.root.classList.remove('pmoving');
      var ids=[].slice.call(plist.children).map(function(x){return x.dataset.pid}), now=ids.map(function(id){ return e.props.filter(function(pq){return pq.id===id})[0]; });
      if(now.some(function(x,qi){return x!==e.props[qi]})){ e.props=now; e.preset='custom'; save(); var sc=$('setdd').querySelector('.body'), st0=sc?sc.scrollTop:0; openSettings(); var sc2=$('setdd').querySelector('.body'); if(sc2)sc2.scrollTop=st0; } }
    window.addEventListener('pointermove',mv); window.addEventListener('pointerup',up); });
  var add=el('button','','+ Add a property');add.classList.add('u-align-self-flex-start');add.classList.add('u-margin-top-4px');add.onclick=function(){ e.props.push({id:'x'+uid(),key:'',val:'',on:true,extra:true}); e.preset='custom'; save(); openSettings(); var ins=$('setdd').querySelectorAll('.plist input[placeholder=property]'); if(ins.length)ins[ins.length-1].focus(); };fp.appendChild(add);
  p.appendChild(fp);

  /* categories */
  var fc=el('div','fld');fc.appendChild(el('div','l','Categories'));
  var cr=el('div','row');cr.classList.add('u-align-items-center');cr.appendChild(el('span','small','Write the category as'));
  cr.appendChild(seg([['text','Text'],['link','Link']],e.catAs,function(v){e.catAs=v;save();openSettings();}));fc.appendChild(cr);
  if(e.catAs==='link'){ var l=el('label','chk');var cn=el('input');cn.type='checkbox';cn.checked=!!e.catNotes;cn.onchange=function(){e.catNotes=cn.checked;upd();};l.appendChild(cn);l.appendChild(activeDocument.createTextNode('Add a note for each category, so the links lead somewhere'));fc.appendChild(l); }
  var det=el('details','percat');var sm=el('summary','','Extra properties by category');det.appendChild(sm);
  det.appendChild(el('div','small','One per line, like  collections: [[Trips]]. Added to that category’s notes only.'));
  S.cats.forEach(function(c){ var r=el('div','pcrow'); var h=el('div','row');h.classList.add('u-gap-6px');h.appendChild(mk(c.mark));h.appendChild(el('span','',c.name));r.appendChild(h);
    var ta=el('textarea');ta.rows=2;ta.value=e.perCat[c.id]||'';ta.placeholder='property: value';ta.oninput=function(){ if(ta.value.trim())e.perCat[c.id]=ta.value; else delete e.perCat[c.id]; upd(); }; r.appendChild(ta); det.appendChild(r); });
  if(Object.keys(e.perCat).length)det.open=true;
  fc.appendChild(det); p.appendChild(fc);

  /* file names */
  var fn=el('div','fld');fn.appendChild(el('div','l','File names'));
  var SUG={one:['{date} {title}','{title}','{title} {date}','{date} {category} {title}'],span:['{start} {title}','{start} to {end} {title}','{start} – {end} {title}','{title}'],some:['{month} {title}','{title}','{year} Sometime {title}']};
  [['one','Single dates'],['span','Spans'],['some','Sometime']].forEach(function(o){ var r=el('div','prow nrow'); r.appendChild(el('span','small',o[1]));
    var dl=el('datalist');dl.id='dl-'+o[0];SUG[o[0]].forEach(function(v){var op=el('option');op.value=v;dl.appendChild(op);});
    var k=el('input');k.setAttribute('list','dl-'+o[0]);k.value=e.names[o[0]];k.setAttribute('aria-label','File name for '+o[1]);k.oninput=function(){ e.names[o[0]]=k.value||NAMEPAT[o[0]]; upd(); };
    r.appendChild(k);r.appendChild(dl);fn.appendChild(r); });
  fn.appendChild(el('div','small','Pieces you can use: {date} {start} {end} {month} {year} {title} {category}'));
  p.appendChild(fn);

  /* where the notes go: the folder, shown as a path you can click to change (Obsidian), and an optional folder per year */
  var ff=el('div','fld');ff.appendChild(el('div','l','Folder'));
  var fr=el('div','row');fr.classList.add('u-align-items-center');fr.classList.add('u-gap-10px');
  if(PF.pickFolder){ var fb=el('button','pathbtn num',PF.folder());fb.title='Choose another folder';fb.onclick=function(){ PF.pickFolder(function(){ openSettings('export'); }); };fr.appendChild(fb); }
  else fr.appendChild(el('span','num','Linear/'));
  ff.appendChild(fr);
  var yl=el('label','chk');var yc=el('input');yc.type='checkbox';yc.checked=e.folders==='year';yc.onchange=function(){ e.folders=yc.checked?'year':'flat'; upd(); };yl.appendChild(yc);yl.appendChild(activeDocument.createTextNode('A folder for each year inside it'));ff.appendChild(yl);
  p.appendChild(ff);

  var fx=el('div','fld');fx.appendChild(el('div','l','Example'));
  fx.appendChild(seg([['one','Single date'],['span','Span'],['some','Sometime']],exKind,function(v){ exKind=S.set.exKind=v; fx.querySelectorAll('.segrow button').forEach(function(x){x.classList.toggle('on',x.dataset.v===v);}); upd(); }));
  fx.appendChild(preview);p.appendChild(fx);
  /* a one-time file for other calendar apps, last and quiet on purpose (Nick, Dec 31: "a little less important"). Only what's showing; no sync */
  if(PF.canIcs){ var fi=el('div','fld icsfld');fi.appendChild(el('div','l','Other calendar apps'));
    var ib=el('button','linkbtn','Download a calendar file (.ics)');ib.onclick=function(){ dropEmpty(); var ls=S.notes.filter(function(n){ return n.start&&visible(n); }); if(!ls.length){ toast('No dated events are showing'); return; }
      download(new Blob([icsFile(ls)],{type:'text/calendar;charset=utf-8'}),'LYT Linear Calendar.ics'); toast(ls.length+(ls.length===1?' event':' events')+' downloaded'); };
    fi.appendChild(ib);fi.appendChild(el('div','small','For Google, Apple or Outlook. It’s a copy of the events showing now, so later changes won’t carry over.'));p.appendChild(fi); }
  upd();
}
function dataTab(p){
  var fo=el('div','fld');fo.appendChild(el('div','l','Import'));
  var im=el('button','','Import notes');im.classList.add('u-align-self-flex-start');im.onclick=function(){$('importInput').click();};fo.appendChild(im);
  fo.appendChild(el('div','small','Reads a Linear folder (zipped) or loose .md files back in, using the names set in Export.'));
  p.appendChild(fo);
}

function closeSettings(){ var d=$('setdd'); if(!d.classList.contains('open'))return; d.classList.remove('open'); d.style.top=''; if(EXTRA)window.setTimeout(function(){ if(!$('setdd').classList.contains('open'))EXTRA.setClosed(); },0); $('settingsBtn').setAttribute('aria-expanded','false'); $('settingsBtn').classList.remove('on'); setbarSync(); }
function openSettings(tab){
  if(tab===true||tab==='cats'||tab==='look')tab='cal';   /* the Theme tab went too (Dec 8): the orb */   /* the Categories tab went (Nick, Dec 7): the strip and each chip's card do all of it */
  if($('panel').classList.contains('open'))closePanel();
  setTab=tab||(setTab!=='look'&&setTab)||(S.set.stab!=='cats'&&S.set.stab!=='look'&&S.set.stab)||'cal'; S.set.stab=setTab; save();
  /* open under its own button: Categories and Calendar now sit on the left (Nick, Dec 7), Display, Export and Print on the right */
  (function(){ var b=PF.root.querySelector('.setbar [data-tab="'+setTab+'"]'), d=$('setdd'), bd=d.querySelector('.body'); if(d.classList.contains('open')&&bd&&bd.dataset.tab===setTab)return;   /* redrawn while open: it stays where it is */
    if(b&&b.closest('#setbar2')){ var l=b.getBoundingClientRect().left-8; d.style.left=Math.max(8,Math.min(l,activeDocument.documentElement.clientWidth-478))+'px'; d.classList.add('u-right-auto'); } else { d.style.left=''; d.style.right=''; } })();
  setHdr();   /* measure where the pane is now: it may have moved since the last resize */
  var d=$('setdd'), wasOpen=d.classList.contains('open'), body0=d.querySelector('.body'), keepScroll=wasOpen&&body0&&body0.dataset.tab===setTab?body0.scrollTop:0;
  d.textContent='';
  var tb=el('div','tabs');   /* a plain title: the toolbar icons are the tabs */
  var tt=TABS.filter(function(t){return t[0]===setTab})[0]; tb.appendChild(el('h2','sdh',tt?tabName(tt):'Settings'));
  var x=closeBtn();x.setAttribute('aria-label','Close settings');x.onclick=closeSettings;tb.appendChild(x);
  d.appendChild(tb);
  var p=el('div','body');p.dataset.tab=setTab;p.setAttribute('role','tabpanel');d.appendChild(p);
  if(setTab==='cal'){
  var fv=el('div','fld');fv.appendChild(el('div','l','View'));
  [['scroll','Activate scrolling months'],['lineColor','Turn off colorful spans',null,true],['align','Line up the weekends'],['weekends','Unshade the weekends',null,true],['condensed','Make events take up two lines',null,true],['past','Fade past events']].concat((EXTRA||(ADVOFFER&&!bonusOn()))&&S.notes.some(function(n){ return !!n.hide; })?[['showPriv','Show the real names of private events']]:[]).concat(EXTRA&&!(typeof SP!=='undefined'&&SP)&&!(window.LEX&&LEX())?[['noBook','Show the book launch on June 8, 2027',null,true]]:[]).filter(function(o){ return o[0]!=='align'||!(typeof SP!=='undefined'&&SP); }).forEach(CHK(fv));   /* a special calendar is laid out by hand, so its weekends stay put */
  seeRow(fv);
  p.appendChild(fv);
  /* Advanced (Nov 30): settings most people never need, folded away; for now the Places color strength */
  if(EXTRA)EXTRA.advanced(p);
  else if(ADVOFFER&&!bonusOn())ADVOFFER(p);
  else { var adv=el('div','fld advsec'), ah=el('button','advhd'); ah.setAttribute('aria-expanded',!!S.set.advOpen);
    ah.replaceChildren(svgEl(chev(S.set.advOpen?'d':'r')),el('span','','Advanced')); ah.onclick=function(){ S.set.advOpen=!S.set.advOpen; save(); openSettings('cal'); }; adv.appendChild(ah);
    if(S.set.advOpen){ [['vert','Vertical view: months across, days down'],['half','View a “less linear” linear calendar'],['offOn','Choose which days are shaded'],['noNames','Hide all event names (so you see only marks and lines)'],['kindFilter','Add options to filter by category marks',function(){ return Object.keys(KINDS).filter(function(k){ return !KINDS[k].more; }); }],['moreMarks','Give yourself more options for special category marks',function(){ return Object.keys(KINDS).filter(function(k){ return KINDS[k].more; }); }]].concat(PF.advanced?[['effTagsOff','Hide an event\u2019s effort tag (if you\u2019ve assigned one)']]:[]).forEach(CHK(adv));   /* direct children, so they match View's checkboxes */
      [['oneColor','Turn all events a single color'],['showPriv','Show the real names of private events']].forEach(CHK(adv));
      /* buttons for the extras (Nick, Dec 7: a click away, off to start) */
      if(!ADVOFFER)(PF.advanced?[['btnPlaces','Show a Places button (where you were)'],['btnFocus','Show a Focus button (where your attention went)']]:[]).concat([['btnGlance','Show an At a glance button']]).forEach(CHK(adv));
      if(S.set.oneColor){ var sw=el('div','onecol'); paletteKeys().forEach(function(k){ var b=el('button','ocb'+((S.set.oneCol||'m')===k?' on':'')); b.appendChild(mk('c '+k)); b.title=MKNAME[k]||k; b.setAttribute('aria-label',b.title); b.onclick=function(){ S.set.oneCol=k; save(); renderYear(); openSettings('cal'); }; sw.appendChild(b); }); adv.appendChild(sw); } }
    if(S.set.advOpen&&PF.advanced){ var pr=el('label','advrow'); pr.appendChild(el('span','','Places color strength')); var rg=activeDocument.createElement('input'); rg.type='range'; rg.min='10'; rg.max='90'; rg.step='5'; rg.value=String(S.set.placeTint||45);
      var rv=el('span','num advv',(S.set.placeTint||45)+'%'); rg.oninput=function(){ S.set.placeTint=+rg.value; rv.textContent=rg.value+'%'; renderYear(); }; rg.onchange=function(){ save(); };
      pr.appendChild(rg); pr.appendChild(rv); adv.appendChild(pr); }
    if(S.set.advOpen){ var ex=el('div','fld advsec expsec'), eh=el('button','advhd'); eh.setAttribute('aria-expanded',!!S.set.expOpen);   /* Experimental (Nick, Nov 30): what isn't ready, folded inside Advanced */
      eh.replaceChildren(svgEl(chev(S.set.expOpen?'d':'r')),el('span','','Experimental')); eh.onclick=function(){ S.set.expOpen=!S.set.expOpen; save(); openSettings('cal'); }; ex.appendChild(eh);
      if(S.set.expOpen)[['lifeOn','Life Trends']].forEach(CHK(ex)); adv.appendChild(ex); }
    p.appendChild(adv); }
  if(EXTRA||ADVOFFER)hdrButtons(p);   /* below Advanced (Dec 26) */
  /* Your data lives in Display now, not under Import (Nick, Dec 16) */
  if(PF.canExport){   /* the web only (Dec 24): in a vault, clearing would have moved every dated note to the trash */
  var fd=el('div','fld');fd.appendChild(el('div','l','Your data'));
  fd.appendChild(el('div','small','Everything stays in this browser until you export it. Clearing your browser data clears your calendar, so export now and then.'));
  var clr=el('button','danger','Clear the calendar');clr.classList.add('u-align-self-flex-start');clr.classList.add('u-margin-top-6px');
  clr.onclick=function(){ if(clr.dataset.sure){ S.notes=[];S.years={};save();renderYear();toast('Calendar cleared');openSettings('cal'); } else { clr.dataset.sure=1; clr.textContent='Clear everything? This can’t be undone'; } };
  fd.appendChild(clr);p.appendChild(fd); }
  }
  else if(setTab==='export'){ exportTab(p); }
  else {
  dataTab(p);

  }
  d.classList.add('open'); $('settingsBtn').setAttribute('aria-expanded','true'); $('settingsBtn').classList.add('on'); setbarSync();
  p.scrollTop=keepScroll;
}
/* ---------- wire up ---------- */
function yearRow(y){ return PF.root.querySelector('.mrow[data-y="'+y+'"][data-m="0"]'); }
function goYear(y,smooth){ if(!S.set.scroll){ S.year=y; save(); closePanel(); return; }
  holdScroll=Date.now()+(smooth?900:300);
  if(!SCR||y*12<SCR.from||y*12+11>SCR.to){ SCR={from:(y-1)*12,to:(y+1)*12+11}; S.year=y; renderYear(); }
  Y=y; S.year=y; $('ylab').textContent=y;
  /* land January just under the header, the categories bar and the year band */
  var r=yearRow(y), cb=$('cats').getBoundingClientRect().bottom; if(r)PF.scroller.scrollTo({top:PF.sy()+r.getBoundingClientRect().top-cb-34,behavior:smooth?'smooth':'auto'}); }
/* in scrolling months: the year shown follows the month at the top; more months load near either end */
var scrollBusy=false, holdScroll=0;   /* holdScroll: no loading more months right after a jump we made */
function setbarSync(){ var open=$('setdd').classList.contains('open'); PF.root.querySelectorAll('.setbar button').forEach(function(b){ var on=open&&b.dataset.tab===setTab; b.classList.toggle('on',on); b.setAttribute('aria-pressed',on); }); }
function setHdr(){ var hb=PF.root.querySelector('header').getBoundingClientRect().bottom, cw=activeDocument.documentElement.clientWidth, ch=activeDocument.documentElement.clientHeight, rr=PF.root===activeDocument.body?{width:cw,height:ch,right:cw,bottom:ch}:PF.root.getBoundingClientRect(); if(!rr.width||!rr.height)return;   /* the web app's pane is the window; body can be shorter than it */   /* a hidden tab measures zero: keep the last good numbers (Dec 6: Settings opened off-screen) */
  PF.themeEl.style.setProperty('--hdr',hb+'px'); PF.themeEl.style.setProperty('--vr',Math.max(0,cw-rr.right)+12+'px'); PF.themeEl.style.setProperty('--vbot',Math.max(0,ch-rr.bottom)+'px'); }

/* the app changed size: the header's height and the half-day offset follow (a platform can call this for its own resizes) */
function relayout(){ setHdr(); var nw=PF.root.querySelector('.day[data-date]'); if(nw)$('year').style.setProperty('--ho',Math.max(0,(nw.getBoundingClientRect().width/2-5.5))+'px'); }

/* ---------- start: wire the interface to the page (the platform calls this once its markup is in place) ---------- */
/* the Holidays category arrives once, switched off (Nov 30) */
function ensureHolidays(){ var h=holCat(); if(h&&h.more===undefined){ h.more=true; save(); } if(S.set.holAdded) return; S.set.holAdded=true; var hc0=holCat(); if(hc0&&hc0.more===undefined)hc0.more=true; if(!hc0){ S.cats.push({id:'hol',name:'Holidays',mark:'c m',more:true}); if(S.hidden.indexOf('hol')<0) S.hidden.push('hol'); } save(); }
/* phones (Nick, Dec 5): the header's controls and the categories fold behind carets; desktop never changes */
/* Shown alone (Nov 30; Dec 7, Nick: Cmd-click several). Cmd/Ctrl-click a category to show only it; Cmd-click more to add them,
   or one already shown to drop it. A plain click on one of them, or the "Only …" chip, brings back what you had before.
   A plain click elsewhere is plain on and off; Option-click hides with no traces at all. Same rules for every chip, None included */
function catIds(){ return S.cats.map(function(x){ return x.id; }).concat(['__none']); }
function catSolo(){   /* the categories shown alone, or null; anything else that changed the view (Show all, a card's On/Mute/Off) ends it */
  var ids=catIds(), G=S.set.gone||[], vis=ids.filter(function(id){ return S.hidden.indexOf(id)<0; });
  var set=S.set.soloSet&&S.set.soloSet.length?S.set.soloSet:(vis.length===1&&S.cats.length>1?vis:null);
  if(set&&ids.every(function(id){ return set.indexOf(id)>=0?S.hidden.indexOf(id)<0:G.indexOf(id)>=0; }))return set;
  delete S.set.soloSet; return null; }
function soloApply(set){ S.set.soloSet=set; S.hidden=catIds().filter(function(x){ return set.indexOf(x)<0; }); S.set.gone=S.hidden.slice(); }
/* The Mute & Solo style (Taste 14v; Nick, Dec 27): a quick double-click, or a double-tap, does what \u2318-click does. The first click works right away, so nothing waits;
   a second one on the same thing within 350 ms puts that back. grab() reads the state, put() restores it. True means: solo */
var TWICE=null;
function twice(key,e,grab,put){ var t=e?e.timeStamp:0, mod=!!(e&&(e.metaKey||e.ctrlKey||e.altKey)), two=!!(e&&!mod&&e.detail>0&&TWICE&&TWICE.key===key&&t-TWICE.t<350); if(two){ put(TWICE.was); TWICE=null; return true; }
  TWICE=!e||mod?null:{key:key,t:t,was:grab()}; return false; }
function catClick(id,e){
  var two=twice('cat '+id,e,function(){ return {h:S.hidden.slice(),g:(S.set.gone||[]).slice(),s:S.set.soloSet,p:S.set.soloPrev}; },function(w){ S.hidden=w.h; S.set.gone=w.g; if(w.s)S.set.soloSet=w.s; else delete S.set.soloSet; if(w.p)S.set.soloPrev=w.p; else delete S.set.soloPrev; }), cur=catSolo();
  if(two||e&&(e.metaKey||e.ctrlKey)){
    if(!cur){ S.set.soloPrev={h:S.hidden.slice(),g:(S.set.gone||[]).slice()}; soloApply([id]); }
    else { var set=cur.indexOf(id)>=0?cur.filter(function(x){ return x!==id; }):cur.concat([id]); if(!set.length){ soloEnd(); return; } soloApply(set); } }
  else if(cur&&cur.indexOf(id)>=0){ soloEnd(); return; }
  else { delete S.set.soloSet; var i=S.hidden.indexOf(id), G=S.set.gone=S.set.gone||[], gi=G.indexOf(id);
    if(i>=0){ S.hidden.splice(i,1); if(gi>=0)G.splice(gi,1); } else { S.hidden.push(id); if(e&&e.altKey&&gi<0)G.push(id); } }
  save(); renderCats(); renderYear(); }
function soloEnd(){ var p=S.set.soloPrev; S.hidden=p&&p.h?p.h.slice():[]; S.set.gone=p&&p.g?p.g.slice():[]; delete S.set.soloPrev; delete S.set.soloSet;
  if(catSolo()){ S.hidden=[]; S.set.gone=[]; delete S.set.soloSet; } save(); renderCats(); renderYear(); }   /* back to how it was before; if that was alone too, everything */
function isMob(){ return !!PF.mobile||(window.matchMedia&&matchMedia('(max-width: 720px)').matches); }
function hdrOpen(){ return isMob()?!!S.set.hdrOpen:!S.set.hdrShut; }   /* a phone starts folded, a desktop open; each keeps its own */
function catsOpen(){ return isMob()?!!S.set.catsOpen:!S.set.catsShut; }
function catsToggle(){ if(isMob())S.set.catsOpen=!S.set.catsOpen; else S.set.catsShut=!S.set.catsShut; save(); mobSync(); renderCats(); setHdr(); }
function mobSync(){ var m=isMob(), ho=hdrOpen(); PF.root.classList.toggle('mob',m); PF.root.classList.toggle('hdrc',!ho); PF.root.classList.toggle('catc',m?!S.set.catsOpen:!!S.set.catsShut);
  /* folded categories leave no row behind (Nick, Dec 7: folding is for seeing more months): a small "Categories" opener waits in the header */
  var co=$('catsOpener'); if(co){ var cop=catsOpen(); co.hidden=cop; }
  var hc=$('hdrCaret'); if(hc){ hc.hidden=false; hc.replaceChildren(svgEl(chev(ho?'u':'d'))); hc.setAttribute('aria-expanded',ho); hc.setAttribute('aria-label',ho?'Hide the menu':'Show the menu'); hc.title=hc.getAttribute('aria-label'); } }
/* hooks for code outside initUI, such as a special calendar (Dec 10): away entries like AWAY's, and Esc closers that return true when they took it */
var HOOKS={away:[],esc:[],made:[],madeCat:[],chipOver:[],chipDrop:[]};   /* made: each new event, before it's drawn. madeCat: each new category. chipOver, chipDrop: a category dragged onto something outside its row; true means it's handled there */
function initUI(){ ensureHolidays(); histBase(); if(S.set.ghost===false)delete S.set.ghost;   /* its checkbox went with the Categories tab: Mute shows traces, Turn off doesn't (Dec 7) */
  (function(){ var hd=PF.root.querySelector('header'), hc=el('button','icon'); hc.id='hdrCaret'; hd.insertBefore(hc,hd.querySelector('.yr').nextSibling); var co=el('button','catsopener'); co.id='catsOpener'; co.replaceChildren(activeDocument.createTextNode('Categories '),svgEl(chev('d'))); co.title='Show the categories'; co.setAttribute('aria-label','Show the categories'); co.onclick=catsToggle; hd.insertBefore(co,hc); hc.onclick=function(){ if(isMob())S.set.hdrOpen=!S.set.hdrOpen; else S.set.hdrShut=!S.set.hdrShut; save(); mobSync(); setHdr(); };
    mobSync(); if(window.matchMedia){ var mq=matchMedia('(max-width: 720px)'), on=function(){ mobSync(); renderCats(); }; if(mq.addEventListener)mq.addEventListener('change',on); else if(mq.addListener)mq.addListener(on); } })();
  /* the airport tip: instant, under whatever names a code */
  var at=null, slow=0, px=0, py=0;
  /* above: the browser's own date tip shows below the pointer (Nick, Nov 30) */
  function showTip(text,r,up,n){ if(!at){ at=el('div','airtip'); PF.layer.appendChild(at); } at.textContent=''; if(n){ var m=mk(markOf(n)); m.classList.add('tipmk'); at.appendChild(m); } at.appendChild(activeDocument.createTextNode(text)); at.hidden=false;
    at.style.left=Math.max(4,Math.min(r.left,innerWidth-at.offsetWidth-8))+'px'; var above=r.top-at.offsetHeight-6; at.style.top=((up&&above>0)||r.bottom+6+at.offsetHeight>innerHeight?above:r.bottom+6)+'px'; }
  /* muted events don't take the pointer, so after a short rest we look for one under it and name it (Nov 30) */
  ON(PF.root,'mousemove',function(e){ px=e.clientX; py=e.clientY; window.clearTimeout(slow); var row=e.target.closest&&e.target.closest('.mrow'); if(!row||e.target.closest('[data-air]'))return;
    slow=window.setTimeout(function(){ var hit=null; [].some.call(row.querySelectorAll('.trace[data-air]'),function(t){ var r=t.getBoundingClientRect(); if(px>=r.left-2&&px<=r.right+2&&py>=r.top-6&&py<=r.bottom+6){ hit=t; return true; } }); if(hit)showTip(hit.dataset.air,hit.getBoundingClientRect(),true,find(hit.dataset.id)); },700); },{passive:true});
  /* the root and the floating layer both (in Obsidian the panel lives in the layer, so its tips never showed: Nick, Nov 30) */
  var airOver=function(e){ var t=e.target.closest&&e.target.closest('[data-air]'); if(!t){ if(at)at.hidden=true; return; }
    if(!at){ at=el('div','airtip'); PF.layer.appendChild(at); } at.textContent=t.dataset.air; at.hidden=false; var r=t.getBoundingClientRect();
    at.style.left=Math.max(4,Math.min(r.left,innerWidth-at.offsetWidth-8))+'px'; at.style.top=(r.bottom+6+at.offsetHeight>innerHeight?r.top-at.offsetHeight-6:r.bottom+6)+'px'; };
  ON(PF.root,'mouseover',airOver); ON(PF.root,'mouseleave',function(){ if(at)at.hidden=true; });
  if(PF.layer&&!PF.root.contains(PF.layer)){ ON(PF.layer,'mouseover',airOver); ON(PF.layer,'mouseleave',function(){ if(at)at.hidden=true; }); }
  ON(window,'keydown',function(e){ if(!(e.metaKey||e.ctrlKey)||e.altKey)return; var k=(e.key||'').toLowerCase(); if(k!=='z'&&k!=='y')return;
    var t=e.target; if(t&&(t.tagName==='INPUT'||t.tagName==='TEXTAREA'||t.isContentEditable))return;   /* text fields keep their own undo */
    e.preventDefault(); e.stopImmediatePropagation(); histGo(k==='y'||e.shiftKey?1:-1); },true);

  /* the categories bar sits right under the header, whatever height the header wraps to */
  (function(){ var hd=PF.root.querySelector('header'); if(!hd)return; var set=function(){ PF.root.style.setProperty('--hdr-h',hd.offsetHeight+'px'); }; set(); if(window.ResizeObserver)new ResizeObserver(set).observe(hd); })();
  /* the days are no longer the width the year was drawn for (styles that arrived late, a pane made narrower): draw it again */
  if(window.ResizeObserver)new ResizeObserver(function(){ var d=PF.root.querySelector('.day[data-date]'), w=d?d.offsetWidth:0; if(!w||drag||Math.abs(w-COLW)<=COLW*.15)return; TWf=null; var was=COLW; setHdr(); renderYear(); if(was>w*3&&S.set.scroll&&userScrollT<atLoad){ var a=atRead(), y=a&&+String(a.k).split('-')[0]; atLoad=Date.now(); goYear(y||S.year); atRestore(); } }).observe($('year'));   /* drawn with no styles at all: open where it should have */
  if(window.ResizeObserver)new ResizeObserver(function(){ setHdr(); }).observe(PF.root);   /* the pane shown, moved or resized: the floating cards follow (Dec 6) */
ON(activeDocument,'pointerdown',function(e){ LASTPT={x:e.clientX,y:e.clientY}; },true);
ON(window,'resize',function(){ if(ANCHOR&&$('panel').classList.contains('open'))anchorPanel(ANCHOR); });
ON(PF.scroller||window,'scroll',function(){ if(ANCHOR&&$('panel').classList.contains('open'))anchorPanel(ANCHOR); },{passive:true});
/* dragging a category chip (Nov 30): it follows the pointer in both directions, so a bar that wraps onto two
   rows still works; drop it among the others to reorder, on More… to tuck it away there, or drag one out of
   the More… pop-up back into the row. Only the chips in the row take part in the reordering. */
ON($('cats'),'pointerdown',function(e){
  if(e.button!==0)return; var b=e.target.closest('.chip[data-cat]'); if(!b)return;
  var r=b.getBoundingClientRect();
  chipDrag={el:b,x:e.clientX,y:e.clientY,gx:e.clientX-r.left,gy:e.clientY-r.top,on:false,just:false,fromMore:!!b.closest('.morecats')};
});
function rowChips(){ return [].slice.call($('cats').querySelectorAll('.chip[data-cat]')).filter(function(k){ return !k.closest('.morecats'); }); }
function overEl(el,x,y){ if(!el||el.hidden)return false; var r=el.getBoundingClientRect(); return x>=r.left&&x<=r.right&&y>=r.top&&y<=r.bottom; }
/* where in the row the pointer falls, in reading order: rows above count, then chips left of it on its row */
function rowIndex(list,x,y){ return list.filter(function(k){ var r=k.getBoundingClientRect(), cy=r.top+r.height/2; return r.bottom<y-4?true:(r.top>y+4?false:r.left+r.width/2<x); }).length; }
ON(window,'pointermove',function(e){
  var D=chipDrag; if(!D.el)return;
  if(!D.on){ if(Math.abs(e.clientX-D.x)<4&&Math.abs(e.clientY-D.y)<4)return; D.on=true; D.el.classList.add('lifting'); PF.root.classList.add('moving'); }
  var more=$('cats').querySelector('.chip.more'), pop=$('cats').querySelector('.morecats');
  /* out of the More… list: it joins the row right away and drags like the rest (Nov 30) */
  if(D.fromMore&&!overEl(pop,e.clientX,e.clientY)&&!overEl(more,e.clientX,e.clientY)){ D.fromMore=false; D.left=true; var rc=rowChips(); D.el.style.transform=''; if(rc.length)rc[rc.length-1].after(D.el); else if(more)more.before(D.el); }
  var toMore=!D.fromMore&&(overEl(more,e.clientX,e.clientY)||overEl(pop,e.clientX,e.clientY));
  var out=HOOKS.chipOver.some(function(f){ return f(D,e); });
  if(more)more.classList.toggle('droptarget',toMore);
  if(!D.fromMore&&!toMore&&!out){
    var others=rowChips().filter(function(k){return k!==D.el}), idx=rowIndex(others,e.clientX,e.clientY), cur=rowChips().indexOf(D.el);
    if(idx!==cur){
      var before={}; others.forEach(function(k){ var r=k.getBoundingClientRect(); before[k.dataset.cat]=[r.left,r.top]; });
      if(idx>=others.length)others[others.length-1].after(D.el); else others[idx].before(D.el);
      others.forEach(function(k){ var r=k.getBoundingClientRect(), dx=before[k.dataset.cat][0]-r.left, dy=before[k.dataset.cat][1]-r.top; if(!dx&&!dy)return;
        k.classList.remove('u-tr-ease');k.classList.add('u-tr-none');k.style.transform='translate('+dx+'px,'+dy+'px)';k.getBoundingClientRect();k.classList.replace('u-tr-none','u-tr-ease');k.style.transform='';});
    }
  }
  D.el.style.transform=''; var r=D.el.getBoundingClientRect();
  D.el.style.transform='translate('+(e.clientX-D.gx-r.left)+'px,'+(e.clientY-D.gy-r.top)+'px)';
  D.toMore=toMore;
});
ON(window,'pointerup',function(e){
  var D=chipDrag; if(!D.el)return; chipDrag={};
  if(!D.on)return;
  PF.root.classList.remove('moving'); D.el.classList.remove('lifting'); D.el.style.transform='';
  var more=$('cats').querySelector('.chip.more'); if(more)more.classList.remove('droptarget');
  var c=cat(D.el.dataset.cat);
  if(c&&HOOKS.chipDrop.some(function(f){ return f(c,e); })){ save(); renderCats(); renderYear(); refreshPanel(); return; }
  if(D.toMore&&c){ c.more=true; }
  else if(D.left&&c){ c.more=false; var ids0=rowChips().map(function(k){return k.dataset.cat}); S.cats.sort(function(a,b){ var ia=ids0.indexOf(a.id), ib=ids0.indexOf(b.id); return (ia<0?1e3:ia)-(ib<0?1e3:ib); }); }
  else if(D.fromMore&&c){
    var pop=$('cats').querySelector('.morecats');
    if(!overEl(pop,e.clientX,e.clientY)){   /* dropped back on the row: it leaves More… and lands where it was dropped */
      var row=rowChips(), idx=rowIndex(row,e.clientX,e.clientY), ref=row[idx];
      c.more=false; S.cats.splice(S.cats.indexOf(c),1);
      var at=ref?S.cats.indexOf(cat(ref.dataset.cat)):(row.length?S.cats.indexOf(cat(row[row.length-1].dataset.cat))+1:S.cats.length);
      S.cats.splice(at<0?S.cats.length:at,0,c);
    }
  } else {
    var ids=rowChips().map(function(k){return k.dataset.cat});
    S.cats.sort(function(a,b){ var ia=ids.indexOf(a.id), ib=ids.indexOf(b.id); return (ia<0?1e3:ia)-(ib<0?1e3:ib); });
  }
  chipDrag.just=true;
  save(); renderCats(); renderYear(); refreshPanel();
});

ON($('year'),'pointerdown',function(e){ if(S.set.view!=='life'||e.button!==0)return; var b=e.target.closest('.lband'); if(!b)return; e.preventDefault(); closeLifePop();
  var sg=e.target.closest('.lseg'), at=+b.dataset.i;
  if(sg){ var t=S.trends.filter(function(x){return x.id===sg.dataset.tid})[0], k=+sg.dataset.k, st=t&&t.stretches[k]; if(!st)return;
    var gr=e.target.closest('.lh.lr'), kind=e.target.closest('.lh.ll')?'rl':gr?'share':(e.altKey?'dup':'move');
    LD={kind:kind,cat:b.dataset.cat,tid:t.id,k:k,at:at,x:e.clientX,y:e.clientY,moved:false,orig:{from:st.from,to:st.to,at:st.at?JSON.parse(JSON.stringify(st.at)):null},last:at};
    if(kind==='share'){ LD.j=+gr.dataset.j; var mix=mixAt(b.dataset.cat,at); LD.parts=mix.map(function(p){ return {s:p.s,w:p.w,at0:p.s.at?JSON.parse(JSON.stringify(p.s.at)):null,to0:p.s.to}; }); }
    return; }
  LD={kind:'new',cat:b.dataset.cat,a:at,b:at,x:e.clientX,y:e.clientY,moved:false}; lifeSel(); },true);
ON(window,'pointermove',function(e){ if(!LD)return; if(!LD.moved&&Math.abs(e.clientX-LD.x)+Math.abs(e.clientY-LD.y)<4)return;
  var first=!LD.moved; LD.moved=true; PF.root.classList.toggle('lmoving',LD.kind!=='new');
  var el2=activeDocument.elementFromPoint(e.clientX,e.clientY), b=el2&&el2.closest&&el2.closest('.lband[data-cat="'+LD.cat+'"]');
  if(LD.kind==='new'){ if(b){ LD.b=+b.dataset.i; lifeSel(); } return; }
  if(first&&LD.kind==='dup'){ var o=lifeStretch(LD); if(!o)return; o.t.stretches.push({from:o.s.from,to:o.s.to,share:o.s.share,at:o.s.at?JSON.parse(JSON.stringify(o.s.at)):undefined}); LD.k=o.t.stretches.length-1; }
  if(LD.kind==='share'){ lifeShare(e,b); return; }
  if(!b)return; var i=+b.dataset.i; if(i===LD.last&&!first)return; LD.last=i;
  var x=lifeStretch(LD); if(!x)return; var f=mi(LD.orig.from), to=mi(LD.orig.to);
  if(LD.kind==='rl'){ x.s.from=ymOf(Math.min(i,to)); }
  else if(LD.kind==='rr'){ x.s.to=ymOf(Math.max(i,f)); }
  else { var d=i-LD.at; x.s.from=ymOf(f+d); x.s.to=ymOf(to+d); if(LD.orig.at){ var na={}; Object.keys(LD.orig.at).forEach(function(ym){ na[ymOf(mi(ym)+d)]=LD.orig.at[ym]; }); x.s.at=na; } }
  renderYear(); });
ON(window,'pointerup',function(e){ if(!LD)return; var D=LD; LD=null; PF.root.classList.remove('lmoving'); var tp=$('lpct'); if(tp)tp.remove();
  if(D.kind==='share'){ if(D.moved){ D.parts.forEach(function(q){ lifePrune(q.s); }); save(); renderYear(); } else { var x0=lifeStretch(D); if(x0)lifePop(e.clientX,e.clientY,{cat:x0.t.cat,t:x0.t,k:D.k}); } return; }
  if(D.kind==='new'){ var a=Math.min(D.a,D.b), z=Math.max(D.a,D.b); LD={cat:D.cat,a:a,b:z}; lifeSel(); LD=null; lifePop(e.clientX,e.clientY,{cat:D.cat,from:ymOf(a),to:ymOf(z)}); return; }
  var x=lifeStretch(D); if(!x)return;
  if(!D.moved){ lifePop(e.clientX,e.clientY,{cat:x.t.cat,t:x.t,k:D.k}); return; }
  lifePrune(x.s); x.t.stretches.sort(function(p,q){return p.from<q.from?-1:1}); save(); renderYear();
  if(D.kind==='dup')toast('Copied '+x.t.name+' to '+ymNice(x.s.from)+(x.s.to!==x.s.from?' – '+ymNice(x.s.to):''));
  else if(D.kind==='rr'||D.kind==='rl')toast(x.t.name+': '+ymNice(x.s.from)+' – '+ymNice(x.s.to)); });
ON(window,'keydown',function(e){ if(e.key!=='Escape'||!LD)return; e.stopImmediatePropagation(); var D=LD; LD=null; PF.root.classList.remove('lmoving');
  var tp=$('lpct'); if(tp)tp.remove();
  if(D.kind==='share'&&D.moved){ lifeShareRestore(D); }
  else if(D.kind!=='new'&&D.moved){ var x=lifeStretch(D); if(x){ if(D.kind==='dup')x.t.stretches.splice(D.k,1); else { x.s.from=D.orig.from; x.s.to=D.orig.to; if(D.orig.at)x.s.at=D.orig.at; else delete x.s.at; } } }
  renderYear(); },true);
ON(window,'keydown',function(e){ if(e.key==='Escape'&&lpop){ e.stopImmediatePropagation(); closeLifePop(); } },true);

ON($('year'),'pointermove',function(ev){
  if(drag||ev.pointerType==='touch')return;
  var t=ev.target, d=null;
  if(!t.closest('.mname,.some,.seg,.sch')){ var day=t.closest('.day[data-date]'); d=day?day.dataset.date:null; if(!d){var row=t.closest('.mrow');if(row)d=dayFromRow(row,ev.clientX,ev.clientY);} }
  if(d===hovDate)return; hovDate=d; bands(d,d,'hov');
});
ON($('year'),'pointerleave',function(){hovDate=null;bands(null,null,'hov');});
// hovering an item highlights every piece of it (a span cut by a month edge too)
ON($('year'),'pointerover',function(e){ if(drag&&drag.moved)return; var cm=e.target.closest('.cellmark .mk'); if(cm){hoverItem(cm.dataset.id);return;} var it=e.target.closest('.seg,.sch'); hoverItem(it&&!it.classList.contains('ghost')?it.dataset.id:null); });
ON($('year'),'pointerleave',function(){hoverItem(null);});
ON($('year'),'dblclick',function(e){ var it=e.target.closest('.seg:not(.ghost),.sch:not(.ghost),.cellmark .mk'); if(!it)return; var n=findOrMake(it.dataset.id); if(!n)return; if(cpEl){cpEl.remove();cpEl=null;} if(popEl){popEl.remove();popEl=null;} openNote(n.id); });
ON($('year'),'pointerdown',function(ev){
  if(ev.button!==0)return;
  var t=ev.target;
  if(t.closest('.some.mini')&&!t.closest('.sch')){ ev.preventDefault(); S.set.someMin=false; save(); renderYear(); return; }
  var add=t.closest('.some .add'); if(add){ ev.preventDefault(); newNote({month:add.dataset.month}); return; }
  var rh=t.closest('.rh');
  if(rh&&!ev.altKey){ ev.preventDefault(); var sgr=rh.closest('.seg'), nr=findOrMake(sgr.dataset.id); if(!nr)return;
    drag={kind:'resize',lane0:(parseInt(sgr.style.gridRow,10)||2)-2,side:rh.classList.contains('rl')?'l':'r',id:nr.id,x:ev.clientX,y:ev.clientY,moved:false,el:sgr}; return; }
  var cmk=t.closest('.cellmark .mk')||t.closest('.cellmark');
  if(cmk){ var segFor=PF.root.querySelector('.seg[data-id="'+cmk.dataset.id+'"]'); if(segFor)t=segFor; }
  var sg=t.closest('.seg,.sch');
  if(sg){ ev.preventDefault(); var n=findOrMake(sg.dataset.id); if(!n)return;
    if(ev.altKey){ var cp=JSON.parse(JSON.stringify(n)); cp.id=uid(); S.notes.push(cp); var dupOf=n.id; n=cp; }
    drag={kind:sg.classList.contains('sch')?'some':'move',lane0:(parseInt(sg.style.gridRow,10)||2)-2,id:n.id,dup:!!dupOf,x:ev.clientX,y:ev.clientY,from:dateAt(ev.clientX,ev.clientY),moved:false,el:sg,rep:sg.dataset.rep||null};
    return; }
  var day=t.closest('.day[data-date]'), ds=day?day.dataset.date:null;
  if(!ds){ var row=t.closest('.mrow'); if(row&&!t.closest('.mname,.some'))ds=dayFromRow(row,ev.clientX,ev.clientY); }
  if(ds&&focusMode()&&!ev.altKey){ var fw=focusAt(ds); if(fw.length){ ev.preventDefault(); var ff=fw[fw.length-1].f, one=ff.from===(ff.to||ff.from);
    drag={kind:one?'fmove':ds===ff.from?'fl':ds===(ff.to||ff.from)?'fr':'fmove',f:ff,fo:{from:ff.from,to:ff.to||ff.from},from:ds,day:ds,x:ev.clientX,y:ev.clientY,moved:false}; return; } }
  if(ds){ ev.preventDefault(); drag={kind:'new',a:ds,b:ds,x:ev.clientX,y:ev.clientY,moved:false,closing:$('panel').classList.contains('open')}; if(!drag.closing)paintRange(drag.a,drag.b); }
  else if($('panel').classList.contains('open')&&!t.closest('.seg,.sch,.some .add'))closePanel();
});
ON(window,'pointermove',function(ev){
  if(!drag)return;
  if(!drag.moved&&Math.abs(ev.clientX-drag.x)+Math.abs(ev.clientY-drag.y)<5)return;
  drag.moved=true;
  var d=dateAt(ev.clientX,ev.clientY);
  if(drag.f){ if(!d)return; var F=drag.f, o=drag.fo; PF.root.classList.add(drag.kind==='fmove'?'moving':'resizing');
    if(drag.kind==='fmove'){ var kk=diff(drag.from,d); F.from=addDays(o.from,kk); F.to=addDays(o.to,kk); } else if(drag.kind==='fl'){ F.from=d>o.to?o.to:d; F.to=o.to; } else { F.from=o.from; F.to=d<o.from?o.from:d; }
    renderYear(); return; }
  if(drag.kind==='new'){ if(d){drag.b=d;paintRange(drag.a,drag.b);} return; }
  var n=find(drag.id); if(!n)return;
  if(!drag.orig){ drag.orig={start:n.start,end:n.end,month:n.month}; PF.root.classList.add(drag.kind==='resize'?'resizing':'moving');
    drag.lanes={}; PF.root.querySelectorAll('.mrow').forEach(function(r){ drag.lanes[r.dataset.k]=(+r.dataset.lanes)||1; }); }
  var mo=drag.kind!=='resize'&&!d?someAt(ev.clientX,ev.clientY):null;
  var key=d||(mo?'S'+mo:'none'); if(key===drag.last)return; drag.last=key;
  o=drag.orig;
  if(drag.kind==='resize'){
    var oe=o.end||o.start;
    if(!d){ n.start=o.start; if(o.end)n.end=o.end; else delete n.end; }
    else if(drag.side==='l'){ n.start=d>oe?oe:d; n.end=oe; }
    else { n.start=o.start; n.end=d<o.start?o.start:d; }
    if(n.end===n.start)delete n.end;
  }
  else if(mo){ delete n.start; delete n.end; n.month=mo; }
  else if(drag.kind==='move'){
    if(d&&drag.from){ var k=diff(drag.from,d); n.start=addDays(o.start,k); if(o.end)n.end=addDays(o.end,k); }
    else { n.start=o.start; if(o.end)n.end=o.end; }
  } else {
    if(d){ n.start=d; delete n.end; delete n.month; } else { delete n.start; n.month=o.month; }
  }
  renderYear(); liftSeg(n.id); markDrop(mo); var ry=n.start&&drag.from&&yearly(n,+drag.from.slice(0,4)); if(ry)paintRange(ry,ry); else if(n.start)paintRange(n.start,n.end||n.start);
});
ON(window,'pointerup',function(ev){
  if(!drag)return; var D=drag; drag=null;
  if(ghost){ghost.remove();ghost=null;} PF.root.classList.remove('moving');
  paintRange(null,null);
  if(D.f){ PF.root.classList.remove('resizing'); if(D.moved){ save(); renderYear(); } else newNote({start:D.day}); return; }
  if(D.kind==='new'){
    if(D.closing&&!D.moved){ closePanel(); return; }
    var a=D.a<D.b?D.a:D.b, b=D.a<D.b?D.b:D.a;
    if(focusMode()&&D.moved&&a!==b){ focusPick(a,b,ev.clientX,ev.clientY); return; }   /* with Focus showing, a drag marks focus; a click still adds an item */
    newNote(a===b?{start:a}:{start:a,end:b});
    return;
  }
  var n=find(D.id); if(!n)return;
  PF.root.classList.remove('moving');PF.root.classList.remove('resizing');
  var dmo=D.kind!=='resize'&&D.moved&&!dateAt(ev.clientX,ev.clientY)?someAt(ev.clientX,ev.clientY):null; markDrop(null);
  if(D.dup&&(!D.moved||(!dateAt(ev.clientX,ev.clientY)&&!dmo))){ S.notes=S.notes.filter(function(x){return x.id!==n.id}); renderYear(); return; }
  if(!D.moved&&$('panel').classList.contains('open')&&panelMode==='note'){ if(pickedId===n.id)closePanel(); else openNote(n.id); return; }
  if(!D.moved&&!n.start&&typeof themePop==='function'){ themePop(n,D.el&&D.el.isConnected?D.el:PF.root.querySelector('.sch[data-id="'+n.id+'"]')); return; }   /* special calendars: a click on a monthly theme opens what to expect (Dec 10) */
  if(!D.moved){ var r0=(D.el&&D.el.isConnected?D.el:PF.root.querySelector('.seg[data-id="'+n.id+'"],.sch[data-id="'+n.id+'"]')); var rb=r0?r0.getBoundingClientRect():{left:ev.clientX,bottom:ev.clientY}; itemPop(n,Math.max(rb.left,ev.clientX-60),rb.bottom+8,false,r0?rb:null); return; }
  var d=dateAt(ev.clientX,ev.clientY);
  if(dmo&&D.orig){ delete n.start; delete n.end; n.month=dmo; if(D.dup)toast('Duplicated '+(n.title||'Untitled')); else if(D.kind==='move')toast((n.title||'Untitled')+' moved to Sometime in '+MNL[+dmo.slice(5)-1]); save(); renderYear(); if(pickedId===n.id)openNote(n.id); return; }
  if(!d||!D.orig){ revertDrag(D); renderYear(); return; }
  /* a repeating occasion moved from a later year: ask, the way calendars do (Nick, Nov 30) */
  if(D.rep&&D.kind==='move'&&!D.dup){ var to=n.start, k=diff(D.orig.start,to); revertDrag(D); renderYear(); if(k)repAsk(n,D.rep,k,to,ev.clientX,ev.clientY); return; }
  if(D.dup)toast('Duplicated '+(n.title||'Untitled'));
  if(D.kind==='some') toast((n.title||'Untitled')+' set for '+nice(n.start));
  save();renderYear(); if(pickedId===n.id)openNote(n.id);
});
ON(window,'keydown',function(e){ if(e.key==='Alt')PF.root.classList.add('alt'); });
ON(window,'keyup',function(e){ if(e.key==='Alt')PF.root.classList.remove('alt'); });
ON(window,'blur',function(){PF.root.classList.remove('alt');});
ON(window,'keydown',function(e){ if(e.key==='Enter'&&(e.metaKey||e.ctrlKey)){ if(cpEl){e.preventDefault();closeCat();return;} if(popEl){e.preventDefault();closePop();return;} if($('panel').classList.contains('open')){ e.preventDefault(); if(activeDocument.activeElement&&activeDocument.activeElement.blur)activeDocument.activeElement.blur(); closePanel(); return; } } });

/* click away closes the panel */
ON(activeDocument,'pointerdown',function(e){
  if(!$('panel').classList.contains('open'))return;
  if(e.target.closest('aside,.veil,button,input,label,#year,#setdd'))return;
  /* the note's own editor (Obsidian's, beside the panel) and the menus and pickers it opens belong to the panel too */
  if(e.target.closest('.lytlc-ed,.menu,.suggestion-container,.modal-container,.popover,.prompt'))return;
  closePanel();
});

ON(window,'keydown',function(e){ var mc=PF.root.querySelector('.mcal'); if(e.key==='Escape'&&mc){ e.stopImmediatePropagation(); e.preventDefault(); mc.remove(); } },true);
ON(window,'keydown',function(e){ if(panelMode!=='glance'||!$('panel').classList.contains('open')||(e.key!=='ArrowLeft'&&e.key!=='ArrowRight')||e.metaKey||e.ctrlKey||e.altKey)return; var t=e.target; if(t&&(t.tagName==='INPUT'||t.tagName==='TEXTAREA'||t.isContentEditable))return; e.preventDefault(); openGlance(GY+(e.key==='ArrowLeft'?-1:1)); });
ON(activeDocument,'contextmenu',function(e){
  var it=e.target.closest('#year .seg:not(.ghost),#year .sch:not(.ghost),.cellmark .mk');
  if(it){ var ni=findOrMake(it.dataset.id); if(ni){ e.preventDefault(); itemPop(ni,e.clientX,e.clientY,false,it.getBoundingClientRect()); return; } }
  if(focusMode()&&e.target.closest('#year .mrow')&&!e.target.closest('.mname,.some')){ var fd=dateAt(e.clientX,e.clientY); if(fd){ e.preventDefault(); focusDayMenu(fd,e.clientX,e.clientY); return; } }
  var t=e.target.closest('[data-cat]'); if(!t)return;
  var c=cat(t.dataset.cat); if(!c)return;
  e.preventDefault(); catPop(c,e.clientX,e.clientY);
});
ON(activeDocument,'pointerdown',function(e){
  if(cpEl&&!e.target.closest('.pop.cat')){ closeCat(); e.stopPropagation(); return; }
  if(popEl&&!cpEl&&!e.target.closest('.pop')){
    var it=e.target.closest('.seg,.sch,.cellmark .mk');
    if(it&&it.dataset.id===popEl._id&&Date.now()-popEl._t<450){ var id=popEl._id; popEl.remove();popEl=null; openNote(id); e.stopPropagation(); e.preventDefault(); return; }   // double-click: the details card
    closePop(); e.stopPropagation(); }
},true);
/* click away (Dec 6 audit): every small menu and pop-up closes here, in one place, instead of ten listeners of their own.
   Each entry: is it open, what counts as inside it, how to close it. Nothing here re-renders what you're clicking on. */
function afterClick(fn){ addEventListener('pointerup',function(){ window.setTimeout(fn,0); },{once:true,capture:true}); }   /* after the click lands, never before it */
var AWAY=[
  [function(){ return lpop; }, '.lpop,.lband,.lst', function(){ closeLifePop(); }],
  [function(){ return ypick; }, '.ypick,#ylab', function(){ closeYearPick(); }],
  [function(){ return thpop; }, '.thpop,#thOrb', function(){ closeThemes(); }],
  [function(){ return PF.root.querySelector('.ppick'); }, '.ppick,.plegend .pli,.plleg .pli', function(x){ x.remove(); }],
  [function(){ return PF.root.querySelector('.mcal'); }, '.mcal,.dbtn', function(x){ x.remove(); }],
  [function(){ return activeDocument.querySelector('.morecats:not([hidden])'); }, '.morecats,.chip.more,.effcaret', function(){ [].forEach.call(activeDocument.querySelectorAll('.morecats:not([hidden])'),function(x){ x.hidden=true; }); moreOpen=false; }],
  [function(){ var eo=S.set.effOpen||{}; return Object.keys(eo).some(function(k){ return eo[k]; }); }, '.effpop,.effcaret', function(){ S.set.effOpen={}; save(); afterClick(renderCats); }],   /* it used to redraw the bar on pointerdown, so the chip you clicked vanished before its click */
  [function(){ return $('setdd').classList.contains('open')&&!cpEl; }, '#setdd,.setbar,.pop,.veil', function(){ closeSettings(); }]
];
ON(activeDocument,'pointerdown',function(e){ var t=e.target; if(!t||!t.closest)return; AWAY.concat(HOOKS.away).forEach(function(a){ var o=a[0](); if(o&&!t.closest(a[1]))a[2](o); }); },true);
/* Escape belongs to the calendar while you're in it (Nov 30): it closes what's open and goes no further,
   so Obsidian never also takes it and switches you to another tab. Obsidian's own menus, modals and
   suggestions still get their Escape, and so does the note editor in the card. */

function escKey(){ for(var ei=0;ei<HOOKS.esc.length;ei++)if(HOOKS.esc[ei]())return; if(repClose){ repClose(); return; } if(drag&&drag.f){ drag.f.from=drag.fo.from; drag.f.to=drag.fo.to; drag=null; PF.root.classList.remove('moving'); PF.root.classList.remove('resizing'); renderYear(); return; } if(effSugClose){ effSugClose(); return; } var ppk=PF.root.querySelector('.ppick'); if(ppk){ ppk.remove(); return; } if(prv){ closePrint(); return; } if(ypick){ closeYearPick(); return; } if(thpop){ closeThemes(); $('thOrb').focus(); return; } var setOpen=$('setdd').classList.contains('open')&&!cpEl&&!popEl&&!(drag&&drag.orig);
  (function(){ if(drag&&drag.orig){ if(drag.dup){ var did=drag.id; S.notes=S.notes.filter(function(x){return x.id!==did}); } else revertDrag(drag); drag=null; PF.root.classList.remove('moving');PF.root.classList.remove('resizing'); paintRange(null,null); renderYear(); return; } if(cpEl){closeCat();return;} if(popEl){closePop();return;} if($('veil').classList.contains('open'))closeExport(); else closePanel(); })();
  if(setOpen)closeSettings(); }
ON(window,'keydown',function(e){ if(e.key!=='Escape'||e.defaultPrevented)return;
  if(e.target&&e.target.closest&&e.target.closest('.modal-container,.menu,.suggestion-container,.prompt,.popover'))return;
  e.preventDefault(); e.stopImmediatePropagation(); escKey(); },true);

/* click the year for a year picker (Nov 30): "This year" first, then the years around it, a decade to a page */
var ypick=null;
function closeYearPick(){ if(ypick){ ypick.remove(); ypick=null; $('ylab').setAttribute('aria-expanded','false'); } }
function yearPick(){
  if(ypick){ closeYearPick(); return; }
  var now=new Date().getFullYear(), lab=$('ylab'), r=lab.getBoundingClientRect(), m=el('div','ypick'); m.setAttribute('role','dialog'); m.setAttribute('aria-label','Choose a year');
  var start=Math.floor(Y/10)*10-1;
  function draw(){ m.textContent='';
    var t=el('button','ythis'+(Y===now?' on':''),'This year · '+now); t.onclick=function(){ closeYearPick(); goYear(now,true); }; m.appendChild(t);
    var nav=el('div','ynav'); var pv=el('button','','‹'); pv.setAttribute('aria-label','Earlier years'); pv.onclick=function(e){ e.stopPropagation(); start-=10; draw(); };
    var nx=el('button','','›'); nx.setAttribute('aria-label','Later years'); nx.onclick=function(e){ e.stopPropagation(); start+=10; draw(); };
    nav.appendChild(pv); nav.appendChild(el('span','num',(start+1)+'–'+(start+10))); nav.appendChild(nx); m.appendChild(nav);
    var g=el('div','ygrid');
    for(var y=start;y<start+12;y++)(function(y){ var b=el('button','num'+(y===Y?' on':'')+(y===now?' now':'')+(y<=start||y>start+10?' out':''),String(y)); b.onclick=function(){ closeYearPick(); goYear(y,true); }; g.appendChild(b); })(y);
    m.appendChild(g); }
  draw();
  m.style.left=Math.round(r.left+r.width/2-120)+'px'; m.style.top=Math.round(r.bottom+8)+'px';
  PF.layer.appendChild(m); ypick=m; lab.setAttribute('aria-expanded','true');
}
ON($('thOrb'),'click',function(e){ e.stopPropagation(); openThemes(); });
(function(){ var lab=$('ylab'); lab.setAttribute('role','button'); lab.setAttribute('tabindex','0'); lab.setAttribute('aria-haspopup','dialog'); lab.title='Choose a year';
  lab.onclick=function(e){ e.stopPropagation(); yearPick(); };
  lab.onkeydown=function(e){ if(e.key==='Enter'||e.key===' '){ e.preventDefault(); yearPick(); } }; })();
$('prev').onclick=function(){ goYear(Y-1,true); };
$('next').onclick=function(){ goYear(Y+1,true); };
/* more years load only while you're the one scrolling (wheel, trackpad, keys, the scroll bar), so nothing can keep loading
   and scrolling on its own (Nov 30: a runaway downward scroll in Obsidian) */
var userScrollT=0; function userScrolled(){ userScrollT=Date.now(); }
/* the year shown is the one a quarter of the way down the view, so a tall December no longer holds back the new year (Nick, Dec 1) */
function viewProbe(){ var hdr=parseFloat(getComputedStyle(PF.themeEl).getPropertyValue('--hdr'))||0, vh=PF.scrollEl.getBoundingClientRect&&PF.scrollEl!==activeDocument.documentElement&&PF.scrollEl!==activeDocument.scrollingElement?PF.scrollEl.getBoundingClientRect().bottom:innerHeight;
  return hdr+Math.min(160,Math.max(40,(vh-hdr)*.25)); }
/* where you were (Nick, Dec 7: a reload landed in 2025 or 2027): the month at the probe and how far into it, kept on this device.
   On opening, the calendar goes back there, and holds it while the vault's notes arrive and the rows grow, until you scroll */
var AT_KEY='lytlc.at', atT=0, atLoad=Date.now();
function atRead(){ try{ return JSON.parse(PF.lsGet(AT_KEY)||'null'); }catch(e){ return null; } }
function atRemember(row,probe){ var a={k:row.dataset.k,off:Math.round(row.getBoundingClientRect().top-probe)}; window.clearTimeout(atT); atT=window.setTimeout(function(){ try{ PF.lsSet(AT_KEY,JSON.stringify(a)); }catch(e){ /* storage may be off */ } },250); }
function atPinned(){ return S.set.scroll&&(!S.set.view||S.set.view==='year')&&userScrollT<atLoad&&Date.now()-atLoad<15000&&!!atRead(); }
function atRestore(){ if(!atPinned())return; var a=atRead(), row=PF.root.querySelector('.mrow[data-k="'+a.k+'"]'); if(!row)return;
  holdScroll=Date.now()+300; PF.scroller.scrollBy(0,row.getBoundingClientRect().top-viewProbe()-a.off); }
['wheel','touchmove','keydown'].forEach(function(t){ ON(PF.scrollEl,t,userScrolled,{passive:true}); });
ON(PF.scrollEl,'pointerdown',userScrolled,{passive:true}); ON(PF.scrollEl,'pointermove',function(e){ if(e.buttons)userScrolled(); },{passive:true});
ON(window,'blur',function(){ var D=chipDrag; if(D&&D.el){ chipDrag={}; PF.root.classList.remove('moving'); D.el.classList.remove('lifting'); D.el.style.transform=''; if(D.on){ renderCats(); } } });
ON(PF.scrollEl,'scroll',function(){ if(S.set.places&&!placeLegend.t)placeLegend.t=window.requestAnimationFrame(function(){ placeLegend.t=0; placeLegend(); }); },{passive:true});
ON(PF.scrollEl,'scroll',function(){ if(!S.set.scroll||(S.set.view&&S.set.view!=='year')||scrollBusy||drag||Date.now()<holdScroll)return; scrollBusy=true; window.requestAnimationFrame(function(){ scrollBusy=false;
  var probe=viewProbe(), rows=PF.root.querySelectorAll('.mrow:not(.h2)'), top=null;
  for(var i=0;i<rows.length;i++){ if(rows[i].getBoundingClientRect().bottom>probe){ top=rows[i]; break; } }
  if(top&&+top.dataset.y!==Y){ Y=+top.dataset.y; S.year=Y; $('ylab').textContent=Y; save(); }
  if(top&&!atPinned())atRemember(top,probe);
  var doc=PF.themeEl; if(Date.now()-userScrollT>1500)return;
  if(PF.sy()+PF.vh()>doc.scrollHeight-900){ SCR.to+=12; if(SCR.to-SCR.from>59){ var cut=yearRow(Math.floor(SCR.from/12)+1), h0=cut?cut.getBoundingClientRect().top:0; SCR.from+=12; renderYear(); var cut2=yearRow(Math.floor(SCR.from/12)); if(cut2)PF.scroller.scrollBy(0,cut2.getBoundingClientRect().top-h0); } else renderYear(); }
  else if(PF.sy()<600){ var first=PF.root.querySelector('.mrow'), t0=first?first.getBoundingClientRect().top:0, key=first?first.dataset.k:null; SCR.from-=12; if(SCR.to-SCR.from>59)SCR.to-=12; renderYear(); var again=key&&PF.root.querySelector('.mrow[data-k="'+key+'"]'); if(again)PF.scroller.scrollBy(0,again.getBoundingClientRect().top-t0); }
}); },{passive:true});
$('yearNote').onclick=function(e){ e.stopPropagation(); if(panelMode==='year'&&$('panel').classList.contains('open'))closePanel(); else openYear(); };   /* no menu (Nick, Dec 7): one click, the year's note */
if(!PF.canExport){ var xb=$('setbar').querySelector('[data-tab="export"]'); if(xb){ xb.title='Note properties'; xb.setAttribute('aria-label','Note properties'); } }
['setbar','setbar2'].forEach(function(id){ ON($(id),'click',function(e){ var b=e.target.closest('button'); if(!b||!b.dataset.tab)return; if($('setdd').classList.contains('open')&&setTab===b.dataset.tab)closeSettings(); else openSettings(b.dataset.tab); }); });
$('settingsBtn').onclick=function(){ if($('setdd').classList.contains('open'))closeSettings(); else openSettings(); };

ON(window,'resize',relayout);
$('printBtn').onclick=function(e){ e.stopPropagation(); openPrint(); };
/* the Sometime Sidebar's left edge: grab on hover, drag to widen or narrow (Nick, Dec 2) */
ON(PF.root,'pointerdown',function(e){ var g=e.target.closest&&e.target.closest('.somegrip'); if(!g)return; e.preventDefault(); e.stopPropagation();
  var x0=e.clientX, w0=Math.max(90,Math.min(480,S.set.someW||150)), w=w0; PF.root.classList.add('somedrag');
  var mv=function(ev){ w=Math.max(90,Math.min(480,w0-(ev.clientX-x0))); PF.root.style.setProperty('--somew',w+'px'); };
  var up=function(){ window.removeEventListener('pointermove',mv,true); window.removeEventListener('pointerup',up,true); PF.root.classList.remove('somedrag'); if(w!==w0){ S.set.someW=Math.round(w); save(); renderYear(); } };
  window.addEventListener('pointermove',mv,true); window.addEventListener('pointerup',up,true); },true);
ON(PF.root,'dblclick',function(e){ if(e.target.closest&&e.target.closest('.somegrip')){ delete S.set.someW; save(); renderYear(); } });
/* the thread buttons: a click turns that thread on (switching from the other one), a second click turns it off */
['places','focus'].forEach(function(m){ $(m==='focus'?'focusBtn':'placesBtn').onclick=function(){ var lit=S.set.places&&hlMode()===m; S.set.hl=m; S.set.places=!lit; if(S.set.view==='life')setView('year'); save(); renderYear(); }; });
$('turnBtn').onclick=function(){ if(S.set.view==='life'||S.set.view==='lived')setView('year'); var on=!vertOn(), c=PF.layer.querySelector('.chk.hasvert input')||PF.root.querySelector('.chk.hasvert input'); S.set.vert=on; CHK_AFTER.vert(on); save(); if(c)c.checked=on; };
$('glanceBtn').onclick=function(){ if(panelMode==='glance'&&$('panel').classList.contains('open'))closePanel(); else openGlance(); };
lifeSync();
$('lifeBtn').onclick=function(){ setView(S.set.view==='life'?'year':'life'); };
if(!PF.advanced){ $('advBtn').hidden=true; if(S.set.view==='lived')S.set.view='year'; }
$('advBtn').onclick=function(e){ e.stopPropagation(); setView(S.set.view==='lived'?'year':'lived'); };   /* one view for now, so one click (Nick, Nov 30); a menu returns when there are more */
/* in Where you've lived, the calendar's own controls (year, Whole, Half, year note) take you back to the calendar and then do their job (Nov 30) */
ON(PF.root,'click',function(e){ if(S.set.view!=='lived'||!e.target.closest)return; if(e.target.closest('#shape,.yr,#yearNote'))setView('year'); },true);
PF.root.classList.toggle('lifeview',S.set.view==='life'||S.set.view==='lived'); PF.root.classList.toggle('livedview',S.set.view==='lived'); $('lifeBtn').classList.toggle('on',S.set.view==='life'); $('advBtn').classList.toggle('on',S.set.view==='lived');
mkDefs(); var bm=$('brandMotif'); bm.appendChild(mk('c v')); bm.appendChild(el('i')); bm.appendChild(mk('m'));
applySet();renderCats();shapeSync();renderYear();setHdr();
atLoad=Date.now(); if(S.set.scroll)window.requestAnimationFrame(function(){ var a=atRead(), y=a&&+String(a.k).split('-')[0]; goYear(y||S.year); atRestore(); });

}
