/* MMM Sales: sign this phone up for push alerts (shared by the shop and the seller admin).
   Works on the shop's own address only. On iPhone it needs the Home Screen app (iOS 16.4+). */
(function(){
'use strict';
const ios = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
const standalone = (window.matchMedia && matchMedia('(display-mode: standalone)').matches) || navigator.standalone === true;
function supported(){ return 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window; }
function why(){ if (supported()) return ''; return ios && !standalone ? 'home' : 'browser'; }
/* alerts-timeout v1: no step may hang forever; each one gives up with a plain message. */
function late(ms, text, code){ let t; const pr = new Promise((_, no) => { t = setTimeout(() => no(Object.assign(new Error(text), {code: code || 'slow'})), ms); }); pr.clear = () => clearTimeout(t); return pr; }
async function race(p, ms, text, code){ const l = late(ms, text, code); try { return await Promise.race([p, l]); } finally { l.clear(); } }
function u8(b64){ const s = atob(b64.replace(/-/g, '+').replace(/_/g, '/') + '='.repeat((4 - b64.length % 4) % 4)); return Uint8Array.from(s, c => c.charCodeAt(0)); }
function post(path, body, csrf){
  const h = {'Content-Type': 'application/json'}; if (csrf) h['X-CSRF-Token'] = csrf;
  return fetch(path, {method: 'POST', headers: h, credentials: 'same-origin', cache: 'no-store', body: JSON.stringify(body)});
}
async function reg(){
  const r = await race(navigator.serviceWorker.register('sw.js'), 15000, 'The app\u2019s alert helper didn\u2019t start. Close MMM Admin fully (swipe it away) and open it again, then tap Link.', 'sw');
  if (r.active) return r;
  return race(navigator.serviceWorker.ready, 20000, 'The app\u2019s alert helper is still starting. Close MMM Admin fully (swipe it away), open it again and tap Link.', 'sw');
}
async function key(){
  const ac = window.AbortController ? new AbortController() : null, t = setTimeout(() => ac && ac.abort(), 15000);
  let r;
  try { r = await fetch('/api/push/key', {cache: 'no-store', signal: ac ? ac.signal : undefined}); }
  catch (e) { throw Object.assign(new Error('Couldn\u2019t reach the shop. Check your connection and tap Link again.'), {code: 'net'}); }
  finally { clearTimeout(t); }
  if (!r.ok) throw Object.assign(new Error('This address can\u2019t send alerts. Use the shop at mmmsales.pythonanywhere.com.'), {code: 'server'});
  return (await r.json()).publicKey;
}
function sameKey(sub, k){
  try { const a = new Uint8Array(sub.options.applicationServerKey), b = u8(k); return a.length === b.length && a.every((x, i) => x === b[i]); }
  catch (e) { return true; }
}
/* Permission must already be granted. Returns this phone's subscription, made if needed. */
async function ensure(){
  const r = await reg(), k = await key();
  let s = await race(r.pushManager.getSubscription(), 15000, 'Your phone didn\u2019t answer. Close MMM Admin fully, open it again and tap Link.');
  if (s && !sameKey(s, k)) { await s.unsubscribe().catch(() => {}); s = null; }
  if (!s) s = await race(r.pushManager.subscribe({userVisibleOnly: true, applicationServerKey: u8(k)}), 30000, 'Apple\u2019s alert service didn\u2019t answer. Check your connection, close MMM Admin fully, open it again and tap Link.');
  return s;
}
/* Call straight from a tap: iPhone only shows the Allow box for a tap. */
async function permit(){
  if (!supported()) throw Object.assign(new Error(why()), {code: why()});
  let p = Notification.permission;
  if (p === 'default') p = await race(Notification.requestPermission(), 120000, 'No answer to the Allow box. Tap Link again and choose Allow.');
  if (p !== 'granted') throw Object.assign(new Error('denied'), {code: 'denied'});
}
async function enable(){
  await permit();
  const s = await ensure();
  const r = await post('/api/push/subscribe', {subscription: s.toJSON()});
  if (!r.ok) throw Object.assign(new Error('The shop couldn\u2019t save the alert sign-up (' + r.status + ').'), {code: 'server'});
  localStorage.setItem('mmm-push', 'on');
  return s;
}
/* On each open: keep the server's copy of this phone's sign-up current. Never asks the user anything. */
async function resync(){
  if (!supported() || Notification.permission !== 'granted') return false;
  try {
    const s = await ensure();
    const r = await post('/api/push/subscribe', {subscription: s.toJSON()});
    if (r.ok) { localStorage.setItem('mmm-push', 'on'); return true; }
  } catch (e) {}
  return false;
}
window.MMMPush = {supported, why, permit, ensure, enable, resync, post, ios, standalone};
})();
