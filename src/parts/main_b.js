/* ---------------- time / hours (Australia/Sydney) ---------------- */
const TZ='Australia/Sydney';
const DAYS=['Monday','Tuesday','Wednesday','Thursday','Friday','Saturday','Sunday'];
function sydParts(d=new Date()){
  const p=new Intl.DateTimeFormat('en-AU',{timeZone:TZ,weekday:'long',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',second:'2-digit',hour12:false}).formatToParts(d);
  const g=t=>(p.find(x=>x.type===t)||{}).value;
  const h=(+g('hour'))%24;
  return {day:g('weekday'),y:+g('year'),m:+g('month'),d:+g('day'),h,mi:+g('minute'),s:+g('second'),mins:h*60+(+g('minute'))};
}
const pad2=n=>String(n).padStart(2,'0');
const todayIso=()=>{const n=sydParts();return `${n.y}-${pad2(n.m)}-${pad2(n.d)}`};
function weekDates(){
  const n=sydParts(), idx=DAYS.indexOf(n.day), base=Date.UTC(n.y,n.m-1,n.d);
  return DAYS.map((name,i)=>{const t=new Date(base+(i-idx)*864e5);return {name,iso:t.toISOString().slice(0,10),date:t.getUTCDate(),mon:t.toLocaleString('en-AU',{month:'short',timeZone:'UTC'}),rel:i-idx}});
}
const toMin=t=>{const[h,m]=(t||'0:0').split(':').map(Number);return h*60+(m||0)};
function fmtTime(t){if(!t)return'';let[h,m]=t.split(':').map(Number);const ap=h>=12?'pm':'am';h=h%12||12;return m?`${h}:${pad2(m)}${ap}`:`${h}${ap}`}
function hoursFor(day,iso){
  const base=(C.contact.schedule||[]).find(s=>s.day===day)||{closed:true};
  const sp=(C.hours.special||[]).find(s=>s.date===iso);
  if(!sp) return base;
  return {day,open:sp.open||base.open,close:sp.close||base.close,closed:!!sp.closed,label:sp.label};
}
function todayHours(){const n=sydParts();return hoursFor(n.day,todayIso())}
function openStatus(){
  const n=sydParts(), s=todayHours();
  if(!s||s.closed) return {open:false,text:'Closed today'};
  const o=toMin(s.open),c=toMin(s.close);
  if(n.mins>=o&&n.mins<c) return {open:true,text:`Open now · closes ${fmtTime(s.close)}`};
  if(n.mins<o) return {open:false,text:`Closed · opens ${fmtTime(s.open)}`};
  return {open:false,text:'Closed now · see you tomorrow'};
}
function todayProgress(){const n=sydParts(),s=todayHours();if(!s||s.closed)return 0;const o=toMin(s.open),c=toMin(s.close);if(n.mins<=o)return 0;if(n.mins>=c)return 100;return Math.round((n.mins-o)/(c-o)*100)}
function todayText(){const s=todayHours();return s.closed?'Closed today':`Today ${fmtTime(s.open)} – ${fmtTime(s.close)}`}
function fmtDate(d){try{return new Date(d+'T00:00:00').toLocaleDateString('en-AU',{day:'numeric',month:'short',year:'numeric'})}catch(e){return d}}
function drawDays(s){s=String(s||'').toLowerCase();if(/every ?day|daily/.test(s))return DAYS.slice();return DAYS.filter(d=>new RegExp('\\b'+d.slice(0,3).toLowerCase()).test(s))}
function nextDraw(s){const dd=drawDays(s);if(!dd.length)return null;const idx=DAYS.indexOf(sydParts().day);for(let k=0;k<7;k++)if(dd.includes(DAYS[(idx+k)%7]))return k;return null}
const drawLabel=k=>k===0?'Today':k===1?'Tomorrow':DAYS[(DAYS.indexOf(sydParts().day)+k)%7];
function ago(t){const s=(Date.now()-t)/1000;if(s<45)return'just now';if(s<3600)return Math.round(s/60)+' min ago';if(s<86400)return Math.round(s/3600)+' h ago';if(s<172800)return'yesterday';return new Date(t).toLocaleDateString('en-AU',{day:'numeric',month:'short'})}

/* ---------------- themes ---------------- */
const THEMES={
  classic:{n:'Classic',mode:'light',brand:true},
  'classic-dark':{n:'Classic Dark',mode:'dark',brand:true},
  fire:{n:'Fire Engine',mode:'light',p:'#e11d2e',a:'#ffb703',d:'#2a0808',bg:'#fff3f0'},
  ocean:{n:'Ocean',mode:'light',p:'#0284c7',a:'#2dd4bf',d:'#082033',bg:'#edf6fc'},
  forest:{n:'Forest',mode:'light',p:'#15803d',a:'#facc15',d:'#0c1f12',bg:'#f0f7ee'},
  sunset:{n:'Sunset',mode:'light',p:'#ea580c',a:'#ec4899',d:'#2a1009',bg:'#fff5ec'},
  candy:{n:'Candy',mode:'light',p:'#db2777',a:'#8b5cf6',d:'#2a0d22',bg:'#fff0f7'},
  midnight:{n:'Midnight',mode:'dark',p:'#3b82f6',a:'#facc15',d:'#050a16',bg:'#0a1020'},
  grape:{n:'Grape Night',mode:'dark',p:'#a855f7',a:'#f472b6',d:'#0b0615',bg:'#120a1f'},
  emerald:{n:'Emerald Night',mode:'dark',p:'#10b981',a:'#fbbf24',d:'#03110c',bg:'#07160f'}
};
function themeId(){let id=(C.brand.themePicker!==false&&ls.get(LS_THEME))||C.brand.defaultTheme||'classic';if(id==='auto')id=matchMedia('(prefers-color-scheme: dark)').matches?'classic-dark':'classic';return THEMES[id]?id:'classic'}
function themeVars(id){
  const T=THEMES[id]||THEMES.classic,b=C.brand,dark=T.mode==='dark';
  const p=T.brand?b.primary:T.p,a=T.brand?b.accent:T.a,d=T.brand?b.dark:T.d,bg=T.brand?(dark?'#0e0c0b':b.cream):T.bg;
  return {'--red':p,'--accent':a,'--dark':d,'--cream':bg,'--bg':bg,
    '--surface':dark?`color-mix(in srgb,${bg} 90%,#fff)`:'#fff','--surface-2':dark?`color-mix(in srgb,${bg} 83%,#fff)`:`color-mix(in srgb,${bg} 55%,#fff)`,
    '--text':dark?'#f3eee7':'#1b1917','--muted':dark?'#aaa197':'#6b645d','--line':dark?'rgba(255,255,255,.09)':'rgba(20,18,16,.09)',
    '--glass':`color-mix(in srgb,${bg} ${dark?74:80}%,transparent)`,
    '--card-shadow':dark?'0 1px 0 rgba(255,255,255,.06),0 20px 44px -24px rgba(0,0,0,.8)':'0 1px 0 rgba(20,18,16,.09),0 18px 40px -24px rgba(20,18,16,.28)',
    '--shadow':dark?'0 24px 60px -24px rgba(0,0,0,.85)':'0 24px 60px -24px rgba(20,18,16,.38)'};
}
function applyColours(){document.title=pageTitle();$('meta[name=description]').content=tok(C.meta.description||'');setFavicon()}
function applyTheme(){
  const id=themeId(),T=THEMES[id],v=themeVars(id),root=document.documentElement;
  const css=Object.entries(v).map(([k,x])=>`${k}:${x}`).join(';');
  root.setAttribute('style',css);root.dataset.theme=T.mode;
  ls.set('fsn_theme_css',css);ls.set('fsn_theme_mode',T.mode);
  $('meta[name=theme-color]').content=v['--bg'];
  $$('.theme-btn').forEach(b=>b.hidden=C.brand.themePicker===false);
}
function setTheme(id,origin){
  ls.set(LS_THEME,id);
  const go=()=>{applyTheme();if(hero3d)rebuildHero()};
  if(origin){const r=origin.getBoundingClientRect();document.documentElement.style.setProperty('--vtx',(r.left+r.width/2)+'px');document.documentElement.style.setProperty('--vty',(r.top+r.height/2)+'px')}
  if(document.startViewTransition&&!reduceMotion)document.startViewTransition(go);else go();
  const name=id==='auto'?'Auto (match device)':THEMES[id].n;toast(`🎨 ${name} theme`,1400);
}
function openThemePicker(btn){
  let p=$('#theme-pop');if(p){p.remove();return}
  p=document.createElement('div');p.id='theme-pop';p.setAttribute('role','dialog');p.setAttribute('aria-label','Choose a colour theme');
  const cur=ls.get(LS_THEME)||C.brand.defaultTheme||'classic';
  const sw=id=>{const v=themeVars(id);return `<span class="sw" style="background:conic-gradient(${v['--red']} 0 33%,${v['--accent']} 0 66%,${v['--bg']} 0)"></span>`};
  p.innerHTML=`<div class="tp-head">${icon('palette')}<b>Colour theme</b></div><div class="tp-grid">${Object.entries(THEMES).map(([id,T])=>`<button type="button" data-t="${id}" class="${cur===id?'on':''}">${sw(id)}<span>${esc(T.n)}</span><small>${T.mode==='dark'?'Dark':'Light'}</small></button>`).join('')}<button type="button" data-t="auto" class="${cur==='auto'?'on':''}"><span class="sw" style="background:conic-gradient(#fbf6ee 0 50%,#141210 0)"></span><span>Auto</span><small>Match device</small></button></div>`;
  document.body.appendChild(p);
  const r=btn.getBoundingClientRect(),w=Math.min(340,innerWidth-24);p.style.width=w+'px';p.style.top=(r.bottom+10)+'px';p.style.left=Math.max(12,Math.min(innerWidth-w-12,r.right-w))+'px';
  $$('[data-t]',p).forEach(b=>b.onclick=()=>{$$('[data-t]',p).forEach(x=>x.classList.toggle('on',x===b));setTheme(b.dataset.t,b);setTimeout(()=>p.remove(),250)});
  const off=e=>{if(!p.isConnected){removeEventListener('pointerdown',off);return}if(!p.contains(e.target)&&!e.target.closest('.theme-btn')){p.remove();removeEventListener('pointerdown',off)}};
  setTimeout(()=>addEventListener('pointerdown',off),0);
}
function toggleTheme(e){openThemePicker(e&&e.currentTarget&&e.currentTarget.closest('button')||$('.theme-btn'))}

/* ---------------- render: chrome ---------------- */
function navItems(){return C.nav.filter(n=>n.show!==false)}
function renderAnnounce(){
  const t=C.topbar, el=$('#announce');
  if(!t.show){el.hidden=true;el.innerHTML='';return}
  el.hidden=false;
  el.innerHTML=`<div class="in"><span class="tb-text">${esc(t.text)}</span>${t.linkText?`<a ${linkAttrs(t.link)}>${esc(t.linkText)}</a>`:''}</div>`;
}
function renderSidebar(){
  const s=C.sidebar, st=openStatus(), net=(C.footer.social||[]).filter(x=>x.url);
  $('#sidebar').innerHTML=`<div class="sb-top"><a class="brand" href="#/" aria-label="${esc(C.brand.name)} home">${brandHTML()}</a><button class="sb-collapse" type="button" aria-label="Collapse sidebar" title="Collapse sidebar">${icon('left')}</button></div>
  <a class="sb-today" href="#/hours"><span class="ring-prog" style="--p:${todayProgress()}">${icon('clock')}</span><div><b data-status-text>${esc(st.text)}</b><small>${esc(todayText())}</small></div></a>
  <div class="sb-scroll"><div class="sb-label">Menu</div>
  <ul class="sb-nav">${navItems().map((n,i)=>{const isShop=normHref(n.href)==='#/shop';return `<li style="animation-delay:${.04*i}s" class="${isShop?'has-sub':''}"><a ${linkAttrs(n.href)} data-nav>${icon(n.icon||'star')}<span>${esc(n.label)}</span><i class="tip" style="font-style:normal">${esc(n.label)}</i></a>${isShop?`<button type="button" class="sb-sub-t" aria-label="Show shop categories" aria-expanded="${ls.get('fsn_sub')==='1'}">${icon('down')}</button><ul class="sb-sub" ${ls.get('fsn_sub')==='1'?'':'hidden'}><li><a href="#/shop/all" data-nav-sub>${icon('grid')}<span>All products</span></a></li>${C.shop.items.map(c=>`<li><a href="${esc(catHref(c))}" data-nav-sub>${icon(c.icon)}<span>${esc(c.title)}</span></a></li>`).join('')}</ul>`:''}</li>`}).join('')}</ul>
  ${s.cardTitle?`<div class="sb-card"><b>${esc(s.cardTitle)}</b><p>${esc(s.cardText)}</p>${s.cardBtn?`<a class="btn btn-yellow btn-sm" ${linkAttrs(s.cardHref)}>${icon('call')} ${esc(s.cardBtn)}</a>`:''}</div>`:''}
  ${net.length?`<div class="sb-social">${net.map(x=>`<a href="${esc(x.url)}" target="_blank" rel="noopener" aria-label="${esc(x.network)}">${icon(x.network)}</a>`).join('')}</div>`:''}</div>`;
  $$('.sb-sub-t').forEach(t=>t.onclick=()=>{const u=t.nextElementSibling,open=u.hidden;u.hidden=!open;t.setAttribute('aria-expanded',open);ls.set('fsn_sub',open?'1':'0')});
  $('.sb-collapse').onclick=()=>{document.body.classList.toggle('sb-mini');ls.set(LS_SB,document.body.classList.contains('sb-mini')?'1':'0');setTimeout(()=>hero3d&&hero3d.resize(),400)};
}
function renderHeader(){
  $('.burger').innerHTML=icon('menu');
  $('.hdr-brand').innerHTML=brandHTML(true);
  $('.search-trigger').innerHTML=`${icon('search')}<span>Search products, lotto games, hours…</span><kbd>Ctrl K</kbd>`;
  $('.search-mini').innerHTML=icon('search');
  $('.theme-btn').innerHTML=icon('palette');
  $('.gear-btn').innerHTML=icon('user');
  $('.cart-btn').innerHTML=`${icon('shopbag')}<span class="cart-badge" data-cart-count hidden></span>`;
  const st=openStatus(); $('.status-chip').innerHTML=`<i class="dot ${st.open?'':'closed'}"></i>${esc(st.text)}`;
  const call=$('.hdr-call'); call.href='tel:'+telOf(C.contact.phone); call.innerHTML=`${icon('call')} ${esc(C.contact.phone)}`;
  $('#loader .lmark').innerHTML=logoHTML(C.brand).inner;
}

/* ---------------- render: sections ---------------- */
const head=(s,extra='')=>`<div class="head rv"><div><span class="eyebrow">${icon('flame')}${esc(s.eyebrow)}</span><h2 class="h2">${esc(s.title)}</h2>${s.subtitle?`<p class="lead">${esc(s.subtitle)}</p>`:s.text?`<p class="lead">${esc(s.text)}</p>`:''}</div>${extra}</div>`;
function rHero(){
  const h=C.hero, st=openStatus(), lines=String(h.title).split('|');
  const firstSec=(C.sections.find(s=>s.show!==false)||{id:'shop'}).id;
  const k=C.lotto.games.map(g=>nextDraw(g.days)).filter(x=>x!==null);
  const tg=C.lotto.games.filter(g=>nextDraw(g.days)===0).map(g=>g.name);
  return `<section id="home">
  <div class="hero-3d" aria-hidden="true"></div>
  <div class="hero-fallback" aria-hidden="true"><div class="hf-card">$5</div><div class="hf-card">$10</div><div class="hf-card">$20</div></div>
  <div class="hero-inner wrap"><div class="hero-copy">
    <span class="hero-eyebrow"><i>${icon('flame')}</i>${esc(h.eyebrow)}</span>
    <h1 class="hero-title">${lines.map(l=>`<span class="line"><span>${esc(l)}</span></span>`).join('')}</h1>
    <p class="hero-sub">${esc(h.subtitle)}</p>
    <div class="hero-btns">${h.btn1Label?`<a class="btn btn-red" ${linkAttrs(h.btn1Href)}>${esc(h.btn1Label)} ${icon('arrow')}</a>`:''}${h.btn2Label?`<a class="btn btn-ghost" ${linkAttrs(h.btn2Href)}>${icon(String(h.btn2Href).startsWith('tel:')?'call':'pin')} ${esc(h.btn2Label)}</a>`:''}</div>
    <div class="hero-badges">${(h.badges||[]).map(b=>`<span>${icon('check')}${esc(b)}</span>`).join('')}</div>
  </div></div>
  <div class="hero-float"><div class="hf"><span class="hfi">${icon('clock')}</span><div><b data-status-text>${esc(st.text)}</b><small>${esc(todayText())}</small></div></div>${tg.length?`<div class="hf"><span class="hfi">${icon('ticket')}</span><div><b>Draw tonight</b><small>${esc(tg.slice(0,2).join(' · '))}</small></div></div>`:''}</div>
  </section>${C.ticker.show?rTicker():''}`;
}
function rTicker(){const row=(C.ticker.items||[]).map(t=>`<span>${esc(t)}</span>`).join('');return `<div class="ticker" aria-hidden="true"><div class="band b2"><div class="track">${row}</div><div class="track">${row}</div></div><div class="band b1"><div class="track">${row}</div><div class="track">${row}</div></div></div>`}
window.__gfb=img=>{const s=document.createElement('span');s.className='g-fallback';s.innerHTML=art('ticket');img.replaceWith(s)};
function rLotto(){
  const l=C.lotto, colors=['#ffc21a','#d7261e','#2a6df4','#1f9d55','#a855f7','#f97316'], tcol=['#1f9d55','#2a6df4','#a855f7','#d7261e','#f97316','#0f766e'];
  const P=l.scratchPrices||[], n=Math.min(P.length,6);
  const fan=P.slice(0,6).map((p,i)=>{const a=(i-(n-1)/2)*12;return `<div class="tk" style="background:linear-gradient(150deg,${tcol[i%6]},color-mix(in srgb,${tcol[i%6]} 45%,#000));transform:rotate(${a}deg);--fr:${a*1.35}deg;--fy:${a*.8}deg;z-index:${i}"><small>SCRATCH</small><b>${esc(p)}</b><small>INSTANT WIN</small></div>`}).join('');
  const nd=l.games.map((g,i)=>({g,k:nextDraw(g.days)})).filter(x=>x.k!==null).sort((a,b)=>a.k-b.k).slice(0,6);
  return `<section id="lotto" class="sec dark-sec"><div class="wrap">
  <div class="lotto-top">
   <div class="rv"><span class="eyebrow">${icon('ticket')}${esc(l.eyebrow)}</span><h2 class="h2">${esc(l.title)}</h2><p class="lead">${esc(l.text)}</p>
    <div class="balls" id="balls">${[7,14,23,31,38,42].map((x,i)=>`<div class="ball" style="--b:${colors[i]}"><span>${x}</span></div>`).join('')}</div>
    <button class="btn btn-yellow" id="lucky" type="button">${icon('sparkles')} Lucky dip (just for fun)</button>
    <p class="fine">Random numbers for fun only — not a prediction. Buy official tickets in store.</p>
    ${l.international?`<div class="intl"><b>International entries:</b>${String(l.international).split('·').map(x=>`<span>${esc(x.trim())}</span>`).join('')}</div>`:''}
   </div>
   <div class="next-draws rv d2"><h3>${icon('calendar')} Coming up this week</h3>${nd.map(x=>`<div class="nd" style="--g:${esc(x.g.color)}"><i></i><b>${esc(x.g.name)}</b><span class="${x.k===0?'today':''}">${esc(drawLabel(x.k))}</span></div>`).join('')}</div>
  </div>
  <div class="games">${l.games.map((g,i)=>{const k=nextDraw(g.days);return `<div class="gcard rv d${i%3}" id="game-${i}" style="--g:${esc(g.color||'#d7261e')}" tabindex="0" role="button" aria-pressed="false" aria-label="${esc(g.name)} — tap to see how to play">
    <div class="gcard-in">
     <div class="gface gfront"><i class="bub"></i><i class="bub"></i><i class="bub"></i>${k===0?'<span class="g-today">Draw today</span>':''}${g.tag?`<span class="g-tag">${esc(g.tag)}</span>`:''}
      <div class="g-art">${g.img?`<img src="${esc(src(g.img))}" alt="${esc(g.name)}" loading="lazy" onerror="window.__gfb(this)">`:`<span class="g-fallback">${art('ticket')}</span>`}</div>
      <div class="g-name">${esc(g.name)}</div><div class="g-days">${icon('calendar')} ${esc(g.days)}</div><span class="g-flipbtn">${icon('rotate')} How to play</span></div>
     <div class="gface gback"><h4><i></i>${esc(g.name)}</h4><p>${esc(g.how)}</p><dl>${g.pick?`<div><dt>How to pick</dt><dd>${esc(g.pick)}</dd></div>`:''}<div><dt>Draws</dt><dd>${esc(g.days)}</dd></div>${g.divisions?`<div><dt>Prize divisions</dt><dd>${esc(g.divisions)}</dd></div>`:''}${g.odds?`<div><dt>Top prize odds</dt><dd>${esc(g.odds)}</dd></div>`:''}</dl><span class="g-flipbtn">${icon('rotate')} Back</span></div>
    </div></div>`}).join('')}</div>
  <div class="scratch-row">
   <div class="fan rv" aria-hidden="true">${fan}</div>
   <div class="rv d2"><span class="eyebrow">${icon('star')}Instant Scratch-Its</span><h3 class="h2" style="font-size:clamp(1.8rem,4vw,2.7rem)">${esc(l.scratchTitle)}</h3>
    <div class="prices">${P.map(p=>`<span>${esc(p)}</span>`).join('')}</div>
    <p class="lead">${esc(l.syndicateText)}</p>
    <div class="scratch-card" id="scratch"><div class="rev">${esc(l.scratchReveal)}</div><canvas aria-label="Scratch area — drag to reveal"></canvas></div>
    <p class="fine">Scratch the card above with your mouse or finger.</p>
   </div>
  </div>
  <div class="warn rv">${icon('shield')}<span>${esc(l.warning)}</span></div>
  </div></section>`;
}
function chipHref(chip,aisleId){
  const cat=C.shop.items.find(x=>x.id===aisleId);if(!cat)return '#/shop';
  const w=chip.toLowerCase().split(/\s+/).filter(x=>x.length>2);
  const p=(cat.products||[]).find(p=>{const n=p.name.toLowerCase();return w.every(x=>n.includes(x.replace(/s$/,'')))})||(cat.products||[]).find(p=>w.some(x=>p.name.toLowerCase().includes(x.replace(/s$/,''))));
  return p?prodHref(cat,p):catHref(cat)+'?q='+encodeURIComponent(chip);
}
function rDrinks(){
  const d=C.drinks,aisle=d.aisle||'cold-drinks-and-ice-cream',cat=C.shop.items.find(x=>x.id===aisle);
  return `<section id="drinks" class="sec"><div class="wrap drinks-grid">
   <div class="fridge rv" aria-hidden="true"><span class="frost">❄ ICE COLD ❄</span>${Array.from({length:10},(_,i)=>`<span class="snowf" style="left:${8+i*9}%;animation-duration:${6+i%4*2}s;animation-delay:-${i*1.3}s">❄</span>`).join('')}${(d.cans||[]).slice(0,3).map((c,i)=>`<div class="can-wrap" data-can="${i}"><div class="can"></div><div class="can-shadow"></div></div>`).join('')}</div>
   <div class="rv d2"><span class="eyebrow">${icon('snow')}${esc(d.eyebrow)}</span><h2 class="h2">${esc(d.title)}</h2><p class="lead">${esc(d.text)}</p>
    <div class="chips">${(d.chips||[]).map(c=>`<a href="${esc(chipHref(c,aisle))}">${esc(c)} ${icon('arrow')}</a>`).join('')}</div>
    ${d.btnLabel?`<a class="btn btn-red" ${linkAttrs(d.btnHref)}>${esc(d.btnLabel)} ${icon('arrow')}</a>`:''}
   </div></div>
   ${cat&&(cat.products||[]).length?`<div class="wrap" style="margin-top:56px"><div class="head rv" style="margin-bottom:22px"><div><span class="eyebrow">${icon('drink')}In the fridges</span><h3 class="h3">${esc(cat.title)}</h3></div><a class="btn btn-outline btn-sm" href="${esc(catHref(cat))}">View aisle ${icon('arrow')}</a></div><div class="prod-grid">${cat.products.map((p,i)=>pcard(cat,p,i)).join('')}</div></div>`:''}
  </section>`;
}
function rParcels(){
  const p=C.parcels,c=C.contact;
  return `<section id="parcels" class="sec"><div class="wrap parcel-grid">
   <div class="rv"><span class="eyebrow">${icon('box')}${esc(p.eyebrow)}</span><h2 class="h2">${esc(p.title)}</h2><p class="lead">${esc(p.text)}</p>
    <div class="steps">${(p.steps||[]).map(s=>`<div class="step"><div><b>${esc(s.title)}</b><span>${esc(s.text)}</span></div></div>`).join('')}</div>
    <ul class="ticks">${(p.points||[]).map(x=>`<li>${icon('check')}${esc(x)}</li>`).join('')}</ul>
    ${p.btnLabel?`<a class="btn btn-dark" ${linkAttrs(p.btnHref)}>${icon('call')} ${esc(p.btnLabel)}</a>`:''}
   </div>
   <div class="box-stage rv d2" aria-hidden="true">
    <span class="orbit o1">${icon('mail')}</span><span class="orbit o2">${icon('truck')}</span><span class="orbit o3">${icon('pin')}</span>
    <div class="cube"><div class="f ft"><span class="label">${esc(p.boxLabel||'FRAGILE')}</span></div><div class="f bk"><div class="addr"><b>${esc(C.brand.name)}</b><br>${esc(c.address)}<i></i><i style="width:70%"></i></div></div><div class="f rt"><span class="label" style="transform:rotate(6deg);color:#141210;border-color:#141210">THIS WAY ↑</span></div><div class="f lf"><span class="label">${esc(C.brand.initials)}</span></div><div class="f tp"></div><div class="f bt"></div></div>
   </div></div></section>`;
}
const SVC_COLORS=['#d7261e','#2563eb','#0891b2','#eab308','#0f766e','#7c3aed','#0ea5e9','#16a34a','#b45309','#a855f7','#57534e','#64748b','#e9407a','#dc2626','#8b5cf6','#4f46e5','#059669','#f97316','#334155','#c2410c'];
function svcCard(it,i){const c=it.color||SVC_COLORS[i%SVC_COLORS.length];return `<article class="svc2 rv d${i%3}" id="svc-${i}" style="--c:${esc(c)}"><div class="svc2-media">${it.img?`<img src="${esc(src(it.img))}" alt="" loading="lazy" onerror="window.__artfb(this,'${esc(it.art||'store')}')">`:`<div class="media-art">${art(it.art||'store')}</div>`}<span class="svc2-ico">${icon(it.icon)}</span></div><div class="svc2-body"><h3>${esc(it.title)}</h3><p>${esc(it.text)}</p>${(it.points||[]).length?`<ul>${it.points.map(p=>`<li>${icon('check')}${esc(p)}</li>`).join('')}</ul>`:''}${it.link?`<a class="svc2-link" href="${esc(normHref(it.link))}">Explore ${icon('arrow')}</a>`:''}</div><i class="svc2-glow"></i></article>`}
function rServices(o={}){const s=C.services,items=o.limit?s.items.slice(0,o.limit):s.items;return `<section id="services" class="sec"><div class="wrap">${head(s,o.limit?`<a class="btn btn-outline btn-sm" href="#/services">All ${s.items.length} services ${icon('arrow')}</a>`:headArt('atm'))}<div class="svc2-grid">${items.map(svcCard).join('')}</div></div></section>`}
function rWholesale(){
  const w=C.wholesale;
  return `<section id="wholesale" class="sec"><div class="wrap ws-grid">
   <div class="rv"><span class="truck">${icon('truck')}</span><br><span class="eyebrow">${icon('star')}${esc(w.eyebrow)}</span><h2 class="h2">${esc(w.title)}</h2><p class="lead">${esc(w.text)}</p><div style="margin-top:26px;display:flex;gap:12px;flex-wrap:wrap">${w.btnLabel?`<a class="btn btn-yellow" ${linkAttrs(w.btnHref)}>${icon('mail')} ${esc(w.btnLabel)}</a>`:''}<a class="btn btn-ghost" href="tel:${esc(telOf(C.contact.phone))}">${icon('call')} ${esc(C.contact.phone)}</a></div></div>
   <ul class="ws-list rv d2">${(w.points||[]).map(x=>`<li>${icon('check')}${esc(x)}</li>`).join('')}</ul></div></section>`;
}
function rGallery(){
  const g=C.gallery,it=g.items||[];
  const fig=(x,i,cls)=>`<figure class="${cls}" data-i="${i}">${x.img?`<img src="${esc(src(x.img))}" alt="${esc(x.caption)}" loading="lazy" draggable="false" onerror="window.__artfb(this,'camera')">`:`<div class="fig-art">${art('camera')}</div>`}${cls==='cf-item'?`<figcaption>${esc(x.caption)}</figcaption>`:''}</figure>`;
  return `<section id="gallery" class="sec dark-sec"><div class="wrap">${head(g,headArt('camera'))}
   ${it.length?`<div class="cf" id="cf" tabindex="0" role="region" aria-roledescription="carousel" aria-label="Store photos"><div class="cf-track">${it.map((x,i)=>fig(x,i,'cf-item')).join('')}</div><button class="cf-nav prev" type="button" aria-label="Previous photo">${icon('left')}</button><button class="cf-nav next" type="button" aria-label="Next photo">${icon('right')}</button></div>
   <div class="cf-dots">${it.map((x,i)=>`<button type="button" data-go="${i}" aria-label="Photo ${i+1}"></button>`).join('')}</div>
   <div class="cf-thumbs">${it.map((x,i)=>`<button type="button" data-go="${i}" aria-label="${esc(x.caption)}">${x.img?`<img src="${esc(src(x.img))}" alt="" loading="lazy" onerror="window.__artfb(this,'camera')">`:art('camera')}</button>`).join('')}</div>`:'<p class="lead">Photos coming soon.</p>'}
  </div></section>`;
}
function initRing(){
  const cf=$('#cf');if(!cf)return;const items=$$('.cf-item',cf),n=items.length,myGen=gen;let cur=0,timer=null,hover=false,visible=true;
  const off=i=>{let o=((i-cur)%n+n)%n;if(o>n/2)o-=n;return o};
  const layout=()=>{const w=items[0].getBoundingClientRect().width||300;items.forEach((el,i)=>{const o=n<3&&i!==cur?(i<cur?-1:1)*Math.abs(i-cur):off(i),a=Math.abs(o);
      el.style.transform=`translate(-50%,-50%) translateX(${o*w*.58}px) translateZ(${-a*170}px) rotateY(${-Math.sign(o)*Math.min(a,2)*28}deg) scale(${1-Math.min(a,3)*.06})`;
      el.style.opacity=a>2.2?0:1-a*.22;el.style.zIndex=20-a;el.classList.toggle('on',o===0);el.style.pointerEvents=a>2?'none':'auto'});
    $$('.cf-dots button,.cf-thumbs button').forEach(b=>b.classList.toggle('on',+b.dataset.go===cur))};
  const go=i=>{cur=((i%n)+n)%n;layout();restart()};
  const restart=()=>{clearInterval(timer);if(reduceMotion||n<2)return;timer=setInterval(()=>{if(myGen!==gen){clearInterval(timer);return}if(!hover&&visible&&!document.hidden)go(cur+1)},4500)};
  $('.cf-nav.prev',cf).onclick=e=>{e.stopPropagation();go(cur-1)};$('.cf-nav.next',cf).onclick=e=>{e.stopPropagation();go(cur+1)};
  $$('[data-go]').forEach(b=>b.onclick=()=>go(+b.dataset.go));
  cf.addEventListener('keydown',e=>{if(e.key==='ArrowLeft')go(cur-1);if(e.key==='ArrowRight')go(cur+1)});
  cf.addEventListener('mouseenter',()=>hover=true);cf.addEventListener('mouseleave',()=>hover=false);
  let sx=null,sy=0,moved=false;const track=$('.cf-track',cf);
  track.addEventListener('pointerdown',e=>{sx=e.clientX;sy=e.clientY;moved=false});
  track.addEventListener('pointermove',e=>{if(sx!==null&&Math.abs(e.clientX-sx)>8)moved=true});
  const end=e=>{if(sx===null)return;const dx=e.clientX-sx,dy=e.clientY-sy;sx=null;if(Math.abs(dx)>45&&Math.abs(dx)>Math.abs(dy)){go(cur+(dx<0?1:-1));return}if(!moved&&e.type==='pointerup'){const f=e.target.closest('.cf-item');if(!f)return;const i=+f.dataset.i;if(i===cur)openLightbox(i);else go(i)}};
  track.addEventListener('pointerup',end);track.addEventListener('pointercancel',()=>{sx=null});track.addEventListener('pointerleave',e=>{if(sx!==null&&Math.abs(e.clientX-sx)>45)end(e);sx=null});
  new IntersectionObserver(es=>visible=es[0].isIntersecting).observe(cf);
  const onR=()=>{if(myGen!==gen){removeEventListener('resize',onR);return}layout()};addEventListener('resize',onR);
  layout();restart();
}
function rAbout(){
  const a=C.about,b=C.brand,u=uid();
  const stamp=`<svg viewBox="0 0 120 120"><defs><path id="${u}" d="M60,60 m-46,0 a46,46 0 1,1 92,0 a46,46 0 1,1 -92,0"/></defs><circle cx="60" cy="60" r="58" fill="${b.accent}"/><text ${FONT} font-weight="800" font-size="11" fill="${b.dark}"><textPath href="#${u}" textLength="285" lengthAdjust="spacing">FAMILY RUN • SINCE ${esc(b.since)} • DARLINGHURST • </textPath></text><g transform="translate(46 44) scale(1.2)"><path d="${FL}" fill="${b.primary}"/></g></svg>`;
  return `<section id="about" class="sec"><div class="wrap about-grid">
   <div class="about-img rv"><div class="frame">${media(a.img,'store','Inside '+b.name)}</div><div class="stamp">${stamp}</div></div>
   <div class="about-text rv d2"><span class="eyebrow">${icon('home')}${esc(a.eyebrow)}</span><h2 class="h2">${esc(a.title)}</h2>
    ${String(a.text).split(/\n\s*\n/).map(p=>`<p>${esc(p)}</p>`).join('')}
    <div class="stats">${(a.stats||[]).map(s=>`<div class="stat"><b data-count="${esc(s.value)}">${esc(s.value)}</b><span>${esc(s.label)}</span></div>`).join('')}</div>
    ${a.sisterShow?`<div class="sister"><span class="si">${icon('printer')}</span><div><b>${esc(a.sisterTitle)}</b><p>${esc(a.sisterText)}</p></div>${a.sisterLink?`<a class="btn btn-yellow btn-sm" ${linkAttrs(a.sisterLink)}>${esc(a.sisterBtn||'Visit')} ${icon('arrow')}</a>`:''}</div>`:''}
   </div></div>
   ${(a.values||[]).length?`<div class="wrap values">${a.values.map((v,i)=>`<div class="value rv d${i%3}"><span class="vi">${icon(v.icon)}</span><b>${esc(v.title)}</b><p>${esc(v.text)}</p></div>`).join('')}</div>`:''}
   ${(a.offer||[]).length?`<div class="wrap offer rv"><div><span class="eyebrow">${icon('cart')}${esc(a.offerTitle||'What we offer')}</span><div class="offer-chips">${a.offer.map(x=>`<span>${icon('check')}${esc(x)}</span>`).join('')}</div></div><div class="offer-cta"><h3>${esc(a.ctaTitle||'')}</h3><p>${esc(a.ctaText||'')}</p><a class="btn btn-red" href="#/contact">${icon('pin')} Come and say hello</a></div></div>`:''}
  </section>`;
}
function rNews(o={}){
  const n=C.news;let items=(n.items||[]).map((p,i)=>({...p,i})).sort((a,b)=>String(b.date).localeCompare(String(a.date)));if(o.limit)items=items.slice(0,o.limit);
  return `<section id="news" class="sec"><div class="wrap">${head(n,o.limit?`<a class="btn btn-outline btn-sm" href="#/news">All news ${icon('arrow')}</a>`:headArt('megaphone'))}<div class="news-grid">${items.length?items.map((p,j)=>`<article class="post rv d${j%3}" id="post-${p.i}"><div class="meta">${p.tag?`<span class="tag">${esc(p.tag)}</span>`:''}<time datetime="${esc(p.date)}">${esc(fmtDate(p.date))}</time></div><h3>${esc(p.title)}</h3><p>${esc(p.text)}</p></article>`).join(''):'<p class="lead">No announcements right now — check back soon.</p>'}</div></div></section>`;
}
function nextChange(){
  const n=sydParts(),now=n.h*3600+n.mi*60+n.s,base=Date.UTC(n.y,n.m-1,n.d);
  const dayAt=k=>{const t=new Date(base+k*864e5),iso=t.toISOString().slice(0,10),day=DAYS[(DAYS.indexOf(n.day)+k)%7];return {day,iso,h:hoursFor(day,iso)}};
  const t0=dayAt(0).h;
  if(t0&&!t0.closed){const o=toMin(t0.open)*60,c=toMin(t0.close)*60;if(now>=o&&now<c)return {open:true,secs:c-now,label:'Closes in',when:`today at ${fmtTime(t0.close)}`};if(now<o)return {open:false,secs:o-now,label:'Opens in',when:`today at ${fmtTime(t0.open)}`}}
  for(let k=1;k<=7;k++){const D=dayAt(k);if(D.h&&!D.h.closed)return {open:false,secs:86400-now+(k-1)*86400+toMin(D.h.open)*60,label:'Opens in',when:`${k===1?'tomorrow':D.day} at ${fmtTime(D.h.open)}`}}
  return {open:false,secs:0,label:'Closed',when:''};
}
function cdHTML(){return `<div class="cd" data-countdown aria-live="off"><div class="cd-l"><span class="cd-dot"></span><div><b data-cd-label>—</b><small data-cd-when></small></div></div><div class="cd-t">${['Hours','Minutes','Seconds'].map(u=>`<span class="cd-u"><b data-cd-${u[0].toLowerCase()}>00</b><small>${u}</small></span>`).join('<i>:</i>')}</div></div>`}
function tickCountdown(){
  const els=$$('[data-countdown]');if(!els.length)return;const x=nextChange(),s=Math.max(0,x.secs),h=Math.floor(s/3600),m=Math.floor(s%3600/60),sec=s%60;
  els.forEach(el=>{el.classList.toggle('is-open',x.open);$('[data-cd-label]',el).textContent=x.label;$('[data-cd-when]',el).textContent=x.when?`${x.open?'We close':'We open'} ${x.when}`:'';
    [['h',h],['m',m],['s',sec]].forEach(([k,v])=>{const b=$(`[data-cd-${k}]`,el),t=pad2(v);if(b.textContent!==t){b.textContent=t;b.classList.remove('tick');void b.offsetWidth;b.classList.add('tick')}})});
}
function rHours(){
  const h=C.hours,n=sydParts(),wk=weekDates();
  const rows=wk.map(d=>{const hr=hoursFor(d.name,d.iso),today=d.rel===0;return `<li class="${today?'today':''} ${d.rel<0?'past':''}"><span class="wd"><b>${esc(d.name)}</b><small>${d.date} ${esc(d.mon)}${hr.label?` · ${esc(hr.label)}`:''}</small></span><span class="wt">${hr.closed?'Closed':`${fmtTime(hr.open)} – ${fmtTime(hr.close)}`}</span>${today?`<i class="wbar"><i data-w="${todayProgress()}"></i></i>`:''}</li>`}).join('');
  return `<section id="hours" class="sec"><div class="wrap">${head(h,headArt('clock'))}
   <div class="hrs-grid">
    <div class="hrs-left rv">
      <div class="hours-top"><div class="clock"><span class="face"><i class="ck-h"></i><i class="ck-m"></i><i class="ck-s"></i></span><div><b data-clock>--:--</b><small>${esc(n.day)} · Sydney time</small></div></div></div>
      ${cdHTML()}
      <div class="wk-card"><h3>${icon('calendar')} This week</h3><ul class="wk-list" id="week">${rows}</ul></div>
    </div>
    <div class="mcal rv d2" id="mcal"></div>
   </div>
   ${h.note?`<p class="hours-note">${icon('info')} ${esc(h.note)}</p>`:''}</div></section>`;
}
function initMonthCal(){
  const el=$('#mcal');if(!el)return;const n=sydParts();let y=n.y,m=n.m-1,sel=todayIso();
  const todayStr=todayIso(),MN=['January','February','March','April','May','June','July','August','September','October','November','December'];
  const draw=()=>{
    const first=new Date(Date.UTC(y,m,1)),startDow=(first.getUTCDay()+6)%7,dim=new Date(Date.UTC(y,m+1,0)).getUTCDate();
    let cells='';for(let i=0;i<startDow;i++)cells+='<span class="mc-empty"></span>';
    for(let d=1;d<=dim;d++){const iso=`${y}-${pad2(m+1)}-${pad2(d)}`,dow=DAYS[(startDow+d-1)%7],hr=hoursFor(dow,iso),cls=[iso===todayStr?'today':'',iso===sel?'sel':'',iso<todayStr?'past':'',hr.closed?'closed':'',hr.label?'special':''].join(' ');
      cells+=`<button type="button" class="mc-day ${cls}" data-d="${iso}" aria-label="${dow} ${d} ${MN[m]}: ${hr.closed?'closed':fmtTime(hr.open)+' to '+fmtTime(hr.close)}"><b>${d}</b><small>${hr.closed?'Closed':fmtTime(hr.open).replace(':00','')+'–'+fmtTime(hr.close).replace(':00','')}</small></button>`}
    const sd=new Date(sel+'T00:00:00Z'),sdow=DAYS[(sd.getUTCDay()+6)%7],shr=hoursFor(sdow,sel);
    el.innerHTML=`<div class="mc-head"><button type="button" class="mc-nav" data-m="-1" aria-label="Previous month">${icon('left')}</button><div><b>${MN[m]} ${y}</b><small>Tap a date to see its hours</small></div><button type="button" class="mc-nav" data-m="1" aria-label="Next month">${icon('right')}</button></div>
      <div class="mc-dow">${['Mon','Tue','Wed','Thu','Fri','Sat','Sun'].map(x=>`<span>${x}</span>`).join('')}</div><div class="mc-grid">${cells}</div>
      <div class="mc-detail ${shr.closed?'closed':''}"><span class="mc-dd"><b>${sd.getUTCDate()}</b><small>${MN[sd.getUTCMonth()].slice(0,3)}</small></span><div><b>${esc(sdow)}${sel===todayStr?' · Today':''}</b><span>${shr.closed?'Closed all day':`Open ${fmtTime(shr.open)} – ${fmtTime(shr.close)}`}${shr.label?` · ${esc(shr.label)}`:''}</span></div></div>`;
    $$('[data-m]',el).forEach(b=>b.onclick=()=>{m+=+b.dataset.m;if(m<0){m=11;y--}if(m>11){m=0;y++}el.classList.remove('flipm');void el.offsetWidth;el.classList.add('flipm');draw()});
    $$('[data-d]',el).forEach(b=>b.onclick=()=>{sel=b.dataset.d;draw()});
  };draw();
}
function rContact(){
  const c=C.contact, tel=telOf(c.phone), dir='https://www.google.com/maps/dir/?api=1&destination='+encodeURIComponent(c.mapQuery||c.address);
  return `<section id="contact" class="sec"><div class="wrap">${head(c,headArt('pin'))}<div class="contact-grid">
   <div class="cards rv">
    <a class="ccard" href="${esc(dir)}" target="_blank" rel="noopener"><span class="ci">${icon('pin')}</span><div><b>Address</b><span>${esc(c.address)}</span>${c.frontNote?`<span style="display:block;margin-top:4px;font-size:.85rem">${esc(c.frontNote)}</span>`:''}${c.rear?`<span style="display:block;margin-top:4px;font-size:.85rem">${esc(c.rear)}</span>`:''}</div></a>
    <a class="ccard" href="tel:${esc(tel)}"><span class="ci">${icon('call')}</span><div><b>Phone</b><span>${esc(c.phone)}</span></div></a>
    <a class="ccard" href="mailto:${esc(c.email)}"><span class="ci">${icon('mail')}</span><div><b>Email</b><span>${esc(c.email)}</span></div></a>
    <a class="ccard" href="#/hours"><span class="ci">${icon('clock')}</span><div><b>Opening hours</b><span>${esc(todayText())} · see the full week</span></div></a>
    ${cdHTML()}
   </div>
   <div class="rv d2">
    <div class="map"><iframe title="Map to ${esc(C.brand.name)}" loading="lazy" referrerpolicy="no-referrer-when-downgrade" src="https://www.google.com/maps?q=${encodeURIComponent(c.mapQuery||c.address)}&output=embed"></iframe></div>
    <div style="display:flex;gap:10px;flex-wrap:wrap;margin-top:14px"><a class="btn btn-red btn-sm" href="${esc(dir)}" target="_blank" rel="noopener">${icon('pin')} Get directions</a><a class="btn btn-outline btn-sm" href="tel:${esc(tel)}">${icon('call')} Call now</a></div>
    ${c.formShow?`<form class="form" id="cform" novalidate><h3>${esc(c.formTitle)}</h3><div class="row"><input name="name" placeholder="Your name" autocomplete="name"><input name="email" type="email" placeholder="Your email" autocomplete="email"></div><input name="subject" placeholder="Subject (e.g. wholesale, parcels, magazines)"><textarea name="message" placeholder="How can we help?"></textarea><button class="btn btn-red" type="submit">${icon('mail')} Send message</button><p class="fine" style="margin:0">Opens your email app with your message ready to send.</p></form>`:''}
   </div></div></div></section>`;
}
/* ---------------- shop: categories, products ---------------- */
window.__artfb=(img,k)=>{const s=document.createElement('span');s.innerHTML=art(k);img.replaceWith(s.firstElementChild)};
const media=(img,k,alt='')=>img?`<img src="${esc(src(img))}" alt="${esc(alt)}" loading="lazy" onerror="window.__artfb(this,'${esc(k)}')">`:art(k);
const catHref=c=>c.link?normHref(c.link):'#/shop/'+encodeURIComponent(c.id);
const pid=p=>p.id||slug(p.name);
const prodHref=(c,p)=>`#/shop/${encodeURIComponent(c.id)}/${encodeURIComponent(pid(p))}`;
const headArt=k=>`<div class="head-art" aria-hidden="true">${art(k,'big')}</div>`;
function rShop(o={}){
  const s=C.shop,items=o.home?s.items.slice(0,8):s.items;
  return `<section id="shop" class="sec"><div class="blob" style="width:420px;height:420px;background:var(--red);left:-160px;top:20%"></div><div class="wrap">${head(s,o.home?`<a class="btn btn-outline btn-sm" href="#/shop">See all ${s.items.length} aisles ${icon('arrow')}</a>`:headArt('chips'))}
  ${o.home?'':`<div class="shop-banner rv"><span>${art('cart2')}</span><div><b>Shop online, collect in store</b><small>Add to cart, pay online or in store, and we'll have it ready${SS().delivery?' — or delivered locally':''}.</small></div><a class="btn btn-red btn-sm" href="#/shop/all">${icon('shopbag')} Browse all products</a></div>`}
  <div class="shop-grid">${items.map((it,i)=>`<a class="tcard rv d${i%3}" id="shop-${i}" href="${esc(catHref(it))}" style="--c:${esc(it.color||'#d7261e')}">
    <div class="media"><div class="media-art">${art(it.art||'store')}</div></div>
    <span class="chip">${icon(it.icon)}</span>
    <div class="body"><h3>${esc(it.title)}</h3><p>${esc(it.desc)}</p><span class="more">${it.link?'Open':`${(it.products||[]).length} products`} ${icon('arrow')}</span></div>
    <span class="glare"></span></a>`).join('')}</div></div></section>`;
}
function rCategory(c){
  const P=c.products||[],others=C.shop.items.filter(x=>x!==c);
  return `<section id="category" class="sec"><div class="wrap">
   <div class="cat-hero rv" style="--c:${esc(c.color||'#d7261e')}"><div><span class="eyebrow">${icon(c.icon)}Shop · ${P.length} products</span><h2 class="h2">${esc(c.title)}</h2><p class="lead">${esc(c.desc)}</p>
     <div class="cat-tools"><label class="cat-search">${icon('search')}<input type="search" placeholder="Search ${esc(c.title.toLowerCase())}…" aria-label="Search this category"></label><select aria-label="Sort"><option value="">Featured</option><option value="az">Name A–Z</option><option value="za">Name Z–A</option></select></div></div>
     <div class="cat-art">${art(c.art||'store','big')}</div></div>
   ${P.length?`<div class="prod-grid" id="prod-grid">${P.map((p,i)=>pcard(c,p,i)).join('')}</div><p class="sp-empty" id="prod-none" hidden>No products match your search — ask at the counter, we may still have it.</p>`:`<div class="empty rv">${art('store','big')}<h3>Products coming soon</h3><p>Ask at the counter or call ${esc(C.contact.phone)} — we stock far more than we can list here.</p></div>`}
   <div class="more-aisles rv"><h3>More aisles</h3><div class="aisle-chips">${others.map(o=>`<a href="${esc(catHref(o))}" style="--c:${esc(o.color)}">${icon(o.icon)}${esc(o.title)}</a>`).join('')}</div></div>
  </div></section>`;
}
function rProduct(c,p){
  const rel=(c.products||[]).filter(x=>x!==p).slice(0,6),st=openStatus(),tel=telOf(C.contact.phone);
  const mail=`mailto:${C.contact.email}?subject=${encodeURIComponent('Do you have: '+p.name)}&body=${encodeURIComponent(`Hi, do you have ${p.name} (${c.title}) in stock?\n\nThanks`)}`;
  return `<section id="product" class="sec"><div class="wrap"><div class="pp-grid">
    <div class="pp-media rv" style="--c:${esc(c.color||'#d7261e')}">${media(p.img,p.art||c.art||'store',p.name)}<i class="pp-ring"></i></div>
    <div class="pp-info rv d2"><a class="eyebrow" href="${esc(catHref(c))}">${icon(c.icon)}${esc(c.title)}</a><h2 class="h2">${esc(p.name)}</h2>${p.tag?`<span class="ptag static">${esc(p.tag)}</span>`:''}<p class="lead">${esc(p.desc||'')}</p>
     <div class="pp-price">${canBuy(c,p)?money(priceOf(p)):esc(c.noCart?'In store only (18+)':(p.price||'Price in store'))}<small>${canBuy(c,p)?'incl. GST':''}</small></div>
     ${canBuy(c,p)?`<div class="buy-box"><div class="qty big"><button type="button" data-pq="-1" aria-label="Decrease">−</button><span data-pqv>1</span><button type="button" data-pq="1" aria-label="Increase">+</button></div><button type="button" class="btn btn-red" data-buy="${esc(cartKey(c,p))}">${icon('shopbag')} Add to cart</button><button type="button" class="btn btn-dark" data-buynow="${esc(cartKey(c,p))}">Buy now</button><small class="in-cart" data-qty-for="${esc(cartKey(c,p))}"></small></div>`:''}
     <ul class="pp-facts"><li>${icon('check')}Available at ${esc(C.brand.name)}</li><li>${icon('clock')}<span data-status-text>${esc(st.text)}</span></li><li>${icon('pin')}${esc(C.contact.address)}</li></ul>
     <div class="pp-btns"><a class="btn btn-outline" href="tel:${esc(tel)}">${icon('call')} Call to check stock</a><a class="btn btn-outline" href="${esc(mail)}">${icon('mail')} Ask by email</a></div>
     <p class="fine">Stock changes daily — give us a quick call before you make a special trip.</p></div></div>
    ${rel.length?`<div class="related"><h3>More in ${esc(c.title)}</h3><div class="prod-grid">${rel.map((x,i)=>pcard(c,x,i)).join('')}</div></div>`:''}
  </div></section>`;
}
/* =====================================================================
   ONLINE SHOP: cart, all-products, checkout, orders
   ===================================================================== */
const LS_CART='fsn_cart',LS_ORDERS='fsn_my_orders';
const SS=()=>C.shop.settings||{};
const num=v=>{const n=parseFloat(String(v||'').replace(/[^0-9.]/g,''));return isNaN(n)?0:n};
const money=n=>'$'+(Math.round(n*100)/100).toFixed(2);
const basePrice=p=>num(p.price);
function offerState(p){if(!p||!p.offType)return '';const t=todayIso();if(p.offFrom&&t<p.offFrom)return 'scheduled';if(p.offTo&&t>p.offTo)return 'expired';const b=basePrice(p);if(!(b>0))return '';const o=offerPrice(p);return o<b?'on':''}
const offerOn=p=>offerState(p)==='on';
function offerPrice(p){const b=basePrice(p),v=num(p.offVal);switch(p.offType){case 'half':return b/2;case 'percent':return b*(1-Math.max(0,Math.min(95,v))/100);case 'amount':return Math.max(0,b-v);case 'price':return v>0?v:b;default:return b}}
function offerBadge(p){if(p.offLabel)return p.offLabel;const v=num(p.offVal);return p.offType==='half'?'½ PRICE':p.offType==='percent'?Math.round(v)+'% OFF':p.offType==='amount'?'$'+(+v).toFixed(v%1?2:0)+' OFF':'SPECIAL'}
const offPct=p=>{const b=basePrice(p);return b?Math.round((1-priceOf(p)/b)*100):0};
const priceOf=p=>offerOn(p)?Math.round(offerPrice(p)*100)/100:basePrice(p);
const priceHTML=(p,cls='')=>offerOn(p)?`<span class="pr-sale ${cls}"><s>${money(basePrice(p))}</s><b>${money(priceOf(p))}</b></span>`:money(priceOf(p));
const canBuy=(c,p)=>SS().enabled!==false&&!c.noCart&&priceOf(p)>0;
const cartKey=(c,p)=>c.id+'/'+pid(p);
function pcard(c,p,i){
  const buy=canBuy(c,p),k=cartKey(c,p);
  return `<article class="pcard rv d${i%3}" data-name="${esc((p.name+' '+(p.desc||'')+' '+(p.tag||'')+' '+c.title).toLowerCase())}" data-price="${priceOf(p)}" data-cat="${esc(c.id)}" style="--c:${esc(c.color||'#d7261e')}"><a class="pc-link" href="${esc(prodHref(c,p))}"><div class="pm">${media(p.img,p.art||c.art||'store',p.name)}</div><div class="pb"><b>${esc(p.name)}</b><small>${esc(p.desc||'')}</small></div></a>${p.tag?`<span class="ptag">${esc(p.tag)}</span>`:''}<div class="pc-foot"><span class="price">${buy?money(priceOf(p)):esc(c.noCart?'In store only':'Price in store')}</span>${buy?`<button type="button" class="add-btn" data-add="${esc(k)}" aria-label="Add ${esc(p.name)} to cart">${icon('plus')}<span>Add</span></button>`:`<a class="ask-btn" href="${esc(prodHref(c,p))}">Details</a>`}</div></article>`;
}
const Cart={
  get(){return ls.json(LS_CART,[])},
  save(l){ls.set(LS_CART,JSON.stringify(l));this.paint()},
  find(key){const i=key.indexOf('/'),c=C.shop.items.find(x=>x.id===key.slice(0,i));const p=c&&(c.products||[]).find(x=>pid(x)===key.slice(i+1));return c&&p?{c,p,price:priceOf(p)}:null},
  lines(){return this.get().map(l=>({...l,...(this.find(l.key)||{})})).filter(l=>l.p&&canBuy(l.c,l.p))},
  count(){return this.lines().reduce((n,l)=>n+l.qty,0)},
  subtotal(){return this.lines().reduce((n,l)=>n+l.qty*l.price,0)},
  qtyOf(key){const l=this.get().find(x=>x.key===key);return l?l.qty:0},
  add(key,q=1,from){const f=this.find(key);if(!f||!canBuy(f.c,f.p))return;const l=this.get(),e=l.find(x=>x.key===key);if(e)e.qty=Math.min(99,e.qty+q);else l.push({key,qty:q});this.fly(from,f);this.save(l);if(!$('#qv'))toast(`🛒 Added ${f.p.name}`,1600)},
  set(key,q){let l=this.get();if(q<=0)l=l.filter(x=>x.key!==key);else{const e=l.find(x=>x.key===key);if(e)e.qty=Math.min(99,q)}this.save(l)},
  clear(){this.save([])},
  fly(from,f){const btn=$('.cart-btn');if(!from||!btn||reduceMotion){btn&&btn.classList.add('bump');setTimeout(()=>btn&&btn.classList.remove('bump'),500);return}
    const a=from.getBoundingClientRect(),b=btn.getBoundingClientRect(),d=document.createElement('div');d.className='fly-dot';d.innerHTML=art(f.p.art||f.c.art||'store');d.style.left=a.left+a.width/2-22+'px';d.style.top=a.top+a.height/2-22+'px';document.body.appendChild(d);
    requestAnimationFrame(()=>{d.style.transform=`translate(${b.left+b.width/2-(a.left+a.width/2)}px,${b.top+b.height/2-(a.top+a.height/2)}px) scale(.3)`;d.style.opacity='.2'});
    setTimeout(()=>{d.remove();btn.classList.add('bump');setTimeout(()=>btn.classList.remove('bump'),500)},650)},
  paint(){const n=this.count();$$('[data-cart-count]').forEach(b=>{b.textContent=n||'';b.hidden=!n});$$('.cart-btn').forEach(b=>b.hidden=SS().enabled===false);if($('#cart').classList.contains('open'))this.drawer();
    $$('[data-qty-for]').forEach(el=>{const q=this.qtyOf(el.dataset.qtyFor);el.textContent=q?`${q} in cart`:''});$$('.sc-act[data-k]').forEach(el=>{el.innerHTML=scAct(el.dataset.k)})},
  open(){this.drawer();$('#cart').classList.add('open');$('#cart-ov').classList.add('open');document.body.classList.add('lock')},
  close(){$('#cart').classList.remove('open');$('#cart-ov').classList.remove('open');if(!document.body.classList.contains('sb-open'))document.body.classList.remove('lock')},
  drawer(){
    const L=this.lines(),sub=this.subtotal(),s=SS(),free=num(s.freeOver),el=$('#cart');
    const _ol=$('.cart-lines',el),_sy=_ol?_ol.scrollTop:0,_sel=el.scrollTop,_fa=document.activeElement&&el.contains(document.activeElement)&&document.activeElement.dataset.q?[document.activeElement.dataset.q,document.activeElement.dataset.d]:null;
    el.innerHTML=`<div class="cart-head"><b>${icon('shopbag')} Your cart <small>${this.count()} item${this.count()===1?'':'s'}</small></b><button type="button" class="hbtn" data-cart-close aria-label="Close cart">${icon('x')}</button></div>
    ${L.length?`${s.delivery&&free?`<div class="cart-free"><span>${sub>=free?`${icon('truck')} You've unlocked <b>free local delivery</b>!`:`${icon('truck')} Add <b>${money(free-sub)}</b> more for free local delivery`}</span><i><i style="width:${Math.min(100,sub/free*100)}%"></i></i></div>`:''}
    <div class="cart-lines">${L.map(l=>`<div class="cl" style="--c:${esc(l.c.color)}"><a class="cl-art" href="${esc(prodHref(l.c,l.p))}" data-cart-close>${pvis(l.c,l.p)}</a><div class="cl-info"><a href="${esc(prodHref(l.c,l.p))}" data-cart-close><b>${esc(l.p.name)}</b></a><small>${esc(l.c.title)} · ${money(l.price)}</small><div class="qty"><button type="button" data-q="${esc(l.key)}" data-d="-1" aria-label="Decrease">−</button><span>${l.qty}</span><button type="button" data-q="${esc(l.key)}" data-d="1" aria-label="Increase">+</button></div></div><div class="cl-r"><b>${money(l.qty*l.price)}</b><button type="button" class="cl-rm" data-rm="${esc(l.key)}" aria-label="Remove">${icon('trash')}</button></div></div>`).join('')}</div>
    <div class="cart-foot"><div class="cf-row"><span>Subtotal</span><b>${money(sub)}</b></div><small>Prices include GST. Delivery calculated at checkout.</small><a class="btn btn-red" href="#/checkout" data-cart-close>${icon('lock')} Checkout · ${money(sub)}</a><a class="btn btn-outline btn-sm" href="#/shop" data-cart-close>Continue shopping</a></div>`
    :`<div class="cart-empty">${art('cart2','big')}<b>Your cart is empty</b><p>Browse the aisles and tap <b>Add</b> on anything you'd like.</p><a class="btn btn-red" href="#/shop" data-cart-close>${icon('cart')} Start shopping</a></div>`}`;
    $$('[data-cart-close]',el).forEach(b=>b.addEventListener('click',()=>this.close()));
    $$('[data-q]',el).forEach(b=>b.onclick=()=>this.set(b.dataset.q,this.qtyOf(b.dataset.q)+ +b.dataset.d));
    {const nl=$('.cart-lines',el);if(nl)nl.scrollTop=_sy;el.scrollTop=_sel;if(_fa){const fb=$$('[data-q]',el).find(x=>x.dataset.q===_fa[0]&&x.dataset.d===_fa[1]);fb&&fb.focus({preventScroll:true})}}
    $$('[data-rm]',el).forEach(b=>b.onclick=()=>this.set(b.dataset.rm,0));
  }
};
function rAllProducts(){
  const all=[];C.shop.items.forEach(c=>(c.products||[]).forEach(p=>all.push([c,p])));
  const buyN=all.filter(([c,p])=>canBuy(c,p)).length;
  return `<section id="all-products" class="sec"><div class="wrap">
   <div class="shop-top rv"><div><span class="eyebrow">${icon('shopbag')}Shop online</span><h2 class="h2">All products</h2><p class="lead">${all.length} products across ${C.shop.items.length} aisles · ${buyN} ready to order online for click &amp; collect${SS().delivery?' or local delivery':''}.</p></div></div>
   <div class="shop-layout">
    <aside class="shop-side rv"><h3>Categories</h3><button type="button" class="cat-btn on" data-cat-f="">${icon('grid')}<span>All products</span><em>${all.length}</em></button>${C.shop.items.filter(c=>!c.link).map(c=>`<button type="button" class="cat-btn" data-cat-f="${esc(c.id)}" style="--c:${esc(c.color)}">${icon(c.icon)}<span>${esc(c.title)}</span><em>${(c.products||[]).length}</em></button>`).join('')}</aside>
    <div>
     <div class="shop-bar rv"><label class="cat-search">${icon('search')}<input type="search" placeholder="Search all products…" aria-label="Search products"></label>
      <select class="shop-cat-sel" aria-label="Category"><option value="">All categories</option>${C.shop.items.filter(c=>!c.link).map(c=>`<option value="${esc(c.id)}">${esc(c.title)}</option>`).join('')}</select>
      <select class="shop-sort" aria-label="Sort"><option value="">Featured</option><option value="pl">Price: low to high</option><option value="ph">Price: high to low</option><option value="az">Name A–Z</option></select>
      <label class="adm-tog shop-only"><input type="checkbox"> Buy online only</label></div>
     <p class="shop-count" aria-live="polite"></p>
     <div class="prod-grid" id="all-grid">${all.map(([c,p],i)=>pcard(c,p,i)).join('')}</div>
     <p class="sp-empty" id="all-none" hidden>No products match — try another word, or ask us in store.</p>
    </div></div></div></section>`;
}
function initAllProducts(){
  const g=$('#all-grid');if(!g)return;const cards=$$('.pcard',g),inp=$('.shop-bar input[type=search]'),sel=$('.shop-cat-sel'),sort=$('.shop-sort'),only=$('.shop-only input'),cnt=$('.shop-count'),none=$('#all-none');let cat='';
  const qm=(location.hash.split('?')[1]||'').match(/(?:^|&)q=([^&]*)/);if(qm)inp.value=decodeURIComponent(qm[1]);
  const apply=()=>{const q=inp.value.trim().toLowerCase();let n=0;cards.forEach(c=>{const ok=(!cat||c.dataset.cat===cat)&&(!q||q.split(/\s+/).every(w=>c.dataset.name.includes(w)))&&(!only.checked||+c.dataset.price>0&&$('.add-btn',c));c.hidden=!ok;if(ok){n++;c.classList.add('in')}});
    cnt.textContent=`Showing ${n} product${n===1?'':'s'}`;none.hidden=!!n;
    const s=[...cards];if(sort.value==='pl'||sort.value==='ph'){s.sort((a,b)=>{const pa=+a.dataset.price||1e9,pb=+b.dataset.price||1e9;return sort.value==='pl'?pa-pb:(+b.dataset.price||-1)-(+a.dataset.price||-1)})}else if(sort.value==='az')s.sort((a,b)=>$('b',a).textContent.localeCompare($('b',b).textContent));s.forEach(c=>g.appendChild(c))};
  const setCat=v=>{cat=v;sel.value=v;$$('[data-cat-f]').forEach(b=>b.classList.toggle('on',b.dataset.catF===v));apply()};
  $$('[data-cat-f]').forEach(b=>b.onclick=()=>setCat(b.dataset.catF));sel.onchange=()=>setCat(sel.value);inp.oninput=apply;sort.onchange=apply;only.onchange=apply;apply();
}
/* =====================================================================
   SIMPLE STORE: one page — search, category filter, price filter, sort,
   icon cards, one-click product quick view, add to cart.
   ===================================================================== */
const storeCats=()=>C.shop.items.filter(c=>!c.link&&!c.noCart&&(c.products||[]).some(p=>canBuy(c,p)));
function storeList(){const a=[];storeCats().forEach(c=>(c.products||[]).forEach(p=>{if(canBuy(c,p))a.push([c,p])}));return a}
const useImg=p=>p.show==='image'&&!!p.img;
function pvis(c,p,cls){return useImg(p)?`<img class="pv-img" src="${esc(src(p.img))}" alt="${esc(p.name)}" loading="lazy" onerror="window.__artfb(this,'${esc(p.art||c.art||'store')}')">`:art(p.art||c.art||'store',cls)}
function scAct(k){const q=Cart.qtyOf(k);return q?`<span class="sc-step"><button type="button" data-sq="${esc(k)}" data-d="-1" aria-label="One less">−</button><i>${q}</i><button type="button" data-sq="${esc(k)}" data-d="1" aria-label="One more">+</button></span>`:`<button type="button" class="sc-add" data-add="${esc(k)}" aria-label="Add to cart">${icon('plus')}<span>Add</span></button>`}
function scard(c,p,i){const k=cartKey(c,p);
  return `<article class="sc${offerOn(p)?' on-sale':''}" tabindex="0" data-open="${esc(k)}" data-cat="${esc(c.id)}" data-i="${i}" data-price="${priceOf(p)}" data-sale="${offerOn(p)?1:0}" data-name="${esc((p.name+' '+(p.desc||'')+' '+(p.tag||'')+' '+c.title+(offerOn(p)?' special offer sale deal':'')).toLowerCase())}" style="--c:${esc(c.color||'#d7261e')}" aria-label="${esc(p.name)}, ${money(priceOf(p))}">
   ${offerOn(p)?`<span class="sc-off">${icon('tag')}${esc(offerBadge(p))}</span>`:p.tag?`<span class="sc-tag">${esc(p.tag)}</span>`:''}<div class="sc-ic${useImg(p)?' has-img':''}">${pvis(c,p)}</div>
   <div class="sc-b"><small>${esc(c.title)}</small><b>${esc(p.name)}</b></div>
   <div class="sc-f"><span class="sc-p">${priceHTML(p)}</span><span class="sc-act" data-k="${esc(k)}">${scAct(k)}</span></div></article>`}
function rStore(catId,prodKey){
  const L=storeList(),cats=storeCats(),cat=cats.find(c=>c.id===catId);
  return `<section id="store" class="sec st"><div class="wrap" data-cat0="${esc(cat?cat.id:'')}" data-open0="${esc(prodKey||'')}">
   <div class="st-head"><div><h2 class="h2">${esc(cat?cat.title:'All products')}</h2><p class="st-sub">${L.length} products · tap a product to see it, tap <b>Add</b> to put it in your cart</p></div>
</div>
   <div class="st-bar"><label class="st-search">${icon('search')}<input type="search" placeholder="Search products…" aria-label="Search products" autocomplete="off"></label>
    <select class="st-sort" aria-label="Sort"><option value="">Sort: Featured</option><option value="pl">Price: low to high</option><option value="ph">Price: high to low</option><option value="az">Name: A–Z</option></select>
    <button type="button" class="st-cart" data-cart-open>${icon('shopbag')}<span>Cart</span><em data-cart-count hidden></em></button></div>
   <div class="st-cats" role="tablist" aria-label="Categories"><button type="button" class="on" data-sc="">All <em>${L.length}</em></button>${cats.map(c=>`<button type="button" data-sc="${esc(c.id)}" style="--c:${esc(c.color)}">${icon(c.icon)}${esc(c.title)} <em>${(c.products||[]).filter(p=>canBuy(c,p)).length}</em></button>`).join('')}</div>
   <div class="st-filt"><span>Price:</span>${[['','Any'],['sale','🔥 Specials'],['0-5','Under $5'],['5-20','$5–$20'],['20-50','$20–$50'],['50-99999','$50+']].map(([v,l],i)=>`<button type="button" class="${i?'':'on'}${v==='sale'?' pr-sale-btn':''}" data-pr="${v}">${l}</button>`).join('')}<small class="st-count" aria-live="polite"></small></div>
   <div class="st-grid" id="st-grid">${L.map(([c,p],i)=>scard(c,p,i)).join('')}</div>
   <div class="st-none" hidden>${icon('search')}<b>No products found</b><p>Try another word or clear the filters.</p><button type="button" class="btn btn-outline btn-sm" data-st-reset>Clear filters</button></div>
  </div></section>`;
}
function initStore(){
  const g=$('#st-grid');if(!g)return;const w=g.closest('.wrap'),cards=$$('.sc',g),inp=$('.st-search input',w),sort=$('.st-sort',w),cnt=$('.st-count',w),none=$('.st-none',w),h2=$('.st-head .h2',w);
  let cat=w.dataset.cat0||'',pr='';
  const qm=(location.hash.split('?')[1]||'').match(/(?:^|&)q=([^&]*)/);if(qm)inp.value=decodeURIComponent(qm[1]);
  if(/(?:^|&)sale=1/.test(location.hash.split('?')[1]||'')){pr='sale';$$('[data-pr]',w).forEach(x=>x.classList.toggle('on',x.dataset.pr==='sale'))}
  const apply=()=>{const q=inp.value.trim().toLowerCase(),sale=pr==='sale',[lo,hi]=pr&&!sale?pr.split('-').map(Number):[0,1e9];let n=0;
    cards.forEach(c=>{const p=+c.dataset.price,ok=(!cat||c.dataset.cat===cat)&&p>=lo&&p<hi&&(!sale||c.dataset.sale==='1')&&(!q||q.split(/\s+/).every(x=>c.dataset.name.includes(x)||c.dataset.name.includes(x.replace(/s$/,''))));c.hidden=!ok;if(ok)n++});
    cnt.textContent=`${n} product${n===1?'':'s'}`;none.hidden=!!n;
    const s=[...cards];s.sort((a,b)=>sort.value==='pl'?a.dataset.price-b.dataset.price:sort.value==='ph'?b.dataset.price-a.dataset.price:sort.value==='az'?$('b',a).textContent.localeCompare($('b',b).textContent):a.dataset.i-b.dataset.i);s.forEach(c=>g.appendChild(c))};
  const setCat=v=>{cat=v;$$('[data-sc]',w).forEach(b=>b.classList.toggle('on',b.dataset.sc===v));const c=C.shop.items.find(x=>x.id===v);h2.textContent=c?c.title:'All products';
    const want=v?'#/shop/'+encodeURIComponent(v):'#/shop/all';if(normHref(location.hash).split('?')[0]!==want){history.replaceState(null,'',want);Router.cur=want;const cb=$('.crumbs-bar');if(cb)cb.outerHTML=crumbsHTML({crumbs:[{l:navLabel('shop'),h:'#/shop'},{l:c?c.title:'All products'}],parent:'#/shop'});$$('.crumbs-bar [data-back]').forEach(x=>x.onclick=()=>goBack(x.dataset.back));setActiveNav()}
    const on=$('[data-sc].on',w);on&&on.scrollIntoView({block:'nearest',inline:'center',behavior:'smooth'});apply()};
  $$('[data-sc]',w).forEach(b=>b.onclick=()=>setCat(b.dataset.sc));
  $$('[data-pr]',w).forEach(b=>b.onclick=()=>{pr=b.dataset.pr;$$('[data-pr]',w).forEach(x=>x.classList.toggle('on',x===b));apply()});
  inp.oninput=apply;sort.onchange=apply;
  $('[data-st-reset]',w).onclick=()=>{inp.value='';pr='';sort.value='';$$('[data-pr]',w).forEach((x,i)=>x.classList.toggle('on',!i));setCat('')};
  $$('[data-cart-open]',w).forEach(b=>b.onclick=()=>Cart.open());
  g.addEventListener('click',e=>{if(e.target.closest('[data-add],[data-sq]'))return;const c=e.target.closest('.sc');if(c)QV.open(c.dataset.open)});
  g.addEventListener('keydown',e=>{if((e.key==='Enter'||e.key===' ')&&e.target.classList.contains('sc')){e.preventDefault();QV.open(e.target.dataset.open)}});
  if(cat)setCat(cat);else apply();
  if(w.dataset.open0)setTimeout(()=>QV.open(w.dataset.open0),60);
}
/* product quick view */
const QV={
  open(k){const f=Cart.find(k);if(!f)return;const {c,p}=f,buy=canBuy(c,p);this.close(true);let q=1;
    const d=document.createElement('div');d.id='qv';d.innerHTML=`<div class="qv-ov" data-qv-x></div><div class="qv-box" role="dialog" aria-modal="true" aria-label="${esc(p.name)}" style="--c:${esc(c.color||'#d7261e')}">
     <button type="button" class="qv-x" data-qv-x aria-label="Close">${icon('x')}</button>
     <div class="qv-ic${useImg(p)?' has-img':''}">${pvis(c,p,'big')}</div>
     <div class="qv-info"><button type="button" class="qv-cat" data-qv-cat="${esc(c.id)}">${icon(c.icon)}${esc(c.title)}</button>
      <h3>${esc(p.name)}</h3>${p.tag?`<span class="sc-tag static">${esc(p.tag)}</span>`:''}
      <p>${esc(p.desc||'Available now at '+C.brand.name+'.')}</p>
      ${buy&&offerOn(p)?`<div class="qv-off">${icon('tag')} <b>${esc(offerBadge(p))}</b> · you save ${money(basePrice(p)-priceOf(p))}${p.offTo?` · ends ${new Date(p.offTo+'T12:00:00').toLocaleDateString('en-AU',{weekday:'short',day:'numeric',month:'short'})}`:''}</div>`:''}
      <div class="qv-price">${buy?priceHTML(p,'big'):'Not available online'}<small>${buy?'incl. GST':''}</small></div>
      ${buy?`<div class="qv-buy"><div class="qty big"><button type="button" data-qq="-1" aria-label="Decrease">−</button><span data-qqv>1</span><button type="button" data-qq="1" aria-label="Increase">+</button></div><button type="button" class="btn btn-red" data-qv-add>${icon('shopbag')} Add to cart</button></div>
      <p class="qv-in" data-qty-for="${esc(k)}"></p><div class="qv-after"><button type="button" class="btn btn-outline btn-sm" data-qv-x>Keep shopping</button><button type="button" class="btn btn-dark btn-sm" data-qv-cart>${icon('cart')} View cart</button></div>`:''}
</div></div>`;
    document.body.appendChild(d);document.body.classList.add('lock');requestAnimationFrame(()=>d.classList.add('open'));
    $$('[data-qv-x]',d).forEach(b=>b.onclick=()=>this.close());
    const v=$('[data-qqv]',d);$$('[data-qq]',d).forEach(b=>b.onclick=()=>{q=Math.max(1,Math.min(99,q+ +b.dataset.qq));v.textContent=q});
    const add=$('[data-qv-add]',d);add&&(add.onclick=()=>{Cart.add(k,q,add);q=1;v.textContent=1;d.classList.add('added')});
    const vc=$('[data-qv-cart]',d);vc&&(vc.onclick=()=>{this.close();Cart.open()});
    $('[data-qv-cat]',d).onclick=()=>{this.close();const b=$(`[data-sc="${CSS.escape(c.id)}"]`);if(b)b.click();else location.hash='#/shop/'+encodeURIComponent(c.id)};
    Cart.paint();setTimeout(()=>(add||$('.qv-x',d)).focus(),50);
    try{$$('svg.art-svg',d).forEach(s=>s.unpauseAnimations())}catch(e){}},
  close(now){const d=$('#qv');if(!d)return;d.classList.remove('open');if(!$('#cart').classList.contains('open')&&!document.body.classList.contains('sb-open'))document.body.classList.remove('lock');if(now)d.remove();else setTimeout(()=>d.remove(),220)}
};
function rCheckout(){
  const L=Cart.lines(),s=SS();
  if(!L.length)return `<section class="sec"><div class="wrap empty">${art('cart2','big')}<h3>Your cart is empty</h3><p>Add a few things from the shop, then come back to check out.</p><a class="btn btn-red" href="#/shop">${icon('cart')} Browse all products</a></div></section>`;
  const pays=[s.paypal&&s.paypalClientId?['paypal','PayPal / credit or debit card','Pay securely online now.','card']:null,s.payInStore!==false?['store','Pay in store','Pay when you collect (cash or card).','atm']:null,s.bank&&s.bankDetails?['bank','Bank transfer','Transfer before pickup — details shown after ordering.','database']:null].filter(Boolean);
  return `<section id="checkout" class="sec"><div class="wrap"><div class="co-head rv"><span class="eyebrow">${icon('lock')}Secure checkout</span><h2 class="h2">Checkout</h2></div>
  <div class="co-grid"><form class="co-form rv" id="co-form" novalidate>
   <fieldset><legend><i>1</i> Your details</legend><div class="co-row"><label>Full name<input name="name" required autocomplete="name"></label><label>Mobile<input name="phone" type="tel" required autocomplete="tel" placeholder="04xx xxx xxx"></label></div><label>Email<input name="email" type="email" required autocomplete="email"></label></fieldset>
   <fieldset><legend><i>2</i> Pickup or delivery</legend><div class="co-opts">${s.pickup!==false?`<label class="co-opt"><input type="radio" name="ful" value="pickup" checked><span>${icon('home')}<b>Click &amp; collect</b><small>Free · ${esc(s.pickupNote||'')}</small></span></label>`:''}${s.delivery?`<label class="co-opt"><input type="radio" name="ful" value="delivery" ${s.pickup===false?'checked':''}><span>${icon('truck')}<b>Local delivery</b><small>${money(num(s.deliveryFee))}${num(s.freeOver)?` · free over ${money(num(s.freeOver))}`:''} · ${esc(delSummary())}</small></span></label>`:''}</div>
    <div class="co-addr" hidden><label>Delivery address<input name="addr" autocomplete="off" placeholder="Start typing, e.g. 37 Normanby Road"></label><div class="co-row"><label>Suburb<input name="suburb" autocomplete="address-level2"></label><label>Postcode<input name="postcode" inputmode="numeric" maxlength="4" autocomplete="postal-code"></label></div><div class="co-dz" data-dz hidden></div><small class="co-note">${esc(s.deliveryNote||'')}</small></div>
    <label>Order notes (optional)<textarea name="notes" rows="2" placeholder="e.g. pickup time, substitutions"></textarea></label></fieldset>
   <fieldset><legend><i>3</i> Payment</legend>${pays.length?`<div class="co-opts">${pays.map((p,i)=>`<label class="co-opt"><input type="radio" name="pay" value="${p[0]}" ${i===0?'checked':''}><span>${icon(p[3])}<b>${p[1]}</b><small>${p[2]}</small></span></label>`).join('')}</div>`:'<p class="co-note">Online payment isn\'t set up yet — your order will be confirmed by phone.</p>'}
    <div id="pp-box" hidden></div><div class="co-err" role="alert"></div>
    <button class="btn btn-red co-place" type="submit">${icon('check')} Place order · <span data-co-total></span></button><p class="fine">${esc(s.terms||'')}</p></fieldset>
  </form>
  <aside class="co-sum rv d2"><h3>Order summary</h3>${L.map(l=>`<div class="cs-line"><span class="cs-art">${media(l.p.img,l.p.art||l.c.art,l.p.name)}<em>${l.qty}</em></span><span class="cs-n"><b>${esc(l.p.name)}</b><small>${money(l.price)} each</small></span><b>${money(l.qty*l.price)}</b></div>`).join('')}
   <div class="cs-tot"><div><span>Subtotal</span><b>${money(Cart.subtotal())}</b></div><div><span>Delivery</span><b data-co-del>Free</b></div><div class="grand"><span>Total</span><b data-co-total></b></div><small>Includes GST of <span data-co-gst></span></small></div><a href="#" class="cs-edit" data-open-cart>${icon('edit')} Edit cart</a></aside></div></div></section>`;
}
function coTotals(){const s=SS(),f=$('#co-form'),sub=Cart.subtotal(),dm=f&&f.suburb?delMatch(f.suburb.value,f.postcode.value):{},fee=dm.area&&dm.area.fee!==''&&dm.area.fee!=null&&!isNaN(parseFloat(dm.area.fee))?num(dm.area.fee):num(s.deliveryFee),del=f&&f.ful&&f.ful.value==='delivery'&&!(num(s.freeOver)&&sub>=num(s.freeOver))?fee:0;return {sub,del,total:sub+del,gst:(sub+del)/11}}
function initCheckout(){
  const f=$('#co-form');if(!f)return;const s=SS(),err=$('.co-err',f);
  const upd=()=>{const t=coTotals();$$('[data-co-total]').forEach(e=>e.textContent=money(t.total));$('[data-co-del]').textContent=t.del?money(t.del):(f.ful&&f.ful.value==='delivery'?'Free':'Free (pickup)');$('[data-co-gst]').textContent=money(t.gst);$('.co-addr',f).hidden=!(f.ful&&f.ful.value==='delivery');const pp=f.pay&&f.pay.value==='paypal';$('#pp-box').hidden=!pp;$('.co-place',f).hidden=pp;if(pp)loadPayPal()};
  f.addEventListener('change',upd);upd();
  AddrAC.attach(f.addr,{suburb:f.suburb,postcode:f.postcode});AddrAC.attach(f.suburb,{mode:'suburb',postcode:f.postcode});
  AU.load();const dz=$('[data-dz]',f),dzc=()=>{if(!dz)return;const sb=f.suburb.value.trim(),pc=f.postcode.value.trim();if(!sb||!/^\d{4}$/.test(pc)){dz.hidden=true;return}const m=delMatch(sb,pc);dz.hidden=false;dz.className='co-dz '+(m.ok?'ok':'no');
    dz.innerHTML=m.ok?`${icon('check')} We deliver to <b>${esc(sb)} ${esc(pc)}</b>${m.area&&m.area.fee!==''&&m.area.fee!=null&&!isNaN(parseFloat(m.area.fee))?` · delivery ${money(num(m.area.fee))}`:''}`:`${icon('x')} Sorry, we don't deliver to <b>${esc(sb)} ${esc(pc)}</b> yet — choose click &amp; collect, or call us.`;upd()};
  ['input','change'].forEach(ev=>{f.suburb.addEventListener(ev,dzc);f.postcode.addEventListener(ev,dzc)});
  $$('[data-open-cart]').forEach(a=>a.onclick=e=>{e.preventDefault();Cart.open()});
  f.onsubmit=e=>{e.preventDefault();const v=validateCo();if(v)return;placeOrder(f.pay?f.pay.value:'phone','unpaid','')};
}
function validateCo(){
  const f=$('#co-form'),s=SS(),err=$('.co-err',f),d=Object.fromEntries(new FormData(f));let m='';
  if(!d.name||d.name.trim().length<2)m='Please enter your name.';else if(!/^[0-9+()\s-]{8,}$/.test(d.phone||''))m='Please enter a valid phone number.';else if(!/^\S+@\S+\.\S+$/.test(d.email||''))m='Please enter a valid email.';
  else if(d.ful==='delivery'){if(!d.addr||!d.suburb||!/^\d{4}$/.test(d.postcode||''))m='Please complete your delivery address.';else if(!delMatch(d.suburb,d.postcode).ok)m=`Sorry — we don't deliver to ${d.suburb} ${d.postcode} yet. Choose click & collect instead.`}
  if(!m&&num(s.minOrder)&&Cart.subtotal()<num(s.minOrder))m=`Minimum online order is ${money(num(s.minOrder))}.`;
  err.textContent=m;if(m){err.scrollIntoView({block:'center',behavior:'smooth'})}return m;
}
let ppLoaded=false;
function loadPayPal(){
  const box=$('#pp-box'),s=SS();if(!box||box.dataset.ready)return;box.dataset.ready='1';box.innerHTML='<p class="fine">Loading secure PayPal checkout…</p>';
  const go=()=>{box.innerHTML='';window.paypal.Buttons({style:{layout:'vertical',shape:'pill',label:'pay'},
    onClick:(d,a)=>validateCo()?a.reject():a.resolve(),
    createOrder:(d,a)=>{const t=coTotals();return a.order.create({purchase_units:[{description:`${C.brand.name} online order`,amount:{currency_code:'AUD',value:t.total.toFixed(2)}}]})},
    onApprove:(d,a)=>a.order.capture().then(det=>placeOrder('paypal','paid',det.id)),
    onError:e=>{$('.co-err').textContent='PayPal could not complete the payment. Please try again or choose another payment option.'}}).render(box)};
  if(window.paypal){go();return}
  loadScript(`https://www.paypal.com/sdk/js?client-id=${encodeURIComponent(s.paypalClientId)}&currency=AUD&intent=capture`).then(go).catch(()=>{box.innerHTML='<p class="co-err">PayPal could not load. Please choose another payment option.</p>'});
}
async function placeOrder(method,status,ref){
  const f=$('#co-form'),d=Object.fromEntries(new FormData(f)),t=coTotals(),L=Cart.lines();
  const o={id:'FS-'+Date.now().toString(36).toUpperCase().slice(-6),date:Date.now(),items:L.map(l=>({name:l.p.name,cat:l.c.title,qty:l.qty,price:l.price,key:l.key})),subtotal:+t.sub.toFixed(2),delivery:+t.del.toFixed(2),total:+t.total.toFixed(2),gst:+t.gst.toFixed(2),
    customer:{name:d.name.trim(),phone:d.phone.trim(),email:d.email.trim()},fulfilment:d.ful==='delivery'?{type:'delivery',address:`${d.addr}, ${d.suburb} ${d.postcode}`}:{type:'pickup'},notes:(d.notes||'').trim(),payment:{method,status,ref:ref||''},status:'new',sent:false};
  if(FB.on){try{await FB.db.collection('orders').doc(o.id).set(o);o.sent=true}catch(e){console.warn('order save failed',e)}}
  const mine=ls.json(LS_ORDERS,[]);mine.unshift(o);ls.set(LS_ORDERS,JSON.stringify(mine.slice(0,50)));
  Cart.clear();location.hash='#/order/'+o.id;
}
function orderText(o){return `Order ${o.id} — ${new Date(o.date).toLocaleString('en-AU')}\n\n${o.items.map(i=>`${i.qty} × ${i.name} @ ${money(i.price)} = ${money(i.qty*i.price)}`).join('\n')}\n\nSubtotal: ${money(o.subtotal)}\nDelivery: ${money(o.delivery)}\nTOTAL: ${money(o.total)} (incl. GST ${money(o.gst)})\n\n${o.fulfilment.type==='delivery'?'Delivery to: '+o.fulfilment.address:'Click & collect'}\nPayment: ${o.payment.method}${o.payment.status==='paid'?' (PAID, ref '+o.payment.ref+')':' (to pay)'}\n\nName: ${o.customer.name}\nPhone: ${o.customer.phone}\nEmail: ${o.customer.email}${o.notes?'\nNotes: '+o.notes:''}`}
function rOrder(id){
  const o=ls.json(LS_ORDERS,[]).find(x=>x.id===id),s=SS();if(!o)return rNotFound();
  const mail=`mailto:${s.orderEmail||C.contact.email}?subject=${encodeURIComponent('New online order '+o.id)}&body=${encodeURIComponent(orderText(o))}`;
  return `<section id="order" class="sec"><div class="wrap"><div class="ord rv">
   <div class="ord-ok">${art('giftbox','big')}</div><span class="eyebrow">${icon('check')}Order ${esc(o.id)}</span><h2 class="h2">Thanks, ${esc(o.customer.name.split(' ')[0])}!</h2>
   ${o.sent?`<p class="lead">Your order has been sent to the store. We'll call ${esc(o.customer.phone)} when it's ${o.fulfilment.type==='delivery'?'on its way':'ready to collect'}.</p>`:`<div class="ord-send"><b>${icon('mail')} One last step — send your order to the store</b><p>Tap the button to email your order to us. We'll confirm by phone.</p><a class="btn btn-red" href="${esc(mail)}" data-sent="${esc(o.id)}">${icon('mail')} Send order to ${esc(C.brand.name)}</a></div>`}
   ${o.payment.method==='bank'?`<div class="ord-bank"><b>Bank transfer details</b><pre>${esc(s.bankDetails)}</pre><small>Use <b>${esc(o.id)}</b> as the reference.</small></div>`:''}
   <div class="ord-box"><div class="ord-meta"><span>${icon(o.fulfilment.type==='delivery'?'truck':'home')}${o.fulfilment.type==='delivery'?'Delivery to '+esc(o.fulfilment.address):'Click & collect at '+esc(C.contact.address)}</span><span>${icon('card')}${o.payment.status==='paid'?'Paid online':o.payment.method==='store'?'Pay in store':o.payment.method==='bank'?'Bank transfer':'Payment on confirmation'}</span></div>
    ${o.items.map(i=>`<div class="ord-line"><span>${i.qty} × ${esc(i.name)}</span><b>${money(i.qty*i.price)}</b></div>`).join('')}
    <div class="ord-line"><span>Delivery</span><b>${money(o.delivery)}</b></div><div class="ord-line grand"><span>Total (incl. GST ${money(o.gst)})</span><b>${money(o.total)}</b></div></div>
   <div class="ord-btns"><button type="button" class="btn btn-outline btn-sm" onclick="window.print()">${icon('printer')} Print</button><a class="btn btn-dark btn-sm" href="#/shop">${icon('cart')} Keep shopping</a></div>
  </div></div></section>`;
}

/* ---------------- home blocks ---------------- */
function rEssentials(){
  const e=C.essentials||{items:[]};
  return `<section id="essentials" class="sec ess-sec"><div class="ess-bg" aria-hidden="true">${['#f97316','#0ea5e9','#16a34a','#db2777','#8b5cf6'].map((c,i)=>`<i style="--c:${c};--i:${i}"></i>`).join('')}</div><div class="wrap">
   <div class="center-head rv"><span class="eyebrow">${icon('sparkles')}${esc(e.eyebrow)}</span><h2 class="h2">${esc(e.title)}</h2><p class="lead">${esc(e.text)}</p></div>
   <div class="shelf3d">${e.items.map((it,i)=>`<a class="ess rv" href="${esc(normHref(it.link||'#/shop'))}" style="--c:${esc(it.color||'#d7261e')};--i:${i}">
     <span class="ess-card"><span class="ess-media">${media(it.img,it.art||'store',it.title)}<i class="ess-shine"></i></span>
     <span class="ess-ico">${icon(it.icon||'star')}</span><b>${esc(it.title)}</b><small>${esc(it.text)}</small><em>Shop now ${icon('arrow')}</em></span><span class="ess-shadow"></span></a>`).join('')}</div>
  </div></section>`;
}
function rDraw(){
  const l=C.lotto,today=DAYS.indexOf(sydParts().day);
  return `<section id="draw" class="sec draw-sec"><div class="draw-balls" aria-hidden="true">${[['#facc15',7],['#ef4444',14],['#3b82f6',23],['#22c55e',31],['#a855f7',38],['#f97316',42],['#14b8a6',9],['#ec4899',27]].map(([c,n],i)=>`<i style="--c:${c};--i:${i}">${n}</i>`).join('')}</div><div class="wrap">
   <div class="center-head rv"><span class="eyebrow">${icon('ticket')}${esc(l.drawEyebrow||l.eyebrow)}</span><h2 class="h2">${esc(l.drawTitle||'Play the draw, in store.')}</h2></div>
   <div class="draw-grid">${l.games.map((g,i)=>{const k=nextDraw(g.days),dd=drawDays(g.days);const lab=/every ?day|daily/i.test(g.days)?'Every day':dd.length?dd.map(x=>x).join(' · '):g.days;
     return `<a class="dtile rv" href="#/lotto" data-focus="#game-${i}" style="--g:${esc(g.color||'#d7261e')};--i:${i}"><span class="dt-in"><span class="dt-logo">${g.img?`<img src="${esc(src(g.img))}" alt="${esc(g.name)}" loading="lazy" onerror="window.__artfb(this,'lottoballs')">`:art('lottoballs')}</span>${k===0?'<span class="dt-today">Draw today</span>':''}<span class="dt-day">${esc(lab)}</span><b>${esc(g.name)}</b><small>${esc(l.drawNote||'Drawn in store')}</small></span></a>`}).join('')}</div>
   <div class="draw-cta rv"><a class="btn btn-red" href="#/lotto">${icon('sparkles')} How to play every game</a><span class="fine">${esc(l.warning)}</span></div>
  </div></section>`;
}

function rTiles(){
  const n=navItems().filter(x=>normHref(x.href)!=='#/'&&normHref(x.href).startsWith('#/'));
  return `<section id="explore" class="sec"><div class="wrap">${head({eyebrow:'Explore',title:'Everything we do, one tap away.'})}<div class="tiles">${n.map((x,i)=>`<a class="tile rv d${i%3}" href="${esc(normHref(x.href))}"><span class="tile-art">${art(x.art||'store')}</span><span class="tile-txt"><b>${esc(x.label)}</b><small>${esc(x.desc||'')}</small></span>${icon('arrow')}</a>`).join('')}</div></div></section>`;
}
function rLottoTeaser(){
  const l=C.lotto,nd=l.games.map(g=>({g,k:nextDraw(g.days)})).filter(x=>x.k!==null).sort((a,b)=>a.k-b.k).slice(0,5);
  return `<section id="lotto-teaser" class="sec dark-sec"><div class="wrap lotto-top" style="margin:0">
   <div class="rv"><span class="eyebrow">${icon('ticket')}${esc(l.eyebrow)}</span><h2 class="h2">${esc(l.title)}</h2><p class="lead">${esc(l.text)}</p><div style="display:flex;gap:12px;flex-wrap:wrap;margin-top:24px"><a class="btn btn-yellow" href="#/lotto">${icon('sparkles')} All ${l.games.length} games & how to play</a></div></div>
   <div class="next-draws rv d2"><h3>${icon('calendar')} Coming up</h3>${nd.map(x=>`<div class="nd" style="--g:${esc(x.g.color)}"><i></i><b>${esc(x.g.name)}</b><span class="${x.k===0?'today':''}">${esc(drawLabel(x.k))}</span></div>`).join('')}</div>
  </div></section>`;
}
/* ---------------- HOME: 3D at a glance ---------------- */
function rGlance(){const g=C.glance||{};const I=g.items||[];if(!I.length)return '';
  return `<section class="glance" id="glance" aria-label="${esc(g.eyebrow||'At a glance')}"><div class="gl-bg" aria-hidden="true"><i></i><i></i><i></i></div>
  <div class="wrap gl-wrap"><div class="gl-head rv"><span class="gl-eb">${icon('zap')} ${esc(g.eyebrow||'')}</span><h2>${esc(g.title||'')}</h2></div>
   <div class="gl-stage" data-glance tabindex="0" aria-label="What we sell — use arrow keys to spin">
    <div class="gl-orbit" aria-hidden="true"></div>
    <div class="gl-core"><div class="gl-coin"><span class="gl-f">${logoHTML(C.brand).inner}</span><span class="gl-b"><small>${esc(g.coin1||'')}</small><b>${esc(g.coin2||'')}</b></span></div></div>
    ${I.map((it,i)=>`<a class="gl-it" ${linkAttrs(it.href||'#/shop')} style="--c:${esc(it.color||'#d7261e')}" data-gi="${i}"><span class="gl-card"><span class="gl-art">${art(it.art||'store')}</span><b>${esc(it.label)}</b></span></a>`).join('')}
    <div class="gl-floor" aria-hidden="true"></div>
   </div>
   <p class="gl-hint">${icon('rotate')} ${esc(g.hint||'')}</p>
   <div class="gl-facts">${(g.facts||[]).map((f,i)=>{const n=/^\d+$/.test(f.n);return `<div class="gl-fact rv" style="transition-delay:${i*80}ms"><b>${n?`<span data-glc="${esc(f.n)}">${f.n.length===4?esc(f.n):'0'}</span>`:esc(f.n)}${esc(f.s||'')}</b><small>${esc(f.l)}</small></div>`}).join('')}</div>
  </div></section>`}
function initGlance(){const st=$('[data-glance]');if(!st)return;const items=$$('.gl-it',st),N=items.length,my=gen;
  let a=0,v=reduceMotion?0:.0035,drag=null,tx=0,ty=0,cx=0,cy=0,hover=false;
  const mob=()=>st.clientWidth<640,R=()=>mob()?st.clientWidth*.4:Math.min(st.clientWidth*.4,470),RY=()=>mob()?st.clientWidth*.42:Math.min(120,st.clientWidth*.12),orb=$('.gl-orbit',st);
  const place=()=>{const r=R(),ry=RY();if(orb){orb.style.width=(2*r+40)+'px';orb.style.height=(ry*1.1+40)+'px'}items.forEach((el,i)=>{const p=a+i*2*Math.PI/N,x=Math.sin(p)*r,z=Math.cos(p)*r*.55,y=Math.cos(p)*ry*.55,d=(Math.cos(p)+1)/2;
    el.style.transform=`translate3d(${x.toFixed(1)}px,${y.toFixed(1)}px,${z.toFixed(1)}px) scale(${(.55+.5*d).toFixed(3)})`;el.style.zIndex=Math.round(d*100);el.style.opacity=(.35+.65*d).toFixed(2);el.classList.toggle('front',d>.93)})};
  const loop=()=>{if(my!==gen||!st.isConnected)return;if(!drag)a+=hover?v*.25:v;cx+=(tx-cx)*.06;cy+=(ty-cy)*.06;st.style.setProperty('--rx',(cy*-8).toFixed(2)+'deg');st.style.setProperty('--ry',(cx*10).toFixed(2)+'deg');place();requestAnimationFrame(loop)};
  st.addEventListener('pointermove',e=>{const b=st.getBoundingClientRect();tx=(e.clientX-b.left)/b.width-.5;ty=(e.clientY-b.top)/b.height-.5;if(drag){const dx=e.clientX-drag.x;a=drag.a+dx*.008;drag.moved=drag.moved||Math.abs(dx)>6}});
  st.addEventListener('pointerdown',e=>{if(e.pointerType==='mouse'&&e.button)return;drag={x:e.clientX,a,moved:false}});
  addEventListener('pointerup',()=>{if(drag){if(drag.moved)st.dataset.dragged='1';drag=null;setTimeout(()=>delete st.dataset.dragged,50)}},{once:false});
  st.addEventListener('click',e=>{if(st.dataset.dragged){e.preventDefault();e.stopPropagation()}},true);
  st.addEventListener('pointerenter',()=>hover=true);st.addEventListener('pointerleave',()=>{hover=false;tx=ty=0});
  st.addEventListener('keydown',e=>{if(e.key==='ArrowLeft')a-=2*Math.PI/N;if(e.key==='ArrowRight')a+=2*Math.PI/N});
  items.forEach((el,i)=>el.addEventListener('focus',()=>{a=-i*2*Math.PI/N}));
  place();requestAnimationFrame(loop);
  $$('#glance [data-glc]').forEach(el=>{const to=+el.dataset.glc;if(to>=1000)return;const io2=new IntersectionObserver(es=>{if(!es[0].isIntersecting)return;io2.disconnect();const t0=performance.now();const f=t=>{const p=Math.min(1,(t-t0)/1200);el.textContent=Math.round(to*(1-Math.pow(1-p,3)));if(p<1)requestAnimationFrame(f)};requestAnimationFrame(f)});io2.observe(el)});
}
/* ---------------- HOME: specials ---------------- */
function specialsList(){const L=[];C.shop.items.forEach(c=>(c.products||[]).forEach(p=>{if(canBuy(c,p)&&offerOn(p))L.push([c,p])}));return L}
function rSpecials(){const L=specialsList(),s=C.specials||{};if(!L.length)return '';
  return `<section class="sec specials" id="specials"><div class="wrap"><div class="spc-head rv"><div><span class="spc-eb">${icon('flame')} ${esc(s.eyebrow||'')}</span><h2 class="h2">${esc(s.title||'')}</h2>${s.text?`<p>${esc(s.text)}</p>`:''}</div><a class="btn btn-red" href="#/shop/all?sale=1">${icon('tag')} See all specials</a></div>
   <div class="spc-row">${L.slice(0,8).map(([c,p],i)=>scard(c,p,i)).join('')}</div>${L.length>8?`<p class="spc-more"><a class="btn btn-outline btn-sm" href="#/shop/all?sale=1">See all ${L.length} specials ${icon('right')}</a></p>`:''}</div></section>`}
function initSpecials(){const r=$('.spc-row');if(!r)return;r.addEventListener('click',e=>{if(e.target.closest('[data-add],[data-sq]'))return;const c=e.target.closest('.sc');if(c)QV.open(c.dataset.open)})}
function rVisit(){
  const c=C.contact,v=C.visit||{},dir='https://www.google.com/maps/dir/?api=1&destination='+encodeURIComponent(c.mapQuery||c.address);
  return `<section id="visit" class="visit-band"><div class="wrap visit-in rv"><span class="visit-art">${art('pin','big')}</span><div><h2>${esc(v.title||'Come and visit')}</h2><p>${esc(v.text||c.address)}</p></div><div class="visit-btns"><a class="btn btn-yellow" href="${esc(dir)}" target="_blank" rel="noopener">${icon('pin')} Directions</a><a class="btn btn-ghost" href="tel:${esc(telOf(c.phone))}">${icon('call')} Call</a><a class="btn btn-ghost" href="#/contact">${icon('mail')} Contact</a></div></div></section>`;
}
function rNotFound(){return `<section class="sec"><div class="wrap empty" style="padding:40px 0">${art('info','big')}<h3>We couldn't find that page</h3><p>It may have moved. Try the search, or head back home.</p><a class="btn btn-red" href="#/">${icon('home')} Back to home</a></div></section>`}
const HOME_BLOCKS={glance:['At a glance (3D spinning ring)',rGlance],specials:['Specials & offers',rSpecials],essentials:['Everyday essentials (3D shelf)',rEssentials],draw:['Play the draw (3D lotto tiles)',rDraw],pages:['Explore tiles',rTiles],shop:['Shop categories',()=>rShop({home:true})],services:['Services highlights',()=>rServices({limit:8})],lotto:['Lotto teaser',rLottoTeaser],hours:['Opening hours calendar',rHours],news:['Latest news',()=>rNews({limit:3})],visit:['Visit us band',rVisit]};
const PAGES={shop:['Shop',rShop,'chips'],lotto:['Lotto',rLotto,'ticket'],drinks:['Drinks',rDrinks,'can'],parcels:['Parcels',rParcels,'parcel'],services:['Services',rServices,'atm'],wholesale:['Wholesale',rWholesale,'truck'],gallery:['Gallery',rGallery,'camera'],about:['About',rAbout,'store'],news:['News',rNews,'megaphone'],hours:['Opening hours',rHours,'clock'],contact:['Contact',rContact,'pin']};
const SECTIONS=HOME_BLOCKS;

/* ---------------- router ---------------- */
function routeParts(){let h=location.hash||'#/';if(h.startsWith('#admin')||h==='#')h=Router.cur||'#/';if(!h.startsWith('#/'))h='#/'+h.slice(1);return h.slice(2).split('?')[0].split('/').filter(Boolean).map(x=>{try{return decodeURIComponent(x)}catch(e){return x}})}
function navLabel(seg){const n=C.nav.find(x=>normHref(x.href)==='#/'+seg);return n?n.label:(PAGES[seg]||[seg])[0]}
function resolve(){
  const p=routeParts();
  if(!p.length)return {home:true,crumbs:[],title:''};
  const [a,b,c]=p;
  if(a==='checkout')return {html:rCheckout(),crumbs:[{l:navLabel('shop'),h:'#/shop'},{l:'Checkout'}],title:'Checkout',parent:'#/shop'};
  if(a==='order'&&b)return {html:rOrder(b),crumbs:[{l:navLabel('shop'),h:'#/shop'},{l:'Order '+b}],title:'Order '+b,parent:'#/shop'};
  if(a==='shop'){
    const SC={l:navLabel('shop'),h:'#/shop'};
    if(!b)return {html:rShop(),crumbs:[{l:navLabel('shop')}],title:navLabel('shop')};
    if(b==='all')return {html:rStore(''),crumbs:[SC,{l:'All products'}],title:'All products',parent:'#/shop'};
    const cat=C.shop.items.find(x=>x.id===b);if(!cat)return {html:rNotFound(),crumbs:[SC,{l:'Not found'}],title:'Not found'};
    if(cat.noCart&&!c)return {html:rCategory(cat),crumbs:[SC,{l:cat.title}],title:cat.title,parent:'#/shop'};
    if(!c)return {html:rStore(cat.id),crumbs:[SC,{l:cat.title}],title:cat.title,parent:'#/shop'};
    const prod=(cat.products||[]).find(x=>pid(x)===c);if(!prod)return {html:rStore(cat.id),crumbs:[SC,{l:cat.title}],title:cat.title,parent:'#/shop'};
    if(!canBuy(cat,prod))return {html:rProduct(cat,prod),crumbs:[SC,{l:cat.title,h:catHref(cat)},{l:prod.name}],title:prod.name,parent:catHref(cat)};
    return {html:rStore(cat.id,cartKey(cat,prod)),crumbs:[SC,{l:cat.title}],title:prod.name,parent:'#/shop'};
  }
  if(PAGES[a]&&!b)return {html:PAGES[a][1](),crumbs:[{l:navLabel(a)}],title:navLabel(a)};
  return {html:rNotFound(),crumbs:[{l:'Not found'}],title:'Not found'};
}
const Router={cur:'#/',stack:ls.json('__never__',null)||JSON.parse(sessionStorage.getItem('fsn_stack')||'[]'),pos:{},pending:null,back:false};
function pageTitle(){const r=Router.res;return tok(r&&r.title?`${r.title} | ${C.brand.name}`:(C.meta.title||C.brand.name))}
function crumbsHTML(r){
  const parent=r.parent||'#/';
  const [p0,p1]=routeParts(),cat=p0==='shop'&&p1?C.shop.items.find(x=>x.id===p1):null,nv=C.nav.find(x=>normHref(x.href)==='#/'+p0);
  const ak=cat?cat.art:p0==='checkout'?'giftbag':p0==='order'?'parcel':p1==='all'?'store':(nv&&nv.art)||(PAGES[p0]&&PAGES[p0][2])||'info',col=cat?cat.color:'var(--red)';
  return `<div class="crumbs-bar"><div class="wrap crumbs-in"><button class="back-btn" type="button" data-back="${esc(parent)}" aria-label="Go back">${icon('left')}<span>Back</span></button><span class="pg-badge" style="--c:${esc(col)}" aria-hidden="true"><span class="pg-cube"><span class="pg-face">${art(ak)}</span><span class="pg-side"></span></span><span class="pg-shadow"></span></span><nav aria-label="Breadcrumb"><ol class="crumbs"><li><a href="#/">${icon('home')}<span>Home</span></a></li>${r.crumbs.map((c,i)=>`<li>${icon('right')}${c.h&&i<r.crumbs.length-1?`<a href="${esc(c.h)}">${esc(c.l)}</a>`:`<span aria-current="page">${esc(c.l)}</span>`}</li>`).join('')}</ol></nav></div></div>`;
}


function renderFooter(){
  const f=C.footer,c=C.contact,b=C.brand,net=(f.social||[]).filter(s=>s.url),s=c.schedule||[];
  const same=s.length&&s.every(d=>!d.closed&&d.open===s[0].open&&d.close===s[0].close);
  $('#footer').innerHTML=`<div class="wrap"><div class="f-grid">
   <div class="f-brand"><a class="brand" href="#/">${brandHTML()}</a><p>${esc(f.text)}</p>${net.length?`<div class="socials">${net.map(x=>`<a href="${esc(x.url)}" target="_blank" rel="noopener" aria-label="${esc(x.network)}">${icon(x.network)}</a>`).join('')}</div>`:''}</div>
   <div><h4>Explore</h4><ul>${navItems().slice(0,7).map(n=>`<li><a ${linkAttrs(n.href)}>${esc(n.label)}</a></li>`).join('')}</ul></div>
   <div><h4>Shop</h4><ul>${C.shop.items.slice(0,7).map(i=>`<li><a href="${esc(catHref(i))}">${esc(i.title)}</a></li>`).join('')}</ul></div>
   <div class="f-contact-col"><h4>Visit</h4><ul class="f-contact"><li>${icon('pin')}<span>${esc(c.address)}</span></li><li>${icon('call')}<a href="tel:${esc(telOf(c.phone))}">${esc(c.phone)}</a></li><li>${icon('mail')}<a href="mailto:${esc(c.email)}">${esc(c.email)}</a></li><li>${icon('clock')}<a href="#/hours">${same?`Open 7 days, ${fmtTime(s[0].open)} – ${fmtTime(s[0].close)}`:'See opening hours'}</a></li></ul></div>
  </div>
  <p class="resp">${esc(C.lotto.warning)}</p>
  <div class="f-giant" aria-hidden="true">${esc(b.logoLine1)}</div>
  <div class="f-bottom"><span>${esc(String(f.copyright).replace('{year}',new Date().getFullYear()))}</span><span style="display:flex;gap:8px;flex-wrap:wrap"><button type="button" data-theme-toggle>${icon('palette')} Theme</button><button type="button" id="staff-login">${icon('user')} Staff login</button></span></div></div>`;
}

/* ---------------- interactions ---------------- */
let io;
function initReveal(){
  if(io) io.disconnect();
  if(reduceMotion||!('IntersectionObserver' in window)){$$('.rv').forEach(e=>e.classList.add('in'));const w=$('#week');if(w){w.classList.add('in');$$('[data-w]',w).forEach(i=>i.style.width=i.dataset.w+'%')}return}
  io=new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting){e.target.classList.add('in');if(e.target.id==='week')$$('[data-w]',e.target).forEach(i=>i.style.width=i.dataset.w+'%');io.unobserve(e.target)}}),{threshold:.12,rootMargin:'0px 0px -40px 0px'});
  $$('.rv,#week').forEach(e=>io.observe(e));
}
function initTilt(){
  return;
  $$('.tcard').forEach(card=>{
    card.addEventListener('pointermove',e=>{const r=card.getBoundingClientRect(),x=(e.clientX-r.left)/r.width,y=(e.clientY-r.top)/r.height;card.style.transform=`perspective(900px) rotateY(${(x-.5)*14}deg) rotateX(${(.5-y)*12}deg) translateY(-6px)`;card.style.setProperty('--gx',x*100+'%');card.style.setProperty('--gy',y*100+'%')});
    card.addEventListener('pointerleave',()=>{card.style.transform=''});
  });
}
function initGames(){
  $$('.gcard').forEach(g=>{const t=()=>{g.classList.toggle('flip');g.setAttribute('aria-pressed',g.classList.contains('flip'))};
    g.addEventListener('click',t);g.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();t()}});
    if(false){const art=$('.g-art img',g);g.addEventListener('pointermove',e=>{if(g.classList.contains('flip'))return;const r=g.getBoundingClientRect(),x=(e.clientX-r.left)/r.width-.5,y=(e.clientY-r.top)/r.height-.5;$('.gcard-in',g).style.transform=`rotateY(${x*16}deg) rotateX(${-y*12}deg)`});g.addEventListener('pointerleave',()=>{$('.gcard-in',g).style.transform=''});g.addEventListener('click',()=>{$('.gcard-in',g).style.transform=''})}
  });
}
function initCans(){
  const N=22,r=48,w=2*Math.PI*r/N+1.2;
  $$('[data-can]').forEach(el=>{
    const c=(C.drinks.cans||[])[+el.dataset.can]; if(!c) return;
    const cv=document.createElement('canvas'),W=Math.round(2*Math.PI*r*2),H=380;cv.width=W;cv.height=H;
    const x=cv.getContext('2d'),g=x.createLinearGradient(0,0,0,H);g.addColorStop(0,'#cfcfcf');g.addColorStop(.06,c.color);g.addColorStop(.94,c.color);g.addColorStop(1,'#bdbdbd');
    x.fillStyle=g;x.fillRect(0,0,W,H);x.fillStyle='rgba(255,255,255,.18)';for(let i=0;i<W;i+=W/3){x.beginPath();x.ellipse(i+80,H*.72,110,26,-.3,0,7);x.fill()}
    x.save();x.translate(W*.25,H/2);x.rotate(-Math.PI/2);x.fillStyle='#fff';x.font=`800 ${Math.min(64,1800/(c.label.length*3+8))}px "Bricolage Grotesque",Arial Black,sans-serif`;x.textAlign='center';x.textBaseline='middle';x.fillText(c.label,0,0);x.restore();
    x.save();x.translate(W*.75,H/2);x.rotate(-Math.PI/2);x.fillStyle=C.brand.accent;x.font='800 34px "Bricolage Grotesque",Arial Black,sans-serif';x.textAlign='center';x.textBaseline='middle';x.fillText(C.brand.initials+' · COLD',0,0);x.restore();
    const url=cv.toDataURL('image/jpeg',.85);let h='';
    for(let i=0;i<N;i++) h+=`<div class="sl" style="width:${w}px;margin-left:${-w/2}px;transform:rotateY(${i*360/N}deg) translateZ(${r}px);background:url(${url}) ${-i*(W/N)/2}px 0/${W/2}px 100%;filter:brightness(${.75+.35*Math.cos(i*2*Math.PI/N)})"></div>`;
    h+=`<div class="lid" style="top:-48px;transform:rotateX(90deg)"></div><div class="lid" style="bottom:-48px;transform:rotateX(-90deg);filter:brightness(.7)"></div>`;
    $('.can',el).innerHTML=h;
  });
}
function initScratch(){
  const wrap=$('#scratch'); if(!wrap) return; const cv=$('canvas',wrap),x=cv.getContext('2d');
  const r=wrap.getBoundingClientRect(),dpr=devicePixelRatio||1;cv.width=Math.max(1,r.width*dpr);cv.height=Math.max(1,r.height*dpr);
  const g=x.createLinearGradient(0,0,cv.width,cv.height);g.addColorStop(0,'#bdbdbd');g.addColorStop(.45,'#efefef');g.addColorStop(.55,'#a8a8a8');g.addColorStop(1,'#d6d6d6');
  x.fillStyle=g;x.fillRect(0,0,cv.width,cv.height);x.fillStyle='rgba(0,0,0,.35)';x.font=`800 ${cv.width/14}px "Bricolage Grotesque",Arial Black,sans-serif`;x.textAlign='center';x.textBaseline='middle';x.fillText('SCRATCH HERE',cv.width/2,cv.height/2);
  for(let i=0;i<120;i++){x.fillStyle=`rgba(255,255,255,${Math.random()*.4})`;x.fillRect(Math.random()*cv.width,Math.random()*cv.height,2,2)}
  let down=false,last=null,done=false;
  const pt=e=>{const b=cv.getBoundingClientRect();return{x:(e.clientX-b.left)*dpr,y:(e.clientY-b.top)*dpr}};
  const draw=p=>{x.globalCompositeOperation='destination-out';x.lineWidth=34*dpr;x.lineCap='round';x.beginPath();x.moveTo((last||p).x,(last||p).y);x.lineTo(p.x,p.y);x.stroke();last=p};
  cv.addEventListener('pointerdown',e=>{down=true;last=null;cv.setPointerCapture(e.pointerId);draw(pt(e))});
  cv.addEventListener('pointermove',e=>{if(down)draw(pt(e))});
  const up=()=>{down=false;last=null;if(done)return;const d=x.getImageData(0,0,cv.width,cv.height).data;let c=0;for(let i=3;i<d.length;i+=64)if(d[i]===0)c++;if(c/(d.length/64)>.45){done=true;cv.style.transition='opacity .6s';cv.style.opacity=0;setTimeout(()=>{cv.style.pointerEvents='none'},600)}};
  cv.addEventListener('pointerup',up);cv.addEventListener('pointercancel',up);
}
function initLucky(){const b=$('#lucky');if(!b)return;b.addEventListener('click',()=>{const s=new Set();while(s.size<6)s.add(1+Math.floor(Math.random()*45));const nums=[...s].sort((a,b)=>a-b);$$('#balls .ball').forEach((el,i)=>{el.classList.remove('roll');void el.offsetWidth;el.style.animationDelay=(i*.08)+'s';el.classList.add('roll');$('span',el).textContent=nums[i]})})}
function openLightbox(i){const it=C.gallery.items[i];if(!it)return;const lb=$('#lightbox');$('img',lb).src=src(it.img);$('img',lb).alt=it.caption;$('p',lb).textContent=it.caption;lb.classList.add('open');document.body.classList.add('lock');$('button',lb).focus()}
function closeLightbox(){$('#lightbox').classList.remove('open');if(!document.body.classList.contains('sb-open'))document.body.classList.remove('lock')}
function initCounters(){$$('[data-count]').forEach(el=>{const m=el.dataset.count.match(/^(\d+)(.*)$/);if(!m||reduceMotion)return;const to=+m[1],suf=m[2],from=to>1900&&to<2100?to-40:0;el.textContent=from+suf;const ob=new IntersectionObserver(es=>{if(!es[0].isIntersecting)return;ob.disconnect();const t0=performance.now();const f=t=>{const p=Math.min(1,(t-t0)/1600),e=1-Math.pow(1-p,3);el.textContent=Math.round(from+(to-from)*e)+suf;if(p<1)requestAnimationFrame(f)};requestAnimationFrame(f)},{threshold:.6});ob.observe(el)})}
function initForm(){const f=$('#cform');if(!f)return;f.addEventListener('submit',e=>{e.preventDefault();const d=Object.fromEntries(new FormData(f));if(!d.name||!d.message||!/^\S+@\S+\.\S+$/.test(d.email||'')){toast('Please add your name, a valid email and a message.');return}location.href=`mailto:${C.contact.email}?subject=${encodeURIComponent(d.subject||'Website enquiry')}&body=${encodeURIComponent(`${d.message}\n\n— ${d.name}\n${d.email}`)}`;toast('Opening your email app…');f.reset()})}
function initScrollSpy(){
  const links=$$('[data-nav]');const ids=[...new Set(links.map(a=>a.getAttribute('href')).filter(h=>h&&h.startsWith('#')))];
  if(window.__spy)window.__spy.disconnect();
  window.__spy=new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting)links.forEach(a=>a.classList.toggle('active',a.getAttribute('href')==='#'+e.target.id))}),{rootMargin:'-45% 0px -50% 0px'});
  ids.forEach(h=>{const s=document.getElementById(h.slice(1));if(s)window.__spy.observe(s)});
}
function tickClock(){
  tickCountdown();
  const n=sydParts();
  $$('[data-clock]').forEach(el=>{const h=n.h%12||12;el.textContent=`${h}:${pad2(n.mi)} ${n.h>=12?'pm':'am'}`});
  $$('.clock .face').forEach(f=>{$('.ck-h',f).style.transform=`rotate(${(n.h%12)*30+n.mi/2}deg)`;$('.ck-m',f).style.transform=`rotate(${n.mi*6}deg)`;$('.ck-s',f).style.transform=`rotate(${n.s*6}deg)`});
}
function refreshStatus(){const s=openStatus();$$('[data-status]').forEach(el=>el.innerHTML=`<i class="dot ${s.open?'':'closed'}"></i>${esc(s.text)}`);$$('[data-status-text]').forEach(el=>el.textContent=s.text);$$('.ring-prog').forEach(el=>el.style.setProperty('--p',todayProgress()))}

/* ---------------- search palette ---------------- */
const Search={
  idx:[],sel:0,res:[],
  build(){
    const I=[],add=(g,title,sub,ico,href,el,kw='')=>I.push({g,title,sub:sub||'',ico,href,el,kw:(title+' '+(sub||'')+' '+kw).toLowerCase()});
    navItems().forEach(n=>add('Pages',n.label,n.desc||'Open page',n.icon||'star',normHref(n.href)));
    add('Pages','All products','Shop online — search, filter & add to cart','bag','#/shop/all',null,'shop online buy order cart');add('Pages','Checkout','Your cart & checkout','lock','#/checkout',null,'cart basket pay order');
    C.shop.items.forEach(c=>{add('Aisles',c.title,c.desc,c.icon,catHref(c),null,'shop aisle category');(c.products||[]).forEach(p=>add('Products',p.name,`${c.title} · ${canBuy(c,p)?money(priceOf(p))+' · buy online':(p.price||'price in store')}`,c.icon,prodHref(c,p),null,(p.desc||'')+' '+c.title+' '+(p.tag||'')))});
    C.lotto.games.forEach((g,i)=>add('Lotto games',g.name,`${g.days}${g.tag?' · '+g.tag:''}`,'ticket','#/lotto','#game-'+i,g.how+' lotto lottery'));
    C.services.items.forEach((s,i)=>add('Services',s.title,s.text,s.icon,'#/services','#svc-'+i,(s.points||[]).join(' ')));
    (C.drinks.chips||[]).forEach(c=>add('Drinks',c,'In our fridges','drink',chipHref(c,C.drinks.aisle||'cold-drinks-and-ice-cream')));
    (C.parcels.points||[]).forEach(p=>add('Parcels',p,'Parcel services','box','#/parcels',null,'post postage'));
    (C.wholesale.points||[]).forEach(p=>add('Wholesale',p,'Bulk supply for businesses','truck','#/wholesale'));
    (C.news.items||[]).forEach((p,i)=>add('News',p.title,p.text,'news','#/news','#post-'+i));
    add('Visit','Opening hours',todayText(),'clock','#/hours',null,'open close time trading');
    add('Visit','Address',C.contact.address,'pin','#/contact',null,'location map directions');
    add('Visit','Call '+C.contact.phone,'Phone the store','call','tel:'+telOf(C.contact.phone),null,'phone');
    add('Visit','Email us',C.contact.email,'mail','mailto:'+C.contact.email);
    const sec=(href,o,ico)=>{if(o&&o.title)add('Pages',o.title,o.eyebrow||'',ico,href,null,(o.text||'')+' '+(o.subtitle||''))};
    sec('#/',{title:String(C.hero.title).replace('|',' '),eyebrow:'Home',text:C.hero.subtitle},'home');
    sec('#/shop',C.shop,'cart');sec('#/lotto',C.lotto,'ticket');sec('#/drinks',C.drinks,'drink');sec('#/parcels',C.parcels,'box');sec('#/services',C.services,'card');sec('#/wholesale',C.wholesale,'truck');sec('#/gallery',C.gallery,'image');sec('#/about',C.about,'info');sec('#/news',C.news,'news');sec('#/hours',C.hours,'clock');sec('#/contact',C.contact,'pin');
    const E=C.essentials||{items:[]};E.items.forEach(e=>add('Everyday essentials',e.title,e.text,e.icon||'star',normHref(e.link||'#/shop')));
    C.services.items.forEach((s,i)=>(s.points||[]).forEach(p=>add('Services',p,s.title,s.icon,'#/services','#svc-'+i)));
    (C.parcels.steps||[]).forEach(s=>add('Parcels',s.title,s.text,'box','#/parcels'));
    (C.gallery.items||[]).forEach(g=>add('Gallery',g.caption,'Photo in our gallery','image','#/gallery'));
    String(C.lotto.international||'').split('·').map(x=>x.trim()).filter(Boolean).forEach(x=>add('Lotto games',x,'International entries at the counter','globe','#/lotto',null,'international lottery'));
    add('Lotto games',C.lotto.scratchTitle||'Scratch-Its',(C.lotto.scratchPrices||[]).join(' · '),'ticket','#/lotto',null,'scratchies instant');
    add('Lotto games','Syndicates',C.lotto.syndicateText||'','ticket','#/lotto',null,'syndicate share');
    add('Lotto games','Gamble responsibly',C.lotto.warning||'','shield','#/lotto',null,'gambling help 18+');
    const A=C.about;(A.values||[]).forEach(v=>add('About us',v.title,v.text,v.icon||'star','#/about'));(A.offer||[]).forEach(o=>add('About us',o,A.offerTitle||'What we offer','check','#/about'));
    String(A.text||'').split(/\n\s*\n/).forEach(p=>add('About us',p.slice(0,60)+(p.length>60?'…':''),'Our story','info','#/about',null,p));
    if(A.sisterShow)add('About us',A.sisterTitle,A.sisterText,'printer',A.sisterLink||'#/about');
    (C.hours.special||[]).forEach(s=>add('Visit',s.label,`${fmtDate(s.date)} · ${s.closed?'Closed':fmtTime(s.open)+' – '+fmtTime(s.close)}`,'calendar','#/hours',null,'holiday hours'));
    if(C.contact.frontNote)add('Visit','Front entrance',C.contact.frontNote,'pin','#/contact');
    if(C.contact.rear)add('Visit','Rear entrance',C.contact.rear,'pin','#/contact');
    (C.footer.social||[]).filter(s=>s.url).forEach(s=>add('Visit',s.network[0].toUpperCase()+s.network.slice(1),'Follow us','globe',s.url));
    const seen=new Set();this.idx=I.filter(x=>{const k=x.g+'|'+x.title+'|'+x.href;if(seen.has(k))return false;seen.add(k);return true});
  },
  open(){
    this.build();const el=$('#search');
    el.innerHTML=`<div class="sp"><div class="sp-in">${icon('search')}<input type="search" placeholder="Search products, lotto games, hours…" aria-label="Search" autocomplete="off"><button type="button">Esc</button></div><div class="sp-res" role="listbox"></div><div class="sp-foot"><span>↑↓ to move</span><span>Enter to open</span><span>Esc to close</span></div></div>`;
    el.classList.add('open');document.body.classList.add('lock');
    const inp=$('input',el);inp.addEventListener('input',()=>{this.sel=0;this.render(inp.value)});
    inp.addEventListener('keydown',e=>{if(e.key==='ArrowDown'){e.preventDefault();this.move(1)}else if(e.key==='ArrowUp'){e.preventDefault();this.move(-1)}else if(e.key==='Enter'){e.preventDefault();this.go(this.res[this.sel])}});
    $('.sp-in button',el).onclick=()=>this.close();
    el.onclick=e=>{if(e.target===el)this.close()};
    this.sel=0;this.render('');inp.focus();setTimeout(()=>inp.focus(),30);
  },
  close(){const el=$('#search');el.classList.remove('open');el.innerHTML='';if(!document.body.classList.contains('sb-open'))document.body.classList.remove('lock')},
  render(q){
    q=q.trim().toLowerCase();const box=$('#search .sp-res');
    let r;if(!q){r=this.idx.filter(x=>x.g==='Pages').slice(0,12)}
    else{const words=q.split(/\s+/);r=this.idx.map(x=>{let s=0;for(const w of words){const i=x.kw.indexOf(w);if(i<0)return null;s+=x.title.toLowerCase().startsWith(w)?3:x.title.toLowerCase().includes(w)?2:1}return{...x,s}}).filter(Boolean).sort((a,b)=>b.s-a.s).slice(0,30)}
    this.res=r;
    if(!r.length){box.innerHTML=`<div class="sp-empty">No results for “${esc(q)}”.<br><small>Try “lotto”, “stationery”, “parcels” or call us — we can probably help.</small></div>`;return}
    const hl=t=>{if(!q)return esc(t);const w=q.split(/\s+/)[0];const i=t.toLowerCase().indexOf(w);return i<0?esc(t):esc(t.slice(0,i))+'<mark>'+esc(t.slice(i,i+w.length))+'</mark>'+esc(t.slice(i+w.length))};
    let g='',h='';r.forEach((x,i)=>{if(x.g!==g){g=x.g;h+=`<div class="sp-grp">${esc(q?g:'Quick links')}</div>`}h+=`<div class="sp-item ${i===this.sel?'on':''}" data-i="${i}" role="option"><span class="si">${icon(x.ico)}</span><div><b>${hl(x.title)}</b><small>${esc(x.sub)}</small></div>${icon('arrow')}</div>`});
    box.innerHTML=h;$$('.sp-item',box).forEach(el=>{el.onclick=()=>this.go(r[+el.dataset.i]);el.onmousemove=()=>{if(this.sel!==+el.dataset.i){this.sel=+el.dataset.i;$$('.sp-item',box).forEach(z=>z.classList.toggle('on',z===el))}}});
  },
  move(d){if(!this.res.length)return;this.sel=(this.sel+d+this.res.length)%this.res.length;const items=$$('#search .sp-item');items.forEach((z,i)=>z.classList.toggle('on',i===this.sel));items[this.sel]&&items[this.sel].scrollIntoView({block:'nearest'})},
  go(x){if(!x)return;this.close();if(!x.href.startsWith('#')){location.href=x.href;return}
    if(normHref(location.hash||'#/')===x.href){if(x.el){const t=document.querySelector(x.el);if(t){t.classList.add('in');t.scrollIntoView({behavior:reduceMotion?'auto':'smooth',block:'center'});t.classList.remove('flash');void t.offsetWidth;t.classList.add('flash')}}else scrollTo({top:0,behavior:'smooth'});return}
    Router.pending=x.el;location.hash=x.href}
};

/* ---------------- 3D hero (Three.js) ---------------- */
let hero3d=null;
function initHero3D(){
  const host=$('#home .hero-3d');if(!host)return;
  if(C.hero.show3d===false||reduceMotion||!window.THREE){$('#home').classList.add('no3d');return}
  if(hero3d){host.appendChild(hero3d.canvas);hero3d.tint();hero3d.resize();return}
  try{hero3d=buildHero3D();host.appendChild(hero3d.canvas);hero3d.resize()}catch(e){console.warn('3D unavailable',e);$('#home').classList.add('no3d')}
}
function buildHero3D(){
  const T=THREE,canvas=document.createElement('canvas');
  const renderer=new T.WebGLRenderer({canvas,alpha:true,antialias:true,powerPreference:'low-power'});renderer.setPixelRatio(Math.min(devicePixelRatio,1.75));
  const scene=new T.Scene(),cam=new T.PerspectiveCamera(38,1,.1,100);cam.position.set(0,0,16);
  scene.add(new T.AmbientLight(0xffffff,.65));const dl=new T.DirectionalLight(0xffffff,.9);dl.position.set(5,8,10);scene.add(dl);
  const pl=new T.PointLight(0xff4433,1.2,40);pl.position.set(-6,-4,8);scene.add(pl);const pl2=new T.PointLight(0xffcc33,.9,40);pl2.position.set(8,5,6);scene.add(pl2);
  const tex=(w,h,fn)=>{const c=document.createElement('canvas');c.width=w;c.height=h;fn(c.getContext('2d'),w,h);const t=new T.CanvasTexture(c);t.anisotropy=4;return t};
  const F='"Bricolage Grotesque",Arial Black,sans-serif',group=new T.Group();scene.add(group);const objs=[],tintables=[];
  const ticket=(price,col)=>{const front=tex(256,384,(x,w,h)=>{x.fillStyle=col;x.fillRect(0,0,w,h);const g=x.createLinearGradient(0,0,w,h);g.addColorStop(0,'rgba(255,255,255,.15)');g.addColorStop(1,'rgba(0,0,0,.35)');x.fillStyle=g;x.fillRect(0,0,w,h);
      x.strokeStyle='rgba(255,255,255,.12)';x.lineWidth=10;for(let i=-h;i<w+h;i+=34){x.beginPath();x.moveTo(i,0);x.lineTo(i+h,h);x.stroke()}
      x.fillStyle='#fff';x.font=`800 30px ${F}`;x.fillText('SCRATCH',22,50);x.font=`800 96px ${F}`;x.fillText(price,22,150);
      const s=x.createLinearGradient(0,190,w,330);s.addColorStop(0,'#bbb');s.addColorStop(.5,'#f2f2f2');s.addColorStop(1,'#999');x.fillStyle=s;x.fillRect(22,190,w-44,130);
      x.fillStyle='rgba(0,0,0,.3)';x.font=`800 24px ${F}`;x.fillText('★ ★ ★',w/2-48,265);x.fillStyle='#fff';x.font=`700 18px ${F}`;x.fillText('INSTANT WIN',22,360)});
    const side=new T.MeshStandardMaterial({color:col,roughness:.5});
    return new T.Mesh(new T.BoxGeometry(2,3,.05),[side,side,side,side,new T.MeshStandardMaterial({map:front,roughness:.45}),new T.MeshStandardMaterial({color:0xf1ede6,roughness:.8})])};
  const ball=(n,col)=>new T.Mesh(new T.SphereGeometry(.62,40,28),new T.MeshStandardMaterial({map:tex(512,256,(x,w,h)=>{x.fillStyle=col;x.fillRect(0,0,w,h);[w*.25,w*.75].forEach(cx=>{x.fillStyle='#fff';x.beginPath();x.ellipse(cx,h/2,44,62,0,0,7);x.fill();x.fillStyle='#141210';x.font=`800 58px ${F}`;x.textAlign='center';x.textBaseline='middle';x.fillText(n,cx,h/2+3)})}),roughness:.25,metalness:.05}));
  const can=(col,label)=>{const t=tex(512,256,(x,w,h)=>{x.fillStyle=col;x.fillRect(0,0,w,h);x.fillStyle='rgba(255,255,255,.2)';x.fillRect(0,h*.68,w,14);x.fillStyle='#fff';x.font=`800 54px ${F}`;x.textAlign='center';x.textBaseline='middle';x.fillText(label,w*.25,h/2);x.fillText(label,w*.75,h/2)});const metal=new T.MeshStandardMaterial({color:0xd9d9d9,metalness:.85,roughness:.25});return new T.Mesh(new T.CylinderGeometry(.62,.62,1.9,40),[new T.MeshStandardMaterial({map:t,metalness:.35,roughness:.3}),metal,metal])};
  const paper=()=>new T.Mesh(new T.BoxGeometry(2.5,3.3,.06),new T.MeshStandardMaterial({map:tex(320,420,(x,w,h)=>{x.fillStyle='#f6f2ea';x.fillRect(0,0,w,h);x.fillStyle='#141210';x.font=`800 40px ${F}`;x.textAlign='center';x.fillText('THE DAILY',w/2,52);x.fillRect(16,64,w-32,4);x.fillStyle=C.brand.primary;x.fillRect(16,82,150,110);x.fillStyle='#bbb';for(let y=86;y<190;y+=14)x.fillRect(178,y,w-196,7);for(let y=210;y<h-20;y+=14)x.fillRect(16,y,(y%3?w-32:w-90),7)}),roughness:.9}));
  const parcel=()=>new T.Mesh(new T.BoxGeometry(1.7,1.2,1.2),new T.MeshStandardMaterial({map:tex(256,256,(x,w,h)=>{x.fillStyle='#c99556';x.fillRect(0,0,w,h);x.fillStyle='rgba(240,220,170,.85)';x.fillRect(w*.42,0,w*.16,h)}),roughness:.85}));
  const V=themeVars(themeId()),B={primary:V['--red'],accent:V['--accent']};
  [[ticket('$5',B.primary),[4.6,1.8,0]],[ticket('$10','#2a6df4'),[7.2,-1.2,-2]],[ticket('$20',B.accent),[2.8,-2.6,1]],
   [ball(7,B.accent),[1.8,2.9,2]],[ball(23,'#1f9d55'),[6.4,3.2,-1]],[ball(42,B.primary),[8.4,1.1,-3]],[ball(14,'#a855f7'),[3.6,-.2,3]],
   [can(B.primary,'COLD'),[5.6,-3.6,0]],[can('#1f9d55','FIZZ'),[9.4,-2.4,-4]],
   [paper(),[-10,4.2,-9]],[parcel(),[-9.5,-5,-6]],[ticket('$2','#0f766e'),[11,4.6,-9]],[ball(31,'#f97316'),[.6,4.6,-6]]
  ].forEach(([m,p])=>{m.userData={base:new T.Vector3(...p),ph:Math.random()*6.28,rs:new T.Vector3((Math.random()-.5)*.6,(Math.random()-.5)*.9,(Math.random()-.5)*.4),fs:.6+Math.random()*.6};m.rotation.set(Math.random()*.6-.3,Math.random()*1.2-.6,Math.random()*.5-.25);group.add(m);objs.push(m)});
  const torus=new T.Mesh(new T.TorusGeometry(4.2,.05,12,120),new T.MeshBasicMaterial({color:B.accent,transparent:true,opacity:.35}));torus.position.set(5,0,-3);torus.rotation.x=1.2;group.add(torus);tintables.push(['accent',torus.material]);
  let mx=0,my=0,tx=0,ty=0,running=true,alive=true;const t0=performance.now();
  addEventListener('pointermove',e=>{tx=e.clientX/innerWidth-.5;ty=e.clientY/innerHeight-.5},{passive:true});
  document.addEventListener('visibilitychange',()=>{running=!document.hidden});
  const resize=()=>{const p=canvas.parentElement;if(!p)return;const w=p.clientWidth,h=p.clientHeight;if(!w||!h)return;renderer.setSize(w,h,false);cam.aspect=w/h;cam.updateProjectionMatrix();
    const mobile=w<760;group.position.set(mobile?-5.4:0,mobile?-.4:0,0);group.scale.setScalar(mobile?.95:(w<1100?.85:1));objs.forEach((o,i)=>{o.visible=!(mobile&&i>=9)})};
  addEventListener('resize',resize);
  const loop=t=>{if(!alive)return;requestAnimationFrame(loop);if(!running||!canvas.isConnected)return;if(canvas.getBoundingClientRect().bottom<0)return;const s=(t-t0)/1000;
    mx+=(tx-mx)*.05;my+=(ty-my)*.05;group.rotation.y=mx*.35;group.rotation.x=my*.2;
    objs.forEach(o=>{const u=o.userData;o.position.set(u.base.x,u.base.y+Math.sin(s*u.fs+u.ph)*.35,u.base.z+Math.cos(s*u.fs*.7+u.ph)*.25);o.rotation.x+=u.rs.x*.01;o.rotation.y+=u.rs.y*.012;o.rotation.z+=u.rs.z*.006});
    torus.rotation.z=s*.15;cam.position.y=-Math.min(scrollY,800)*.004;renderer.render(scene,cam)};
  requestAnimationFrame(loop);
  return {canvas,resize,tint:()=>{},dispose:()=>{alive=false;removeEventListener('resize',resize);try{renderer.dispose();renderer.forceContextLoss()}catch(e){}canvas.remove()}};
}

function rebuildHero(){if(!hero3d)return;hero3d.dispose();hero3d=null;initHero3D()}
/* ---------------- render all ---------------- */
function renderMain(){
  if(hero3d&&hero3d.canvas.parentElement)hero3d.canvas.remove();
  const r=resolve();Router.res=r;
  const html=r.home?rHero()+C.sections.filter(s=>s.show!==false&&HOME_BLOCKS[s.id]).map(s=>HOME_BLOCKS[s.id][1]()).join(''):crumbsHTML(r)+r.html;
  const m=$('#main');m.innerHTML=html;m.classList.remove('pg-in');void m.offsetWidth;m.classList.add('pg-in');
  document.title=pageTitle();
}
function initPage(){
  initReveal();initTilt();initGames();initCans();initScratch();initLucky();initRing();initCounters();initForm();initCatTools();initMonthCal();initHero3D();tickClock();setActiveNav();
  $$('[data-back]').forEach(b=>b.onclick=()=>goBack(b.dataset.back));
  $$('.pcard,.tcard,.svc2,.ess,.tile,.dtile').forEach(card=>{const svgs=$$('svg.art-svg',card);if(!svgs.length)return;svgs.forEach(s=>{try{s.pauseAnimations();s.setCurrentTime(0)}catch(e){}});card.addEventListener('mouseenter',()=>svgs.forEach(s=>{try{s.unpauseAnimations()}catch(e){}}));card.addEventListener('mouseleave',()=>svgs.forEach(s=>{try{s.pauseAnimations()}catch(e){}}))});
  initGlance();initSpecials();initAllProducts();initStore();initCheckout();Cart.paint();
  {let pq=1;const v=$('[data-pqv]');$$('[data-pq]').forEach(b=>b.onclick=()=>{pq=Math.max(1,Math.min(99,pq+ +b.dataset.pq));v.textContent=pq});$$('[data-buy]').forEach(b=>b.onclick=()=>Cart.add(b.dataset.buy,pq,b));$$('[data-buynow]').forEach(b=>b.onclick=()=>{Cart.add(b.dataset.buynow,pq,null);location.hash='#/checkout'})}
  $$('[data-sent]').forEach(a=>a.addEventListener('click',()=>{const l=ls.json(LS_ORDERS,[]),o=l.find(x=>x.id===a.dataset.sent);if(o){o.sent=true;ls.set(LS_ORDERS,JSON.stringify(l))}}));
  $$('[data-focus]').forEach(a=>a.addEventListener('click',()=>{Router.pending=a.dataset.focus}));
  $$('[data-quick-add]').forEach(b=>b.onclick=()=>Admin.quickAdd(b.dataset.quickAdd));
  $$('[data-quick-edit]').forEach(b=>b.onclick=()=>Admin.quickEdit(b.dataset.quickEdit,b.dataset.prod));
}
function renderPage(){gen++;renderMain();initPage()}
function renderAll(){
  gen++;applyTheme();applyColours();renderAnnounce();renderSidebar();renderHeader();renderMain();renderFooter();initPage();
  $('#staff-login').onclick=()=>Admin.open();
  $$('[data-theme-toggle]').forEach(b=>b.onclick=toggleTheme);
}
function setActiveNav(){
  const full=normHref(location.hash||'#/').split('?')[0];$$('[data-nav-sub]').forEach(a=>a.classList.toggle('active',full===a.getAttribute('href')||full.startsWith(a.getAttribute('href')+'/')));
  const seg='#/'+(routeParts()[0]||'');
  $$('[data-nav]').forEach(a=>{const h=normHref(a.getAttribute('href'));a.classList.toggle('active',h==='#/'?seg==='#/':h===seg);if(a.classList.contains('active'))a.setAttribute('aria-current','page');else a.removeAttribute('aria-current')});
}
function initCatTools(){
  const g=$('#prod-grid');if(!g)return;const inp=$('.cat-search input'),sel=$('.cat-tools select'),cards=$$('.pcard',g),none=$('#prod-none');
  const apply=()=>{const q=inp.value.trim().toLowerCase();let n=0;cards.forEach(c=>{const ok=!q||c.dataset.name.includes(q);c.hidden=!ok;if(ok){n++;c.classList.add('in')}});none.hidden=!!n;
    const sorted=[...cards];if(sel.value)sorted.sort((a,b)=>$('b',a).textContent.localeCompare($('b',b).textContent)*(sel.value==='az'?1:-1));sorted.forEach(c=>g.appendChild(c))};
  inp.oninput=apply;sel.onchange=apply;
  const qm=(location.hash.split('?')[1]||'').match(/(?:^|&)q=([^&]*)/);if(qm){inp.value=decodeURIComponent(qm[1]).replace(/s$/i,'');apply()}
}
function onRoute(){
  let h=location.hash||'#/';
  if(h.startsWith('#admin')){const t=h.split('/')[1];if(Admin.root&&$('.adm-drawer',Admin.root)){if(t&&t!==Admin.tab)Admin.go(t)}else Admin.open(t);return}
  if(Admin.root&&$('.adm-drawer',Admin.root)){Router.cur=h;Admin.close(true);return}
  try{sessionStorage.setItem('fsn_front',h)}catch(e){}
  if(h==='#'){h='#/'}
  if(!h.startsWith('#/')){history.replaceState(null,'',normHref(h));h=normHref(h)}
  Router.pos[Router.cur]=scrollY;
  const st=Router.stack,back=st.length>1&&st[st.length-2]===h;
  if(back)st.pop();else if(st[st.length-1]!==h)st.push(h);
  sessionStorage.setItem('fsn_stack',JSON.stringify(st.slice(-50)));
  Router.cur=h;renderPage();
  if(Router.pending){const el=document.querySelector(Router.pending);Router.pending=null;if(el){el.classList.add('in');setTimeout(()=>{el.scrollIntoView({behavior:reduceMotion?'auto':'smooth',block:'center'});el.classList.remove('flash');void el.offsetWidth;el.classList.add('flash')},120)}return}
  scrollTo({top:back&&Router.pos[h]?Router.pos[h]:0,behavior:'instant'});
}
function goBack(parent){if(Router.stack.length>1)history.back();else location.hash=parent||'#/'}

/* ---------------- global UI ---------------- */
function toast(m,ms=2600){const t=$('#toast');t.textContent=m;t.classList.add('show');clearTimeout(t._t);t._t=setTimeout(()=>t.classList.remove('show'),ms)}
function setSidebar(open){document.body.classList.toggle('sb-open',open);document.body.classList.toggle('lock',open);const b=$('.burger');b.setAttribute('aria-expanded',open);b.setAttribute('aria-label',open?'Close menu':'Open menu')}
function bindGlobal(){
  if(ls.get(LS_SB)==='1')document.body.classList.add('sb-mini');
  $('.burger').addEventListener('click',()=>setSidebar(!document.body.classList.contains('sb-open')));
  $('#sb-overlay').addEventListener('click',()=>setSidebar(false));
  $('#sidebar').addEventListener('click',e=>{if(e.target.closest('a')&&innerWidth<=1100)setSidebar(false)});
  $$('.search-trigger,.search-mini').forEach(b=>b.addEventListener('click',()=>Search.open()));
  $('.theme-btn').addEventListener('click',e=>openThemePicker(e.currentTarget));
  $('.gear-btn').addEventListener('click',()=>Admin.open());
  $('.cart-btn').addEventListener('click',()=>Cart.open());$('#cart-ov').addEventListener('click',()=>Cart.close());
  document.addEventListener('click',e=>{const b=e.target.closest('[data-add]');if(b&&!b.closest('#admin-root')){e.preventDefault();e.stopPropagation();Cart.add(b.dataset.add,1,b);return}const q=e.target.closest('[data-sq]');if(q){e.preventDefault();e.stopPropagation();Cart.set(q.dataset.sq,Cart.qtyOf(q.dataset.sq)+ +q.dataset.d)}});
  addEventListener('storage',e=>{if(e.key===LS_CART)Cart.paint();if(e.key===LS_KEY&&e.newValue)LiveSite.apply(()=>loadLocal(),'local')});
  try{LiveSite.bc=new BroadcastChannel('fsn_site');LiveSite.bc.onmessage=m=>{if(m.data==='content')LiveSite.apply(()=>loadLocal(),'local')}}catch(e){}
  addEventListener('keydown',e=>{
    const typing=/input|textarea|select/i.test(e.target.tagName||'')||e.target.isContentEditable;
    if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='k'){e.preventDefault();$('#search').classList.contains('open')?Search.close():Search.open()}
    else if(e.key==='/'&&!typing&&!$('#search').classList.contains('open')){e.preventDefault();Search.open()}
    else if(e.key==='Escape'){if($('#qv')){QV.close();return}if($('#search').classList.contains('open'))Search.close();Cart.close();const tp=$('#theme-pop');if(tp)tp.remove();setSidebar(false);closeLightbox()}
  });
  addEventListener('resize',()=>{if(innerWidth>1100&&document.body.classList.contains('sb-open'))setSidebar(false);const tp=$('#theme-pop');if(tp)tp.remove()});
  $('#lightbox').addEventListener('click',e=>{if(e.target.id==='lightbox'||e.target.closest('button'))closeLightbox()});
  $('#totop').innerHTML=icon('up');$('#totop').onclick=()=>scrollTo({top:0,behavior:reduceMotion?'auto':'smooth'});
  const onScroll=()=>{const y=scrollY,h=document.documentElement.scrollHeight-innerHeight;$('#progress').style.width=(h>0?y/h*100:0)+'%';$('#tophdr').classList.toggle('scrolled',y>10);$('#totop').classList.toggle('show',y>700)};
  addEventListener('scroll',onScroll,{passive:true});onScroll();
  setInterval(tickClock,1000);setInterval(refreshStatus,30000);
  matchMedia('(prefers-color-scheme: dark)').addEventListener?.('change',()=>{if((ls.get(LS_THEME)||C.brand.defaultTheme)==='auto')applyTheme()});
  addEventListener('hashchange',onRoute);
  const h=location.hash;if(h&&!h.startsWith('#admin')&&!h.startsWith('#/'))history.replaceState(null,'',normHref(h));
  Router.cur=location.hash&&!location.hash.startsWith('#admin')?location.hash:(sessionStorage.getItem('fsn_front')||'#/');
  if(!Router.stack.length||Router.stack[Router.stack.length-1]!==Router.cur)Router.stack.push(Router.cur);
}

/* ---------------- live website updates ----------------
   Any change saved in the admin shows straight away — in this tab, in other open tabs
   of this browser and (with live mode / Firebase on) on every visitor's screen. */
const LiveSite={bc:null,pend:null,
  apply(getC,src){let n;try{n=getC()}catch(e){return}if(!n||JSON.stringify(n)===JSON.stringify(C))return;
    const editing=Admin.root&&$('.adm-drawer',Admin.root);
    if(editing&&src==='local'){C=n;Admin.snapshot=clone(C);Admin.rerender();renderAll();return}
    const a=document.activeElement;if(a&&a.closest&&a.closest('#main')&&/input|textarea|select/i.test(a.tagName)){this.pend=n;if(!this._fo){this._fo=1;document.addEventListener('focusout',()=>setTimeout(()=>{if(this.pend&&!(document.activeElement&&document.activeElement.closest&&document.activeElement.closest('#main input,#main textarea,#main select'))){const p=this.pend;this.pend=null;this.apply(()=>p,src)}},300))}return}
    const y=scrollY,qv=!!$('#qv');C=n;if(qv)QV.close();renderAll();scrollTo({top:y,behavior:'instant'});
    if(!editing)toast('✓ Website updated',1800)},
  ping(){try{this.bc&&this.bc.postMessage('content')}catch(e){}}
};

/* ---------------- Busy: real "Saving… / Loading…" indicator for every database call ---------------- */
const Busy={n:{save:0,load:0},t:null,el:null,warned:0,
  show(){if(!this.el){this.el=document.createElement('div');this.el.className='busy';document.body.appendChild(this.el)}const s=this.n.save,l=this.n.load;
    if(!s&&!l){clearTimeout(this.t);this.t=null;this.el.classList.remove('on');return}
    this.el.innerHTML=`<span class="ac-sp"></span>${s?'Saving to the database…':'Loading from the database…'}`;if(!this.t&&!this.el.classList.contains('on'))this.t=setTimeout(()=>{this.t=null;if(this.n.save||this.n.load)this.el.classList.add('on')},s?300:700)},
  track(p,k){if(!p||typeof p.then!=='function')return p;this.n[k]++;this.show();let done=false;
    const end=()=>{if(done)return;done=true;clearTimeout(slow);this.n[k]=Math.max(0,this.n[k]-1);this.show()};
    /* never leave the bar stuck: a database call that hasn't answered in 12 s is reported once, then hidden */
    const slow=setTimeout(()=>{end();if(k==='save'){DB.set('offline','Waiting for the database — check the internet (an ad-blocker can also block it).');if(!this.warned){this.warned=1;toast('⚠ The database is not answering. Your change is kept and will be sent when the connection is back. If this keeps happening, turn off the ad-blocker for this site.',8000)}}},12000);
    p.then(()=>{if(k==='save'&&DB.state==='offline'){DB.set('live');this.warned=0}end()},end);return p}};
const QUIET_COLS=['activity','staff','counters'];
function trackDB(o,col){if(!o||typeof o!=='object')return o;return new Proxy(o,{get(t,k){if(k==='__t')return t;const v=t[k];if(typeof v!=='function')return v;
  return (...a)=>{const r=v.apply(t,a.map(x=>x&&x.__t?x.__t:x));
    if(k==='collection')return trackDB(r,a[0]);
    if(['doc','where','orderBy','limit','batch','startAfter'].includes(k))return trackDB(r,col);
    if(QUIET_COLS.includes(col))return r;
    if(['set','update','delete','commit','add'].includes(k))return Busy.track(r,'save');
    if(k==='get')return Busy.track(r,'load');return r}}})}
/* ---------------- Roles: super admin · manager · staff ----------------
   super admin — everything (website settings, users, data)
   manager     — shop: products, aisles, offers, delivery areas, suppliers, finance, checking shift sheets
   staff       — sees everything; can update orders, close the till, do paperwork and tick supplier orders */
const OWNER_EMAIL='niloy.fall16@gmail.com';
/* Areas the super admin can switch Off / View / Edit for each user */
const AREAS=[['dashboard','Dashboard & activity','overview,activity'],['orders','Orders, payments & customers','orders,payments,customers'],['till','Till & cash-up','till'],
  ['docs','Paperwork','docs'],['suppliers','Supplier orders','suppliers'],['delivery','Delivery areas','delivery'],['shop','Shop, products & offers','shop,offers,products'],
  ['finance','Finance tracker','finance'],['website','Website settings','site']];
const ROLE_DEFAULTS={staff:{dashboard:'view',orders:'edit',till:'edit',docs:'edit',suppliers:'view',delivery:'view',shop:'view',finance:'view',website:'view'},
  manager:{dashboard:'view',orders:'edit',till:'edit',docs:'edit',suppliers:'edit',delivery:'edit',shop:'edit',finance:'edit',website:'view'}};
const Role={cur:'superadmin',name:'',uid:'',username:'',perms:{},
  L:{superadmin:'Super admin',manager:'Manager',staff:'Staff'},
  defaults(r){return {...(ROLE_DEFAULTS[r]||ROLE_DEFAULTS.staff)}},
  apply(d){this.cur=d.role;this.name=d.name||'';this.username=d.username||'';this.perms={...this.defaults(d.role),...(d.perms||{})}},
  async load(u){if(!FB.on){this.cur='superadmin';return}if(!u){this.cur='';return}this.uid=u.uid;
    if((u.email||'').toLowerCase()===OWNER_EMAIL){this.cur='superadmin';this.perms={};try{const s=await FB.db.collection('users').doc(u.uid).get();if(s.exists)this.name=s.data().name||''}catch(e){}return}
    const s=await FB.db.collection('users').doc(u.uid).get();const d=s.exists?s.data():null;
    if(!d||d.active===false){this.cur='';const e=new Error(!d?'This account has no access — ask the admin to add you.':'This account has been turned off — ask the admin.');e.code='fsn/no-access';throw e}
    this.apply(d)},
  is(...r){return r.includes(this.cur)},boss(){return this.cur==='superadmin'},mgr(){return this.is('superadmin','manager')},
  label(){return this.L[this.cur]||'—'},
  area(tab){if(tab==='users'||tab==='data')return 'boss';if(tab==='profile')return 'me';const t=TABS.find(x=>x.id===tab)||{};if(t.site||tab==='site')return 'website';const a=AREAS.find(x=>x[2].split(',').includes(tab));return a?a[0]:'dashboard'},
  p(area){if(!FB.on||this.boss())return 'edit';if(area==='boss')return 'off';if(area==='me')return 'edit';return this.perms[area]||'off'},
  can(area){return this.p(area)==='edit'},see(area){return this.p(area)!=='off'},
  viewTab(id){return this.see(this.area(id))},editTab(id){return this.can(this.area(id))},
  roMsg(id){if(this.editTab(id))return '';const a=this.area(id);if(a==='suppliers'&&this.see(a))return 'You can tick supplier orders as ordered. Adding or changing suppliers needs Edit access.';return 'View only — the super admin can give you Edit access to '+((AREAS.find(x=>x[0]===a)||[0,'this'])[1])+'.'},
  /* content (website + shop) changes */
  contentBlock(){if(!FB.on||this.boss())return '';const R=DB.split(C),why=new Set();
    for(const t of DB.TABLES){const prev=DB.last[t]||{},cur=R[t]||{};const ids=new Set([...Object.keys(prev),...Object.keys(cur)]);for(const id of ids){if(prev[id]===(cur[id]?DB.stable(cur[id]):undefined))continue;
      const ok=t==='settings'?(this.can('website')||(id==='specials'&&this.can('shop'))||(id==='shop'&&(this.can('shop')||this.can('delivery')))):t==='deliveryAreas'?this.can('delivery'):this.can('shop');
      if(!ok)why.add(t==='settings'?(id==='shop'?'Shop':'Website settings'):t==='deliveryAreas'?'Delivery areas':'Shop, products & offers')}}
    return why.size?`You don't have Edit access to ${[...why].join(', ')}. Ask the super admin.`:''},
  deny(msg){Admin.savedPop(msg,false);toast('🔒 '+msg,4500);return false}
};
/* ---------------- Firebase ---------------- */
const FB={on:false,auth:null,db:null,user:null,subs:[],authReady:null};
function fbConfig(){if(FIREBASE_CONFIG)return FIREBASE_CONFIG;return ls.json(LS_FB,null)}
function loadScript(s){return new Promise((res,rej)=>{const e=document.createElement('script');e.src=s;e.onload=res;e.onerror=()=>rej(new Error('Could not load '+s));document.head.appendChild(e)})}
async function fbInit(){
  if(FB.on)return true;const cfg=fbConfig();if(!cfg)return false;
  const b='https://www.gstatic.com/firebasejs/10.12.2/';
  await loadScript(b+'firebase-app-compat.js');await Promise.all([loadScript(b+'firebase-auth-compat.js'),loadScript(b+'firebase-firestore-compat.js')]);
  if(!firebase.apps.length)firebase.initializeApp(cfg);
  FB.auth=firebase.auth();FB.db=trackDB(firebase.firestore());FB.on=true;
  let first=true;FB.authReady=new Promise(res=>FB.auth.onAuthStateChanged(async u=>{
    if(u){try{await Role.load(u)}catch(e){FB.loginErr=e.message;FB.user=null;Role.cur='';try{await FB.auth.signOut()}catch(x){}if(first){first=false;res(null)}Admin.authChanged();return}}
    FB.user=u;if(first){first=false;res(u)}
    if(u){try{await DB.afterLogin()}catch(e){console.warn(e)}Live.start()}else{Role.cur='';Live.stop()}Admin.authChanged()}));
  return true;
}
/* ---------------- Database ----------------
   Every part of the website lives in its own Firestore table (collection):
     settings/{section}  one row per website section — brand, topbar, nav, hero, contact, hours, footer, lotto, services…
     categories/{id}     shop aisles            products/{id}   every product (category + order)
     deliveryAreas/{id}  suburbs/postcodes you deliver to
     orders · finance · cashups · activity       sales & money
     suppliers · supplierOrders · supplierOrderLog · paperwork · counters · staff   back office
   The website shows a loading screen until these arrive, then keeps listening for live changes. */
const DB={state:'off',err:'',last:{},rows:null,seeded:null,loadedAt:0,savedAt:0,_t:0,
  TABLES:['settings','categories','products','deliveryAreas'],
  set(s,err=''){this.state=s;this.err=err;document.documentElement.dataset.db=s;try{Admin.dbBadge()}catch(e){}},
  slug(s){return String(s||'').toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'').slice(0,50)},
  sid(s){return String(s).replace(/\//g,'_').replace(/^\.+$/,'_').replace(/^__(.*)__$/,'_$1_').slice(0,140)||'_'},
  clean(o){return JSON.parse(JSON.stringify(o))},
  stable(o){return JSON.stringify(o,(k,v)=>v&&typeof v==='object'&&!Array.isArray(v)?Object.keys(v).sort().reduce((a,x)=>(a[x]=v[x],a),{}):v)},
  strip(d){const o={};for(const k in d)if(k!=='_at'&&k!=='_by')o[k]=d[k];return o},
  split(c){const R={settings:{},categories:{},products:{},deliveryAreas:{}};
    for(const k of Object.keys(c)){if(k==='_ts')continue;const v=c[k];
      if(k==='shop'){const {items,settings,...rest}=v||{},st={...(settings||{})},areas=Array.isArray(st.areas)?st.areas:String(st.postcodes||'').split(/[,\s]+/).filter(x=>/^\d{4}$/.test(x)).map(pc=>({s:'*',pc,st:'',fee:''}));delete st.areas;R.settings.shop={...rest,settings:st};
        (items||[]).forEach((cat,ci)=>{const {products,...cd}=cat,cid=this.sid(cd.id||this.slug(cd.title)||'aisle-'+ci);R.categories[cid]={...cd,id:cd.id||cid,order:ci};
          (products||[]).forEach((p,pi)=>{const pid=this.sid(p.pid||(cid+'--'+(this.slug(p.name)||'item')+'-'+pi));R.products[pid]={...p,pid,category:cid,order:pi}})});
        areas.forEach((a,i)=>{R.deliveryAreas[this.sid(a.pc+'-'+(a.s==='*'?'all':this.slug(a.s)))]={...a,order:i}});continue}
      R.settings[this.sid(k)]=Array.isArray(v)?{isList:true,items:v}:(v&&typeof v==='object'?v:{value:v})}
    for(const t in R)for(const id in R[t])R[t][id]=this.clean(R[t][id]);return R},
  join(R){const c={},by=(a,b)=>(a.order??0)-(b.order??0);
    for(const [k,v] of Object.entries(R.settings||{})){if(k==='shop')continue;c[k]=v&&v.isList?(v.items||[]):(v&&'value' in v&&Object.keys(v).length===1?v.value:v)}
    const sh=(R.settings||{}).shop||{},cats=Object.entries(R.categories||{}).map(([id,x])=>({...x,_k:id})).sort(by),map={};
    const items=cats.map(x=>{const {order,_k,...r}=x,o={...r,products:[]};map[_k]=o;return o});
    Object.values(R.products||{}).sort(by).forEach(p=>{const {category,order,...r}=p;(map[category]||items[0]||{products:[]}).products.push(r)});
    c.shop={...sh,items,settings:{...(sh.settings||{}),areas:Object.values(R.deliveryAreas||{}).sort(by).map(({order,...a})=>a)}};return c},
  remember(R){this.last={};for(const t in R){this.last[t]={};for(const id in R[t])this.last[t][id]=this.stable(R[t][id])}},
  async read(){const snaps=await Promise.all(this.TABLES.map(n=>FB.db.collection(n).get())),R={};
    this.TABLES.forEach((n,i)=>{R[n]={};snaps[i].forEach(d=>R[n][d.id]=this.strip(d.data()))});return R},
  fromRows(R){return withDefaults(merge(clone(BAKED),this.join(R)))},
  /* first load for everyone */
  async start(){if(!fbConfig()){this.set('local');return false}this.set('connecting');
    try{await fbInit()}catch(e){this.set('offline','Could not load Firebase — check the internet connection.');throw e}
    let R;try{R=await this.read()}catch(e){this.set('error',this.why(e));throw e}
    if(!Object.keys(R.settings).length){this.seeded=false;this.set('empty','The database is empty — sign in once to upload the website.');return false}
    this.seeded=true;this.rows=R;this.remember(R);C=this.fromRows(R);try{localStorage.setItem(LS_KEY,JSON.stringify(C))}catch(e){}
    this.loadedAt=Date.now();this.set('live');this.listen();return true},
  listen(){if(this._ls)return;this._ls=1;
    this.TABLES.forEach(n=>FB.db.collection(n).onSnapshot(qs=>{if(qs.metadata.hasPendingWrites||!this.rows)return;let ch=0,mine=true;const me=FB.user&&FB.user.email;
      qs.docChanges().forEach(x=>{ch++;const d=x.doc.data();if(!me||d._by!==me)mine=false;if(x.type==='removed')delete this.rows[n][x.doc.id];else this.rows[n][x.doc.id]=this.strip(d)});
      if(!ch)return;this.remember(this.rows);this.set('live');if(mine&&Admin.root&&$('.adm-drawer',Admin.root))return;
      clearTimeout(this._t);this._t=setTimeout(()=>LiveSite.apply(()=>this.fromRows(this.rows),'remote'),250)},e=>this.set('error',this.why(e))))},
  /* save only what changed, in batches */
  async save(c,prog){if(!FB.on||!FB.user)throw new Error('Not signed in to the database.');const R=this.split(c),ops=[];
    for(const t of this.TABLES){const prev=this.last[t]||{},cur=R[t]||{};
      for(const id in cur){const s=this.stable(cur[id]);if(s.length>950000)throw new Error(`“${id}” is too big for the database (over 1 MB) — use an image link instead of an uploaded photo.`);if(prev[id]!==s)ops.push([t,id,cur[id]])}
      for(const id in prev)if(!(id in cur))ops.push([t,id,null])}
    if(!ops.length)return 0;const by=FB.user.email,at=Date.now();
    for(let i=0;i<ops.length;i+=400){const b=FB.db.batch();ops.slice(i,i+400).forEach(([t,id,d])=>{const r=FB.db.collection(t).doc(id);d?b.set(r,{...d,_at:at,_by:by}):b.delete(r)});
      try{await b.commit()}catch(e){this.set('error',this.why(e));throw new Error(this.why(e))}prog&&prog(Math.min(ops.length,i+400),ops.length)}
    this.rows=R;this.remember(R);this.savedAt=Date.now();this.set('live');return ops.length},
  why(e){const c=(e&&e.code)||'';if(c==='permission-denied')return 'The database refused this — publish the Firestore rules (Firestore → Rules) and make sure you are signed in.';
    if(c==='unavailable')return 'Can\'t reach the database — check the internet connection.';if(c==='not-found')return 'Firestore database not found — create it in Firebase → Firestore Database.';
    if(/^Could not load/.test((e&&e.message)||''))return 'Can\'t reach the database — check the internet connection.';if(c==='resource-exhausted')return 'Firebase free daily limit reached — try again tomorrow or upgrade the plan.';return (e&&e.message)||String(e)},
  /* after a staff login: create the tables from the current website if the database is empty */
  async afterLogin(prog){if(this.seeded===null){try{await this.start()}catch(e){}}
    if(this.seeded===false){if(!Role.boss())throw new Error('The database is empty — the super admin needs to sign in once to set it up.');await this.seed(prog);return true}if(!this._ls&&this.rows)this.listen();return false},
  async seed(prog){const say=(t)=>prog&&prog(t);let n=0;this.set('connecting');
    say('Creating website tables…');this.last={};n+=await this.save(C,(a,b)=>say(`Uploading website: ${a} of ${b} rows`));this.seeded=true;this.listen();
    const up=async(col,list,key='id')=>{list=(list||[]).filter(x=>x&&x[key]);for(let i=0;i<list.length;i+=400){const b=FB.db.batch();list.slice(i,i+400).forEach(x=>b.set(FB.db.collection(col).doc(this.sid(x[key])),this.clean(x),{merge:true}));await b.commit()}n+=list.length};
    say('Uploading orders…');await up('orders',ls.json('fsn_my_orders',[]));say('Uploading finance…');await up('finance',ls.json('fsn_finance',[]));
    say('Uploading shift sheets…');await up('cashups',ls.json('fsn_cashups',[]));say('Uploading activity…');await up('activity',ls.json(LS_ACT,[]).slice(0,300));
    say('Uploading suppliers & paperwork…');n+=await Cloud.seed();this.set('live');say(`Done — ${n} rows saved`);return n}
};
/* Cloud: back-office data as real tables, shared by every staff device. */
const Cloud={KEYS:{fsn_suppliers:['suppliers','list'],fsn_supreminders:['supplierOrders','list'],fsn_docs:['paperwork','list'],fsn_orderlog:['supplierOrderLog','map']},
  last:{},t:{},quiet:0,started:0,
  rowsOf(k,v){const [,type]=this.KEYS[k];let x;try{x=JSON.parse(v)}catch(e){return {}}const R={};
    if(type==='list')(Array.isArray(x)?x:[]).forEach((it,i)=>{if(it&&it.id)R[DB.sid(it.id)]={...DB.clean(it),_o:i}});else Object.entries(x||{}).forEach(([key,it])=>R[DB.sid(key)]={key,...DB.clean(it||{})});return R},
  valOf(k,docs){const [,type]=this.KEYS[k];if(type==='list')return JSON.stringify(docs.sort((a,b)=>(a._o??0)-(b._o??0)).map(({_o,...r})=>r));const o={};docs.forEach(({key,...r})=>o[key]=r);return JSON.stringify(o)},
  async write(k,v){const col=this.KEYS[k][0],R=this.rowsOf(k,v),prev=this.last[k]||{},ops=[];
    for(const id in R){const s=DB.stable(R[id]);if(prev[id]!==s)ops.push([id,R[id]])}for(const id in prev)if(!(id in R))ops.push([id,null]);if(!ops.length)return 0;
    for(let i=0;i<ops.length;i+=400){const b=FB.db.batch();ops.slice(i,i+400).forEach(([id,d])=>{const r=FB.db.collection(col).doc(id);d?b.set(r,{...d,_at:Date.now(),_by:FB.user.email}):b.delete(r)});await b.commit()}
    this.last[k]={};for(const id in R)this.last[k][id]=DB.stable(R[id]);return ops.length},
  push(k,v){if(this.quiet||!FB.on||!FB.user)return;
    if(k.startsWith('fsn_docno_')){FB.db.collection('counters').doc('docNumbers').set({[k.slice(10)]:+v||0,_at:Date.now(),_by:FB.user.email},{merge:true}).catch(e=>DB.set('error',DB.why(e)));return}
    if(k==='fsn_admin_profile'){let p={};try{p=JSON.parse(v)}catch(e){}FB.db.collection('staff').doc(FB.user.uid).set({...p,email:FB.user.email,_at:Date.now()},{merge:true}).catch(()=>{});return}
    if(!this.KEYS[k]||!this.started)return;clearTimeout(this.t[k]);this.t[k]=setTimeout(()=>this.write(k,v).then(()=>DB.set('live')).catch(e=>{DB.set('error',DB.why(e));toast('Not saved to the database: '+DB.why(e),6000)}),400)},
  async seed(){let n=0;for(const k in this.KEYS){const v=ls.get(k);if(v!=null){this.last[k]={};n+=await this.write(k,v)}}
    const nums={};Object.keys(localStorage).filter(k=>k.startsWith('fsn_docno_')).forEach(k=>nums[k.slice(10)]=+ls.get(k)||0);if(Object.keys(nums).length){await FB.db.collection('counters').doc('docNumbers').set(nums,{merge:true});n++}
    const p=ls.get('fsn_admin_profile');if(p)this.push('fsn_admin_profile',p);return n},
  start(){if(!FB.on||!FB.user||this.started)return;this.started=1;
    for(const k in this.KEYS){let first=true;FB.subs.push(FB.db.collection(this.KEYS[k][0]).onSnapshot(qs=>{if(qs.metadata.hasPendingWrites)return;const docs=[];qs.forEach(d=>docs.push(DB.strip(d.data())));
      this.last[k]={};qs.forEach(d=>this.last[k][d.id]=DB.stable(DB.strip(d.data())));
      if(first&&!docs.length&&ls.get(k)&&Role.boss()){first=false;this.write(k,ls.get(k)).catch(()=>{});return}first=false;
      const v=this.valOf(k,docs);if(v!==ls.get(k)){this.quiet++;try{localStorage.setItem(k,v)}finally{this.quiet--}try{Admin.rerender()}catch(e){}}},e=>DB.set('error',DB.why(e))))}
    FB.subs.push(FB.db.collection('counters').doc('docNumbers').onSnapshot(s=>{if(!s.exists)return;const d=s.data();for(const t in d){if(t[0]==='_')continue;const k='fsn_docno_'+t;if(+d[t]>+(ls.get(k)||0))localStorage.setItem(k,String(d[t]))}},()=>{}));
    FB.subs.push(FB.db.collection('staff').doc(FB.user.uid).onSnapshot(s=>{if(!s.exists)return;const {_at,email,...p}=s.data();const j=JSON.stringify(p);if(Object.keys(p).length&&j!==ls.get('fsn_admin_profile')){this.quiet++;try{localStorage.setItem('fsn_admin_profile',j)}finally{this.quiet--}}},()=>{}))},
  stop(){this.started=0;this.last={}}
};
const Live={
  started:0,
  start(){if(this.started||!FB.on)return;this.started=Date.now();Cloud.start();
    if(!Role.boss()&&FB.user)FB.subs.push(FB.db.collection('users').doc(FB.user.uid).onSnapshot(s=>{const d=s.exists?s.data():null;if(!d||d.active===false){toast('Your access was turned off.',5000);Admin.signOut();return}const before=JSON.stringify([Role.cur,Role.perms]);Role.apply(d);if(JSON.stringify([Role.cur,Role.perms])!==before){toast('🔑 Your access was updated by the admin.',4000);const dr=Admin.root&&$('.adm-drawer',Admin.root);dr&&Admin.renderPanel(dr)}},()=>{}));
    FB.subs.push(FB.db.collection('orders').where('date','>',Date.now()).onSnapshot(qs=>{qs.docChanges().forEach(ch=>{if(ch.type==='added'){const o=ch.doc.data();Notify.push({id:'o'+o.id,t:o.date,type:'order',who:o.customer.name,msg:`🛒 New order ${o.id} from ${o.customer.name} — ${money(o.total)}`});Admin.rerender(['orders'])}})},()=>{}));
    FB.subs.push(FB.db.collection('activity').orderBy('t','desc').limit(150).onSnapshot(qs=>{const local=Activity.list(),ids=new Set(local.map(x=>x.id));let added=false;
      qs.docChanges().forEach(ch=>{if(ch.type!=='added')return;const e=ch.doc.data();if(ids.has(e.id))return;local.push(e);added=true;if(e.t>this.started&&e.who!==Admin.who()&&e.type!=='edit')Notify.push({...e,type:e.type,msg:`${e.who}: ${e.msg}`})});
      if(added){local.sort((a,b)=>b.t-a.t);ls.set(LS_ACT,JSON.stringify(local.slice(0,500)));Admin.rerender(['overview','activity'])}},()=>{}));
  },
  stop(){FB.subs.forEach(u=>{try{u()}catch(e){}});FB.subs=[];this.started=0;Cloud.stop()}
};
