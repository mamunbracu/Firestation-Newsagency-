/* =====================================================================
   ACTIVITY LOG + NOTIFICATIONS
   ===================================================================== */
const TYPES={
  edit:{ico:'edit',c:'#2563eb',l:'Edit'},add:{ico:'plus',c:'#16a34a',l:'Added'},delete:{ico:'trash',c:'#dc2626',l:'Deleted'},move:{ico:'layers',c:'#7c3aed',l:'Reordered'},
  save:{ico:'save',c:'#0d9488',l:'Saved'},publish:{ico:'globe',c:'#d7261e',l:'Published'},login:{ico:'lock',c:'#f59e0b',l:'Signed in'},logout:{ico:'logout',c:'#6b7280',l:'Signed out'},
  import:{ico:'upload',c:'#0891b2',l:'Imported'},reset:{ico:'rotate',c:'#b91c1c',l:'Reset'},settings:{ico:'shield',c:'#475569',l:'Settings'},remote:{ico:'bell',c:'#db2777',l:'Live update'},discard:{ico:'x',c:'#6b7280',l:'Discarded'}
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
    if(['save','publish','remote','import','reset'].includes(e.type))toast((e.type==='remote'?'🔔 ':'✓ ')+e.msg,3400);
    if(ls.get(LS_DESK)==='1'&&'Notification' in window&&Notification.permission==='granted'&&(document.hidden||e.type==='remote')){try{new Notification(C.brand.name+' — website',{body:e.msg,icon:$('#favicon').href})}catch(x){}}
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
 {id:'overview',label:'Overview',icon:'grid',special:true},
 {id:'activity',label:'Activity log',icon:'activity',special:true},
 {sep:true},
 {id:'brand',label:'Branding & logo',icon:'palette',hint:'Business name, logo, colours, theme and search-engine text.',fields:[
   F('_logos','Logo library','logolib'),
   {t:'group',l:'Name & logo text',fields:[F('brand.name','Business name'),F('brand.logoLine1','Logo line 1'),F('brand.logoLine2','Logo line 2'),F('brand.initials','Initials (for monogram logos)'),F('brand.since','Established year'),F('brand.showNameInNav','Show name text next to square logos','toggle')]},
   {t:'group',l:'Colours & theme',fields:[F('brand.primary','Primary (red)','color'),F('brand.dark','Dark','color'),F('brand.accent','Accent (yellow)','color'),F('brand.cream','Light background','color'),F('brand.defaultTheme','Default theme for visitors','select',{opts:[...Object.keys(THEMES),'auto']}),F('brand.themePicker','Let visitors choose a colour theme','toggle')]},
   {t:'group',l:'Search engines & browser tab',fields:[F('meta.title','Page title'),F('meta.description','Description','textarea')]}
 ]},
 {id:'nav',label:'Sidebar & menu',icon:'sidebar',hint:'The sidebar shows on big screens; on phones it opens from the menu button. The search bar and theme switch sit in the top bar.',fields:[
   F('nav','Menu pages','list',{title:'label',item:[F('label','Label'),F('icon','Icon','icon'),F('art','Illustration on the home tiles','art'),F('desc','Short description (home tiles)'),F('href','Page link','text',{h:'Pages: #/shop, #/lotto, #/drinks, #/parcels, #/services, #/wholesale, #/gallery, #/about, #/news, #/hours, #/contact — or a category like #/shop/stationery-and-school, or any https:// link'}),F('show','Visible','toggle')],make:()=>({label:'New link',href:'#/contact',icon:'star',art:'store',desc:'',show:true})}),
   {t:'group',l:'Sidebar card',fields:[F('sidebar.cardTitle','Card title (empty = hide)'),F('sidebar.cardText','Card text'),F('sidebar.cardBtn','Button text'),F('sidebar.cardHref','Button link','text',{h:LINK_HELP})]},
   {t:'group',l:'Announcement bar (very top)',fields:[F('topbar.show','Show announcement bar','toggle'),F('topbar.text','Text'),F('topbar.linkText','Link text'),F('topbar.link','Link','text',{h:LINK_HELP})]}
 ]},
 {id:'sections',label:'Home page blocks',icon:'layers',hint:'Choose which blocks appear on the home page and in what order. The hero always comes first. Every other page (Shop, Lotto, About…) has its own address and appears in the menu.',fields:[F('sections','Home page blocks','sections')]},
 {id:'hero',label:'Hero (top)',icon:'star',hint:'The first thing visitors see. Use | in the headline to break it into two lines.',fields:[
   F('hero.eyebrow','Small label'),F('hero.title','Headline (use | for a new line)'),F('hero.subtitle','Sub text','textarea'),
   {t:'group',l:'Buttons',fields:[F('hero.btn1Label','Button 1 text'),F('hero.btn1Href','Button 1 link','text',{h:LINK_HELP}),F('hero.btn2Label','Button 2 text'),F('hero.btn2Href','Button 2 link','text',{h:LINK_HELP})]},
   F('hero.badges','Badges (one per line)','strings'),F('hero.show3d','Show 3D floating objects','toggle'),
   {t:'group',l:'Scrolling banner',fields:[F('ticker.show','Show banner','toggle'),F('ticker.items','Words (one per line)','strings')]}
 ]},
 {id:'essentials',label:'Everyday essentials',icon:'sparkles',hint:'The 3D "New in store" shelf on the home page. Each card can link to a shop aisle.',fields:[F('essentials.eyebrow','Small label'),F('essentials.title','Title'),F('essentials.text','Intro','textarea'),F('essentials.items','Cards','list',{title:'title',item:[F('title','Title'),F('text','Short text'),F('icon','Icon','icon'),F('art','Illustration (when no photo)','art'),F('img','Photo','image'),F('color','Colour','color'),F('link','Link','text',{h:LINK_HELP})],make:()=>({title:'New card',text:'',icon:'star',art:'store',img:'',color:'#d7261e',link:'#/shop'})})]},
 {id:'shop',label:'Shop categories',icon:'cart',hint:'Stationery, lottery, magazines, newspapers, confectionery, supermarket, wholesale… add as many as you like.',fields:[
   F('shop.eyebrow','Small label'),F('shop.title','Title'),F('shop.subtitle','Intro','textarea'),
   F('shop.items','Categories (aisles)','list',{title:'title',item:[F('title','Name'),F('id','Page address','text',{h:'Used in the link: #/shop/this-address. Lowercase words with dashes.'}),F('desc','Description','textarea'),F('icon','Icon','icon'),F('art','Illustration (shown when there is no photo)','art'),F('color','Colour','color'),F('img','Photo (optional)','image'),F('link','Send to another page instead (optional)','text',{h:'Leave empty to open this category\'s product page. Example: #/lotto'}),F('products','Products in this aisle','list',{title:'name',item:[F('name','Product name'),F('desc','Short description','textarea'),F('price','Price (optional, e.g. $4.50)'),F('tag','Badge (optional, e.g. New, Popular)'),F('art','Illustration','art'),F('img','Photo (optional — replaces the illustration)','image')],make:()=>({name:'New product',desc:'',price:'',tag:'',art:'store',img:''})})],make:()=>({id:'new-aisle-'+Date.now().toString(36).slice(-4),icon:'star',title:'New aisle',desc:'',art:'store',img:'',color:'#d7261e',link:'',products:[]})})
 ]},
 {id:'lotto',label:'Lotto & scratchies',icon:'ticket',hint:'Each game is a flip card: artwork and draw days on the front, how to play on the back. Draw days like "Monday, Wednesday & Friday" or "Every day" power the "Draw today" badges.',fields:[
   {t:'group',l:'Home page "Play the draw" tiles',fields:[F('lotto.drawEyebrow','Small label'),F('lotto.drawTitle','Title'),F('lotto.drawNote','Line under each game')]},
   F('lotto.eyebrow','Small label'),F('lotto.title','Title'),F('lotto.text','Intro','textarea'),
   F('lotto.games','Games','list',{title:'name',item:[F('name','Game'),F('tag','Short tag'),F('days','Draw days'),F('color','Card colour','color'),F('img','Game artwork / logo','image'),F('how','How to play','textarea'),F('pick','How to pick'),F('divisions','Prize divisions'),F('odds','Top prize odds')],make:()=>({name:'New game',tag:'',days:'Saturday',color:'#2563eb',img:'',how:'',pick:'',divisions:'',odds:''})}),
   F('lotto.international','International entries (separate with ·)'),F('lotto.scratchTitle','Scratchies title'),F('lotto.scratchPrices','Scratchie prices (one per line)','strings'),F('lotto.scratchReveal','Hidden message under the scratch card'),F('lotto.syndicateText','Syndicates text','textarea'),F('lotto.warning','Responsible gambling message','textarea')
 ]},
 {id:'drinks',label:'Drinks',icon:'drink',hint:'The fridge section with spinning 3D cans.',fields:[
   F('drinks.eyebrow','Small label'),F('drinks.title','Title'),F('drinks.text','Text','textarea'),F('drinks.chips','Drink types (one per line)','strings'),
   F('drinks.cans','3D cans (up to 3)','list',{title:'label',max:3,item:[F('label','Can label'),F('color','Can colour','color')],make:()=>({label:'COLD',color:'#2a6df4'})}),
   F('drinks.btnLabel','Button text'),F('drinks.btnHref','Button link','text',{h:LINK_HELP})
 ]},
 {id:'parcels',label:'Parcel services',icon:'box',hint:'The parcel section with the rotating 3D box.',fields:[
   F('parcels.eyebrow','Small label'),F('parcels.title','Title'),F('parcels.text','Text','textarea'),
   F('parcels.steps','Steps','list',{title:'title',item:[F('title','Step title'),F('text','Step text')],make:()=>({title:'New step',text:''})}),
   F('parcels.points','Ticked points (one per line)','strings'),F('parcels.boxLabel','Label on the 3D box'),F('parcels.btnLabel','Button text'),F('parcels.btnHref','Button link','text',{h:LINK_HELP})
 ]},
 {id:'services',label:'Services',icon:'card',hint:'Every service card on the Services page (and the highlights on the home page).',fields:[F('services.eyebrow','Small label'),F('services.title','Title'),F('services.text','Intro','textarea'),F('services.items','Services','list',{title:'title',item:[F('title','Name'),F('text','Short text'),F('points','Bullet points (one per line)','strings'),F('icon','Icon','icon'),F('art','Illustration (when no photo)','art'),F('img','Photo (optional)','image'),F('color','Accent colour','color'),F('link','Button link (optional)','text',{h:LINK_HELP})],make:()=>({icon:'star',art:'store',title:'New service',text:'',points:[],link:'',img:''})})]},
 {id:'wholesale',label:'Wholesale',icon:'truck',hint:'Bulk supply for businesses.',fields:[F('wholesale.eyebrow','Small label'),F('wholesale.title','Title'),F('wholesale.text','Text','textarea'),F('wholesale.points','What you supply (one per line)','strings'),F('wholesale.btnLabel','Button text'),F('wholesale.btnHref','Button link','text',{h:LINK_HELP})]},
 {id:'gallery',label:'3D gallery',icon:'image',hint:'Photos in the spinning 3D ring. Upload photos or paste image links.',fields:[F('gallery.eyebrow','Small label'),F('gallery.title','Title'),F('gallery.text','Text'),F('gallery.items','Photos','list',{title:'caption',item:[F('img','Photo','image'),F('caption','Caption')],make:()=>({img:'',caption:'New photo'})})]},
 {id:'about',label:'About',icon:'home',hint:'Your story, numbers and the sister-store card.',fields:[
   F('about.eyebrow','Small label'),F('about.title','Title'),F('about.text','Story (blank line = new paragraph)','textarea'),F('about.img','Photo','image'),
   F('about.stats','Numbers','list',{title:'label',item:[F('value','Number (e.g. 1987, 1000+)'),F('label','Label')],make:()=>({value:'10',label:'New stat'})}),
   F('about.values','Values cards','list',{title:'title',item:[F('icon','Icon','icon'),F('title','Title'),F('text','Text')],make:()=>({icon:'star',title:'New value',text:''})}),
   {t:'group',l:'What we offer & call to action',fields:[F('about.offerTitle','Offer heading'),F('about.offer','What we offer (one per line)','strings'),F('about.ctaTitle','Call-to-action title'),F('about.ctaText','Call-to-action text','textarea')]},
   {t:'group',l:'Sister store',fields:[F('about.sisterShow','Show sister store card','toggle'),F('about.sisterTitle','Title'),F('about.sisterText','Text','textarea'),F('about.sisterLink','Link'),F('about.sisterBtn','Button text')]}
 ]},
 {id:'news',label:'Announcements',icon:'news',hint:'Newest date shows first.',fields:[F('news.eyebrow','Small label'),F('news.title','Title'),F('news.items','Posts','list',{title:'title',item:[F('date','Date','date'),F('tag','Tag'),F('title','Title'),F('text','Text','textarea')],make:()=>({date:todayIso(),tag:'News',title:'New announcement',text:''})})]},
 {id:'hours',label:'Opening hours',icon:'clock',hint:'Weekly hours power the calendar, the sidebar progress ring and every "Open now" badge (Sydney time). Add special dates for public holidays.',fields:[
   F('hours.eyebrow','Small label'),F('hours.title','Title'),F('hours.text','Intro','textarea'),
   F('contact.schedule','Weekly hours','schedule'),
   F('hours.special','Special / holiday hours','list',{title:'label',item:[F('date','Date','date'),F('label','Label (e.g. Christmas Day)'),F('open','Opens','time'),F('close','Closes','time'),F('closed','Closed all day','toggle')],make:()=>({date:todayIso(),label:'Public holiday',open:'09:00',close:'17:00',closed:false})}),
   F('hours.note','Note under the calendar')
 ]},
 {id:'contact',label:'Contact',icon:'pin',hint:'Address, phone, email, map and the contact form.',fields:[
   F('contact.eyebrow','Small label'),F('contact.title','Title'),F('contact.address','Address'),F('contact.frontNote','Front entrance note'),F('contact.rear','Second entrance / note'),F('contact.phone','Phone'),F('contact.email','Email'),F('contact.mapQuery','Map search text'),
   {t:'group',l:'Contact form',fields:[F('contact.formShow','Show contact form','toggle'),F('contact.formTitle','Form title')]},
   {t:'group',l:'Home page visit band',fields:[F('visit.title','Title'),F('visit.text','Text')]}
 ]},
 {id:'footer',label:'Footer & social',icon:'globe',hint:'Leave a social link empty to hide it.',fields:[F('footer.text','About text','textarea'),F('footer.copyright','Copyright ({year} = current year)'),F('footer.social','Social links','list',{title:'network',item:[F('network','Network','select',{opts:['facebook','instagram','tiktok','youtube','google']}),F('url','Link')],make:()=>({network:'instagram',url:''})})]},
 {sep:true},
 {id:'data',label:'Data & publish',icon:'database',special:true}
];
const KEYTAB={essentials:'Everyday essentials',visit:'Home page blocks',brand:'Branding & logo',meta:'Branding & logo',nav:'Sidebar & menu',sidebar:'Sidebar & menu',topbar:'Sidebar & menu',navCta:'Sidebar & menu',sections:'Sections & order',hero:'Hero',ticker:'Hero',shop:'Shop categories',lotto:'Lotto & scratchies',drinks:'Drinks',parcels:'Parcel services',services:'Quick services',wholesale:'Wholesale',gallery:'3D gallery',about:'About',news:'Announcements',hours:'Opening hours',contact:'Contact & hours',footer:'Footer & social'};
function diffTabs(a,b){const out=new Set();Object.keys({...a,...b}).forEach(k=>{if(k==='_ts')return;if(JSON.stringify(a[k])!==JSON.stringify(b[k]))out.add(KEYTAB[k]||k)});return[...out]}
const meta=()=>ls.json(LS_META,{});const setMeta=o=>ls.set(LS_META,JSON.stringify({...meta(),...o}));

const Admin={
  root:null,tab:'overview',dirty:false,pending:{},snapshot:null,actFilter:'all',actQuery:'',
  who(){return FB.on&&FB.user?FB.user.email:'Staff (PIN)'},
  isAuthed(){return FB.on?!!FB.user:sessionStorage.getItem(SS_AUTH)==='1'},
  pin(){return ls.get(LS_PIN)||DEFAULT_PIN},
  open(){if(this.root&&$('.adm-drawer',this.root))return;this.mount()},
  close(force){const d=$('.adm-drawer',this.root),o=$('.adm-overlay',this.root);if(!force&&this.dirty&&!confirm('You have unsaved changes. Close anyway? (They stay in the preview until you reload.)'))return;this.flushEdits();d&&d.classList.remove('show');o&&o.classList.remove('show');setTimeout(()=>{this.root.innerHTML='';this.fab()},350);if(location.hash==='#admin')history.replaceState(null,'',location.pathname+location.search)},
  fab(){if(!this.isAuthed()||!this.root)return;const f=document.createElement('div');f.className='adm-fab';f.innerHTML=`<button type="button">${icon('edit')} Edit website<span class="adm-badge" data-badge></span></button>`;f.onclick=()=>{f.remove();this.mount()};this.root.appendChild(f);this.updateBadge()},
  async mount(){
    this.root=$('#admin-root');this.root.innerHTML='';
    try{await fbInit()}catch(e){console.warn(e)}
    const ov=document.createElement('div');ov.className='adm-overlay';ov.onclick=()=>this.close();
    const d=document.createElement('aside');d.className='adm-drawer';d.setAttribute('role','dialog');d.setAttribute('aria-label','Website admin');
    this.root.append(ov,d);this.authed=this.isAuthed();
    if(!this.snapshot)this.snapshot=clone(C);
    this.authed?this.renderPanel(d):this.renderLogin(d);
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
      <button class="adm-ib" data-x aria-label="Close editor">${icon('x')}</button></div>
     <div class="adm-body"><div class="adm-scrim"></div><nav class="adm-tabs">${TABS.map(t=>t.sep?'<div class="sep"></div>':`<button type="button" data-tab="${t.id}" class="${t.id===this.tab?'on':''}">${icon(t.icon)}${esc(t.label)}</button>`).join('')}</nav><div class="adm-main"></div></div>
     <div class="adm-foot"><span class="status"><i></i><span>All changes saved</span></span><button class="adm-btn" data-preview>${icon('eye')} Preview</button><button class="adm-btn" data-discard>Discard</button><button class="adm-btn pri" data-save>${icon('save')} Save changes</button></div>`;
    $('[data-x]',d).onclick=()=>this.close();
    $('[data-theme-toggle]',d).onclick=toggleTheme;
    $('[data-bell]',d).onclick=e=>{e.stopPropagation();this.toggleNotifs()};
    $('[data-out]',d).onclick=async()=>{if(this.dirty&&!confirm('Sign out without saving?'))return;Activity.add('logout',`${this.who()} signed out`);this.dirty=false;sessionStorage.removeItem(SS_AUTH);if(FB.on&&FB.user)await FB.auth.signOut();this.authed=false;this.close(true);renderPage()};
    const menu=open=>{d.classList.toggle('menu-open',open);$('[data-menu]',d).setAttribute('aria-expanded',open)};
    $('[data-menu]',d).onclick=()=>menu(!d.classList.contains('menu-open'));$('.adm-scrim',d).onclick=()=>menu(false);
    $('.adm-tabs',d).onclick=e=>{const b=e.target.closest('[data-tab]');if(!b)return;this.flushEdits();this.tab=b.dataset.tab;$$('.adm-tabs button',d).forEach(x=>x.classList.toggle('on',x===b));menu(false);this.renderTab()};
    $('[data-save]',d).onclick=()=>this.save();
    $('[data-discard]',d).onclick=()=>{if(!this.dirty)return toast('Nothing to discard.');if(!confirm('Discard all unsaved changes?'))return;this.pending={};C=clone(this.snapshot);this.dirty=false;this.status();renderAll();this.renderTab();Activity.add('discard','Discarded unsaved changes')};
    $('[data-preview]',d).onclick=()=>{const was=this.dirty;this.dirty=false;this.close();this.dirty=was};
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
  status(){const s=$('.adm-foot .status',this.root);if(!s)return;s.classList.toggle('dirty',this.dirty);$('span',s).textContent=this.dirty?'Unsaved changes — live preview shown behind':'All changes saved'},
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
    main.innerHTML=`<h3>${esc(t.label)}</h3>${t.hint?`<p class="hint">${esc(t.hint)}</p>`:''}`;
    if(t.id==='data'){main.appendChild(this.dataTab());return}
    const box=document.createElement('div');t.fields.forEach(f=>box.appendChild(this.field(f,C)));main.appendChild(box);
  },
  overview(main){
    const m=meta(),acts=Activity.list(),size=JSON.stringify(C).length,today=acts.filter(a=>Date.now()-a.t<864e5).length;
    const k=(ic,val,lab,c)=>`<div class="kpi" style="--k:${c}">${icon(ic)}<b>${esc(val)}</b><small>${esc(lab)}</small></div>`;
    main.innerHTML=`<h3>Good ${sydParts().h<12?'morning':sydParts().h<17?'afternoon':'evening'} 👋</h3><p class="hint">${esc(C.brand.name)} · ${esc(openStatus().text)} · ${FB.on?'Live mode — saving publishes instantly.':'Local mode — save, then download the website to publish.'}</p>
    <div class="kpis">${k('save',this.dirty?'Unsaved':'Saved','Current status',this.dirty?'#f59e0b':'#16a34a')}${k('clock',m.savedAt?ago(m.savedAt):'Never','Last saved','#0d9488')}${k('globe',m.publishedAt?ago(m.publishedAt):'Not yet','Last published','#d7261e')}${k('activity',today,'Changes in 24 h','#2563eb')}${k('bell',Notify.unread(),'Unread notifications','#db2777')}${k('cart',C.shop.items.length+' / '+C.shop.items.reduce((n,c)=>n+(c.products||[]).length,0),'Aisles / products','#f97316')}${k('ticket',C.lotto.games.length,'Lotto games','#7c3aed')}${k('database',(size/1024).toFixed(0)+' KB','Content size','#475569')}</div>
    <div class="qa"><button class="adm-btn pri" data-go="data">${icon('download')} Publish / download</button><button class="adm-btn" data-go="hero">${icon('star')} Edit hero</button><button class="adm-btn" data-go="shop">${icon('cart')} Shop categories</button><button class="adm-btn" data-go="lotto">${icon('ticket')} Lotto games</button><button class="adm-btn" data-go="hours">${icon('clock')} Opening hours</button><button class="adm-btn" data-go="news">${icon('news')} New announcement</button></div>
    <fieldset class="adm-group"><legend>Recent activity</legend>${this.actHTML(acts.slice(0,8))}<button class="adm-btn sm" data-go="activity" style="margin:6px 0 12px">${icon('activity')} View full activity log</button></fieldset>`;
    $$('[data-go]',main).forEach(b=>b.onclick=()=>{this.tab=b.dataset.go;$$('.adm-tabs button',this.root).forEach(x=>x.classList.toggle('on',x.dataset.tab===this.tab));this.renderTab()});
  },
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
      case 'select':{wrap.innerHTML=`${lab}<select>${f.opts.map(o=>`<option ${o===val?'selected':''}>${esc(o)}</option>`).join('')}</select>`;$('select',wrap).onchange=e=>set(e.target.value);break}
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
  quickAdd(id){const i=C.shop.items.findIndex(x=>x.id===id);if(i<0)return;const cat=C.shop.items[i];cat.products=cat.products||[];cat.products.push({name:'New product',desc:'',price:'',tag:'New',art:cat.art||'store',img:''});this.focus={cat:i,prod:cat.products.length-1,catObj:cat};this.tab='shop';this.showShop();setTimeout(()=>this.structural('add','Added a new product to '+cat.title+' — fill in the details'),60)},
  quickEdit(id,prod){const i=C.shop.items.findIndex(x=>x.id===id);if(i<0)return;const p=prod!=null&&prod!==''?+prod:undefined;this.focus={cat:i,prod:p,catObj:C.shop.items[i]};this.tab='shop';this.showShop()},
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
    ${FB.on?'':`<fieldset class="adm-group"><legend>Staff PIN</legend><div class="adm-grid2"><div class="adm-f"><label>New PIN (numbers, 4–8 digits)</label><input type="password" inputmode="numeric" data-pin></div><div class="adm-f"><label>Repeat new PIN</label><input type="password" inputmode="numeric" data-pin2></div></div><button type="button" class="adm-btn" data-setpin>${icon('lock')} Change PIN</button><small style="color:#8a837a;display:block;margin:8px 0 12px">The PIN locks the editor in this browser. For individual staff accounts, use live mode below.</small></fieldset>`}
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
