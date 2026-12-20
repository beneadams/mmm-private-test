const CACHE='mmm-sales-v119'; // corner-tab v1 compact-menu v1 // drawer-menu v1 // points-home v1 // fav-page v1 // menu-top v1 // home-first v1 // zelle100 v1 // seen-updates v1 // tester-referrals v1 // admin-priority v1 // fav-filter v1 // wallet-box v2 // claim-hold v1 // points-after-review v1 // home-top v1 // news-alert v1 // bonus-claim-fix // cat-taps v1 // refresh-fx v1 // alert-photo v1 // hs-hint v1 // venmo-beta v1 // tester-chat v1 // member-beta v1, other-phone v1 // magic-link v1 // beta-switch v1 // beta-flow v2 // splash-sky v2 // splash-sky v1 // nobar-welcome v1 // whats-new v1 // topbar v1 // pay-email v1 // golive v1 signup-gate v1 // noflash v1 // adminbar v1 // nosidecats v1 // member-view v1 // newcomer-locks v1 // newcomer-view v1 // welcome-live v1 // logo-load v1 // nointro v1 // zelle-email v3 // zelle-email v2 // zelle-email v1 // zelle-addfunds v1 // social-icons v2 // area-block v1 // admin-nav v1 // top-cats v1 // beta-plan-review v4.1 // email-link v1 // app-icon v4 // brand-banner v1 // // catrepair v1 // // intro-show v1 // newcats v1 // admin-nosplash v1 // profile-review v1 // alerts-status v1 // market-pickup v1 // preorders v1 // checkout v1 // setup-badge v1 // aagon v1 // scan v1 // rewards v1 // orders v1 // topup-email v1 // intro v1 // onecat v1 // splash-once v1 // cats-persona v1 // splash v4 // cats-alive v1 // co-date v1 // attention v1 // catsize v1 // ach-alerts v1
// member-hub v1
const SHELL=['./','./index.html','./install.html','./manifest.json','./theme.css','./push-client.js','./favicon-64.png','./icon-180.png','./icon-192.png','./logo-round-192.png','./brand/logo.png?v=3','./icon-512.png','./icon-maskable-192.png','./icon-maskable-512.png','./favicon-v4-64.png','./app-icon-v4-180.png','./app-icon-v4-192.png','./app-icon-v4-512.png','./app-icon-v4-maskable-192.png','./app-icon-v4-maskable-512.png','./app-screenshot.jpg','./catsnew/aegon-sit.webp','./catsnew/kloie-sit.webp','./catsnew/loki-lie.webp','./catsnew/loki-sit.webp','./brand/loading-logo.webp?v=1'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(CACHE).then(c=>c.addAll(SHELL)).then(()=>self.skipWaiting()))});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x!==CACHE).map(x=>caches.delete(x)))).then(()=>self.clients.claim()))});
self.addEventListener('fetch',e=>{
  const u=new URL(e.request.url);
  if(e.request.method!=='GET'||u.origin!==location.origin)return;
  // Never cache the server's live data, sign-in or photos of unpublished items.
  if(u.pathname.startsWith('/api/')||u.pathname.startsWith('/media/')||u.pathname.startsWith('/community-media/')||u.pathname.startsWith('/vote-media/')||u.pathname.startsWith('/alert-media/'))return;
  // Network first so updates and new items show right away; cache when offline.
  e.respondWith(fetch(e.request).then(r=>{if(r.ok&&!u.pathname.endsWith('items.json')){const c=r.clone();caches.open(CACHE).then(x=>x.put(e.request,c))}return r}).catch(()=>caches.match(e.request,{ignoreSearch:true})));
});
async function checkItems(){
  try{
    let d={items:[]};
    try{const c=await fetch('/api/catalog',{cache:'no-store'});if(c.ok)d.items.push(...((await c.json()).items||[]))}catch(e){}
    try{const r=await fetch('./items.json?t='+Date.now(),{cache:'no-store'});if(r.ok)d.items.push(...((await r.json()).items||[]))}catch(e){}
    const db=await caches.open('mmm-seen');const s=await db.match('seen');const seen=s?await s.json():null;
    const ids=(d.items||[]).map(i=>i.id);
    // A phone signed up for push gets alerts from the server; don't show them twice.
    const pushed=await self.registration.pushManager.getSubscription().catch(()=>null);
    if(seen&&!pushed){const fresh=(d.items||[]).filter(i=>!seen.includes(i.id));
      for(const i of fresh.slice(0,3))await self.registration.showNotification(label(i.type)+': '+i.title,{body:i.text||'',icon:'logo-round-192.png',tag:i.id,data:{url:'./#shop'}});}
    await db.put('seen',new Response(JSON.stringify(Array.from(new Set([...(seen||[]),...ids])))));
  }catch(e){}
}
function label(t){return t==='preorder'?'New preorder':t==='clearance'?'Closet clearance':'Magic Mouse Memories'}
self.addEventListener('periodicsync',e=>{if(e.tag==='mmm-items')e.waitUntil(checkItems())});
self.addEventListener('message',e=>{if(e.data==='check')e.waitUntil(checkItems())});
// Push from the MMM Sales server (new items, or a seller's TEST alert). Data is encrypted end to end.
self.addEventListener('push',e=>{
  let d={};try{d=e.data?e.data.json():{}}catch(x){d={title:'Magic Mouse Memories',body:e.data?e.data.text():''}}
  const title=String(d.title||'Magic Mouse Memories').slice(0,120);
  const ic=(typeof d.icon==='string'&&/^[a-z0-9-]+\.png$/.test(d.icon))?d.icon:'logo-round-192.png';
  const opts={body:String(d.body||'').slice(0,240),icon:ic,badge:ic,tag:String(d.tag||'mmm'),data:{url:d.url||'./#shop'}};
  // alert-photo v1: a photo the shop sent with the alert (Android shows it; iPhone shows it when tapped)
  if(typeof d.image==='string'&&d.image.startsWith(location.origin+'/alert-media/'))opts.image=d.image;
  e.waitUntil((async()=>{
    await self.registration.showNotification(title,opts);
    if(d.id&&!d.test){try{const db=await caches.open('mmm-seen');const s=await db.match('seen');const seen=s?await s.json():[];if(!seen.includes(d.id)){seen.push(d.id);await db.put('seen',new Response(JSON.stringify(seen)))}}catch(x){}}
  })());
});
// The browser renewed this phone's sign-up: tell the server the new one so alerts keep coming.
self.addEventListener('pushsubscriptionchange',e=>{
  e.waitUntil((async()=>{try{
    const k=await (await fetch('/api/push/key',{cache:'no-store'})).json();
    const b=atob(k.publicKey.replace(/-/g,'+').replace(/_/g,'/')+'='.repeat((4-k.publicKey.length%4)%4));
    const s=await self.registration.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:Uint8Array.from(b,c=>c.charCodeAt(0))});
    await fetch('/api/push/subscribe',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({subscription:s.toJSON()})});
  }catch(x){}})());
});
self.addEventListener('notificationclick',e=>{
  e.notification.close();
  // Only open pages inside this shop.
  let url=new URL('./#shop',self.registration.scope).href;
  try{const u=new URL((e.notification.data||{}).url||'./#shop',self.registration.scope);if(u.origin===location.origin&&u.pathname.startsWith(new URL(self.registration.scope).pathname))url=u.href}catch(x){}
  e.waitUntil(self.clients.matchAll({type:'window',includeUncontrolled:true}).then(l=>{for(const c of l){if(c.url.startsWith(self.registration.scope)&&'focus' in c){c.navigate&&c.navigate(url).catch(()=>{});return c.focus()}}return self.clients.openWindow(url)}));
});
// shows-calendar v1

// camera-photos v1

// comments-beside-heart v1

// giveaways v1
// plaid-off v1
/* newlogo v1 */

// admin-fresh v1
