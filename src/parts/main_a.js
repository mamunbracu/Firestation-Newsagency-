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
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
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
(function(){const S=C.sections=C.sections||[];[['glance',0],['specials',1]].forEach(([id,i])=>{if(!S.some(s=>s.id===id))S.splice(i,0,{id,show:true})})})();
(C.shop.items||[]).forEach(c=>{if(!c.id)c.id=slug(c.title)});
const src=v=>!v?'':(String(v).startsWith('asset:')?(window.ASSETS&&ASSETS[v.slice(6)])||'':v);
const isExt=h=>/^(https?:)?\/\//i.test(h||'');
const normHref=h=>{h=String(h||'#/');if(h==='#'||h==='#home')return '#/';if(/^#[a-z]/i.test(h)&&h!=='#admin')return '#/'+h.slice(1);return h};
const slug=s=>String(s||'').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/&/g,' and ').replace(/[^a-z0-9]+/g,'-').replace(/^-+|-+$/g,'')||'item';
const linkAttrs=h=>{h=normHref(h);return `href="${esc(h)}"${isExt(h)?' target="_blank" rel="noopener"':''}`};
const telOf=p=>{const t=String(p||'').replace(/[^\d+]/g,'');return t.startsWith('0')?'+61'+t.slice(1):t};
