/* =====================================================================
   Fire Station Newsagency — single-file website + admin panel
   ---------------------------------------------------------------------
   • All content lives in the JSON block #site-data.
   • Admin: add "#admin" to the URL or click "Staff login" in the footer.
     Default PIN: 1535 (change it in Admin → Data & publish).
   • Publish changes either by downloading the updated index.html
     (Admin → Data & publish) or by connecting Firebase for live editing.
   ===================================================================== */
const PRISTINE = '<!DOCTYPE html>\n' + document.documentElement.outerHTML;
const FIREBASE_CONFIG = null; /* e.g. {"apiKey":"...","authDomain":"...","projectId":"...","appId":"..."} */

(function(){
'use strict';
const LS_KEY='fsn_site_content_v8', LS_FB='fsn_firebase_config', LS_PIN='fsn_admin_pin_v2', SS_AUTH='fsn_admin_ok', LS_REMEMBER='fsn_admin_remember', LS_LOGIN_EMAIL='fsn_admin_email',
      LS_THEME='fsn_theme', LS_ACT='fsn_activity', LS_NOTIF='fsn_notifs', LS_META='fsn_meta', LS_SB='fsn_sb_mini', LS_DESK='fsn_desktop_alerts';
const DEFAULT_PIN='1535';
const $=(s,r=document)=>r.querySelector(s), $$=(s,r=document)=>[...r.querySelectorAll(s)];
const escRaw=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
/* Smart tags: write {phone}, {address}, {hours}… anywhere in the content and it fills in from
   Branding / Contact / Opening hours, so a change in one place updates the whole website. */
function tokVals(){const ct=C.contact||{},b=C.brand||{},ph=String(ct.phone||''),dg=ph.replace(/\D/g,''),addr=String(ct.address||''),ci=addr.indexOf(',');
  const sch=(ct.schedule||[]).filter(d=>!d.closed),same=sch.length&&sch.every(d=>d.open===sch[0].open&&d.close===sch[0].close),ft=t=>typeof fmtTime==='function'?fmtTime(t):t;
  const o=same?ft(sch[0].open):'',c=same?ft(sch[0].close):'',nw=['no','one','two','three','four','five','six','seven'][sch.length]||sch.length,yr=new Date().getFullYear();
  return {name:b.name||'',phone:ph,tel:dg.startsWith('0')?'+61'+dg.slice(1):(dg?'+'+dg:''),email:ct.email||'',address:addr,street:ci>0?addr.slice(0,ci).trim():addr,suburb:ci>0?addr.slice(ci+1).trim():'',
    hours:same?`${o} – ${c}`:'see our hours',hoursCompact:same?`${o}–${c}`:'see hours',hoursTill:same?`${o.replace(/am|pm/g,'')} till ${c.replace(/am|pm/g,'')}`:'every day',
    days:sch.length===7?'Open 7 days':`Open ${sch.length} days`,daysWord:`${nw} days`,since:b.since||'',years:b.since?yr-(+b.since):'',year:yr}}
let _tokC=null,_tokV=null;
function tok(s){s=String(s??'');if(s.indexOf('{')<0)return s;if(_tokC!==C||!_tokV||Date.now()-_tokV._t>1000){_tokV=tokVals();_tokV._t=Date.now();_tokC=C}return s.replace(/\{(\w+)\}/g,(m,k)=>k in _tokV&&k!=='_t'?String(_tokV[k]):m)}
const esc=s=>escRaw(tok(s));
const clone=o=>JSON.parse(JSON.stringify(o));
const reduceMotion=matchMedia('(prefers-reduced-motion: reduce)').matches;
const fine=matchMedia('(pointer: fine)').matches;
const ls={get(k,d=null){try{const v=localStorage.getItem(k);return v==null?d:v}catch(e){return d}},set(k,v){try{localStorage.setItem(k,v);return true}catch(e){return false}},del(k){try{localStorage.removeItem(k)}catch(e){}},json(k,d){try{return JSON.parse(localStorage.getItem(k))??d}catch(e){return d}}};
const BAKED=JSON.parse($('#site-data').textContent);
const DEFAULTS={sidebar:{cardTitle:'Need something?',cardText:"Call ahead and we'll have it ready at the counter.",cardBtn:'Call the store',cardHref:'tel:+61293601250'},hours:{eyebrow:'Opening hours',title:'Open seven days.',text:'',special:[],note:''}};
let C, gen=0;

function merge(base,over){
  if(over===undefined) return base;
  if(Array.isArray(base)||Array.isArray(over)) return over;
  if(base&&typeof base==='object'&&over&&typeof over==='object'){const r={...base};for(const k in over) r[k]=merge(base[k],over[k]);return r;}
  return over;
}
const withDefaults=o=>merge(clone(DEFAULTS),o);
function loadLocal(){
  const s=ls.json(LS_KEY,null);
  if(s&&(s._ts||0)>(BAKED._ts||0)) return withDefaults(merge(clone(BAKED),s));
  return withDefaults(clone(BAKED));
}
C=loadLocal();
function tokMigrate(o){const M=[['topbar.text','Open 7 days · 7am – 8pm · 114 Darlinghurst Road, Darlinghurst','{days} · {hours} · {street}'],['topbar.linkText','Call (02) 9360 1250','Call {phone}'],['topbar.link','tel:+61293601250','tel:{tel}'],
 ['hero.eyebrow','Family-run in Darlinghurst since 1987','Family-run in Darlinghurst since {since}'],['hero.btn2Href','tel:+61293601250','tel:{tel}'],['parcels.btnHref','tel:+61293601250','tel:{tel}'],['sidebar.cardHref','tel:+61293601250','tel:{tel}'],
 ['wholesale.btnHref','mailto:info@firestationnewsagency.com.au?subject=Wholesale%20enquiry','mailto:{email}?subject=Wholesale%20enquiry'],['footer.copyright','© {year} Fire Station Newsagency. All rights reserved.','© {year} {name}. All rights reserved.'],
 ['hours.title','Open seven days, 7 till 8.','Open {daysWord}, {hoursTill}.'],['visit.text','114 Darlinghurst Road, Darlinghurst — open 7 days, 7am to 8pm.','{street} — {days}, {hours}.'],['glance.facts.2.n','7am–8pm','{hoursCompact}'],
 ['contact.mapQuery','Fire Station Newsagency, 114 Darlinghurst Road, Darlinghurst NSW 2010','{name}, {address}'],['nav.8.desc','Family-run since 1987','Family-run since {since}'],['nav.10.desc','Open 7 days, 7 till 8','{days}, {hoursTill}'],['hero.badges.1','Open 7 days, 7am – 8pm','{days}, {hours}'],
 ['about.stats.0.value','1987','{since}'],['glance.coin2','1987','{since}'],['glance.facts.0.n','1987','{since}']];
 M.forEach(([p,from,to])=>{const k=p.split('.'),last=k.pop();let x=o;for(const q of k){x=x&&x[q];if(!x)return}if(x[last]===from)x[last]=to});
 ['about.text','footer.text','meta.description'].forEach(p=>{const [s,f]=p.split('.');if(o[s]&&typeof o[s][f]==='string')o[s][f]=o[s][f].replace(/since 1987/g,'since {since}')});return o}
tokMigrate(C);
(function(){const S=C.sections=C.sections||[];[['glance',0],['specials',1]].forEach(([id,i])=>{if(!S.some(s=>s.id===id))S.splice(i,0,{id,show:true})})})();
(C.shop.items||[]).forEach(c=>{if(!c.id)c.id=slug(c.title)});
const src=v=>!v?'':(String(v).startsWith('asset:')?(window.ASSETS&&ASSETS[v.slice(6)])||'':v);
const isExt=h=>/^(https?:)?\/\//i.test(h||'');
const normHref=h=>{h=String(h||'#/');if(h==='#'||h==='#home')return '#/';if(/^#[a-z]/i.test(h)&&h!=='#admin')return '#/'+h.slice(1);return h};
const slug=s=>String(s||'').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/&/g,' and ').replace(/[^a-z0-9]+/g,'-').replace(/^-+|-+$/g,'')||'item';
const linkAttrs=h=>{h=normHref(h);return `href="${esc(h)}"${isExt(h)?' target="_blank" rel="noopener"':''}`};
const telOf=p=>{const t=String(p||'').replace(/[^\d+]/g,'');return t.startsWith('0')?'+61'+t.slice(1):t};

/* ---------------- Address finder (OpenStreetMap / Photon, no key needed) ----------------
   Type "37 Normanby" → pick "37 Normanby Road, Auburn NSW 2144" → street, suburb & postcode fill in. */
const SUBURBS='Darlinghurst 2010|Surry Hills 2010|Potts Point 2011|Elizabeth Bay 2011|Rushcutters Bay 2011|Kings Cross 2011|Woolloomooloo 2011|Sydney 2000|The Rocks 2000|Haymarket 2000|Millers Point 2000|Barangaroo 2000|Dawes Point 2000|Ultimo 2007|Pyrmont 2009|Chippendale 2008|Darlington 2008|Redfern 2016|Waterloo 2017|Zetland 2017|Alexandria 2015|Beaconsfield 2015|Eveleigh 2015|Erskineville 2043|Newtown 2042|Enmore 2042|Camperdown 2050|Glebe 2037|Forest Lodge 2037|Annandale 2038|Leichhardt 2040|Lilyfield 2040|Rozelle 2039|Balmain 2041|Birchgrove 2041|Paddington 2021|Moore Park 2021|Centennial Park 2021|Woollahra 2025|Edgecliff 2027|Darling Point 2027|Double Bay 2028|Rose Bay 2029|Bellevue Hill 2023|Bondi Junction 2022|Bondi 2026|Bondi Beach 2026|North Bondi 2026|Tamarama 2026|Bronte 2024|Waverley 2024|Clovelly 2031|Randwick 2031|Coogee 2034|Kensington 2033|Kingsford 2032|Maroubra 2035|Mascot 2020|Rosebery 2018|St Peters 2044|Marrickville 2204|Dulwich Hill 2203|Petersham 2049|Stanmore 2048|Ashfield 2131|Summer Hill 2130|Burwood 2134|Strathfield 2135|Homebush 2140|Concord 2137|Five Dock 2046|Drummoyne 2047|Auburn 2144|Lidcombe 2141|Granville 2142|Merrylands 2160|Parramatta 2150|Harris Park 2150|Westmead 2145|Bankstown 2200|Hurstville 2220|Kogarah 2217|Rockdale 2216|Chatswood 2067|North Sydney 2060|Neutral Bay 2089|Mosman 2088|Crows Nest 2065|St Leonards 2065|Milsons Point 2061|Kirribilli 2061|Lavender Bay 2060|McMahons Point 2060|Manly 2095|Ryde 2112|Epping 2121|Blacktown 2148|Liverpool 2170|Penrith 2750|Campbelltown 2560|Hornsby 2077|Cronulla 2230|Sutherland 2232'.split('|').map(x=>{const i=x.lastIndexOf(' ');return {s:x.slice(0,i),pc:x.slice(i+1)}});
const AddrAC={cache:{},
  async search(q){q=q.trim();if(q.length<3)return [];if(this.cache[q])return this.cache[q];
    const num=(q.match(/^\s*(\d+[a-z]?(?:\/\d+[a-z]?)?)\s+/i)||[])[1]||'';let out=[];
    try{const r=await fetch('https://photon.komoot.io/api/?q='+encodeURIComponent(q)+'&limit=8&lang=en&lat=-33.87&lon=151.21&bbox=112.9,-43.7,153.7,-10.6');const j=await r.json();
      out=(j.features||[]).map(f=>f.properties).filter(p=>(p.countrycode||'').toUpperCase()==='AU'&&(p.street||p.osm_key==='highway'||p.name)).map(p=>{
        const council=s=>/council|city of|shire|municipal/i.test(s||'');let sub=[p.locality,p.district,p.city].find(x=>x&&!council(x))||'';
        const street=p.street||(p.osm_key==='highway'?p.name:'')||p.name||'';const hn=p.housenumber||num;
        return {line:(hn?hn+' ':'')+street,suburb:sub,postcode:p.postcode||'',state:({'New South Wales':'NSW',Victoria:'VIC',Queensland:'QLD','Australian Capital Territory':'ACT','South Australia':'SA','Western Australia':'WA',Tasmania:'TAS','Northern Territory':'NT'})[p.state]||p.state||''}})}catch(e){}
    if(!out.length){try{const r=await fetch('https://nominatim.openstreetmap.org/search?format=jsonv2&addressdetails=1&countrycodes=au&limit=6&q='+encodeURIComponent(q));const j=await r.json();
      out=j.map(x=>{const a=x.address||{};return {line:((a.house_number||num)?(a.house_number||num)+' ':'')+(a.road||x.name||''),suburb:a.suburb||a.town||a.village||a.city_district||a.city||'',postcode:a.postcode||'',state:a['ISO3166-2-lvl4']?a['ISO3166-2-lvl4'].split('-')[1]:(a.state||'')}})}catch(e){}}
    const seen=new Set();out=out.filter(o=>{const k=(o.line+o.suburb+o.postcode).toLowerCase();if(!o.line||seen.has(k))return false;seen.add(k);return true});
    /* fill missing postcodes from the local list */
    out.forEach(o=>{if(!o.postcode&&o.suburb){const m=SUBURBS.find(z=>z.s.toLowerCase()===o.suburb.toLowerCase());if(m)o.postcode=m.pc}});
    return this.cache[q]=out.slice(0,7)},
  local(q){q=q.trim().toLowerCase();if(!q)return [];return SUBURBS.filter(z=>z.s.toLowerCase().startsWith(q)||z.pc.startsWith(q)).slice(0,7).map(z=>({line:'',suburb:z.s,postcode:z.pc,state:'NSW'}))},
  full(o){return [o.line,[o.suburb,o.state,o.postcode].filter(Boolean).join(' ')].filter(Boolean).join(', ')},
  /* opts: {suburb:input, postcode:input, single:true (one-line field), mode:'street'|'suburb'} */
  attach(inp,opts={}){if(!inp||inp._ac)return;inp._ac=1;inp.setAttribute('autocomplete','off');
    const box=document.createElement('div');box.className='ac-box';box.hidden=true;const wrap=inp.parentElement;wrap.classList.add('ac-wrap');wrap.appendChild(box);
    let items=[],act=-1,tm=0,seq=0;
    const pick=o=>{if(opts.mode==='suburb'){inp.value=o.suburb;if(opts.postcode)opts.postcode.value=o.postcode}
      else if(opts.single)inp.value=this.full(o);else{inp.value=o.line;if(opts.suburb&&o.suburb)opts.suburb.value=o.suburb;if(opts.postcode&&o.postcode)opts.postcode.value=o.postcode}
      [inp,opts.suburb,opts.postcode].forEach(e=>e&&(e.dispatchEvent(new Event('input',{bubbles:true})),e.dispatchEvent(new Event('change',{bubbles:true}))));close();opts.onPick&&opts.onPick(o)};
    const close=()=>{box.hidden=true;act=-1};
    const draw=(st)=>{box.hidden=false;if(st){box.innerHTML=`<div class="ac-st">${st}</div>`;return}
      if(!items.length){box.innerHTML=`<div class="ac-st">No match — just type the full address.</div>`;return}
      box.innerHTML=items.map((o,i)=>`<button type="button" class="ac-i ${i===act?'on':''}" data-i="${i}">${icon(opts.mode==='suburb'?'pin':'home')}<span><b>${escRaw(opts.mode==='suburb'?o.suburb:o.line)}</b><small>${escRaw(opts.mode==='suburb'?[o.state,o.postcode].join(' '):[o.suburb,o.state,o.postcode].filter(Boolean).join(' '))}</small></span></button>`).join('')+(opts.mode==='suburb'?'':'<div class="ac-ft">Addresses © OpenStreetMap</div>');
      $$('.ac-i',box).forEach(b=>b.onmousedown=e=>{e.preventDefault();pick(items[+b.dataset.i])})};
    inp.addEventListener('input',e=>{if(e.isTrusted===false&&!e.inputType)return;clearTimeout(tm);const q=inp.value;
      if(opts.mode==='suburb'){items=this.local(q);items.length?draw():close();return}
      if(q.trim().length<3){close();return}const loc=this.local(q.replace(/^\d+\S*\s+/,''));draw('<span class="ac-sp"></span> Finding addresses…');
      tm=setTimeout(async()=>{const my=++seq;const r=await this.search(q);if(my!==seq)return;items=r.length?r:[];if(!items.length&&loc.length&&!/\d/.test(q))items=loc;act=-1;draw()},320)});
    inp.addEventListener('keydown',e=>{if(box.hidden||!items.length)return;if(e.key==='ArrowDown'||e.key==='ArrowUp'){e.preventDefault();act=(act+(e.key==='ArrowDown'?1:-1)+items.length)%items.length;draw()}else if(e.key==='Enter'&&act>-1){e.preventDefault();pick(items[act])}else if(e.key==='Escape')close()});
    inp.addEventListener('blur',()=>setTimeout(close,150));
  }
};
