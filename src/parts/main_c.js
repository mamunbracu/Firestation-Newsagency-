/* =====================================================================
   ACTIVITY LOG + NOTIFICATIONS
   ===================================================================== */
const TYPES={
  edit:{ico:'edit',c:'#2563eb',l:'Edit'},add:{ico:'plus',c:'#16a34a',l:'Added'},delete:{ico:'trash',c:'#dc2626',l:'Deleted'},move:{ico:'layers',c:'#7c3aed',l:'Reordered'},
  save:{ico:'save',c:'#0d9488',l:'Saved'},publish:{ico:'globe',c:'#d7261e',l:'Published'},login:{ico:'lock',c:'#f59e0b',l:'Signed in'},logout:{ico:'logout',c:'#6b7280',l:'Signed out'},
  import:{ico:'upload',c:'#0891b2',l:'Imported'},reset:{ico:'rotate',c:'#b91c1c',l:'Reset'},settings:{ico:'shield',c:'#475569',l:'Settings'},remote:{ico:'bell',c:'#db2777',l:'Live update'},order:{ico:'shopbag',c:'#16a34a',l:'New order'},discard:{ico:'x',c:'#6b7280',l:'Discarded'}
};
const FILTERS={all:['All',null],edit:['Edits',['edit']],structure:['Added / removed',['add','delete','move']],save:['Saves & publishing',['save','publish','import','reset','discard']],access:['Sign-ins',['login','logout','settings']],remote:['Live updates',['remote']]};
const Activity={
  list(){return ls.json(LS_ACT,[])},
  add(type,msg,extra={}){
    const e={id:Date.now().toString(36)+Math.random().toString(36).slice(2,6),t:Date.now(),type,msg,who:Admin.who(),...extra};
    const l=this.list();l.unshift(e);ls.set(LS_ACT,JSON.stringify(l.slice(0,500)));
    if(FB.on&&FB.user)FB.db.collection('activity').add(e).catch(()=>{});
    Notify.push(e);Admin.rerender(['overview','activity']);return e;
  },
  clear(){ls.set(LS_ACT,'[]')},
  csv(){const rows=[['Date','Time','Type','Who','Details']].concat(this.list().map(e=>{const d=new Date(e.t);return[d.toLocaleDateString('en-AU'),d.toLocaleTimeString('en-AU'),(TYPES[e.type]||{}).l||e.type,e.who||'',e.msg]}));return rows.map(r=>r.map(v=>`"${String(v).replace(/"/g,'""')}"`).join(',')).join('\n')}
};
const Notify={
  list(){return ls.json(LS_NOTIF,[])},
  save(l){ls.set(LS_NOTIF,JSON.stringify(l.slice(0,150)))},
  unread(){return this.list().filter(n=>!n.read).length},
  push(e){
    const l=this.list();if(l.some(n=>n.id===e.id))return;
    l.unshift({id:e.id,t:e.t||Date.now(),type:e.type,msg:e.msg,who:e.who,read:false});this.save(l);Admin.updateBadge();
    if(['save','publish','remote','import','reset','order'].includes(e.type))toast((e.type==='remote'?'🔔 ':'✓ ')+e.msg,3400);
    if(ls.get(LS_DESK)==='1'&&'Notification' in window&&Notification.permission==='granted'&&(document.hidden||e.type==='remote'||e.type==='order')){try{new Notification(C.brand.name+' — website',{body:e.msg,icon:$('#favicon').href})}catch(x){}}
  },
  markAll(){this.save(this.list().map(n=>({...n,read:true})));Admin.updateBadge()},
  clear(){this.save([]);Admin.updateBadge()}
};

/* =====================================================================
   ADMIN PANEL
   ===================================================================== */
const getP=(o,p)=>p.split('.').reduce((a,k)=>a==null?a:a[k],o);
const setP=(o,p,v)=>{const ks=p.split('.');let a=o;ks.slice(0,-1).forEach(k=>{if(a[k]==null)a[k]={};a=a[k]});a[ks[ks.length-1]]=v};
const F=(k,l,t='text',x={})=>({k,l,t,...x});
const LINK_HELP='Use a page like #/contact or #/shop/stationery-and-school, a full https:// link, tel:+612… or mailto:…';
const TABS=[
 {id:'overview',label:'Dashboard',icon:'chart',special:true},
 {id:'activity',label:'Activity log',icon:'activity',special:true},
 {id:'orders',label:'Order history',icon:'shopbag',special:true},
 {id:'payments',label:'Payments',icon:'card',special:true},
 {id:'finance',label:'Finance tracker',icon:'wallet',special:true},
 {id:'products',label:'Product table',icon:'table',special:true},
 {id:'site',label:'Site settings',icon:'settings',special:true},
 {sep:true},
 {id:'brand',site:true,short:'Name, logo & colours',c:'#d7261e',label:'Branding & logo',icon:'palette',hint:'Business name, logo, colours, theme and search-engine text.',fields:[
   F('_logos','Logo library','logolib'),
   {t:'group',l:'Name & logo text',fields:[F('brand.name','Business name'),F('brand.logoLine1','Logo line 1'),F('brand.logoLine2','Logo line 2'),F('brand.initials','Initials (for monogram logos)'),F('brand.since','Established year'),F('brand.showNameInNav','Show name text next to square logos','toggle')]},
   {t:'group',l:'Colours & theme',fields:[F('brand.primary','Primary (red)','color'),F('brand.dark','Dark','color'),F('brand.accent','Accent (yellow)','color'),F('brand.cream','Light background','color'),F('brand.defaultTheme','Default theme for visitors','select',{opts:[...Object.keys(THEMES),'auto']}),F('brand.themePicker','Let visitors choose a colour theme','toggle')]},
   {t:'group',l:'Search engines & browser tab',fields:[F('meta.title','Page title'),F('meta.description','Description','textarea')]}
 ]},
 {id:'nav',site:true,short:'Menu & top bar',c:'#475569',label:'Sidebar & menu',icon:'sidebar',hint:'The sidebar shows on big screens; on phones it opens from the menu button. The search bar and theme switch sit in the top bar.',fields:[
   F('nav','Menu pages','list',{title:'label',item:[F('label','Label'),F('icon','Icon','icon'),F('art','Illustration on the home tiles','art'),F('desc','Short description (home tiles)'),F('href','Page link','text',{h:'Pages: #/shop, #/lotto, #/drinks, #/parcels, #/services, #/wholesale, #/gallery, #/about, #/news, #/hours, #/contact — or a category like #/shop/stationery-and-school, or any https:// link'}),F('show','Visible','toggle')],make:()=>({label:'New link',href:'#/contact',icon:'star',art:'store',desc:'',show:true})}),
   {t:'group',l:'Sidebar card',fields:[F('sidebar.cardTitle','Card title (empty = hide)'),F('sidebar.cardText','Card text'),F('sidebar.cardBtn','Button text'),F('sidebar.cardHref','Button link','text',{h:LINK_HELP})]},
   {t:'group',l:'Announcement bar (very top)',fields:[F('topbar.show','Show announcement bar','toggle'),F('topbar.text','Text'),F('topbar.linkText','Link text'),F('topbar.link','Link','text',{h:LINK_HELP})]}
 ]},
 {id:'sections',site:true,short:'Show, hide & order',c:'#7c3aed',label:'Home page blocks',icon:'layers',hint:'Choose which blocks appear on the home page and in what order. The hero always comes first. Every other page (Shop, Lotto, About…) has its own address and appears in the menu.',fields:[F('sections','Home page blocks','sections')]},
 {id:'hero',site:true,short:'Big banner at the top',c:'#f59e0b',label:'Hero (top)',icon:'star',hint:'The first thing visitors see. Use | in the headline to break it into two lines.',fields:[
   F('hero.eyebrow','Small label'),F('hero.title','Headline (use | for a new line)'),F('hero.subtitle','Sub text','textarea'),
   {t:'group',l:'Buttons',fields:[F('hero.btn1Label','Button 1 text'),F('hero.btn1Href','Button 1 link','text',{h:LINK_HELP}),F('hero.btn2Label','Button 2 text'),F('hero.btn2Href','Button 2 link','text',{h:LINK_HELP})]},
   F('hero.badges','Badges (one per line)','strings'),F('hero.show3d','Show 3D floating objects','toggle'),
   {t:'group',l:'Scrolling banner',fields:[F('ticker.show','Show banner','toggle'),F('ticker.items','Words (one per line)','strings')]}
 ]},
 {id:'essentials',site:true,short:'New-in-store shelf',c:'#db2777',label:'Everyday essentials',icon:'sparkles',hint:'The 3D "New in store" shelf on the home page. Each card can link to a shop aisle.',fields:[F('essentials.eyebrow','Small label'),F('essentials.title','Title'),F('essentials.text','Intro','textarea'),F('essentials.items','Cards','list',{title:'title',item:[F('title','Title'),F('text','Short text'),F('icon','Icon','icon'),F('art','Illustration (when no photo)','art'),F('img','Photo','image'),F('color','Colour','color'),F('link','Link','text',{h:LINK_HELP})],make:()=>({title:'New card',text:'',icon:'star',art:'store',img:'',color:'#d7261e',link:'#/shop'})})]},
 {id:'shop',label:'Shop & products',icon:'cart',hint:'Stationery, lottery, magazines, newspapers, confectionery, supermarket, wholesale… add as many as you like.',fields:[
   {t:'group',l:'Online shop & checkout',fields:[F('shop.settings.enabled','Online shopping cart on','toggle'),F('shop.settings.orderEmail','Orders email (receives order emails)'),F('shop.settings.pickup','Click & collect','toggle'),F('shop.settings.pickupNote','Pickup note'),F('shop.settings.delivery','Local delivery','toggle'),F('shop.settings.deliveryFee','Delivery fee ($)'),F('shop.settings.freeOver','Free delivery over ($, 0 = never)'),F('shop.settings.postcodes','Delivery postcodes (comma separated)'),F('shop.settings.deliveryNote','Delivery note'),F('shop.settings.minOrder','Minimum order ($)'),F('shop.settings.payInStore','Payment: pay in store','toggle'),F('shop.settings.paypal','Payment: PayPal & cards','toggle'),F('shop.settings.paypalClientId','PayPal Client ID (Live)','text',{h:'From developer.paypal.com → Apps & Credentials → your Live app. Cards are accepted through PayPal.'}),F('shop.settings.bank','Payment: bank transfer','toggle'),F('shop.settings.bankDetails','Bank details shown after ordering','textarea'),F('shop.settings.terms','Checkout small print','textarea')]},
   F('shop.eyebrow','Small label'),F('shop.title','Title'),F('shop.subtitle','Intro','textarea'),
   F('shop.items','Categories (aisles)','list',{title:'title',item:[F('title','Name'),F('id','Page address','text',{h:'Used in the link: #/shop/this-address. Lowercase words with dashes.'}),F('desc','Description','textarea'),F('icon','Icon','icon'),F('art','Card icon','art'),F('color','Colour','color'),F('noCart','In store only (no online orders)','toggle'),F('img','Photo (optional)','image'),F('link','Send to another page instead (optional)','text',{h:'Leave empty to open this category\'s product page. Example: #/lotto'}),F('products','Products in this aisle','list',{title:'name',item:[F('name','Product name'),F('desc','Short description','textarea'),F('price','Price (e.g. $4.50) — items with a price can be bought online'),F('tag','Badge (optional, e.g. New, Popular)'),F('show','Product card shows','select',{o:[['icon','Icon'],['image','Image (photo)']]}),F('art','Icon','art'),F('img','Image (used when "Image" is chosen)','image')],make:()=>({name:'New product',desc:'',price:'',tag:'',show:'icon',art:'store',img:''})})],make:()=>({id:'new-aisle-'+Date.now().toString(36).slice(-4),icon:'star',title:'New aisle',desc:'',art:'store',img:'',color:'#d7261e',link:'',products:[]})})
 ]},
 {id:'lotto',site:true,short:'Games & draw days',c:'#16a34a',label:'Lotto & scratchies',icon:'ticket',hint:'Each game is a flip card: artwork and draw days on the front, how to play on the back. Draw days like "Monday, Wednesday & Friday" or "Every day" power the "Draw today" badges.',fields:[
   {t:'group',l:'Home page "Play the draw" tiles',fields:[F('lotto.drawEyebrow','Small label'),F('lotto.drawTitle','Title'),F('lotto.drawNote','Line under each game')]},
   F('lotto.eyebrow','Small label'),F('lotto.title','Title'),F('lotto.text','Intro','textarea'),
   F('lotto.games','Games','list',{title:'name',item:[F('name','Game'),F('tag','Short tag'),F('days','Draw days'),F('color','Card colour','color'),F('img','Game artwork / logo','image'),F('how','How to play','textarea'),F('pick','How to pick'),F('divisions','Prize divisions'),F('odds','Top prize odds')],make:()=>({name:'New game',tag:'',days:'Saturday',color:'#2563eb',img:'',how:'',pick:'',divisions:'',odds:''})}),
   F('lotto.international','International entries (separate with ·)'),F('lotto.scratchTitle','Scratchies title'),F('lotto.scratchPrices','Scratchie prices (one per line)','strings'),F('lotto.scratchReveal','Hidden message under the scratch card'),F('lotto.syndicateText','Syndicates text','textarea'),F('lotto.warning','Responsible gambling message','textarea')
 ]},
 {id:'drinks',site:true,short:'Fridge & cans',c:'#0891b2',label:'Drinks',icon:'drink',hint:'The fridge section with spinning 3D cans.',fields:[
   F('drinks.eyebrow','Small label'),F('drinks.title','Title'),F('drinks.text','Text','textarea'),F('drinks.chips','Drink types (one per line)','strings'),
   F('drinks.cans','3D cans (up to 3)','list',{title:'label',max:3,item:[F('label','Can label'),F('color','Can colour','color')],make:()=>({label:'COLD',color:'#2a6df4'})}),
   F('drinks.btnLabel','Button text'),F('drinks.btnHref','Button link','text',{h:LINK_HELP})
 ]},
 {id:'parcels',site:true,short:'Parcel steps',c:'#b45309',label:'Parcel services',icon:'box',hint:'The parcel section with the rotating 3D box.',fields:[
   F('parcels.eyebrow','Small label'),F('parcels.title','Title'),F('parcels.text','Text','textarea'),
   F('parcels.steps','Steps','list',{title:'title',item:[F('title','Step title'),F('text','Step text')],make:()=>({title:'New step',text:''})}),
   F('parcels.points','Ticked points (one per line)','strings'),F('parcels.boxLabel','Label on the 3D box'),F('parcels.btnLabel','Button text'),F('parcels.btnHref','Button link','text',{h:LINK_HELP})
 ]},
 {id:'services',site:true,short:'All service cards',c:'#2563eb',label:'Services',icon:'card',hint:'Every service card on the Services page (and the highlights on the home page).',fields:[F('services.eyebrow','Small label'),F('services.title','Title'),F('services.text','Intro','textarea'),F('services.items','Services','list',{title:'title',item:[F('title','Name'),F('text','Short text'),F('points','Bullet points (one per line)','strings'),F('icon','Icon','icon'),F('art','Illustration (when no photo)','art'),F('img','Photo (optional)','image'),F('color','Accent colour','color'),F('link','Button link (optional)','text',{h:LINK_HELP})],make:()=>({icon:'star',art:'store',title:'New service',text:'',points:[],link:'',img:''})})]},
 {id:'wholesale',site:true,short:'Bulk supply',c:'#0d9488',label:'Wholesale',icon:'truck',hint:'Bulk supply for businesses.',fields:[F('wholesale.eyebrow','Small label'),F('wholesale.title','Title'),F('wholesale.text','Text','textarea'),F('wholesale.points','What you supply (one per line)','strings'),F('wholesale.btnLabel','Button text'),F('wholesale.btnHref','Button link','text',{h:LINK_HELP})]},
 {id:'gallery',site:true,short:'Photos',c:'#9333ea',label:'3D gallery',icon:'image',hint:'Photos in the spinning 3D ring. Upload photos or paste image links.',fields:[F('gallery.eyebrow','Small label'),F('gallery.title','Title'),F('gallery.text','Text'),F('gallery.items','Photos','list',{title:'caption',item:[F('img','Photo','image'),F('caption','Caption')],make:()=>({img:'',caption:'New photo'})})]},
 {id:'about',site:true,short:'Your story',c:'#ea580c',label:'About',icon:'home',hint:'Your story, numbers and the sister-store card.',fields:[
   F('about.eyebrow','Small label'),F('about.title','Title'),F('about.text','Story (blank line = new paragraph)','textarea'),F('about.img','Photo','image'),
   F('about.stats','Numbers','list',{title:'label',item:[F('value','Number (e.g. 1987, 1000+)'),F('label','Label')],make:()=>({value:'10',label:'New stat'})}),
   F('about.values','Values cards','list',{title:'title',item:[F('icon','Icon','icon'),F('title','Title'),F('text','Text')],make:()=>({icon:'star',title:'New value',text:''})}),
   {t:'group',l:'What we offer & call to action',fields:[F('about.offerTitle','Offer heading'),F('about.offer','What we offer (one per line)','strings'),F('about.ctaTitle','Call-to-action title'),F('about.ctaText','Call-to-action text','textarea')]},
   {t:'group',l:'Sister store',fields:[F('about.sisterShow','Show sister store card','toggle'),F('about.sisterTitle','Title'),F('about.sisterText','Text','textarea'),F('about.sisterLink','Link'),F('about.sisterBtn','Button text')]}
 ]},
 {id:'news',site:true,short:'Announcements',c:'#e11d48',label:'Announcements',icon:'news',hint:'Newest date shows first.',fields:[F('news.eyebrow','Small label'),F('news.title','Title'),F('news.items','Posts','list',{title:'title',item:[F('date','Date','date'),F('tag','Tag'),F('title','Title'),F('text','Text','textarea')],make:()=>({date:todayIso(),tag:'News',title:'New announcement',text:''})})]},
 {id:'hours',site:true,short:'Opening times',c:'#0f766e',label:'Opening hours',icon:'clock',hint:'Weekly hours power the calendar, the sidebar progress ring and every "Open now" badge (Sydney time). Add special dates for public holidays.',fields:[
   F('hours.eyebrow','Small label'),F('hours.title','Title'),F('hours.text','Intro','textarea'),
   F('contact.schedule','Weekly hours','schedule'),
   F('hours.special','Special / holiday hours','list',{title:'label',item:[F('date','Date','date'),F('label','Label (e.g. Christmas Day)'),F('open','Opens','time'),F('close','Closes','time'),F('closed','Closed all day','toggle')],make:()=>({date:todayIso(),label:'Public holiday',open:'09:00',close:'17:00',closed:false})}),
   F('hours.note','Note under the calendar')
 ]},
 {id:'contact',site:true,short:'Address, map & form',c:'#dc2626',label:'Contact',icon:'pin',hint:'Address, phone, email, map and the contact form.',fields:[
   F('contact.eyebrow','Small label'),F('contact.title','Title'),F('contact.address','Address'),F('contact.frontNote','Front entrance note'),F('contact.rear','Second entrance / note'),F('contact.phone','Phone'),F('contact.email','Email'),F('contact.mapQuery','Map search text'),
   {t:'group',l:'Contact form',fields:[F('contact.formShow','Show contact form','toggle'),F('contact.formTitle','Form title')]},
   {t:'group',l:'Home page visit band',fields:[F('visit.title','Title'),F('visit.text','Text')]}
 ]},
 {id:'footer',site:true,short:'Footer & social links',c:'#334155',label:'Footer & social',icon:'globe',hint:'Leave a social link empty to hide it.',fields:[F('footer.text','About text','textarea'),F('footer.copyright','Copyright ({year} = current year)'),F('footer.social','Social links','list',{title:'network',item:[F('network','Network','select',{opts:['facebook','instagram','tiktok','youtube','google']}),F('url','Link')],make:()=>({network:'instagram',url:''})})]},
 {sep:true},
 {id:'data',label:'Data & publish',icon:'database',special:true}
];
const KEYTAB={essentials:'Everyday essentials',visit:'Home page blocks',brand:'Branding & logo',meta:'Branding & logo',nav:'Sidebar & menu',sidebar:'Sidebar & menu',topbar:'Sidebar & menu',navCta:'Sidebar & menu',sections:'Sections & order',hero:'Hero',ticker:'Hero',shop:'Shop categories',lotto:'Lotto & scratchies',drinks:'Drinks',parcels:'Parcel services',services:'Quick services',wholesale:'Wholesale',gallery:'3D gallery',about:'About',news:'Announcements',hours:'Opening hours',contact:'Contact & hours',footer:'Footer & social'};
function diffTabs(a,b){const out=new Set();Object.keys({...a,...b}).forEach(k=>{if(k==='_ts')return;if(JSON.stringify(a[k])!==JSON.stringify(b[k]))out.add(KEYTAB[k]||k)});return[...out]}
const meta=()=>ls.json(LS_META,{});const setMeta=o=>ls.set(LS_META,JSON.stringify({...meta(),...o}));

/* =====================================================================
   3D STAFF LOGIN (Three.js) + timed loader
   ===================================================================== */
const LS_LOADSECS='fsn_login_secs_v2';
const Login3D={
  el:null,three:null,
  secs(){const v=parseFloat(ls.get(LS_LOADSECS,'2'));return isNaN(v)?2:Math.max(1,Math.min(10,v))},
  open(){
    if(this.el)return;
    const fbMode=FB.on,el=document.createElement('div');el.className='l3d';el.setAttribute('role','dialog');el.setAttribute('aria-label','Staff login');
    el.innerHTML=`<div class="l3d-canvas" aria-hidden="true"></div><div class="l3d-vignette"></div>
      <button type="button" class="l3d-x" aria-label="Close staff login">${icon('x')}</button>
      <div class="l3d-card">
        <div class="l3d-brand"><span class="brand-mark">${logoHTML(C.brand).inner}</span><div><b>${esc(C.brand.logoLine1)}</b><small>${esc(C.brand.logoLine2)} · STAFF</small></div></div>
        <div class="l3d-pane l3d-login">
          <h2>Welcome back 👋</h2><p>${fbMode?'Sign in with your staff account to manage the website.':'Enter your staff PIN to manage the website.'}</p>
          ${fbMode?`<form class="l3d-form" autocomplete="on"><label>Email<input type="email" name="email" required autocomplete="username"></label><label>Password<input type="password" name="pw" required autocomplete="current-password"></label><div class="l3d-err" role="alert"></div><button class="l3d-go" type="submit">${icon('lock')} Sign in</button></form>`
          :`<div class="l3d-dots">${'<i></i>'.repeat(Math.max(4,Admin.pin().length))}</div><div class="l3d-err" role="alert"></div><div class="l3d-pad">${[1,2,3,4,5,6,7,8,9].map(n=>`<button type="button" data-k="${n}">${n}</button>`).join('')}<button type="button" data-k="del" aria-label="Delete">⌫</button><button type="button" data-k="0">0</button><button type="button" data-k="ok" class="ok" aria-label="Sign in">${icon('arrow')}</button></div><small class="l3d-hint">Tip: you can type the PIN on your keyboard</small>`}
        </div>
        <div class="l3d-pane l3d-load" hidden>
          <div class="l3d-ring"><svg viewBox="0 0 120 120"><circle cx="60" cy="60" r="52" class="bg"/><circle cx="60" cy="60" r="52" class="fg" pathLength="100"/></svg><div><b data-pct>0%</b><small data-left></small></div></div>
          <h2 data-step>Verifying credentials…</h2>
          <ul class="l3d-steps">${['Verifying credentials','Loading website content','Syncing activity & notifications','Preparing editor tools','Opening your dashboard'].map(s=>`<li>${icon('check')}<span>${s}</span></li>`).join('')}</ul>
          <div class="l3d-bar"><i></i></div>
        </div>
      </div>`;
    document.body.appendChild(el);this.el=el;document.body.classList.add('lock');
    requestAnimationFrame(()=>el.classList.add('show'));
    this.startThree();
    $('.l3d-x',el).onclick=()=>this.close();
    this.kd=e=>{if(e.key==='Escape'&&!this.loading)this.close()};addEventListener('keydown',this.kd);
    const err=$('.l3d-err',el),card=$('.l3d-card',el);
    const fail=msg=>{err.textContent=msg;card.classList.remove('shake');void card.offsetWidth;card.classList.add('shake');this.three&&this.three.pulse('#ef4444')};
    if(fbMode){const f=$('.l3d-form',el);setTimeout(()=>f.email.focus(),400);f.onsubmit=async e=>{e.preventDefault();err.textContent='';try{await FB.auth.signInWithEmailAndPassword(f.email.value.trim(),f.pw.value);this.success()}catch(x){fail(x.message.replace('Firebase: ',''))}};return}
    let val='';const dots=$$('.l3d-dots i',el),pinLen=Admin.pin().length;
    const paint=()=>dots.forEach((d,k)=>d.classList.toggle('on',k<val.length));
    const tryPin=()=>{if(val===Admin.pin()){sessionStorage.setItem(SS_AUTH,'1');this.success()}else{fail('Wrong PIN — try again.');val='';setTimeout(paint,200)}};
    const key=k=>{if(this.loading)return;err.textContent='';if(k==='del')val=val.slice(0,-1);else if(k==='ok'){tryPin();return}else if(val.length<12){val+=k;this.three&&this.three.pulse()}paint();if(val.length===pinLen&&val===Admin.pin())tryPin()};
    $$('.l3d-pad button',el).forEach(b=>b.onclick=()=>key(b.dataset.k));
    this.kp=e=>{if(!this.el)return;if(/^\d$/.test(e.key))key(e.key);else if(e.key==='Backspace')key('del');else if(e.key==='Enter'){e.preventDefault();key('ok')}};addEventListener('keydown',this.kp);
  },
  success(){
    this.loading=true;const el=this.el,secs=this.secs();Admin.authed=true;
    Activity.add('login',`${Admin.who()} signed in`);
    $('.l3d-login',el).hidden=true;const L=$('.l3d-load',el);L.hidden=false;el.classList.add('loading');
    this.three&&this.three.unlock();
    const fg=$('.fg',L),pct=$('[data-pct]',L),left=$('[data-left]',L),step=$('[data-step]',L),items=$$('.l3d-steps li',L),bar=$('.l3d-bar i',L);
    const names=['Verifying credentials…','Loading website content…','Syncing activity & notifications…','Preparing editor tools…','Opening your dashboard…'];
    const t0=performance.now(),dur=Math.max(.6,secs)*1000;
    const loop=t=>{if(!this.el)return;const p=Math.min(1,(t-t0)/dur),e=p,v=Math.round(e*100);
      fg.style.strokeDashoffset=100-v;pct.textContent=v+'%';bar.style.width=v+'%';left.textContent=p<1?Math.ceil((dur-(t-t0))/1000)+'s left':'Ready';
      const si=Math.min(4,Math.floor(e*5));step.textContent=names[si];items.forEach((li,i)=>{li.classList.toggle('done',i<si||p>=1);li.classList.toggle('now',i===si&&p<1)});
      this.three&&this.three.progress(e);
      if(p<1)requestAnimationFrame(loop);else setTimeout(()=>this.finish(),150)};
    requestAnimationFrame(loop);
  },
  finish(){this.loading=false;const el=this.el;el.classList.add('done');setTimeout(()=>{this.close(true);Admin.mount();renderPage()},250)},
  close(keep){
    const el=this.el;if(!el)return;this.el=null;removeEventListener('keydown',this.kd);removeEventListener('keydown',this.kp);
    el.classList.remove('show');setTimeout(()=>{this.three&&this.three.dispose();this.three=null;el.remove();if(!$('.adm-drawer'))document.body.classList.remove('lock')},450);
    if(!keep&&location.hash==='#admin')history.replaceState(null,'',location.pathname+location.search+'#/');
  },
  startThree(){
    const host=$('.l3d-canvas',this.el);if(!window.THREE||reduceMotion){host.classList.add('flat');return}
    try{
    const T=THREE,cv=document.createElement('canvas');host.appendChild(cv);
    const r=new T.WebGLRenderer({canvas:cv,antialias:true,alpha:true});r.setPixelRatio(Math.min(devicePixelRatio,1.75));
    const V=themeVars(themeId()),P=new T.Color(V['--red']),A=new T.Color(V['--accent']);
    const sc=new T.Scene();sc.fog=new T.FogExp2(0x07060a,.035);const cam=new T.PerspectiveCamera(45,1,.1,200);cam.position.set(0,0,14);
    sc.add(new T.AmbientLight(0xffffff,.45));const kl=new T.PointLight(P,2.2,60);kl.position.set(-8,6,10);sc.add(kl);const fl=new T.PointLight(A,1.6,60);fl.position.set(8,-4,8);sc.add(fl);const dl=new T.DirectionalLight(0xffffff,.8);dl.position.set(0,10,12);sc.add(dl);
    // lock
    const lock=new T.Group();sc.add(lock);
    const metal=new T.MeshStandardMaterial({color:P,metalness:.75,roughness:.25,emissive:P,emissiveIntensity:.08});
    const steel=new T.MeshStandardMaterial({color:0xd7dbe0,metalness:.95,roughness:.18});
    const body=new T.Mesh(new T.BoxGeometry(3.2,2.6,1.1,4,4,4),metal);lock.add(body);
    const plate=new T.Mesh(new T.CylinderGeometry(.55,.55,.2,40),new T.MeshStandardMaterial({color:A,metalness:.8,roughness:.25}));plate.rotation.x=Math.PI/2;plate.position.z=.6;lock.add(plate);
    const hole=new T.Mesh(new T.CylinderGeometry(.16,.16,.3,24),new T.MeshBasicMaterial({color:0x111111}));hole.rotation.x=Math.PI/2;hole.position.set(0,.06,.66);lock.add(hole);
    const slot=new T.Mesh(new T.BoxGeometry(.12,.42,.3),new T.MeshBasicMaterial({color:0x111111}));slot.position.set(0,-.2,.66);lock.add(slot);
    const shackle=new T.Group();lock.add(shackle);shackle.position.set(0,1.3,0);
    const arc=new T.Mesh(new T.TorusGeometry(1.05,.22,20,48,Math.PI),steel);arc.position.y=.9;shackle.add(arc);
    const legL=new T.Mesh(new T.CylinderGeometry(.22,.22,.9,20),steel);legL.position.set(-1.05,.45,0);shackle.add(legL);
    const legR=legL.clone();legR.position.x=1.05;shackle.add(legR);
    // rings
    const rings=[];[[4.2,A,.04],[5.2,P,.03],[6.4,0xffffff,.02]].forEach(([rad,c,th],i)=>{const m=new T.Mesh(new T.TorusGeometry(rad,th,8,160),new T.MeshBasicMaterial({color:c,transparent:true,opacity:.35}));m.rotation.x=1.1+i*.25;m.rotation.y=i*.6;sc.add(m);rings.push(m)});
    // orbiting balls
    const balls=[];const cols=[0xfacc15,0xef4444,0x3b82f6,0x22c55e,0xa855f7,0xf97316];
    cols.forEach((c,i)=>{const b=new T.Mesh(new T.SphereGeometry(.32,28,20),new T.MeshStandardMaterial({color:c,metalness:.2,roughness:.25}));b.userData={a:i/cols.length*Math.PI*2,rad:4.2+(i%2)*1,sp:.35+i*.04,tilt:1.1+(i%3)*.2};sc.add(b);balls.push(b)});
    // particles
    const N=1600,g=new T.BufferGeometry(),pos=new Float32Array(N*3),spd=new Float32Array(N);
    for(let i=0;i<N;i++){const rr=6+Math.random()*40,th=Math.random()*Math.PI*2,ph=(Math.random()-.5)*Math.PI;pos[i*3]=Math.cos(th)*Math.cos(ph)*rr;pos[i*3+1]=Math.sin(ph)*rr*.6;pos[i*3+2]=Math.sin(th)*Math.cos(ph)*rr-10;spd[i]=.2+Math.random()}
    g.setAttribute('position',new T.BufferAttribute(pos,3));
    const pm=new T.PointsMaterial({size:.09,color:0xffffff,transparent:true,opacity:.75,depthWrite:false});const pts=new T.Points(g,pm);sc.add(pts);
    let mx=0,my=0,tx=0,ty=0,alive=true,unlocked=0,prog=0,pulse=0,pulseCol=A.clone();
    const mv=e=>{tx=e.clientX/innerWidth-.5;ty=e.clientY/innerHeight-.5};addEventListener('pointermove',mv);
    const rs=()=>{const w=host.clientWidth,h=host.clientHeight;r.setSize(w,h,false);cam.aspect=w/h;cam.updateProjectionMatrix();lock.position.x=w>900?3.6:0;lock.position.y=w>900?0:2.6;lock.scale.setScalar(w>900?1:.62)};rs();addEventListener('resize',rs);
    const t0=performance.now();
    const loop=t=>{if(!alive)return;requestAnimationFrame(loop);const s=(t-t0)/1000;mx+=(tx-mx)*.05;my+=(ty-my)*.05;
      lock.rotation.y=Math.sin(s*.6)*.45+mx*.8+prog*Math.PI*4;lock.rotation.x=my*.4+Math.sin(s*.8)*.05;lock.position.z=prog*3;
      shackle.position.y=1.3+unlocked*1.1;shackle.rotation.y=unlocked*-1.2;
      rings.forEach((m,i)=>{m.rotation.z+=(.002+i*.001)*(1+prog*12)});
      balls.forEach(b=>{const u=b.userData;u.a+=.006*u.sp*(1+prog*10);b.position.set(lock.position.x+Math.cos(u.a)*u.rad,lock.position.y+Math.sin(u.a)*u.rad*Math.cos(u.tilt),Math.sin(u.a)*u.rad*Math.sin(u.tilt));b.rotation.y+=.02});
      const p=g.attributes.position.array;for(let i=0;i<N;i++){p[i*3+2]+=spd[i]*(.02+prog*.9);if(p[i*3+2]>14)p[i*3+2]=-40}g.attributes.position.needsUpdate=true;pts.rotation.z=s*.02;
      pm.size=.09+prog*.08;
      if(pulse>0){pulse=Math.max(0,pulse-.03);metal.emissive.copy(pulseCol);metal.emissiveIntensity=.08+pulse*.9}else{metal.emissive.copy(P);metal.emissiveIntensity=.08+prog*.4}
      cam.position.x=mx*1.2;cam.position.y=-my*1.2;cam.lookAt(0,0,0);r.render(sc,cam)};
    requestAnimationFrame(loop);
    this.three={pulse:c=>{pulse=1;pulseCol=new T.Color(c||V['--accent'])},unlock:()=>{const s0=performance.now();const a=t=>{const p=Math.min(1,(t-s0)/900);unlocked=1-Math.pow(1-p,3);if(p<1)requestAnimationFrame(a)};requestAnimationFrame(a);pulse=1;pulseCol=new T.Color('#22c55e')},progress:e=>{prog=e},
      dispose:()=>{alive=false;removeEventListener('pointermove',mv);removeEventListener('resize',rs);try{r.dispose();r.forceContextLoss()}catch(e){}}};
    }catch(e){console.warn('3D login unavailable',e);host.classList.add('flat')}
  }
};

const Admin={
  root:null,tab:'overview',dirty:false,pending:{},snapshot:null,actFilter:'all',actQuery:'',
  who(){return FB.on&&FB.user?FB.user.email:'Staff (PIN)'},
  isAuthed(){return FB.on?!!FB.user:sessionStorage.getItem(SS_AUTH)==='1'},
  pin(){return ls.get(LS_PIN)||DEFAULT_PIN},
  open(){if(this.root&&$('.adm-drawer',this.root))return;this.mount()},
  close(force){const d=$('.adm-drawer',this.root),o=$('.adm-overlay',this.root);if(!force&&this.dirty&&!confirm('You have unsaved changes. Go back to the website without saving? (They stay until you reload.)'))return;document.body.classList.remove('adm-full','lock');this.flushEdits();d&&d.classList.remove('show');o&&o.classList.remove('show');setTimeout(()=>{this.root.innerHTML='';this.fab()},350);if(location.hash==='#admin')history.replaceState(null,'',location.pathname+location.search)},
  fab(){if(!this.isAuthed()||!this.root)return;const f=document.createElement('div');f.className='adm-fab';f.innerHTML=`<button type="button">${icon('edit')} Edit website<span class="adm-badge" data-badge></span></button>`;f.onclick=()=>{f.remove();this.mount()};this.root.appendChild(f);this.updateBadge()},
  async mount(){
    this.root=$('#admin-root');this.root.innerHTML='';
    try{await fbInit()}catch(e){console.warn(e)}
    if(!this.isAuthed()){this.root.innerHTML='';Login3D.open();return}
    const ov=document.createElement('div');ov.className='adm-overlay';ov.onclick=()=>this.close();
    const d=document.createElement('aside');d.className='adm-drawer';d.setAttribute('role','dialog');d.setAttribute('aria-label','Website admin');
    this.root.append(ov,d);this.authed=this.isAuthed();
    if(!this.snapshot)this.snapshot=clone(C);
    this.authed?this.renderPanel(d):this.renderLogin(d);
    document.body.classList.add('adm-full','lock');scrollTo(0,0);
    requestAnimationFrame(()=>{ov.classList.add('show');d.classList.add('show')});
  },
  authChanged(){if(!this.root)return;const d=$('.adm-drawer',this.root);if(!d)return;const a=this.isAuthed();if(a!==this.authed){this.authed=a;if(a){Activity.add('login',`${this.who()} signed in`);this.renderPanel(d)}else this.renderLogin(d)}},
  renderLogin(d){
    d.classList.add('mini');const fbMode=FB.on;
    d.innerHTML=`<div class="adm-head"><h2>${icon('lock')} Staff login</h2><button class="adm-ib" data-x aria-label="Close">${icon('x')}</button></div>
    <form class="adm-login" autocomplete="off">${fbMode?`<p>Sign in with your staff account to edit the website.</p><div class="adm-f"><label>Email</label><input type="email" name="email" required autocomplete="username"></div><div class="adm-f"><label>Password</label><input type="password" name="pw" required autocomplete="current-password"></div><div class="adm-err"></div><button class="adm-btn pri" type="submit" style="justify-content:center">${icon('lock')} Sign in</button>`
    :`<p style="text-align:center">Enter the staff PIN to edit the website.</p><div class="pin-dots">${'<i></i>'.repeat(Math.max(4,this.pin().length))}</div><input type="password" name="pw" inputmode="numeric" aria-label="PIN" style="position:absolute;opacity:0;pointer-events:none;width:1px"><div class="adm-err" style="text-align:center"></div><div class="pin-pad">${[1,2,3,4,5,6,7,8,9].map(n=>`<button type="button" data-k="${n}">${n}</button>`).join('')}<button type="button" data-k="del" aria-label="Delete">⌫</button><button type="button" data-k="0">0</button><button type="button" data-k="ok" aria-label="Enter" style="background:var(--red);color:#fff;border-color:var(--red)">✓</button></div>`}</form>`;
    $('[data-x]',d).onclick=()=>this.close();
    const f=$('form',d),err=$('.adm-err',f);
    if(fbMode){setTimeout(()=>f.email.focus(),300);f.onsubmit=async e=>{e.preventDefault();err.textContent='';try{await FB.auth.signInWithEmailAndPassword(f.email.value.trim(),f.pw.value)}catch(x){err.textContent=x.message.replace('Firebase: ','');f.classList.remove('shake');void f.offsetWidth;f.classList.add('shake')}};return}
    let val='';const dots=$$('.pin-dots i',f),pinLen=this.pin().length;
    const paint=()=>dots.forEach((i,k)=>i.classList.toggle('on',k<val.length));
    const tryPin=()=>{if(val===this.pin()){sessionStorage.setItem(SS_AUTH,'1');this.authed=true;Activity.add('login',`Signed in with PIN`);this.renderPanel(d);renderPage()}else{err.textContent='Wrong PIN — try again.';const p=$('.pin-dots',f);p.classList.remove('shake');void p.offsetWidth;p.classList.add('shake');val='';setTimeout(paint,250)}};
    const key=k=>{err.textContent='';if(k==='del')val=val.slice(0,-1);else if(k==='ok'){tryPin();return}else if(val.length<12)val+=k;paint();if(val.length===pinLen&&val===this.pin())tryPin()};
    $$('.pin-pad button',f).forEach(b=>b.onclick=()=>key(b.dataset.k));
    const kd=e=>{if(!d.isConnected||!$('.pin-pad',d)){removeEventListener('keydown',kd);return}if(/^\d$/.test(e.key))key(e.key);else if(e.key==='Backspace')key('del');else if(e.key==='Enter'){e.preventDefault();key('ok')}};
    addEventListener('keydown',kd);
    f.onsubmit=e=>{e.preventDefault();tryPin()};
  },
  renderPanel(d){
    d.classList.remove('mini');
    d.innerHTML=`<div class="adm-head"><button class="adm-ib adm-menu" data-menu aria-label="Editor menu" aria-expanded="false">${icon('menu')}</button><h2>${icon('edit')} <span data-title>Website editor</span> <span class="tag">${FB.on?'LIVE':'LOCAL'}</span></h2>
      <button class="adm-ib" data-bell aria-label="Notifications" title="Notifications">${icon('bell')}<span class="adm-badge" data-badge></span></button>
      <button class="adm-ib" data-theme-toggle aria-label="Colour theme" title="Colour theme">${icon('palette')}</button>
      <button class="adm-ib" data-out title="Sign out" aria-label="Sign out">${icon('logout')}</button>
      <button class="adm-back" data-x type="button" title="Back to the website">${icon('left')}<span>Back to website</span></button></div>
     <div class="adm-body"><div class="adm-scrim"></div><nav class="adm-tabs">${['overview','orders','payments','finance','products','shop','|','site','activity','data'].map(id=>{if(id==='|')return '<div class="sep"></div>';const t=TABS.find(x=>x.id===id);return `<button type="button" data-tab="${t.id}" class="${t.id===this.navKey(this.tab)?'on':''}">${icon(t.icon)}${esc(t.label)}</button>`}).join('')}</nav><div class="adm-main"></div></div>
     <div class="adm-foot"><span class="status"><i></i><span>All changes saved</span></span><button class="adm-btn" data-discard>Discard</button><button class="adm-btn pri" data-save>${icon('save')} Save changes</button></div>`;
    $('[data-x]',d).onclick=()=>this.close();
    $('[data-theme-toggle]',d).onclick=toggleTheme;
    $('[data-bell]',d).onclick=e=>{e.stopPropagation();this.toggleNotifs()};
    $('[data-out]',d).onclick=async()=>{if(this.dirty&&!confirm('Sign out without saving?'))return;Activity.add('logout',`${this.who()} signed out`);this.dirty=false;sessionStorage.removeItem(SS_AUTH);if(FB.on&&FB.user)await FB.auth.signOut();this.authed=false;this.close(true);renderPage()};
    const menu=open=>{d.classList.toggle('menu-open',open);$('[data-menu]',d).setAttribute('aria-expanded',open)};
    $('[data-menu]',d).onclick=()=>menu(!d.classList.contains('menu-open'));$('.adm-scrim',d).onclick=()=>menu(false);
    $('.adm-tabs',d).onclick=e=>{const b=e.target.closest('[data-tab]');if(!b)return;if(b.dataset.tab==='shop')this.shopCat=null;this.go(b.dataset.tab)};
    $('[data-save]',d).onclick=()=>this.save();
    $('[data-discard]',d).onclick=()=>{if(!this.dirty)return toast('Nothing to discard.');if(!confirm('Discard all unsaved changes?'))return;this.pending={};C=clone(this.snapshot);this.dirty=false;this.status();renderAll();this.renderTab();Activity.add('discard','Discarded unsaved changes')};
    this.renderTab();this.status();this.updateBadge();
  },
  updateBadge(){const n=Notify.unread();$$('[data-badge]').forEach(b=>b.textContent=n?(n>99?'99+':n):'')},
  toggleNotifs(){
    const head=$('.adm-head',this.root),old=$('.notif-panel',head);if(old){old.remove();return}
    const p=document.createElement('div');p.className='notif-panel';head.appendChild(p);
    const draw=()=>{const l=Notify.list(),desk=ls.get(LS_DESK)==='1';
      p.innerHTML=`<div class="np-head">${icon('bell')}<b>Notifications</b><button class="adm-btn sm" data-all>Mark all read</button></div>
      <div class="np-list">${l.length?l.slice(0,60).map(n=>{const T=TYPES[n.type]||TYPES.edit;return `<div class="np-item ${n.read?'':'unread'}"><span class="ni" style="color:${T.c}">${icon(T.ico)}</span><div>${esc(n.msg)}<small>${esc(n.who||'')} · ${esc(ago(n.t))}</small></div></div>`}).join(''):'<p style="text-align:center;color:#8a837a;padding:24px 10px;margin:0">No notifications yet. Every change you make will show up here.</p>'}</div>
      <div class="np-foot"><label class="adm-tog" style="flex:1;font-size:.82rem"><input type="checkbox" data-desk ${desk?'checked':''}> Desktop alerts</label><button class="adm-btn sm danger" data-clr>Clear</button></div>`;
      $('[data-all]',p).onclick=()=>{Notify.markAll();draw()};
      $('[data-clr]',p).onclick=()=>{Notify.clear();draw()};
      $('[data-desk]',p).onchange=async e=>{if(e.target.checked){if(!('Notification' in window)){toast('This browser does not support desktop alerts.');e.target.checked=false;return}const r=await Notification.requestPermission();if(r!=='granted'){toast('Desktop alerts were blocked by the browser.');e.target.checked=false;return}ls.set(LS_DESK,'1');toast('Desktop alerts on ✓')}else ls.set(LS_DESK,'0')};
    };
    draw();setTimeout(()=>Notify.markAll(),1500);
    const off=e=>{if(!p.isConnected){removeEventListener('click',off);return}if(!p.contains(e.target)&&!e.target.closest('[data-bell]')){p.remove();removeEventListener('click',off)}};
    setTimeout(()=>addEventListener('click',off),0);
  },
  status(){const s=$('.adm-foot .status',this.root);if(!s)return;s.classList.toggle('dirty',this.dirty);$('span',s).textContent=this.dirty?'Unsaved changes — press Save':'All changes saved'},
  changed(label){
    this.dirty=true;this.status();
    const t=(TABS.find(x=>x.id===this.tab)||{}).label||'Content';(this.pending[t]=this.pending[t]||new Set()).add(label||'content');
    clearTimeout(this._et);this._et=setTimeout(()=>this.flushEdits(),3500);
    clearTimeout(this._rt);this._rt=setTimeout(()=>renderAll(),220);
  },
  structural(type,msg){this.flushEdits();this.dirty=true;this.status();clearTimeout(this._rt);this._rt=setTimeout(()=>renderAll(),220);Activity.add(type,msg)},
  flushEdits(){clearTimeout(this._et);const ks=Object.keys(this.pending);if(!ks.length)return;ks.forEach(t=>{const s=[...this.pending[t]];Activity.add('edit',`Edited ${t} — ${s.slice(0,4).join(', ')}${s.length>4?` +${s.length-4} more`:''}`)});this.pending={}},
  rerender(ids){if(!this.root||!$('.adm-main',this.root))return;if(!ids||ids.includes(this.tab)){const m=$('.adm-main',this.root),y=m.scrollTop;this.renderTab();m.scrollTop=y}},
  async save(){
    this.flushEdits();const changes=diffTabs(this.snapshot||{},C);C._ts=Date.now();
    if(!ls.set(LS_KEY,JSON.stringify(C))){toast('Browser storage is full — remove some uploaded photos or use image links.',5000);if(!FB.on)return}
    if(FB.on){try{await fbSave(C)}catch(e){toast('Save failed: '+e.message,6000);return}}
    this.snapshot=clone(C);this.dirty=false;this.status();setMeta({savedAt:Date.now(),...(FB.on?{publishedAt:Date.now()}:{})});
    Activity.add(FB.on?'publish':'save',`${FB.on?'Published':'Saved'} ${changes.length?'changes to '+changes.join(', '):'(no content changes)'}${FB.on?' — live for all visitors':''}`);
  },
  renderTab(){
    const main=$('.adm-main',this.root),t=TABS.find(x=>x.id===this.tab);if(!main||!t)return;const tt=$('[data-title]',this.root);if(tt)tt.textContent=innerWidth<=720?t.label:'Website editor';
    if(t.id==='overview')return this.overview(main);
    if(t.id==='activity')return this.activityTab(main);
    if(t.id==='orders')return this.ordersTab(main);
    if(t.id==='payments')return this.paymentsTab(main);
    if(t.id==='finance')return this.financeTab(main);
    if(t.id==='products')return this.productsTab(main);
    if(t.id==='site')return this.siteTab(main);
    if(t.id==='shop')return this.shopTab(main);
    main.innerHTML=`${t.site?`<button type="button" class="sa-back" data-tosite>${icon('left')} Site settings</button>`:''}<h3>${esc(t.label)}</h3>${t.hint?`<p class="hint">${esc(t.hint)}</p>`:''}`;
    const ts=$('[data-tosite]',main);ts&&(ts.onclick=()=>this.go('site'));
    if(t.id==='data'){main.appendChild(this.dataTab());return}
    const box=document.createElement('div');t.fields.forEach(f=>box.appendChild(this.field(f,C)));main.appendChild(box);
  },
  async loadOrders(){if(FB.on&&FB.user){const qs=await FB.db.collection('orders').orderBy('date','desc').limit(500).get();return qs.docs.map(d=>d.data())}return ls.json(LS_ORDERS,[])},
  async setOrderStatus(id,st){if(FB.on&&FB.user){await FB.db.collection('orders').doc(id).update({status:st})}else{const l=ls.json(LS_ORDERS,[]),o=l.find(x=>x.id===id);if(o){o.status=st;ls.set(LS_ORDERS,JSON.stringify(l))}}Activity.add('edit',`Order ${id} marked ${st}`)},
  dashPeriod:'30',dashQ:'',dashSt:'',dashN:25,dashMetric:'sales',dashType:'bar',dashDay:null,dashCat:'',
  async overview(main){
    main.innerHTML=`<p class="hint">Loading dashboard…</p>`;
    let all=[];try{all=await this.loadOrders()}catch(e){main.innerHTML=`<p class="adm-err">Could not load orders: ${esc(e.message)}</p>`;return}
    this._dashAll=all;this._dashAt=Date.now();this.drawDash(main,all,true);
    clearInterval(this._dashTimer);this._dashTimer=setInterval(()=>this.refreshDash(),20000);
    if(!this._dashStore){this._dashStore=e=>{if(e.key===LS_ORDERS)this.refreshDash()};addEventListener('storage',this._dashStore)}
  },
  async refreshDash(){const main=$('.adm-main',this.root);if(this.tab!=='overview'||!main||!$('.dash',main)){clearInterval(this._dashTimer);return}
    if($('.dash select:focus,.dash input:focus',main))return;
    let all;try{all=await this.loadOrders()}catch(e){return}const sig=JSON.stringify(all.map(o=>o.id+o.status)),old=JSON.stringify((this._dashAll||[]).map(o=>o.id+o.status));this._dashAt=Date.now();
    if(sig!==old){const fresh=all.filter(o=>!(this._dashAll||[]).some(x=>x.id===o.id));this._dashAll=all;const y=main.scrollTop;this.drawDash(main,all,false);main.scrollTop=y;if(fresh.length)toast(`🛒 ${fresh.length} new order${fresh.length>1?'s':''}`)}
    const u=$('[data-upd]',main);u&&(u.textContent='Updated just now')},
  drawDash(main,all,anim){
    const SC={new:'#d7261e',preparing:'#f59e0b',ready:'#2563eb',completed:'#16a34a',cancelled:'#6b7280'},ST=Object.keys(SC);
    const P=this.dashPeriod,DAY=864e5,now=Date.now(),sod=(t=>{const d=new Date(t);d.setHours(0,0,0,0);return +d})(now);
    const span=P==='today'?DAY:P==='all'?Infinity:+P*DAY,from=P==='today'?sod:P==='all'?0:sod-(+P-1)*DAY;
    const inP=o=>o.date>=from,prevFrom=P==='today'?sod-DAY:from-span;
    const live=o=>o.status!=='cancelled',L=all.filter(inP),A=L.filter(live),prev=P==='all'?[]:all.filter(o=>o.date>=prevFrom&&o.date<from&&live(o));
    const sum=(l,f)=>l.reduce((n,o)=>n+(+f(o)||0),0);
    const rev=sum(A,o=>o.total),prevRev=sum(prev,o=>o.total),items=sum(A,o=>o.items.reduce((n,i)=>n+i.qty,0)),aov=A.length?rev/A.length:0;
    const paid=sum(A.filter(o=>o.payment&&o.payment.status==='paid'),o=>o.total),gst=rev/11,deliv=sum(A,o=>o.delivery),goods=sum(A,o=>o.subtotal),canc=sum(L.filter(o=>!live(o)),o=>o.total);
    const open=all.filter(o=>['new','preparing','ready'].includes(o.status));
    const delta=(a,b)=>P==='all'?'':b?`<em class="${a>=b?'up':'down'}">${a>=b?'▲':'▼'} ${Math.abs(Math.round((a-b)/b*100))}%</em>`:a?'<em class="up">▲ new</em>':'';
    const card=(ic,v,l,c,ex='',fm='int',go='')=>`<div class="dk${go?' click':''}" style="--k:${c}" ${go?`data-kgo="${go}"`:''}><span class="dk-i">${icon(ic)}</span><div><small>${l}</small><b data-cnt="${v}" data-fmt="${fm}">${fm==='money'?money(v):v}</b>${ex}</div></div>`;
    // time series
    let buckets=[];
    if(P==='today'){for(let h=7;h<=20;h++)buckets.push({l:(h%12||12)+(h<12?'a':'p'),lf:'Today '+(h%12||12)+':00'+(h<12?' am':' pm'),t0:sod+h*36e5,t1:sod+(h+1)*36e5})}
    else{const n=P==='all'?30:+P,step=n>31?7:1,cnt=Math.ceil(n/step);for(let i=cnt-1;i>=0;i--){const t0=sod-(i*step+step-1)*DAY,t1=sod-(i*step)*DAY+DAY;buckets.push({l:new Date(t0).toLocaleDateString('en-AU',{day:'numeric',month:'short'}),lf:step>1?'Week of '+new Date(t0).toLocaleDateString('en-AU',{weekday:'short',day:'numeric',month:'short'}):new Date(t0).toLocaleDateString('en-AU',{weekday:'long',day:'numeric',month:'long'}),t0,t1})}}
    buckets.forEach(b=>{const os=all.filter(o=>live(o)&&o.date>=b.t0&&o.date<b.t1);b.v=sum(os,o=>o.total);b.n=os.length});
    const byCat={},byProd={};A.forEach(o=>o.items.forEach(i=>{byCat[i.cat||'Other']=(byCat[i.cat||'Other']||0)+i.qty*i.price;const p=byProd[i.name]||(byProd[i.name]={q:0,v:0,cat:i.cat});p.q+=i.qty;p.v+=i.qty*i.price}));
    const stCount=ST.map(s=>[s,L.filter(o=>o.status===s).length,SC[s]]).filter(x=>x[1]);
    const pm={};A.forEach(o=>{const m=(o.payment&&o.payment.method)||'other';pm[m]=(pm[m]||0)+o.total});
    const PMC={store:'#0d9488',paypal:'#2563eb',bank:'#7c3aed',other:'#6b7280'},PML={store:'Pay in store',paypal:'PayPal / card',bank:'Bank transfer',other:'Other'};
    const ful=[['Click & collect',A.filter(o=>o.fulfilment.type!=='delivery').length,'#f59e0b'],['Delivery',A.filter(o=>o.fulfilment.type==='delivery').length,'#d7261e']].filter(x=>x[1]);
    const DD=this.dashDay,hist=all.filter(o=>(!this.dashSt||o.status===this.dashSt)&&(!DD||o.date>=DD.t0&&o.date<DD.t1)&&(!this.dashCat||o.items.some(i=>i.cat===this.dashCat))&&(!this.dashQ||(o.id+' '+o.customer.name+' '+o.customer.phone+' '+o.items.map(i=>i.name).join(' ')).toLowerCase().includes(this.dashQ.toLowerCase())));
    const pl={today:'Today','7':'7 days','30':'30 days','90':'90 days',all:'All time'};
    const stSel=(o)=>`<select class="ds-st" data-ost="${esc(o.id)}" style="--s:${SC[o.status]||'#999'}">${ST.map(s=>`<option ${s===o.status?'selected':''}>${s}</option>`).join('')}</select>`;
    main.innerHTML=`<div class="dash${anim?'':' noanim'}">
    <div class="dash-top"><div><h3>Good ${sydParts().h<12?'morning':sydParts().h<17?'afternoon':'evening'} 👋</h3><p class="hint">${esc(C.brand.name)} · ${esc(openStatus().text)}${FB.on?'':' · Showing orders placed in this browser (turn on live mode for all orders)'}</p></div>
     <div class="dash-r"><span class="live-dot"><i></i><span data-upd>Live · auto-updates</span></span><button type="button" class="adm-btn sm" data-refresh title="Refresh now">${icon('refresh')}</button></div><div class="dash-per">${Object.entries(pl).map(([k,l])=>`<button type="button" data-per="${k}" class="${k===P?'on':''}">${l}</button>`).join('')}</div></div>
    <div class="dks">${card('card',rev,'Sales ('+pl[P].toLowerCase()+')','#d7261e',delta(rev,prevRev),'money','fin')}${card('shopbag',A.length,'Orders','#2563eb',delta(A.length,prev.length),'int','hist')}${card('chart',aov,'Average order','#7c3aed','','money')}${card('box',items,'Items sold','#0d9488','','int','top')}${card('clock',open.length,'Current orders','#f59e0b',open.filter(o=>o.status==='new').length?`<em class="nw">${open.filter(o=>o.status==='new').length} new</em>`:'','int','cur')}${card('check',paid,'Paid online','#16a34a','','money','fin')}</div>
    <div class="dgrid">
     <div class="dc span2 dc-sales"><div class="dc-h"><b>${icon('chart')} ${this.dashMetric==='orders'?'Orders':'Sales'} <small>${P==='today'?'by hour':P==='all'?'last 30 days':P==='90'?'by week':'by day'}</small></b><span class="seg-t"><button type="button" data-met="sales" class="${this.dashMetric!=='orders'?'on':''}">$ Sales</button><button type="button" data-met="orders" class="${this.dashMetric==='orders'?'on':''}"># Orders</button></span><span class="seg-t"><button type="button" data-typ="bar" class="${this.dashType!=='line'?'on':''}" aria-label="Bar chart">${icon('chart')}</button><button type="button" data-typ="line" class="${this.dashType==='line'?'on':''}" aria-label="Line chart">${icon('activity')}</button></span></div>${this.barChart(buckets,this.dashMetric,this.dashType)}</div>
     <div class="dc"><div class="dc-h"><b>${icon('shopbag')} Orders by status</b></div>${this.donut(stCount.map(([s,n,c])=>[s[0].toUpperCase()+s.slice(1),n,c]),L.length,'orders',false,'status')}</div>
     <div class="dc"><div class="dc-h"><b>${icon('grid')} Sales by category</b></div>${this.hbars(Object.entries(byCat).sort((a,b)=>b[1]-a[1]).slice(0,7).map(([k,v])=>[k,v,(C.shop.items.find(c=>c.title===k)||{}).color||'#d7261e']))}</div>
     <div class="dc"><div class="dc-h"><b>${icon('card')} Payment methods</b></div>${this.donut(Object.entries(pm).map(([k,v])=>[PML[k]||k,v,PMC[k]||'#6b7280']),rev,'',true)}</div>
     <div class="dc"><div class="dc-h"><b>${icon('truck')} Collect vs delivery</b></div>${this.donut(ful,A.length,'orders')}</div>
     <div class="dc span2 dc-top"><div class="dc-h"><b>${icon('star')} Top products</b><small>${pl[P]}</small></div>${Object.keys(byProd).length?`<table class="dt"><thead><tr><th>Product</th><th>Category</th><th class="r">Qty</th><th class="r">Sales</th></tr></thead><tbody>${Object.entries(byProd).sort((a,b)=>b[1].v-a[1].v).slice(0,8).map(([n,p])=>`<tr><td><b>${esc(n)}</b></td><td>${esc(p.cat||'')}</td><td class="r">${p.q}</td><td class="r">${money(p.v)}</td></tr>`).join('')}</tbody></table>`:this.noData()}</div>
     <div class="dc dc-fin"><div class="dc-h"><b>${icon('database')} Finance</b><small>${pl[P]}</small></div><ul class="fin">
      <li><span>Products sold</span><b>${money(goods)}</b></li><li><span>Delivery fees</span><b>${money(deliv)}</b></li><li class="tot"><span>Total sales</span><b>${money(rev)}</b></li>
      <li><span>GST included (1/11)</span><b>${money(gst)}</b></li><li><span>Sales excl. GST</span><b>${money(rev-gst)}</b></li>
      <li><span>Paid online</span><b class="g">${money(paid)}</b></li><li><span>To collect in store / bank</span><b class="o">${money(rev-paid)}</b></li><li><span>Cancelled orders</span><b class="m">${money(canc)}</b></li></ul>
      <button type="button" class="adm-btn sm" data-csv-o>${icon('download')} Export orders (CSV)</button></div>
    </div>
    <div class="dc dc-cur"><div class="dc-h"><b>${icon('clock')} Current orders</b><small>${open.length} to prepare or hand over</small></div>
     ${open.length?`<div class="co-cards">${open.map(o=>`<div class="coc" style="--s:${SC[o.status]}"><div class="coc-h"><b>${esc(o.id)}</b><span>${esc(ago(o.date))}</span></div><p><b>${esc(o.customer.name)}</b> · <a href="tel:${esc(o.customer.phone)}">${esc(o.customer.phone)}</a></p><p class="coc-i">${o.items.map(i=>`${i.qty}× ${esc(i.name)}`).join(', ')}</p><div class="coc-f"><span>${o.fulfilment.type==='delivery'?icon('truck')+' Delivery':icon('shopbag')+' Collect'} · <b>${money(o.total)}</b> ${o.payment.status==='paid'?'<em class="pd">PAID</em>':'<em class="tp">TO PAY</em>'}</span>${stSel(o)}</div></div>`).join('')}</div>`:this.noData('No current orders — all caught up.')}</div>
    <div class="dc dc-hist"><div class="dc-h"><b>${icon('activity')} Order history</b><small>${all.length} orders in total</small></div>
     ${DD||this.dashCat?`<div class="dh-chips">${DD?`<button type="button" data-clr="day">${icon('clock')} ${esc(DD.lf||DD.l)} ${icon('x')}</button>`:''}${this.dashCat?`<button type="button" data-clr="cat">${icon('grid')} ${esc(this.dashCat)} ${icon('x')}</button>`:''}</div>`:''}<div class="dh-tools"><input type="search" placeholder="Search order, customer, phone or product…" value="${esc(this.dashQ)}" data-dq><select data-ds><option value="">All statuses</option>${ST.map(s=>`<option ${s===this.dashSt?'selected':''}>${s}</option>`).join('')}</select></div>
     ${hist.length?`<div class="dt-wrap"><table class="dt"><thead><tr><th>Date</th><th>Order</th><th>Customer</th><th>Items</th><th>Type</th><th>Payment</th><th class="r">Total</th><th>Status</th></tr></thead><tbody>${hist.slice(0,this.dashN).map(o=>`<tr><td>${new Date(o.date).toLocaleDateString('en-AU',{day:'numeric',month:'short'})}<small>${new Date(o.date).toLocaleTimeString('en-AU',{hour:'numeric',minute:'2-digit'})}</small></td><td><b>${esc(o.id)}</b></td><td>${esc(o.customer.name)}<small>${esc(o.customer.phone)}</small></td><td>${o.items.reduce((n,i)=>n+i.qty,0)}<small title="${esc(o.items.map(i=>i.qty+'× '+i.name).join(', '))}">${esc(o.items[0]?o.items[0].name:'')}${o.items.length>1?' +'+(o.items.length-1):''}</small></td><td>${o.fulfilment.type==='delivery'?'Delivery':'Collect'}</td><td>${esc(PML[o.payment.method]||o.payment.method)}<small>${o.payment.status==='paid'?'Paid':'To pay'}</small></td><td class="r"><b>${money(o.total)}</b></td><td>${stSel(o)}</td></tr>`).join('')}</tbody></table></div>${hist.length>this.dashN?`<button type="button" class="adm-btn sm" data-more style="margin-top:10px">Show more (${hist.length-this.dashN} left)</button>`:''}`:this.noData(all.length?'No orders match your search.':'No orders yet. Orders from the online shop will appear here.')}</div>
    <div class="dc"><div class="dc-h"><b>${icon('globe')} Website</b></div>
     <div class="qa"><button class="adm-btn pri" data-go="data">${icon('download')} Publish / download</button><button class="adm-btn" data-go="shop">${icon('cart')} Products</button><button class="adm-btn" data-go="orders">${icon('shopbag')} Order history</button><button class="adm-btn" data-go="finance">${icon('wallet')} Finance</button><button class="adm-btn" data-go="site">${icon('settings')} Site settings</button><button class="adm-btn" data-go="activity">${icon('activity')} Activity log</button></div>
     <p class="hint" style="margin:10px 0 0">${C.shop.items.length} aisles · ${C.shop.items.reduce((n,c)=>n+(c.products||[]).length,0)} products · ${this.dirty?'<b style="color:#f59e0b">unsaved changes</b>':'all changes saved'} · last saved ${meta().savedAt?ago(meta().savedAt):'never'}</p></div>
    </div>`;
    const redraw=(a=false,toHist)=>{const y=main.scrollTop;this.drawDash(main,all,a);main.scrollTop=y;if(toHist){const h=$('.dc-hist',main);h&&h.scrollIntoView({behavior:'smooth',block:'start'})}};
    const goHist=()=>redraw(false,true);
    $$('[data-per]',main).forEach(b=>b.onclick=()=>{this.dashPeriod=b.dataset.per;this.dashDay=null;redraw(true)});
    $$('[data-met]',main).forEach(b=>b.onclick=()=>{this.dashMetric=b.dataset.met;redraw(true)});
    $$('[data-typ]',main).forEach(b=>b.onclick=()=>{this.dashType=b.dataset.typ;redraw(true)});
    $$('[data-clr]',main).forEach(b=>b.onclick=()=>{if(b.dataset.clr==='day')this.dashDay=null;else this.dashCat='';redraw()});
    $$('[data-hcat]',main).forEach(b=>b.onclick=()=>{this.dashCat=b.dataset.hcat;goHist()});
    $$('[data-kgo]',main).forEach(b=>b.onclick=()=>{const t=$('.dc-'+b.dataset.kgo,main);t&&t.scrollIntoView({behavior:'smooth',block:'start'});t&&(t.classList.remove('flash'),void t.offsetWidth,t.classList.add('flash'))});
    $('[data-refresh]',main).onclick=async()=>{const r=$('[data-refresh]',main);r.classList.add('spin');let a;try{a=await this.loadOrders()}catch(e){return}this._dashAll=all=a;redraw(true);toast('Dashboard refreshed')};
    this.bindChart(main,buckets,b=>{this.dashDay=b;goHist()});
    this.bindDonuts(main,anim,(key,l)=>{if(key==='status'){this.dashSt=l.toLowerCase();goHist()}});
    this.countUp(main,anim);
    $$('[data-go]',main).forEach(b=>b.onclick=()=>this.go(b.dataset.go));
    $$('[data-ost]',main).forEach(s=>s.onchange=async()=>{try{await this.setOrderStatus(s.dataset.ost,s.value)}catch(e){return toast('Could not update: '+e.message)}const o=all.find(x=>x.id===s.dataset.ost);if(o)o.status=s.value;const y=main.scrollTop;this.drawDash(main,all);main.scrollTop=y;toast(`Order ${s.dataset.ost} → ${s.value}`)});
    const q=$('[data-dq]',main);q.oninput=()=>{this.dashQ=q.value;clearTimeout(this._dq);this._dq=setTimeout(()=>{const y=main.scrollTop;this.drawDash(main,all);main.scrollTop=y;const i=$('[data-dq]',main);i.focus();i.setSelectionRange(i.value.length,i.value.length)},250)};
    $('[data-ds]',main).onchange=e=>{this.dashSt=e.target.value;const y=main.scrollTop;this.drawDash(main,all);main.scrollTop=y};
    const mo=$('[data-more]',main);mo&&(mo.onclick=()=>{this.dashN+=25;const y=main.scrollTop;this.drawDash(main,all);main.scrollTop=y});
    $('[data-csv-o]',main).onclick=()=>{const rows=[['Date','Order','Customer','Phone','Email','Items','Type','Payment','Paid','Subtotal','Delivery','Total','GST','Status']].concat(all.map(o=>[new Date(o.date).toLocaleString('en-AU'),o.id,o.customer.name,o.customer.phone,o.customer.email,o.items.map(i=>i.qty+'x '+i.name).join('; '),o.fulfilment.type,o.payment.method,o.payment.status==='paid'?'yes':'no',o.subtotal,o.delivery,o.total,o.gst,o.status]));dl(new Blob([rows.map(r=>r.map(v=>`"${String(v==null?'':v).replace(/"/g,'""')}"`).join(',')).join('\n')],{type:'text/csv'}),'orders-'+todayIso()+'.csv')};
  },
  /* ---------- Shop manager: category cards → product manager ---------- */
  shopCat:null,shopQ:'',
  shopTab(main){
    const items=C.shop.items,cat=this.shopCat!=null?items[this.shopCat]:null;
    if(!cat){this.shopCat=null;return this.shopHome(main)}
    return this.shopCatView(main,cat,this.shopCat);
  },
  pvAdm(c,p){return p.show==='image'&&p.img?`<img src="${esc(src(p.img))}" alt="" loading="lazy" onerror="window.__artfb(this,'${esc(p.art||c.art||'store')}')">`:art(p.art||c.art||'store')},
  shopHome(main){
    const items=C.shop.items,nP=items.reduce((n,c)=>n+(c.products||[]).length,0),nB=items.reduce((n,c)=>n+(c.products||[]).filter(p=>canBuy(c,p)).length,0);
    const q=this.shopQ.trim().toLowerCase(),hits=q?items.flatMap((c,ci)=>(c.products||[]).map((p,pi)=>({c,ci,p,pi})).filter(x=>(x.p.name+' '+(x.p.desc||'')+' '+x.c.title).toLowerCase().includes(q))):[];
    main.innerHTML=`<div class="sa">
     <div class="sa-top"><div><h3>Shop</h3><p class="hint">${items.length} categories · ${nP} products · ${nB} can be bought online. Tap a category to add, edit or remove its products.</p></div>
      <div class="sa-btns"><button type="button" class="adm-btn" data-sa-set>${icon('settings')} Shop settings</button><button type="button" class="adm-btn pri" data-sa-newcat>${icon('plus')} New category</button></div></div>
     <label class="sa-search">${icon('search')}<input type="search" placeholder="Find any product…" value="${esc(this.shopQ)}" data-sa-q></label>
     ${q?`<div class="sa-hits">${hits.length?hits.slice(0,60).map(h=>`<button type="button" class="sa-hit" data-hit="${h.ci}:${h.pi}" style="--c:${esc(h.c.color||'#d7261e')}"><span class="sa-pv">${this.pvAdm(h.c,h.p)}</span><span><b>${esc(h.p.name)}</b><small>${esc(h.c.title)}</small></span><em>${h.p.price?esc(h.p.price):'No price'}</em></button>`).join(''):'<p class="hint">No products match.</p>'}</div>`:''}
     <div class="sa-cats">${items.map((c,i)=>{const P=c.products||[],b=P.filter(p=>canBuy(c,p)).length;return `<button type="button" class="sa-cat" data-cat="${i}" style="--c:${esc(c.color||'#d7261e')};animation-delay:${i*25}ms">
       <span class="sa-cat-ic">${art(c.art||'store')}</span><span class="sa-cat-b"><b>${esc(c.title)}</b><small>${c.link?'Links to '+esc(c.link):`${P.length} product${P.length===1?'':'s'}${c.noCart?' · in store only':` · ${b} online`}`}</small></span><span class="sa-cat-go">${icon('right')}</span></button>`}).join('')}</div></div>`;
    const qi=$('[data-sa-q]',main);qi.oninput=()=>{this.shopQ=qi.value;clearTimeout(this._sq);this._sq=setTimeout(()=>{this.shopHome(main);const i=$('[data-sa-q]',main);i.focus();i.setSelectionRange(i.value.length,i.value.length)},200)};
    $$('[data-cat]',main).forEach(b=>b.onclick=()=>{this.shopCat=+b.dataset.cat;this.shopQ='';this.renderTab();main.scrollTop=0});
    $$('[data-hit]',main).forEach(b=>b.onclick=()=>{const [ci,pi]=b.dataset.hit.split(':').map(Number);this.shopCat=ci;this.renderTab();this.editProduct(ci,pi)});
    $('[data-sa-newcat]',main).onclick=()=>{const n={id:'new-aisle-'+Date.now().toString(36).slice(-4),icon:'star',title:'New category',desc:'',art:'store',img:'',color:'#d7261e',link:'',products:[]};items.push(n);this.structural('add','Added a new shop category');this.shopCat=items.length-1;this.renderTab();setTimeout(()=>{const d=$('.sa-catset',this.root);if(d){d.open=true;const i=$('input',d);i&&i.select()}},50)};
    $('[data-sa-set]',main).onclick=()=>this.shopSettings();
  },
  shopSettings(){
    const t=TABS.find(x=>x.id==='shop');this.modal('Shop settings',box=>{t.fields.filter(f=>f.k!=='shop.items').forEach(f=>box.appendChild(this.field(f,C)))});
  },
  modal(title,fill,onClose,foot){
    const ov=document.createElement('div');ov.className='sa-modal';ov.innerHTML=`<div class="sa-m" role="dialog" aria-label="${esc(title)}"><div class="sa-m-h"><b>${esc(title)}</b><button type="button" class="adm-ib" data-mx aria-label="Close">${icon('x')}</button></div><div class="sa-m-b"></div><div class="sa-m-f">${foot||''}<button type="button" class="adm-btn pri" data-mx>${icon('check')} Done</button></div></div>`;
    $('.adm-drawer',this.root).appendChild(ov);fill($('.sa-m-b',ov),ov);requestAnimationFrame(()=>ov.classList.add('show'));
    const close=()=>{ov.classList.remove('show');setTimeout(()=>ov.remove(),200);removeEventListener('keydown',kd);onClose&&onClose()};
    const kd=e=>{if(e.key==='Escape'&&!$('.pk-ov'))close()};addEventListener('keydown',kd);
    $$('[data-mx]',ov).forEach(b=>b.onclick=close);ov.onclick=e=>{if(e.target===ov)close()};return {ov,close};
  },
  shopCatView(main,cat,ci){
    const P=cat.products=cat.products||[],q=(this.prodQ||'').toLowerCase(),list=P.map((p,i)=>[p,i]).filter(([p])=>!q||(p.name+' '+(p.desc||'')+' '+(p.tag||'')).toLowerCase().includes(q));
    const CF=[F('title','Name'),F('desc','Description','textarea'),F('icon','Small icon','icon'),F('art','Card icon','art'),F('color','Colour','color'),F('noCart','In store only (no online orders)','toggle'),F('id','Page address','text',{h:'Used in the link #/shop/this-address — lowercase words with dashes.'}),F('link','Send to another page instead (optional)','text',{h:'Leave empty to show this category\'s products. Example: #/lotto'})];
    main.innerHTML=`<div class="sa">
     <button type="button" class="sa-back" data-sa-back>${icon('left')} All categories</button>
     <div class="sa-hero" style="--c:${esc(cat.color||'#d7261e')}"><span class="sa-cat-ic big">${art(cat.art||'store')}</span><div><h3>${esc(cat.title)}</h3><p class="hint">${P.length} products · ${P.filter(p=>canBuy(cat,p)).length} can be bought online${cat.noCart?' · in store only':''}</p></div>
      <div class="sa-btns"><a class="adm-btn sm" href="${esc(catHref(cat))}" data-view>${icon('eye')} View on site</a></div></div>
     <details class="sa-catset adm-group"><summary>${icon('settings')} Category settings</summary><div class="sa-cf adm-grid2"></div><div class="sa-cat-act"><button type="button" class="adm-btn sm" data-mv="-1" ${ci?'':'disabled'}>${icon('up')} Move up</button><button type="button" class="adm-btn sm" data-mv="1" ${ci<C.shop.items.length-1?'':'disabled'}>${icon('down')} Move down</button><button type="button" class="adm-btn sm danger" data-delcat>${icon('trash')} Delete category</button></div></details>
     <div class="sa-pbar"><label class="sa-search">${icon('search')}<input type="search" placeholder="Search ${esc(cat.title.toLowerCase())}…" value="${esc(this.prodQ||'')}" data-pq></label><button type="button" class="adm-btn pri" data-addp>${icon('plus')} Add product</button></div>
     ${list.length?`<div class="sa-prods">${list.map(([p,i],k)=>`<div class="sa-p" style="--c:${esc(cat.color||'#d7261e')};animation-delay:${k*20}ms">
       <button type="button" class="sa-p-main" data-edit="${i}"><span class="sa-pv">${this.pvAdm(cat,p)}</span>${p.tag?`<span class="sa-tag">${esc(p.tag)}</span>`:''}<b>${esc(p.name)}</b><span class="sa-price ${p.price?'':'none'}">${p.price?esc(p.price):'No price'}</span><small>${p.show==='image'&&p.img?'Image':'Icon'}${canBuy(cat,p)?' · online':''}</small></button>
       <div class="sa-p-act"><button type="button" data-edit="${i}" title="Edit">${icon('edit')}</button><button type="button" data-dup="${i}" title="Duplicate">${icon('copy')}</button><button type="button" data-pmv="${i}" data-d="-1" title="Move left" ${i?'':'disabled'}>${icon('left')}</button><button type="button" data-pmv="${i}" data-d="1" title="Move right" ${i<P.length-1?'':'disabled'}>${icon('right')}</button><button type="button" class="del" data-del="${i}" title="Delete">${icon('trash')}</button></div></div>`).join('')}</div>`:`<div class="dc-empty">${icon('box')}<span>${P.length?'No products match your search.':'No products yet — tap “Add product”.'}</span></div>`}
    </div>`;
    const cf=$('.sa-cf',main);CF.forEach(f=>{const el=this.field(f,cat);if(f.t==='textarea')el.style.gridColumn='1/-1';cf.appendChild(el)});
    $('.sa-catset',main).addEventListener('toggle',e=>{if(!e.target.open){this.renderTab()}});
    $('[data-sa-back]',main).onclick=()=>{this.shopCat=null;this.prodQ='';this.renderTab();main.scrollTop=0};
    $('[data-view]',main).onclick=e=>{e.preventDefault();this.close();location.hash=catHref(cat)};
    const pq=$('[data-pq]',main);pq.oninput=()=>{this.prodQ=pq.value;clearTimeout(this._pq);this._pq=setTimeout(()=>{this.renderTab();const i=$('[data-pq]',main);i.focus();i.setSelectionRange(i.value.length,i.value.length)},200)};
    $('[data-addp]',main).onclick=()=>{P.unshift({name:'New product',desc:'',price:'',tag:'New',show:'icon',art:cat.art||'store',img:''});this.structural('add',`Added a product to ${cat.title}`);this.prodQ='';this.renderTab();this.editProduct(ci,0,true)};
    $$('[data-edit]',main).forEach(b=>b.onclick=()=>this.editProduct(ci,+b.dataset.edit));
    $$('[data-dup]',main).forEach(b=>b.onclick=()=>{const i=+b.dataset.dup,n=clone(P[i]);n.name+=' (copy)';P.splice(i+1,0,n);this.structural('add',`Duplicated "${P[i].name}" in ${cat.title}`);this.renderTab()});
    $$('[data-pmv]',main).forEach(b=>b.onclick=()=>{const i=+b.dataset.pmv,j=i+ +b.dataset.d;if(j<0||j>=P.length)return;[P[i],P[j]]=[P[j],P[i]];this.structural('reorder',`Reordered products in ${cat.title}`);this.renderTab()});
    $$('[data-del]',main).forEach(b=>b.onclick=()=>{const i=+b.dataset.del;if(!confirm(`Delete "${P[i].name}"?`))return;const n=P[i].name;P.splice(i,1);this.structural('remove',`Deleted "${n}" from ${cat.title}`);this.renderTab()});
    $$('[data-mv]',main).forEach(b=>b.onclick=()=>{const j=ci+ +b.dataset.mv,I=C.shop.items;[I[ci],I[j]]=[I[j],I[ci]];this.shopCat=j;this.structural('reorder',`Moved ${cat.title}`);this.renderTab()});
    $('[data-delcat]',main).onclick=()=>{if(!confirm(`Delete the whole "${cat.title}" category and its ${P.length} products?`))return;C.shop.items.splice(ci,1);this.structural('remove',`Deleted category ${cat.title}`);this.shopCat=null;this.renderTab()};
  },
  editProduct(ci,pi,isNew,after){
    const cat=C.shop.items[ci],p=cat.products[pi];if(!p)return;
    const FS=[F('name','Product name'),F('price','Price (e.g. $4.50)','text',{h:'Products with a price can be bought online.'}),F('tag','Badge (optional — e.g. New, Popular, Sale)'),F('desc','Short description','textarea'),F('show','Product card shows','select',{o:[['icon','Icon'],['image','Image (photo)']]}),F('art','Icon','art'),F('img','Image','image')];
    const m=this.modal(isNew?'New product · '+cat.title:'Edit product · '+cat.title,(box,ov)=>{
      const pv=document.createElement('div');pv.className='sa-live';box.appendChild(pv);
      const paint=()=>{pv.innerHTML=`<div class="sc" style="--c:${esc(cat.color||'#d7261e')}">${p.tag?`<span class="sc-tag">${esc(p.tag)}</span>`:''}<div class="sc-ic${p.show==='image'&&p.img?' has-img':''}">${this.pvAdm(cat,p)}</div><div class="sc-b"><small>${esc(cat.title)}</small><b>${esc(p.name||'Product name')}</b></div><div class="sc-f"><span class="sc-p">${priceOf(p)>0?money(priceOf(p)):'No price'}</span><span class="sc-add">${icon('plus')}<span>Add</span></span></div></div><small>Live preview of the shop card</small>`};
      const g=document.createElement('div');g.className='adm-grid2';FS.forEach(f=>{const el=this.field(f,p);if(['textarea','image'].includes(f.t))el.style.gridColumn='1/-1';g.appendChild(el)});box.appendChild(g);
      paint();box.addEventListener('input',()=>setTimeout(paint,30));box.addEventListener('change',()=>setTimeout(paint,30));box.addEventListener('click',()=>setTimeout(paint,400));
      this._paintPv=paint;
      if(isNew)setTimeout(()=>{const i=$('input',g);i&&(i.focus(),i.select())},250);
    },()=>{this._paintPv=null;this.flushEdits();if(after)after();else if(this.tab==='shop')this.renderTab()},`<button type="button" class="adm-btn danger" data-mdel>${icon('trash')} Delete</button>`);
    $('[data-mdel]',m.ov).onclick=()=>{if(!confirm(`Delete "${p.name}"?`))return;const i=cat.products.indexOf(p);if(i>-1)cat.products.splice(i,1);this.structural('remove',`Deleted "${p.name}" from ${cat.title}`);m.close()};
  },
  quickAdd(id){const i=C.shop.items.findIndex(x=>x.id===id);if(i<0)return;this.tab='shop';this.shopCat=i;this.open();setTimeout(()=>{this.renderTab();$('[data-addp]',this.root)&&$('[data-addp]',this.root).click()},300)},
  quickEdit(id,prod){const i=C.shop.items.findIndex(x=>x.id===id);if(i<0)return;this.tab='shop';this.shopCat=i;this.open();setTimeout(()=>{this.renderTab();if(prod!=null&&prod!=='')this.editProduct(i,+prod)},300)},
  /* ================= navigation helpers ================= */
  navKey(id){const t=TABS.find(x=>x.id===id);return t&&t.site?'site':id},
  go(id){this.flushEdits();this.tab=id;const k=this.navKey(id);$$('.adm-tabs button',this.root).forEach(x=>x.classList.toggle('on',x.dataset.tab===k));const d=$('.adm-drawer',this.root);d&&d.classList.remove('menu-open');this.renderTab();const m=$('.adm-main',this.root);m&&(m.scrollTop=0)},
  siteTab(main){
    const S=TABS.filter(t=>t.site);
    main.innerHTML=`<div class="sa"><div><h3>Site settings</h3><p class="hint">Everything visitors see on the website. Tap a section to edit it, then press <b>Save changes</b>.</p></div>
     <div class="ss-grid">${S.map((t,i)=>`<button type="button" class="ss-card" data-st="${t.id}" style="--c:${t.c||'#d7261e'};animation-delay:${i*25}ms"><span class="ss-ic">${icon(t.icon)}</span><b>${esc(t.label)}</b><small>${esc(t.short||'')}</small></button>`).join('')}</div></div>`;
    $$('[data-st]',main).forEach(b=>b.onclick=()=>this.go(b.dataset.st));
  },
  /* ================= data helpers ================= */
  async updOrder(id,patch,msg){if(FB.on&&FB.user){await FB.db.collection('orders').doc(id).update(patch)}else{const l=ls.json(LS_ORDERS,[]),o=l.find(x=>x.id===id);if(o){Object.keys(patch).forEach(k=>{const ks=k.split('.');let t=o;while(ks.length>1)t=t[ks.shift()];t[ks[0]]=patch[k]});ls.set(LS_ORDERS,JSON.stringify(l))}}msg&&Activity.add('edit',msg)},
  csv(rows,name){dl(new Blob([rows.map(r=>r.map(v=>`"${String(v==null?'':v).replace(/"/g,'""')}"`).join(',')).join('\n')],{type:'text/csv'}),name+'-'+todayIso()+'.csv')},
  kc(ic,v,l,c,fm='int',sub=''){return `<div class="dk" style="--k:${c}"><span class="dk-i">${icon(ic)}</span><div><small>${l}</small><b data-cnt="${v}" data-fmt="${fm}">${fm==='money'?money(v):v}</b>${sub}</div></div>`},
  SC:{new:'#d7261e',preparing:'#f59e0b',ready:'#2563eb',completed:'#16a34a',cancelled:'#6b7280'},
  PML:{store:'Pay in store',paypal:'PayPal / card',bank:'Bank transfer',cash:'Cash',card:'Card (EFTPOS)',other:'Other'},
  dateRange(st){const v=st.range||'all',DAY=864e5,n=new Date(),sod=+new Date(n.getFullYear(),n.getMonth(),n.getDate());
    if(v==='today')return [sod,sod+DAY];if(v==='7')return [sod-6*DAY,sod+DAY];if(v==='30')return [sod-29*DAY,sod+DAY];
    if(v==='month')return [+new Date(n.getFullYear(),n.getMonth(),1),+new Date(n.getFullYear(),n.getMonth()+1,1)];
    if(v==='lmonth')return [+new Date(n.getFullYear(),n.getMonth()-1,1),+new Date(n.getFullYear(),n.getMonth(),1)];
    if(v==='year')return [+new Date(n.getFullYear(),0,1),+new Date(n.getFullYear()+1,0,1)];return [0,Infinity]},
  rangeSel(st,key){return `<select data-rg="${key}">${[['all','All time'],['today','Today'],['7','Last 7 days'],['30','Last 30 days'],['month','This month'],['lmonth','Last month'],['year','This year']].map(([v,l])=>`<option value="${v}" ${v===(st.range||'all')?'selected':''}>${l}</option>`).join('')}</select>`},
  sortTh(st,k,l,r){const on=st.sort===k;return `<th class="srt${r?' r':''}${on?' on':''}" data-sort="${k}">${l}${on?(st.dir>0?' ▲':' ▼'):''}</th>`},
  sortBy(list,st,get){if(!st.sort)return list;const g=get[st.sort];return [...list].sort((a,b)=>{const x=g(a),y=g(b);return (typeof x==='string'?x.localeCompare(y):x-y)*st.dir})},
  bindTbl(main,st,redraw){
    $$('[data-sort]',main).forEach(th=>th.onclick=()=>{if(st.sort===th.dataset.sort)st.dir*=-1;else{st.sort=th.dataset.sort;st.dir=th.classList.contains('r')?-1:1}redraw()});
    $$('[data-rg]',main).forEach(s=>s.onchange=()=>{st.range=s.value;st.n=50;redraw()});
    $$('[data-fq]',main).forEach(i=>i.oninput=()=>{st.q=i.value;clearTimeout(st._t);st._t=setTimeout(()=>{redraw();const n=$('[data-fq]',main);n.focus();n.setSelectionRange(n.value.length,n.value.length)},220)});
    $$('[data-ff]',main).forEach(s=>s.onchange=()=>{st[s.dataset.ff]=s.value;redraw()});
    const m=$('[data-more]',main);m&&(m.onclick=()=>{st.n=(st.n||50)+50;redraw()});
  },
  /* ================= ORDER HISTORY ================= */
  oSt:{q:'',status:'',pay:'',type:'',range:'all',sort:'date',dir:-1,n:50},
  async ordersTab(main){main.innerHTML='<p class="hint">Loading orders…</p>';let all;try{all=await this.loadOrders()}catch(e){main.innerHTML=`<p class="adm-err">Could not load orders: ${esc(e.message)}</p>`;return}this.drawOrders(main,all,true)},
  drawOrders(main,all,anim){
    const st=this.oSt,[a,b]=this.dateRange(st),q=st.q.toLowerCase(),SC=this.SC,ST=Object.keys(SC),PML=this.PML;
    let L=all.filter(o=>o.date>=a&&o.date<b&&(!st.status||o.status===st.status)&&(!st.pay||o.payment.method===st.pay)&&(!st.type||(o.fulfilment.type==='delivery'?'delivery':'pickup')===st.type)&&(!q||(o.id+' '+o.customer.name+' '+o.customer.phone+' '+o.customer.email+' '+o.items.map(i=>i.name).join(' ')).toLowerCase().includes(q)));
    L=this.sortBy(L,st,{date:o=>o.date,id:o=>o.id,cust:o=>o.customer.name,items:o=>o.items.reduce((n,i)=>n+i.qty,0),total:o=>o.total,status:o=>o.status});
    const live=L.filter(o=>o.status!=='cancelled'),tot=live.reduce((n,o)=>n+o.total,0),mean=live.length?tot/live.length:0,sorted=live.map(o=>o.total).sort((x,y)=>x-y),med=sorted.length?(sorted.length%2?sorted[(sorted.length-1)/2]:(sorted[sorted.length/2-1]+sorted[sorted.length/2])/2):0;
    main.innerHTML=`<div class="dash${anim?'':' noanim'}"><div class="dash-top"><div><h3>Order history</h3><p class="hint">${all.length} orders${FB.on?'':' placed in this browser (live mode shows every customer order)'}. Click an order to see everything about it.</p></div><button type="button" class="adm-btn sm" data-csv>${icon('download')} Export CSV</button></div>
     <div class="dks">${this.kc('shopbag',L.length,'Orders','#2563eb')}${this.kc('card',tot,'Order value','#d7261e','money')}${this.kc('chart',mean,'Mean order (average)','#7c3aed','money')}${this.kc('activity',med,'Median order','#0d9488','money')}${this.kc('clock',L.filter(o=>['new','preparing','ready'].includes(o.status)).length,'Open orders','#f59e0b')}${this.kc('x',L.filter(o=>o.status==='cancelled').length,'Cancelled','#6b7280')}</div>
     <div class="dc"><div class="ft"><input type="search" data-fq placeholder="Search order, customer, phone, email or product…" value="${esc(st.q)}">${this.rangeSel(st)}
      <select data-ff="status"><option value="">All statuses</option>${ST.map(s=>`<option ${s===st.status?'selected':''}>${s}</option>`).join('')}</select>
      <select data-ff="pay"><option value="">All payments</option>${['store','paypal','bank'].map(s=>`<option value="${s}" ${s===st.pay?'selected':''}>${PML[s]}</option>`).join('')}</select>
      <select data-ff="type"><option value="">Collect & delivery</option><option value="pickup" ${st.type==='pickup'?'selected':''}>Click & collect</option><option value="delivery" ${st.type==='delivery'?'selected':''}>Delivery</option></select></div>
     ${L.length?`<div class="dt-wrap"><table class="dt"><thead><tr>${this.sortTh(st,'date','Date')}${this.sortTh(st,'id','Order')}${this.sortTh(st,'cust','Customer')}${this.sortTh(st,'items','Items',1)}<th>Type</th><th>Payment</th>${this.sortTh(st,'total','Total',1)}${this.sortTh(st,'status','Status')}</tr></thead><tbody>${L.slice(0,st.n).map(o=>`<tr class="clk" data-oid="${esc(o.id)}"><td>${new Date(o.date).toLocaleDateString('en-AU',{day:'numeric',month:'short',year:'2-digit'})}<small>${new Date(o.date).toLocaleTimeString('en-AU',{hour:'numeric',minute:'2-digit'})}</small></td><td><b>${esc(o.id)}</b></td><td>${esc(o.customer.name)}<small>${esc(o.customer.phone)}</small></td><td class="r">${o.items.reduce((n,i)=>n+i.qty,0)}</td><td>${o.fulfilment.type==='delivery'?'Delivery':'Collect'}</td><td>${esc(PML[o.payment.method]||o.payment.method)}<small class="${o.payment.status==='paid'?'pd':'tp'}">${o.payment.status==='paid'?'Paid':'To pay'}</small></td><td class="r"><b>${money(o.total)}</b></td><td><span class="pill" style="--s:${SC[o.status]}">${esc(o.status)}</span></td></tr>`).join('')}</tbody><tfoot><tr><td colspan="6">${L.length} orders shown</td><td class="r"><b>${money(L.reduce((n,o)=>n+o.total,0))}</b></td><td></td></tr></tfoot></table></div>${L.length>st.n?`<button type="button" class="adm-btn sm" data-more style="margin-top:10px">Show more (${L.length-st.n} left)</button>`:''}`:this.noData(all.length?'No orders match these filters.':'No orders yet.')}</div></div>`;
    const redraw=()=>{const y=main.scrollTop;this.drawOrders(main,all,false);main.scrollTop=y};
    this.bindTbl(main,st,redraw);this.countUp(main,anim);
    $$('[data-oid]',main).forEach(r=>r.onclick=()=>this.orderModal(all.find(o=>o.id===r.dataset.oid),()=>redraw()));
    $('[data-csv]',main).onclick=()=>this.csv([['Date','Order','Customer','Phone','Email','Items','Type','Address','Payment','Paid','Ref','Subtotal','Delivery','Total','GST','Status','Notes']].concat(L.map(o=>[new Date(o.date).toLocaleString('en-AU'),o.id,o.customer.name,o.customer.phone,o.customer.email,o.items.map(i=>i.qty+'x '+i.name).join('; '),o.fulfilment.type,o.fulfilment.address||'',o.payment.method,o.payment.status==='paid'?'yes':'no',o.payment.ref||'',o.subtotal,o.delivery,o.total,o.gst,o.status,o.notes||''])),'orders');
  },
  orderModal(o,after){if(!o)return;const SC=this.SC,ST=Object.keys(SC),PML=this.PML;
    this.modal('Order '+o.id,box=>{box.innerHTML=`<div class="om">
      <div class="om-h"><span class="pill big" style="--s:${SC[o.status]}">${esc(o.status)}</span><span>${new Date(o.date).toLocaleString('en-AU',{weekday:'short',day:'numeric',month:'short',year:'numeric',hour:'numeric',minute:'2-digit'})}</span></div>
      <div class="om-g"><div><small>Customer</small><b>${esc(o.customer.name)}</b><a href="tel:${esc(o.customer.phone)}">${icon('call')} ${esc(o.customer.phone)}</a><a href="mailto:${esc(o.customer.email)}">${icon('mail')} ${esc(o.customer.email)}</a></div>
       <div><small>${o.fulfilment.type==='delivery'?'Delivery to':'Pick up'}</small><b>${o.fulfilment.type==='delivery'?esc(o.fulfilment.address):'Click & collect in store'}</b>${o.notes?`<p class="om-n">“${esc(o.notes)}”</p>`:''}</div>
       <div><small>Payment</small><b>${esc(PML[o.payment.method]||o.payment.method)}</b><span class="${o.payment.status==='paid'?'pd':'tp'}">${o.payment.status==='paid'?'Paid':'Not paid yet'}${o.payment.ref?' · ref '+esc(o.payment.ref):''}</span></div></div>
      <table class="dt"><thead><tr><th>Item</th><th class="r">Qty</th><th class="r">Price</th><th class="r">Total</th></tr></thead><tbody>${o.items.map(i=>`<tr><td><b>${esc(i.name)}</b><small>${esc(i.cat||'')}</small></td><td class="r">${i.qty}</td><td class="r">${money(i.price)}</td><td class="r">${money(i.qty*i.price)}</td></tr>`).join('')}</tbody>
       <tfoot><tr><td colspan="3">Subtotal</td><td class="r">${money(o.subtotal)}</td></tr><tr><td colspan="3">Delivery</td><td class="r">${money(o.delivery||0)}</td></tr><tr class="gt"><td colspan="3">Total (incl. GST ${money(o.gst||o.total/11)})</td><td class="r">${money(o.total)}</td></tr></tfoot></table>
      <div class="om-act"><div class="adm-f"><label>Order status</label><select data-om-st>${ST.map(s=>`<option ${s===o.status?'selected':''}>${s}</option>`).join('')}</select></div><div class="adm-f"><label>Payment</label><select data-om-pay><option value="pending" ${o.payment.status!=='paid'?'selected':''}>Not paid yet</option><option value="paid" ${o.payment.status==='paid'?'selected':''}>Paid</option></select></div></div></div>`;
      $('[data-om-st]',box).onchange=async e=>{try{await this.updOrder(o.id,{status:e.target.value},`Order ${o.id} marked ${e.target.value}`);o.status=e.target.value;toast('Status updated');$('.om-h .pill',box).textContent=o.status;$('.om-h .pill',box).style.setProperty('--s',SC[o.status])}catch(x){toast('Could not update: '+x.message)}};
      $('[data-om-pay]',box).onchange=async e=>{try{await this.updOrder(o.id,{'payment.status':e.target.value},`Order ${o.id} payment marked ${e.target.value}`);o.payment.status=e.target.value;toast('Payment updated')}catch(x){toast('Could not update: '+x.message)}};
    },after,`<button type="button" class="adm-btn" onclick="window.print()">${icon('printer')} Print</button>`)},
  /* ================= PAYMENTS ================= */
  pSt:{q:'',pstat:'',pay:'',range:'all',sort:'date',dir:-1,n:50},
  async paymentsTab(main){main.innerHTML='<p class="hint">Loading payments…</p>';let all;try{all=await this.loadOrders()}catch(e){main.innerHTML=`<p class="adm-err">${esc(e.message)}</p>`;return}this.drawPayments(main,all,true)},
  drawPayments(main,all,anim){
    const st=this.pSt,[a,b]=this.dateRange(st),q=st.q.toLowerCase(),PML=this.PML,PMC={store:'#0d9488',paypal:'#2563eb',bank:'#7c3aed',other:'#6b7280'};
    const base=all.filter(o=>o.status!=='cancelled'&&o.date>=a&&o.date<b);
    let L=base.filter(o=>(!st.pay||o.payment.method===st.pay)&&(!st.pstat||(o.payment.status==='paid'?'paid':'pending')===st.pstat)&&(!q||(o.id+' '+o.customer.name+' '+(o.payment.ref||'')).toLowerCase().includes(q)));
    L=this.sortBy(L,st,{date:o=>o.date,id:o=>o.id,cust:o=>o.customer.name,method:o=>o.payment.method,amt:o=>o.total,pst:o=>o.payment.status});
    const paid=base.filter(o=>o.payment.status==='paid'),rec=paid.reduce((n,o)=>n+o.total,0),out=base.reduce((n,o)=>n+o.total,0)-rec;
    const by={};base.forEach(o=>{const m=o.payment.method;by[m]=by[m]||{n:0,v:0,p:0};by[m].n++;by[m].v+=o.total;if(o.payment.status==='paid')by[m].p+=o.total});
    main.innerHTML=`<div class="dash${anim?'':' noanim'}"><div class="dash-top"><div><h3>Payments</h3><p class="hint">Every order payment. Mark pay-in-store and bank-transfer orders as paid when the money arrives.</p></div><button type="button" class="adm-btn sm" data-csv>${icon('download')} Export CSV</button></div>
     <div class="dks">${this.kc('check',rec,'Received','#16a34a','money')}${this.kc('clock',out,'Outstanding (to collect)','#d97706','money')}${this.kc('card',paid.length,'Paid orders','#2563eb')}${this.kc('x',base.length-paid.length,'Unpaid orders','#d7261e')}</div>
     <div class="dgrid"><div class="dc"><div class="dc-h"><b>${icon('card')} By payment method</b></div>${this.donut(Object.entries(by).map(([k,v])=>[PML[k]||k,v.v,PMC[k]||'#6b7280']),0,'',true)}</div>
      <div class="dc span2"><div class="dc-h"><b>${icon('table')} Method summary</b></div>${Object.keys(by).length?`<table class="dt"><thead><tr><th>Method</th><th class="r">Orders</th><th class="r">Total</th><th class="r">Received</th><th class="r">Outstanding</th></tr></thead><tbody>${Object.entries(by).map(([k,v])=>`<tr><td><i class="dotc" style="background:${PMC[k]||'#6b7280'}"></i><b>${esc(PML[k]||k)}</b></td><td class="r">${v.n}</td><td class="r">${money(v.v)}</td><td class="r pd">${money(v.p)}</td><td class="r tp">${money(v.v-v.p)}</td></tr>`).join('')}</tbody></table>`:this.noData()}</div></div>
     <div class="dc"><div class="ft"><input type="search" data-fq placeholder="Search order, customer or payment ref…" value="${esc(st.q)}">${this.rangeSel(st)}<select data-ff="pay"><option value="">All methods</option>${['store','paypal','bank'].map(s=>`<option value="${s}" ${s===st.pay?'selected':''}>${PML[s]}</option>`).join('')}</select><select data-ff="pstat"><option value="">Paid & unpaid</option><option value="paid" ${st.pstat==='paid'?'selected':''}>Paid</option><option value="pending" ${st.pstat==='pending'?'selected':''}>Not paid</option></select></div>
     ${L.length?`<div class="dt-wrap"><table class="dt"><thead><tr>${this.sortTh(st,'date','Date')}${this.sortTh(st,'id','Order')}${this.sortTh(st,'cust','Customer')}${this.sortTh(st,'method','Method')}<th>Reference</th>${this.sortTh(st,'amt','Amount',1)}${this.sortTh(st,'pst','Status')}<th></th></tr></thead><tbody>${L.slice(0,st.n).map(o=>`<tr><td>${new Date(o.date).toLocaleDateString('en-AU',{day:'numeric',month:'short',year:'2-digit'})}</td><td><b>${esc(o.id)}</b></td><td>${esc(o.customer.name)}</td><td>${esc(PML[o.payment.method]||o.payment.method)}</td><td><small>${esc(o.payment.ref||'—')}</small></td><td class="r"><b>${money(o.total)}</b></td><td><span class="pill" style="--s:${o.payment.status==='paid'?'#16a34a':'#d97706'}">${o.payment.status==='paid'?'Paid':'Not paid'}</span></td><td class="r"><button type="button" class="adm-btn sm" data-tog="${esc(o.id)}">${o.payment.status==='paid'?'Mark unpaid':icon('check')+' Mark paid'}</button></td></tr>`).join('')}</tbody><tfoot><tr><td colspan="5">${L.length} payments</td><td class="r"><b>${money(L.reduce((n,o)=>n+o.total,0))}</b></td><td colspan="2"></td></tr></tfoot></table></div>${L.length>st.n?`<button type="button" class="adm-btn sm" data-more style="margin-top:10px">Show more</button>`:''}`:this.noData('No payments match.')}</div></div>`;
    const redraw=()=>{const y=main.scrollTop;this.drawPayments(main,all,false);main.scrollTop=y};
    this.bindTbl(main,st,redraw);this.countUp(main,anim);this.bindDonuts(main,anim,()=>{});
    $$('[data-tog]',main).forEach(btn=>btn.onclick=async()=>{const o=all.find(x=>x.id===btn.dataset.tog),v=o.payment.status==='paid'?'pending':'paid';try{await this.updOrder(o.id,{'payment.status':v},`Order ${o.id} payment marked ${v==='paid'?'paid':'unpaid'}`);o.payment.status=v;toast(v==='paid'?'Marked as paid ✓':'Marked as not paid');redraw()}catch(e){toast('Could not update: '+e.message)}});
    $('[data-csv]',main).onclick=()=>this.csv([['Date','Order','Customer','Method','Reference','Amount','Paid']].concat(L.map(o=>[new Date(o.date).toLocaleString('en-AU'),o.id,o.customer.name,PML[o.payment.method]||o.payment.method,o.payment.ref||'',o.total,o.payment.status==='paid'?'yes':'no'])),'payments');
  },
  /* ================= PRODUCT TABLE ================= */
  prSt:{q:'',cat:'',avail:'',sort:'',dir:1,n:100},
  async productsTab(main){let all=[];try{all=await this.loadOrders()}catch(e){}this.drawProducts(main,all,true)},
  drawProducts(main,all,anim){
    const st=this.prSt,q=st.q.toLowerCase(),sold={};all.filter(o=>o.status!=='cancelled').forEach(o=>o.items.forEach(i=>{const k=i.key||i.name;sold[k]=sold[k]||{q:0,v:0};sold[k].q+=i.qty;sold[k].v+=i.qty*i.price}));
    let L=[];C.shop.items.forEach((c,ci)=>(c.products||[]).forEach((p,pi)=>{const s=sold[cartKey(c,p)]||sold[p.name]||{q:0,v:0};L.push({c,ci,p,pi,price:priceOf(p),on:canBuy(c,p),sq:s.q,sv:s.v})}));
    const total=L.length,online=L.filter(x=>x.on).length,noPrice=L.filter(x=>!x.price).length,avg=L.filter(x=>x.price).reduce((n,x)=>n+x.price,0)/(L.filter(x=>x.price).length||1);
    L=L.filter(x=>(!st.cat||x.c.id===st.cat)&&(!st.avail||(st.avail==='online'?x.on:st.avail==='noprice'?!x.price:!x.on))&&(!q||(x.p.name+' '+(x.p.desc||'')+' '+(x.p.tag||'')+' '+x.c.title).toLowerCase().includes(q)));
    L=this.sortBy(L,st,{name:x=>x.p.name,cat:x=>x.c.title,price:x=>x.price,sq:x=>x.sq,sv:x=>x.sv});
    main.innerHTML=`<div class="dash${anim?'':' noanim'}"><div class="dash-top"><div><h3>Product table</h3><p class="hint">Every product in one table. Click a column to sort, click a row to edit.</p></div><div class="sa-btns"><button type="button" class="adm-btn sm" data-csv>${icon('download')} Export CSV</button><button type="button" class="adm-btn sm pri" data-goshop>${icon('cart')} Shop manager</button></div></div>
     <div class="dks">${this.kc('box',total,'Total products','#2563eb')}${this.kc('cart',online,'Sold online','#16a34a')}${this.kc('x',noPrice,'Without a price','#d97706')}${this.kc('card',avg,'Average price','#7c3aed','money')}${this.kc('grid',C.shop.items.length,'Categories','#d7261e')}</div>
     <div class="dc"><div class="ft"><input type="search" data-fq placeholder="Search products…" value="${esc(st.q)}"><select data-ff="cat"><option value="">All categories</option>${C.shop.items.map(c=>`<option value="${esc(c.id)}" ${c.id===st.cat?'selected':''}>${esc(c.title)}</option>`).join('')}</select><select data-ff="avail"><option value="">All products</option><option value="online" ${st.avail==='online'?'selected':''}>Online</option><option value="store" ${st.avail==='store'?'selected':''}>In store only</option><option value="noprice" ${st.avail==='noprice'?'selected':''}>No price</option></select></div>
     ${L.length?`<div class="dt-wrap"><table class="dt"><thead><tr><th></th>${this.sortTh(st,'name','Product')}${this.sortTh(st,'cat','Category')}${this.sortTh(st,'price','Price',1)}<th>Shows</th><th>Online</th>${this.sortTh(st,'sq','Sold',1)}${this.sortTh(st,'sv','Revenue',1)}</tr></thead><tbody>${L.slice(0,st.n).map(x=>`<tr class="clk" data-pe="${x.ci}:${x.pi}" style="--c:${esc(x.c.color||'#d7261e')}"><td><span class="sa-pv sm">${this.pvAdm(x.c,x.p)}</span></td><td><b>${esc(x.p.name)}</b>${x.p.tag?`<small>${esc(x.p.tag)}</small>`:''}</td><td>${esc(x.c.title)}</td><td class="r">${x.price?money(x.price):'<span class="tp">—</span>'}</td><td>${x.p.show==='image'&&x.p.img?'Image':'Icon'}</td><td>${x.on?'<span class="pd">✓ Yes</span>':'<span class="tp">No</span>'}</td><td class="r">${x.sq}</td><td class="r">${money(x.sv)}</td></tr>`).join('')}</tbody></table></div>${L.length>st.n?`<button type="button" class="adm-btn sm" data-more style="margin-top:10px">Show more (${L.length-st.n} left)</button>`:''}`:this.noData('No products match.')}</div></div>`;
    const redraw=()=>{const y=main.scrollTop;this.drawProducts(main,all,false);main.scrollTop=y};
    this.bindTbl(main,st,redraw);this.countUp(main,anim);
    $('[data-goshop]',main).onclick=()=>{this.shopCat=null;this.go('shop')};
    $$('[data-pe]',main).forEach(r=>r.onclick=()=>{const [ci,pi]=r.dataset.pe.split(':').map(Number);this.editProduct(ci,pi,false,redraw)});
    $('[data-csv]',main).onclick=()=>this.csv([['Product','Category','Price','Badge','Online','Sold','Revenue','Description']].concat(L.map(x=>[x.p.name,x.c.title,x.p.price||'',x.p.tag||'',x.on?'yes':'no',x.sq,x.sv.toFixed(2),x.p.desc||''])),'products');
  },
  /* ================= FINANCE TRACKER ================= */
  fSt:{range:'month',type:'',q:'',sort:'date',dir:-1,n:50},
  FCAT:{income:['In-store sales','Lotto commission','Parcel & postage','Wholesale','Services','Other income'],expense:['Stock purchase','Rent','Wages','Utilities','Supplies','Marketing','Bank & card fees','Insurance','Repairs','Other expense']},
  async finLoad(){if(FB.on&&FB.user){const qs=await FB.db.collection('finance').get();return qs.docs.map(d=>d.data())}return ls.json('fsn_finance',[])},
  async finSave(e,del){if(FB.on&&FB.user){const r=FB.db.collection('finance').doc(e.id);del?await r.delete():await r.set(e)}else{let l=ls.json('fsn_finance',[]);l=l.filter(x=>x.id!==e.id);if(!del)l.push(e);ls.set('fsn_finance',JSON.stringify(l))}},
  async financeTab(main){main.innerHTML='<p class="hint">Loading finance…</p>';let o=[],f=[];try{[o,f]=await Promise.all([this.loadOrders(),this.finLoad()])}catch(e){main.innerHTML=`<p class="adm-err">${esc(e.message)}</p>`;return}this._fin={o,f};this.drawFinance(main,true)},
  drawFinance(main,anim){
    const st=this.fSt,[a,b]=this.dateRange(st),{o,f}=this._fin,q=st.q.toLowerCase();
    const ts=e=>+new Date(e.date+'T12:00:00');
    const rows=[...o.filter(x=>x.status!=='cancelled').map(x=>({id:x.id,auto:1,t:x.date,date:new Date(x.date).toISOString().slice(0,10),type:'income',category:'Online shop',desc:`Order ${x.id} · ${x.customer.name}`,amount:x.total,method:this.PML[x.payment.method]||x.payment.method})),...f.map(e=>({...e,t:ts(e)}))];
    const inR=rows.filter(r=>r.t>=a&&r.t<b),inc=inR.filter(r=>r.type==='income').reduce((n,r)=>n+ +r.amount,0),exp=inR.filter(r=>r.type==='expense').reduce((n,r)=>n+ +r.amount,0),onl=inR.filter(r=>r.auto).reduce((n,r)=>n+ +r.amount,0),oc=inR.filter(r=>r.auto).length;
    // monthly chart (last 6 months)
    const now=new Date(),M=[];for(let i=5;i>=0;i--){const d=new Date(now.getFullYear(),now.getMonth()-i,1),e=new Date(now.getFullYear(),now.getMonth()-i+1,1);const r=rows.filter(x=>x.t>=+d&&x.t<+e);M.push({l:d.toLocaleDateString('en-AU',{month:'short'}),lf:d.toLocaleDateString('en-AU',{month:'long',year:'numeric'}),i:r.filter(x=>x.type==='income').reduce((n,x)=>n+ +x.amount,0),e:r.filter(x=>x.type==='expense').reduce((n,x)=>n+ +x.amount,0)})}
    const ec={};inR.filter(r=>r.type==='expense').forEach(r=>ec[r.category]=(ec[r.category]||0)+ +r.amount);const ECOL=['#d7261e','#f59e0b','#2563eb','#7c3aed','#0d9488','#db2777','#16a34a','#475569','#ea580c','#0891b2'];
    const ic={};inR.filter(r=>r.type==='income').forEach(r=>ic[r.category]=(ic[r.category]||0)+ +r.amount);
    let T=inR.filter(r=>(!st.type||r.type===st.type)&&(!q||(r.desc+' '+r.category+' '+(r.method||'')).toLowerCase().includes(q)));T=this.sortBy(T,st,{date:r=>r.t,cat:r=>r.category,amt:r=>+r.amount*(r.type==='expense'?-1:1),type:r=>r.type});
    main.innerHTML=`<div class="dash${anim?'':' noanim'}"><div class="dash-top"><div><h3>Finance tracker</h3><p class="hint">Online orders are added automatically. Add your other income and expenses (stock, rent, wages…) to see your real profit.</p></div><div class="sa-btns">${this.rangeSel(st)}<button type="button" class="adm-btn sm" data-csv>${icon('download')} CSV</button><button type="button" class="adm-btn sm" data-fadd="expense">${icon('minus')} Expense</button><button type="button" class="adm-btn sm pri" data-fadd="income">${icon('plus')} Income</button></div></div>
     <div class="dks">${this.kc('trend',inc,'Income','#16a34a','money')}${this.kc('wallet',exp,'Expenses','#d7261e','money')}${this.kc('chart',inc-exp,'Profit','#2563eb','money',`<em class="${inc-exp>=0?'up':'down'}">${inc?Math.round((inc-exp)/inc*100)+'% margin':''}</em>`)}${this.kc('cart',onl,'Online shop sales','#f97316','money')}${this.kc('card',oc?onl/oc:0,'Mean order','#7c3aed','money')}${this.kc('database',inc/11,'GST in income (est.)','#475569','money')}</div>
     <div class="dgrid"><div class="dc span2 dc-fchart"><div class="dc-h"><b>${icon('chart')} Income vs expenses <small>last 6 months</small></b><span class="lg"><i style="background:#16a34a"></i>Income <i style="background:#d7261e"></i>Expenses <i style="background:#2563eb;border-radius:50%"></i>Profit</span></div>${this.finChart(M)}</div>
      <div class="dc"><div class="dc-h"><b>${icon('wallet')} Expenses by category</b></div>${this.donut(Object.entries(ec).sort((x,y)=>y[1]-x[1]).map(([k,v],i)=>[k,v,ECOL[i%10]]),0,'',true)}</div>
      <div class="dc"><div class="dc-h"><b>${icon('trend')} Income by source</b></div>${this.hbars(Object.entries(ic).sort((x,y)=>y[1]-x[1]).map(([k,v],i)=>[k,v,['#16a34a','#0d9488','#2563eb','#7c3aed','#f59e0b','#db2777','#475569'][i%7]]))}</div>
      <div class="dc span2"><div class="dc-h"><b>${icon('database')} Profit & loss</b></div><ul class="fin">${Object.entries(ic).map(([k,v])=>`<li><span>${esc(k)}</span><b class="g">${money(v)}</b></li>`).join('')}<li class="tot"><span>Total income</span><b>${money(inc)}</b></li>${Object.entries(ec).map(([k,v])=>`<li><span>${esc(k)}</span><b class="m">− ${money(v)}</b></li>`).join('')}<li class="tot"><span>Total expenses</span><b>− ${money(exp)}</b></li><li class="tot"><span>Net profit</span><b style="color:${inc-exp>=0?'#16a34a':'#dc2626'}">${money(inc-exp)}</b></li></ul></div></div>
     <div class="dc"><div class="dc-h"><b>${icon('table')} Transactions</b><small>${T.length} in this period</small></div><div class="ft"><input type="search" data-fq placeholder="Search transactions…" value="${esc(st.q)}"><select data-ff="type"><option value="">Income & expenses</option><option value="income" ${st.type==='income'?'selected':''}>Income</option><option value="expense" ${st.type==='expense'?'selected':''}>Expenses</option></select></div>
     ${T.length?`<div class="dt-wrap"><table class="dt"><thead><tr>${this.sortTh(st,'date','Date')}${this.sortTh(st,'type','Type')}${this.sortTh(st,'cat','Category')}<th>Description</th><th>Method</th>${this.sortTh(st,'amt','Amount',1)}<th></th></tr></thead><tbody>${T.slice(0,st.n).map(r=>`<tr><td>${new Date(r.t).toLocaleDateString('en-AU',{day:'numeric',month:'short',year:'2-digit'})}</td><td><span class="pill" style="--s:${r.type==='income'?'#16a34a':'#d7261e'}">${r.type}</span></td><td>${esc(r.category)}</td><td>${esc(r.desc||'')}${r.auto?'<small>Automatic · from online shop</small>':''}</td><td>${esc(r.method||'')}</td><td class="r"><b class="${r.type==='income'?'pd':'neg'}">${r.type==='income'?'+':'−'} ${money(+r.amount)}</b></td><td class="r">${r.auto?'':`<button type="button" class="ib" data-fed="${esc(r.id)}" title="Edit">${icon('edit')}</button><button type="button" class="ib del" data-fdel="${esc(r.id)}" title="Delete">${icon('trash')}</button>`}</td></tr>`).join('')}</tbody></table></div>${T.length>st.n?`<button type="button" class="adm-btn sm" data-more style="margin-top:10px">Show more</button>`:''}`:this.noData('No transactions in this period — add income or an expense.')}</div></div>`;
    const redraw=(an=false)=>{const y=main.scrollTop;this.drawFinance(main,an);main.scrollTop=y};
    this.bindTbl(main,st,()=>redraw());this.countUp(main,anim);this.bindDonuts(main,anim,()=>{});
    const svg=$('.dc-fchart svg',main);svg&&$$('[data-m]',svg).forEach(g=>{const m=M[g.dataset.m];g.onmousemove=e=>{$$('[data-m]',svg).forEach(x=>x.classList.toggle('on',x===g));this.tip(e,`<b>${m.lf}</b><span style="color:#86efac">Income ${money(m.i)}</span><span style="color:#fca5a5">Expenses ${money(m.e)}</span><span>Profit ${money(m.i-m.e)}</span>`)};g.onmouseleave=()=>{g.classList.remove('on');this.untip()}});
    $$('[data-fadd]',main).forEach(b=>b.onclick=()=>this.finEntry({type:b.dataset.fadd},()=>redraw(true)));
    $$('[data-fed]',main).forEach(b=>b.onclick=()=>this.finEntry(f.find(x=>x.id===b.dataset.fed),()=>redraw()));
    $$('[data-fdel]',main).forEach(b=>b.onclick=async()=>{const e=f.find(x=>x.id===b.dataset.fdel);if(!e||!confirm(`Delete this ${e.type}: ${e.category} ${money(+e.amount)}?`))return;await this.finSave(e,true);f.splice(f.indexOf(e),1);Activity.add('remove',`Deleted ${e.type} ${e.category} ${money(+e.amount)}`);redraw()});
    $('[data-csv]',main).onclick=()=>this.csv([['Date','Type','Category','Description','Method','Amount']].concat(T.map(r=>[r.date,r.type,r.category,r.desc||'',r.method||'',(r.type==='expense'?-1:1)*(+r.amount)])),'finance');
  },
  finChart(M){const max=Math.max(...M.map(m=>Math.max(m.i,m.e)),0);if(!max)return this.noData('No income or expenses yet.');
    const W=640,H=230,pl=50,pb=26,pt=14,gw=(W-pl-8)/M.length,nice=(m=>{const p=Math.pow(10,Math.floor(Math.log10(m))),f=m/p;return (f<=1?1:f<=2?2:f<=5?5:10)*p})(max),y=v=>pt+(H-pt-pb)*(1-Math.max(0,v)/nice);
    const pts=M.map((m,k)=>[pl+k*gw+gw/2,y(m.i-m.e)]);
    return `<svg class="chart fchart" viewBox="0 0 ${W} ${H}">${[0,.25,.5,.75,1].map(t=>`<line x1="${pl}" x2="${W-4}" y1="${y(nice*t)}" y2="${y(nice*t)}" class="gl"/><text x="${pl-6}" y="${y(nice*t)+4}" text-anchor="end" class="ax">$${nice*t>=1000?(nice*t/1000)+'k':Math.round(nice*t)}</text>`).join('')}
     ${M.map((m,k)=>{const x=pl+k*gw,w=gw*.3;return `<g data-m="${k}" class="fg"><rect class="hit" x="${x}" y="${pt}" width="${gw}" height="${H-pt-pb}"/><rect class="bf inc" x="${x+gw*.18}" y="${y(m.i)}" width="${w}" height="${H-pb-y(m.i)}" rx="4" style="animation-delay:${k*60}ms"/><rect class="bf exp" x="${x+gw*.52}" y="${y(m.e)}" width="${w}" height="${H-pb-y(m.e)}" rx="4" style="animation-delay:${k*60+30}ms"/><text x="${x+gw/2}" y="${H-8}" text-anchor="middle" class="ax">${m.l}</text></g>`}).join('')}
     <path class="ln prof" pathLength="1" d="${pts.map((p,k)=>(k?'L':'M')+p[0]+' '+p[1]).join(' ')}"/>${pts.map((p,k)=>`<circle class="dot pdot" cx="${p[0]}" cy="${p[1]}" r="4" style="animation-delay:${600+k*60}ms"/>`).join('')}</svg>`},
  finEntry(e,after){const isNew=!e.id;const x=isNew?{id:'F'+Date.now().toString(36),date:todayIso(),type:e.type||'expense',category:'',desc:'',amount:'',method:'Card (EFTPOS)'}:{...e};
    const m=this.modal(isNew?(x.type==='income'?'Add income':'Add expense'):'Edit '+x.type,box=>{box.innerHTML=`<div class="adm-grid2 fe">
      <div class="adm-f"><label>Type</label><div class="seg-t big"><button type="button" data-ty="income" class="${x.type==='income'?'on':''}">${icon('plus')} Income</button><button type="button" data-ty="expense" class="${x.type==='expense'?'on':''}">${icon('minus')} Expense</button></div></div>
      <div class="adm-f"><label>Date</label><input type="date" data-k="date" value="${esc(x.date)}"></div>
      <div class="adm-f"><label>Amount ($)</label><input type="number" step="0.01" min="0" inputmode="decimal" data-k="amount" value="${esc(x.amount)}" placeholder="0.00"></div>
      <div class="adm-f"><label>Category</label><input list="fcats" data-k="category" value="${esc(x.category)}" placeholder="Choose or type…"><datalist id="fcats"></datalist></div>
      <div class="adm-f" style="grid-column:1/-1"><label>Description</label><input data-k="desc" value="${esc(x.desc)}" placeholder="e.g. Coca-Cola delivery invoice #1234"></div>
      <div class="adm-f"><label>Paid with</label><select data-k="method">${['Cash','Card (EFTPOS)','Bank transfer','PayPal','Direct debit','Other'].map(v=>`<option ${v===x.method?'selected':''}>${v}</option>`).join('')}</select></div>
      <p class="adm-err" data-fe style="grid-column:1/-1;margin:0"></p></div>`;
      const fillCats=()=>{$('#fcats',box).innerHTML=this.FCAT[x.type].map(c=>`<option value="${esc(c)}">`).join('')};fillCats();
      $$('[data-ty]',box).forEach(b=>b.onclick=()=>{x.type=b.dataset.ty;$$('[data-ty]',box).forEach(y=>y.classList.toggle('on',y===b));fillCats()});
      $$('[data-k]',box).forEach(i=>i.oninput=i.onchange=()=>x[i.dataset.k]=i.value);
      setTimeout(()=>$('[data-k=amount]',box).focus(),200);
    },null,`<button type="button" class="adm-btn pri" data-fsave>${icon('save')} ${isNew?'Add':'Save'}</button>`);
    const d=$('[data-mx].pri',m.ov);d&&d.remove();
    $('[data-fsave]',m.ov).onclick=async()=>{const err=$('[data-fe]',m.ov);x.amount=String(Math.round(parseFloat(x.amount)*100)/100);if(!(+x.amount>0))return err.textContent='Enter an amount above $0.';if(!x.category.trim())return err.textContent='Choose a category.';if(!x.date)return err.textContent='Choose a date.';
      try{await this.finSave(x)}catch(e){return err.textContent='Could not save: '+e.message}
      const l=this._fin.f,i=l.findIndex(y=>y.id===x.id);if(i>-1)l[i]=x;else l.push(x);Activity.add(isNew?'add':'edit',`${isNew?'Added':'Updated'} ${x.type}: ${x.category} ${money(+x.amount)}`);toast(`${x.type==='income'?'Income':'Expense'} saved ✓`);m.close();after&&after()};
  },
  noData(t){return `<div class="dc-empty">${icon('chart')}<span>${esc(t||'No sales in this period yet.')}</span></div>`},
  barChart(B,metric,type){
    const val=b=>metric==='orders'?b.n:b.v,fmt=v=>metric==='orders'?String(v):(v>=1000?'$'+(v/1000).toFixed(1)+'k':'$'+Math.round(v));
    const max=Math.max(...B.map(val),0);if(!max)return this.noData();
    const W=640,H=230,pl=46,pb=26,pt=16,bw=(W-pl-8)/B.length,nice=(m=>{const p=Math.pow(10,Math.floor(Math.log10(m))),f=m/p;return (f<=1?1:f<=2?2:f<=5?5:10)*p})(max),ticks=[0,.25,.5,.75,1];
    const y=v=>pt+(H-pt-pb)*(1-v/nice),every=Math.ceil(B.length/10),cx=i=>pl+i*bw+bw/2;
    const grid=ticks.map(t=>`<line x1="${pl}" x2="${W-4}" y1="${y(nice*t)}" y2="${y(nice*t)}" class="gl"/><text x="${pl-6}" y="${y(nice*t)+4}" text-anchor="end" class="ax">${metric==='orders'?Math.round(nice*t):'$'+(nice*t>=1000?(nice*t/1000)+'k':Math.round(nice*t))}</text>`).join('');
    const labels=B.map((b,i)=>i%every===0?`<text x="${cx(i)}" y="${H-8}" text-anchor="middle" class="ax">${b.l}</text>`:'').join('');
    let body='';
    if(type==='line'){
      const pts=B.map((b,i)=>[cx(i),y(val(b))]),d=pts.map((p,i)=>(i?'L':'M')+p[0].toFixed(1)+' '+p[1].toFixed(1)).join(' ');
      body=`<defs><linearGradient id="lg-a" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#d7261e" stop-opacity=".32"/><stop offset="1" stop-color="#d7261e" stop-opacity="0"/></linearGradient></defs>
       <path class="ln-a" d="${d} L${pts[pts.length-1][0]} ${H-pb} L${pts[0][0]} ${H-pb} Z" fill="url(#lg-a)"/><path class="ln" d="${d}" pathLength="1"/>
       <line class="xh" x1="0" x2="0" y1="${pt}" y2="${H-pb}"/>${pts.map((p,i)=>`<circle class="dot" cx="${p[0]}" cy="${p[1]}" r="3.5" style="animation-delay:${400+i*20}ms" data-i="${i}"/>`).join('')}
       ${B.map((b,i)=>`<rect class="hit" x="${pl+i*bw}" y="${pt}" width="${bw}" height="${H-pt-pb}" data-i="${i}"/>`).join('')}`;
    }else{
      body=B.map((b,i)=>{const x=pl+i*bw+bw*.18,w=bw*.64,v=val(b),h=H-pb-y(v);return `<g class="bar" data-i="${i}"><rect class="hit" x="${pl+i*bw}" y="${pt}" width="${bw}" height="${H-pt-pb}"/><rect class="bf" x="${x}" y="${y(v)}" width="${w}" height="${Math.max(0,h)}" rx="${Math.min(5,w/3)}" style="animation-delay:${i*25}ms"/>${v&&B.length<=31?`<text x="${x+w/2}" y="${y(v)-5}" text-anchor="middle" class="bv" style="animation-delay:${300+i*25}ms">${fmt(v)}</text>`:''}</g>`}).join('');
    }
    return `<svg class="chart ${type}" viewBox="0 0 ${W} ${H}" role="img" aria-label="Sales chart">${grid}${body}${labels}</svg>`;
  },
  bindChart(main,B,onPick){
    const svg=$('.dc-sales svg.chart',main);if(!svg)return;const line=svg.classList.contains('line'),xh=$('.xh',svg);
    const show=(i,e)=>{const b=B[i];this.tip(e,`<b>${esc(b.lf||b.l)}</b><span>${money(b.v)} sales</span><span>${b.n} order${b.n===1?'':'s'}</span><small>Click to see these orders</small>`);
      $$('.bar,.dot',svg).forEach(g=>g.classList.toggle('on',g.dataset.i==i));if(line&&xh){const c=$(`.dot[data-i="${i}"]`,svg);xh.setAttribute('x1',c.getAttribute('cx'));xh.setAttribute('x2',c.getAttribute('cx'));xh.classList.add('on')}};
    $$('[data-i]',svg).forEach(el=>{el.addEventListener('mousemove',e=>show(el.dataset.i,e));el.addEventListener('click',()=>onPick(B[el.dataset.i]))});
    svg.addEventListener('mouseleave',()=>{this.untip();$$('.on',svg).forEach(x=>x.classList.remove('on'))});
  },
  tip(e,html){let t=$('.dtip',this.root);if(!t){t=document.createElement('div');t.className='dtip';$('.adm-drawer',this.root).appendChild(t)}t.innerHTML=html;t.classList.add('show');const r=t.getBoundingClientRect();let x=e.clientX+14,y=e.clientY-r.height-12;if(x+r.width>innerWidth-8)x=e.clientX-r.width-14;if(y<8)y=e.clientY+16;t.style.left=x+'px';t.style.top=y+'px'},
  untip(){const t=$('.dtip',this.root);t&&t.classList.remove('show')},
  donut(D,total,unit,isMoney,key){
    const t=D.reduce((n,d)=>n+d[1],0);if(!t)return this.noData();
    let a=0;const r=46,C2=2*Math.PI*r,fv=v=>isMoney?(v>=1000?'$'+(v/1000).toFixed(1)+'k':'$'+Math.round(v)):v;
    return `<div class="donut" data-key="${key||''}" data-tot="${esc(fv(t))}" data-unit="${esc(isMoney?'total':unit)}"><svg viewBox="0 0 120 120" role="img" aria-label="Breakdown chart"><circle cx="60" cy="60" r="${r}" fill="none" stroke="var(--a-line)" stroke-width="14"/>${D.map(([l,v,c],i)=>{const len=v/t*C2,s=`<circle class="seg" data-j="${i}" data-l="${esc(l)}" data-v="${esc(isMoney?money(v):v)}" data-p="${Math.round(v/t*100)}" data-len="${len}" data-c2="${C2}" cx="60" cy="60" r="${r}" fill="none" stroke="${c}" stroke-width="14" stroke-dasharray="0 ${C2}" stroke-dashoffset="${-a}" transform="rotate(-90 60 60)" style="transition-delay:${i*120}ms"/>`;a+=len;return s}).join('')}<text x="60" y="58" text-anchor="middle" class="dn-v">${fv(t)}</text><text x="60" y="74" text-anchor="middle" class="dn-l">${isMoney?'total':esc(unit)}</text></svg>
     <ul>${D.map(([l,v,c],i)=>`<li data-j="${i}" data-l="${esc(l)}"><i style="background:${c}"></i><span>${esc(l)}</span><b>${isMoney?money(v):v}</b><small>${Math.round(v/t*100)}%</small></li>`).join('')}</ul></div>`;
  },
  bindDonuts(main,anim,onPick){
    $$('.donut',main).forEach(dn=>{const segs=$$('.seg',dn),lis=$$('li',dn),V=$('.dn-v',dn),U=$('.dn-l',dn);
      const set=()=>segs.forEach(s=>s.setAttribute('stroke-dasharray',`${s.dataset.len} ${s.dataset.c2-s.dataset.len}`));
      if(anim)requestAnimationFrame(()=>requestAnimationFrame(set));else{segs.forEach(s=>s.style.transition='none');set()}
      const hi=j=>{dn.classList.toggle('hl',j!=null);segs.forEach(s=>s.classList.toggle('on',s.dataset.j==j));lis.forEach(l=>l.classList.toggle('on',l.dataset.j==j));const s=segs[j];if(s){V.textContent=s.dataset.p+'%';U.textContent=s.dataset.l}else{V.textContent=dn.dataset.tot;U.textContent=dn.dataset.unit}};
      [...segs,...lis].forEach(el=>{el.addEventListener('mouseenter',e=>{hi(el.dataset.j);if(el.classList.contains('seg'))this.tip(e,`<b>${esc(el.dataset.l)}</b><span>${esc(el.dataset.v)} · ${el.dataset.p}%</span>${dn.dataset.key?'<small>Click to filter orders</small>':''}`)});el.addEventListener('mousemove',e=>{if(el.classList.contains('seg'))this.tip(e,$('.dtip',this.root).innerHTML)});el.addEventListener('mouseleave',()=>{hi(null);this.untip()});
        if(dn.dataset.key)el.addEventListener('click',()=>onPick(dn.dataset.key,el.dataset.l))});
    });
  },
  hbars(D){if(!D.length)return this.noData();const m=Math.max(...D.map(d=>d[1]));return `<div class="hb">${D.map(([l,v,c],i)=>`<button type="button" class="hb-r" data-hcat="${esc(l)}" title="Show ${esc(l)} orders"><span>${esc(l)}</span><div><i style="width:${v/m*100}%;background:${c};animation-delay:${i*70}ms"></i></div><b>${money(v)}</b></button>`).join('')}</div>`},
  countUp(main,anim){$$('[data-cnt]',main).forEach(el=>{const to=+el.dataset.cnt,m=el.dataset.fmt==='money',f=v=>m?money(v):Math.round(v).toLocaleString('en-AU');if(!anim||reduceMotion||!to){el.textContent=f(to);return}const t0=performance.now(),D=900;const step=t=>{const p=Math.min(1,(t-t0)/D),e=1-Math.pow(1-p,3);el.textContent=f(to*e);if(p<1&&el.isConnected)requestAnimationFrame(step)};requestAnimationFrame(step)})},
  actHTML(list,grouped){
    if(!list.length)return '<p style="color:#8a837a;margin:8px 0 14px">No activity yet.</p>';
    let day='',h='<div class="act-list">';
    list.forEach(e=>{const T=TYPES[e.type]||TYPES.edit;if(grouped){const d=new Date(e.t),ds=d.toDateString(),lab=ds===new Date().toDateString()?'Today':ds===new Date(Date.now()-864e5).toDateString()?'Yesterday':d.toLocaleDateString('en-AU',{weekday:'long',day:'numeric',month:'long'});if(lab!==day){day=lab;h+=`<div class="timeline-day">${esc(lab)}</div>`}}
      h+=`<div class="act"><span class="ai" style="background:${T.c}">${icon(T.ico)}</span><div><b>${esc(T.l)}</b> · ${esc(e.msg)}<small>${esc(e.who||'')} · ${new Date(e.t).toLocaleTimeString('en-AU',{hour:'numeric',minute:'2-digit'})} · ${esc(ago(e.t))}</small></div></div>`});
    return h+'</div>';
  },
  activityTab(main){
    const all=Activity.list(),f=FILTERS[this.actFilter][1],q=this.actQuery.toLowerCase();
    const list=all.filter(e=>(!f||f.includes(e.type))&&(!q||(e.msg+' '+e.who).toLowerCase().includes(q)));
    main.innerHTML=`<h3>Activity log</h3><p class="hint">Every edit, save, publish and sign-in is recorded here${FB.on?' and shared with all staff in live mode':' in this browser'}. ${all.length} entries.</p>
    <div class="act-filter">${Object.entries(FILTERS).map(([k,v])=>`<button type="button" data-f="${k}" class="${k===this.actFilter?'on':''}">${esc(v[0])}</button>`).join('')}</div>
    <div style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:10px"><input type="search" placeholder="Search activity…" value="${esc(this.actQuery)}" style="flex:1;min-width:180px"><button class="adm-btn" data-csv>${icon('download')} Export CSV</button><button class="adm-btn danger" data-clear>${icon('trash')} Clear</button></div>
    ${this.actHTML(list.slice(0,300),true)}`;
    $$('[data-f]',main).forEach(b=>b.onclick=()=>{this.actFilter=b.dataset.f;this.activityTab(main)});
    const inp=$('input[type=search]',main);inp.oninput=()=>{this.actQuery=inp.value;clearTimeout(this._aq);this._aq=setTimeout(()=>{this.activityTab(main);const i=$('input[type=search]',main);i.focus();i.setSelectionRange(i.value.length,i.value.length)},250)};
    $('[data-csv]',main).onclick=()=>dl(new Blob([Activity.csv()],{type:'text/csv'}),'website-activity-'+todayIso()+'.csv');
    $('[data-clear]',main).onclick=()=>{if(!confirm('Clear the activity log in this browser?'))return;Activity.clear();Activity.add('settings','Cleared the activity log')};
  },
  field(f,obj){
    if(f.t==='group'){const fs=document.createElement('fieldset');fs.className='adm-group';fs.innerHTML=`<legend>${esc(f.l)}</legend>`;const g=document.createElement('div');g.className='adm-grid2';f.fields.forEach(x=>{const el=this.field(x,obj);if(['textarea','strings','image','list'].includes(x.t))el.style.gridColumn='1/-1';g.appendChild(el)});fs.appendChild(g);return fs}
    const wrap=document.createElement('div');wrap.className='adm-f';
    const lab=f.l?`<label>${esc(f.l)}</label>`:'',help=f.h?`<small>${esc(f.h)}</small>`:'',val=f.k?getP(obj,f.k):undefined;
    const set=v=>{setP(obj,f.k,v);this.changed(f.l)};
    switch(f.t){
      case 'text':case 'date':case 'number':case 'time':{wrap.innerHTML=`${lab}<input type="${f.t}" value="${esc(val??'')}">${help}`;$('input',wrap).oninput=e=>set(e.target.value);break}
      case 'textarea':{wrap.innerHTML=`${lab}<textarea>${esc(val??'')}</textarea>${help}`;$('textarea',wrap).oninput=e=>set(e.target.value);break}
      case 'strings':{wrap.innerHTML=`${lab}<textarea>${esc((val||[]).join('\n'))}</textarea><small>One item per line.</small>`;$('textarea',wrap).oninput=e=>set(e.target.value.split('\n').map(s=>s.trim()).filter(Boolean));break}
      case 'toggle':{wrap.innerHTML=`<label class="adm-tog"><input type="checkbox" ${f.k.endsWith('closed')?(val?'checked':''):(val!==false?'checked':'')}> ${esc(f.l)}</label>`;$('input',wrap).onchange=e=>set(e.target.checked);break}
      case 'color':{wrap.innerHTML=`${lab}<div class="adm-color"><input type="color" value="${esc(/^#[0-9a-f]{6}$/i.test(val)?val:'#d7261e')}"><input type="text" value="${esc(val||'')}"></div>`;const[c,t]=$$('input',wrap);c.oninput=()=>{t.value=c.value;set(c.value)};t.oninput=()=>{if(/^#[0-9a-f]{6}$/i.test(t.value)){c.value=t.value;set(t.value)}};break}
      case 'select':{const OP=(f.opts||f.o).map(o=>Array.isArray(o)?o:[o,o]),cv=val==null||val===''?OP[0][0]:val;wrap.innerHTML=`${lab}<select>${OP.map(([v,l])=>`<option value="${esc(v)}" ${v===cv?'selected':''}>${esc(l)}</option>`).join('')}</select>`;$('select',wrap).onchange=e=>set(e.target.value);break}
      case 'art':case 'icon':{const isArt=f.t==='art';const draw=v=>{wrap.innerHTML=`${lab}<button type="button" class="adm-pickbtn"><span class="pv ${isArt?'':'ico-pv'}">${isArt?art(v):icon(v)}</span><span class="pn"><b>${esc(isArt?(ART[v]||{n:'Choose…'}).n:(v||'Choose…'))}</b><small>${isArt?'Illustration library':'Icon library'} · tap to search &amp; change</small></span>${icon('search')}</button>`;$('button',wrap).onclick=()=>Picker.open(isArt?'art':'icon',v,nv=>{set(nv);draw(nv)})};draw(val);break}
      case 'image':return this.imageField(lab,set,val);
      case 'list':return this.listField(f,obj,val);
      case 'logolib':return this.logoLib();
      case 'sections':return this.sectionsField();
      case 'schedule':return this.scheduleField(val);
    }
    return wrap;
  },
  imageField(lab,set,val){
    const w=document.createElement('div');w.className='adm-f';const assets=Object.keys(window.ASSETS||{});
    const draw=v=>{w.innerHTML=`${lab}<div class="adm-img"><div class="th" style="${v?`background-image:url('${esc(src(v))}')`:''}">${v?'':'No image'}</div><div class="ctl"><input type="text" placeholder="https://… image link" value="${esc(String(v||'').startsWith('data:')?'(uploaded image)':(v||''))}"><div class="row"><label class="adm-btn sm">${icon('upload')} Upload<input type="file" accept="image/*" hidden></label><select class="adm-btn sm" style="width:auto"><option value="">Store photos…</option>${assets.map(a=>`<option value="asset:${a}" ${v==='asset:'+a?'selected':''}>${a}</option>`).join('')}</select>${v?`<button type="button" class="adm-btn sm danger">${icon('trash')} Remove</button>`:''}</div></div></div>`;
      const txt=$('input[type=text]',w);txt.onchange=()=>{if(txt.value!=='(uploaded image)'){set(txt.value.trim());draw(txt.value.trim())}};
      $('input[type=file]',w).onchange=async e=>{const file=e.target.files[0];if(!file)return;try{const d=await fileToDataURL(file,1400,.8);set(d);draw(d);if(d.length>350000)toast('Large photo — an image link keeps the site faster.',4000)}catch(x){toast('Could not read that image.')}};
      $('select',w).onchange=e=>{if(e.target.value){set(e.target.value);draw(e.target.value)}};
      const rm=$('.danger',w);if(rm)rm.onclick=()=>{set('');draw('')};};
    draw(val);return w;
  },
  listField(f,obj,arr){
    const w=document.createElement('div');w.className='adm-f';if(!Array.isArray(arr)){arr=[];setP(obj,f.k,arr)}
    const nm=it=>it[f.title]||'(untitled)';
    const draw=openIdx=>{
      w.innerHTML=`<label>${esc(f.l)} <span style="font-weight:500;opacity:.6">(${arr.length})</span></label><div class="adm-list"></div><button type="button" class="adm-btn" data-add ${f.max&&arr.length>=f.max?'disabled':''}>${icon('plus')} Add</button>`;
      const list=$('.adm-list',w);
      arr.forEach((it,i)=>{
        const det=document.createElement('details');det.className='adm-item';if(i===openIdx)det.open=true;
        det.innerHTML=`<summary><span class="t">${esc(nm(it))}</span>${it.show===false?'<span class="off">hidden</span>':''}<button type="button" data-a="up" aria-label="Move up">${icon('up')}</button><button type="button" data-a="down" aria-label="Move down">${icon('down')}</button><button type="button" data-a="dup" aria-label="Duplicate">${icon('copy')}</button><button type="button" class="del" data-a="del" aria-label="Delete">${icon('trash')}</button></summary><div class="in"></div>`;
        const inner=$('.in',det);f.item.forEach(sf=>{this._curItem=it;inner.appendChild(this.field({...sf,l:sf.l},it))});
        inner.addEventListener('input',()=>{$('.t',det).textContent=nm(it)});
        $('summary',det).addEventListener('click',e=>{const b=e.target.closest('[data-a]');if(!b)return;e.preventDefault();const a=b.dataset.a;
          if(a==='up'&&i>0){[arr[i-1],arr[i]]=[arr[i],arr[i-1]];this.structural('move',`Moved "${nm(it)}" up in ${f.l}`);draw(i-1)}
          if(a==='down'&&i<arr.length-1){[arr[i+1],arr[i]]=[arr[i],arr[i+1]];this.structural('move',`Moved "${nm(it)}" down in ${f.l}`);draw(i+1)}
          if(a==='dup'){if(f.max&&arr.length>=f.max)return toast(`Maximum ${f.max}.`);arr.splice(i+1,0,clone(it));this.structural('add',`Duplicated "${nm(it)}" in ${f.l}`);draw(i+1)}
          if(a==='del'&&confirm(`Delete "${nm(it)}"?`)){arr.splice(i,1);this.structural('delete',`Deleted "${nm(it)}" from ${f.l}`);draw()}});
        list.appendChild(det);
      });
      $('[data-add]',w).onclick=()=>{const n=f.make();arr.push(n);this.structural('add',`Added "${nm(n)}" to ${f.l}`);draw(arr.length-1)};
    };
    draw(this.takeFocus(f));return w;
  },
  takeFocus(f){const F=this.focus;if(!F)return undefined;if(f.k==='shop.items'){F.stage=1;return F.cat}if(f.k==='products'&&F.stage===1&&this._curItem===F.catObj){this.focus=null;setTimeout(()=>{const el=$$('.adm-item[open] .adm-item[open]',this.root).pop()||$$('.adm-item[open]',this.root)[0];el&&el.scrollIntoView({block:'start',behavior:'smooth'})},150);return F.prod}return undefined},
  showShop(){if(this.root&&$('.adm-drawer',this.root)&&this.authed&&$('.adm-main',this.root)){$$('.adm-tabs button',this.root).forEach(x=>x.classList.toggle('on',x.dataset.tab==='shop'));this.renderTab();return true}this.open();return false},
  logoLib(){
    const w=document.createElement('div');w.className='adm-f';
    const draw=()=>{const b=C.brand;
      w.innerHTML=`<label>Logo library — click to use</label><div class="logo-lib">${Object.entries(LOGOS).map(([k,L])=>{let pv;
        if(k==='current')pv=`<img src="${esc(L.url)}" alt="" onerror="this.replaceWith(Object.assign(document.createElement('span'),{textContent:'(loads on the live site)'}))">`;
        else if(k==='custom')pv=b.logoUrl?`<img src="${esc(src(b.logoUrl))}" alt="">`:`<span style="font-size:1.6rem">${icon('upload')}</span>`;
        else pv=L.svg(b);
        return `<button type="button" data-logo="${k}" class="${b.logo===k?'on':''}"><span class="lp">${pv}</span>${esc(L.name)}</button>`}).join('')}</div>
        <div class="adm-group" style="padding-bottom:12px"><b style="font-size:.85rem">Your own logo</b><small style="display:block;color:#8a837a;margin:4px 0 10px">Upload a PNG/SVG/JPG or paste a link — it is selected automatically.</small><div class="cl"></div><label class="adm-tog" style="margin-top:6px"><input type="checkbox" data-wide ${b.logoWide?'checked':''}> My logo is wide (contains the name)</label></div>`;
      $$('[data-logo]',w).forEach(btn=>btn.onclick=()=>{C.brand.logo=btn.dataset.logo;this.structural('edit',`Changed logo to "${LOGOS[btn.dataset.logo].name}"`);draw()});
      $('.cl',w).appendChild(this.imageField('',v=>{C.brand.logoUrl=v;if(v)C.brand.logo='custom';this.changed('Custom logo');setTimeout(draw,0)},b.logoUrl));
      $('[data-wide]',w).onchange=e=>{C.brand.logoWide=e.target.checked;this.changed('Logo width')};};
    draw();return w;
  },
  sectionsField(){
    const w=document.createElement('div');
    const draw=()=>{w.innerHTML=C.sections.map((s,i)=>`<div class="adm-sec-row"><label class="adm-tog"><input type="checkbox" data-i="${i}" ${s.show!==false?'checked':''}></label><b>${esc((SECTIONS[s.id]||[s.id])[0])}</b><button type="button" data-up="${i}" aria-label="Move up">${icon('up')}</button><button type="button" data-down="${i}" aria-label="Move down">${icon('down')}</button></div>`).join('')+`<small style="color:#8a837a">Tip: if you hide a section, also hide its link in Sidebar & menu.</small>`;
      const nm=i=>(SECTIONS[C.sections[i].id]||[C.sections[i].id])[0];
      $$('[data-i]',w).forEach(c=>c.onchange=()=>{C.sections[+c.dataset.i].show=c.checked;this.structural('edit',`${c.checked?'Showed':'Hid'} section "${nm(+c.dataset.i)}"`)});
      $$('[data-up]',w).forEach(b=>b.onclick=()=>{const i=+b.dataset.up;if(i>0){[C.sections[i-1],C.sections[i]]=[C.sections[i],C.sections[i-1]];this.structural('move',`Moved section "${nm(i-1)}" up`);draw()}});
      $$('[data-down]',w).forEach(b=>b.onclick=()=>{const i=+b.dataset.down;if(i<C.sections.length-1){[C.sections[i+1],C.sections[i]]=[C.sections[i],C.sections[i+1]];this.structural('move',`Moved section "${nm(i+1)}" down`);draw()}});};
    draw();return w;
  },
  scheduleField(arr){
    const w=document.createElement('div');w.className='adm-f';
    w.innerHTML=`<label>Weekly hours</label>`+arr.map((d,i)=>`<div class="adm-sched"><b>${esc(d.day)}</b><input type="time" data-o="${i}" value="${esc(d.open)}" ${d.closed?'disabled':''}><input type="time" data-c="${i}" value="${esc(d.close)}" ${d.closed?'disabled':''}><label class="adm-tog"><input type="checkbox" data-cl="${i}" ${d.closed?'checked':''}> Closed</label></div>`).join('')+`<button type="button" class="adm-btn sm" data-copy>${icon('copy')} Copy Monday to all days</button>`;
    $$('[data-o]',w).forEach(x=>x.oninput=()=>{arr[+x.dataset.o].open=x.value;this.changed(arr[+x.dataset.o].day+' opening time')});
    $$('[data-c]',w).forEach(x=>x.oninput=()=>{arr[+x.dataset.c].close=x.value;this.changed(arr[+x.dataset.c].day+' closing time')});
    $$('[data-cl]',w).forEach(x=>x.onchange=()=>{const i=+x.dataset.cl;arr[i].closed=x.checked;this.changed(arr[i].day+(x.checked?' closed':' open'));$(`[data-o="${i}"]`,w).disabled=$(`[data-c="${i}"]`,w).disabled=x.checked});
    $('[data-copy]',w).onclick=()=>{arr.forEach(d=>{d.open=arr[0].open;d.close=arr[0].close;d.closed=arr[0].closed});this.structural('edit','Copied Monday hours to every day');w.replaceWith(this.scheduleField(arr))};
    return w;
  },
  dataTab(){
    const w=document.createElement('div'),size=JSON.stringify(C).length,pct=Math.min(100,size/1e6*100),cfg=fbConfig();
    w.innerHTML=`
    <fieldset class="adm-group"><legend>Publish</legend>
      <p class="hint" style="margin-top:0">${FB.on?'<b>Live mode:</b> "Save changes" publishes instantly for every visitor.':'<b>Local mode:</b> "Save changes" keeps edits in this browser. To publish for everyone, download the website and upload the new <b>index.html</b> to your hosting.'}</p>
      <div style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:12px"><button type="button" class="adm-btn pri" data-dl>${icon('download')} Download website (index.html)</button></div>
      ${cfg&&!FIREBASE_CONFIG?`<label class="adm-tog" style="margin-bottom:12px"><input type="checkbox" data-bake checked> Include Firebase settings in the download (live mode for everyone)</label>`:''}
    </fieldset>
    <fieldset class="adm-group"><legend>Backup</legend>
      <p class="hint" style="margin-top:0">Content size: ${(size/1024).toFixed(0)} KB</p><div class="adm-meter"><i style="width:${pct}%;background:${pct>80?'#dc2626':'#16a34a'}"></i></div><small style="color:#8a837a">Keep under 1 MB for live mode — image links keep it small.</small>
      <div style="display:flex;gap:8px;flex-wrap:wrap;margin:12px 0"><button type="button" class="adm-btn" data-exp>${icon('download')} Export content (.json)</button><label class="adm-btn">${icon('upload')} Import content<input type="file" accept="application/json,.json" hidden data-imp></label><button type="button" class="adm-btn danger" data-reset>Reset to original content</button></div>
    </fieldset>
    ${FB.on?'':`<fieldset class="adm-group"><legend>Staff PIN</legend><div class="adm-grid2"><div class="adm-f"><label>New PIN (numbers, 4–8 digits)</label><input type="password" inputmode="numeric" data-pin></div><div class="adm-f"><label>Repeat new PIN</label><input type="password" inputmode="numeric" data-pin2></div></div><button type="button" class="adm-btn" data-setpin>${icon('lock')} Change PIN</button><div class="adm-f" style="margin-top:14px"><label>Login loading screen (seconds)</label><input type="number" min="1" max="10" step="0.5" data-loadsecs value="${Login3D.secs()}"><small>How long the 3D loader shows after a correct PIN. Default 30.</small></div><small style="color:#8a837a;display:block;margin:8px 0 12px">The PIN locks the editor in this browser. For individual staff accounts, use live mode below.</small></fieldset>`}
    <fieldset class="adm-group"><legend>Live mode (Firebase)</legend>
      <p class="hint" style="margin-top:0">Optional. With a free Firebase project, edits go live instantly, staff sign in with email + password, and the activity log and notifications are shared between all staff.</p>
      <ol style="font-size:.86rem;padding-left:18px;margin:0 0 10px"><li>Create a project at console.firebase.google.com and add a Web app.</li><li>Turn on <b>Authentication → Email/Password</b> and add each staff member.</li><li>Create a <b>Firestore database</b> and paste these rules:</li></ol>
      <div class="adm-code">rules_version = '2';
service cloud.firestore {
  match /databases/{db}/documents {
    match /site/{doc} {
      allow read: if true;
      allow write: if request.auth != null;
    }
    match /activity/{id} {
      allow read, write: if request.auth != null;
    }
    match /finance/{id} {
      allow read, write: if request.auth != null;
    }
    match /orders/{id} {
      allow create: if true;
      allow read, update, delete: if request.auth != null;
    }
  }
}</div>
      <div class="adm-f"><label>4. Paste the Firebase web config</label><textarea data-fbcfg placeholder='{"apiKey":"…","authDomain":"…","projectId":"…","appId":"…"}'>${cfg?esc(JSON.stringify(cfg,null,1)):''}</textarea></div>
      <div style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:12px"><button type="button" class="adm-btn dk" data-fbsave>${icon('database')} Connect Firebase</button>${cfg&&!FIREBASE_CONFIG?`<button type="button" class="adm-btn danger" data-fboff>Disconnect</button>`:''}</div>
      <small style="color:#8a837a;display:block;margin-bottom:12px">After connecting: sign in, press Save once to upload the content, then download the website with Firebase included and upload that file to your hosting.</small>
    </fieldset>`;
    $('[data-dl]',w).onclick=()=>downloadSite(!!$('[data-bake]',w)?.checked);
    $('[data-exp]',w).onclick=()=>{dl(new Blob([JSON.stringify(C,null,2)],{type:'application/json'}),'firestation-content-'+todayIso()+'.json');Activity.add('settings','Exported a content backup')};
    $('[data-imp]',w).onchange=async e=>{const file=e.target.files[0];if(!file)return;try{const d=JSON.parse(await file.text());if(!d.brand||!d.hero)throw 0;C=withDefaults(merge(clone(BAKED),d));this.structural('import',`Imported content from ${file.name} — press Save to keep it`);this.renderTab()}catch(x){toast('That file is not a valid content export.')}};
    $('[data-reset]',w).onclick=()=>{if(!confirm('Reset ALL content to the original version? You can still Discard before saving.'))return;C=withDefaults(clone(BAKED));this.structural('reset','Reset all content to the original version — press Save to keep it');this.renderTab()};
    const ldi=$('[data-loadsecs]',w);if(ldi)ldi.onchange=()=>{const v=Math.max(1,Math.min(10,parseFloat(ldi.value)||2.5));ldi.value=v;ls.set(LS_LOADSECS,String(v));Activity.add('settings',`Set the login loading screen to ${v} seconds`)};
    const sp=$('[data-setpin]',w);if(sp)sp.onclick=()=>{const v=$('[data-pin]',w).value,v2=$('[data-pin2]',w).value;if(!/^\d{4,8}$/.test(v))return toast('PIN must be 4–8 digits.');if(v!==v2)return toast('The two PINs do not match.');ls.set(LS_PIN,v);$('[data-pin]',w).value=$('[data-pin2]',w).value='';Activity.add('settings','Changed the staff PIN');toast('PIN changed for this browser ✓')};
    $('[data-fbsave]',w).onclick=async()=>{let cfg;try{const raw=$('[data-fbcfg]',w).value.trim().replace(/^[^{]*/,'').replace(/[^}]*$/,'');cfg=Function('"use strict";return ('+raw+')')();if(!cfg.apiKey||!cfg.projectId)throw 0}catch(x){return toast('Paste the config object that contains apiKey and projectId.',4000)}
      ls.set(LS_FB,JSON.stringify(cfg));toast('Connecting…');try{await fbInit();Activity.add('settings','Connected Firebase live mode');sessionStorage.removeItem(SS_AUTH);this.authed=false;this.renderLogin($('.adm-drawer',this.root))}catch(e){toast('Could not connect: '+e.message,5000)}};
    const off=$('[data-fboff]',w);if(off)off.onclick=()=>{if(!confirm('Disconnect Firebase in this browser?'))return;ls.del(LS_FB);location.reload()};
    return w;
  }
};
const Picker={
  open(mode,val,cb){
    const root=$('#admin-root'),isArt=mode==='art';let grp='All',q='';
    const ov=document.createElement('div');ov.className='pk-ov';
    ov.innerHTML=`<div class="pk" role="dialog" aria-label="${isArt?'Illustration':'Icon'} library"><div class="pk-head">${icon(isArt?'image':'grid')}<b>${isArt?'Illustration library':'Icon library'}</b><span class="pk-count"></span><button type="button" class="pk-x" data-x aria-label="Close">${icon('x')}</button></div><label class="pk-search">${icon('search')}<input type="search" placeholder="Search e.g. pen, ice cream, parcel, toner…" autocomplete="off"></label>${isArt?`<div class="pk-groups">${['All',...Object.keys(ART_GROUPS)].map(g=>`<button type="button" data-g="${esc(g)}" class="${g==='All'?'on':''}">${esc(g)}</button>`).join('')}</div>`:''}<div class="pk-grid"></div></div>`;
    root.appendChild(ov);const grid=$('.pk-grid',ov),inp=$('input',ov),cnt=$('.pk-count',ov);
    const groupOf=k=>Object.entries(ART_GROUPS).filter(([g,l])=>l.includes(k)).map(([g])=>g).join(' ');
    const list=isArt?ART_KEYS.map(k=>({k,n:ART[k].n,s:(k+' '+ART[k].n+' '+groupOf(k)).toLowerCase()})):Object.keys(IC).filter(k=>!['facebook','instagram','tiktok','youtube','google'].includes(k)).map(k=>({k,n:k,s:k}));
    const draw=()=>{const ql=q.trim().toLowerCase();const items=list.filter(x=>(!ql||ql.split(/\s+/).every(w=>x.s.split(/[^a-z0-9]+/).some(t=>t.startsWith(w))))&&(!isArt||grp==='All'||(ART_GROUPS[grp]||[]).includes(x.k)));cnt.textContent=items.length+' found';
      grid.innerHTML=items.length?items.map(x=>`<button type="button" data-k="${x.k}" class="${x.k===val?'on':''}" title="${esc(x.n)}"><span class="pk-pv ${isArt?'':'ico-pv'}">${isArt?art(x.k):icon(x.k)}</span><small>${esc(x.n)}</small></button>`).join(''):`<p class="pk-none">Nothing matches “${esc(q)}”. Try a simpler word — or upload a photo instead.</p>`;
      $$('[data-k]',grid).forEach(b=>b.onclick=()=>{cb(b.dataset.k);close()})};
    const kd=e=>{if(e.key==='Escape'){e.stopPropagation();close()}};
    const close=()=>{ov.remove();removeEventListener('keydown',kd,true)};addEventListener('keydown',kd,true);
    inp.oninput=()=>{q=inp.value;draw()};$$('[data-g]',ov).forEach(b=>b.onclick=()=>{grp=b.dataset.g;$$('[data-g]',ov).forEach(x=>x.classList.toggle('on',x===b));draw()});
    $('[data-x]',ov).onclick=close;ov.onclick=e=>{if(e.target===ov)close()};draw();setTimeout(()=>inp.focus(),50);
  }
};
function fileToDataURL(file,max=1400,q=.8){return new Promise((res,rej)=>{const r=new FileReader();r.onerror=rej;r.onload=()=>{if(/svg|gif/.test(file.type)){res(r.result);return}const im=new Image();im.onerror=rej;im.onload=()=>{const s=Math.min(1,max/Math.max(im.width,im.height)),c=document.createElement('canvas');c.width=Math.round(im.width*s);c.height=Math.round(im.height*s);c.getContext('2d').drawImage(im,0,0,c.width,c.height);res(file.type==='image/png'?c.toDataURL('image/png'):c.toDataURL('image/jpeg',q))};im.src=r.result};r.readAsDataURL(file)})}
function dl(blob,name){const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=name;document.body.appendChild(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove()},1000)}
function downloadSite(bake){
  const data=clone(C);data._ts=Date.now();
  const json=JSON.stringify(data).replace(/</g,'\\u003c');
  let html=PRISTINE.replace(/(<script id="site-data" type="application\/json">)[\s\S]*?(<\/script>)/,(m,a,b)=>a+json+b).replace(/<html[^>]*>/,'<html lang="en-AU" data-theme="light">');
  if(bake){const cfg=fbConfig();if(cfg)html=html.replace('const FIREBASE_CONFIG = null;','const FIREBASE_CONFIG = '+JSON.stringify(cfg)+';')}
  dl(new Blob([html],{type:'text/html'}),'index.html');
  setMeta({publishedAt:Date.now()});Activity.add('publish','Downloaded the website (index.html) for publishing');
}

/* ---------------- boot ---------------- */
bindGlobal();
renderAll();
if(location.hash!=='#admin')scrollTo(0,0);
fbLoad();
const hideLoader=()=>$('#loader').classList.add('done');
if(document.readyState==='complete')setTimeout(hideLoader,500);else addEventListener('load',()=>setTimeout(hideLoader,350));
setTimeout(hideLoader,2500);
Admin.root=$('#admin-root');
if(location.hash==='#admin')setTimeout(()=>Admin.open(),600);else if(sessionStorage.getItem(SS_AUTH)==='1')Admin.fab();
if(document.fonts&&document.fonts.ready)document.fonts.ready.then(()=>initCans());
})();
