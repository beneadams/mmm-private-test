/* magic-link v1: sign in with a one-tap link in an email.
   On the sign-in card: type your email, tap "Email me a sign-in link", tap the link in the email, done.
   This screen waits for the approval and signs itself in. It also keeps waiting after the app is closed and
   reopened, on any page that loads this file, until the link expires (15 minutes). */
(function () {
  'use strict';
  var q = function (s) { return document.querySelector(s); };
  var TOK = 'mmm-wallet-token', PEND = 'mmm-link-pending';
  var API = (localStorage.getItem('mmm-wallet-api') || (location.hostname === 'localhost' || location.hostname === '127.0.0.1' ? location.origin : (location.hostname.endsWith('.pythonanywhere.com') ? location.origin : ''))).replace(/\/$/, '');
  if (!API) API = 'https://mmmsales.pythonanywhere.com';
  var standalone = !!(navigator.standalone || (window.matchMedia && matchMedia('(display-mode: standalone)').matches));
  var timer = null, busy = false, waitStart = 0;
  // Send limit: when the server says "too many links", it says how many seconds are left.
  // We keep the end time (per email) so the countdown survives a reload or reopening the app.
  var LIM = 'mmm-link-limit', tick = null;
  function lim(em) {
    try { var l = JSON.parse(localStorage.getItem(LIM) || 'null'); if (l && l.until > Date.now() && (!em || l.email === em.toLowerCase())) return l; } catch (e) {}
    return null;
  }
  function clock(ms) {
    var s = Math.max(0, Math.ceil(ms / 1000)), m = Math.floor(s / 60); s = s % 60;
    return m + ':' + (s < 10 ? '0' : '') + s;
  }
  function words(ms) {
    var s = Math.max(0, Math.ceil(ms / 1000)), m = Math.floor(s / 60); s = s % 60;
    var a = [];
    if (m) a.push(m + (m === 1 ? ' minute' : ' minutes'));
    if (s || !m) a.push(s + (s === 1 ? ' second' : ' seconds'));
    return a.join(' ');
  }
  function countdown(l, again) {
    if (tick) { clearInterval(tick); tick = null; }
    var box = q('#ml-msg'); if (!box) return;
    box.textContent = '';
    var d = document.createElement('div'); d.className = 'msg wait'; d.id = 'ml-limit';
    var head = document.createElement('b'); head.textContent = again ? 'Still waiting. ' : 'Too many links asked for. ';
    var line = document.createElement('span');
    line.textContent = 'You can ask for a new link when the timer below reaches 0:00. Tapping the button again won\'t add more time.';
    var big = document.createElement('div'); big.id = 'ml-count'; big.setAttribute('aria-hidden', 'true');
    big.style.cssText = 'font-size:28px;font-weight:800;letter-spacing:1px;margin-top:6px;font-variant-numeric:tabular-nums';
    var sr = document.createElement('span'); sr.setAttribute('role', 'status');
    sr.style.cssText = 'position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0)';
    d.appendChild(head); d.appendChild(line); d.appendChild(big); d.appendChild(sr); box.appendChild(d);
    var told = false;
    function draw() {
      var left = l.until - Date.now();
      if (left <= 0) {
        clearInterval(tick); tick = null;
        try { localStorage.removeItem(LIM); } catch (e) {}
        box.textContent = '';
        var ok = document.createElement('div'); ok.className = 'msg ok'; ok.id = 'ml-limit-done'; ok.setAttribute('role', 'status');
        ok.textContent = 'You can ask for a new sign-in link now.';
        box.appendChild(ok);
        return;
      }
      big.textContent = clock(left);
      if (!told) { sr.textContent = 'Try again in ' + words(left) + '.'; told = true; }
    }
    draw();
    if (l.until > Date.now()) tick = setInterval(draw, 1000);
  }

  function pend() { try { var p = JSON.parse(localStorage.getItem(PEND) || 'null'); return p && p.exp > Date.now() ? p : null; } catch (e) { return null; } }
  async function post(path, body) {
    var r, j = {};
    try { r = await fetch(API + path, {method: 'POST', headers: {'Content-Type': 'application/json'}, cache: 'no-store', body: JSON.stringify(body)}); }
    catch (e) { throw new Error("Can't reach MMM Sales. Check your connection."); }
    try { j = await r.json(); } catch (e) {}
    if (!r.ok) throw Object.assign(new Error(j.error || ('Something went wrong (' + r.status + ')')), {status: r.status, data: j});
    return j;
  }
  function say(text, kind) {
    if (tick) { clearInterval(tick); tick = null; }
    var box = q('#ml-msg'); if (!box) return;
    box.textContent = '';
    if (!text) return;
    var d = document.createElement('div'); d.className = 'msg ' + (kind || 'bad'); d.setAttribute('role', 'alert'); d.textContent = text; box.appendChild(d);
  }
  function ui(waiting) {
    var f = q('#ml-form'), w = q('#ml-wait');
    if (!f || !w) return;
    f.hidden = !!waiting; w.hidden = !waiting;
    var p = pend();
    if (waiting && p) q('#ml-to').textContent = p.email;
  }
  function stop() { if (timer) { clearTimeout(timer); timer = null; } }
  function finish(j) {
    stop();
    localStorage.removeItem(PEND);
    if (j && j.token) localStorage.setItem(TOK, j.token);
    ui(false);
    say('Signed in. Welcome back' + (j && j.username ? ', @' + j.username : '') + '!', 'ok');
    if (window.reloadWallet && q('#si-card')) { try { window.reloadWallet(); return; } catch (e) {} }
    location.reload();
  }
  async function check() {
    stop();
    var p = pend();
    if (!p) { if (localStorage.getItem(PEND)) { localStorage.removeItem(PEND); ui(false); say('That sign-in link expired. Ask for a new one.'); } return; }
    if (busy) return;
    busy = true;
    try {
      var j = await post('/api/auth/email/link/poll', {id: p.id, key: p.key});
      if (j.status === 'approved') return finish(j);
      if (j.status === 'approved_here') {
        // The link opened in this browser and signed it in already; if this tab can't see that key
        // (the link opened in another browser), ask for a key of its own.
        var had = localStorage.getItem(TOK);
        if (had && had === p.prevTok) {
          await new Promise(function (r) { setTimeout(r, 1500); });
          had = localStorage.getItem(TOK);
        }
        if (had && had !== p.prevTok) return finish(null);
        var k = await post('/api/auth/email/link/poll', {id: p.id, key: p.key, pickup: true});
        if (k.status === 'approved') return finish(k);
        if (localStorage.getItem(TOK) && localStorage.getItem(TOK) !== p.prevTok) return finish(null);
      }
      if (j.status === 'expired' || j.status === 'gone') {
        localStorage.removeItem(PEND); ui(false);
        if (j.status === 'expired') say('That sign-in link expired. Ask for a new one.');
        return;
      }
    } catch (e) { /* offline for a moment: keep waiting */ }
    finally { busy = false; }
    if (document.visibilityState !== 'hidden') timer = setTimeout(check, 3000);
  }
  window.addEventListener('storage', function (e) { if (e.key === TOK && e.newValue && pend()) check(); });
  document.addEventListener('visibilitychange', function () { if (document.visibilityState === 'visible' && pend()) check(); else stop(); });
  window.addEventListener('pageshow', function () { if (pend()) check(); });

  async function send() {
    say('');
    var em = (q('#ml-email').value || '').trim();
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(em)) { say('Enter the email you signed up with.'); q('#ml-email').focus(); return; }
    var held = lim(em);
    if (held) { countdown(held, true); return; }
    if (tick) { clearInterval(tick); tick = null; }
    var b = q('#ml-send'); b.disabled = true;
    try {
      var j = await post('/api/auth/email/link/start', {email: em, app: standalone});
      localStorage.setItem(PEND, JSON.stringify({id: j.id, key: j.key, email: em, exp: Date.now() + (j.expiresIn || 900) * 1000, prevTok: localStorage.getItem(TOK) || ''}));
      ui(true);
      waitStart = Date.now();
      check();
    } catch (e) {
      var wait = e.status === 429 && e.data && +e.data.retryIn;
      if (wait > 0) {
        var l = {email: em.toLowerCase(), until: Date.now() + wait * 1000};
        try { localStorage.setItem(LIM, JSON.stringify(l)); } catch (x) {}
        countdown(l, false);
      } else say(e.message);
    }
    finally { b.disabled = false; }
  }
  function bind() {
    if (!q('#ml-send')) return;
    q('#ml-send').addEventListener('click', send);
    q('#ml-email').addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); send(); } });
    q('#ml-again').addEventListener('click', function () { var p = pend(); if (p) q('#ml-email').value = p.email; localStorage.removeItem(PEND); stop(); ui(false); send(); });
    q('#ml-other').addEventListener('click', function () { localStorage.removeItem(PEND); stop(); ui(false); say(''); q('#ml-email').value = ''; q('#ml-email').focus(); });
    q('#ml-where').textContent = standalone ? 'Then come back to this app. It signs you in by itself.' : 'Then come back here. This page signs you in by itself.';
    if (pend()) ui(true);
    else { var l = lim(); if (l) { q('#ml-email').value = q('#ml-email').value || l.email; countdown(l, false); } }
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', bind); else bind();
  window.MMMLinkSignin = {check: check, pending: pend};
  if (pend()) check();
})();
