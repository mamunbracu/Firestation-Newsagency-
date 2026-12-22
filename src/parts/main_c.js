/* =====================================================================
   ACTIVITY LOG + NOTIFICATIONS
   ===================================================================== */
const TYPES={
  edit:{ico:'edit',c:'#2563eb',l:'Edit'},add:{ico:'plus',c:'#16a34a',l:'Added'},delete:{ico:'trash',c:'#dc2626',l:'Deleted'},move:{ico:'layers',c:'#7c3aed',l:'Reordered'},
  save:{ico:'save',c:'#0d9488',l:'Saved'},publish:{ico:'globe',c:'#d7261e',l:'Published'},login:{ico:'lock',c:'#f59e0b',l:'Signed in'},logout:{ico:'logout',c:'#6b7280',l:'Signed out'},
  import:{ico:'upload',c:'#0891b2',l:'Imported'},reset:{ico:'rotate',c:'#b91c1c',l:'Reset'},settings:{ico:'shield',c:'#475569',l:'Settings'},remote:{ico:'bell',c:'#db2777',l:'Live update'},order:{ico:'shopbag',c:'#16a34a',l:'Order'},discard:{ico:'x',c:'#6b7280',l:'Discarded'},
  status:{ico:'kanban',c:'#f97316',l:'Order status'},payment:{ico:'card',c:'#16a34a',l:'Payment'},finance:{ico:'wallet',c:'#0d9488',l:'Finance'},product:{ico:'box',c:'#2563eb',l:'Product'},offer:{ico:'tag',c:'#f59e0b',l:'Offer'},
  customer:{ico:'users',c:'#db2777',l:'Customer'},profile:{ico:'user',c:'#7c3aed',l:'Profile'},theme:{ico:'palette',c:'#e11d74',l:'Theme'},export:{ico:'download',c:'#475569',l:'Export'},remove:{ico:'trash',c:'#dc2626',l:'Removed'},reorder:{ico:'layers',c:'#7c3aed',l:'Reordered'},view:{ico:'eye',c:'#0ea5e9',l:'Viewed'},doc:{ico:'note',c:'#475569',l:'Paperwork'},cashup:{ico:'wallet',c:'#0f766e',l:'Cash-up'},supplier:{ico:'truck',c:'#0891b2',l:'Supplier order'}
};
const FILTERS={all:['All',null,'activity'],orders:['Orders & payments',['order','status','payment'],'shopbag'],money:['Finance & cash-ups',['finance','cashup'],'wallet'],catalogue:['Products, offers & suppliers',['product','offer','add','delete','remove','move','reorder','supplier'],'box'],edit:['Website edits',['edit'],'edit'],save:['Saves & publishing',['save','publish','import','reset','discard'],'save'],access:['Sign-ins & profile',['login','logout','settings','profile','theme'],'user'],docs:['Paperwork',['doc'],'note'],other:['Exports & live',['export','remote','view','customer'],'download']};
const Activity={
  list(){return ls.json(LS_ACT,[])},
  add(type,msg,extra={}){
    if(typeof Guard!=='undefined'&&Guard.cap&&type!=='login'){Guard.cap.push([type,msg,extra]);return}
    if(Admin._acts&&!Admin._actFree&&['edit','add','delete','remove','move','reorder','product','offer','shop','settings','import','reset','publish','save'].includes(type)){Admin._acts.push([type,msg,extra]);return}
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
   ADMIN SHELL: themes, profile, page transition
   ===================================================================== */
const ATHEMES={
 aurora:{n:'Aurora',d:0,v:{page:'#f3f1fa',bg:'#ffffff',line:'#e6e2f2',soft:'#f5f3fc',text:'#1d1b2e',muted:'#7a7591',sb:'linear-gradient(165deg,#1a1233 0%,#2b1652 55%,#45195a 100%)',sbt:'#ebe6ff',ac:'#ff3d5a',ac2:'#7c3aed'}},
 fire:{n:'Fire Station',d:0,v:{page:'#faf6f1',bg:'#ffffff',line:'#ece3d8',soft:'#f7f0e8',text:'#1b1917',muted:'#8a7f73',sb:'linear-gradient(165deg,#190c0a 0%,#3d0f0c 60%,#661510 100%)',sbt:'#ffe9e2',ac:'#e11d2a',ac2:'#f59e0b'}},
 ocean:{n:'Ocean',d:0,v:{page:'#eff6fb',bg:'#ffffff',line:'#d9e7f2',soft:'#edf5fb',text:'#0f2333',muted:'#6a8396',sb:'linear-gradient(165deg,#04213b 0%,#0a4570 60%,#0b6a8f 100%)',sbt:'#def3ff',ac:'#0ea5e9',ac2:'#2563eb'}},
 forest:{n:'Forest',d:0,v:{page:'#f0f6f1',bg:'#ffffff',line:'#d8e8dc',soft:'#edf5ef',text:'#10241a',muted:'#6b8676',sb:'linear-gradient(165deg,#06200f 0%,#0f3f25 60%,#155c37 100%)',sbt:'#ddfbe8',ac:'#16a34a',ac2:'#0d9488'}},
 sunset:{n:'Sunset',d:0,v:{page:'#fff5ef',bg:'#ffffff',line:'#f6dfd2',soft:'#fff1e9',text:'#2a1610',muted:'#987565',sb:'linear-gradient(165deg,#3a0b24 0%,#7d1d33 55%,#c2410c 100%)',sbt:'#ffe7dc',ac:'#f97316',ac2:'#db2777'}},
 rose:{n:'Rose',d:0,v:{page:'#fff4f7',bg:'#ffffff',line:'#f5dde5',soft:'#fdf0f4',text:'#2b1320',muted:'#97707f',sb:'linear-gradient(165deg,#2e0a1d 0%,#5e1538 60%,#86204f 100%)',sbt:'#ffe2ee',ac:'#e11d74',ac2:'#f97316'}},
 midnight:{n:'Midnight',d:1,v:{page:'#0a0f1e',bg:'#111832',line:'#222b4c',soft:'#161f3d',text:'#e6ebff',muted:'#8e9ac3',sb:'linear-gradient(165deg,#070b17 0%,#0e1631 100%)',sbt:'#cfd8ff',ac:'#22d3ee',ac2:'#6366f1'}},
 royal:{n:'Royal',d:1,v:{page:'#110c1d',bg:'#1a1330',line:'#2e2449',soft:'#21193a',text:'#f2ebff',muted:'#a597c7',sb:'linear-gradient(165deg,#0c0817 0%,#26134a 100%)',sbt:'#efe4ff',ac:'#f5b301',ac2:'#a855f7'}},
 emerald:{n:'Emerald night',d:1,v:{page:'#06130e',bg:'#0c1e17',line:'#1b3a2d',soft:'#11271f',text:'#e2fff1',muted:'#84b6a0',sb:'linear-gradient(165deg,#030d09 0%,#0a2a1e 100%)',sbt:'#d6ffec',ac:'#34d399',ac2:'#06b6d4'}},
 mono:{n:'Mono',d:0,v:{page:'#f4f4f4',bg:'#ffffff',line:'#e4e4e4',soft:'#f3f3f3',text:'#111111',muted:'#777777',sb:'#101010',sbt:'#eeeeee',ac:'#111111',ac2:'#555555'}}
};
const LS_ATHEME='fsn_admin_theme',LS_PROFILE='fsn_admin_profile',LS_AMINI='fsn_admin_mini';
function aTheme(){const k=ls.get(LS_ATHEME,'aurora');return ATHEMES[k]?k:'aurora'}
function applyAdminTheme(root){root=root||$('#admin-root');if(!root)return;const T=ATHEMES[aTheme()];Object.entries(T.v).forEach(([k,v])=>root.style.setProperty('--a-'+k,v));root.style.setProperty('--ac',T.v.ac);root.style.setProperty('--ac2',T.v.ac2);root.dataset.adark=T.d?'1':'0'}
const Profile={get(){const p={name:'Store Manager',role:'Fire Station Newsagency',avatar:'',color:'#7c3aed',...ls.json(LS_PROFILE,{})};if(FB.on&&Role.cur){p.role=Role.label();const own=ls.json(LS_PROFILE,{});if(!own.name&&Role.name)p.name=Role.name}return p},set(p){ls.set(LS_PROFILE,JSON.stringify({...this.get(),...p}))},
  initials(n){return String(n||'?').trim().split(/\s+/).map(w=>w[0]).slice(0,2).join('').toUpperCase()},
  avatar(cls='',pv){const p=pv||this.get();return `<span class="av ${cls}" style="--avc:${esc(p.color)}">${p.avatar?`<img src="${esc(p.avatar)}" alt="">`:`<b>${esc(this.initials(p.name))}</b>`}</span>`}};
const Transit={
  run(text,mid){if(reduceMotion){mid();return}
    const o=document.createElement('div');o.className='xfer';const T=ATHEMES[aTheme()].v;o.style.setProperty('--ac',T.ac);o.style.setProperty('--ac2',T.ac2);
    o.innerHTML=`<div class="xf-in"><div class="xf-ring"><span class="xf-logo">${logoHTML(C.brand).inner}</span></div><b>${esc(text)}</b><div class="xf-bar"><i></i></div></div>`;
    document.body.appendChild(o);requestAnimationFrame(()=>o.classList.add('on'));
    setTimeout(()=>{try{mid()}catch(e){console.error(e)}requestAnimationFrame(()=>{o.classList.add('out');setTimeout(()=>o.remove(),320)})},1000);
  }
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
 {id:'orders',label:'Orders',icon:'shopbag',special:true},
 {id:'payments',label:'Payments',icon:'card',special:true},
 {id:'finance',label:'Finance tracker',icon:'wallet',special:true},
 {id:'products',label:'Product table',icon:'table',special:true},
 {id:'site',label:'Site settings',icon:'settings',special:true},
 {id:'profile',label:'My profile',icon:'user',special:true},
 {id:'customers',label:'Customers',icon:'users',special:true},
 {id:'offers',label:'Offers & specials',icon:'tag',special:true},
 {id:'docs',label:'Paperwork',icon:'note',special:true},
 {id:'till',label:'Till & cash-up',icon:'wallet',special:true},
 {id:'suppliers',label:'Supplier orders',icon:'truck',special:true},
 {id:'delivery',label:'Delivery areas',icon:'pin',special:true},
 {id:'users',label:'Users & roles',icon:'users',special:true},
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
 {id:'glance',site:true,short:'3D spinning ring on home',c:'#7c3aed',label:'At a glance (3D)',icon:'rotate',hint:'The interactive 3D ring under the top banner. Each item spins round the gold coin and links to a page.',fields:[
   {t:'group',l:'Text',fields:[F('glance.eyebrow','Small label'),F('glance.title','Heading'),F('glance.hint','Hint under the ring'),F('glance.coin1','Coin small text'),F('glance.coin2','Coin big text')]},
   F('glance.items','Ring items','list',{title:'label',item:[F('label','Label'),F('art','Illustration','art'),F('href','Link','text',{h:LINK_HELP}),F('color','Colour','color')],make:()=>({label:'New item',art:'store',href:'#/shop',color:'#e11d2a'})}),
   F('glance.facts','Quick facts','list',{title:'l',item:[F('n','Big number or text (numbers count up)'),F('s','After the number (e.g. +)'),F('l','Label')],make:()=>({n:'1',s:'',l:'New fact'})})]},
 {id:'specials',site:true,short:'Hot deals on home',c:'#ef4444',label:'Specials section',icon:'tag',hint:'Products with a live offer show here automatically. Manage offers in Offers & specials.',fields:[F('specials.eyebrow','Small label'),F('specials.title','Heading'),F('specials.text','Text')]},
 {id:'hero',site:true,short:'Big banner at the top',c:'#f59e0b',label:'Hero (top)',icon:'star',hint:'The first thing visitors see. Use | in the headline to break it into two lines.',fields:[
   F('hero.eyebrow','Small label'),F('hero.title','Headline (use | for a new line)'),F('hero.subtitle','Sub text','textarea'),
   {t:'group',l:'Buttons',fields:[F('hero.btn1Label','Button 1 text'),F('hero.btn1Href','Button 1 link','text',{h:LINK_HELP}),F('hero.btn2Label','Button 2 text'),F('hero.btn2Href','Button 2 link','text',{h:LINK_HELP})]},
   F('hero.badges','Badges (one per line)','strings'),F('hero.show3d','Show 3D floating objects','toggle'),
   {t:'group',l:'Scrolling banner',fields:[F('ticker.show','Show banner','toggle'),F('ticker.items','Words (one per line)','strings')]}
 ]},
 {id:'essentials',site:true,short:'New-in-store shelf',c:'#db2777',label:'Everyday essentials',icon:'sparkles',hint:'The 3D "New in store" shelf on the home page. Each card can link to a shop aisle.',fields:[F('essentials.eyebrow','Small label'),F('essentials.title','Title'),F('essentials.text','Intro','textarea'),F('essentials.items','Cards','list',{title:'title',item:[F('title','Title'),F('text','Short text'),F('icon','Icon','icon'),F('art','Illustration (when no photo)','art'),F('img','Photo','image'),F('color','Colour','color'),F('link','Link','text',{h:LINK_HELP})],make:()=>({title:'New card',text:'',icon:'star',art:'store',img:'',color:'#d7261e',link:'#/shop'})})]},
 {id:'shop',label:'Products',icon:'cart',hint:'Stationery, lottery, magazines, newspapers, confectionery, supermarket, wholesale… add as many as you like.',fields:[
   {t:'group',l:'Online shop & checkout',fields:[F('shop.settings.enabled','Online shopping cart on','toggle'),F('shop.settings.orderEmail','Orders email (receives order emails)'),F('shop.settings.pickup','Click & collect','toggle'),F('shop.settings.pickupNote','Pickup note'),F('shop.settings.delivery','Local delivery','toggle'),F('shop.settings.deliveryFee','Delivery fee ($)'),F('shop.settings.freeOver','Free delivery over ($, 0 = never)'),F('shop.settings.deliveryNote','Delivery note'),F('shop.settings.minOrder','Minimum order ($)'),F('shop.settings.payInStore','Payment: pay in store','toggle'),F('shop.settings.paypal','Payment: PayPal & cards','toggle'),F('shop.settings.paypalClientId','PayPal Client ID (Live)','text',{h:'From developer.paypal.com → Apps & Credentials → your Live app. Cards are accepted through PayPal.'}),F('shop.settings.bank','Payment: bank transfer','toggle'),F('shop.settings.bankDetails','Bank details shown after ordering','textarea'),F('shop.settings.terms','Checkout small print','textarea')]},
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
    this._prevTitle=document.title;document.title=`Staff login | ${C.brand.name}`;
    const fbMode=FB.on,el=document.createElement('div');el.className='l3d';el.setAttribute('role','dialog');el.setAttribute('aria-label','Staff login');
    const em=Admin.loginEmail();
    el.innerHTML=`<div class="l3d-canvas" aria-hidden="true"></div><div class="l3d-vignette"></div>
      <button type="button" class="l3d-x" aria-label="Back to the website">${icon('left')}<span>Back to website</span></button>
      <div class="l3d-side" aria-hidden="true"><div class="l3d-brand"><span class="brand-mark">${logoHTML(C.brand).inner}</span><div><b>${esc(C.brand.logoLine1)}</b><small>${esc(C.brand.logoLine2)}</small></div></div>
        <h1>Admin centre</h1><p>Orders, offers, products and finance — all in one place.</p>
        <ul>${[['kanban','Track every order live'],['tag','Run specials in seconds'],['wallet','See sales & profit']].map(([i,t])=>`<li><span>${icon(i)}</span>${t}</li>`).join('')}</ul></div>
      <div class="l3d-card" data-tilt>
        <div class="l3d-glow"></div>
        <div class="l3d-pane l3d-login">
          <div class="l3d-lockic">${icon('lock')}</div>
          <h2>Sign in</h2><p class="l3d-sub">Staff access to ${esc(C.brand.name)}</p>
          <form class="l3d-form" autocomplete="on" novalidate>
            <label class="l3d-f"><span>${fbMode?'Email or user ID':'Email address'}</span><span class="l3d-in">${icon('mail')}${fbMode?`<input type="text" name="email" required autocomplete="username" autocapitalize="none" spellcheck="false" placeholder="Email or user ID">`:`<input type="text" name="email" value="${esc(em)}" readonly tabindex="-1" autocomplete="off" data-lpignore="true" data-1p-ignore aria-label="Staff email (fixed)" class="l3d-fixed"><span class="l3d-lockchip" title="Fixed staff email">${icon('check')}</span>`}</span></label>
            <label class="l3d-f"><span>Password</span><span class="l3d-in">${icon('lock')}<input type="password" name="pw" required autocomplete="${fbMode?'current-password':'off'}" data-lpignore="true" placeholder="••••••••"><button type="button" class="l3d-eye" aria-label="Show password">${icon('eye')}</button></span><small class="l3d-caps" hidden>${icon('info')} Caps Lock is on</small></label>
            <div class="l3d-row"><label class="l3d-rem"><input type="checkbox" name="rem"><i></i>Keep me signed in</label><button type="button" class="l3d-forgot">Forgot password?</button></div>
            <div class="l3d-err" role="alert"></div>
            <button class="l3d-go" type="submit"><span>Sign in</span>${icon('arrow')}</button>
          </form>
          <p class="l3d-sec">${icon('shield')} Secure staff area</p>
        </div>
        <div class="l3d-pane l3d-load" hidden>
          <div class="l3d-ring"><svg viewBox="0 0 120 120"><circle cx="60" cy="60" r="52" class="bg"/><circle cx="60" cy="60" r="52" class="fg" pathLength="100"/></svg><div><b data-pct>0%</b><small data-left></small></div></div>
          <h2 data-step>Verifying credentials…</h2>
          <ul class="l3d-steps">${['Verifying credentials','Loading website content','Syncing orders & activity','Opening your dashboard'].map(s=>`<li>${icon('check')}<span>${s}</span></li>`).join('')}</ul>
          <div class="l3d-bar"><i></i></div>
        </div>
      </div>`;
    document.body.appendChild(el);this.el=el;document.body.classList.add('lock');
    requestAnimationFrame(()=>el.classList.add('show'));
    this.startThree();
    $('.l3d-x',el).onclick=()=>this.close();
    this.kd=e=>{if(e.key==='Escape'&&!this.loading)this.close()};addEventListener('keydown',this.kd);
    const err=$('.l3d-err',el),card=$('.l3d-card',el),f=$('.l3d-form',el),go=$('.l3d-go',el);
    // interactive 3D tilt
    const tilt=e=>{if(this.loading||innerWidth<700)return;const r=card.getBoundingClientRect(),x=(e.clientX-r.left)/r.width-.5,y=(e.clientY-r.top)/r.height-.5;card.style.transform=`perspective(1200px) rotateY(${x*7}deg) rotateX(${-y*7}deg)`;card.style.setProperty('--gx',(x+.5)*100+'%');card.style.setProperty('--gy',(y+.5)*100+'%')};
    card.addEventListener('pointermove',tilt);card.addEventListener('pointerleave',()=>card.style.transform='');
    if(FB.loginErr){const m=FB.loginErr;FB.loginErr='';setTimeout(()=>{err.textContent=m},400)}
    const fail=msg=>{err.textContent=msg;card.classList.remove('shake');void card.offsetWidth;card.classList.add('shake');this.three&&this.three.pulse('#ef4444');go.classList.remove('busy')};
    $('.l3d-eye',el).onclick=()=>{const p=f.pw,s=p.type==='password';p.type=s?'text':'password';$('.l3d-eye',el).innerHTML=icon(s?'x':'eye');$('.l3d-eye',el).setAttribute('aria-label',s?'Hide password':'Show password');p.focus()};
    const caps=$('.l3d-caps',el);f.pw.addEventListener('keyup',e=>{caps.hidden=!(e.getModifierState&&e.getModifierState('CapsLock'))});
    [f.email,f.pw].forEach(i=>{i.addEventListener('input',()=>{err.textContent='';this.three&&this.three.pulse()});i.addEventListener('focus',()=>i.closest('.l3d-f').classList.add('on'));i.addEventListener('blur',()=>i.closest('.l3d-f').classList.toggle('on',!!i.value))});
    $('.l3d-forgot',el).onclick=()=>{err.textContent='';err.classList.add('info');err.textContent=fbMode?'Ask the store owner to reset your staff account in Firebase.':'Ask the store owner — the password can be changed in Admin → Data & publish.';setTimeout(()=>err.classList.remove('info'),5000)};
    if(!fbMode)[0,300,900,1800].forEach(t=>setTimeout(()=>{if(f.email.value!==Admin.loginEmail())f.email.value=Admin.loginEmail()},t));setTimeout(()=>(f.email.value?f.pw:f.email).focus(),450);if(f.email.value)f.email.closest('.l3d-f').classList.add('on');
    f.onsubmit=async e=>{e.preventDefault();err.textContent='';if(!fbMode)f.email.value=Admin.loginEmail();const mail=f.email.value.trim(),pw=f.pw.value.trim();
      if(fbMode&&!mail)return fail('Enter your email or user ID.');if(!fbMode&&!/^\S+@\S+\.\S+$/.test(mail))return fail('Enter a valid email address.');if(!pw)return fail('Enter your password.');
      go.classList.add('busy');
      if(fbMode){try{let em=mail;if(!em.includes('@')){const s=await FB.db.collection('logins').doc(em.toLowerCase()).get();if(!s.exists)return fail('No user with that user ID.');em=s.data().email}
          if(!/^\S+@\S+\.\S+$/.test(em))return fail('Enter a valid email or user ID.');
          const cr=await FB.auth.signInWithEmailAndPassword(em,pw);try{await Role.load(cr.user)}catch(x){await FB.auth.signOut().catch(()=>{});return fail(x.message)}FB.user=cr.user;this.success()}catch(x){fail(fbErr(x))}return}
      await new Promise(r=>setTimeout(r,450));
      if(mail.toLowerCase()===Admin.loginEmail().toLowerCase()&&pw===String(Admin.pin()).trim()){sessionStorage.setItem(SS_AUTH,'1');if(f.rem.checked)ls.set(LS_REMEMBER,'1');this.success()}
      else fail('That password is not right. Please try again.')};
  },
  async success(){
    this.loading=true;const el=this.el;Admin.authed=true;
    $('.l3d-login',el).hidden=true;const L=$('.l3d-load',el);L.hidden=false;el.classList.add('loading');this.three&&this.three.unlock();
    const fg=$('.fg',L),pct=$('[data-pct]',L),left=$('[data-left]',L),step=$('[data-step]',L),items=$$('.l3d-steps li',L),bar=$('.l3d-bar i',L);
    const show=(i,t,p)=>{const v=Math.round(p*100);fg.style.strokeDashoffset=100-v;pct.textContent=v+'%';bar.style.width=v+'%';step.textContent=t;left.textContent=p<1?'Working…':'Ready';items.forEach((li,k)=>{li.classList.toggle('done',k<i||p>=1);li.classList.toggle('now',k===i&&p<1)});this.three&&this.three.progress(p)};
    show(0,'Signed in ✓',.25);
    if(FB.on){try{show(1,DB.seeded===false?'Setting up your database…':'Loading website from the database…',.45);
        await DB.afterLogin(t=>show(1,t,.6));show(2,'Syncing orders & activity…',.85)}
      catch(e){left.textContent='';step.textContent='Database problem: '+DB.why(e);step.classList.add('err');await new Promise(r=>setTimeout(r,2600))}}
    Activity.add('login',`${Admin.who()} signed in`);show(3,'Opening your dashboard…',1);setTimeout(()=>this.finish(),120);
  },
  finish(){this.loading=false;const el=this.el;el.classList.add('done');setTimeout(()=>{this.close(true);Admin.mount();renderPage()},250)},
  close(keep){if(!keep&&this._prevTitle)document.title=this._prevTitle;
    const el=this.el;if(!el)return;this.el=null;removeEventListener('keydown',this.kd);removeEventListener('keydown',this.kp);
    el.classList.remove('show');setTimeout(()=>{this.three&&this.three.dispose();this.three=null;el.remove();if(!$('.adm-drawer'))document.body.classList.remove('lock')},450);
    if(!keep&&location.hash.startsWith('#admin'))history.replaceState(null,'',location.pathname+location.search+(Router.cur||'#/'));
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
    const rs=()=>{const w=host.clientWidth,h=host.clientHeight;r.setSize(w,h,false);cam.aspect=w/h;cam.updateProjectionMatrix();lock.position.x=w>900?-4.4:0;lock.position.y=w>900?1.6:3.2;lock.scale.setScalar(w>900?1:.55)};rs();addEventListener('resize',rs);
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
  who(){const n=(FB.on&&Role.name)||Profile.get().name;return FB.on&&FB.user?`${n} (${FB.user.email})`:n},
  isAuthed(){return FB.on?!!(FB.user&&Role.cur):(sessionStorage.getItem(SS_AUTH)==='1'||ls.get(LS_REMEMBER)==='1')},
  loginEmail(){return ls.get(LS_LOGIN_EMAIL)||'f@gmail.com'},
  pin(){return ls.get(LS_PIN)||DEFAULT_PIN},
  open(tab,direct){if(tab&&TABS.some(t=>t.id===tab))this.tab=tab;if(this.root&&$('.adm-drawer',this.root))return;if(this.isAuthed()&&!FB.on&&!direct)Transit.run('Opening admin centre',()=>this.mount());else this.mount()},
  close(force){if(!this.root||!$('.adm-drawer',this.root))return;this.flushSave();this.flushEdits();clearInterval(this._clk);clearInterval(this._dashTimer);
    const done=()=>{document.body.classList.remove('adm-full','lock');this.root.innerHTML='';$$('.ax-pop,.dtip').forEach(x=>x.remove());if(location.hash.startsWith('#admin'))history.replaceState(null,'',location.pathname+location.search+(Router.cur||'#/'));renderPage();scrollTo(0,0)};
    if(force===true&&!this.authed)return done();Transit.run('Back to the website',done)},
  fab(){$$('.adm-fab').forEach(f=>f.remove())},
  async mount(){
    this.root=$('#admin-root');this.root.innerHTML='';applyAdminTheme(this.root);
    try{await fbInit();if(FB.authReady)await FB.authReady}catch(e){console.warn(e)}
    if(!this.isAuthed()){this.root.innerHTML='';Login3D.open();return}
    const ov=document.createElement('div');ov.className='adm-overlay';ov.onclick=()=>this.close();
    const d=document.createElement('aside');d.className='adm-drawer';d.setAttribute('role','dialog');d.setAttribute('aria-label','Website admin');
    this.root.append(ov,d);this.authed=this.isAuthed();
    if(!this.snapshot)this.snapshot=clone(C);
    this.authed?this.renderPanel(d):this.renderLogin(d);
    document.body.classList.add('adm-full','lock');scrollTo(0,0);
    ov.classList.add('show');d.classList.add('show');this.setHash();
  },
  authChanged(){if(!this.root)return;const d=$('.adm-drawer',this.root);if(!d)return;const a=this.isAuthed();if(a!==this.authed){this.authed=a;if(a){Activity.add('login',`${this.who()} signed in`);this.renderPanel(d)}else this.renderLogin(d)}},
  renderLogin(d){
    d.classList.add('mini');const fbMode=FB.on;
    d.innerHTML=`<div class="adm-head"><h2>${icon('lock')} Staff login</h2><button class="adm-ib" data-x aria-label="Close">${icon('x')}</button></div>
    <form class="adm-login" autocomplete="off">${fbMode?`<p>Sign in with your staff account to edit the website.</p><div class="adm-f"><label>Email</label><input type="email" name="email" required autocomplete="username"></div><div class="adm-f"><label>Password</label><input type="password" name="pw" required autocomplete="current-password"></div><div class="adm-err"></div><button class="adm-btn pri" type="submit" style="justify-content:center">${icon('lock')} Sign in</button>`
    :`<p style="text-align:center">Enter the staff PIN to edit the website.</p><div class="pin-dots">${'<i></i>'.repeat(Math.max(4,this.pin().length))}</div><input type="password" name="pw" inputmode="numeric" aria-label="PIN" style="position:absolute;opacity:0;pointer-events:none;width:1px"><div class="adm-err" style="text-align:center"></div><div class="pin-pad">${[1,2,3,4,5,6,7,8,9].map(n=>`<button type="button" data-k="${n}">${n}</button>`).join('')}<button type="button" data-k="del" aria-label="Delete">⌫</button><button type="button" data-k="0">0</button><button type="button" data-k="ok" aria-label="Enter" style="background:var(--red);color:#fff;border-color:var(--red)">✓</button></div>`}</form>`;
    $('[data-x]',d).onclick=()=>this.close();
    const f=$('form',d),err=$('.adm-err',f);
    if(fbMode){setTimeout(()=>f.email.focus(),300);f.onsubmit=async e=>{e.preventDefault();err.textContent='';try{await FB.auth.signInWithEmailAndPassword(f.email.value.trim(),f.pw.value)}catch(x){err.textContent=fbErr(x);f.classList.remove('shake');void f.offsetWidth;f.classList.add('shake')}};return}
    let val='';const dots=$$('.pin-dots i',f),pinLen=this.pin().length;
    const paint=()=>dots.forEach((i,k)=>i.classList.toggle('on',k<val.length));
    const tryPin=()=>{if(val===this.pin()){sessionStorage.setItem(SS_AUTH,'1');this.authed=true;Activity.add('login',`Signed in with PIN`);this.renderPanel(d);renderPage()}else{err.textContent='Wrong PIN — try again.';const p=$('.pin-dots',f);p.classList.remove('shake');void p.offsetWidth;p.classList.add('shake');val='';setTimeout(paint,250)}};
    const key=k=>{err.textContent='';if(k==='del')val=val.slice(0,-1);else if(k==='ok'){tryPin();return}else if(val.length<12)val+=k;paint();if(val.length===pinLen&&val===this.pin())tryPin()};
    $$('.pin-pad button',f).forEach(b=>b.onclick=()=>key(b.dataset.k));
    const kd=e=>{if(!d.isConnected||!$('.pin-pad',d)){removeEventListener('keydown',kd);return}if(/^\d$/.test(e.key))key(e.key);else if(e.key==='Backspace')key('del');else if(e.key==='Enter'){e.preventDefault();key('ok')}};
    addEventListener('keydown',kd);
    f.onsubmit=e=>{e.preventDefault();tryPin()};
  },
  NAVG:[['Overview',[['overview','#7c3aed'],['activity','#0ea5e9']]],['Sales',[['orders','#f97316'],['delivery','#16a34a'],['payments','#16a34a'],['customers','#db2777'],['till','#0f766e'],['finance','#0d9488'],['docs','#475569']]],['Catalogue',[['suppliers','#0891b2'],['shop','#e11d2a'],['offers','#f59e0b'],['products','#2563eb']]],['Website',[['site','#6366f1'],['users','#9333ea'],['data','#475569']]]],
  renderPanel(d){
    d.classList.remove('mini');const P=Profile.get(),mini=ls.get(LS_AMINI)==='1';applyAdminTheme();
    d.innerHTML=`<div class="ax${mini?' sb-mini':''}">
     <aside class="ax-sb">
      <div class="ax-brand"><span class="ax-logo">${logoHTML(C.brand).inner}</span><span class="ax-bt"><b>${esc(C.brand.logoLine1||C.brand.name)}</b><small>Admin centre</small></span><button type="button" class="ax-col" data-col aria-label="Collapse sidebar" title="Collapse sidebar">${icon('left')}</button></div>
      <button type="button" class="ax-prof" data-prof title="Your profile">${Profile.avatar('lg')}<span class="ax-pn"><b>${esc(P.name)}</b><small>${esc(P.role)}</small></span><i class="ax-on"></i></button>
      <nav class="adm-tabs">${this.NAVG.map(([g,items])=>[g,items.filter(([id])=>Role.viewTab(id))]).filter(([g,items])=>items.length).map(([g,items])=>`<div class="ax-g"><span>${g}</span></div>${items.map(([id,c])=>{const t=TABS.find(x=>x.id===id);return `<button type="button" data-tab="${id}" style="--c:${c}" class="${id===this.navKey(this.tab)?'on':''}" title="${esc(t.label)}"><span class="ni">${icon(t.icon)}</span><span class="nl">${esc(t.label)}</span><em class="nb" data-nb="${id}"></em></button>`}).join('')}`).join('')}</nav>
      <div class="ax-today"><small>${icon('zap')} Today online</small><b data-today>—</b><span data-today2></span><svg viewBox="0 0 100 26" class="ax-spark" preserveAspectRatio="none"><path data-spark d=""/></svg></div>
      <div class="ax-sbf"><button type="button" class="ax-site" data-x>${icon('globe')}<span>View website</span></button><button type="button" class="ax-out" data-out title="Sign out">${icon('logout')}</button></div>
     </aside>
     <div class="ax-scrim adm-scrim"></div>
     <div class="ax-main">
      <header class="adm-head">
       <button class="adm-ib adm-menu" data-menu aria-label="Menu" aria-expanded="false" title="Collapse / expand menu">${icon('menu')}</button>
       <div class="ax-crumb"><button type="button" data-home>Admin</button>${icon('right')}<span class="ax-pi" data-pi></span><b data-title></b><span class="tag">${FB.on?'LIVE':'LOCAL'}</span></div>
       <label class="ax-search">${icon('search')}<input type="search" placeholder="Search orders, products, pages…" data-gs aria-label="Search admin"><kbd>/</kbd><div class="ax-sr" data-sr hidden></div></label>
       <button type="button" class="ax-db" data-dbb title="Database status"></button>
       <span class="ax-clock" data-clock></span>
       <button class="adm-ib" data-bell aria-label="Notifications" title="Notifications">${icon('bell')}<span class="adm-badge" data-badge></span></button>
       <button class="adm-ib" data-atheme aria-label="Admin theme" title="Admin colour theme">${icon('palette')}</button>
       <button type="button" class="ax-me" data-me aria-label="Profile menu">${Profile.avatar()}</button>
      </header>
      <div class="adm-body"><div class="adm-main"></div></div>
     </div></div>`;
    const ax=$('.ax',d);
    $$('[data-x]',d).forEach(b=>b.onclick=()=>this.close());
    $('[data-bell]',d).onclick=e=>{e.stopPropagation();this.toggleNotifs()};
    $('[data-atheme]',d).onclick=e=>{e.stopPropagation();this.themePop(e.currentTarget)};
    $('[data-me]',d).onclick=e=>{e.stopPropagation();this.mePop(e.currentTarget)};
    $('[data-prof]',d).onclick=()=>this.go('profile');
    $('[data-home]',d).onclick=()=>this.go('overview');
    $('[data-out]',d).onclick=()=>this.signOut();
    const menu=open=>{ax.classList.toggle('menu-open',open);$('[data-menu]',d).setAttribute('aria-expanded',open)};
    const colB=$('[data-col]',d),setMini=m=>{ax.classList.toggle('sb-mini',m);ls.set(LS_AMINI,m?'1':'0');colB.title=colB.ariaLabel=m?'Expand sidebar':'Collapse sidebar';const cb=$('[data-mini]',this.root);cb&&(cb.checked=m)};
    colB.onclick=()=>{if(innerWidth<=900){menu(false);return}setMini(!ax.classList.contains('sb-mini'))};
    { const tip=document.createElement('div');tip.className='ax-tip';d.appendChild(tip);
      $('.ax-sb',d).addEventListener('mouseover',e=>{const b=e.target.closest('[data-tab],[data-prof],[data-x],[data-out],[data-col]');if(!b||!ax.classList.contains('sb-mini')||innerWidth<=900){tip.classList.remove('on');return}
        const r=b.getBoundingClientRect(),lab=b.dataset.tab?(TABS.find(x=>x.id===b.dataset.tab)||{}).label:(b.title||b.ariaLabel||'');const nb=b.querySelector('.nb');tip.innerHTML=`${esc(lab)}${nb&&nb.textContent?`<em>${nb.textContent}</em>`:''}`;tip.style.top=(r.top+r.height/2)+'px';tip.style.left=(r.right+12)+'px';tip.classList.add('on')});
      $('.ax-sb',d).addEventListener('mouseleave',()=>tip.classList.remove('on'));$('.adm-tabs',d).addEventListener('scroll',()=>tip.classList.remove('on'),{passive:true})}
    $('[data-menu]',d).onclick=()=>{if(innerWidth<=900)menu(!ax.classList.contains('menu-open'));else{const m=!ax.classList.contains('sb-mini');ax.classList.toggle('sb-mini',m);ls.set(LS_AMINI,m?'1':'0')}};
    $('.ax-scrim',d).onclick=()=>menu(false);
    $('.adm-tabs',d).onclick=e=>{const b=e.target.closest('[data-tab]');if(!b)return;if(b.dataset.tab==='shop')this.shopCat=null;menu(false);this.go(b.dataset.tab)};
    this.bindSearch(d);this.tickClock();this.dbBadge();clearInterval(this._clk);this._clk=setInterval(()=>this.tickClock(),15000);
    const mo=new MutationObserver(()=>this.decorate());mo.observe($('.adm-main',d),{childList:true});
    this.renderTab();this.status();this.updateBadge();this.refreshBadges();
  },
  decorate(){const m=$('.adm-main',this.root);if(!m)return;const h=$('h3',m),t=TABS.find(x=>x.id===this.tab);if(!h||!t||h.querySelector('.ph-ic')||h.closest('.sa-m,.dc'))return;
    const c=(this.NAVG.flatMap(g=>g[1]).find(x=>x[0]===this.navKey(this.tab))||[0,t.c||'#7c3aed'])[1];
    h.classList.add('ph');h.insertAdjacentHTML('afterbegin',`<span class="ph-ic" style="--c:${t.c||c}"><span class="ph-cube">${icon(t.icon)}</span></span>`)},
  dbBadge(){const b=this.root&&$('[data-dbb]',this.root);if(!b)return;const s=DB.state,M={live:['Live','Database connected'],connecting:['Syncing…','Talking to the database'],error:['Error',DB.err],offline:['Offline',DB.err||'No connection — changes are kept on this device'],empty:['Empty',DB.err],local:['This device','Firebase is not connected — saved in this browser only'],off:['…','']}[s]||['…',''];
    b.className='ax-db s-'+s;b.innerHTML=`<i></i><span>${M[0]}</span>`;b.title=M[1];b.onclick=()=>this.dbInfo()},
  async dbInfo(){const m=this.modal('Database',box=>{box.innerHTML=`<div class="dbi"><p class="dbi-s s-${DB.state}"><i></i><b>${{live:'Connected — everything is saved to the live database',connecting:'Syncing…',error:'Problem: '+esc(DB.err),offline:'Offline: '+esc(DB.err),empty:'Connected, but the database is empty',local:'Not connected — this browser only'}[DB.state]||DB.state}</b></p>
      ${FB.on?`<p class="hint">Project <b>${esc(fbConfig().projectId)}</b> · signed in as <b>${esc(FB.user?FB.user.email:'—')}</b>${DB.savedAt?` · last saved ${new Date(DB.savedAt).toLocaleTimeString('en-AU')}`:''}</p><div class="dbi-t" data-dbt><span class="ac-sp"></span> Counting rows…</div>`:''}</div>`},null,'');
    if(!FB.on||!FB.user)return;const T=['settings','categories','products','deliveryAreas','orders','finance','cashups','activity','suppliers','supplierOrders','supplierOrderLog','paperwork','counters','staff'];
    try{const n=await Promise.all(T.map(t=>FB.db.collection(t).get().then(q=>q.size).catch(()=>'—')));const el=$('[data-dbt]',m.ov);if(el)el.innerHTML=`<table class="dbi-tb"><thead><tr><th>Table</th><th>Rows</th></tr></thead><tbody>${T.map((t,i)=>`<tr><td><code>${t}</code></td><td>${n[i]}</td></tr>`).join('')}</tbody></table>`}catch(e){}},
  tickClock(){const c=$('[data-clock]',this.root);if(!c)return;const p=sydParts();c.innerHTML=`${icon('clock')}<span>${new Date().toLocaleTimeString('en-AU',{hour:'numeric',minute:'2-digit',timeZone:'Australia/Sydney'})}</span>`},
  async refreshBadges(){let all=[];try{all=await this.loadOrders()}catch(e){return}if(!this.root)return;
    const nb=(id,n,warn)=>{const e=$(`[data-nb="${id}"]`,this.root);if(e){e.textContent=n?n:'';e.classList.toggle('hot',!!warn)}};
    nb('orders',all.filter(o=>o.status==='new').length,1);try{nb('suppliers',this.todayPending().length,1)}catch(e){}nb('payments',all.filter(o=>o.status!=='cancelled'&&o.payment.status!=='paid').length);
    let off=0;C.shop.items.forEach(c=>(c.products||[]).forEach(p=>{if(offerOn(p))off++}));nb('offers',off);
    const sod=+new Date(new Date().setHours(0,0,0,0)),td=all.filter(o=>o.status!=='cancelled'&&o.date>=sod);
    const T=$('[data-today]',this.root);if(T){T.textContent=money(td.reduce((n,o)=>n+o.total,0));$('[data-today2]',this.root).textContent=`${td.length} order${td.length===1?'':'s'}`;
      const D=[];for(let i=6;i>=0;i--){const a=sod-i*864e5;D.push(all.filter(o=>o.status!=='cancelled'&&o.date>=a&&o.date<a+864e5).reduce((n,o)=>n+o.total,0))}const mx=Math.max(...D,1);
      $('[data-spark]',this.root).setAttribute('d',D.map((v,i)=>(i?'L':'M')+(i*100/6).toFixed(1)+' '+(24-v/mx*20).toFixed(1)).join(' '))}
  },
  bindSearch(d){const inp=$('[data-gs]',d),box=$('[data-sr]',d);let orders=[];
    const run=async()=>{const q=inp.value.trim().toLowerCase();if(!q){box.hidden=true;return}if(!orders.length){try{orders=await this.loadOrders()}catch(e){}}
      const R=[];TABS.filter(t=>t.id&&t.label&&t.label.toLowerCase().includes(q)).slice(0,5).forEach(t=>R.push({g:t.site?'Site settings':'Pages',ic:t.icon,l:t.label,s:t.short||'',go:()=>this.go(t.id)}));
      C.shop.items.forEach((c,ci)=>(c.products||[]).forEach((p,pi)=>{if(R.length<40&&(p.name+' '+c.title).toLowerCase().includes(q))R.push({g:'Products',ic:'box',l:p.name,s:c.title+(p.price?' · '+p.price:''),go:()=>{this.shopCat=ci;this.go('shop');setTimeout(()=>this.editProduct(ci,pi),80)}})}));
      orders.filter(o=>(o.id+' '+o.customer.name+' '+o.customer.phone).toLowerCase().includes(q)).slice(0,8).forEach(o=>R.push({g:'Orders',ic:'shopbag',l:o.id+' · '+o.customer.name,s:money(o.total)+' · '+o.status,go:()=>{this.go('orders');this.orderModal(o,()=>this.renderTab())}}));
      const G=[...new Set(R.map(r=>r.g))];
      box.innerHTML=R.length?G.map(g=>`<div class="sr-g">${g}</div>${R.map((r,i)=>r.g===g?`<button type="button" data-ri="${i}">${icon(r.ic)}<span><b>${esc(r.l)}</b><small>${esc(r.s)}</small></span></button>`:'').join('')}`).join(''):'<p>No matches</p>';box.hidden=false;
      $$('[data-ri]',box).forEach(b=>b.onmousedown=e=>{e.preventDefault();R[b.dataset.ri].go();inp.value='';box.hidden=true;inp.blur()})};
    inp.oninput=()=>{clearTimeout(this._gs);this._gs=setTimeout(run,150)};inp.onfocus=run;inp.onblur=()=>setTimeout(()=>box.hidden=true,150);
    inp.onkeydown=e=>{if(e.key==='Enter'){const b=$('[data-ri]',box);b&&b.dispatchEvent(new MouseEvent('mousedown'))}if(e.key==='Escape'){inp.value='';box.hidden=true;inp.blur()}};
    if(!this._slash){this._slash=e=>{if(e.key==='/'&&this.root&&$('[data-gs]',this.root)&&!/input|textarea|select/i.test(document.activeElement.tagName)){e.preventDefault();$('[data-gs]',this.root).focus()}};addEventListener('keydown',this._slash)}
  },
  pop(anchor,html,bind){$$('.ax-pop').forEach(p=>p.remove());const p=document.createElement('div');p.className='ax-pop';p.innerHTML=html;$('.ax',this.root).appendChild(p);
    const r=anchor.getBoundingClientRect();p.style.top=(r.bottom+8)+'px';p.style.right=Math.max(8,innerWidth-r.right)+'px';bind(p);
    const off=e=>{if(!p.isConnected){removeEventListener('click',off);return}if(!p.contains(e.target)){p.remove();removeEventListener('click',off)}};setTimeout(()=>addEventListener('click',off),0);return p},
  themePop(a){const cur=aTheme();this.pop(a,`<div class="pop-h">${icon('palette')} Admin theme</div><div class="th-grid">${Object.entries(ATHEMES).map(([k,t])=>`<button type="button" data-at="${k}" class="${k===cur?'on':''}"><span class="th-sw" style="background:${t.v.sb}"><i style="background:linear-gradient(135deg,${t.v.ac},${t.v.ac2})"></i><i style="background:${t.v.page}"></i></span><small>${esc(t.n)}</small></button>`).join('')}</div><button type="button" class="adm-btn sm" data-sitetheme style="width:100%;justify-content:center;margin-top:8px">${icon('globe')} Website theme…</button>`,p=>{
    $$('[data-at]',p).forEach(b=>b.onclick=()=>{ls.set(LS_ATHEME,b.dataset.at);applyAdminTheme();$$('[data-at]',p).forEach(x=>x.classList.toggle('on',x===b));Activity.add('theme',`Admin theme changed to ${ATHEMES[b.dataset.at].n}`)});
    $('[data-sitetheme]',p).onclick=()=>{p.remove();this.go('brand')}})},
  mePop(a){const P=Profile.get();this.pop(a,`<div class="me-h">${Profile.avatar('lg')}<span><b>${esc(P.name)}</b><small>${esc(P.role)}</small><small>${esc(this.who())}</small></span></div>
    <button type="button" data-g="profile">${icon('user')} My profile</button><button type="button" data-g="activity">${icon('activity')} My activity</button><button type="button" data-g="data">${icon('shield')} PIN & security</button><button type="button" data-g="site">${icon('settings')} Site settings</button><hr><button type="button" data-so class="dz">${icon('logout')} Sign out</button>`,p=>{
    $$('[data-g]',p).forEach(b=>b.onclick=()=>{p.remove();this.go(b.dataset.g)});$('[data-so]',p).onclick=()=>{p.remove();this.signOut()}})},
  async signOut(){await this.flushSave();ls.set(LS_REMEMBER,'0');Activity.add('logout',`${this.who()} signed out`);this.dirty=false;sessionStorage.removeItem(SS_AUTH);if(FB.on&&FB.user)await FB.auth.signOut();this.authed=false;this.close(true)},
  profileTab(main){const P0=Profile.get(),x={name:P0.name,color:P0.color,avatar:P0.avatar||''};
    const dirty=()=>x.name.trim()!==P0.name||x.color!==P0.color||x.avatar!==(P0.avatar||'');
    const draw=()=>{const pv={...P0,...x};main.innerHTML=`<h3>My profile</h3><p class="hint">Your name and picture in the admin centre and the activity log. Change what you like, then press <b>Save</b>.</p>
     <div class="pf"><div class="pf-card"><div class="pf-av" data-pfav>${Profile.avatar('xl',pv)}</div><b data-pfn>${esc(pv.name||'—')}</b><small><span class="us-r" style="--c:${(this.ROLEINFO[Role.cur||'superadmin']||[0,'#9333ea'])[1]}">${esc(Role.label())}</span></small>
       <label class="adm-btn sm">${icon('upload')} Upload photo<input type="file" accept="image/*" hidden data-pfu></label>${x.avatar?`<button type="button" class="adm-btn sm danger" data-pfr>${icon('trash')} Remove photo</button>`:''}</div>
     <div class="pf-form adm-grid2"><div class="adm-f"><label>Your name</label><input type="text" data-pk="name" value="${escRaw(x.name)}" maxlength="40"></div>
      <div class="adm-f"><label>Role</label><input type="text" value="${escRaw(Role.label())}" disabled><small>${Role.boss()?'You are the super admin.':'Only the super admin can change your role.'}</small></div>
      <div class="adm-f"><label>Avatar colour (when no photo)</label><div class="pf-cols">${['#7c3aed','#e11d2a','#f97316','#16a34a','#0ea5e9','#db2777','#0d9488','#111827'].map(c=>`<button type="button" data-pc="${c}" style="background:${c}" class="${c===x.color?'on':''}"></button>`).join('')}</div></div>
      <div class="pf-save" style="grid-column:1/-1"><button type="button" class="adm-btn" data-pcan ${dirty()?'':'disabled'}>${icon('x')} Cancel</button><button type="button" class="adm-btn pri" data-psave ${dirty()?'':'disabled'}>${icon('save')} Save</button><span class="hint" data-pst>${dirty()?'You have unsaved changes.':''}</span></div>
      <div class="adm-f" style="grid-column:1/-1;margin-top:10px"><label>Admin theme <small style="font-weight:500">(this device only — applies straight away)</small></label><div class="th-grid">${Object.entries(ATHEMES).map(([k,t])=>`<button type="button" data-at="${k}" class="${k===aTheme()?'on':''}"><span class="th-sw" style="background:${t.v.sb}"><i style="background:linear-gradient(135deg,${t.v.ac},${t.v.ac2})"></i><i style="background:${t.v.page}"></i></span><small>${esc(t.n)}</small></button>`).join('')}</div></div>
      <div class="adm-f" style="grid-column:1/-1"><label class="adm-tog"><input type="checkbox" data-mini ${ls.get(LS_AMINI)==='1'?'checked':''}> Compact sidebar (icons only) on big screens — this device</label></div></div></div>`;
      const sync=()=>{const d=dirty();$('[data-psave]',main).disabled=!d;$('[data-pcan]',main).disabled=!d;$('[data-pst]',main).textContent=d?'You have unsaved changes.':'';$('[data-pfn]',main).textContent=x.name||'—';$('[data-pfav]',main).innerHTML=Profile.avatar('xl',{...P0,...x})};
      $('[data-pk=name]',main).oninput=e=>{x.name=e.target.value;sync()};
      $$('[data-pc]',main).forEach(b=>b.onclick=()=>{x.color=b.dataset.pc;$$('[data-pc]',main).forEach(z=>z.classList.toggle('on',z===b));sync()});
      $('[data-pfu]',main).onchange=async e=>{const f=e.target.files[0];if(!f)return;try{x.avatar=await fileToDataURL(f,320,.85);draw()}catch(er){toast('Could not read that image.')}};
      const rm=$('[data-pfr]',main);rm&&(rm.onclick=()=>{x.avatar='';draw()});
      $('[data-pcan]',main).onclick=()=>{x.name=P0.name;x.color=P0.color;x.avatar=P0.avatar||'';draw()};
      $('[data-psave]',main).onclick=async()=>{x.name=x.name.trim();if(!x.name)return toast('Enter your name.');
        const ch=[x.name!==P0.name?`Name: ${x.name}`:'',x.color!==P0.color?'Avatar colour':'',x.avatar!==(P0.avatar||'')?(x.avatar?'New photo':'Photo removed'):''].filter(Boolean);
        if(!await Ask.yes('Save your profile?',ch))return;const btn=$('[data-psave]',main);btn.disabled=true;btn.innerHTML='<span class="ac-sp"></span> Saving…';
        try{if(FB.on&&FB.user){await Promise.race([FB.db.collection('staff').doc(FB.user.uid).set({name:x.name,color:x.color,avatar:x.avatar,email:FB.user.email,_at:Date.now()},{merge:true}),new Promise((_,rej)=>setTimeout(()=>rej(new Error('The database did not answer — check the internet (or ad-blocker) and try again.')),12000))])}
          Cloud.quiet++;try{ls.set(LS_PROFILE,JSON.stringify({...ls.json(LS_PROFILE,{}),name:x.name,color:x.color,avatar:x.avatar}))}finally{Cloud.quiet--}
          if(FB.on)Role.name=x.name;Object.assign(P0,Profile.get());this.refreshMe();Activity.add('profile','Updated profile details');this.savedPop('Profile saved');draw()}
        catch(e){btn.disabled=false;btn.innerHTML=`${icon('save')} Save`;this.savedPop(DB.why(e),false);$('[data-pst]',main).textContent='Not saved: '+DB.why(e)}};
      $$('[data-at]',main).forEach(b=>b.onclick=()=>{ls.set(LS_ATHEME,b.dataset.at);applyAdminTheme();$$('[data-at]',main).forEach(z=>z.classList.toggle('on',z===b))});
      $('[data-mini]',main).onchange=e=>{ls.set(LS_AMINI,e.target.checked?'1':'0');$('.ax',this.root).classList.toggle('sb-mini',e.target.checked)}};
    draw();
  },
  refreshMe(){const P=Profile.get();$$('.ax-prof .av,.ax-me .av',this.root).forEach(a=>a.outerHTML=Profile.avatar(a.classList.contains('lg')?'lg':''));const n=$('.ax-pn b',this.root),s=$('.ax-pn small',this.root);n&&(n.textContent=P.name);s&&(s.textContent=P.role)},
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
    this._editEl=document.activeElement;this.dirty=true;this.status();this._acts=this._acts||[];
    const t=(TABS.find(x=>x.id===this.tab)||{}).label||'Content';(this.pending[t]=this.pending[t]||new Set()).add(label||'content');
    clearTimeout(this._et);this._et=setTimeout(()=>this.flushEdits(),3500);
    clearTimeout(this._rt);this._rt=setTimeout(()=>renderAll(),220);
    this.autoSave(`Updated ${t}${label?' · '+label:''}`,900);
  },
  structural(type,msg){this._acts=this._acts||[];this.flushEdits();this.dirty=true;this.status();clearTimeout(this._rt);this._rt=setTimeout(()=>renderAll(),220);Activity.add(type,msg);this.autoSave(msg,250)},
  autoSave(msg,wait){this._asMsg=msg;clearTimeout(this._asT);
    const typing=()=>{const a=document.activeElement;return a&&this.root&&this.root.contains(a)&&a.matches('textarea,input:not([type=checkbox]):not([type=radio]):not([type=range]):not([type=file]):not([type=color])')?a:null};
    const go=()=>{const a=typing();if(a&&a===this._editEl){this._blurW=a;this._asT=setTimeout(go,300);return}this._blurW=null;this._editEl=null;this._asT=null;this.save(true,this._asMsg)};
    this._blurW=null;this._asT=setTimeout(go,wait||600)},
  async flushSave(){if(this._asT||this._blurW){this._blurW=null;clearTimeout(this._asT);this._asT=null;await this.save(true,this._asMsg)}},
  savedPop(msg,ok=true){if(Guard.cap&&ok)return;if(/Cancelled/.test(msg||'')){msg='Cancelled — nothing was changed';ok=false}const ax=$('.ax',this.root);if(!ax){toast((ok?'✓ ':'')+msg);return}let p=$('.svp',ax);if(!p){p=document.createElement('div');p.className='svp';ax.appendChild(p)}
    p.className='svp'+(ok?'':' err');p.innerHTML=`<span class="svp-i">${icon(ok?'check':'x')}</span><span><b>${ok?(FB.on?'Saved & live':'Saved'):'Not saved'}</b><small>${esc(msg||'')}</small></span>`;void p.offsetWidth;p.classList.add('on');clearTimeout(this._svp);this._svp=setTimeout(()=>p.classList.remove('on'),2600)},
  flushEdits(){clearTimeout(this._et);const ks=Object.keys(this.pending);if(!ks.length)return;ks.forEach(t=>{const s=[...this.pending[t]];Activity.add('edit',`Edited ${t} — ${s.slice(0,4).join(', ')}${s.length>4?` +${s.length-4} more`:''}`)});this.pending={}},
  rerender(ids){if(!this.root||!$('.adm-main',this.root))return;if(!ids||ids.includes(this.tab)){const m=$('.adm-main',this.root),y=m.scrollTop;this.renderTab();m.scrollTop=y}},
  async save(silent,msg){
    this.flushEdits();const changes=diffTabs(this.snapshot||{},C);
    if(!this._asking&&JSON.stringify({...C,_ts:0})!==JSON.stringify({...(this.snapshot||{}),_ts:0})){
      const blk=Role.contentBlock();if(blk){this._acts=null;C=clone(this.snapshot);this.dirty=false;this.status();renderAll();this.rerender();Role.deny(blk);return}
      this._asking=1;let acts=(this._acts||[]).map(a=>a[1]);if(acts.some(a=>!/^Edited /.test(a)))acts=acts.filter(a=>!/^Edited /.test(a));let ok;
      const ed=acts.map(a=>{const m=a.match(/^Edited (.+?) — (.+)$/);return m?{t:m[1],l:m[2]}:null});let ttl,lines;
      if(acts.length===1&&ed[0]){ttl=`Save changes to ${ed[0].t}?`;lines=[ed[0].l]}else if(acts.length===1){ttl=acts[0]+'?';lines=[]}else if(acts.length){ttl=`Save ${acts.length} changes?`;lines=acts.map((a,i)=>ed[i]?`${ed[i].t}: ${ed[i].l}`:a)}else{ttl=(changes.length?`Save changes to ${changes.join(', ')}`:(msg||'Save changes'))+'?';lines=[]}
      try{ok=await Ask.yes(ttl,lines)}finally{this._asking=0}
      const A=this._acts||[];this._acts=null;
      if(!ok){C=clone(this.snapshot);this.dirty=false;this.status();renderAll();this.rerender();this.savedPop('Cancelled — nothing was changed',false);return}
      this._actFree=1;try{A.forEach(([t,m,x])=>Activity.add(t,m,x))}finally{this._actFree=0}}
    else if(this._acts){const A=this._acts;this._acts=null;this._actFree=1;try{A.forEach(([t,m,x])=>Activity.add(t,m,x))}finally{this._actFree=0}}
    C._ts=Date.now();
    clearTimeout(this._rt);renderAll();const okLS=ls.set(LS_KEY,JSON.stringify(C));LiveSite.ping();if(!okLS){const m='Browser storage is full — remove some uploaded photos or use image links.';silent?this.savedPop(m,false):toast(m,5000);if(!FB.on)return}
    if(FB.on){try{await DB.save(C)}catch(e){silent?this.savedPop('Save failed: '+e.message,false):toast('Save failed: '+e.message,6000);return}}
    this.snapshot=clone(C);this.dirty=false;this.status();setMeta({savedAt:Date.now(),...(FB.on?{publishedAt:Date.now()}:{})});
    if(silent){this.savedPop(msg||'All changes saved');return}
    Activity.add(FB.on?'publish':'save',`${FB.on?'Published':'Saved'} ${changes.length?'changes to '+changes.join(', '):'(no content changes)'}${FB.on?' — live for all visitors':''}`);
  },
  renderTab(){const main=$('.adm-main',this.root);if(!main)return;if(!Role.viewTab(this.tab))this.tab='overview';
    const ro=FB.on?Role.roMsg(this.tab):'';if(ro)main.dataset.ro=ro;else delete main.dataset.ro;main.classList.toggle('is-ro',!!ro&&!Role.editTab(this.tab));
    const r=this._renderTab();if(ro&&r&&r.then)r.then(()=>{});return r},
  _renderTab(){
    const main=$('.adm-main',this.root),t=TABS.find(x=>x.id===this.tab);if(!main||!t)return;const tt=$('[data-title]',this.root);if(tt){tt.textContent=t.label;const pi=$('[data-pi]',this.root);pi&&(pi.innerHTML=t.site?`<button type="button" data-tosite2>Site settings</button>${icon('right')}`:'');const b2=$('[data-tosite2]',this.root);b2&&(b2.onclick=()=>this.go('site'))}
    if(t.id==='overview')return this.overview(main);
    if(t.id==='activity')return this.activityTab(main);
    if(t.id==='orders')return this.ordersTab(main);
    if(t.id==='payments')return this.paymentsTab(main);
    if(t.id==='finance')return this.financeTab(main);
    if(t.id==='products')return this.productsTab(main);
    if(t.id==='site')return this.siteTab(main);
    if(t.id==='profile')return this.profileTab(main);
    if(t.id==='customers')return this.customersTab(main);
    if(t.id==='offers')return this.offersTab(main);
    if(t.id==='docs')return this.docsTab(main);
    if(t.id==='till')return this.tillTab(main);
    if(t.id==='suppliers')return this.supTab(main);
    if(t.id==='delivery')return this.delTab(main);
    if(t.id==='users')return this.usersTab(main);
    if(t.id==='shop')return this.shopTab(main);
    main.innerHTML=`${t.site?`<button type="button" class="sa-back" data-tosite>${icon('left')} Site settings</button>`:''}<h3>${esc(t.label)}</h3>${t.hint?`<p class="hint">${esc(t.hint)}</p>`:''}`;
    if(t.site&&t.id!=='sections'){const V=tokVals(),TG=[['name','Shop name'],['phone','Phone'],['tel','Phone link'],['email','Email'],['address','Address'],['street','Street'],['suburb','Suburb'],['hours','Hours'],['days','Open days'],['since','Since'],['years','Years open']];
      main.insertAdjacentHTML('beforeend',`<div class="tags-bar"><div class="tg-h">${icon('zap')}<b>Smart tags</b><small>Type a tag (or tap one to insert it) — it fills in from Branding, Contact and Opening hours, so you only change those details in one place.</small></div><div class="tg-l">${TG.map(([k,l])=>`<button type="button" data-tg="{${k}}" title="${escRaw(String(V[k]))}"><code>{${k}}</code><span>${escRaw(String(V[k]).slice(0,28))}</span></button>`).join('')}</div></div>`);
      let last=null;main.addEventListener('focusin',e=>{if(e.target.matches('input[type=text],input:not([type]),textarea'))last=e.target});
      $$('[data-tg]',main).forEach(b=>{b.onmousedown=e=>e.preventDefault();b.onclick=()=>{const tg=b.dataset.tg;if(!last||!document.body.contains(last)){navigator.clipboard&&navigator.clipboard.writeText(tg).catch(()=>{});toast(`Copied ${tg} — paste it into any text box`);return}
        const s=last.selectionStart??last.value.length,en=last.selectionEnd??s;last.value=last.value.slice(0,s)+tg+last.value.slice(en);last.focus();last.setSelectionRange(s+tg.length,s+tg.length);last.dispatchEvent(new Event('input',{bubbles:true}))}})}
    const ts=$('[data-tosite]',main);ts&&(ts.onclick=()=>this.go('site'));
    if(t.id==='data'){main.appendChild(this.dataTab());return}
    const box=document.createElement('div');t.fields.forEach(f=>box.appendChild(this.field(f,C)));main.appendChild(box);
  },
  async loadOrders(){if(FB.on&&FB.user){const qs=await FB.db.collection('orders').orderBy('date','desc').limit(500).get();return qs.docs.map(d=>d.data())}return ls.json(LS_ORDERS,[])},
  async setOrderStatus(id,st){return this.updOrder(id,{status:st},`Order ${id} marked ${st}`)},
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
    ${this.supWarn()}<div class="dks">${card('card',rev,'Sales ('+pl[P].toLowerCase()+')','#d7261e',delta(rev,prevRev),'money','fin')}${card('shopbag',A.length,'Orders','#2563eb',delta(A.length,prev.length),'int','hist')}${card('chart',aov,'Average order','#7c3aed','','money')}${card('box',items,'Items sold','#0d9488','','int','top')}${card('clock',open.length,'Current orders','#f59e0b',open.filter(o=>o.status==='new').length?`<em class="nw">${open.filter(o=>o.status==='new').length} new</em>`:'','int','cur')}${card('check',paid,'Paid online','#16a34a','','money','fin')}</div>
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
     <div class="qa2">${[['shop','box','Add product','#e11d2a','addp'],['offers','tag','New offer','#f59e0b'],['orders','kanban','Order board','#f97316'],['customers','users','Customers','#db2777'],['finance','wallet','Add expense','#0d9488','exp'],['site','settings','Site settings','#6366f1'],['data','download','Publish','#475569']].map(([t,ic,l,col,x])=>`<button type="button" class="qa-t" data-qa="${t}" data-qx="${x||''}" style="--c:${col}"><span>${icon(ic)}</span><b>${l}</b></button>`).join('')}</div>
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
    const gs=$('[data-gosup]',main);gs&&(gs.onclick=()=>{this.sSt.day=todayIso();this.sSt.month=todayIso().slice(0,7);this.go('suppliers')});
    $$('[data-qa]',main).forEach(b=>b.onclick=()=>{const x=b.dataset.qx;if(x==='addp'){this.shopCat=null;this.go('shop');toast('Pick a category, then tap “Add product”');return}this.go(b.dataset.qa);if(x==='exp')setTimeout(()=>{const a=$('[data-fadd="expense"]',this.root);a&&a.click()},700)});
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
       <button type="button" class="sa-p-main" data-edit="${i}"><span class="sa-pv">${this.pvAdm(cat,p)}</span>${offerOn(p)?`<span class="sa-tag off">${icon('tag')}${esc(offerBadge(p))}</span>`:p.tag?`<span class="sa-tag">${esc(p.tag)}</span>`:''}<b>${esc(p.name)}</b><span class="sa-price ${p.price?'':'none'}">${p.price?priceHTML(p):'No price'}</span><small>${p.show==='image'&&p.img?'Image':'Icon'}${canBuy(cat,p)?' · online':''}</small></button>
       <div class="sa-p-act"><button type="button" data-edit="${i}" title="Edit">${icon('edit')}</button><button type="button" data-dup="${i}" title="Duplicate">${icon('copy')}</button><button type="button" data-pmv="${i}" data-d="-1" title="Move left" ${i?'':'disabled'}>${icon('left')}</button><button type="button" data-pmv="${i}" data-d="1" title="Move right" ${i<P.length-1?'':'disabled'}>${icon('right')}</button><button type="button" class="del" data-del="${i}" title="Delete">${icon('trash')}</button></div></div>`).join('')}</div>`:`<div class="dc-empty">${icon('box')}<span>${P.length?'No products match your search.':'No products yet — tap “Add product”.'}</span></div>`}
    </div>`;
    const cf=$('.sa-cf',main);CF.forEach(f=>{const el=this.field(f,cat);if(f.t==='textarea')el.style.gridColumn='1/-1';cf.appendChild(el)});
    $('.sa-catset',main).addEventListener('toggle',e=>{if(!e.target.open){this.renderTab()}});
    $('[data-sa-back]',main).onclick=()=>{this.shopCat=null;this.prodQ='';this.renderTab();main.scrollTop=0};
    $('[data-view]',main).onclick=e=>{e.preventDefault();this.close();location.hash=catHref(cat)};
    const pq=$('[data-pq]',main);pq.oninput=()=>{this.prodQ=pq.value;clearTimeout(this._pq);this._pq=setTimeout(()=>{this.renderTab();const i=$('[data-pq]',main);i.focus();i.setSelectionRange(i.value.length,i.value.length)},200)};
    $('[data-addp]',main).onclick=()=>{P.unshift({name:'New product',desc:'',price:'',tag:'New',show:'icon',art:cat.art||'store',img:''});this.structural('product',`Added a product to ${cat.title}`);this.prodQ='';this.renderTab();this.editProduct(ci,0,true)};
    $$('[data-edit]',main).forEach(b=>b.onclick=()=>this.editProduct(ci,+b.dataset.edit));
    $$('[data-dup]',main).forEach(b=>b.onclick=()=>{const i=+b.dataset.dup,n=clone(P[i]);n.name+=' (copy)';P.splice(i+1,0,n);this.structural('product',`Duplicated "${P[i].name}" in ${cat.title}`);this.renderTab()});
    $$('[data-pmv]',main).forEach(b=>b.onclick=()=>{const i=+b.dataset.pmv,j=i+ +b.dataset.d;if(j<0||j>=P.length)return;[P[i],P[j]]=[P[j],P[i]];this.structural('reorder',`Reordered products in ${cat.title}`);this.renderTab()});
    $$('[data-del]',main).forEach(b=>b.onclick=()=>{const i=+b.dataset.del;if(!cfx(`Delete "${P[i].name}"?`))return;const n=P[i].name;P.splice(i,1);this.structural('product',`Deleted "${n}" from ${cat.title}`);this.renderTab()});
    $$('[data-mv]',main).forEach(b=>b.onclick=()=>{const j=ci+ +b.dataset.mv,I=C.shop.items;[I[ci],I[j]]=[I[j],I[ci]];this.shopCat=j;this.structural('reorder',`Moved ${cat.title}`);this.renderTab()});
    $('[data-delcat]',main).onclick=()=>{if(!cfx(`Delete the whole "${cat.title}" category and its ${P.length} products?`))return;C.shop.items.splice(ci,1);this.structural('remove',`Deleted category ${cat.title}`);this.shopCat=null;this.renderTab()};
  },
  editProduct(ci,pi,isNew,after){
    const cat=C.shop.items[ci],p=cat.products[pi];if(!p)return;
    const FS=[F('name','Product name'),F('price','Price (e.g. $4.50)','text',{h:'Products with a price can be bought online.'}),F('tag','Badge (optional — e.g. New, Popular, Sale)'),F('desc','Short description','textarea'),F('show','Product card shows','select',{o:[['icon','Icon'],['image','Image (photo)']]}),F('art','Icon','art'),F('img','Image','image'),{t:'group',l:'🔥 Offer / special',fields:[F('offType','Offer type','select',{o:[['','No offer'],['half','Half price (50% off)'],['percent','Percent off'],['amount','Dollars off'],['price','Special price']]}),F('offVal','Offer value','text',{h:'Percent off: 20 · Dollars off: 1.50 · Special price: 2.50 · Half price: leave empty'}),F('offLabel','Badge text (optional — e.g. 2 FOR $5, HOT DEAL)'),F('offFrom','Starts (optional)','date'),F('offTo','Ends (optional)','date')]}];
    const m=this.modal(isNew?'New product · '+cat.title:'Edit product · '+cat.title,(box,ov)=>{
      const pv=document.createElement('div');pv.className='sa-live';box.appendChild(pv);
      const paint=()=>{pv.innerHTML=`<div class="sc" style="--c:${esc(cat.color||'#d7261e')}">${p.tag?`<span class="sc-tag">${esc(p.tag)}</span>`:''}<div class="sc-ic${p.show==='image'&&p.img?' has-img':''}">${this.pvAdm(cat,p)}</div><div class="sc-b"><small>${esc(cat.title)}</small><b>${esc(p.name||'Product name')}</b></div><div class="sc-f"><span class="sc-p">${priceOf(p)>0?money(priceOf(p)):'No price'}</span><span class="sc-add">${icon('plus')}<span>Add</span></span></div></div><small>Live preview of the shop card</small>`};
      const g=document.createElement('div');g.className='adm-grid2';FS.forEach(f=>{const el=this.field(f,p);if(['textarea','image'].includes(f.t))el.style.gridColumn='1/-1';g.appendChild(el)});box.appendChild(g);
      paint();box.addEventListener('input',()=>setTimeout(paint,30));box.addEventListener('change',()=>setTimeout(paint,30));box.addEventListener('click',()=>setTimeout(paint,400));
      this._paintPv=paint;
      if(isNew)setTimeout(()=>{const i=$('input',g);i&&(i.focus(),i.select())},250);
    },()=>{this._paintPv=null;this.flushEdits();if(after)after();else if(this.tab==='shop')this.renderTab()},`<button type="button" class="adm-btn danger" data-mdel>${icon('trash')} Delete</button>`);
    $('[data-mdel]',m.ov).onclick=()=>{if(!cfx(`Delete "${p.name}"?`))return;const i=cat.products.indexOf(p);if(i>-1)cat.products.splice(i,1);this.structural('remove',`Deleted "${p.name}" from ${cat.title}`);m.close()};
  },
  quickAdd(id){const i=C.shop.items.findIndex(x=>x.id===id);if(i<0)return;this.tab='shop';this.shopCat=i;this.open();setTimeout(()=>{this.renderTab();$('[data-addp]',this.root)&&$('[data-addp]',this.root).click()},300)},
  quickEdit(id,prod){const i=C.shop.items.findIndex(x=>x.id===id);if(i<0)return;this.tab='shop';this.shopCat=i;this.open();setTimeout(()=>{this.renderTab();if(prod!=null&&prod!=='')this.editProduct(i,+prod)},300)},
  /* ================= navigation helpers ================= */
  navKey(id){const t=TABS.find(x=>x.id===id);return t&&t.site?'site':id},
  setTitle(){const t=TABS.find(x=>x.id===this.tab);document.title=`${t?t.label:'Admin'} · Admin centre | ${C.brand.name}`},
  setHash(){this.setTitle();const h='#admin/'+this.tab;if(location.hash===h)return;if(location.hash.startsWith('#admin'))history.replaceState(null,'',h);else history.pushState(null,'',h)},
  go(id){this.flushEdits();this.tab=id;this.setHash();$$('.ax-pop').forEach(p=>p.remove());const k=this.navKey(id);$$('.adm-tabs button',this.root).forEach(x=>x.classList.toggle('on',x.dataset.tab===k));const ax=$('.ax',this.root);ax&&ax.classList.remove('menu-open');this.renderTab();const m=$('.adm-main',this.root);m&&(m.scrollTop=0)},
  siteTab(main){
    const S=TABS.filter(t=>t.site);
    main.innerHTML=`<div class="sa"><div><h3>Site settings</h3><p class="hint">Everything visitors see on the website. Tap a section to edit it — every change saves automatically.</p></div>
     <div class="sh-grid">${S.map((t,i)=>{const n=(t.fields||[]).reduce((a,f)=>a+(f.t==='group'?f.fields.length:1),0);return `<button type="button" class="sh-card" data-st="${t.id}" style="--c:${t.c||'#d7261e'};animation-delay:${i*35}ms"><span class="sh-glow"></span><span class="sh-orb"></span><span class="sh-top"><span class="sh-ic"><i></i>${icon(t.icon)}</span><span class="sh-no">${String(i+1).padStart(2,'0')}</span></span><span class="sh-tx"><b>${esc(t.label)}</b><small>${esc(t.short||t.hint||'')}</small></span><span class="sh-ft"><em>${n?n+' setting'+(n>1?'s':''):'Open'}</em><span class="sh-go">Edit ${icon('right')}</span></span></button>`}).join('')}</div></div>`;
    $$('[data-st]',main).forEach(b=>{b.onclick=()=>this.go(b.dataset.st);if(matchMedia('(hover:hover)').matches){b.onmousemove=e=>{const r=b.getBoundingClientRect(),x=(e.clientX-r.left)/r.width-.5,y=(e.clientY-r.top)/r.height-.5;b.style.setProperty('--rx',(-y*10).toFixed(2)+'deg');b.style.setProperty('--ry',(x*12).toFixed(2)+'deg');b.style.setProperty('--mx',(x+.5)*100+'%');b.style.setProperty('--my',(y+.5)*100+'%')};b.onmouseleave=()=>{b.style.setProperty('--rx','0deg');b.style.setProperty('--ry','0deg')}}});
  },
  /* ================= data helpers ================= */
  async updOrder(id,patch,msg){if(FB.on&&!Role.can('orders')){Role.deny('You don\'t have Edit access to Orders.');throw new Error('Cancelled')}if(!await Ask.yes((msg||'Update order '+id)+'?',[],/cancel/i.test(JSON.stringify(patch))?'del':'upd'))throw new Error('Cancelled');const ty=patch.status?'status':Object.keys(patch).some(k=>k.startsWith('payment'))?'payment':'order',he={s:patch.status||(patch['payment.status']==='paid'?'paid':patch['payment.status']?'unpaid':'edit'),t:Date.now(),who:Profile.get().name};
    if(FB.on&&FB.user){await FB.db.collection('orders').doc(id).update({...patch,history:firebase.firestore.FieldValue.arrayUnion(he)})}else{const l=ls.json(LS_ORDERS,[]),o=l.find(x=>x.id===id);if(o){(o.history=o.history||[]).push(he)}if(o){Object.keys(patch).forEach(k=>{const ks=k.split('.');let t=o;while(ks.length>1)t=t[ks.shift()];t[ks[0]]=patch[k]});ls.set(LS_ORDERS,JSON.stringify(l))}}if(msg)Activity.add(ty,msg);this.refreshBadges();return he},
  csv(rows,name){Activity.add('export',`Exported ${name} (${rows.length-1} rows) to CSV`);dl(new Blob([rows.map(r=>r.map(v=>`"${String(v==null?'':v).replace(/"/g,'""')}"`).join(',')).join('\n')],{type:'text/csv'}),name+'-'+todayIso()+'.csv')},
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
  /* ================= ORDERS: board + list ================= */
  oSt:{q:'',status:'',pay:'',type:'',paid:'',range:'all',sort:'date',dir:-1,n:50,view:'board',sel:{}},
  STEPS:['new','preparing','ready','completed'],
  SL:{new:'New',preparing:'Preparing',ready:'Ready',completed:'Completed',cancelled:'Cancelled'},
  SI:{new:'bell',preparing:'box',ready:'check',completed:'star',cancelled:'x'},
  async ordersTab(main){main.innerHTML='<div class="ld-sk"><i></i><i></i><i></i></div>';let all;try{all=await this.loadOrders()}catch(e){main.innerHTML=`<p class="adm-err">Could not load orders: ${esc(e.message)}</p>`;return}this._oAll=all;this.drawOrders(main,all,true)},
  drawOrders(main,all,anim){
    const st=this.oSt,[a,b]=this.dateRange(st),q=st.q.toLowerCase(),SC=this.SC,PML=this.PML;
    let L=all.filter(o=>o.date>=a&&o.date<b&&(!st.pay||o.payment.method===st.pay)&&(!st.paid||(o.payment.status==='paid'?'paid':'unpaid')===st.paid)&&(!st.type||(o.fulfilment.type==='delivery'?'delivery':'pickup')===st.type)&&(!q||(o.id+' '+o.customer.name+' '+o.customer.phone+' '+o.customer.email+' '+o.items.map(i=>i.name).join(' ')).toLowerCase().includes(q)));
    const live=L.filter(o=>o.status!=='cancelled'),tot=live.reduce((n,o)=>n+o.total,0),mean=live.length?tot/live.length:0,unpaid=live.filter(o=>o.payment.status!=='paid');
    const cnt=s=>L.filter(o=>o.status===s).length;
    main.innerHTML=`<div class="dash${anim?'':' noanim'}"><div class="dash-top"><div><h3>Orders</h3><p class="hint">Track every order from new to completed. Drag a card to the next column, or tap it for details.</p></div>
      <div class="sa-btns"><span class="seg-t big2"><button type="button" data-ov="board" class="${st.view==='board'?'on':''}">${icon('kanban')} Board</button><button type="button" data-ov="list" class="${st.view==='list'?'on':''}">${icon('list')} List</button></span><button type="button" class="adm-btn sm" data-csv>${icon('download')} CSV</button></div></div>
     <div class="flow">${[...this.STEPS,'cancelled'].map((s,i)=>`<button type="button" class="fl-st ${st.status===s?'on':''}" data-fs="${s}" style="--s:${SC[s]}"><span class="fl-ic">${icon(this.SI[s])}</span><span><b data-cnt="${cnt(s)}">${cnt(s)}</b><small>${this.SL[s]}</small></span></button>${i<3?`<span class="fl-ar">${icon('right')}</span>`:''}`).join('')}</div>
     <div class="dks">${this.kc('shopbag',L.length,'Orders','#2563eb')}${this.kc('card',tot,'Order value','#e11d2a','money')}${this.kc('chart',mean,'Mean order','#7c3aed','money')}${this.kc('clock',unpaid.length,'Unpaid orders','#d97706','int',`<em class="nw">${money(unpaid.reduce((n,o)=>n+o.total,0))} to collect</em>`)}</div>
     <div class="dc"><div class="ft"><input type="search" data-fq placeholder="Search order, customer, phone or product…" value="${esc(st.q)}">${this.rangeSel(st)}
      <select data-ff="paid"><option value="">Paid & unpaid</option><option value="paid" ${st.paid==='paid'?'selected':''}>Paid</option><option value="unpaid" ${st.paid==='unpaid'?'selected':''}>Unpaid</option></select>
      <select data-ff="pay"><option value="">All payment methods</option>${['store','paypal','bank'].map(s=>`<option value="${s}" ${s===st.pay?'selected':''}>${PML[s]}</option>`).join('')}</select>
      <select data-ff="type"><option value="">Collect & delivery</option><option value="pickup" ${st.type==='pickup'?'selected':''}>Click & collect</option><option value="delivery" ${st.type==='delivery'?'selected':''}>Delivery</option></select>${st.status?`<button type="button" class="adm-btn sm" data-fs="${st.status}">${icon('x')} ${this.SL[st.status]} only</button>`:''}</div>
     ${st.view==='board'?this.boardHTML(L):this.listHTML(L)}</div></div>`;
    const redraw=()=>{const y=main.scrollTop;this.drawOrders(main,all,false);main.scrollTop=y};
    this.bindTbl(main,st,redraw);this.countUp(main,anim);
    $$('[data-ov]',main).forEach(b=>b.onclick=()=>{st.view=b.dataset.ov;redraw()});
    $$('[data-fs]',main).forEach(b=>b.onclick=()=>{st.status=st.status===b.dataset.fs?'':b.dataset.fs;if(st.view==='board'&&st.status){const col=$(`.kb-col[data-col="${st.status}"]`,main);if(col){col.scrollIntoView({behavior:'smooth',inline:'center',block:'nearest'});col.classList.remove('flash');void col.offsetWidth;col.classList.add('flash');st.status='';return}}redraw()});
    const find=id=>all.find(o=>o.id===id);
    const setSt=async(o,s)=>{if(o.status===s)return;try{const he=await this.updOrder(o.id,{status:s},`Order ${o.id} → ${this.SL[s]}`);o.status=s;(o.history=o.history||[]).push(he);toast(`${o.id} → ${this.SL[s]}`);redraw()}catch(e){toast('Could not update: '+e.message)}};
    const setPaid=async(o)=>{const v=o.payment.status==='paid'?'pending':'paid';try{const he=await this.updOrder(o.id,{'payment.status':v},`Order ${o.id} marked ${v==='paid'?'paid':'unpaid'}`);o.payment.status=v;(o.history=o.history||[]).push(he);toast(v==='paid'?`${o.id} paid ✓`:`${o.id} marked unpaid`);redraw()}catch(e){toast('Could not update: '+e.message)}};
    $$('[data-open-o]',main).forEach(el=>el.addEventListener('click',e=>{if(e.target.closest('button,select,input,a,label'))return;this.orderModal(find(el.dataset.openO),redraw)}));
    $$('[data-next]',main).forEach(b=>b.onclick=()=>{const o=find(b.dataset.next),i=this.STEPS.indexOf(o.status);if(i>-1&&i<3)setSt(o,this.STEPS[i+1])});
    $$('[data-paid]',main).forEach(b=>b.onclick=()=>setPaid(find(b.dataset.paid)));
    $$('[data-rst]',main).forEach(s=>s.onchange=()=>setSt(find(s.dataset.rst),s.value));
    // drag & drop
    $$('.kb-card',main).forEach(cd=>{cd.addEventListener('dragstart',e=>{e.dataTransfer.setData('text/plain',cd.dataset.openO);cd.classList.add('drag');main.classList.add('dragging')});cd.addEventListener('dragend',()=>{cd.classList.remove('drag');main.classList.remove('dragging')})});
    $$('.kb-col',main).forEach(col=>{col.addEventListener('dragover',e=>{e.preventDefault();col.classList.add('over')});col.addEventListener('dragleave',()=>col.classList.remove('over'));col.addEventListener('drop',e=>{e.preventDefault();col.classList.remove('over');const o=find(e.dataTransfer.getData('text/plain'));if(o)setSt(o,col.dataset.col)})});
    // bulk
    const sel=st.sel;$$('[data-ck]',main).forEach(c=>c.onchange=()=>{if(c.checked)sel[c.dataset.ck]=1;else delete sel[c.dataset.ck];redraw()});
    const ca=$('[data-ckall]',main);ca&&(ca.onchange=()=>{L.slice(0,st.n).forEach(o=>{if(ca.checked)sel[o.id]=1;else delete sel[o.id]});redraw()});
    $$('[data-bulk]',main).forEach(b=>b.onclick=async()=>{const ids=Object.keys(sel),v=b.dataset.bulk;for(const id of ids){const o=find(id);if(!o)continue;if(v==='paid'||v==='unpaid'){const pv=v==='paid'?'paid':'pending';if(o.payment.status!==pv){await this.updOrder(id,{'payment.status':pv},`Order ${id} marked ${v}`);o.payment.status=pv}}else if(o.status!==v){await this.updOrder(id,{status:v},`Order ${id} → ${this.SL[v]}`);o.status=v}}toast(`Updated ${ids.length} order${ids.length===1?'':'s'}`);st.sel={};redraw()});
    $('[data-csv]',main).onclick=()=>this.csv([['Date','Order','Customer','Phone','Email','Items','Type','Address','Payment','Paid','Ref','Subtotal','Delivery','Total','GST','Status','Notes']].concat(L.map(o=>[new Date(o.date).toLocaleString('en-AU'),o.id,o.customer.name,o.customer.phone,o.customer.email,o.items.map(i=>i.qty+'x '+i.name).join('; '),o.fulfilment.type,o.fulfilment.address||'',o.payment.method,o.payment.status==='paid'?'yes':'no',o.payment.ref||'',o.subtotal,o.delivery,o.total,o.gst,o.status,o.notes||''])),'orders');
  },
  boardHTML(L){const SC=this.SC;
    return `<div class="kb">${[...this.STEPS,'cancelled'].map(s=>{const os=L.filter(o=>o.status===s).sort((x,y)=>s==='completed'||s==='cancelled'?y.date-x.date:x.date-y.date),show=os.slice(0,s==='completed'||s==='cancelled'?15:60);
      return `<div class="kb-col" data-col="${s}" style="--s:${SC[s]}"><div class="kb-h"><span class="kb-ic">${icon(this.SI[s])}</span><b>${this.SL[s]}</b><em>${os.length}</em><small>${money(os.reduce((n,o)=>n+o.total,0))}</small></div>
       <div class="kb-list">${show.map((o,i)=>{const age=Date.now()-o.date,late=s==='new'&&age>30*60e3;return `<div class="kb-card${late?' late':''}" draggable="true" data-open-o="${esc(o.id)}" style="animation-delay:${i*30}ms">
        <div class="kc-t"><b>${esc(o.id)}</b><span class="kc-age">${late?icon('clock'):''}${esc(ago(o.date))}</span></div>
        <div class="kc-c">${this.initAv(o.customer.name)}<span><b>${esc(o.customer.name)}</b><small>${esc(o.customer.phone)}</small></span></div>
        <p class="kc-i">${o.items.slice(0,3).map(i=>`<span>${i.qty}× ${esc(i.name)}</span>`).join('')}${o.items.length>3?`<span>+${o.items.length-3} more</span>`:''}</p>
        <div class="kc-f"><span class="kc-ty" title="${o.fulfilment.type==='delivery'?'Delivery':'Click & collect'}">${icon(o.fulfilment.type==='delivery'?'truck':'shopbag')}</span><b>${money(o.total)}</b><button type="button" class="kc-pay ${o.payment.status==='paid'?'pd':'up'}" data-paid="${esc(o.id)}" title="Tap to change">${o.payment.status==='paid'?icon('check')+'Paid':'Unpaid'}</button>${this.STEPS.indexOf(s)>-1&&s!=='completed'?`<button type="button" class="kc-next" data-next="${esc(o.id)}" title="Move to ${this.SL[this.STEPS[this.STEPS.indexOf(s)+1]]}">${icon('right')}</button>`:''}</div></div>`}).join('')||`<div class="kb-empty">${icon(this.SI[s])}<span>No ${this.SL[s].toLowerCase()} orders</span></div>`}${os.length>show.length?`<p class="kb-more">+${os.length-show.length} older — use List view</p>`:''}</div></div>`}).join('')}</div>`},
  listHTML(L){const st=this.oSt,SC=this.SC,PML=this.PML,ST=Object.keys(SC);L=this.sortBy(L,st,{date:o=>o.date,id:o=>o.id,cust:o=>o.customer.name,items:o=>o.items.reduce((n,i)=>n+i.qty,0),total:o=>o.total,status:o=>o.status});const ns=Object.keys(st.sel).length;
    return `${ns?`<div class="bulk">${icon('check')}<b>${ns} selected</b><button type="button" class="adm-btn sm" data-bulk="paid">${icon('card')} Mark paid</button><button type="button" class="adm-btn sm" data-bulk="unpaid">Mark unpaid</button>${this.STEPS.map(s=>`<button type="button" class="adm-btn sm" data-bulk="${s}">→ ${this.SL[s]}</button>`).join('')}<button type="button" class="adm-btn sm danger" data-bulk="cancelled">Cancel</button></div>`:''}
    ${L.length?`<div class="dt-wrap"><table class="dt otab"><thead><tr><th><input type="checkbox" data-ckall aria-label="Select all"></th>${this.sortTh(st,'date','Date')}${this.sortTh(st,'id','Order')}${this.sortTh(st,'cust','Customer')}${this.sortTh(st,'items','Items',1)}<th>Type</th>${this.sortTh(st,'total','Total',1)}<th>Paid</th>${this.sortTh(st,'status','Status')}</tr></thead><tbody>${L.slice(0,st.n).map(o=>`<tr class="clk${st.sel[o.id]?' sel':''}" data-open-o="${esc(o.id)}"><td><input type="checkbox" data-ck="${esc(o.id)}" ${st.sel[o.id]?'checked':''} aria-label="Select ${esc(o.id)}"></td><td>${new Date(o.date).toLocaleDateString('en-AU',{day:'numeric',month:'short'})}<small>${new Date(o.date).toLocaleTimeString('en-AU',{hour:'numeric',minute:'2-digit'})}</small></td><td><b>${esc(o.id)}</b></td><td><span class="cu">${this.initAv(o.customer.name)}<span>${esc(o.customer.name)}<small>${esc(o.customer.phone)}</small></span></span></td><td class="r">${o.items.reduce((n,i)=>n+i.qty,0)}</td><td>${icon(o.fulfilment.type==='delivery'?'truck':'shopbag')}</td><td class="r"><b>${money(o.total)}</b><small>${esc(PML[o.payment.method]||'')}</small></td><td><button type="button" class="sw ${o.payment.status==='paid'?'on':''}" data-paid="${esc(o.id)}" aria-label="Paid"><i></i></button></td><td><select class="ds-st" data-rst="${esc(o.id)}" style="--s:${SC[o.status]}">${ST.map(s=>`<option value="${s}" ${s===o.status?'selected':''}>${this.SL[s]}</option>`).join('')}</select></td></tr>`).join('')}</tbody><tfoot><tr><td colspan="6">${L.length} orders</td><td class="r"><b>${money(L.reduce((n,o)=>n+o.total,0))}</b></td><td colspan="2"></td></tr></tfoot></table></div>${L.length>st.n?`<button type="button" class="adm-btn sm" data-more style="margin-top:10px">Show more (${L.length-st.n} left)</button>`:''}`:this.noData('No orders match these filters.')}`},
  initAv(n){const h=[...String(n||'?')].reduce((a,c)=>a+c.charCodeAt(0),0)%360;return `<i class="iav" style="--h:${h}">${esc(Profile.initials(n))}</i>`},
  orderModal(o,after){if(!o)return;const SC=this.SC,PML=this.PML;
    this.modal('Order '+o.id,box=>{const draw=()=>{const H=o.history||[],si=this.STEPS.indexOf(o.status),when=s=>{if(s==='new')return o.date;const h=[...H].reverse().find(x=>x.s===s);return h&&h.t};
      box.innerHTML=`<div class="om">
      <div class="trk ${o.status==='cancelled'?'cx':''}">${this.STEPS.map((s,i)=>`<div class="tk ${i<=si?'done':''} ${i===si?'cur':''}" style="--s:${SC[s]}"><span class="tk-dot">${icon(this.SI[s])}</span><b>${this.SL[s]}</b><small>${when(s)&&i<=si?new Date(when(s)).toLocaleString('en-AU',{day:'numeric',month:'short',hour:'numeric',minute:'2-digit'}):''}</small></div>`).join('<span class="tk-line"><i></i></span>')}</div>
      ${o.status==='cancelled'?`<p class="om-cx">${icon('x')} This order was cancelled.</p>`:''}
      <div class="om-quick">${this.STEPS.map(s=>`<button type="button" class="${o.status===s?'on':''}" data-ms="${s}" style="--s:${SC[s]}">${icon(this.SI[s])} ${this.SL[s]}</button>`).join('')}<button type="button" class="${o.status==='cancelled'?'on':''}" data-ms="cancelled" style="--s:${SC.cancelled}">${icon('x')} Cancel</button></div>
      <div class="om-g"><div><small>Customer</small><span class="cu">${this.initAv(o.customer.name)}<b>${esc(o.customer.name)}</b></span><a href="tel:${esc(o.customer.phone)}">${icon('call')} ${esc(o.customer.phone)}</a><a href="mailto:${esc(o.customer.email)}">${icon('mail')} ${esc(o.customer.email)}</a></div>
       <div><small>${o.fulfilment.type==='delivery'?'Delivery to':'Pick up'}</small><b>${o.fulfilment.type==='delivery'?esc(o.fulfilment.address):'Click & collect in store'}</b>${o.notes?`<p class="om-n">“${esc(o.notes)}”</p>`:''}</div>
       <div><small>Payment</small><b>${esc(PML[o.payment.method]||o.payment.method)}</b><button type="button" class="kc-pay big ${o.payment.status==='paid'?'pd':'up'}" data-mp>${o.payment.status==='paid'?icon('check')+' Paid — tap to undo':'Not paid — tap when paid'}</button>${o.payment.ref?`<small>Ref ${esc(o.payment.ref)}</small>`:''}</div></div>
      <table class="dt"><thead><tr><th>Item</th><th class="r">Qty</th><th class="r">Price</th><th class="r">Total</th></tr></thead><tbody>${o.items.map(i=>`<tr><td><b>${esc(i.name)}</b><small>${esc(i.cat||'')}</small></td><td class="r">${i.qty}</td><td class="r">${money(i.price)}</td><td class="r">${money(i.qty*i.price)}</td></tr>`).join('')}</tbody>
       <tfoot><tr><td colspan="3">Subtotal</td><td class="r">${money(o.subtotal)}</td></tr><tr><td colspan="3">Delivery</td><td class="r">${money(o.delivery||0)}</td></tr><tr class="gt"><td colspan="3">Total (incl. GST ${money(o.gst||o.total/11)})</td><td class="r">${money(o.total)}</td></tr></tfoot></table>
      ${H.length?`<div class="om-hist"><small>History</small>${[...H].reverse().map(h=>`<div><i style="background:${SC[h.s]||(h.s==='paid'?'#16a34a':'#d97706')}"></i><b>${esc(this.SL[h.s]||(h.s==='paid'?'Marked paid':h.s==='unpaid'?'Marked unpaid':h.s))}</b><span>${esc(h.who||'')} · ${esc(ago(h.t))}</span></div>`).join('')}<div><i style="background:${SC.new}"></i><b>Order placed</b><span>${esc(ago(o.date))}</span></div></div>`:''}</div>`;
      $$('[data-ms]',box).forEach(b=>b.onclick=async()=>{const s=b.dataset.ms;if(s===o.status)return;try{const he=await this.updOrder(o.id,{status:s},`Order ${o.id} → ${this.SL[s]}`);o.status=s;(o.history=o.history||[]).push(he);toast(`${o.id} → ${this.SL[s]}`);draw()}catch(x){toast('Could not update: '+x.message)}});
      $('[data-mp]',box).onclick=async()=>{const v=o.payment.status==='paid'?'pending':'paid';try{const he=await this.updOrder(o.id,{'payment.status':v},`Order ${o.id} marked ${v==='paid'?'paid':'unpaid'}`);o.payment.status=v;(o.history=o.history||[]).push(he);toast(v==='paid'?'Marked paid ✓':'Marked unpaid');draw()}catch(x){toast('Could not update: '+x.message)}};};draw();
      $$('[data-mkdoc]',box.closest('.sa-modal')).forEach(b=>b.onclick=()=>{$('.sa-modal [data-mx]')&&$('.sa-modal [data-mx]').click();setTimeout(()=>{this.go('docs');setTimeout(()=>this.docEdit(this.newDoc(b.dataset.mkdoc,o)),60)},230)});},after,`<span class="om-docs"><button type="button" class="adm-btn" data-mkdoc="receipt">${icon('printer')} Receipt</button><button type="button" class="adm-btn" data-mkdoc="invoice">${icon('card')} Invoice</button><button type="button" class="adm-btn" data-mkdoc="docket">${icon('box')} Packing slip</button></span>`)},
  /* ================= CUSTOMERS ================= */
  cSt:{q:'',sort:'spent',dir:-1,n:50},
  async customersTab(main){main.innerHTML='<div class="ld-sk"><i></i><i></i><i></i></div>';let all=[];try{all=await this.loadOrders()}catch(e){}this.drawCustomers(main,all,true)},
  drawCustomers(main,all,anim){const st=this.cSt,M={};
    all.forEach(o=>{const k=(String(o.customer.phone||'').replace(/\D/g,'')||o.customer.email||o.customer.name).toLowerCase();const c=M[k]||(M[k]={k,name:o.customer.name,phone:o.customer.phone,email:o.customer.email,orders:[],spent:0,first:o.date,last:o.date});c.orders.push(o);if(o.status!=='cancelled')c.spent+=o.total;c.first=Math.min(c.first,o.date);if(o.date>=c.last){c.last=o.date;c.name=o.customer.name;c.email=o.customer.email||c.email}});
    let L=Object.values(M);const tot=L.length,rep=L.filter(c=>c.orders.length>1).length,avg=tot?L.reduce((n,c)=>n+c.spent,0)/tot:0,top=[...L].sort((a,b)=>b.spent-a.spent)[0];
    const q=st.q.toLowerCase();L=L.filter(c=>!q||(c.name+' '+c.phone+' '+c.email).toLowerCase().includes(q));L=this.sortBy(L,st,{name:c=>c.name,orders:c=>c.orders.length,spent:c=>c.spent,avg:c=>c.spent/c.orders.length,last:c=>c.last});
    const tier=c=>c.spent>=200?['VIP','#f59e0b']:c.orders.length>1?['Regular','#16a34a']:['New','#2563eb'];
    main.innerHTML=`<div class="dash${anim?'':' noanim'}"><div class="dash-top"><div><h3>Customers</h3><p class="hint">Everyone who has ordered online, built automatically from your orders.</p></div><button type="button" class="adm-btn sm" data-csv>${icon('download')} CSV</button></div>
     <div class="dks">${this.kc('users',tot,'Customers','#db2777')}${this.kc('rotate',rep,'Repeat customers','#16a34a','int',tot?`<em class="up">${Math.round(rep/tot*100)}% come back</em>`:'')}${this.kc('card',avg,'Average spend','#7c3aed','money')}${this.kc('star',top?top.spent:0,'Top customer','#f59e0b','money',top?`<em>${esc(top.name)}</em>`:'')}</div>
     ${L.length?`<div class="cust-top">${[...L].sort((a,b)=>b.spent-a.spent).slice(0,3).map((c,i)=>`<div class="ct" data-cu="${esc(c.k)}" style="animation-delay:${i*80}ms"><span class="ct-rank">${['🥇','🥈','🥉'][i]}</span>${this.initAv(c.name)}<b>${esc(c.name)}</b><small>${c.orders.length} orders · ${money(c.spent)}</small></div>`).join('')}</div>`:''}
     <div class="dc"><div class="ft"><input type="search" data-fq placeholder="Search name, phone or email…" value="${esc(st.q)}"></div>
     ${L.length?`<div class="dt-wrap"><table class="dt"><thead><tr>${this.sortTh(st,'name','Customer')}<th>Contact</th>${this.sortTh(st,'orders','Orders',1)}${this.sortTh(st,'spent','Spent',1)}${this.sortTh(st,'avg','Avg order',1)}${this.sortTh(st,'last','Last order')}<th>Tier</th></tr></thead><tbody>${L.slice(0,st.n).map(c=>{const t=tier(c);return `<tr class="clk" data-cu="${esc(c.k)}"><td><span class="cu">${this.initAv(c.name)}<b>${esc(c.name)}</b></span></td><td><a href="tel:${esc(c.phone)}">${esc(c.phone)}</a><small>${esc(c.email||'')}</small></td><td class="r">${c.orders.length}</td><td class="r"><b>${money(c.spent)}</b></td><td class="r">${money(c.spent/c.orders.length)}</td><td>${esc(ago(c.last))}</td><td><span class="pill" style="--s:${t[1]}">${t[0]}</span></td></tr>`}).join('')}</tbody></table></div>`:this.noData(all.length?'No customers match.':'No customers yet — they appear after the first online order.')}</div></div>`;
    const redraw=()=>{const y=main.scrollTop;this.drawCustomers(main,all,false);main.scrollTop=y};this.bindTbl(main,st,redraw);this.countUp(main,anim);
    $$('[data-cu]',main).forEach(r=>r.onclick=e=>{if(e.target.closest('a'))return;const c=M[r.dataset.cu];this.modal(c.name,box=>{box.innerHTML=`<div class="om"><div class="cu-h">${this.initAv(c.name)}<div><b>${esc(c.name)}</b><small>Customer since ${new Date(c.first).toLocaleDateString('en-AU',{day:'numeric',month:'short',year:'numeric'})}</small></div><a class="adm-btn sm" href="tel:${esc(c.phone)}">${icon('call')} Call</a>${c.email?`<a class="adm-btn sm" href="mailto:${esc(c.email)}">${icon('mail')} Email</a>`:''}</div>
      <div class="dks">${this.kc('shopbag',c.orders.length,'Orders','#2563eb')}${this.kc('card',c.spent,'Total spent','#16a34a','money')}</div>
      <table class="dt"><thead><tr><th>Date</th><th>Order</th><th>Items</th><th class="r">Total</th><th>Status</th></tr></thead><tbody>${c.orders.sort((a,b)=>b.date-a.date).map(o=>`<tr class="clk" data-oo="${esc(o.id)}"><td>${new Date(o.date).toLocaleDateString('en-AU',{day:'numeric',month:'short'})}</td><td><b>${esc(o.id)}</b></td><td>${o.items.reduce((n,i)=>n+i.qty,0)}</td><td class="r">${money(o.total)}</td><td><span class="pill" style="--s:${this.SC[o.status]}">${this.SL[o.status]}</span></td></tr>`).join('')}</tbody></table></div>`;
      $$('[data-oo]',box).forEach(t=>t.onclick=()=>{$('.sa-modal [data-mx]')&&$('.sa-modal [data-mx]').click();setTimeout(()=>this.orderModal(all.find(o=>o.id===t.dataset.oo),redraw),220)})})});
    $('[data-csv]',main).onclick=()=>this.csv([['Name','Phone','Email','Orders','Spent','First order','Last order']].concat(L.map(c=>[c.name,c.phone,c.email,c.orders.length,c.spent.toFixed(2),new Date(c.first).toLocaleDateString('en-AU'),new Date(c.last).toLocaleDateString('en-AU')])),'customers');
  },
  /* ================= OFFERS ================= */
  ofSt:{tab:'on'},
  offersTab(main){const st=this.ofSt,R=[];C.shop.items.forEach((c,ci)=>(c.products||[]).forEach((p,pi)=>{if(p.offType)R.push({c,ci,p,pi,s:offerState(p)||'invalid'})}));
    const by=s=>R.filter(r=>r.s===s),on=by('on'),avg=on.length?on.reduce((n,r)=>n+offPct(r.p),0)/on.length:0,L=R.filter(r=>st.tab==='all'||r.s===st.tab);
    const priced=[];C.shop.items.forEach((c,ci)=>(c.products||[]).forEach((p,pi)=>{if(basePrice(p)>0)priced.push([ci,pi,c,p])}));
    main.innerHTML=`<div class="dash"><div class="dash-top"><div><h3>Offers & specials</h3><p class="hint">Put any product on special — half price, % off, $ off or a special price — with optional start and end dates. Specials show with a badge on the website and in the home “Specials” section.</p></div></div>
     <div class="dks">${this.kc('flame',on.length,'Live offers','#e11d2a')}${this.kc('calendar',by('scheduled').length,'Scheduled','#2563eb')}${this.kc('clock',by('expired').length,'Expired','#6b7280')}${this.kc('percent',Math.round(avg),'Average discount %','#f59e0b')}</div>
     <div class="dgrid"><div class="dc span2"><div class="dc-h"><b>${icon('zap')} Quick offer</b><small>One product</small></div><div class="qo adm-grid2">
       <div class="adm-f" style="grid-column:1/-1"><label>Product</label><select data-qo="prod">${C.shop.items.map((c,ci)=>{const ps=priced.filter(x=>x[0]===ci);return ps.length?`<optgroup label="${esc(c.title)}">${ps.map(([ci,pi,c,p])=>`<option value="${ci}:${pi}">${esc(p.name)} — ${esc(p.price)}${offerOn(p)?' (on offer)':''}</option>`).join('')}</optgroup>`:''}).join('')}</select></div>
       <div class="adm-f"><label>Offer</label><select data-qo="type"><option value="half">Half price</option><option value="percent">Percent off</option><option value="amount">Dollars off</option><option value="price">Special price</option></select></div>
       <div class="adm-f"><label>Value</label><input type="text" data-qo="val" placeholder="e.g. 20"></div>
       <div class="adm-f"><label>Starts</label><input type="date" data-qo="from"></div><div class="adm-f"><label>Ends</label><input type="date" data-qo="to"></div>
       <div class="adm-f"><label>Badge text (optional)</label><input type="text" data-qo="label" placeholder="e.g. HOT DEAL"></div>
       <div class="adm-f qo-pv"><label>Preview</label><div data-qopv></div></div></div><button type="button" class="adm-btn pri" data-qo-go>${icon('tag')} Put on special</button></div>
      <div class="dc"><div class="dc-h"><b>${icon('percent')} Category sale</b></div><div class="adm-f"><label>Category</label><select data-cs="cat">${C.shop.items.filter(c=>(c.products||[]).some(p=>basePrice(p)>0)).map(c=>`<option value="${esc(c.id)}">${esc(c.title)}</option>`).join('')}</select></div><div class="adm-grid2"><div class="adm-f"><label>% off</label><input type="number" min="1" max="90" value="10" data-cs="pct"></div><div class="adm-f"><label>Ends</label><input type="date" data-cs="to"></div></div>
       <div class="sa-btns"><button type="button" class="adm-btn pri sm" data-cs-go>${icon('zap')} Start sale</button><button type="button" class="adm-btn sm danger" data-cs-end>${icon('x')} End offers</button></div></div></div>
     <div class="dc"><div class="act-filter">${[['on','Live',on.length],['scheduled','Scheduled',by('scheduled').length],['expired','Expired',by('expired').length],['all','All',R.length]].map(([k,l,n])=>`<button type="button" data-oft="${k}" class="${st.tab===k?'on':''}">${l} <em>${n}</em></button>`).join('')}</div>
      ${L.length?`<div class="of-grid">${L.map((r,i)=>`<div class="of" style="--c:${esc(r.c.color||'#e11d2a')};animation-delay:${i*25}ms"><span class="of-rib ${r.s}">${esc(offerBadge(r.p))}</span><span class="sa-pv">${this.pvAdm(r.c,r.p)}</span><b>${esc(r.p.name)}</b><small>${esc(r.c.title)}</small><div class="of-pr"><s>${money(basePrice(r.p))}</s><b>${money(offerPrice(r.p))}</b><em>−${Math.round((1-offerPrice(r.p)/basePrice(r.p))*100)||0}%</em></div><small class="of-dt">${r.s==='on'?'● Live':r.s==='scheduled'?'Starts '+esc(r.p.offFrom):r.s==='expired'?'Ended '+esc(r.p.offTo):'Check value'}${r.p.offTo&&r.s==='on'?' · ends '+esc(r.p.offTo):''}</small><div class="of-a"><button type="button" class="adm-btn sm" data-ofe="${r.ci}:${r.pi}">${icon('edit')} Edit</button><button type="button" class="adm-btn sm danger" data-ofx="${r.ci}:${r.pi}">${icon('x')} End</button></div></div>`).join('')}</div>`:this.noData('No offers here yet — use Quick offer above.')}</div></div>`;
    const qv=k=>$(`[data-qo="${k}"]`,main),pv=()=>{const [ci,pi]=qv('prod').value.split(':').map(Number),p=C.shop.items[ci].products[pi],t={...p,offType:qv('type').value,offVal:qv('val').value,offLabel:qv('label').value,offFrom:'',offTo:''};const np=offerPrice(t);$('[data-qopv]',main).innerHTML=`<span class="pr-sale"><s>${money(basePrice(p))}</s><b>${money(np)}</b></span> <span class="pill" style="--s:#e11d2a">${esc(offerBadge(t))}</span>`};
    ['prod','type','val','label'].forEach(k=>qv(k).oninput=qv(k).onchange=pv);pv();
    $('[data-qo-go]',main).onclick=()=>{const [ci,pi]=qv('prod').value.split(':').map(Number),p=C.shop.items[ci].products[pi],ty=qv('type').value,v=qv('val').value.trim();if(ty!=='half'&&!(num(v)>0))return toast('Enter an offer value.');
      Object.assign(p,{offType:ty,offVal:v,offLabel:qv('label').value.trim(),offFrom:qv('from').value,offTo:qv('to').value});this.structural('offer',`Put ${p.name} on special (${offerBadge(p)})`);this.refreshBadges();this.offersTab(main)};
    $('[data-cs-go]',main).onclick=()=>{const c=C.shop.items.find(x=>x.id===$('[data-cs="cat"]',main).value),pct=Math.max(1,Math.min(90,+$('[data-cs="pct"]',main).value||0));let n=0;(c.products||[]).forEach(p=>{if(basePrice(p)>0){Object.assign(p,{offType:'percent',offVal:String(pct),offLabel:'',offFrom:todayIso(),offTo:$('[data-cs="to"]',main).value});n++}});this.structural('offer',`Started ${pct}% off sale on ${c.title} (${n} products)`);toast(`${n} products on sale`);this.refreshBadges();this.offersTab(main)};
    $('[data-cs-end]',main).onclick=()=>{const c=C.shop.items.find(x=>x.id===$('[data-cs="cat"]',main).value);if(!cfx(`End all offers in ${c.title}?`))return;let n=0;(c.products||[]).forEach(p=>{if(p.offType){p.offType='';n++}});this.structural('offer',`Ended ${n} offers in ${c.title}`);this.refreshBadges();this.offersTab(main)};
    $$('[data-oft]',main).forEach(b=>b.onclick=()=>{st.tab=b.dataset.oft;this.offersTab(main)});
    $$('[data-ofe]',main).forEach(b=>b.onclick=()=>{const [ci,pi]=b.dataset.ofe.split(':').map(Number);this.editProduct(ci,pi,false,()=>{this.refreshBadges();this.offersTab(main)})});
    $$('[data-ofx]',main).forEach(b=>b.onclick=()=>{const [ci,pi]=b.dataset.ofx.split(':').map(Number),p=C.shop.items[ci].products[pi];p.offType='';this.structural('offer',`Ended offer on ${p.name}`);this.refreshBadges();this.offersTab(main)});
    this.countUp(main,true);
  },
  /* ================= ACTIVITY ================= */
  activityTab(main){
    const all=Activity.list(),f=FILTERS[this.actFilter]?FILTERS[this.actFilter][1]:null,q=this.actQuery.toLowerCase(),sod=+new Date(new Date().setHours(0,0,0,0));
    const list=all.filter(e=>(!f||f.includes(e.type))&&(!q||(e.msg+' '+e.who).toLowerCase().includes(q)));
    const tc={};all.filter(e=>e.t>=sod-6*864e5).forEach(e=>{const T=TYPES[e.type]||TYPES.edit;tc[T.l]=(tc[T.l]||[0,T.c]);tc[T.l][0]++});
    const days=[];for(let i=13;i>=0;i--){const a=sod-i*864e5;days.push({d:new Date(a),n:all.filter(e=>e.t>=a&&e.t<a+864e5).length})}const mx=Math.max(1,...days.map(d=>d.n));
    main.innerHTML=`<div class="dash"><div class="dash-top"><div><h3>Activity log</h3><p class="hint">Every order update, payment, product change, offer, finance entry, save and sign-in${FB.on?' — shared with all staff in live mode':' in this browser'}.</p></div><div class="sa-btns"><button class="adm-btn sm" data-csv>${icon('download')} CSV</button><button class="adm-btn sm danger" data-clear>${icon('trash')} Clear</button></div></div>
     <div class="dks">${this.kc('activity',all.filter(e=>e.t>=sod).length,'Today','#0ea5e9')}${this.kc('calendar',all.filter(e=>e.t>=sod-6*864e5).length,'Last 7 days','#7c3aed')}${this.kc('kanban',all.filter(e=>['status','payment','order'].includes(e.type)).length,'Order updates','#f97316')}${this.kc('box',all.filter(e=>['product','offer'].includes(e.type)).length,'Catalogue changes','#2563eb')}</div>
     <div class="dgrid"><div class="dc span2"><div class="dc-h"><b>${icon('chart')} Last 14 days</b></div><div class="heat">${days.map(d=>`<div title="${d.d.toLocaleDateString('en-AU',{weekday:'short',day:'numeric',month:'short'})}: ${d.n}"><i style="height:${Math.max(4,d.n/mx*100)}%"></i><small>${d.d.toLocaleDateString('en-AU',{weekday:'narrow'})}</small></div>`).join('')}</div></div>
      <div class="dc"><div class="dc-h"><b>${icon('layers')} By type (7 days)</b></div>${Object.keys(tc).length?this.donut(Object.entries(tc).sort((a,b)=>b[1][0]-a[1][0]).slice(0,8).map(([l,[n,c]])=>[l,n,c]),0,'actions'):this.noData('No activity in the last 7 days.')}</div></div>
     <div class="dc"><div class="act-filter">${Object.entries(FILTERS).map(([k,v])=>`<button type="button" data-f="${k}" class="${k===this.actFilter?'on':''}">${icon(v[2]||'activity')} ${esc(v[0])}</button>`).join('')}</div>
     <div class="ft"><input type="search" placeholder="Search activity…" value="${esc(this.actQuery)}" data-aq></div>
     ${this.actHTML(list.slice(0,300),true)}</div></div>`;
    $$('[data-f]',main).forEach(b=>b.onclick=()=>{this.actFilter=b.dataset.f;this.activityTab(main)});
    const inp=$('[data-aq]',main);inp.oninput=()=>{this.actQuery=inp.value;clearTimeout(this._aq);this._aq=setTimeout(()=>{this.activityTab(main);const i=$('[data-aq]',main);i.focus();i.setSelectionRange(i.value.length,i.value.length)},250)};
    $('[data-csv]',main).onclick=()=>{dl(new Blob([Activity.csv()],{type:'text/csv'}),'website-activity-'+todayIso()+'.csv');Activity.add('export','Exported the activity log')};
    $('[data-clear]',main).onclick=()=>{if(!confirm('Clear the activity log in this browser?'))return;Activity.clear();Activity.add('settings','Cleared the activity log')};
    this.bindDonuts(main,true,()=>{});this.countUp(main,true);
  },
  /* ================= PAPERWORK ================= */
  DOCT:{
   receipt:{l:'Receipt / tax invoice',ic:'check',c:'#16a34a',pre:'RC',k:'items',to:'Customer',d:'Proof of purchase with GST'},
   invoice:{l:'Invoice',ic:'card',c:'#2563eb',pre:'INV',k:'items',to:'Bill to',d:'Ask for payment by a due date'},
   quote:{l:'Quote',ic:'tag',c:'#7c3aed',pre:'QT',k:'items',to:'Prepared for',d:'Prices for a customer to approve'},
   credit:{l:'Refund / credit note',ic:'rotate',c:'#dc2626',pre:'CR',k:'items',to:'Customer',d:'Record a refund or store credit'},
   po:{l:'Purchase order',ic:'truck',c:'#0d9488',pre:'PO',k:'items',to:'Supplier',d:'Order stock from a supplier'},
   docket:{l:'Delivery docket / packing slip',ic:'box',c:'#b45309',pre:'DD',k:'items',to:'Deliver to',d:'Goods list with signature line'},
   memo:{l:'Memo',ic:'note',c:'#475569',pre:'MEMO',k:'memo',d:'Internal note for staff'},
   letter:{l:'Letter',ic:'mail',c:'#0ea5e9',pre:'LTR',k:'letter',to:'Recipient',d:'Business letter on letterhead'},
   notice:{l:'Shop notice / sign',ic:'megaphone',c:'#e11d2a',pre:'SIGN',k:'notice',d:'A4 sign for the door or counter'},
   labels:{l:'Price labels',ic:'tag',c:'#f59e0b',pre:'LBL',k:'labels',d:'Sheet of shelf price tags'},
   voucher:{l:'Gift voucher',ic:'gift',c:'#db2777',pre:'GV',k:'voucher',d:'Printable gift voucher'},
   cashup:{l:'End-of-day cash-up',ic:'wallet',c:'#0f766e',pre:'EOD',k:'cashup',d:'Daily takings & till count'}
  },
  dSt:{q:'',type:''},
  docList(){return ls.json('fsn_docs',[])},
  docSaveList(l){ls.set('fsn_docs',JSON.stringify(l.slice(0,400)))},
  docNo(type){const T=this.DOCT[type],k='fsn_docno_'+type,n=(+ls.get(k,'0')||0)+1;ls.set(k,String(n));return T.pre+'-'+String(n).padStart(4,'0')},
  biz(){return {name:C.brand.name,legal:(C.docs&&C.docs.legal)||C.brand.name,abn:(C.docs&&C.docs.abn)||'',address:C.contact.address,phone:C.contact.phone,email:C.contact.email,web:'firestationnewsagency.com.au',footer:(C.docs&&C.docs.footer)||'Thank you for shopping with us!',terms:(C.docs&&C.docs.terms)||'',bank:SS().bankDetails||''}},
  newDoc(type,order){const T=this.DOCT[type],t=todayIso(),add=n=>{const d=new Date(t+'T12:00:00');d.setDate(d.getDate()+n);return d.toISOString().slice(0,10)};
    const d={id:'D'+Date.now().toString(36),type,no:'',date:t,to:{name:'',company:'',address:'',email:'',phone:''},items:[],notes:'',ref:'',created:Date.now()};
    if(T.k==='items'){d.items=[{d:'',q:1,p:''}];if(type==='invoice')d.due=add(14);if(type==='quote')d.due=add(30);if(type==='po')d.due=add(7);if(type==='receipt'){d.pay='Card (EFTPOS)';d.paid=true}}
    if(type==='memo')Object.assign(d,{mto:'All staff',mfrom:Profile.get().name,cc:'',subject:'',body:'',priority:'Normal'});
    if(type==='letter')Object.assign(d,{subject:'',body:'Dear ,\n\n\n\nKind regards,',sign:Profile.get().name,title:Profile.get().role});
    if(type==='notice')Object.assign(d,{head:'BACK IN 5 MINUTES',msg:'Sorry for the wait — we’ll be right back.',small:'',color:'#e11d2a',art:'clock'});
    if(type==='labels'){Object.assign(d,{src:'offers',cat:'',size:'21'});d.labels=this.labelItems(d).map(x=>this.labFrom(x))}
    if(type==='voucher')Object.assign(d,{amount:'25',vto:'',vfrom:'',msg:'Happy birthday!',code:Math.random().toString(36).slice(2,8).toUpperCase(),due:add(365)});
    if(type==='cashup')Object.assign(d,{float:'200',cash:'',eftpos:'',lotto:'',payouts:'',other:'',bank:'',counted:''});
    if(order){d.ref=order.id;d.to={name:order.customer.name,company:'',address:order.fulfilment.type==='delivery'?order.fulfilment.address:'',email:order.customer.email||'',phone:order.customer.phone||''};d.items=order.items.map(i=>({d:i.name,q:i.qty,p:String(i.price)}));if(order.delivery)d.items.push({d:'Delivery',q:1,p:String(order.delivery)});d.pay=this.PML[order.payment.method]||order.payment.method;d.paid=order.payment.status==='paid'}
    return d},
  docTotals(d){const sub=(d.items||[]).reduce((n,i)=>n+(+i.q||0)*num(i.p),0);return {sub,gst:sub/11,total:sub}},
  docsTab(main){const st=this.dSt,L=this.docList(),q=st.q.toLowerCase();
    const H=L.filter(d=>(!st.type||d.type===st.type)&&(!q||(d.no+' '+(d.to&&d.to.name||'')+' '+(d.subject||d.head||'')+' '+this.DOCT[d.type].l).toLowerCase().includes(q)));
    const sod=+new Date(new Date().setHours(0,0,0,0));
    main.innerHTML=`<div class="dash"><div class="dash-top"><div><h3>Paperwork</h3><p class="hint">Create receipts, invoices, quotes, memos, letters, signs, price labels, gift vouchers and daily cash-ups. Print them or save as PDF.</p></div><button type="button" class="adm-btn sm" data-biz>${icon('settings')} Business details</button></div>
     <div class="dks">${this.kc('note',L.length,'Documents','#475569')}${this.kc('calendar',L.filter(d=>d.created>=sod).length,'Made today','#2563eb')}${this.kc('check',L.filter(d=>d.type==='receipt').length,'Receipts','#16a34a')}${this.kc('card',L.filter(d=>d.type==='invoice').length,'Invoices','#7c3aed')}</div>
     <div class="dc"><div class="dc-h"><b>${icon('plus')} Create new</b><small>Tap a type to start</small></div><div class="pw-grid">${Object.entries(this.DOCT).map(([k,T],i)=>`<button type="button" class="pw-t" data-nd="${k}" style="--c:${T.c};animation-delay:${i*25}ms"><span class="pw-ic">${icon(T.ic)}<i></i></span><b>${esc(T.l)}</b><small>${esc(T.d)}</small></button>`).join('')}</div></div>
     <div class="dc"><div class="dc-h"><b>${icon('activity')} Saved documents</b><small>${L.length} in this browser</small></div>
      <div class="ft"><input type="search" data-dq placeholder="Search number, name or subject…" value="${esc(st.q)}"><select data-dt><option value="">All types</option>${Object.entries(this.DOCT).map(([k,T])=>`<option value="${k}" ${k===st.type?'selected':''}>${esc(T.l)}</option>`).join('')}</select></div>
      ${H.length?`<div class="dt-wrap"><table class="dt"><thead><tr><th>Type</th><th>Number</th><th>Date</th><th>For / subject</th><th class="r">Total</th><th></th></tr></thead><tbody>${H.slice(0,100).map(d=>{const T=this.DOCT[d.type];return `<tr class="clk" data-od="${esc(d.id)}"><td><span class="pill" style="--s:${T.c}">${esc(T.l)}</span></td><td><b>${esc(d.no)}</b></td><td>${esc(d.date||'')}</td><td>${esc((d.to&&d.to.name)||d.subject||d.head||d.mto||'—')}</td><td class="r">${T.k==='items'?money(this.docTotals(d).total):T.k==='voucher'?money(num(d.amount)):''}</td><td class="r"><button type="button" class="ib" data-pd="${esc(d.id)}" title="Print">${icon('printer')}</button><button type="button" class="ib" data-cd="${esc(d.id)}" title="Duplicate">${icon('copy')}</button><button type="button" class="ib del" data-xd="${esc(d.id)}" title="Delete">${icon('trash')}</button></td></tr>`}).join('')}</tbody></table></div>`:this.noData(L.length?'Nothing matches.':'No documents yet — create one above.')}</div></div>`;
    $$('[data-nd]',main).forEach(b=>b.onclick=()=>{if(b.dataset.nd==='cashup')return this.go('till');this.docEdit(this.newDoc(b.dataset.nd))});
    const find=id=>this.docList().find(d=>d.id===id);
    $$('[data-od]',main).forEach(r=>r.onclick=e=>{if(e.target.closest('button'))return;this.docEdit(find(r.dataset.od))});
    $$('[data-pd]',main).forEach(b=>b.onclick=()=>this.docPrint(find(b.dataset.pd)));
    $$('[data-cd]',main).forEach(b=>b.onclick=()=>{const o=find(b.dataset.cd),n={...JSON.parse(JSON.stringify(o)),id:'D'+Date.now().toString(36),no:'',date:todayIso(),created:Date.now()};this.docEdit(n)});
    $$('[data-xd]',main).forEach(b=>b.onclick=()=>{const o=find(b.dataset.xd);if(!cfx(`Delete ${o.no}?`))return;this.docSaveList(this.docList().filter(d=>d.id!==o.id));Activity.add('doc',`Deleted ${this.DOCT[o.type].l} ${o.no}`);this.savedPop(`Deleted ${o.no}`);this.docsTab(main)});
    const dq=$('[data-dq]',main);dq.oninput=()=>{st.q=dq.value;clearTimeout(this._dq2);this._dq2=setTimeout(()=>{this.docsTab(main);const i=$('[data-dq]',main);i.focus();i.setSelectionRange(i.value.length,i.value.length)},220)};
    $('[data-dt]',main).onchange=e=>{st.type=e.target.value;this.docsTab(main)};
    $('[data-biz]',main).onclick=()=>{C.docs=C.docs||{};this.modal('Business details for paperwork',box=>{[F('docs.legal','Business / legal name'),F('docs.abn','ABN (shown on tax invoices)'),F('docs.footer','Footer message'),F('docs.terms','Payment terms (invoices)','textarea')].forEach(f=>box.appendChild(this.field(f,C)));box.insertAdjacentHTML('beforeend',`<p class="hint">Address, phone and email come from Site settings → Contact. Bank details come from Shop settings.</p>`)})};
    this.countUp(main,true);
  },
  docEdit(d){const main=$('.adm-main',this.root),T=this.DOCT[d.type];if(!d.no)d.no=this.docNo(d.type);this._doc=d;
    const inp=(k,l,t='text',o='')=>`<div class="adm-f"><label>${l}</label>${t==='textarea'?`<textarea data-k="${k}" ${o}>${escRaw(getP(d,k)??'')}</textarea>`:`<input type="${t}" data-k="${k}" value="${escRaw(getP(d,k)??'')}" ${o}>`}</div>`;
    const sel=(k,l,opts)=>`<div class="adm-f"><label>${l}</label><select data-k="${k}">${opts.map(o=>`<option ${o===getP(d,k)?'selected':''}>${esc(o)}</option>`).join('')}</select></div>`;
    let form=`<div class="adm-grid2">${inp('no','Number')}${inp('date','Date','date')}`;
    if(['invoice','quote','po','voucher'].includes(d.type))form+=inp('due',d.type==='invoice'?'Due date':d.type==='quote'?'Valid until':d.type==='po'?'Delivery by':'Expires','date');
    if(T.k==='items')form+=inp('ref','Reference (e.g. order number)');
    if(d.type==='receipt')form+=sel('pay','Paid by',[...new Set(['Cash','Card (EFTPOS)','Pay in store','PayPal / card','Bank transfer','Gift voucher','Other',d.pay].filter(Boolean))])+`<div class="adm-f"><label class="adm-tog"><input type="checkbox" data-b="paid" ${d.paid?'checked':''}> Marked as PAID</label></div>`;
    form+='</div>';
    if(T.k==='items')form=this.importBox(d)+form;
    if(T.to&&T.k!=='letter')form+=`<fieldset class="adm-group"><legend>${T.to}</legend><div class="adm-grid2">${inp('to.name','Name')}${inp('to.company','Company')}${inp('to.phone','Phone')}${inp('to.email','Email','email')}<div style="grid-column:1/-1">${inp('to.address','Address','textarea','rows="2"')}</div></div></fieldset>`;
    if(T.k==='items'){const prods=[];C.shop.items.forEach(c=>(c.products||[]).forEach(p=>{if(basePrice(p)>0)prods.push(p)}));
      form+=`<fieldset class="adm-group"><legend>Items</legend><div class="pw-items" data-items></div><div class="pw-add"><input list="pw-prods" placeholder="Add a product from your shop…" data-addp2><datalist id="pw-prods">${prods.map(p=>`<option value="${esc(p.name)}">${esc(money(priceOf(p)))}</option>`).join('')}</datalist><button type="button" class="adm-btn sm" data-addrow>${icon('plus')} Blank line</button></div><div class="pw-tot" data-tot></div></fieldset>${inp('notes','Notes','textarea','rows="3"')}`}
    if(d.type==='memo')form+=`<div class="adm-grid2">${inp('mto','To')}${inp('mfrom','From')}${inp('cc','CC')}${sel('priority','Priority',['Normal','Important','Urgent'])}</div>${inp('subject','Subject')}${inp('body','Message','textarea','rows="10"')}`;
    if(d.type==='letter')form+=`<fieldset class="adm-group"><legend>Recipient</legend><div class="adm-grid2">${inp('to.name','Name')}${inp('to.company','Company')}<div style="grid-column:1/-1">${inp('to.address','Address','textarea','rows="2"')}</div></div></fieldset>${inp('subject','Subject')}${inp('body','Letter','textarea','rows="12"')}<div class="adm-grid2">${inp('sign','Signed by')}${inp('title','Title')}</div>`;
    if(d.type==='notice')form+=`<div class="pw-presets">${[['BACK IN 5 MINUTES','Sorry for the wait — we’ll be right back.','clock','#e11d2a'],['CLOSED TODAY','We’re closed for the public holiday. See you tomorrow!','calendar','#475569'],['CARD ONLY','Sorry — no cash today. Card & phone payments welcome.','card','#2563eb'],['NEW STOCK','Fresh arrivals just landed — come and have a look!','giftbox','#7c3aed'],['18+ ONLY','We ID anyone who looks under 25.','info','#111827'],['LOTTO JACKPOT','Big draw this week — get your ticket in store!','ticket','#16a34a']].map(([h,m,a,c])=>`<button type="button" class="adm-btn sm" data-pre='${esc(JSON.stringify({head:h,msg:m,art:a,color:c}))}'>${esc(h)}</button>`).join('')}</div>${inp('head','Headline')}${inp('msg','Message','textarea','rows="3"')}${inp('small','Small print (optional)')}<div class="adm-grid2"><div class="adm-f"><label>Colour</label><input type="color" data-k="color" value="${esc(d.color)}"></div><div class="adm-f" data-artf></div></div>`;
    if(d.type==='labels'){this.labList(d);form+=`<div class="adm-grid2"><div class="adm-f"><label>Labels per page</label><select data-k="size"><option value="21" ${d.size==='21'?'selected':''}>21 small (3 × 7)</option><option value="8" ${d.size==='8'?'selected':''}>8 large (2 × 4)</option><option value="4" ${d.size==='4'?'selected':''}>4 extra large (2 × 2)</option></select></div><div class="adm-f"><label>&nbsp;</label><p class="hint" data-lc style="margin:10px 0 0"></p></div></div>
      <fieldset class="adm-group"><legend>Your labels</legend><div data-labs></div><div class="pw-add"><button type="button" class="adm-btn sm pri" data-lnew>${icon('plus')} New label</button><button type="button" class="adm-btn sm danger" data-lclr>${icon('trash')} Clear all</button></div></fieldset>
      <fieldset class="adm-group"><legend>Add from your shop</legend><div class="adm-grid2"><div class="adm-f"><label>Which products</label><select data-k="src"><option value="offers" ${d.src==='offers'?'selected':''}>Products on special</option><option value="cat" ${d.src==='cat'?'selected':''}>One category</option><option value="all" ${d.src==='all'?'selected':''}>All priced products</option></select></div><div class="adm-f"><label>Category</label><select data-k="cat">${C.shop.items.map(c=>`<option value="${esc(c.id)}" ${c.id===d.cat?'selected':''}>${esc(c.title)}</option>`).join('')}</select></div></div><div class="pw-add"><button type="button" class="adm-btn sm" data-limp>${icon('download')} Add these products</button><input list="pw-lprods" placeholder="…or add one product by name" data-lone><datalist id="pw-lprods">${C.shop.items.flatMap(c=>(c.products||[]).filter(p=>basePrice(p)>0).map(p=>`<option value="${esc(p.name)}">`)).join('')}</datalist></div></fieldset>`}
    if(d.type==='voucher')form+=`<div class="adm-grid2">${inp('amount','Amount ($)','number','min="1" step="1"')}${inp('code','Voucher code')}${inp('vto','To')}${inp('vfrom','From')}</div>${inp('msg','Message')}`;
    if(d.type==='cashup')form+=`<p class="hint">Online orders for this date are added automatically. Fill in the till amounts.</p><div class="adm-grid2">${inp('float','Opening float ($)','number','step="0.05"')}${inp('cash','Cash sales ($)','number','step="0.05"')}${inp('eftpos','EFTPOS / card sales ($)','number','step="0.05"')}${inp('lotto','Lotto & scratchie sales ($)','number','step="0.05"')}${inp('other','Other income ($)','number','step="0.05"')}${inp('payouts','Paid out / refunds ($)','number','step="0.05"')}${inp('bank','Banked ($)','number','step="0.05"')}${inp('counted','Cash counted in till ($)','number','step="0.05"')}</div>${inp('notes','Notes','textarea','rows="3"')}`;
    main.innerHTML=`<div class="pw-ed"><div class="pw-top"><button type="button" class="sa-back" data-back2>${icon('left')} Paperwork</button><span class="pill" style="--s:${T.c}">${esc(T.l)}</span><div class="sa-btns"><button type="button" class="adm-btn sm" data-dlh>${icon('download')} Download</button><button type="button" class="adm-btn sm" data-sv>${icon('save')} Save</button><button type="button" class="adm-btn pri" data-pr>${icon('printer')} Print / PDF</button></div></div>
     <div class="pw-cols"><div class="pw-form">${form}</div><div class="pw-prev"><div class="pw-paper"><iframe title="Preview" data-pv></iframe></div><small>Live preview · A4</small></div></div></div>`;
    const pv=$('[data-pv]',main),paper=$('.pw-paper',main);
    const fit=()=>{const w=paper.clientWidth;pv.style.transform=`scale(${w/794})`;paper.style.height=(1123*w/794)+'px'};fit();this._pwr&&removeEventListener('resize',this._pwr);this._pwr=fit;addEventListener('resize',fit);
    const draw=()=>{pv.srcdoc=this.docHTML(d)};
    const itemsUI=()=>{const box=$('[data-items]',main);if(!box)return;box.innerHTML=`<div class="pw-ir pw-ih"><span>Description</span><span>Qty</span><span>Price</span><span>Total</span><span></span></div>`+d.items.map((it,i)=>`<div class="pw-ir"><input data-i="${i}" data-f="d" value="${esc(it.d)}" placeholder="Item description"><input data-i="${i}" data-f="q" type="number" min="0" step="1" value="${esc(it.q)}"><input data-i="${i}" data-f="p" value="${esc(it.p)}" placeholder="0.00"><b>${money((+it.q||0)*num(it.p))}</b><button type="button" class="ib del" data-rm="${i}" title="Remove">${icon('x')}</button></div>`).join('');
      $$('input[data-i]',box).forEach(x=>x.oninput=()=>{d.items[+x.dataset.i][x.dataset.f]=x.value;x.closest('.pw-ir').querySelector('b').textContent=money((+d.items[+x.dataset.i].q||0)*num(d.items[+x.dataset.i].p));tot();sched()});
      $$('[data-rm]',box).forEach(b=>b.onclick=()=>{d.items.splice(+b.dataset.rm,1);itemsUI();tot();draw()});tot()};
    const tot=()=>{const t=$('[data-tot]',main);if(!t)return;const s=this.docTotals(d);t.innerHTML=`<span>GST included <b>${money(s.gst)}</b></span><span class="big">Total <b>${money(s.total)}</b></span>`};
    let tmr;const sched=()=>{clearTimeout(tmr);tmr=setTimeout(draw,180)};
    $$('[data-k]',main).forEach(x=>x.oninput=x.onchange=()=>{setP(d,x.dataset.k,x.value);if(x.dataset.k==='src'||x.dataset.k==='cat'||x.dataset.k==='size')lc();sched()});
    $$('[data-b]',main).forEach(x=>x.onchange=()=>{d[x.dataset.b]=x.checked;sched()});
    $$('[data-pre]',main).forEach(b=>b.onclick=()=>{Object.assign(d,JSON.parse(b.dataset.pre));['head','msg'].forEach(k=>{const e=$(`[data-k="${k}"]`,main);e.value=d[k]});$('[data-k="color"]',main).value=d.color;artF();draw()});
    const artF=()=>{const f=$('[data-artf]',main);if(f){f.innerHTML='';f.appendChild(this.field(F('art','Picture','art'),new Proxy(d,{set:(o,k,v)=>{o[k]=v;sched();return true}})))}};artF();
    const lc=()=>{const e=$('[data-lc]',main);if(e){const n=this.labList(d).length,per=+d.size||21;e.textContent=`${n} label${n===1?'':'s'} · ${Math.max(1,Math.ceil(n/per))} page${Math.ceil(n/per)>1?'s':''}`}};
    const labsUI=()=>{const box=$('[data-labs]',main);if(!box)return;const L=d.labels;box.innerHTML=L.length?L.map((l,i)=>`<div class="lab-r"><span class="lab-no">${i+1}</span><div class="lab-f"><input type="text" data-li="${i}" data-lf="name" value="${esc(l.name)}" placeholder="Product name"><div class="lab-g"><label>Price<input type="text" data-li="${i}" data-lf="price" value="${esc(l.price)}" placeholder="2.50" inputmode="decimal"></label><label>Was<input type="text" data-li="${i}" data-lf="was" value="${esc(l.was)}" placeholder="optional" inputmode="decimal"></label><label>Badge<input type="text" data-li="${i}" data-lf="badge" value="${esc(l.badge)}" placeholder="e.g. SALE"></label><label>Small text<input type="text" data-li="${i}" data-lf="sub" value="${esc(l.sub)}" placeholder="e.g. per pack"></label><label>Copies<input data-li="${i}" data-lf="n" type="number" min="1" max="200" value="${esc(l.n||1)}"></label></div></div><div class="lab-a"><button type="button" class="ib" data-lup="${i}" title="Move up" ${i?'':'disabled'}>${icon('up')}</button><button type="button" class="ib" data-ldn="${i}" title="Move down" ${i<L.length-1?'':'disabled'}>${icon('down')}</button><button type="button" class="ib" data-ldup="${i}" title="Duplicate">${icon('copy')}</button><button type="button" class="ib del" data-ldel="${i}" title="Delete">${icon('trash')}</button></div></div>`).join(''):`<p class="hint">No labels yet — tap “New label” or add products from your shop below.</p>`;
      $$('[data-li]',box).forEach(x=>x.oninput=()=>{L[+x.dataset.li][x.dataset.lf]=x.value;lc();sched()});
      const mv=(i,j)=>{[L[i],L[j]]=[L[j],L[i]];labsUI();draw()};
      $$('[data-lup]',box).forEach(b=>b.onclick=()=>mv(+b.dataset.lup,+b.dataset.lup-1));$$('[data-ldn]',box).forEach(b=>b.onclick=()=>mv(+b.dataset.ldn,+b.dataset.ldn+1));
      $$('[data-ldup]',box).forEach(b=>b.onclick=()=>{const i=+b.dataset.ldup;L.splice(i+1,0,{...L[i]});labsUI();lc();draw()});
      $$('[data-ldel]',box).forEach(b=>b.onclick=()=>{L.splice(+b.dataset.ldel,1);labsUI();lc();draw()});lc()};
    if(d.type==='labels'){labsUI();
      $('[data-lnew]',main).onclick=()=>{d.labels.push({name:'',price:'',was:'',badge:'',sub:'',n:1});labsUI();draw();const a=$$('[data-lf=name]',main);a[a.length-1].focus()};
      $('[data-lclr]',main).onclick=()=>{if(d.labels.length&&!confirm('Remove all labels?'))return;d.labels=[];labsUI();draw()};
      $('[data-limp]',main).onclick=()=>{const add=this.labelItems(d).map(x=>this.labFrom(x));d.labels.push(...add);labsUI();draw();this.savedPop(`Added ${add.length} label${add.length===1?'':'s'}`)};
      const one=$('[data-lone]',main);one.onchange=()=>{let hit=null;C.shop.items.forEach(c=>(c.products||[]).forEach(p=>{if(p.name===one.value)hit=[c,p]}));if(hit){d.labels.push(this.labFrom(hit));one.value='';labsUI();draw()}}}
    const ap=$('[data-addp2]',main);if(ap)ap.onchange=()=>{let hit=null;C.shop.items.forEach(c=>(c.products||[]).forEach(p=>{if(p.name===ap.value)hit=p}));if(hit){const e=d.items.length===1&&!d.items[0].d&&!num(d.items[0].p);if(e)d.items=[];d.items.push({d:hit.name,q:1,p:String(priceOf(hit))});ap.value='';itemsUI();draw()}};
    const ar=$('[data-addrow]',main);if(ar)ar.onclick=()=>{d.items.push({d:'',q:1,p:''});itemsUI();const l=$$('input[data-f=d]',main);l[l.length-1].focus()};
    itemsUI();draw();
    $$('[data-k="to.address"]',main).forEach(e=>AddrAC.attach(e,{single:true}));
    this.bindImport(main,d,()=>{const y=main.scrollTop;this.docEdit(d);main.scrollTop=y;});
    const save=(quiet)=>{const L=this.docList(),i=L.findIndex(x=>x.id===d.id);d.updated=Date.now();if(i>-1)L[i]=d;else L.unshift(d);this.docSaveList(L);if(!quiet){Activity.add('doc',`${i>-1?'Updated':'Created'} ${T.l} ${d.no}`);this.savedPop(`${T.l} ${d.no}`)}};
    $('[data-sv]',main).onclick=()=>save();
    $('[data-pr]',main).onclick=()=>{save(true);Activity.add('doc',`Printed ${T.l} ${d.no}`);this.docPrint(d)};
    $('[data-dlh]',main).onclick=()=>{save(true);dl(new Blob([this.docHTML(d)],{type:'text/html'}),`${d.no}.html`);Activity.add('doc',`Downloaded ${T.l} ${d.no}`)};
    $('[data-back2]',main).onclick=()=>{save(true);this.docsTab(main)};
    main.scrollTop=0;
  },
  /* ---------- import from file / saved document ---------- */
  LIBS:{pdf:'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js',pdfw:'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js',tess:'https://cdn.jsdelivr.net/npm/tesseract.js@5.1.1/dist/tesseract.min.js',tessW:'https://cdn.jsdelivr.net/npm/tesseract.js@5.1.1/dist/worker.min.js',tessC:'https://cdn.jsdelivr.net/npm/tesseract.js-core@5.1.1',tessL:'https://cdn.jsdelivr.net/npm/@tesseract.js-data/eng@1.0.0/4.0.0_best_int'},
  loadJS(u){return new Promise((ok,no)=>{if([...document.scripts].some(s=>s.src===u))return ok();const s=document.createElement('script');s.src=u;s.onload=ok;s.onerror=()=>no(new Error('Could not load the file reader — check your internet connection.'));document.head.appendChild(s)})},
  async fileText(file,prog){const n=file.name.toLowerCase(),ty=file.type;
    if(n.endsWith('.html')||n.endsWith('.htm')||ty==='text/html'){const h=await file.text(),m=h.match(/<script type="application\/json" id="fsn-doc">([\s\S]*?)<\/script>/);if(m){try{return {json:JSON.parse(m[1])}}catch(e){}}const dv=document.createElement('div');dv.innerHTML=h.replace(/<(script|style)[\s\S]*?<\/\1>/gi,'').replace(/<\/(tr|p|div|h\d|li|br)>/gi,'\n').replace(/<br\s*\/?>/gi,'\n').replace(/<\/t[dh]>/gi,'   ');return {text:dv.textContent}}
    if(n.endsWith('.csv')||n.endsWith('.txt')||ty.startsWith('text/'))return {text:await file.text(),csv:n.endsWith('.csv')};
    if(n.endsWith('.pdf')||ty==='application/pdf'){prog&&prog('Reading PDF…');await this.loadJS(this.LIBS.pdf);const lib=window.pdfjsLib;lib.GlobalWorkerOptions.workerSrc=this.LIBS.pdfw;
      const pdf=await lib.getDocument({data:new Uint8Array(await file.arrayBuffer())}).promise;let out=[];
      for(let p=1;p<=Math.min(pdf.numPages,10);p++){const pg=await pdf.getPage(p),tc=await pg.getTextContent(),rows={};tc.items.forEach(it=>{if(!it.str.trim())return;const y=Math.round(it.transform[5]/3)*3;(rows[y]=rows[y]||[]).push({x:it.transform[4],s:it.str,w:it.width||0})});
        Object.keys(rows).map(Number).sort((a,b)=>b-a).forEach(y=>{const r=rows[y].sort((a,b)=>a.x-b.x);let line='',lx=null;r.forEach(c=>{if(lx!=null)line+=c.x-lx>14?'   ':(c.x-lx>1.5?' ':'');line+=c.s;lx=c.x+c.w});out.push(line)})}
      const text=out.join('\n');if(text.replace(/\s/g,'').length>20)return {text};prog&&prog('This PDF is a scan — reading the picture…');
      const pg=await pdf.getPage(1),vp=pg.getViewport({scale:2}),cv=document.createElement('canvas');cv.width=vp.width;cv.height=vp.height;await pg.render({canvasContext:cv.getContext('2d'),viewport:vp}).promise;return {text:await this.ocr(cv,prog)}}
    if(ty.startsWith('image/')||/\.(jpe?g|png|webp|heic|gif|bmp)$/.test(n))return {text:await this.ocr(file,prog)};
    throw new Error('Please choose a PDF, a photo, an HTML or a CSV file.')},
  async ocr(src,prog){prog&&prog('Reading the picture… 0%');await this.loadJS(this.LIBS.tess);
    const w=await Tesseract.createWorker('eng',1,{workerPath:this.LIBS.tessW,corePath:this.LIBS.tessC,langPath:this.LIBS.tessL,logger:m=>{if(m.status==='recognizing text'&&prog)prog(`Reading the picture… ${Math.round(m.progress*100)}%`)}});
    try{const r=await w.recognize(src);return r.data.text}finally{await w.terminate()}},
  parseDocText(text,csv){const B=this.biz(),L=String(text||'').split(/\r?\n/).map(s=>s.replace(/\s+$/,'')).filter(s=>s.trim()),out={items:[],to:{}},mny=s=>+(String(s).replace(/[$,\s]/g,''));
    if(csv){const rows=L.map(l=>l.split(/,(?=(?:[^"]*"[^"]*")*[^"]*$)/).map(x=>x.replace(/^"|"$/g,'').trim()));const h=rows[0].map(x=>x.toLowerCase());const di=h.findIndex(x=>/desc|item|product|name/.test(x)),qi=h.findIndex(x=>/qty|quant/.test(x)),pi=h.findIndex(x=>/price|unit|rate|amount|total/.test(x));
      (di>-1?rows.slice(1):rows).forEach(r=>{const d=r[di>-1?di:0];if(!d)return;out.items.push({d,q:qi>-1?(+r[qi]||1):1,p:String(pi>-1?(mny(r[pi])||''):(mny(r[r.length-1])||''))})});return out}
    const all=L.join('\n');
    const no=all.match(/(?:tax\s+invoice|invoice|receipt|order|docket|inv|ref(?:erence)?)\s*(?:no\.?|number|num|#|id)?\s*[:#.]?\s*([A-Z]{0,5}[-\/]?\d[A-Z0-9\-\/]{1,})/i)||all.match(/\b((?:INV|RC|ORD|FS|PO|QT)-?[A-Z0-9]{3,})\b/);if(no)out.ref=no[1];
    const dm=all.match(/\b(\d{1,2})[\/\-.](\d{1,2})[\/\-.](\d{2,4})\b/);if(dm){let [_,a,b,y]=dm;y=y.length===2?'20'+y:y;if(+b<=12)out.date=`${y}-${String(b).padStart(2,'0')}-${String(a).padStart(2,'0')}`}
    else{const dm2=all.match(/\b(\d{1,2}\s+(?:jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\.?\s+\d{4})\b/i);if(dm2){const d=new Date(dm2[1]);if(!isNaN(d))out.date=d.toLocaleDateString('en-CA')}}
    const own=[B.email,B.phone].filter(Boolean).map(s=>s.replace(/\s/g,'').toLowerCase());
    const em=(all.match(/[\w.+-]+@[\w-]+\.[\w.]+/g)||[]).find(e=>!own.includes(e.toLowerCase()));if(em)out.to.email=em;
    const ph=(all.match(/(?:\+?61|\b0)[2-478](?:[\s-]?\d){8}\b/g)||[]).find(p=>!own.includes(p.replace(/\s|-/g,'')));if(ph)out.to.phone=ph.trim();
    const pi=L.findIndex(l=>/^\s*(bill\s*to|deliver(?:y)?\s*to|ship\s*to|sold\s*to|invoice\s*to|customer|prepared\s*for|recipient)\b/i.test(l));
    if(pi>-1){const rest=L[pi].replace(/^\s*(bill\s*to|deliver(?:y)?\s*to|ship\s*to|sold\s*to|invoice\s*to|customer|prepared\s*for|recipient)\s*[:\-]?\s*/i,'').split(/\s{3,}/)[0].trim();const nx=L.slice(pi+1,pi+5).map(s=>s.split(/\s{3,}/)[0].trim()).filter(s=>s&&!/@|^\+?\d[\d\s]{7,}$/.test(s)&&!/^(date|invoice|number|qty|description|item)/i.test(s));
      out.to.name=rest||nx.shift()||'';const addr=nx.filter(s=>/\d|street|st\b|road|rd\b|ave|nsw|vic|qld|wa\b|sa\b|tas|act|nt\b/i.test(s)).slice(0,2);if(addr.length)out.to.address=addr.join('\n')}
    const skip=/\b(sub\s*total|total|gst|tax|balance|amount\s+due|paid|change|cash|eftpos|card|visa|mastercard|amex|discount|rounding|abn|invoice|receipt|date|phone|email|page)\b/i;
    const P='\\$?\\s?(-?\\d[\\d,]*\\.\\d{2})';
    const A=new RegExp(`^(.*?[A-Za-z].*?)\\s+(\\d+(?:\\.\\d+)?)\\s+${P}\\s+${P}\\s*$`),Bx=new RegExp(`^(\\d+)\\s*(?:x|×)?\\s+(.*?[A-Za-z].*?)\\s+${P}(?:\\s+${P})?\\s*$`),Cx=new RegExp(`^(.*?[A-Za-z].*?)\\s+(?:x|×|qty:?)\\s*(\\d+)\\s+${P}\\s*$`,'i'),D=new RegExp(`^(.*?[A-Za-z].*?)\\s+${P}\\s*$`);
    L.forEach(l=>{const s=l.trim();let m;
      if((m=s.match(A))&&!skip.test(m[1]))return out.items.push({d:m[1].trim(),q:+m[2],p:String(mny(m[3]))});
      if((m=s.match(Bx))&&!skip.test(m[2])){const q=+m[1]||1,tot=mny(m[4]||m[3]),u=m[4]?mny(m[3]):tot/q;return out.items.push({d:m[2].trim(),q,p:String(Math.round(u*100)/100)})}
      if((m=s.match(Cx))&&!skip.test(m[1])){const q=+m[2]||1;return out.items.push({d:m[1].trim(),q,p:String(Math.round(mny(m[3])/q*100)/100)})}
      if((m=s.match(D))&&!skip.test(m[1])&&m[1].trim().length>1)return out.items.push({d:m[1].trim().replace(/\s{2,}/g,' '),q:1,p:String(mny(m[2]))})});
    return out},
  importBox(d,refresh){const srcs=this.docList().filter(x=>x.id!==d.id&&['receipt','invoice','quote','po','credit','docket'].includes(x.type)),os=(this._oAll||ls.json(LS_ORDERS,[])).slice(0,40);
    return `<fieldset class="adm-group imp"><legend>${icon('zap')} Fill in automatically</legend>
      <label class="imp-drop" data-drop><input type="file" accept=".pdf,image/*,.html,.htm,.csv,.txt" hidden data-impf><span class="imp-ic">${icon('upload')}</span><b>Upload an invoice or receipt</b><small>PDF, photo, HTML or CSV — we’ll read the customer, number, date and items for you</small></label>
      <div class="imp-or"><span>or copy from</span></div>
      <select data-impsel><option value="">Choose a saved receipt, invoice or online order…</option>${srcs.length?`<optgroup label="Saved paperwork">${srcs.slice(0,60).map(x=>`<option value="d:${esc(x.id)}">${esc(x.no)} · ${esc(this.DOCT[x.type].l)} · ${esc((x.to&&x.to.name)||'')} · ${money(this.docTotals(x).total)}</option>`).join('')}</optgroup>`:''}${os.length?`<optgroup label="Online orders">${os.map(o=>`<option value="o:${esc(o.id)}">${esc(o.id)} · ${esc(o.customer.name)} · ${money(o.total)}</option>`).join('')}</optgroup>`:''}</select>
      <div class="imp-st" data-impst hidden></div></fieldset>`},
  bindImport(main,d,refresh){const drop=$('[data-drop]',main),fi=$('[data-impf]',main),sel=$('[data-impsel]',main);if(!fi)return;
    const say=(h,cls='')=>{const st=$('[data-impst]',main);if(!st)return;st.hidden=false;st.className='imp-st '+cls;st.innerHTML=h};
    const apply=(r,label)=>{const items=(r.items||[]).filter(i=>i.d);if(r.to)Object.keys(r.to).forEach(k=>{if(r.to[k])d.to[k]=r.to[k]});if(r.ref)d.ref=r.ref;if(r.date&&d.type!=='docket')d.date=r.date;if(r.date&&d.type==='docket')d.notes=(d.notes?d.notes+'\n':'')+`From ${label}, dated ${r.date}`;
      if(items.length)d.items=items.map(i=>({d:i.d,q:i.q||1,p:String(i.p||'')}));refresh();
      const f=[r.ref&&'number',d.to.name&&'customer',d.to.address&&'address',items.length&&`${items.length} item${items.length>1?'s':''}`].filter(Boolean);
      say(`${icon('check')} Filled from <b>${esc(label)}</b>${f.length?': '+f.join(', '):''}. Please check everything before printing.`,f.length?'ok':'warn');
      if(!items.length)say(`${icon('info')} Read <b>${esc(label)}</b> but couldn’t find item lines — add them below or try a clearer file.`,'warn');
      Activity.add('doc',`Filled ${this.DOCT[d.type].l} ${d.no} from ${label}`)};
    const go=async file=>{if(!file)return;drop.classList.add('busy');say(`<i class="imp-sp"></i> Reading ${esc(file.name)}…`);
      try{const r=await this.fileText(file,m=>say(`<i class="imp-sp"></i> ${esc(m)}`));if(r.json){const j=r.json;apply({to:j.to||{},ref:j.no,date:j.date,items:j.items||[]},file.name)}else apply(this.parseDocText(r.text,r.csv),file.name)}
      catch(e){say(`${icon('x')} ${esc(e.message||'Could not read that file.')}`,'err')}drop.classList.remove('busy');fi.value=''};
    fi.onchange=()=>go(fi.files[0]);
    ['dragenter','dragover'].forEach(ev=>drop.addEventListener(ev,e=>{e.preventDefault();drop.classList.add('over')}));['dragleave','drop'].forEach(ev=>drop.addEventListener(ev,e=>{e.preventDefault();drop.classList.remove('over')}));
    drop.addEventListener('drop',e=>go(e.dataTransfer.files[0]));
    sel.onchange=()=>{const v=sel.value;if(!v)return;const [k,id]=[v[0],v.slice(2)];if(k==='d'){const x=this.docList().find(y=>y.id===id);apply({to:{...x.to},ref:x.no,date:x.date,items:x.items},x.no)}else{const o=(this._oAll||ls.json(LS_ORDERS,[])).find(y=>y.id===id);const t=this.newDoc(d.type,o);apply({to:t.to,ref:o.id,date:t.date,items:t.items},'order '+o.id)}sel.value=''};
  },
  docPrint(d){const f=document.createElement('iframe');f.style.cssText='position:fixed;right:0;bottom:0;width:0;height:0;border:0';document.body.appendChild(f);f.srcdoc=this.docHTML(d);f.onload=()=>{setTimeout(()=>{try{f.contentWindow.focus();f.contentWindow.print()}catch(e){toast('Printing was blocked by the browser.')}setTimeout(()=>f.remove(),60000)},250)}},
  labFrom([c,p]){return {name:p.name,price:String(priceOf(p)),was:offerOn(p)?String(basePrice(p)):'',badge:offerOn(p)?offerBadge(p):'',sub:c.title,n:1}},
  labList(d){if(!Array.isArray(d.labels))d.labels=this.labelItems(d).map(x=>this.labFrom(x));const L=[];d.labels.forEach(l=>{for(let i=0;i<Math.max(1,Math.min(200,+l.n||1));i++)L.push(l)});return L},
  labelItems(d){const L=[];C.shop.items.forEach(c=>(c.products||[]).forEach(p=>{if(!(basePrice(p)>0))return;if(d.src==='offers'&&!offerOn(p))return;if(d.src==='cat'&&c.id!==d.cat)return;L.push([c,p])}));return L},
  docHTML(d){const T=this.DOCT[d.type],B=this.biz(),col=C.brand.primary||'#d7261e',fd=s=>s?new Date(s+'T12:00:00').toLocaleDateString('en-AU',{day:'numeric',month:'long',year:'numeric'}):'',e=esc,nl=s=>e(s||'').replace(/\n/g,'<br>');
    const logo=logoHTML(C.brand).inner;
    const css=`@page{size:A4;margin:0}*{box-sizing:border-box}html,body{margin:0;background:#fff}body{font:14px/1.5 -apple-system,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;color:#1b1917;-webkit-print-color-adjust:exact;print-color-adjust:exact}
     .pg{width:794px;min-height:1123px;padding:56px 60px 70px;position:relative;margin:0 auto;overflow:hidden}
     .hd{display:flex;justify-content:space-between;align-items:flex-start;gap:24px;padding-bottom:22px;border-bottom:3px solid ${col}}
     .bz{display:flex;gap:14px;align-items:center}.lg{width:64px;height:64px;flex:none}.lg svg,.lg img{width:100%;height:100%;object-fit:contain}
     .bz b{display:block;font-size:20px;letter-spacing:-.01em}.bz small{display:block;color:#6b635b;font-size:11.5px;line-height:1.5}
     .tt{text-align:right}.tt h1{margin:0;font-size:30px;letter-spacing:.04em;text-transform:uppercase;color:${col};line-height:1.05}.tt .no{font-weight:700;margin-top:6px}.tt small{display:block;color:#6b635b}
     .meta{display:flex;justify-content:space-between;gap:30px;margin:26px 0}.box h4{margin:0 0 6px;font-size:10.5px;letter-spacing:.14em;text-transform:uppercase;color:#8a8077}.box p{margin:0}
     .kv{display:grid;grid-template-columns:auto auto;gap:4px 18px;font-size:13px}.kv span{color:#8a8077}.kv b{text-align:right}
     table{width:100%;border-collapse:collapse;margin-top:6px}th{background:${col};color:#fff;text-align:left;font-size:11px;letter-spacing:.08em;text-transform:uppercase;padding:9px 10px}th.r,td.r{text-align:right}td{padding:10px;border-bottom:1px solid #ece6df;vertical-align:top}tr:nth-child(even) td{background:#faf7f3}
     .tot{margin-left:auto;width:290px;margin-top:16px}.tot div{display:flex;justify-content:space-between;padding:6px 10px}.tot .g{font-size:18px;font-weight:800;border-top:2px solid #1b1917;margin-top:4px;padding-top:10px}
     .stamp{position:absolute;top:210px;right:70px;transform:rotate(-14deg);border:4px solid #16a34a;color:#16a34a;font-weight:900;font-size:34px;letter-spacing:.12em;padding:4px 18px;border-radius:10px;opacity:.85}
     .notes{margin-top:26px;padding:14px 16px;background:#faf7f3;border-left:4px solid ${col};border-radius:6px;font-size:13px}
     .ft{position:absolute;left:60px;right:60px;bottom:34px;border-top:1px solid #ece6df;padding-top:12px;display:flex;justify-content:space-between;font-size:11px;color:#8a8077}
     .sig{display:flex;gap:40px;margin-top:60px}.sig div{flex:1;border-top:1.5px solid #1b1917;padding-top:6px;font-size:12px;color:#6b635b}`;
    const head=(title,extra='')=>`<div class="hd"><div class="bz"><span class="lg">${logo}</span><div><b>${e(B.legal)}</b><small>${e(B.address)}<br>${e(B.phone)} · ${e(B.email)}${B.abn?`<br>ABN ${e(B.abn)}`:''}</small></div></div><div class="tt"><h1>${title}</h1><div class="no">${e(d.no)}</div><small>${fd(d.date)}</small>${extra}</div></div>`;
    const foot=`<div class="ft"><span>${e(B.footer)}</span><span>${e(B.web)}</span></div>`;
    const wrap=(body,extraCss='')=>`<!DOCTYPE html><html><head><meta charset="utf-8"><title>${e(d.no)}</title><style>${css}${extraCss}</style><script type="application/json" id="fsn-doc">${JSON.stringify(d).replace(/</g,'\\u003c')}<\/script></head><body>${body}</body></html>`;
    if(T.k==='items'){const t=this.docTotals(d),title={receipt:B.abn?'Tax invoice':'Receipt',invoice:'Invoice',quote:'Quote',credit:'Credit note',po:'Purchase order',docket:'Delivery docket'}[d.type],noPrice=d.type==='docket';
      const kv=[[d.type==='receipt'?'Receipt no.':'Number',d.no],['Date',fd(d.date)],d.due?[d.type==='invoice'?'Due':d.type==='quote'?'Valid until':'Deliver by',fd(d.due)]:null,d.ref?['Reference',d.ref]:null,d.type==='receipt'&&d.pay?['Paid by',d.pay]:null].filter(Boolean);
      const to=d.to||{};
      return wrap(`<div class="pg">${head(title)}${d.type==='receipt'&&d.paid?'<div class="stamp">PAID</div>':''}${d.type==='credit'?'<div class="stamp" style="border-color:#dc2626;color:#dc2626">REFUND</div>':''}
       <div class="meta"><div class="box"><h4>${e(T.to)}</h4><p><b>${e(to.name||'—')}</b>${to.company?'<br>'+e(to.company):''}${to.address?'<br>'+nl(to.address):''}${to.phone?'<br>'+e(to.phone):''}${to.email?'<br>'+e(to.email):''}</p></div><div class="box"><div class="kv">${kv.map(([a,b])=>`<span>${e(a)}</span><b>${e(b)}</b>`).join('')}</div></div></div>
       <table><thead><tr><th style="width:52%">Description</th><th class="r">Qty</th>${noPrice?'<th>Checked</th>':'<th class="r">Unit price</th><th class="r">Amount</th>'}</tr></thead><tbody>${(d.items||[]).filter(i=>i.d||num(i.p)).map(i=>`<tr><td>${e(i.d)}</td><td class="r">${e(i.q)}</td>${noPrice?'<td>☐</td>':`<td class="r">${money(num(i.p))}</td><td class="r">${money((+i.q||0)*num(i.p))}</td>`}</tr>`).join('')||`<tr><td colspan="4" style="color:#aaa">No items</td></tr>`}</tbody></table>
       ${noPrice?`<p style="margin-top:14px"><b>${(d.items||[]).reduce((n,i)=>n+(+i.q||0),0)}</b> items in total</p>`:`<div class="tot"><div><span>Subtotal (incl. GST)</span><b>${money(t.sub)}</b></div><div><span>GST included</span><span>${money(t.gst)}</span></div><div class="g"><span>${d.type==='credit'?'Refund total':'Total'}</span><span>${money(t.total)}</span></div>${d.type==='receipt'&&d.paid?`<div><span>Amount paid</span><b>${money(t.total)}</b></div><div><span>Balance due</span><b>$0.00</b></div>`:''}</div>`}
       ${d.type==='invoice'&&(B.bank||B.terms)?`<div class="notes"><b>How to pay</b><br>${nl(B.bank)}${B.terms?'<br><br>'+nl(B.terms):''}<br>Please use <b>${e(d.no)}</b> as the reference.</div>`:''}
       ${d.notes?`<div class="notes">${nl(d.notes)}</div>`:''}
       ${d.type==='docket'||d.type==='po'?`<div class="sig"><div>${d.type==='docket'?'Received by (name & signature)':'Authorised by'}</div><div>Date</div></div>`:''}${foot}</div>`)}
    if(d.type==='memo'){const pc={Normal:'#475569',Important:'#d97706',Urgent:'#dc2626'}[d.priority]||'#475569';
      return wrap(`<div class="pg">${head('Memo',d.priority!=='Normal'?`<small style="color:${pc};font-weight:800;letter-spacing:.1em">${e(d.priority.toUpperCase())}</small>`:'')}<div class="kv" style="grid-template-columns:90px 1fr;margin:26px 0;font-size:14px"><span>To</span><b style="text-align:left">${e(d.mto)}</b><span>From</span><b style="text-align:left">${e(d.mfrom)}</b>${d.cc?`<span>CC</span><b style="text-align:left">${e(d.cc)}</b>`:''}<span>Date</span><b style="text-align:left">${fd(d.date)}</b><span>Subject</span><b style="text-align:left;font-size:16px">${e(d.subject)}</b></div><hr style="border:0;border-top:2px solid ${col}"><div style="margin-top:20px;font-size:14.5px;line-height:1.7">${nl(d.body)}</div>${foot}</div>`)}
    if(d.type==='letter'){const to=d.to||{};
      return wrap(`<div class="pg">${head('')}<p style="margin-top:34px">${fd(d.date)}</p><p style="margin:18px 0 26px"><b>${e(to.name)}</b>${to.company?'<br>'+e(to.company):''}${to.address?'<br>'+nl(to.address):''}</p>${d.subject?`<p><b>Re: ${e(d.subject)}</b></p>`:''}<div style="font-size:14.5px;line-height:1.75">${nl(d.body)}</div><p style="margin-top:40px"><b>${e(d.sign)}</b><br><span style="color:#6b635b">${e(d.title)}</span><br>${e(B.legal)}</p>${foot}</div>`)}
    if(d.type==='notice'){const c=d.color||col;
      return wrap(`<div class="pg sign" style="padding:0"><div style="position:absolute;inset:0;background:${c}"></div><div style="position:absolute;inset:28px;border:6px solid rgba(255,255,255,.9);border-radius:28px"></div><div style="position:relative;height:1123px;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;padding:90px;color:#fff"><div style="width:260px;height:260px;border-radius:50%;background:#fff;display:grid;place-items:center;margin-bottom:46px;box-shadow:0 20px 50px rgba(0,0,0,.25)">${(ART[d.art]||ART.store).s().replace('<svg','<svg style="width:190px;height:190px"')}</div><h1 style="margin:0;font-size:${(d.head||'').length>14?64:86}px;line-height:1;letter-spacing:.02em;font-weight:900;text-transform:uppercase">${e(d.head)}</h1><p style="font-size:30px;line-height:1.35;margin:28px 0 0;max-width:600px;font-weight:600">${nl(d.msg)}</p>${d.small?`<p style="font-size:18px;opacity:.85;margin-top:24px">${e(d.small)}</p>`:''}<div style="position:absolute;bottom:70px;display:flex;align-items:center;gap:14px;font-weight:800;font-size:20px"><span style="width:54px;height:54px;background:#fff;border-radius:14px;padding:4px">${logo}</span>${e(B.name)}</div></div></div>`,'.pg.sign svg{max-width:100%}')}
    if(d.type==='labels'){const L=this.labList(d),sz=d.size||'21',big=sz!=='21',xl=sz==='4',per=+sz,pages=[];for(let i=0;i<Math.max(1,L.length);i+=per)pages.push(L.slice(i,i+per));
      const lab=l=>`<div class="lb"><div class="lt">${e(l.name)}</div>${l.badge?`<div class="lo">${e(l.badge)}</div>`:''}<div class="lp">${num(l.was)>0?`<s>${money(num(l.was))}</s>`:''}${num(l.price)>0||l.price==='0'?money(num(l.price)):e(l.price||'')}</div><div class="lc">${e(l.sub||'')}</div></div>`;
      return wrap(pages.map(pg=>`<div class="pg lbl">${pg.map(lab).join('')}</div>`).join(''),`.pg.lbl{display:grid;grid-template-columns:repeat(${big?2:3},1fr);grid-auto-rows:${xl?'510px':big?'253px':'144px'};gap:10px;padding:40px;page-break-after:always;align-content:start}
       .lb{border:2px solid #1b1917;border-radius:12px;padding:12px 14px;display:flex;flex-direction:column;position:relative;overflow:hidden}.lb::before{content:"";position:absolute;left:0;top:0;bottom:0;width:8px;background:${col}}
       .lt{font-weight:800;font-size:${xl?38:big?22:14}px;line-height:1.2;padding-left:6px}.lo{display:inline-block;align-self:flex-start;margin:6px 0 0 6px;background:#dc2626;color:#fff;font-weight:900;font-size:${big?14:10}px;padding:2px 8px;border-radius:5px}
       .lp{margin-top:auto;font-size:${xl?120:big?64:34}px;font-weight:900;letter-spacing:-.02em;text-align:right;line-height:1}.lp s{font-size:.38em;color:#8a8077;font-weight:600;margin-right:8px}.lc{font-size:${big?12:9}px;color:#8a8077;text-align:right;text-transform:uppercase;letter-spacing:.08em}`)}
    if(d.type==='voucher'){
      return wrap(`<div class="pg" style="padding:60px"><div style="position:relative;height:420px;border-radius:28px;overflow:hidden;background:linear-gradient(135deg,${col},#7c3aed);color:#fff;padding:44px;box-shadow:0 20px 40px rgba(0,0,0,.15)"><div style="position:absolute;right:-60px;top:-60px;width:260px;height:260px;border-radius:50%;background:rgba(255,255,255,.12)"></div><div style="position:absolute;right:120px;bottom:-90px;width:220px;height:220px;border-radius:50%;background:rgba(255,255,255,.08)"></div>
       <div style="display:flex;align-items:center;gap:14px"><span style="width:60px;height:60px;background:#fff;border-radius:16px;padding:5px">${logo}</span><b style="font-size:20px">${e(B.name)}</b></div>
       <div style="font-size:15px;letter-spacing:.3em;text-transform:uppercase;margin-top:40px;opacity:.85">Gift voucher</div><div style="font-size:110px;font-weight:900;line-height:1;letter-spacing:-.03em">${money(num(d.amount)).replace('.00','')}</div>
       <div style="position:absolute;left:44px;right:44px;bottom:36px;display:flex;justify-content:space-between;align-items:flex-end;font-size:14px"><div>${d.vto?`To <b>${e(d.vto)}</b><br>`:''}${d.vfrom?`From <b>${e(d.vfrom)}</b>`:''}${d.msg?`<div style="margin-top:6px;font-style:italic;opacity:.9">“${e(d.msg)}”</div>`:''}</div><div style="text-align:right">Code<br><b style="font-size:22px;letter-spacing:.15em;background:#fff;color:#1b1917;padding:4px 12px;border-radius:8px;display:inline-block;margin-top:4px">${e(d.code)}</b></div></div></div>
       <div style="margin-top:30px;font-size:12.5px;color:#6b635b;line-height:1.7"><b>Terms:</b> Valid until ${fd(d.due)}. Redeem in store at ${e(B.address)}. Not redeemable for cash. Voucher ${e(d.no)} · issued ${fd(d.date)}.</div>${foot}</div>`)}
    if(d.type==='cashup'){const day=new Date(d.date+'T00:00:00'),a=+day,b=a+864e5,os=(this._oAll||ls.json(LS_ORDERS,[])).filter(o=>o.status!=='cancelled'&&o.date>=a&&o.date<b),onl=os.reduce((n,o)=>n+o.total,0),N=k=>num(d[k]);
      const sales=N('cash')+N('eftpos')+N('lotto')+N('other'),expected=N('float')+N('cash')-N('payouts')-N('bank'),diff=N('counted')-expected;
      const row=(l,v,s)=>`<tr><td>${l}</td><td class="r" style="${s||''}">${typeof v==='number'?money(v):v}</td></tr>`;
      return wrap(`<div class="pg">${head('End of day')}<h2 style="margin:26px 0 6px;font-size:18px">Takings — ${fd(d.date)}</h2>
       <table><thead><tr><th>Sales</th><th class="r">Amount</th></tr></thead><tbody>${row('Cash sales',N('cash'))}${row('EFTPOS / card',N('eftpos'))}${row('Lotto & scratchies',N('lotto'))}${row('Other income',N('other'))}${row('<b>Total in-store sales</b>',`<b>${money(sales)}</b>`)}${row(`Online orders (${os.length})`,onl)}${row('<b>Grand total</b>',`<b>${money(sales+onl)}</b>`)}</tbody></table>
       <h2 style="margin:26px 0 6px;font-size:18px">Till count</h2><table><thead><tr><th>Cash drawer</th><th class="r">Amount</th></tr></thead><tbody>${row('Opening float',N('float'))}${row('+ Cash sales',N('cash'))}${row('− Paid out / refunds',N('payouts'))}${row('− Banked',N('bank'))}${row('<b>Expected in till</b>',`<b>${money(expected)}</b>`)}${row('Counted in till',N('counted'))}${row(`<b>${diff>=0?'Over':'Short'}</b>`,`<b>${money(Math.abs(diff))}</b>`,`color:${Math.abs(diff)<.01?'#16a34a':'#dc2626'}`)}</tbody></table>
       ${d.notes?`<div class="notes">${nl(d.notes)}</div>`:''}<div class="sig"><div>Counted by</div><div>Checked by</div></div>${foot}</div>`)}
    return wrap('<div class="pg"></div>');
  },
  /* ================= TILL & CASH-UP (shift sheet) ================= */
  DEN:[['n100',100,'$100'],['n50',50,'$50'],['n20',20,'$20'],['n10',10,'$10'],['n5',5,'$5'],['c2',2,'$2'],['c1',1,'$1'],['c50',.5,'$0.50'],['c20',.2,'$0.20'],['c10',.1,'$0.10']],
  tSt:{month:'',day:''},
  async cuLoad(){if(FB.on&&FB.user){const qs=await FB.db.collection('cashups').get();return qs.docs.map(d=>d.data())}return ls.json('fsn_cashups',[])},
  async cuSave(cu,del){if(FB.on&&!Role.can('till')){Role.deny('You don\'t have Edit access to the Till.');throw new Error('Cancelled')}if(FB.on&&(del||cu.status==='checked')&&!Role.can('finance')){Role.deny(del?'Deleting shift sheets needs Edit access to Finance.':'Checking shift sheets needs Edit access to Finance.');throw new Error('Cancelled')}if(!await Ask.yes(del?`Delete ${cu.staff}'s shift sheet for ${cu.date}?`:cu.status==='submitted'?`Submit ${cu.staff}'s ${String(cu.shift||'').toLowerCase()} shift sheet?`:cu.status==='checked'?'Mark this shift sheet as checked?':'Save this shift sheet?',[cu.date+' · '+(cu.shift||'')],del?'del':undefined))throw new Error('Cancelled');if(FB.on&&FB.user){const r=FB.db.collection('cashups').doc(cu.id);del?await r.delete():await r.set(cu)}else{let l=ls.json('fsn_cashups',[]);l=l.filter(x=>x.id!==cu.id);if(!del)l.push(cu);ls.set('fsn_cashups',JSON.stringify(l))}},
  cuCalc(cu){const N=v=>num(v),den=cu.den||{},E=cu.eft||{},r2=v=>Math.round(v*100)/100;
    const cash=r2(this.DEN.reduce((n,[k,v])=>n+(+den[k]||0)*v,0));
    const paid=r2((cu.paidOuts||[]).reduce((n,x)=>n+N(x.a),0));
    const eft=r2(N(E.bank)+N(E.prev)-N(E.mail));
    const total1=r2(paid+eft+cash),total2=r2(total1-N(cu.float)),z=N(cu.zsales),bal=r2(total2-z);
    const L=cu.lotto||{},P=cu.epay||{},F=cu.eftpos||{};
    return {cash,paid,eft,total1,total2,z,diff:bal,takings:z||total2,lottoDiff:r2(N(L.tAmt)-N(L.rAmt)),epayDiff:r2(N(P.pAmt)-N(P.rAmt)),eftposDiff:r2(N(F.pAmt)-N(F.rAmt))}},
  cuState(cu){if(cu.status==='draft')return ['Draft','#94a3b8'];const d=this.cuCalc(cu).diff;if(Math.abs(d)<.5)return ['Balanced','#16a34a'];return [d>0?'Extra':'Shortage',Math.abs(d)<=10?'#d97706':'#dc2626']},
  cuTitle(cu){return `${new Date(cu.date+'T12:00:00').toLocaleDateString('en-AU',{weekday:'long'})} ${cu.shift==='Full day'?'full day':cu.shift.toLowerCase()} shift sheet`.toUpperCase()},
  async tillTab(main){main.innerHTML='<div class="ld-sk"><i></i><i></i><i></i></div>';let L=[],O=[];try{[L,O]=await Promise.all([this.cuLoad(),this.loadOrders()])}catch(e){main.innerHTML=`<p class="adm-err">${esc(e.message)}</p>`;return}this._cu=L;this._cuO=O;this.drawTill(main,true)},
  drawTill(main,anim){const st=this.tSt,L=this._cu,t=todayIso();if(!st.month)st.month=t.slice(0,7);if(!st.day)st.day=t;
    const [y,m]=st.month.split('-').map(Number),first=new Date(y,m-1,1),days=new Date(y,m,0).getDate(),inM=L.filter(c=>c.date.startsWith(st.month)&&c.status!=='draft');
    const take=inM.reduce((n,c)=>n+this.cuCalc(c).takings,0),net=inM.reduce((n,c)=>n+this.cuCalc(c).diff,0),dset=[...new Set(inM.map(c=>c.date))],drafts=L.filter(c=>c.status==='draft');
    const dayCls=ds=>{const r=L.filter(c=>c.date===ds);if(!r.length)return '';if(r.every(c=>c.status==='draft'))return 'k-dr';const w=r.filter(c=>c.status!=='draft').map(c=>Math.abs(this.cuCalc(c).diff)).reduce((a,b)=>Math.max(a,b),0);return w<.5?'k-ok':w<=10?'k-wn':'k-bad'};
    let cal='';const off=(first.getDay()+6)%7;for(let i=0;i<off;i++)cal+='<span></span>';
    for(let dd=1;dd<=days;dd++){const ds=`${st.month}-${String(dd).padStart(2,'0')}`;const r=L.filter(c=>c.date===ds&&c.status!=='draft');cal+=`<button type="button" data-day="${ds}" class="${dayCls(ds)} ${ds===st.day?'on':''} ${ds===t?'td':''}"><b>${dd}</b>${r.length?`<small>${r.length} sheet${r.length>1?'s':''}</small>`:''}</button>`}
    const bars=[];for(let dd=1;dd<=days;dd++){const ds=`${st.month}-${String(dd).padStart(2,'0')}`;bars.push({l:String(dd),ds,v:inM.filter(c=>c.date===ds).reduce((n,c)=>n+this.cuCalc(c).takings,0)})}const mx=Math.max(1,...bars.map(b=>b.v));
    const R=L.filter(c=>c.date===st.day).sort((a,b)=>(a.timeFrom||'').localeCompare(b.timeFrom||'')||(a.created||0)-(b.created||0));
    main.innerHTML=`<div class="dash${anim?'':' noanim'}"><div class="dash-top"><div><h3>Till & cash-up</h3><p class="hint">Staff fill in the shift sheet when they close the till. Every sheet is saved to the system — pick a date to see them.</p></div><div class="sa-btns"><input type="month" data-mon value="${st.month}"><button type="button" class="adm-btn pri" data-close>${icon('wallet')} Close the till</button></div></div>
     ${drafts.length?`<div class="cu-drafts">${icon('note')}<b>${drafts.length} unfinished sheet${drafts.length>1?'s':''}</b>${drafts.map(c=>`<button type="button" class="adm-btn sm" data-cont="${esc(c.id)}">Continue · ${esc(c.date)} · ${esc(c.shift)} · ${esc(c.staff||'')}</button>`).join('')}</div>`:''}
     <div class="dks">${this.kc('wallet',take,'Actual sales this month','#0f766e','money')}${this.kc('note',inM.length,'Shift sheets','#2563eb')}${this.kc('chart',dset.length?take/dset.length:0,'Average per day','#7c3aed','money')}${this.kc(net>=0?'trend':'x',Math.abs(net),net>=0?'Total extra':'Total shortage',Math.abs(net)<1?'#16a34a':net>0?'#d97706':'#dc2626','money')}</div>
     <div class="dgrid"><div class="dc"><div class="dc-h"><b>${icon('calendar')} ${first.toLocaleDateString('en-AU',{month:'long',year:'numeric'})}</b><span class="seg-t"><button type="button" data-mv="-1">${icon('left')}</button><button type="button" data-mv="1">${icon('right')}</button></span></div>
       <div class="cu-cal"><i>M</i><i>T</i><i>W</i><i>T</i><i>F</i><i>S</i><i>S</i>${cal}</div><div class="cu-leg"><span class="k-ok">Balanced</span><span class="k-wn">Up to $10 out</span><span class="k-bad">More than $10 out</span><span class="k-dr">Draft</span></div></div>
      <div class="dc span2"><div class="dc-h"><b>${icon('chart')} Daily actual sales</b><small>tap a bar to open that day</small></div><div class="cu-bars">${bars.map(b=>`<button type="button" data-day="${b.ds}" class="${b.ds===st.day?'on':''}" title="${b.ds}: ${money(b.v)}"><i style="height:${b.v?Math.max(4,b.v/mx*100):0}%"></i><small>${+b.l%5===0||b.l==='1'?b.l:''}</small></button>`).join('')}</div></div></div>
     <div class="dc"><div class="dc-h"><b>${icon('note')} ${new Date(st.day+'T12:00:00').toLocaleDateString('en-AU',{weekday:'long',day:'numeric',month:'long',year:'numeric'})}</b><small>${R.length} sheet${R.length===1?'':'s'}</small></div>
      ${R.length?R.map(c=>this.cuCard(c)).join(''):this.noData('No shift sheet for this day yet.')}</div></div>`;
    const redraw=(a=false)=>{const y2=main.scrollTop;this.drawTill(main,a);main.scrollTop=y2};
    $('[data-mon]',main).onchange=e=>{st.month=e.target.value;st.day=st.month+'-01';redraw()};
    $$('[data-mv]',main).forEach(b=>b.onclick=()=>{const d=new Date(y,m-1+ +b.dataset.mv,1);st.month=d.toLocaleDateString('en-CA').slice(0,7);st.day=st.month+'-01';redraw()});
    $$('[data-day]',main).forEach(b=>b.onclick=()=>{st.day=b.dataset.day;redraw();const r=$('.cu-card',main);r&&r.scrollIntoView({behavior:'smooth',block:'nearest'})});
    $('[data-close]',main).onclick=()=>this.cuEdit(this.cuNew());
    $$('[data-cont]',main).forEach(b=>b.onclick=()=>this.cuEdit(L.find(c=>c.id===b.dataset.cont)));
    $$('[data-cued]',main).forEach(b=>b.onclick=()=>this.cuEdit(L.find(c=>c.id===b.dataset.cued)));
    $$('[data-cupr]',main).forEach(b=>b.onclick=()=>this.cuPrint(L.find(c=>c.id===b.dataset.cupr)));
    $$('[data-cuok]',main).forEach(b=>b.onclick=async()=>{const c=L.find(x=>x.id===b.dataset.cuok);c.status='checked';c.checkedBy=Profile.get().name;c.checkedAt=Date.now();await this.cuSave(c);Activity.add('cashup',`Checked ${c.staff}'s ${c.shift.toLowerCase()} shift sheet for ${c.date}`);this.savedPop('Shift sheet marked as checked');redraw()});
    $$('[data-cudel]',main).forEach(b=>b.onclick=async()=>{const c=L.find(x=>x.id===b.dataset.cudel);if(!cfx(`Delete ${c.staff}'s shift sheet for ${c.date}?`))return;await this.cuSave(c,true);this._cu=L.filter(x=>x!==c);Activity.add('cashup',`Deleted shift sheet for ${c.date}`);this.savedPop('Shift sheet deleted');redraw()});
    $$('.cu-card .cu-h',main).forEach(h=>h.onclick=e=>{if(e.target.closest('button'))return;h.parentElement.classList.toggle('open')});
    this.countUp(main,anim);
  },
  cuCard(c){const k=this.cuCalc(c),[sl,sc]=this.cuState(c),row=(l,v,cls='')=>`<div class="${cls}"><span>${l}</span><b>${typeof v==='number'?money(v):v}</b></div>`,L=c.lotto||{},P=c.epay||{},F=c.eftpos||{},E=c.eft||{};
    const cmp=(t,a,an,b,bn,d)=>`<h5>${t}</h5>${row('As per terminal / receipt',`${money(num(a))}${an?` · ${an} txn`:''}`)}${row('As per our day report',`${money(num(b))}${bn?` · ${bn} txn`:''}`)}${row('Difference',`<span style="color:${Math.abs(d)<.01?'#16a34a':'#dc2626'}">${d>0?'+':''}${money(d)}</span>`,'t')}`;
    return `<div class="cu-card open" style="--s:${sc}"><div class="cu-h"><span class="cu-ic">${icon('wallet')}</span><div><b>${esc(this.cuTitle(c))}</b><small>${esc(c.staff||'—')} · ${esc(c.timeFrom||'')}–${esc(c.timeTo||'')}${c.status==='checked'?` · checked by ${esc(c.checkedBy)}`:''}</small></div><span class="pill" style="--s:${sc}">${sl}${sl!=='Balanced'&&sl!=='Draft'?' '+money(Math.abs(k.diff)):''}</span>${c.status==='checked'?`<span class="pill" style="--s:#2563eb">${icon('check')} Checked</span>`:''}</div>
     <div class="cu-big"><div><small>Cash counted</small><b>${money(k.cash)}</b></div><div><small>Bank / EFTPOS</small><b>${money(k.eft)}</b></div><div><small>Total − float</small><b>${money(k.total2)}</b></div><div><small>Actual sales (Z)</small><b>${money(k.z)}</b></div><div style="--v:${sc}"><small>Balance</small><b class="v">${k.diff>0?'+':k.diff<0?'−':''}${money(Math.abs(k.diff))}</b></div></div>
     <div class="cu-body"><div class="cu-col"><h5>Cash register sales</h5>${row('Inv / cash paid out',k.paid)}${row(`Bank / EFTPOS <small>(${money(num(E.bank))} + ${money(num(E.prev))} prev − ${money(num(E.mail))} mail)</small>`,k.eft)}${row('Cash counted',k.cash)}${row('Total',k.total1,'t')}${row('Default cash register',num(c.float))}${row('Total',k.total2,'t')}${row('Actual sales',k.z)}${row('Balance (+ / −)',`${k.diff>0?'+':''}${money(k.diff)}`,'t')}
       <h5>Cash / invoice paid</h5>${(c.paidOuts||[]).filter(x=>num(x.a)).map(x=>row(esc(x.d||'—'),num(x.a))).join('')||'<p class="hint">None</p>'}</div>
      <div class="cu-col">${cmp('Lottery sales',L.tAmt,L.tNo,L.rAmt,L.rNo,k.lottoDiff)}${num(L.payout)?row('Lottery payout',num(L.payout)):''}${cmp('Epay sales',P.pAmt,P.pNo,P.rAmt,P.rNo,k.epayDiff)}${cmp('EFTPOS sales',F.pAmt,F.pNo,F.rAmt,F.rNo,k.eftposDiff)}</div>
      <div class="cu-col"><h5>Notes & coins</h5><div class="cu-den">${this.DEN.filter(([k2])=>+(c.den||{})[k2]).map(([k2,v,l])=>`<span><b>${l}</b> × ${(c.den||{})[k2]} = ${money((c.den||{})[k2]*v)}</span>`).join('')||'<p class="hint">—</p>'}</div>${c.notes?`<h5>Notes</h5><p class="cu-n">${esc(c.notes)}</p>`:''}</div></div>
     <div class="cu-act"><button type="button" class="adm-btn sm" data-cupr="${esc(c.id)}">${icon('printer')} Print A4 sheet</button>${c.status!=='checked'?`<button type="button" class="adm-btn sm" data-cued="${esc(c.id)}">${icon('edit')} ${c.status==='draft'?'Continue':'Edit'}</button>`:''}${c.status==='submitted'?`<button type="button" class="adm-btn sm pri" data-cuok="${esc(c.id)}">${icon('check')} Mark as checked</button>`:''}<button type="button" class="adm-btn sm danger" data-cudel="${esc(c.id)}">${icon('trash')}</button></div></div>`},
  cuNew(){const last=[...(this._cu||[])].filter(c=>c.status!=='draft').sort((a,b)=>(b.submittedAt||0)-(a.submittedAt||0))[0],h=+new Date().toLocaleTimeString('en-GB',{hour:'2-digit',timeZone:'Australia/Sydney'});
    return {v:2,id:'CU'+Date.now().toString(36),date:todayIso(),staff:Profile.get().name,shift:h<14?'Morning':'Evening',timeFrom:h<14?'07:00':'14:00',timeTo:h<14?'14:00':'20:00',status:'draft',created:Date.now(),
      den:{},eft:{bank:'',prev:'',mail:''},float:last?last.float:'',zsales:'',paidOuts:[{d:'',a:''}],lotto:{tAmt:'',tNo:'',rAmt:'',rNo:'',payout:''},epay:{pAmt:'',pNo:'',rAmt:'',rNo:''},eftpos:{pAmt:'',pNo:'',rAmt:'',rNo:''},notes:''}},
  cuEdit(cu){const main=$('.adm-main',this.root);['eft','lotto','epay','eftpos','den'].forEach(k=>cu[k]=cu[k]||{});cu.paidOuts=cu.paidOuts||[];
    const I=(p,ph='0.00',t='number',ex='')=>`<input type="${t}" data-p="${p}" value="${esc(getP(cu,p)??'')}" placeholder="${ph}" ${t==='number'?'step="0.01" inputmode="decimal"':''} ${ex}>`;
    const cmpT=(title,ic,a,b,base)=>`<div class="ss-box"><div class="ss-bh">${icon(ic)} ${title}</div><table class="ss-t"><thead><tr><th colspan="2">${a}</th><th colspan="2">${b}</th></tr><tr><th>Amount</th><th>No. of txn</th><th>Amount</th><th>No. of txn</th></tr></thead><tbody><tr><td>${I(base+(base==='lotto'?'.tAmt':'.pAmt'))}</td><td>${I(base+(base==='lotto'?'.tNo':'.pNo'),'0','number','step="1" inputmode="numeric"')}</td><td>${I(base+'.rAmt')}</td><td>${I(base+'.rNo','0','number','step="1" inputmode="numeric"')}</td></tr></tbody></table><div class="ss-dif" data-dif="${base}"></div>${base==='lotto'?`<label class="ss-inl">Lottery payout ${I('lotto.payout')}</label>`:''}</div>`;
    main.innerHTML=`<div class="pw-ed cu-ed"><div class="pw-top"><button type="button" class="sa-back" data-cuback>${icon('left')} Till & cash-up</button><span class="pill" style="--s:#0f766e">${cu.status==='draft'?'Closing the till':'Editing shift sheet'}</span><div class="sa-btns"><button type="button" class="adm-btn sm" data-cupv>${icon('printer')} Print</button><button type="button" class="adm-btn sm" data-draft>${icon('save')} Save draft</button><button type="button" class="adm-btn pri" data-submit>${icon('check')} Submit sheet</button></div></div>
     <div class="ss">
      <div class="ss-title" data-sst>${esc(this.cuTitle(cu))}</div>
      <div class="ss-head"><label>Name ${I('staff','Staff name','text')}</label><label>Date ${I('date','','date')}</label><label>Shift <select data-p="shift">${['Morning','Evening','Full day'].map(x=>`<option ${x===cu.shift?'selected':''}>${x}</option>`).join('')}</select></label><label>Time ${I('timeFrom','','time')}<span>–</span>${I('timeTo','','time')}</label></div>
      <div class="ss-grid">
       <div class="ss-box ss-main"><div class="ss-bh">${icon('wallet')} Cash register sales</div>
        <table class="ss-t ss-reg"><colgroup><col style="width:28%"><col style="width:36%"><col style="width:36%"></colgroup><tbody>
         <tr><td colspan="2">Inv / cash paid out <small class="ss-hint">from the table on the right</small></td><td class="ss-auto" data-o="paid"></td></tr>
         <tr><td colspan="2">Bank / EFTPOS</td><td class="ss-auto" data-o="eft"></td></tr>
         <tr class="ss-eftrow"><td colspan="3"><div class="ss-eft"><label>Bank EFT ${I('eft.bank')}</label><span>+</span><label>Previous EFT ${I('eft.prev')}</label><span>−</span><label>Mail order ${I('eft.mail')}</label></div></td></tr>
         ${this.DEN.map(([k,v,l])=>`<tr><td class="ss-den">${l}</td><td class="ss-x">× ${I('den.'+k,'0','number','step="1" min="0" inputmode="numeric"')}</td><td class="ss-auto" data-dt="${k}"></td></tr>`).join('')}
         <tr class="ss-tot"><td colspan="2">Total</td><td class="ss-auto" data-o="total1"></td></tr>
         <tr><td colspan="2">Default cash register (float)</td><td>${I('float')}</td></tr>
         <tr class="ss-tot"><td colspan="2">Total</td><td class="ss-auto" data-o="total2"></td></tr>
         <tr><td colspan="2">Actual sales (Z report)</td><td>${I('zsales')}</td></tr>
         <tr class="ss-bal"><td colspan="2">Balance (+ ; −)</td><td class="ss-auto" data-o="bal"></td></tr>
        </tbody></table><div class="ss-verdict" data-verdict></div></div>
       <div class="ss-side">
        <div class="ss-box"><div class="ss-bh">${icon('note')} Cash / invoice paid <small>salary, expenses, invoices</small></div><table class="ss-t"><thead><tr><th>Purpose</th><th style="width:130px">$</th><th style="width:36px"></th></tr></thead><tbody data-po></tbody></table><button type="button" class="adm-btn sm" data-addpo>${icon('plus')} Add line</button></div>
        ${cmpT('Lottery sales','ticket','As per terminal','As per our day report','lotto')}
        ${cmpT('Epay sales','card','As per physical receipt','As per our day report','epay')}
        ${cmpT('EFTPOS sales','card','As per physical receipt','As per our day report','eftpos')}
        <div class="ss-box"><div class="ss-bh">${icon('edit')} Notes</div><textarea data-p="notes" rows="3" placeholder="Anything the owner should know">${esc(cu.notes||'')}</textarea></div>
       </div></div></div></div>`;
    const sgn=v=>`${v>0?'+':v<0?'−':''}${money(Math.abs(v))}`;
    const sum=()=>{const k=this.cuCalc(cu),[sl,sc]=this.cuState({...cu,status:'submitted'});
      $$('[data-dt]',main).forEach(e=>{const d=this.DEN.find(x=>x[0]===e.dataset.dt),v=(+cu.den[d[0]]||0)*d[1];e.textContent=v?money(v):''});
      const o=n=>$(`[data-o="${n}"]`,main);o('paid').textContent=money(k.paid);o('eft').textContent=money(k.eft);o('total1').textContent=money(k.total1);o('total2').textContent=money(k.total2);o('bal').textContent=sgn(k.diff);o('bal').style.color=sc;
      $('[data-verdict]',main).innerHTML=`<div class="cu-diff" style="--s:${sc}"><span>${sl==='Balanced'?'Till is balanced':sl==='Extra'?'Extra in till':'Shortage in till'}</span><b>${sl==='Balanced'?icon('check'):money(Math.abs(k.diff))}</b></div><p class="hint">Total = paid out + Bank/EFTPOS + cash → minus float → compared with actual sales (Z report).</p>`;
      [['lotto',k.lottoDiff],['epay',k.epayDiff],['eftpos',k.eftposDiff]].forEach(([b,d])=>{const e=$(`[data-dif="${b}"]`,main);e.innerHTML=`Difference <b style="color:${Math.abs(d)<.01?'#16a34a':'#dc2626'}">${sgn(d)}</b>`});
      $('[data-sst]',main).textContent=this.cuTitle(cu)};
    const poUI=()=>{const b=$('[data-po]',main);if(!cu.paidOuts.length)cu.paidOuts.push({d:'',a:''});b.innerHTML=cu.paidOuts.map((x,i)=>`<tr><td><input type="text" placeholder="e.g. Akash salary, milk invoice" data-pod="${i}" value="${esc(x.d)}"></td><td><input type="number" step="0.01" inputmode="decimal" placeholder="0.00" data-poa="${i}" value="${esc(x.a)}"></td><td><button type="button" class="ib del" data-porm="${i}" title="Remove">${icon('x')}</button></td></tr>`).join('');
      $$('[data-pod]',b).forEach(e=>e.oninput=()=>{cu.paidOuts[+e.dataset.pod].d=e.value});$$('[data-poa]',b).forEach(e=>e.oninput=()=>{cu.paidOuts[+e.dataset.poa].a=e.value;sum()});$$('[data-porm]',b).forEach(e=>e.onclick=()=>{cu.paidOuts.splice(+e.dataset.porm,1);poUI();sum()})};
    $$('[data-p]',main).forEach(e=>e.oninput=e.onchange=()=>{setP(cu,e.dataset.p,e.value);sum()});
    $('[data-addpo]',main).onclick=()=>{cu.paidOuts.push({d:'',a:''});poUI();const a=$$('[data-pod]',main);a[a.length-1].focus()};
    const store=async(status)=>{cu.updated=Date.now();if(status)cu.status=status;try{await this.cuSave(cu)}catch(e){this.savedPop('Could not save: '+e.message,false);return false}const L=this._cu||(this._cu=[]),i=L.findIndex(x=>x.id===cu.id);if(i>-1)L[i]=cu;else L.push(cu);return true};
    $('[data-draft]',main).onclick=async()=>{if(await store()){Activity.add('cashup',`Saved a draft shift sheet (${cu.date}, ${cu.shift})`);this.savedPop('Draft saved')}};
    $('[data-cupv]',main).onclick=()=>this.cuPrint(cu);
    $('[data-submit]',main).onclick=async()=>{const k=this.cuCalc(cu);if(!String(cu.staff||'').trim())return toast('Enter the staff name.');if(!k.cash&&!confirm('No cash has been counted. Submit anyway?'))return;if(!k.z&&!confirm('Actual sales (Z report) is empty. Submit anyway?'))return;
      const [sl]=this.cuState({...cu,status:'submitted'});if(!cfx(`Submit the ${cu.shift.toLowerCase()} shift sheet for ${cu.date}?\n\nBalance: ${sl}${sl!=='Balanced'?' '+money(Math.abs(k.diff)):''}`))return;
      cu.submittedAt=Date.now();if(cu.status!=='checked')cu.status='submitted';if(!(await store()))return;
      Activity.add('cashup',`${cu.staff} closed the till (${cu.date}, ${cu.shift}) — actual sales ${money(k.z)}, ${sl}${sl!=='Balanced'?' '+money(Math.abs(k.diff)):''}`);
      this.savedPop(`Shift sheet submitted · ${sl}`);this.tSt.day=cu.date;this.tSt.month=cu.date.slice(0,7);this.drawTill(main,true)};
    $('[data-cuback]',main).onclick=()=>this.drawTill(main,false);
    poUI();sum();main.scrollTop=0;
  },
  cuPrint(c){const k=this.cuCalc(c),[sl]=this.cuState({...c,status:'submitted'}),B=this.biz(),L=c.lotto||{},P=c.epay||{},F=c.eftpos||{},E=c.eft||{},den=c.den||{},m=v=>num(v)?money(num(v)):'',sg=v=>`${v>0?'+':v<0?'−':''}${money(Math.abs(v))}`;
    const cmp=(t,a,b,x,xn,y,yn,d)=>`<table class="b"><tr><th colspan="4" class="h">${t}</th></tr><tr><th colspan="2">${a}</th><th colspan="2">${b}</th></tr><tr><th>Amount</th><th>No of Transaction</th><th>Amount</th><th>No of Transaction</th></tr><tr class="v"><td>${m(x)}</td><td>${esc(xn||'')}</td><td>${m(y)}</td><td>${esc(yn||'')}</td></tr><tr><td colspan="4" class="d">Difference: <b>${sg(d)}</b></td></tr></table>`;
    const html=`<!DOCTYPE html><html><head><meta charset="utf-8"><title>${esc(this.cuTitle(c))} ${esc(c.date)}</title><style>@page{size:A4;margin:12mm}*{box-sizing:border-box}body{font:12.5px/1.35 Arial,Helvetica,sans-serif;color:#111;margin:0}
     .top{display:flex;justify-content:space-between;align-items:center;margin-bottom:6px}.top small{color:#555}
     h1{font-size:19px;text-align:center;margin:0;padding:8px;border:1.5px solid #111;border-bottom:0;letter-spacing:.02em}
     .hd{display:grid;grid-template-columns:1.2fr 1fr 1fr;border:1.5px solid #111;margin-bottom:16px}.hd div{padding:9px 10px;border-right:1.5px solid #111}.hd div:last-child{border:0}.hd b{font-size:14px;margin-left:6px}
     .g{display:grid;grid-template-columns:44% 1fr;gap:18px;align-items:start}
     table{width:100%;border-collapse:collapse}td,th{border:1.3px solid #111;padding:6px 8px;text-align:left}th{font-weight:700;text-align:center}
     .reg td:last-child{text-align:right;font-weight:700;width:34%}.reg .x{width:22%;text-align:center}.reg .t td{font-weight:800;background:#f2f2f2}
     .b{margin-bottom:14px}.b .h{font-size:13.5px;background:#f2f2f2}.b .v td{height:30px;text-align:center;font-weight:700}.b .d{text-align:right;font-size:11.5px}
     .bal{font-size:15px}.ok{color:#15803d}.bad{color:#b91c1c}.sig{display:flex;gap:30px;margin-top:26px}.sig div{flex:1;border-top:1.3px solid #111;padding-top:5px;color:#444}
     .note{border:1.3px solid #111;padding:8px;min-height:40px;margin-top:6px}</style></head><body>
     <div class="top"><b>${esc(B.legal)}</b><small>${esc(B.address)} · ${esc(B.phone)}</small></div>
     <h1>${esc(this.cuTitle(c))}</h1>
     <div class="hd"><div>Name:<b>${esc(c.staff||'')}</b></div><div>Date:<b>${new Date(c.date+'T12:00:00').toLocaleDateString('en-AU',{day:'numeric',month:'numeric',year:'2-digit'})}</b></div><div>Time:<b>${esc(c.timeFrom||'')} – ${esc(c.timeTo||'')}</b></div></div>
     <div class="g"><div><table class="reg"><tr><th colspan="3" style="text-align:left">Cash Register Sales</th></tr>
       <tr><td colspan="2">Inv/Cash Paid Out</td><td>${money(k.paid)}</td></tr>
       <tr><td colspan="2">Bank / EFTPOS<br><small>${money(num(E.bank))} + ${money(num(E.prev))} (prev) − ${money(num(E.mail))} (mail order)</small></td><td>${money(k.eft)}</td></tr>
       ${this.DEN.map(([kk,v,l])=>`<tr><td>${l}</td><td class="x">X ${+den[kk]||''}</td><td>${+den[kk]?money(den[kk]*v):''}</td></tr>`).join('')}
       <tr class="t"><td colspan="2">Total</td><td>${money(k.total1)}</td></tr><tr><td colspan="2">Default Cash Register</td><td>${money(num(c.float))}</td></tr>
       <tr class="t"><td colspan="2">Total</td><td>${money(k.total2)}</td></tr><tr><td colspan="2">Actual Sales</td><td>${money(k.z)}</td></tr>
       <tr class="t bal"><td colspan="2">Balance (+ ; -)</td><td class="${Math.abs(k.diff)<.5?'ok':'bad'}">${sg(k.diff)}</td></tr></table>
       ${num(E.mail)?`<p style="margin:8px 0 0"><b>Mail order:</b> ${money(num(E.mail))}</p>`:''}
       <p style="margin:10px 0 0;font-size:14px"><b>Result:</b> <span class="${Math.abs(k.diff)<.5?'ok':'bad'}"><b>${sl}${sl!=='Balanced'?' '+money(Math.abs(k.diff)):''}</b></span></p></div>
      <div><table class="b"><tr><th colspan="2" class="h">Cash / Invoice Paid</th></tr><tr><th>Purpose</th><th style="width:34%">$</th></tr>${(c.paidOuts||[]).filter(x=>x.d||num(x.a)).map(x=>`<tr><td>${esc(x.d||'')}</td><td style="text-align:right">${m(x.a)}</td></tr>`).join('')||'<tr><td>&nbsp;</td><td></td></tr>'}<tr><td style="text-align:right"><b>Total</b></td><td style="text-align:right"><b>${money(k.paid)}</b></td></tr></table>
       ${cmp('Lottery Sales','As per Terminal','As per our day report',L.tAmt,L.tNo,L.rAmt,L.rNo,k.lottoDiff)}${num(L.payout)?`<p style="margin:-8px 0 14px"><b>Payout:</b> ${money(num(L.payout))}</p>`:''}
       ${cmp('Epay Sales','As per Physical Receipt','As per our day report',P.pAmt,P.pNo,P.rAmt,P.rNo,k.epayDiff)}
       ${cmp('EFTPOS SALE','As per Physical Receipt','As per our day report',F.pAmt,F.pNo,F.rAmt,F.rNo,k.eftposDiff)}</div></div>
     ${c.notes?`<div class="note"><b>Notes:</b> ${esc(c.notes)}</div>`:''}
     <div class="sig"><div>Staff signature: ${esc(c.staff||'')}</div><div>Checked by: ${esc(c.checkedBy||'')}</div><div>Printed ${new Date().toLocaleString('en-AU',{day:'numeric',month:'short',hour:'numeric',minute:'2-digit'})}</div></div></body></html>`;
    const f=document.createElement('iframe');f.style.cssText='position:fixed;right:0;bottom:0;width:0;height:0;border:0';document.body.appendChild(f);f.srcdoc=html;f.onload=()=>setTimeout(()=>{try{f.contentWindow.focus();f.contentWindow.print()}catch(e){}setTimeout(()=>f.remove(),60000)},250);
    this._lastCuHTML=html;Activity.add('cashup',`Printed shift sheet for ${c.date}`)},
  /* ================= USERS & ROLES ================= */
  ROLEINFO:{superadmin:['Super admin','#9333ea','Everything — website settings, users, data, plus all manager and staff jobs.'],
    manager:['Manager','#2563eb','Starts with Edit for orders, till, paperwork, suppliers, delivery, shop and finance; website settings view only. Change any of it with the access ticks.'],
    staff:['Staff','#16a34a','Starts with Edit for orders, till and paperwork; ticks supplier orders; everything else view only. Change any of it with the access ticks.']},
  async usersTab(main){if(!Role.boss()){main.innerHTML=this.noData('Only the super admin can manage users.');return}
    if(!FB.on){main.innerHTML=`<div class="dash"><h3>Users & roles</h3><div class="dc">${this.noData('Connect the database (Firebase) to add staff and managers.')}</div></div>`;return}
    main.innerHTML=`<div class="dash"><h3>Users & roles</h3><div class="dc">${this.noData('<span class="ac-sp"></span> Loading users…')}</div></div>`;
    let U=[];try{const qs=await FB.db.collection('users').get();qs.forEach(d=>U.push({uid:d.id,...d.data()}))}catch(e){main.innerHTML=`<div class="dash"><h3>Users & roles</h3><div class="dc">${this.noData('Could not load users: '+esc(DB.why(e)))}</div></div>`;return}
    if(this.tab!=='users')return;U.sort((a,b)=>(a.role===b.role?0:a.role==='manager'?-1:1)||String(a.name).localeCompare(b.name));
    const me=FB.user,RI=this.ROLEINFO,cnt=r=>U.filter(u=>u.role===r&&u.active!==false).length;
    const row=(u,owner)=>{const [rl,rc]=RI[owner?'superadmin':u.role]||['?','#64748b'];return `<div class="us ${u.active===false?'off':''}" style="--c:${rc}"><span class="us-av">${esc(Profile.initials(u.name||u.username||u.email||'?'))}</span>
      <div class="us-b"><b>${esc(u.name||'—')}${owner?' <em>(you)</em>':''}</b><small>${icon('user')} ${esc(u.username?u.username:u.email)}${u.username&&!/@staff\./.test(u.email||'')?' · '+esc(u.email):''}</small></div>
      <span class="us-r">${rl}</span>${u.active===false?'<span class="us-off">Turned off</span>':''}${owner?'<div class="us-p"><em class="e">Full access</em></div>':`<div class="us-p">${AREAS.map(([k,l])=>{const v={...Role.defaults(u.role),...(u.perms||{})}[k];return v==='off'?'':`<em class="${v==='edit'?'e':'v'}" title="${v==='edit'?'Can edit':'View only'}">${esc(l.split(/[,&]/)[0].trim())}</em>`}).join('')}</div>`}
      ${owner?'':`<div class="us-a"><button type="button" class="adm-btn sm" data-ued="${esc(u.uid)}">${icon('edit')} Edit</button><button type="button" class="adm-btn sm" data-upw="${esc(u.uid)}">${icon('lock')} New password</button><button type="button" class="ib del" data-udel="${esc(u.uid)}" title="Remove user">${icon('trash')}</button></div>`}</div>`};
    main.innerHTML=`<div class="dash"><div class="dash-top"><div><h3>Users & roles</h3><p class="hint">Add your team, give each person a <b>user ID and password</b>, and choose what they can do. They sign in with the user icon on the website.</p></div><button type="button" class="adm-btn pri" data-uadd>${icon('plus')} Add user</button></div>
      <div class="dks">${this.kc('users',U.filter(u=>u.active!==false).length+1,'Active users','#9333ea')}${this.kc('user',cnt('manager'),'Managers','#2563eb')}${this.kc('user',cnt('staff'),'Staff','#16a34a')}</div>
      <div class="dgrid"><div class="dc span2"><div class="dc-h"><b>${icon('users')} Team</b></div><div class="us-l">${row({name:Role.name||Profile.get().name,email:me.email},true)}${U.filter(u=>u.uid!==me.uid).map(u=>row(u)).join('')||''}</div>${U.filter(u=>u.uid!==me.uid).length?'':`<p class="hint" style="margin:12px 2px 0">No staff yet — tap <b>Add user</b>.</p>`}</div>
       <div class="dc"><div class="dc-h"><b>${icon('lock')} What each role can do</b></div>${Object.entries(RI).map(([k,[l,c,d]])=>`<div class="ri" style="--c:${c}"><b>${l}</b><p>${d}</p></div>`).join('')}</div></div></div>`;
    $('[data-uadd]',main).onclick=()=>this.userEdit(null,U);
    $$('[data-ued]',main).forEach(b=>b.onclick=()=>this.userEdit(U.find(u=>u.uid===b.dataset.ued),U));
    $$('[data-upw]',main).forEach(b=>b.onclick=()=>this.userPw(U.find(u=>u.uid===b.dataset.upw)));
    $$('[data-udel]',main).forEach(b=>b.onclick=async()=>{const u=U.find(x=>x.uid===b.dataset.udel);if(!await Ask.yes(`Remove ${u.name||u.username}?`,['They will not be able to sign in any more.'],'del'))return;
      try{const bt=FB.db.batch();bt.delete(FB.db.collection('users').doc(u.uid));if(u.username)bt.delete(FB.db.collection('logins').doc(u.username));await bt.commit();Activity.add('settings',`Removed user ${u.name||u.username}`);this.savedPop(`${u.name||u.username} removed`);this.usersTab(main)}catch(e){this.savedPop(DB.why(e),false)}});
  },
  secAuth(){const a=firebase.apps.find(x=>x.name==='fsnUsers')||firebase.initializeApp(fbConfig(),'fsnUsers');return a.auth()},
  async makeLogin(username,email,pw){const em=email||`${username}-${Date.now().toString(36)}@staff.firestation-newsagency.web.app`,au=this.secAuth();
    const cr=await Busy.track(au.createUserWithEmailAndPassword(em,pw),'save');const uid=cr.user.uid;await au.signOut().catch(()=>{});return {uid,email:em}},
  userEdit(u,U){const isNew=!u,x=u?{...u,perms:{...Role.defaults(u.role),...(u.perms||{})}}:{name:'',username:'',role:'staff',active:true,perms:Role.defaults('staff')};
    const m=this.modal(isNew?'Add user':'Edit '+(u.name||u.username),box=>{box.innerHTML=`<div class="adm-grid2"><div class="adm-f"><label>Full name</label><input type="text" data-uk="name" value="${escRaw(x.name)}" placeholder="e.g. Akash Rahman"></div>
      <div class="adm-f"><label>User ID (for signing in)</label><input type="text" data-uk="username" value="${escRaw(x.username||'')}" ${isNew?'':'disabled'} placeholder="e.g. akash — or an email address" autocapitalize="none" spellcheck="false"><small>${isNew?'Letters and numbers, or a real email address.':'The user ID can\'t be changed.'}</small></div>
      ${isNew?`<div class="adm-f"><label>Password</label><input type="text" data-uk="pw" placeholder="At least 6 characters" autocomplete="new-password"><small>Write it down and give it to them.</small></div>`:''}
      <div class="adm-f"><label>Role</label><div class="rpick">${['staff','manager'].map(r=>`<button type="button" data-ur="${r}" class="${x.role===r?'on':''}" style="--c:${this.ROLEINFO[r][1]}"><b>${this.ROLEINFO[r][0]}</b><small>${this.ROLEINFO[r][2]}</small></button>`).join('')}</div></div></div>
      <div class="adm-f"><label>Access — choose what ${isNew?'they':esc(x.name||'they')} can use</label><div class="pm-h"><small>Off = hidden · View = can look · Edit = can add, change and delete</small><button type="button" class="adm-btn sm" data-pdef>${icon('refresh')} Reset to role defaults</button></div><div class="pm" data-pm></div><small class="pm-n">Users & roles and Data & publishing are always super-admin only.</small></div>
      ${isNew?'':`<label class="adm-tog"><input type="checkbox" data-uact ${x.active!==false?'checked':''}> Account turned on (can sign in)</label>`}<div class="imp-st err" data-uerr hidden></div>`;
      const pm=$('[data-pm]',box),drawP=()=>{pm.innerHTML=AREAS.map(([k,l])=>`<div class="pm-r"><span>${esc(l)}</span><div class="pm-s">${['off','view','edit'].map(v=>`<button type="button" data-pa="${k}" data-pv="${v}" class="${x.perms[k]===v?'on '+v:''}">${v==='off'?'Off':v==='view'?'View':'Edit'}</button>`).join('')}</div></div>`).join('');
        $$('[data-pa]',pm).forEach(b=>b.onclick=()=>{x.perms[b.dataset.pa]=b.dataset.pv;drawP()})};drawP();
      $('[data-pdef]',box).onclick=()=>{x.perms=Role.defaults(x.role);drawP()};
      $$('[data-uk]',box).forEach(i=>i.oninput=()=>x[i.dataset.uk]=i.value);$$('[data-ur]',box).forEach(b=>b.onclick=()=>{const ch=x.role!==b.dataset.ur;x.role=b.dataset.ur;$$('[data-ur]',box).forEach(z=>z.classList.toggle('on',z===b));if(ch){x.perms=Role.defaults(x.role);$('[data-pdef]',box).click()}});
      const a=$('[data-uact]',box);a&&(a.onchange=()=>x.active=a.checked)},null,`<button type="button" class="adm-btn pri" data-usave>${icon(isNew?'plus':'save')} ${isNew?'Create user':'Save'}</button>`);
    const d=$('[data-mx].pri',m.ov);d&&d.remove();const er=t=>{const e=$('[data-uerr]',m.ov);e.hidden=false;e.textContent=t};
    $('[data-usave]',m.ov).onclick=async()=>{const btn=$('[data-usave]',m.ov);x.name=String(x.name||'').trim();if(!x.name)return er('Enter their name.');
      if(isNew){let id=String(x.username||'').trim().toLowerCase();const isEm=id.includes('@');if(!id)return er('Choose a user ID.');if(!isEm&&!/^[a-z0-9][a-z0-9._-]{2,30}$/.test(id))return er('User ID: 3–30 letters or numbers (no spaces).');if(isEm&&!/^\S+@\S+\.\S+$/.test(id))return er('That email doesn\'t look right.');
        if(String(x.pw||'').length<6)return er('Password must be at least 6 characters.');if(U.some(u=>(u.username||'').toLowerCase()===id)||id===OWNER_EMAIL)return er('That user ID is already used.');
        if(!isEm){const s=await FB.db.collection('logins').doc(id).get().catch(()=>null);if(s&&s.exists)return er('That user ID is already used.')}
        if(!await Ask.yes(`Add ${x.name} as ${this.ROLEINFO[x.role][0].toLowerCase()}?`,[`User ID: ${id}`,`Password: ${x.pw}`,'Edit: '+(AREAS.filter(a=>x.perms[a[0]]==='edit').map(a=>a[1]).join(', ')||'nothing')],'add'))return;
        btn.disabled=true;btn.innerHTML='<span class="ac-sp"></span> Creating…';
        try{const {uid,email}=await this.makeLogin(isEm?'':id,isEm?id:'',x.pw);const bt=FB.db.batch();bt.set(FB.db.collection('users').doc(uid),{uid,name:x.name,username:isEm?'':id,email,role:x.role,perms:x.perms,active:true,created:Date.now(),by:FB.user.email});if(!isEm)bt.set(FB.db.collection('logins').doc(id),{email,uid});await bt.commit();
          Activity.add('settings',`Added ${x.role} ${x.name}`);this.savedPop(`${x.name} can now sign in`);m.close();this.usersTab($('.adm-main',this.root))}
        catch(e){btn.disabled=false;btn.innerHTML=`${icon('plus')} Create user`;er(e.code==='auth/email-already-in-use'?'That email already has an account.':e.code==='auth/weak-password'?'Password is too weak — use at least 6 characters.':fbErr(e))}return}
      const pl=AREAS.map(([k,l])=>`${l}: ${x.perms[k]==='edit'?'Edit':x.perms[k]==='view'?'View':'Off'}`);
      if(!await Ask.yes(`Save changes to ${x.name}?`,[`Role: ${this.ROLEINFO[x.role][0]}`,x.active!==false?'Can sign in':'Turned off — can\'t sign in',...pl]))return;
      btn.disabled=true;try{await FB.db.collection('users').doc(u.uid).set({name:x.name,role:x.role,perms:x.perms,active:x.active!==false},{merge:true});Activity.add('settings',`Updated user ${x.name} (${x.role}${x.active===false?', turned off':''})`);this.savedPop(`${x.name} saved`);m.close();this.usersTab($('.adm-main',this.root))}catch(e){btn.disabled=false;er(DB.why(e))}};
  },
  userPw(u){const real=!u.username;const x={pw:''};
    const m=this.modal('New password · '+(u.name||u.username),box=>{box.innerHTML=real?`<p class="hint">${esc(u.email)} signs in with a real email. Send them a link to choose a new password.</p><div class="imp-st" data-perr hidden></div>`:`<div class="adm-f"><label>New password for <b>${esc(u.username)}</b></label><input type="text" data-np placeholder="At least 6 characters"></div><div class="imp-st err" data-perr hidden></div>`;const i=$('[data-np]',box);i&&(i.oninput=()=>x.pw=i.value)},null,`<button type="button" class="adm-btn pri" data-pgo>${icon(real?'mail':'lock')} ${real?'Send reset email':'Set password'}</button>`);
    const d=$('[data-mx].pri',m.ov);d&&d.remove();const er=(t,ok)=>{const e=$('[data-perr]',m.ov);e.hidden=false;e.className='imp-st '+(ok?'ok':'err');e.textContent=t};
    $('[data-pgo]',m.ov).onclick=async()=>{const btn=$('[data-pgo]',m.ov);
      if(real){btn.disabled=true;try{await FB.auth.sendPasswordResetEmail(u.email);er('✓ Email sent to '+u.email,true)}catch(e){btn.disabled=false;er(fbErr(e))}return}
      if(String(x.pw).length<6)return er('Password must be at least 6 characters.');if(!await Ask.yes(`Set a new password for ${u.name||u.username}?`,[`User ID: ${u.username}`,`New password: ${x.pw}`]))return;
      btn.disabled=true;btn.innerHTML='<span class="ac-sp"></span> Saving…';
      try{const {uid,email}=await this.makeLogin(u.username,'',x.pw);const {uid:old,...rest}=u,bt=FB.db.batch();bt.set(FB.db.collection('users').doc(uid),{...rest,uid,email,pwChanged:Date.now()});bt.delete(FB.db.collection('users').doc(u.uid));bt.set(FB.db.collection('logins').doc(u.username),{email,uid});await bt.commit();
        Activity.add('settings',`Set a new password for ${u.name||u.username}`);this.savedPop('New password saved');m.close();this.usersTab($('.adm-main',this.root))}catch(e){btn.disabled=false;btn.innerHTML=`${icon('lock')} Set password`;er(fbErr(e))}};
  },
  /* ================= DELIVERY AREAS ================= */
  dSt:{q:'',st:'',only:false,lim:60,km:5},
  async delTab(main){const st=this.dSt,S=C.shop.settings,A=delAreas();
    if(!AU.rows){main.innerHTML=`<div class="dash"><h3>Delivery areas</h3><div class="dc">${this.noData('<span class="ac-sp"></span> Loading every Australian suburb…')}</div></div>`;await AU.load();if(this.tab!=='delivery')return}
    const R=AU.rows,key=(s,pc)=>(s+'|'+pc).toLowerCase(),allowed=new Set(A.filter(a=>a.s!=='*').map(a=>key(a.s,a.pc))),wholePc=new Set(A.filter(a=>a.s==='*').map(a=>a.pc)),isOn=r=>wholePc.has(r.pc)||allowed.has(r.k);
    const q=st.q.trim().toLowerCase(),num4=/^\d+$/.test(q);
    let L=R.filter(r=>(!st.st||r.st===st.st)&&(!q||(num4?r.pc.startsWith(q):r.s.toLowerCase().includes(q)))&&(!st.only||isOn(r)));
    L.forEach(r=>r.d=AU.km(r));L.sort((a,b)=>a.d-b.d);const total=L.length;L=L.slice(0,st.lim);
    const near=R.filter(r=>AU.km(r)<=st.km),nearNew=near.filter(r=>!isOn(r)).length;
    const onRows=R.filter(isOn);const far=onRows.reduce((m,r)=>Math.max(m,AU.km(r)),0);const pcs=new Set(onRows.map(r=>r.pc));
    const states=['NSW','ACT','VIC','QLD','SA','WA','TAS','NT'];
    const groups={};A.forEach(a=>{(groups[a.pc]=groups[a.pc]||[]).push(a)});
    main.innerHTML=`<div class="dash"><div class="dash-top"><div><h3>Delivery areas</h3><p class="hint">Choose exactly where you deliver. Every suburb in Australia is listed, nearest first. Customers outside these areas see “Sorry, we don't deliver there” at checkout and can choose click &amp; collect.</p></div>
      <label class="adm-tog dz-on"><input type="checkbox" data-dz-en ${S.delivery?'checked':''}> Local delivery ${S.delivery?'<b class="ok">ON</b>':'<b>OFF</b>'}</label></div>
     <div class="dks">${this.kc('pin',onRows.length,'Suburbs allowed','#16a34a')}${this.kc('grid',pcs.size,'Postcodes','#0891b2')}${this.kc('truck',Math.round(far),'Furthest away (km)','#7c3aed')}${this.kc('wallet',num(S.deliveryFee),'Standard delivery fee','#d97706','money')}</div>
     <div class="dgrid"><div class="dc span2"><div class="dc-h"><b>${icon('search')} Find suburbs</b><small>${total.toLocaleString()} match${total===1?'':'es'}</small></div>
       <div class="dz-tools"><label class="dz-s">${icon('search')}<input type="search" data-dzq placeholder="Suburb or postcode, e.g. Auburn or 2144" value="${escRaw(st.q)}"></label>
        <div class="dz-chips"><button type="button" data-dzst="" class="${!st.st?'on':''}">All</button>${states.map(s=>`<button type="button" data-dzst="${s}" class="${st.st===s?'on':''}">${s}</button>`).join('')}</div>
        <label class="adm-tog"><input type="checkbox" data-dzonly ${st.only?'checked':''}> Allowed only</label></div>
       <div class="dz-list">${L.length?L.map(r=>{const on=isOn(r),wp=wholePc.has(r.pc),ar=A.find(a=>a.s!=='*'&&key(a.s,a.pc)===r.k);return `<div class="dz-r ${on?'on':''}"><label class="dz-ck"><input type="checkbox" data-dzt="${escRaw(r.k)}" ${on?'checked':''} ${wp?'disabled title="Whole postcode is allowed"':''}><i>${icon('check')}</i></label><div class="dz-n"><b>${escRaw(r.s)}</b><small>${r.st} ${r.pc}${wp?' · whole postcode':''}</small></div><span class="dz-km">${r.d<9000?r.d.toFixed(1)+' km':''}</span>${on&&ar?`<label class="dz-fee" title="Delivery fee for this suburb (blank = standard)">$<input type="number" min="0" step="0.5" data-dzfee="${escRaw(r.k)}" value="${escRaw(ar.fee??'')}" placeholder="${num(S.deliveryFee)}"></label>`:'<span class="dz-fee-x"></span>'}<button type="button" class="ib" data-dzpc="${r.pc}" title="${wp?'Remove':'Allow'} every suburb in ${r.pc}">${icon(wp?'minus':'plus')}<small>${r.pc}</small></button></div>`}).join(''):this.noData('No suburbs match.')}
       ${total>L.length?`<button type="button" class="adm-btn sm dz-more" data-dzmore>Show more (${(total-L.length).toLocaleString()} left)</button>`:''}</div></div>
      <div class="dc"><div class="dc-h"><b>${icon('zap')} Quick add by distance</b></div><p class="hint" style="margin-top:0">Allow every suburb within a distance of the shop (${escRaw(C.contact.address||'')}).</p>
        <div class="dz-km-r"><input type="range" min="1" max="60" value="${st.km}" data-dzkm><b data-dzkmv>${st.km} km</b></div><p class="dz-prev"><b>${near.length}</b> suburbs within ${st.km} km · <b>${nearNew}</b> not yet allowed</p>
        <button type="button" class="adm-btn pri" data-dzadd ${nearNew?'':'disabled'}>${icon('plus')} Allow these ${nearNew||''}</button>
        <div class="dc-h" style="margin-top:18px"><b>${icon('list')} Allowed now</b><small>${A.length} entr${A.length===1?'y':'ies'}</small></div>
        <div class="dz-al">${Object.keys(groups).length?Object.entries(groups).sort((a,b)=>a[0].localeCompare(b[0])).map(([pc,g])=>`<div class="dz-g"><b>${pc}</b><span>${g.map(a=>`<em>${a.s==='*'?'All suburbs':escRaw(a.s)}${a.fee!==''&&a.fee!=null&&!isNaN(parseFloat(a.fee))?` · ${money(num(a.fee))}`:''}<button type="button" data-dzrm="${escRaw(a.s+'|'+a.pc)}" aria-label="Remove">${icon('x')}</button></em>`).join('')}</span></div>`).join(''):`<p class="hint">Nothing allowed yet — delivery is open to <b>everywhere</b> until you add an area.</p>`}</div>
        ${A.length?`<button type="button" class="adm-btn sm danger" data-dzclr style="margin-top:10px">${icon('trash')} Remove all</button>`:''}</div></div></div>`;
    const save=(msg,full=true)=>{this.changed('Delivery areas');Activity.add('shop',msg);if(full){const y=main.scrollTop,ls2=$('.dz-list',main),y2=ls2?ls2.scrollTop:0;this.delTab(main).then(()=>{main.scrollTop=y;const n=$('.dz-list',main);n&&(n.scrollTop=y2)})}};
    const rowOf=k=>R.find(r=>r.k===k);
    $('[data-dz-en]',main).onchange=e=>{S.delivery=e.target.checked;save(`Local delivery turned ${S.delivery?'on':'off'}`)};
    let tq;$('[data-dzq]',main).oninput=e=>{clearTimeout(tq);tq=setTimeout(()=>{st.q=e.target.value;st.lim=60;this.delTab(main).then(()=>{const i=$('[data-dzq]',main);i.focus();i.setSelectionRange(i.value.length,i.value.length)})},220)};
    $$('[data-dzst]',main).forEach(b=>b.onclick=()=>{st.st=b.dataset.dzst;st.lim=60;this.delTab(main)});
    $('[data-dzonly]',main).onchange=e=>{st.only=e.target.checked;st.lim=60;this.delTab(main)};
    const mr=$('[data-dzmore]',main);mr&&(mr.onclick=()=>{st.lim+=120;const n=$('.dz-list',main),y=n.scrollTop;this.delTab(main).then(()=>{$('.dz-list',main).scrollTop=y})});
    $$('[data-dzt]',main).forEach(c=>c.onchange=()=>{const r=rowOf(c.dataset.dzt);if(!r)return;if(c.checked){A.push({s:r.s,pc:r.pc,st:r.st,fee:''})}else{const i=A.findIndex(a=>a.s!=='*'&&key(a.s,a.pc)===r.k);if(i>-1)A.splice(i,1)}save(`${c.checked?'Allowed':'Removed'} delivery to ${r.s} ${r.pc}`)});
    $$('[data-dzfee]',main).forEach(i=>i.onchange=()=>{const a=A.find(x=>x.s!=='*'&&key(x.s,x.pc)===i.dataset.dzfee);if(a){a.fee=i.value;save(`Delivery fee for ${a.s} set to ${i.value?money(num(i.value)):'standard'}`,false)}});
    $$('[data-dzpc]',main).forEach(b=>b.onclick=()=>{const pc=b.dataset.dzpc,i=A.findIndex(a=>a.s==='*'&&a.pc===pc);if(i>-1){A.splice(i,1);save(`Removed whole postcode ${pc}`)}else{for(let j=A.length-1;j>=0;j--)if(A[j].pc===pc)A.splice(j,1);A.push({s:'*',pc,st:(R.find(r=>r.pc===pc)||{}).st||'',fee:''});save(`Allowed every suburb in ${pc}`)}});
    $$('[data-dzrm]',main).forEach(b=>b.onclick=()=>{const [s,pc]=b.dataset.dzrm.split('|'),i=A.findIndex(a=>a.s===s&&a.pc===pc);if(i>-1){A.splice(i,1);save(`Removed ${s==='*'?'postcode '+pc:s+' '+pc} from delivery`)}});
    const clr=$('[data-dzclr]',main);clr&&(clr.onclick=()=>{if(!cfx('Remove every delivery area? Delivery will then be open to everywhere.'))return;A.splice(0);save('Cleared all delivery areas')});
    const kmI=$('[data-dzkm]',main);kmI.oninput=()=>{st.km=+kmI.value;$('[data-dzkmv]',main).textContent=st.km+' km';const n=R.filter(r=>AU.km(r)<=st.km),nn=n.filter(r=>!isOn(r)).length;$('.dz-prev',main).innerHTML=`<b>${n.length}</b> suburbs within ${st.km} km · <b>${nn}</b> not yet allowed`;const ab=$('[data-dzadd]',main);ab.disabled=!nn;ab.innerHTML=`${icon('plus')} Allow these ${nn||''}`};
    $('[data-dzadd]',main).onclick=()=>{const add=R.filter(r=>AU.km(r)<=st.km&&!isOn(r));add.forEach(r=>A.push({s:r.s,pc:r.pc,st:r.st,fee:''}));save(`Allowed ${add.length} suburbs within ${st.km} km`);this.savedPop(`${add.length} suburbs added`)};
  },
  /* ================= SUPPLIER ORDERS ================= */
  sSt:{month:'',day:''},
  DOW:['Sun','Mon','Tue','Wed','Thu','Fri','Sat'],
  supSeed(){const t=todayIso();return [
    {id:'S1',name:'Drinks supplier',items:'Water, soft drinks, energy drinks',days:[1,4],time:'10:00',freq:'weekly',start:t,delivery:'Next morning',contact:'',phone:'',email:'',color:'#0ea5e9',notes:'Example — tap Edit to change',active:true},
    {id:'S2',name:'Milk & bread',items:'Milk, bread, eggs',days:[1,2,3,4,5,6],time:'08:00',freq:'weekly',start:t,delivery:'Same day',contact:'',phone:'',email:'',color:'#f59e0b',notes:'Example — tap Edit to change',active:true},
    {id:'S3',name:'Confectionery wholesaler',items:'Chocolate, lollies, chips',days:[3],time:'15:00',freq:'weekly',start:t,delivery:'Friday',contact:'',phone:'',email:'',color:'#db2777',notes:'Example — tap Edit to change',active:true},
    {id:'S4',name:'Ice supplier',items:'Bags of ice',days:[5],time:'12:00',freq:'fortnightly',start:t,delivery:'Saturday',contact:'',phone:'',email:'',color:'#14b8a6',notes:'Example — every second week',active:true}]},
  supList(){return ls.json('fsn_suppliers',[])},
  supSave(l){ls.set('fsn_suppliers',JSON.stringify(l))},
  remList(){return ls.json('fsn_supreminders',[])},remSave(l){ls.set('fsn_supreminders',JSON.stringify(l))},
  oLog(){return ls.json('fsn_orderlog',{})},oLogSave(o){ls.set('fsn_orderlog',JSON.stringify(o))},
  supDue(s,ds){if(!s.active||!(s.days||[]).length)return false;const d=new Date(ds+'T12:00:00');if(!s.days.includes(d.getDay()))return false;if(s.freq==='fortnightly'){const a=new Date((s.start||ds)+'T12:00:00'),w=Math.floor((d-a)/(7*864e5));return ((w%2)+2)%2===0}if(s.freq==='monthly'){const a=new Date((s.start||ds)+'T12:00:00');return d.getDate()<=7&&d>=a}return true},
  dayTasks(ds){const log=this.oLog(),T=[];this.supList().forEach(s=>{if(this.supDue(s,ds))T.push({k:ds+'|'+s.id,s,title:s.name,items:s.items,time:s.time,color:s.color,done:log[ds+'|'+s.id]})});
    this.remList().filter(r=>this.remDue(r,ds)).forEach(r=>{const s=this.supList().find(x=>x.id===r.sid);T.push({k:ds+'|R'+r.id,s,rem:r,title:r.title||(s&&s.name)||'Reminder',items:r.note||(s&&s.items)||'',time:r.time||'',color:(s&&s.color)||'#7c3aed',done:log[ds+'|R'+r.id]})});
    return T.sort((a,b)=>(a.time||'99').localeCompare(b.time||'99'))},
  remDue(r,ds){if(!r.date||ds<r.date)return false;if(r.until&&ds>r.until)return false;const rep=r.repeat||'once';if(rep==='once')return ds===r.date;const a=new Date(r.date+'T12:00:00'),d=new Date(ds+'T12:00:00');if(rep==='monthly')return a.getDate()===d.getDate();if(a.getDay()!==d.getDay())return false;if(rep==='fortnightly')return Math.round((d-a)/(7*864e5))%2===0;return true},
  repTxt(r){return {once:'One time',weekly:'Every '+this.DOW[new Date(r.date+'T12:00:00').getDay()],fortnightly:'Every 2nd '+this.DOW[new Date(r.date+'T12:00:00').getDay()],monthly:'Monthly on the '+new Date(r.date+'T12:00:00').getDate()+this.ord(new Date(r.date+'T12:00:00').getDate())}[r.repeat||'once']},
  ord(n){return [,'st','nd','rd'][n%100>>3^1&&n%10]||'th'},
  nowHM(){return new Date().toLocaleTimeString('en-GB',{hour:'2-digit',minute:'2-digit',timeZone:'Australia/Sydney'})},
  fmtT(t){if(!t)return 'any time';const [h,m]=t.split(':').map(Number);return `${h%12||12}${m?':'+String(m).padStart(2,'0'):''} ${h<12?'am':'pm'}`},
  dueIn(t){if(!t)return '';const [h,m]=t.split(':').map(Number),[nh,nm]=this.nowHM().split(':').map(Number),d=(h*60+m)-(nh*60+nm);if(d<0)return `overdue by ${Math.floor(-d/60)?Math.floor(-d/60)+'h ':''}${-d%60}m`;return `in ${Math.floor(d/60)?Math.floor(d/60)+'h ':''}${d%60}m`},
  todayPending(){const t=todayIso();return this.dayTasks(t).filter(x=>!x.done)},
  supWarn(){const P=this.todayPending();if(!P.length)return '';const now=this.nowHM(),late=P.filter(x=>x.time&&x.time<now);
    return `<button type="button" class="sup-warn ${late.length?'late':''}" data-gosup><span class="sw-ic">${icon('truck')}</span><span class="sw-t"><b>${late.length?`${late.length} order${late.length>1?'s are':' is'} overdue`:`Order today: ${P.length} supplier${P.length>1?'s':''}`}</b><small>${P.map(x=>`${esc(x.items||x.title)} — ${esc(x.title)} by ${this.fmtT(x.time)}`).join(' · ')}</small></span><span class="sw-go">Open calendar ${icon('right')}</span></button>`},
  supTab(main){const st=this.sSt,t=todayIso();if(!st.month)st.month=t.slice(0,7);if(!st.day)st.day=t;const S=this.supList(),[y,m]=st.month.split('-').map(Number),first=new Date(y,m-1,1),days=new Date(y,m,0).getDate();
    const RL=this.remList().slice().sort((a,b)=>(a.date+a.time).localeCompare(b.date+b.time));
    const Td=this.dayTasks(t),pend=Td.filter(x=>!x.done),now=this.nowHM();
    let cal='';const off=(first.getDay()+6)%7;for(let i=0;i<off;i++)cal+='<span></span>';
    for(let dd=1;dd<=days;dd++){const ds=`${st.month}-${String(dd).padStart(2,'0')}`,T=this.dayTasks(ds);cal+=`<button type="button" data-sday="${ds}" class="${ds===st.day?'on':''} ${ds===t?'td':''} ${ds<t?'past':''}"><b>${dd}</b><span class="sc-dots">${T.slice(0,4).map(x=>`<i style="--c:${esc(x.color)}" class="${x.done?'dn':''}" title="${esc(x.title)}"></i>`).join('')}${T.length>4?`<em>+${T.length-4}</em>`:''}</span><span class="sc-names">${T.slice(0,2).map(x=>`<small style="--c:${esc(x.color)}">${esc(x.title)}</small>`).join('')}</span></button>`}
    const week=[];for(let i=1;i<=7;i++){const d=new Date(t+'T12:00:00');d.setDate(d.getDate()+i);const ds=d.toLocaleDateString('en-CA');week.push([ds,d,this.dayTasks(ds)])}
    const card=(x,ds,big)=>{const late=ds===t&&!x.done&&x.time&&x.time<now,subj=encodeURIComponent(`Order from ${C.brand.name} — ${new Date(ds+'T12:00:00').toLocaleDateString('en-AU',{weekday:'long',day:'numeric',month:'short'})}`),body=encodeURIComponent(`Hi${x.s&&x.s.contact?' '+x.s.contact:''},\n\nPlease send the following for ${C.brand.name}:\n\n${x.items||''}\n\nDeliver to: ${C.contact.address}\n\nThanks,\n${Profile.get().name}\n${C.contact.phone}`);
      return `<div class="so ${x.done?'done':''} ${late?'late':''} ${big?'big':''}" style="--c:${esc(x.color)}"><span class="so-ic">${icon(x.rem?'bell':'truck')}</span><div class="so-b"><b>${esc(x.title)}</b><span>${esc(x.items||'')}</span>${x.rem&&x.rem.repeat&&x.rem.repeat!=='once'?`<small class="so-rep">${icon('refresh')} ${this.repTxt(x.rem)}</small>`:''}<small>${icon('clock')} Order by <b>${this.fmtT(x.time)}</b>${ds===t&&!x.done&&x.time?` · <em>${this.dueIn(x.time)}</em>`:''}${x.s&&x.s.delivery?` · delivery ${esc(x.s.delivery)}`:''}</small>${x.done?`<small class="so-dn">${icon('check')} Ordered by ${esc(x.done.by)} at ${new Date(x.done.at).toLocaleTimeString('en-AU',{hour:'numeric',minute:'2-digit'})}</small>`:''}</div>
       <div class="so-a">${x.rem?`<button type="button" class="ib" data-red="${esc(x.rem.id)}" title="Edit order">${icon('edit')}</button>`:''}${x.s&&x.s.phone?`<a class="ib" href="tel:${esc(x.s.phone)}" title="Call">${icon('call')}</a>`:''}${x.s&&x.s.email?`<a class="ib" href="mailto:${esc(x.s.email)}?subject=${subj}&body=${body}" title="Email order">${icon('mail')}</a>`:''}${ds<=t?`<button type="button" class="adm-btn sm ${x.done?'':'pri'}" data-done="${esc(x.k)}">${x.done?'Undo':icon('check')+' Ordered'}</button>`:''}</div></div>`};
    const D=this.dayTasks(st.day);
    main.innerHTML=`<div class="dash"><div class="dash-top"><div><h3>Supplier orders</h3><p class="hint">Your ordering calendar — what to order, from which supplier, and by what time. Today’s orders also show as a reminder on the Dashboard.</p></div><div class="sa-btns"><button type="button" class="adm-btn sm" data-sadd>${icon('truck')} Add supplier</button><button type="button" class="adm-btn pri" data-rem>${icon('plus')} New order</button></div></div>
     <div class="dc so-today ${pend.some(x=>x.time&&x.time<now)?'late':''}"><div class="dc-h"><b>${icon('zap')} Today · ${new Date(t+'T12:00:00').toLocaleDateString('en-AU',{weekday:'long',day:'numeric',month:'long'})}</b><small>${Td.length?`${Td.length-pend.length} of ${Td.length} ordered`:''}</small></div>${Td.length?`<div class="so-prog"><i style="width:${(Td.length-pend.length)/Td.length*100}%"></i></div><div class="so-list">${Td.map(x=>card(x,t,true)).join('')}</div>`:this.noData('Nothing to order today 🎉')}</div>
     <div class="dgrid"><div class="dc span2"><div class="dc-h"><b>${icon('calendar')} ${first.toLocaleDateString('en-AU',{month:'long',year:'numeric'})}</b><span class="seg-t"><button type="button" data-smv="-1">${icon('left')}</button><button type="button" data-stoday>Today</button><button type="button" data-smv="1">${icon('right')}</button></span></div>
       <div class="sup-cal"><i>Mon</i><i>Tue</i><i>Wed</i><i>Thu</i><i>Fri</i><i>Sat</i><i>Sun</i>${cal}</div></div>
      <div class="dc"><div class="dc-h"><b>${icon('note')} ${st.day===t?'Today':new Date(st.day+'T12:00:00').toLocaleDateString('en-AU',{weekday:'long',day:'numeric',month:'short'})}</b><small>${D.length} order${D.length===1?'':'s'}</small></div>${D.length?`<div class="so-list">${D.map(x=>card(x,st.day)).join('')}</div>`:this.noData('No orders this day.')}<button type="button" class="adm-btn sm so-addday" data-remday>${icon('plus')} Add order on ${new Date(st.day+'T12:00:00').toLocaleDateString('en-AU',{weekday:'short',day:'numeric',month:'short'})}</button></div></div>
     <div class="dgrid"><div class="dc"><div class="dc-h"><b>${icon('activity')} Next 7 days</b></div><div class="wk">${week.map(([ds,d,T])=>`<button type="button" class="wk-d" data-sday="${ds}"><span class="wk-n"><b>${d.toLocaleDateString('en-AU',{weekday:'short'})}</b><small>${d.getDate()}</small></span><span class="wk-t">${T.length?T.map(x=>`<em style="--c:${esc(x.color)}">${esc(x.title)} · ${this.fmtT(x.time)}</em>`).join(''):'<small>Nothing</small>'}</span></button>`).join('')}</div></div>
      <div class="dc span2"><div class="dc-h"><b>${icon('list')} Orders you created</b><small>${RL.length}</small></div>${RL.length?`<div class="rl">${RL.map(r=>{const s=S.find(z=>z.id===r.sid);return `<div class="rl-r" style="--c:${esc((s&&s.color)||'#7c3aed')}"><i></i><div><b>${esc(r.title||(s&&s.name)||'Order')}</b><small>${esc(r.note||'')}</small></div><span><b>${new Date(r.date+'T12:00:00').toLocaleDateString('en-AU',{weekday:'short',day:'numeric',month:'short'})} · ${this.fmtT(r.time)}</b><small>${this.repTxt(r)}</small></span><button type="button" class="ib" data-red="${esc(r.id)}" title="Edit">${icon('edit')}</button><button type="button" class="ib del" data-rdel="${esc(r.id)}" title="Delete">${icon('trash')}</button></div>`}).join('')}</div>`:this.noData('No orders yet — tap “New order” to add one with a date and time.')}</div></div>
     <div class="dgrid"><div class="dc span3"><div class="dc-h"><b>${icon('truck')} Suppliers</b><small>${S.length}</small></div><div class="sup-grid">${S.map(s=>`<div class="sup ${s.active?'':'off'}" style="--c:${esc(s.color)}"><div class="sup-h"><span class="sup-av">${esc(Profile.initials(s.name))}</span><div><b>${esc(s.name)}</b><small>${esc(s.items||'')}</small></div></div><div class="sup-days">${[1,2,3,4,5,6,0].map(i=>`<i class="${(s.days||[]).includes(i)?'on':''}">${this.DOW[i][0]}</i>`).join('')}</div><small class="sup-m">${icon('clock')} by ${this.fmtT(s.time)} · ${s.freq==='fortnightly'?'every 2nd week':s.freq==='monthly'?'first week of month':'every week'}${s.phone?` · ${esc(s.phone)}`:''}</small>${s.notes?`<small class="sup-n">${esc(s.notes)}</small>`:''}<div class="sup-a"><button type="button" class="adm-btn sm" data-sed="${esc(s.id)}">${icon('edit')} Edit</button><button type="button" class="ib del" data-sdel="${esc(s.id)}" title="Delete">${icon('trash')}</button></div></div>`).join('')}</div></div></div></div>`;
    const redraw=()=>{const y2=main.scrollTop;this.supTab(main);main.scrollTop=y2;this.refreshBadges()};
    $$('[data-smv]',main).forEach(b=>b.onclick=()=>{const d=new Date(y,m-1+ +b.dataset.smv,1);st.month=d.toLocaleDateString('en-CA').slice(0,7);redraw()});
    $('[data-stoday]',main).onclick=()=>{st.month=t.slice(0,7);st.day=t;redraw()};
    $$('[data-sday]',main).forEach(b=>b.onclick=()=>{st.day=b.dataset.sday;st.month=st.day.slice(0,7);redraw()});
    $$('[data-done]',main).forEach(b=>b.onclick=()=>{const L=this.oLog(),k=b.dataset.done,[ds,id]=k.split('|');const x=this.dayTasks(ds).find(z=>z.k===k);if(L[k]){delete L[k];Activity.add('supplier',`Un-marked order: ${x.title} (${ds})`)}else{L[k]={by:Profile.get().name,at:Date.now()};Activity.add('supplier',`Ordered from ${x.title} for ${ds}${x.items?' — '+x.items:''}`);this.savedPop(`${x.title} marked as ordered`)}this.oLogSave(L);redraw()});
    $('[data-sadd]',main).onclick=()=>this.supEdit(null,redraw);
    $$('[data-sed]',main).forEach(b=>b.onclick=()=>this.supEdit(S.find(s=>s.id===b.dataset.sed),redraw));
    $$('[data-sdel]',main).forEach(b=>b.onclick=()=>{const s=S.find(x=>x.id===b.dataset.sdel);if(!cfx(`Delete ${s.name}?`))return;this.supSave(S.filter(x=>x!==s));Activity.add('supplier',`Deleted supplier ${s.name}`);this.savedPop(`Deleted ${s.name}`);redraw()});
    $('[data-rem]',main).onclick=()=>this.remEdit(null,redraw,st.day);
    $('[data-remday]',main).onclick=()=>this.remEdit(null,redraw,st.day);
    $$('[data-red]',main).forEach(b=>b.onclick=()=>this.remEdit(this.remList().find(r=>r.id===b.dataset.red),redraw));
    $$('[data-rdel]',main).forEach(b=>b.onclick=()=>{const L=this.remList(),r=L.find(z=>z.id===b.dataset.rdel);if(!cfx())return;this.remSave(L.filter(z=>z!==r));Activity.add('supplier',`Deleted order ${r.title||''} (${r.date})`);this.savedPop('Order deleted');redraw()});
  },
  supEdit(s,after){const isNew=!s,x=s?JSON.parse(JSON.stringify(s)):{id:'S'+Date.now().toString(36),name:'',items:'',days:[],time:'10:00',freq:'weekly',start:todayIso(),delivery:'',contact:'',phone:'',email:'',color:'#0ea5e9',notes:'',active:true};
    const m=this.modal(isNew?'New supplier':'Edit '+s.name,box=>{const I=(k,l,t='text',ph='')=>`<div class="adm-f"><label>${l}</label><input type="${t}" data-sk="${k}" value="${esc(x[k]||'')}" placeholder="${ph}"></div>`;
      box.innerHTML=`<div class="adm-grid2">${I('name','Supplier name','text','e.g. Coca-Cola Europacific')}${I('items','What you order from them','text','e.g. Water, soft drinks')}</div>
       <div class="adm-f"><label>Order days</label><div class="dchips">${[1,2,3,4,5,6,0].map(i=>`<button type="button" data-dw="${i}" class="${x.days.includes(i)?'on':''}">${this.DOW[i]}</button>`).join('')}</div></div>
       <div class="adm-grid2">${I('time','Order by (time)','time')}<div class="adm-f"><label>How often</label><select data-sk="freq">${[['weekly','Every week'],['fortnightly','Every 2nd week'],['monthly','First week of each month']].map(([v,l])=>`<option value="${v}" ${x.freq===v?'selected':''}>${l}</option>`).join('')}</select></div>${I('start','Starting from','date')}${I('delivery','Delivery (e.g. next morning)')}</div>
       <div class="adm-grid2">${I('contact','Contact person')}${I('phone','Phone','tel')}${I('email','Email (for ordering)','email')}<div class="adm-f"><label>Colour</label><input type="color" data-sk="color" value="${esc(x.color)}"></div></div>
       <div class="adm-f"><label>Notes</label><textarea data-sk="notes" rows="2">${esc(x.notes||'')}</textarea></div><label class="adm-tog"><input type="checkbox" data-sact ${x.active?'checked':''}> Active (show in the calendar)</label><p class="hint">Order days are optional — leave them empty if you only order on set dates (use “New order”).</p><div class="imp-st err" data-serr hidden></div>`;
      $$('[data-sk]',box).forEach(e=>e.oninput=e.onchange=()=>x[e.dataset.sk]=e.value);
      $$('[data-dw]',box).forEach(b=>b.onclick=()=>{const d=+b.dataset.dw;x.days=x.days.includes(d)?x.days.filter(z=>z!==d):[...x.days,d];b.classList.toggle('on')});
      $('[data-sact]',box).onchange=e=>x.active=e.target.checked},null,`<button type="button" class="adm-btn pri" data-ssave>${icon('save')} ${isNew?'Add supplier':'Save'}</button>`);
    const d=$('[data-mx].pri',m.ov);d&&d.remove();
    $('[data-ssave]',m.ov).onclick=()=>{const er=$('[data-serr]',m.ov),bad=t=>{er.hidden=false;er.textContent=t;er.scrollIntoView({block:'nearest'})};if(!x.name.trim())return bad('Enter the supplier name.');const L=this.supList(),i=L.findIndex(z=>z.id===x.id);if(x.notes&&/^Example/.test(x.notes)&&!isNew)x.notes='';if(i>-1)L[i]=x;else L.push(x);this.supSave(L);Activity.add('supplier',`${isNew?'Added':'Updated'} supplier ${x.name}`);this.savedPop(`${x.name} saved`);m.close();after&&after()};
  },
  remEdit(r,after,ds){const isNew=!r,S=this.supList(),x=r?{...r}:{id:Date.now().toString(36),date:ds&&ds>=todayIso()?ds:todayIso(),time:'10:00',sid:'',title:'',note:'',repeat:'once',until:''};let newName='';
    const m=this.modal(isNew?'New supplier order':'Edit order',box=>{box.innerHTML=`<p class="hint" style="margin-top:0">Pick the supplier, the date and time you need to place the order, and what to order. It will show on the calendar and on the Dashboard on that day.</p>
       <div class="adm-f"><label>Supplier</label><select data-rk="sid"><option value="">— Choose supplier —</option>${S.map(s=>`<option value="${esc(s.id)}" ${x.sid===s.id?'selected':''}>${esc(s.name)}</option>`).join('')}<option value="__new">+ New supplier…</option></select></div>
       <div class="adm-f" data-nwrap hidden><label>New supplier name</label><input type="text" data-newsup placeholder="e.g. Coca-Cola, Lion, Metcash"></div>
       <div class="adm-f"><label>What to order</label><textarea data-rk="note" rows="3" placeholder="e.g. 10 cases water 600ml, 5 cases Coke 1.25L">${esc(x.note||'')}</textarea></div>
       <div class="adm-grid2"><div class="adm-f"><label>Order date</label><input type="date" data-rk="date" value="${esc(x.date)}"></div><div class="adm-f"><label>Order by (time)</label><input type="time" data-rk="time" value="${esc(x.time)}"></div>
       <div class="adm-f"><label>Repeat</label><select data-rk="repeat">${[['once','Only this time'],['weekly','Every week (same day)'],['fortnightly','Every 2nd week'],['monthly','Every month (same date)']].map(([v,l])=>`<option value="${v}" ${x.repeat===v?'selected':''}>${l}</option>`).join('')}</select></div><div class="adm-f" data-uwrap ${x.repeat==='once'?'hidden':''}><label>Repeat until (optional)</label><input type="date" data-rk="until" value="${esc(x.until||'')}"></div></div>
       <div class="adm-f"><label>Title (optional)</label><input type="text" data-rk="title" value="${esc(x.title||'')}" placeholder="e.g. Christmas stock order"></div>
       <div class="imp-st err" data-rerr hidden></div>`;
      $$('[data-rk]',box).forEach(e=>e.oninput=e.onchange=()=>{x[e.dataset.rk]=e.value;if(e.dataset.rk==='sid')$('[data-nwrap]',box).hidden=e.value!=='__new';if(e.dataset.rk==='repeat')$('[data-uwrap]',box).hidden=e.value==='once'});
      $('[data-newsup]',box).oninput=e=>newName=e.target.value},null,`${isNew?'':`<button type="button" class="adm-btn danger" data-rdel2>${icon('trash')} Delete</button>`}<button type="button" class="adm-btn pri" data-rsave>${icon('save')} ${isNew?'Create order':'Save order'}</button>`);
    const d=$('[data-mx].pri',m.ov);d&&d.remove();
    const err=t=>{const e=$('[data-rerr]',m.ov);e.hidden=false;e.textContent=t;e.scrollIntoView({block:'nearest',behavior:'smooth'})};
    const dl=$('[data-rdel2]',m.ov);dl&&(dl.onclick=()=>{if(!cfx())return;this.remSave(this.remList().filter(z=>z.id!==x.id));this.savedPop('Order deleted');m.close();after&&after()});
    $('[data-rsave]',m.ov).onclick=()=>{
      if(x.sid==='__new'){if(!newName.trim())return err('Type the new supplier’s name.');const ns={id:'S'+Date.now().toString(36),name:newName.trim(),items:x.note||'',days:[],time:x.time,freq:'weekly',start:x.date,delivery:'',contact:'',phone:'',email:'',color:['#0ea5e9','#f59e0b','#db2777','#14b8a6','#7c3aed','#16a34a'][S.length%6],notes:'',active:true};this.supSave([...this.supList(),ns]);x.sid=ns.id;Activity.add('supplier',`Added supplier ${ns.name}`)}
      if(!x.sid&&!x.title.trim())return err('Choose a supplier (or type a title).');if(!x.date)return err('Pick the order date.');if(!x.note.trim())return err('Write what to order.');
      if(x.repeat==='once')x.until='';
      const L=this.remList(),i=L.findIndex(z=>z.id===x.id);if(i>-1)L[i]=x;else L.push(x);this.remSave(L);const sn=(this.supList().find(s=>s.id===x.sid)||{}).name||x.title;
      Activity.add('supplier',`${isNew?'Created':'Updated'} order: ${sn} on ${x.date} ${x.time}`);this.savedPop(`Order for ${sn} saved`);this.sSt.day=x.date;this.sSt.month=x.date.slice(0,7);m.close();after&&after()};
  },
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
  async finSave(e,del){if(FB.on&&!Role.can('finance')){Role.deny('You don\'t have Edit access to Finance.');throw new Error('Cancelled')}if(!await Ask.yes(del?`Delete this ${e.type}: ${e.category} ${money(+e.amount)}?`:`Save ${e.type}: ${e.category} ${money(+e.amount)}?`,[e.desc||'',e.date||''].filter(Boolean),del?'del':undefined))throw new Error('Cancelled');if(FB.on&&FB.user){const r=FB.db.collection('finance').doc(e.id);del?await r.delete():await r.set(e)}else{let l=ls.json('fsn_finance',[]);l=l.filter(x=>x.id!==e.id);if(!del)l.push(e);ls.set('fsn_finance',JSON.stringify(l))}},
  async financeTab(main){main.innerHTML='<p class="hint">Loading finance…</p>';let o=[],f=[];try{let cu;[o,f,cu]=await Promise.all([this.loadOrders(),this.finLoad(),this.cuLoad()]);this._finCu=cu.filter(x=>x.status!=='draft')}catch(e){main.innerHTML=`<p class="adm-err">${esc(e.message)}</p>`;return}this._fin={o,f};this.drawFinance(main,true)},
  drawFinance(main,anim){
    const st=this.fSt,[a,b]=this.dateRange(st),{o,f}=this._fin,q=st.q.toLowerCase();
    const ts=e=>+new Date(e.date+'T12:00:00');
    const rows=[...(this._finCu||[]).map(c=>({id:c.id,auto:2,t:+new Date(c.date+'T12:00:00'),date:c.date,type:'income',category:'In-store takings',desc:`Shift sheet · ${c.shift||''} · ${c.staff||''}`,amount:this.cuCalc(c).takings,method:'Till'})),...o.filter(x=>x.status!=='cancelled').map(x=>({id:x.id,auto:1,t:x.date,date:new Date(x.date).toISOString().slice(0,10),type:'income',category:'Online shop',desc:`Order ${x.id} · ${x.customer.name}`,amount:x.total,method:this.PML[x.payment.method]||x.payment.method})),...f.map(e=>({...e,t:ts(e)}))];
    const inR=rows.filter(r=>r.t>=a&&r.t<b),inc=inR.filter(r=>r.type==='income').reduce((n,r)=>n+ +r.amount,0),exp=inR.filter(r=>r.type==='expense').reduce((n,r)=>n+ +r.amount,0),onl=inR.filter(r=>r.auto).reduce((n,r)=>n+ +r.amount,0),oc=inR.filter(r=>r.auto).length;
    // monthly chart (last 6 months)
    const now=new Date(),M=[];for(let i=5;i>=0;i--){const d=new Date(now.getFullYear(),now.getMonth()-i,1),e=new Date(now.getFullYear(),now.getMonth()-i+1,1);const r=rows.filter(x=>x.t>=+d&&x.t<+e);M.push({l:d.toLocaleDateString('en-AU',{month:'short'}),lf:d.toLocaleDateString('en-AU',{month:'long',year:'numeric'}),i:r.filter(x=>x.type==='income').reduce((n,x)=>n+ +x.amount,0),e:r.filter(x=>x.type==='expense').reduce((n,x)=>n+ +x.amount,0)})}
    const ec={};inR.filter(r=>r.type==='expense').forEach(r=>ec[r.category]=(ec[r.category]||0)+ +r.amount);const ECOL=['#d7261e','#f59e0b','#2563eb','#7c3aed','#0d9488','#db2777','#16a34a','#475569','#ea580c','#0891b2'];
    const ic={};inR.filter(r=>r.type==='income').forEach(r=>ic[r.category]=(ic[r.category]||0)+ +r.amount);
    let T=inR.filter(r=>(!st.type||r.type===st.type)&&(!q||(r.desc+' '+r.category+' '+(r.method||'')).toLowerCase().includes(q)));T=this.sortBy(T,st,{date:r=>r.t,cat:r=>r.category,amt:r=>+r.amount*(r.type==='expense'?-1:1),type:r=>r.type});
    main.innerHTML=`<div class="dash${anim?'':' noanim'}"><div class="dash-top"><div><h3>Finance tracker</h3><p class="hint">Online orders are added automatically. Add your other income and expenses (stock, rent, wages…) to see your real profit.</p></div><div class="sa-btns">${this.rangeSel(st)}<button type="button" class="adm-btn sm" data-csv>${icon('download')} CSV</button><button type="button" class="adm-btn sm" data-fadd="expense">${icon('minus')} Expense</button><button type="button" class="adm-btn sm pri" data-fadd="income">${icon('plus')} Income</button></div></div>
     <div class="dks">${this.kc('trend',inc,'Income','#16a34a','money')}${this.kc('wallet',exp,'Expenses','#d7261e','money')}${this.kc('chart',inc-exp,'Profit','#2563eb','money',`<em class="${inc-exp>=0?'up':'down'}">${inc?Math.round((inc-exp)/inc*100)+'% margin':''}</em>`)}${this.kc('cart',onl,'Online shop sales','#f97316','money')}${this.kc('card',oc?onl/oc:0,'Mean order','#7c3aed','money')}${this.kc('database',inc/11,'GST in income (est.)','#475569','money')}</div>
     <div class="dgrid"><div class="dc span2 dc-fchart"><div class="dc-h"><b>${icon('chart')} Income vs expenses <small>last 6 months</small></b><span class="lg"><i style="background:#16a34a"></i>Income <i style="background:#d7261e"></i>Expenses <i style="background:#2563eb;border-radius:50%"></i>Profit</span></div>${this.finChart(M)}</div>
      <div class="dc"><div class="dc-h"><b>${icon('wallet')} Expenses by category</b></div>${Object.keys(ec).length?this.donut(Object.entries(ec).sort((x,y)=>y[1]-x[1]).map(([k,v],i)=>[k,v,ECOL[i%10]]),0,'',true):this.noData('No expenses in this period — add one with “− Expense”.')}</div>
      <div class="dc"><div class="dc-h"><b>${icon('trend')} Income by source</b></div>${this.hbars(Object.entries(ic).sort((x,y)=>y[1]-x[1]).map(([k,v],i)=>[k,v,['#16a34a','#0d9488','#2563eb','#7c3aed','#f59e0b','#db2777','#475569'][i%7]]))}</div>
      <div class="dc span2"><div class="dc-h"><b>${icon('database')} Profit & loss</b></div><ul class="fin">${Object.entries(ic).map(([k,v])=>`<li><span>${esc(k)}</span><b class="g">${money(v)}</b></li>`).join('')}<li class="tot"><span>Total income</span><b>${money(inc)}</b></li>${Object.entries(ec).map(([k,v])=>`<li><span>${esc(k)}</span><b class="m">− ${money(v)}</b></li>`).join('')}<li class="tot"><span>Total expenses</span><b>− ${money(exp)}</b></li><li class="tot"><span>Net profit</span><b style="color:${inc-exp>=0?'#16a34a':'#dc2626'}">${money(inc-exp)}</b></li></ul></div></div>
     <div class="dc"><div class="dc-h"><b>${icon('table')} Transactions</b><small>${T.length} in this period</small></div><div class="ft"><input type="search" data-fq placeholder="Search transactions…" value="${esc(st.q)}"><select data-ff="type"><option value="">Income & expenses</option><option value="income" ${st.type==='income'?'selected':''}>Income</option><option value="expense" ${st.type==='expense'?'selected':''}>Expenses</option></select></div>
     ${T.length?`<div class="dt-wrap"><table class="dt"><thead><tr>${this.sortTh(st,'date','Date')}${this.sortTh(st,'type','Type')}${this.sortTh(st,'cat','Category')}<th>Description</th><th>Method</th>${this.sortTh(st,'amt','Amount',1)}<th></th></tr></thead><tbody>${T.slice(0,st.n).map(r=>`<tr><td>${new Date(r.t).toLocaleDateString('en-AU',{day:'numeric',month:'short',year:'2-digit'})}</td><td><span class="pill" style="--s:${r.type==='income'?'#16a34a':'#d7261e'}">${r.type}</span></td><td>${esc(r.category)}</td><td>${esc(r.desc||'')}${r.auto===2?'<small>Automatic · from till cash-up</small>':r.auto?'<small>Automatic · from online shop</small>':''}</td><td>${esc(r.method||'')}</td><td class="r"><b class="${r.type==='income'?'pd':'neg'}">${r.type==='income'?'+':'−'} ${money(+r.amount)}</b></td><td class="r">${r.auto?'':`<button type="button" class="ib" data-fed="${esc(r.id)}" title="Edit">${icon('edit')}</button><button type="button" class="ib del" data-fdel="${esc(r.id)}" title="Delete">${icon('trash')}</button>`}</td></tr>`).join('')}</tbody></table></div>${T.length>st.n?`<button type="button" class="adm-btn sm" data-more style="margin-top:10px">Show more</button>`:''}`:this.noData('No transactions in this period — add income or an expense.')}</div></div>`;
    const redraw=(an=false)=>{const y=main.scrollTop;this.drawFinance(main,an);main.scrollTop=y};
    this.bindTbl(main,st,()=>redraw());this.countUp(main,anim);this.bindDonuts(main,anim,()=>{});
    const svg=$('.dc-fchart svg',main);svg&&$$('[data-m]',svg).forEach(g=>{const m=M[g.dataset.m];g.onmousemove=e=>{$$('[data-m]',svg).forEach(x=>x.classList.toggle('on',x===g));this.tip(e,`<b>${m.lf}</b><span style="color:#86efac">Income ${money(m.i)}</span><span style="color:#fca5a5">Expenses ${money(m.e)}</span><span>Profit ${money(m.i-m.e)}</span>`)};g.onmouseleave=()=>{g.classList.remove('on');this.untip()}});
    $$('[data-fadd]',main).forEach(b=>b.onclick=()=>this.finEntry({type:b.dataset.fadd},()=>redraw(true)));
    $$('[data-fed]',main).forEach(b=>b.onclick=()=>this.finEntry(f.find(x=>x.id===b.dataset.fed),()=>redraw()));
    $$('[data-fdel]',main).forEach(b=>b.onclick=async()=>{const e=f.find(x=>x.id===b.dataset.fdel);if(!e||!cfx(`Delete this ${e.type}: ${e.category} ${money(+e.amount)}?`))return;await this.finSave(e,true);f.splice(f.indexOf(e),1);Activity.add('finance',`Deleted ${e.type} ${e.category} ${money(+e.amount)}`);redraw()});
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
      const l=this._fin.f,i=l.findIndex(y=>y.id===x.id);if(i>-1)l[i]=x;else l.push(x);Activity.add('finance',`${isNew?'Added':'Updated'} ${x.type}: ${x.category} ${money(+x.amount)}`);toast(`${x.type==='income'?'Income':'Expense'} saved ✓`);m.close();after&&after()};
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
  field(f,obj){
    if(f.t==='group'){const fs=document.createElement('fieldset');fs.className='adm-group';fs.innerHTML=`<legend>${esc(f.l)}</legend>`;const g=document.createElement('div');g.className='adm-grid2';f.fields.forEach(x=>{const el=this.field(x,obj);if(['textarea','strings','image','list'].includes(x.t))el.style.gridColumn='1/-1';g.appendChild(el)});fs.appendChild(g);return fs}
    const wrap=document.createElement('div');wrap.className='adm-f';
    if(f.k==='contact.address')setTimeout(()=>AddrAC.attach($('input',wrap),{single:true}),0);
    const lab=f.l?`<label>${esc(f.l)}</label>`:'',help=f.h?`<small>${esc(f.h)}</small>`:'',val=f.k?getP(obj,f.k):undefined;
    const set=v=>{setP(obj,f.k,v);this.changed(f.l)};
    switch(f.t){
      case 'text':case 'date':case 'number':case 'time':{wrap.innerHTML=`${lab}<input type="${f.t}" value="${escRaw(val??'')}">${help}`;$('input',wrap).oninput=e=>set(e.target.value);break}
      case 'textarea':{wrap.innerHTML=`${lab}<textarea>${escRaw(val??'')}</textarea>${help}`;$('textarea',wrap).oninput=e=>set(e.target.value);break}
      case 'strings':{wrap.innerHTML=`${lab}<textarea>${esc((val||[]).join('\n'))}</textarea><small>One item per line.</small>`;$('textarea',wrap).oninput=e=>set(e.target.value.split('\n').map(s=>s.trim()).filter(Boolean));break}
      case 'toggle':{wrap.innerHTML=`<label class="adm-tog"><input type="checkbox" ${f.k.endsWith('closed')?(val?'checked':''):(val!==false?'checked':'')}> ${esc(f.l)}</label>`;$('input',wrap).onchange=e=>set(e.target.checked);break}
      case 'color':{wrap.innerHTML=`${lab}<div class="adm-color"><input type="color" value="${esc(/^#[0-9a-f]{6}$/i.test(val)?val:'#d7261e')}"><input type="text" value="${escRaw(val||'')}"></div>`;const[c,t]=$$('input',wrap);c.oninput=()=>{t.value=c.value;set(c.value)};t.oninput=()=>{if(/^#[0-9a-f]{6}$/i.test(t.value)){c.value=t.value;set(t.value)}};break}
      case 'select':{const OP=(f.opts||f.o).map(o=>Array.isArray(o)?o:[o,o]),cv=val==null||val===''?OP[0][0]:val;wrap.innerHTML=`${lab}<select>${OP.map(([v,l])=>`<option value="${escRaw(v)}" ${v===cv?'selected':''}>${esc(l)}</option>`).join('')}</select>`;$('select',wrap).onchange=e=>set(e.target.value);break}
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
          if(a==='dup'){if(f.max&&arr.length>=f.max)return toast(`Maximum ${f.max}.`);arr.splice(i+1,0,clone(it));this.structural('product',`Duplicated "${nm(it)}" in ${f.l}`);draw(i+1)}
          if(a==='del'&&cfx(`Delete "${nm(it)}"?`)){arr.splice(i,1);this.structural('delete',`Deleted "${nm(it)}" from ${f.l}`);draw()}});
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
      <p class="hint" style="margin-top:0">${FB.on?'<b>Live mode:</b> every change saves automatically and goes live for every visitor straight away.':'<b>Local mode:</b> every change saves automatically in this browser. To publish for everyone, download the website and upload the new <b>index.html</b> to your hosting.'}</p>
      <div style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:12px"><button type="button" class="adm-btn pri" data-dl>${icon('download')} Download website (index.html)</button></div>
      ${cfg&&!FIREBASE_CONFIG?`<label class="adm-tog" style="margin-bottom:12px"><input type="checkbox" data-bake checked> Include Firebase settings in the download (live mode for everyone)</label>`:''}
    </fieldset>
    <fieldset class="adm-group"><legend>Backup</legend>
      <p class="hint" style="margin-top:0">Content size: ${(size/1024).toFixed(0)} KB</p><div class="adm-meter"><i style="width:${pct}%;background:${pct>80?'#dc2626':'#16a34a'}"></i></div><small style="color:#8a837a">Keep under 1 MB for live mode — image links keep it small.</small>
      <div style="display:flex;gap:8px;flex-wrap:wrap;margin:12px 0"><button type="button" class="adm-btn" data-exp>${icon('download')} Export content (.json)</button><label class="adm-btn">${icon('upload')} Import content<input type="file" accept="application/json,.json" hidden data-imp></label><button type="button" class="adm-btn danger" data-reset>Reset to original content</button></div>
    </fieldset>
    ${FB.on?'':`<fieldset class="adm-group"><legend>Staff login</legend><div class="adm-grid2"><div class="adm-f" style="grid-column:1/-1"><label>Login email</label><input type="email" data-lem value="${esc(this.loginEmail())}"></div><div class="adm-f"><label>New password (at least 4 characters)</label><input type="password" data-pin autocomplete="new-password"></div><div class="adm-f"><label>Repeat new password</label><input type="password" data-pin2 autocomplete="new-password"></div></div><button type="button" class="adm-btn" data-setpin>${icon('lock')} Update login</button><small style="color:#8a837a;display:block;margin:8px 0 12px">This login protects the editor in this browser. For individual staff accounts on every device, use live mode (Firebase) below.</small></fieldset>`}
    <fieldset class="adm-group"><legend>Live mode (Firebase)</legend>
      <p class="hint" style="margin-top:0">Optional. With a free Firebase project, edits go live instantly, staff sign in with email + password, and the activity log and notifications are shared between all staff.</p>
      <ol style="font-size:.86rem;padding-left:18px;margin:0 0 10px"><li>Create a project at console.firebase.google.com and add a Web app.</li><li>Turn on <b>Authentication → Email/Password</b> and add each staff member.</li><li>Create a <b>Firestore database</b> and paste these rules:</li></ol>
      <div class="adm-code">rules_version = '2';
service cloud.firestore {
  match /databases/{db}/documents {
    // ---- who is signed in, and what the super admin lets them do ----
    function signedIn() { return request.auth != null; }
    function owner()    { return signedIn() && request.auth.token.email == 'niloy.fall16@gmail.com'; }
    function me()       { return get(/databases/$(db)/documents/users/$(request.auth.uid)).data; }
    function active()   { return signedIn() && exists(/databases/$(db)/documents/users/$(request.auth.uid)) && me().active == true; }
    function staff()    { return owner() || active(); }
    function can(a)     { return owner() || (active() && me().perms[a] == 'edit'); }
    function see(a)     { return owner() || (active() && me().perms[a] in ['view','edit']); }

    // ---- website: everyone reads ----
    match /settings/{id}      { allow read: if true;
                                allow write: if can('website') || (id == 'specials' && can('shop')) || (id == 'shop' && (can('shop') || can('delivery'))); }
    match /categories/{id}    { allow read: if true; allow write: if can('shop'); }
    match /products/{id}      { allow read: if true; allow write: if can('shop'); }
    match /deliveryAreas/{id} { allow read: if true; allow write: if can('delivery'); }
    match /logins/{id}        { allow read: if true; allow write: if owner(); }

    // ---- orders: customers can place one ----
    match /orders/{id} {
      allow create: if request.resource.data.keys().hasAll(['id','date','customer','items','total'])
                    && request.resource.data.total is number
                    && request.resource.data.items.size() > 0
                    && request.resource.data.items.size() &lt; 200;
      allow read: if staff();
      allow update: if can('orders');
      allow delete: if owner();
    }

    // ---- team (super admin only) ----
    match /users/{uid}  { allow read: if signedIn() && (request.auth.uid == uid || owner()); allow write: if owner(); }
    match /staff/{uid}  { allow read: if staff(); allow write: if signedIn() && request.auth.uid == uid; }

    // ---- everything else: read if active, change with Edit access ----
    match /cashups/{id}          { allow read: if staff(); allow create, update: if can('till'); allow delete: if can('finance'); }
    match /finance/{id}          { allow read: if staff(); allow write: if can('finance'); }
    match /paperwork/{id}        { allow read: if staff(); allow write: if can('docs'); }
    match /counters/{id}         { allow read, write: if staff(); }
    match /suppliers/{id}        { allow read: if staff(); allow write: if can('suppliers'); }
    match /supplierOrders/{id}   { allow read: if staff(); allow write: if can('suppliers'); }
    match /supplierOrderLog/{id} { allow read: if staff(); allow write: if see('suppliers'); }
    match /activity/{id}         { allow read, create: if staff(); allow update, delete: if owner(); }
  }
}</div>
      ${FB.on&&FB.user?`<div class="fb-mig"><b>${icon('database')} Connected as ${esc(FB.user.email)}</b><p class="hint">Copy everything saved in this browser (finance, shift sheets, local orders, activity, suppliers, paperwork, website content) up to Firebase. Safe to run more than once — nothing is duplicated.</p><button type="button" class="adm-btn pri" data-fbmig>${icon('upload')} Copy this browser's data to Firebase</button><div data-fbmigst class="hint"></div></div>`:''}
      <div class="adm-f"><label>4. Paste the Firebase web config</label><textarea data-fbcfg placeholder='{"apiKey":"…","authDomain":"…","projectId":"…","appId":"…"}'>${cfg?esc(JSON.stringify(cfg,null,1)):''}</textarea></div>
      <div style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:12px"><button type="button" class="adm-btn dk" data-fbsave>${icon('database')} Connect Firebase</button>${cfg&&!FIREBASE_CONFIG?`<button type="button" class="adm-btn danger" data-fboff>Disconnect</button>`:''}</div>
      <small style="color:#8a837a;display:block;margin-bottom:12px">After connecting: sign in, make one change to upload the content, then download the website with Firebase included and upload that file to your hosting.</small>
    </fieldset>`;
    $('[data-dl]',w).onclick=()=>downloadSite(!!$('[data-bake]',w)?.checked);
    const mg=$('[data-fbmig]',w);mg&&(mg.onclick=async()=>{const stt=$('[data-fbmigst]',w);mg.disabled=true;
      try{DB.last={};Cloud.last={};const n=await DB.seed(t=>stt.textContent=t);stt.textContent=`✓ Done — ${n} rows saved to the database.`;Activity.add('settings',`Uploaded ${n} rows from this browser to the database`)}catch(e){stt.textContent='Stopped: '+DB.why(e)}mg.disabled=false});
    $('[data-exp]',w).onclick=()=>{dl(new Blob([JSON.stringify(C,null,2)],{type:'application/json'}),'firestation-content-'+todayIso()+'.json');Activity.add('settings','Exported a content backup')};
    $('[data-imp]',w).onchange=async e=>{const file=e.target.files[0];if(!file)return;try{const d=JSON.parse(await file.text());if(!d.brand||!d.hero)throw 0;C=withDefaults(merge(clone(BAKED),d));this.structural('import',`Imported content from ${file.name}`);this.renderTab()}catch(x){toast('That file is not a valid content export.')}};
    $('[data-reset]',w).onclick=()=>{if(!cfx('Reset ALL content to the original version? This saves straight away.'))return;C=withDefaults(clone(BAKED));this.structural('reset','Reset all content to the original version');this.renderTab()};
    const ldi=$('[data-loadsecs]',w);if(ldi)ldi.onchange=()=>{const v=Math.max(1,Math.min(10,parseFloat(ldi.value)||2.5));ldi.value=v;ls.set(LS_LOADSECS,String(v));Activity.add('settings',`Set the login loading screen to ${v} seconds`)};
    const sp=$('[data-setpin]',w);if(sp)sp.onclick=()=>{const em=$('[data-lem]',w).value.trim(),v=$('[data-pin]',w).value,v2=$('[data-pin2]',w).value;if(!/^\S+@\S+\.\S+$/.test(em))return toast('Enter a valid email address.');if(v||v2){if(v.length<4)return toast('Password must be at least 4 characters.');if(v!==v2)return toast('The two passwords do not match.');ls.set(LS_PIN,v)}ls.set(LS_LOGIN_EMAIL,em);$('[data-pin]',w).value=$('[data-pin2]',w).value='';Activity.add('settings','Updated the staff login');this.savedPop('Staff login updated')};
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
const hideLoader=()=>$('#loader').classList.add('done'),lmsg=t=>{const m=$('#loader .lmsg');if(m)m.textContent=t};
Admin.root=$('#admin-root');
(async()=>{
  if(fbConfig()){lmsg('Loading…');const slow=setTimeout(()=>lmsg('Still connecting to the database…'),3500);
    let ok=false,err='';try{ok=await Promise.race([DB.start(),new Promise((_,rej)=>setTimeout(()=>rej(new Error('The database took too long to answer.')),15000))])}catch(e){err=DB.why(e)}
    clearTimeout(slow);renderAll();if(!location.hash.startsWith('#admin'))scrollTo(0,0);hideLoader();
    if(err){DB.set(DB.state==='connecting'?'offline':DB.state,err);toast('⚠ '+err+' Showing the last saved copy.',7000)}
  }else{renderAll();if(!location.hash.startsWith('#admin'))scrollTo(0,0);if(document.readyState==='complete')setTimeout(hideLoader,300);else addEventListener('load',()=>setTimeout(hideLoader,250));setTimeout(hideLoader,2500)}
  if(location.hash.startsWith('#admin'))Admin.open(location.hash.split('/')[1],true);
})();
if(document.fonts&&document.fonts.ready)document.fonts.ready.then(()=>initCans());
})();
