/* ---------------- icons ---------------- */
const IC={
 user:'<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>',
 users:'<circle cx="9" cy="8" r="3.5"/><path d="M2 20a7 7 0 0 1 14 0"/><path d="M16 4.5a3.5 3.5 0 0 1 0 7M22 20a7 7 0 0 0-4-6.3"/>',
 tag:'<path d="M20.6 13.4 13.4 20.6a2 2 0 0 1-2.8 0L3 13V3h10l7.6 7.6a2 2 0 0 1 0 2.8z"/><circle cx="7.5" cy="7.5" r="1.5"/>',
 percent:'<path d="M19 5 5 19"/><circle cx="6.5" cy="6.5" r="2.5"/><circle cx="17.5" cy="17.5" r="2.5"/>',
 zap:'<path d="M13 2 3 14h9l-1 8 10-12h-9z"/>',
 kanban:'<rect x="3" y="3" width="18" height="18" rx="2"/><path d="M8 7v7M12 7v4M16 7v9"/>',
 list:'<path d="M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01"/>',
 note:'<path d="M4 4h16v12l-4 4H4z"/><path d="M16 20v-4h4M8 9h8M8 13h5"/>',
 wallet:'<path d="M20 7V5a2 2 0 0 0-2-2H5a2 2 0 0 0 0 4h15v13H5a2 2 0 0 1-2-2V5"/><path d="M16 13h2"/>',
 table:'<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M3 10h18M3 15h18M9 4v16"/>',
 trend:'<path d="M3 17l6-6 4 4 8-8"/><path d="M15 7h6v6"/>',
 minus:'<path d="M5 12h14"/>',
 refresh:'<path d="M21 12a9 9 0 1 1-2.6-6.4L21 8"/><path d="M21 3v5h-5"/>',
 chart:'<path d="M3 3v18h18"/><path d="M7 16v-5M12 16V7M17 16v-8"/>',
 ticket:'<path d="M3 7a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v3a2 2 0 0 0 0 4v3a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-3a2 2 0 0 0 0-4z"/><path d="M14 5v2M14 11v2M14 17v2"/>',
 news:'<path d="M4 22h16a2 2 0 0 0 2-2V4a2 2 0 0 0-2-2H8a2 2 0 0 0-2 2v16a2 2 0 0 1-4 0v-9a2 2 0 0 1 2-2h2"/><path d="M18 14h-8M15 18h-5M10 6h8v4h-8z"/>',
 pen:'<path d="M12 20h9"/><path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4z"/>',
 candy:'<path d="M9.6 6.6a4.2 4.2 0 0 1 7.8 7.8l-3 3a4.2 4.2 0 0 1-7.8-7.8z"/><path d="M6.6 9.6 3 8l1-3 3 1M17.4 14.4 21 16l-1 3-3-1M10 9l5 5"/>',
 drink:'<path d="M5 8h14l-1.6 13H6.6z"/><path d="M12 8l2-6h3M5.5 12h13"/>',
 cart:'<circle cx="9" cy="20" r="1.4"/><circle cx="18" cy="20" r="1.4"/><path d="M2 3h3l2.7 12.4a2 2 0 0 0 2 1.6h8a2 2 0 0 0 2-1.6L21.5 8H6"/>',
 box:'<path d="M21 8 12 3 3 8v8l9 5 9-5z"/><path d="m3 8 9 5 9-5M12 13v8M7.5 5.5l9 5"/>',
 gift:'<rect x="3" y="8" width="18" height="4" rx="1"/><path d="M5 12v9h14v-9M12 8v13M12 8S10.5 3 8 4s.5 4 4 4M12 8s1.5-5 4-4-.5 4-4 4"/>',
 card:'<rect x="2" y="5" width="20" height="14" rx="2"/><path d="M2 10h20M6 15h4"/>',
 phone:'<rect x="6" y="2" width="12" height="20" rx="2.5"/><path d="M11 18h2"/>',
 train:'<rect x="4" y="3" width="16" height="15" rx="3"/><path d="M4 11h16M8 22l2-4M16 22l-2-4"/><circle cx="8.5" cy="14.5" r=".6"/><circle cx="15.5" cy="14.5" r=".6"/>',
 printer:'<path d="M6 9V2h12v7M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2"/><rect x="6" y="14" width="12" height="8" rx="1"/>',
 tool:'<path d="M14.7 6.3a4 4 0 0 0 5 5L21 13l-8 8-3-3 8-8M14.7 6.3 13 4.6a4 4 0 0 0-5.7 5.7L3 14.6 6.4 18l4.3-4.3"/>',
 sparkles:'<path d="M12 3l1.8 4.7L18.5 9.5 13.8 11.3 12 16l-1.8-4.7L5.5 9.5l4.7-1.8z"/><path d="M19 15l.8 2.2L22 18l-2.2.8L19 21l-.8-2.2L16 18l2.2-.8zM5 2l.6 1.4L7 4l-1.4.6L5 6l-.6-1.4L3 4l1.4-.6z"/>',
 atm:'<rect x="2" y="6" width="20" height="12" rx="2"/><circle cx="12" cy="12" r="2.5"/><path d="M6 10v4M18 10v4"/>',
 bag:'<rect x="4" y="7" width="16" height="13" rx="2"/><path d="M9 7V4h6v3M9 11v5M15 11v5"/>',
 truck:'<path d="M1 4h14v12H1zM15 8h4l4 4v4h-8"/><circle cx="5.5" cy="18" r="2"/><circle cx="18.5" cy="18" r="2"/>',
 star:'<path d="m12 2 3.1 6.3 6.9 1-5 4.9 1.2 6.8L12 17.8 5.8 21l1.2-6.8-5-4.9 6.9-1z"/>',
 clock:'<circle cx="12" cy="12" r="10"/><path d="M12 6v6l4 2"/>',
 pin:'<path d="M12 22s8-7.5 8-13a8 8 0 0 0-16 0c0 5.5 8 13 8 13z"/><circle cx="12" cy="9" r="3"/>',
 mail:'<rect x="2" y="4" width="20" height="16" rx="2"/><path d="m22 6-10 7L2 6"/>',
 call:'<path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1.9.4 1.8.7 2.7a2 2 0 0 1-.5 2.1L8 9.8a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.4c.9.3 1.8.6 2.7.7a2 2 0 0 1 1.7 2z"/>',
 flame:'<path d="M12 2c1 3.5 5 5.5 5 11a5 5 0 0 1-10 0c0-2.4 1.2-3.8 2.3-4.8.2 1.8 1 2.8 2.2 3.1C11 8.5 11 5.5 12 2z"/>',
 home:'<path d="M3 10l9-7 9 7v10a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><path d="M9 22V12h6v10"/>',
 clean:'<path d="M3 21h18M7 21V10h6v11M8 10V6h4v4M12 6h3M17 4l2-1M17 7h3M17 10l2 1"/>',
 snow:'<path d="M12 2v20M2 12h20M4.9 4.9l14.2 14.2M19.1 4.9 4.9 19.1"/>',
 check:'<path d="M20 6 9 17l-5-5"/>',
 arrow:'<path d="M5 12h14M13 6l6 6-6 6"/>',
 up:'<path d="M12 19V5M6 11l6-6 6 6"/>',
 down:'<path d="M12 5v14M6 13l6 6 6-6"/>',
 left:'<path d="M15 6l-6 6 6 6"/>', right:'<path d="M9 6l6 6-6 6"/>',
 x:'<path d="M18 6 6 18M6 6l12 12"/>',
 plus:'<path d="M12 5v14M5 12h14"/>',
 trash:'<path d="M3 6h18M8 6V4h8v2M6 6l1 15h10l1-15"/>',
 copy:'<rect x="9" y="9" width="12" height="12" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/>',
 upload:'<path d="M12 16V4M6 10l6-6 6 6M4 20h16"/>',
 download:'<path d="M12 4v12M6 10l6 6 6-6M4 20h16"/>',
 edit:'<path d="M12 20h9"/><path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4z"/>',
 lock:'<rect x="4" y="11" width="16" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/>',
 eye:'<path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
 save:'<path d="M5 3h11l5 5v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2z"/><path d="M7 3v5h8M7 21v-7h10v7"/>',
 palette:'<circle cx="13.5" cy="6.5" r="1"/><circle cx="17.5" cy="10.5" r="1"/><circle cx="8.5" cy="7.5" r="1"/><circle cx="6.5" cy="12.5" r="1"/><path d="M12 2a10 10 0 0 0 0 20c1.1 0 2-.9 2-2 0-.5-.2-1-.5-1.3-.3-.4-.5-.8-.5-1.3 0-1.1.9-2 2-2h2.4A5.6 5.6 0 0 0 22 9.8C22 5.5 17.5 2 12 2z"/>',
 menu:'<path d="M3 6h18M3 12h18M3 18h18"/>',
 layers:'<path d="m12 2 10 5-10 5L2 7z"/><path d="m2 12 10 5 10-5M2 17l10 5 10-5"/>',
 image:'<rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="9" cy="9" r="2"/><path d="m21 15-5-5L5 21"/>',
 info:'<circle cx="12" cy="12" r="10"/><path d="M12 16v-4M12 8h.01"/>',
 shield:'<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/>',
 database:'<ellipse cx="12" cy="5" rx="9" ry="3"/><path d="M3 5v14c0 1.7 4 3 9 3s9-1.3 9-3V5M3 12c0 1.7 4 3 9 3s9-1.3 9-3"/>',
 logout:'<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9"/>',
 globe:'<circle cx="12" cy="12" r="10"/><path d="M2 12h20M12 2a15 15 0 0 1 0 20M12 2a15 15 0 0 0 0 20"/>',
 heart:'<path d="M19 14c1.5-1.5 3-3.3 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.8 0-3 .5-4.5 2-1.5-1.5-2.7-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4 3 5.5l7 7z"/>',
 sun:'<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>',
 moon:'<path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z"/>',
 search:'<circle cx="11" cy="11" r="7"/><path d="m21 21-4.3-4.3"/>',
 bell:'<path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9M10.3 21a1.9 1.9 0 0 0 3.4 0"/>',
 activity:'<path d="M22 12h-4l-3 9L9 3l-3 9H2"/>',
 grid:'<rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/>',
 rotate:'<path d="M21 12a9 9 0 1 1-3-6.7L21 8M21 3v5h-5"/>',
 calendar:'<rect x="3" y="4" width="18" height="18" rx="2"/><path d="M16 2v4M8 2v4M3 10h18"/>',
 sidebar:'<rect x="3" y="3" width="18" height="18" rx="2"/><path d="M9 3v18M15 9l-3 3 3 3"/>',
 shopbag:'<path d="M5 7h14l-1.2 13.2a2 2 0 0 1-2 1.8H8.2a2 2 0 0 1-2-1.8z"/><path d="M9 10V6a3 3 0 0 1 6 0v4"/>',
 settings:'<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 0 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 0 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 0 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 0 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/>',
 facebook:'<path d="M18 2h-3a5 5 0 0 0-5 5v3H7v4h3v8h4v-8h3l1-4h-4V7a1 1 0 0 1 1-1h3z"/>',
 instagram:'<rect x="2" y="2" width="20" height="20" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.5" cy="6.5" r=".6"/>',
 tiktok:'<path d="M16 3c.5 2.5 2.2 4 5 4.2v3.4c-1.8 0-3.5-.6-5-1.6V15a6 6 0 1 1-6-6v3.4a2.6 2.6 0 1 0 2.6 2.6V3z"/>',
 youtube:'<rect x="2" y="5" width="20" height="14" rx="4"/><path d="m10 9 5 3-5 3z"/>',
 google:'<path d="M21 12.2c0-.7-.1-1.3-.2-1.9H12v3.6h5.1a4.4 4.4 0 0 1-1.9 2.9v2.4h3a9 9 0 0 0 2.8-7z"/><path d="M12 21c2.5 0 4.6-.8 6.2-2.3l-3-2.4c-.8.6-1.9 1-3.2 1-2.5 0-4.6-1.7-5.3-3.9H3.6v2.4A9 9 0 0 0 12 21zM6.7 13.4a5.4 5.4 0 0 1 0-3.4V7.6H3.6a9 9 0 0 0 0 8.2zM12 6.6c1.4 0 2.6.5 3.6 1.4l2.7-2.7A9 9 0 0 0 3.6 7.6L6.7 10c.7-2.1 2.8-3.4 5.3-3.4z"/>'
};
const icon=(n,cls='')=>`<svg class="ico ${cls}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${IC[n]||IC.star}</svg>`;
const ICON_NAMES=Object.keys(IC).filter(k=>!['check','arrow','up','down','left','right','x','plus','trash','copy','upload','download','edit','lock','eye','save','menu','logout','facebook','instagram','tiktok','youtube','google','sun','moon','search','bell','sidebar','rotate'].includes(k));

/* ---------------- logo library ---------------- */
let uidN=0; const uid=()=>'u'+(++uidN)+Math.random().toString(36).slice(2,6);
const FONT=`font-family="Bricolage Grotesque, Arial Black, Arial, sans-serif"`;
const FL='M12 2c1 3.5 5 5.5 5 11a5 5 0 0 1-10 0c0-2.4 1.2-3.8 2.3-4.8.2 1.8 1 2.8 2.2 3.1C11 8.5 11 5.5 12 2z';
const LOGOS={
 badge:{name:'Station badge',wide:false,svg:b=>{const u=uid();const t=`${b.logoLine1} • ${b.logoLine2} • `;return `<svg viewBox="0 0 120 120" xmlns="http://www.w3.org/2000/svg"><defs><path id="${u}" d="M60,60 m-42,0 a42,42 0 1,1 84,0 a42,42 0 1,1 -84,0"/><radialGradient id="g${u}" cx=".35" cy=".3"><stop offset="0" stop-color="#fff" stop-opacity=".35"/><stop offset=".6" stop-color="#fff" stop-opacity="0"/></radialGradient></defs><circle cx="60" cy="60" r="58" fill="${b.primary}"/><circle cx="60" cy="60" r="58" fill="url(#g${u})"/><circle cx="60" cy="60" r="51" fill="none" stroke="#fff" stroke-width="1.6" stroke-dasharray="2 3" opacity=".8"/><circle cx="60" cy="60" r="33" fill="${b.dark}"/><text ${FONT} font-weight="800" font-size="11" fill="#fff"><textPath href="#${u}" textLength="262" lengthAdjust="spacing">${esc(t)}</textPath></text><g transform="translate(46 36) scale(1.15)"><path d="${FL}" fill="${b.accent}"/><path d="M12 9c.6 2 2.5 3 2.5 6a2.5 2.5 0 0 1-5 0c0-1.3.7-2 1.3-2.6.1 1 .5 1.5 1.2 1.7C11.5 12.5 11.5 10.6 12 9z" fill="${b.primary}"/></g><text x="60" y="82" text-anchor="middle" ${FONT} font-weight="800" font-size="7.5" letter-spacing="1.5" fill="#fff">EST ${esc(b.since)}</text></svg>`}},
 shield:{name:'Fire shield',wide:false,svg:b=>`<svg viewBox="0 0 120 120" xmlns="http://www.w3.org/2000/svg"><path d="M60 4 106 20v38c0 30-21 48-46 58C35 106 14 88 14 58V20z" fill="${b.primary}"/><path d="M60 12 98 25v33c0 25-17 40-38 49C39 98 22 83 22 58V25z" fill="none" stroke="#fff" stroke-width="2" opacity=".85"/><text x="60" y="66" text-anchor="middle" ${FONT} font-weight="800" font-size="34" fill="#fff" letter-spacing="-1">${esc(b.initials)}</text><g transform="translate(48 18)"><path d="${FL}" fill="${b.accent}"/></g><rect x="6" y="74" width="108" height="20" rx="4" fill="${b.dark}"/><text x="60" y="88" text-anchor="middle" ${FONT} font-weight="800" font-size="9.5" letter-spacing="1.2" fill="${b.accent}">${esc(b.logoLine2)}</text></svg>`},
 monogram:{name:'Monogram',wide:false,svg:b=>`<svg viewBox="0 0 120 120" xmlns="http://www.w3.org/2000/svg"><circle cx="60" cy="60" r="58" fill="${b.accent}"/><circle cx="60" cy="60" r="50" fill="${b.dark}"/><text x="60" y="76" text-anchor="middle" ${FONT} font-weight="800" font-size="46" fill="${b.primary}" letter-spacing="-2">${esc(b.initials)}</text><circle cx="88" cy="34" r="8" fill="${b.primary}"/></svg>`},
 paper:{name:'Newspaper',wide:false,svg:b=>`<svg viewBox="0 0 120 120" xmlns="http://www.w3.org/2000/svg"><rect x="4" y="4" width="112" height="112" rx="28" fill="${b.primary}"/><g transform="rotate(-8 60 60)"><rect x="26" y="26" width="68" height="72" rx="6" fill="#fff"/><rect x="33" y="34" width="54" height="10" rx="2" fill="${b.dark}"/><rect x="33" y="50" width="24" height="20" rx="2" fill="${b.accent}"/><rect x="62" y="51" width="25" height="4" rx="2" fill="#ccc"/><rect x="62" y="59" width="25" height="4" rx="2" fill="#ccc"/><rect x="62" y="67" width="18" height="4" rx="2" fill="#ccc"/><rect x="33" y="77" width="54" height="4" rx="2" fill="#ccc"/><rect x="33" y="85" width="40" height="4" rx="2" fill="#ccc"/></g><text x="60" y="44" text-anchor="middle" ${FONT} font-weight="800" font-size="8" fill="#fff" transform="rotate(-8 60 60)" letter-spacing="1">${esc(b.initials)} NEWS</text></svg>`},
 wordmark:{name:'Wordmark',wide:true,svg:b=>`<svg viewBox="0 0 330 72" xmlns="http://www.w3.org/2000/svg"><rect x="2" y="4" width="64" height="64" rx="18" fill="${b.primary}"/><g transform="translate(14 14) scale(1.65)"><path d="${FL}" fill="${b.accent}"/></g><text x="80" y="40" ${FONT} font-weight="800" font-size="31" fill="#fff" letter-spacing="-.5">${esc(b.logoLine1)}</text><text x="81" y="62" ${FONT} font-weight="700" font-size="13.5" fill="${b.accent}" letter-spacing="6.2">${esc(b.logoLine2)}</text></svg>`},
 ticket:{name:'Ticket stub',wide:true,svg:b=>`<svg viewBox="0 0 330 72" xmlns="http://www.w3.org/2000/svg"><path d="M8 4h314a4 4 0 0 1 4 4v18a10 10 0 0 0 0 20v18a4 4 0 0 1-4 4H8a4 4 0 0 1-4-4V46a10 10 0 0 0 0-20V8a4 4 0 0 1 4-4z" fill="${b.primary}"/><path d="M78 10v52" stroke="#fff" stroke-width="2" stroke-dasharray="4 4" opacity=".7"/><text x="41" y="47" text-anchor="middle" ${FONT} font-weight="800" font-size="28" fill="${b.accent}">${esc(b.initials)}</text><text x="92" y="38" ${FONT} font-weight="800" font-size="26" fill="#fff">${esc(b.logoLine1)}</text><text x="93" y="58" ${FONT} font-weight="700" font-size="12" fill="${b.dark}" letter-spacing="5">${esc(b.logoLine2)}</text></svg>`},
 current:{name:'Current website logo',wide:false,url:'https://firestationnewsagency.com.au/wp-content/uploads/2026/08/cropped-download-270x270.webp'},
 custom:{name:'Your upload / URL',wide:false}
};
function logoHTML(b,opts={}){
  const L=LOGOS[b.logo]||LOGOS.badge;
  let inner, wide=!!L.wide;
  if(b.logo==='custom'||b.logo==='current'){
    const url=b.logo==='custom'?src(b.logoUrl):L.url;
    if(!url){inner=LOGOS.badge.svg(b);wide=false;}
    else { if(b.logo==='custom') wide=!!b.logoWide; inner=`<img src="${esc(url)}" alt="${esc(b.name)} logo" onerror="this.onerror=null;this.replaceWith(Object.assign(document.createElement('span'),{innerHTML:window.__fallbackLogo()}))">`;}
  } else inner=L.svg(b);
  return {inner,wide};
}
window.__fallbackLogo=()=>LOGOS.badge.svg(C.brand);
function brandHTML(){
  const b=C.brand, {inner,wide}=logoHTML(b);
  if(wide) return `<span class="brand-wide">${inner}</span>`;
  return `<span class="brand-mark">${inner}</span>${b.showNameInNav?`<span class="brand-text"><b>${esc(b.logoLine1)}</b><small>${esc(b.logoLine2)}</small></span>`:''}`;
}
function setFavicon(){
  const b=C.brand, L=LOGOS[b.logo];
  let href;
  if(L&&L.svg&&!L.wide) href='data:image/svg+xml,'+encodeURIComponent(L.svg(b));
  else if(b.logo==='custom'&&b.logoUrl) href=src(b.logoUrl);
  else if(b.logo==='current') href=L.url;
  else href='data:image/svg+xml,'+encodeURIComponent(LOGOS.badge.svg(b));
  $('#favicon').href=href;
}

