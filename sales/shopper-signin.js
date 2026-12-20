/* Member sign-in on the account page: email links and codes (no-faceid v1: Face ID removed Dec 19, 2026), signed-in devices,
   and the purchase confirmation a wallet checkout must use (window.MMMConfirmPurchase). */
(function () {
  'use strict';
  var q = function (s) { return document.querySelector(s); };
  var TOK = 'mmm-wallet-token';
  var API = (localStorage.getItem('mmm-wallet-api') || (location.hostname === 'localhost' || location.hostname === '127.0.0.1' ? location.origin : (location.hostname.endsWith('.pythonanywhere.com') ? location.origin : ''))).replace(/\/$/, '');
  var PK = false;  // no-faceid v1: Face ID was removed for everyone
  var tok = function () { return localStorage.getItem(TOK) || ''; };

  async function call(path, body, method) {
    var h = {'Content-Type': 'application/json'};
    if (tok()) h.Authorization = 'Bearer ' + tok();
    var r, j = {};
    try { r = await fetch(API + path, {method: method || (body ? 'POST' : 'GET'), headers: h, cache: 'no-store', body: body ? JSON.stringify(body) : undefined}); }
    catch (e) { throw new Error("Can't reach MMM Sales. Check your connection."); }
    try { j = await r.json(); } catch (e) {}
    if (!r.ok) throw Object.assign(new Error(j.error || ('Something went wrong (' + r.status + ')')), {status: r.status, data: j});
    return j;
  }
  function say(sel, text, kind) {
    var box = q(sel); box.textContent = '';
    if (!text) return;
    var d = document.createElement('div'); d.className = 'msg ' + (kind || 'bad'); d.setAttribute('role', 'alert'); d.textContent = text; box.appendChild(d);
  }
  function signedIn(j) {
    localStorage.setItem(TOK, j.token);
    say('#si-msg', 'Signed in. Welcome back' + (j.username ? ', @' + j.username : '') + '!', 'ok');
    if (window.reloadWallet) window.reloadWallet();
  }
  function when(t) { return t ? new Date(t * 1000).toLocaleDateString(undefined, {month: 'short', day: 'numeric', year: 'numeric'}) : ''; }
  function el(tag, attrs, text) { var e = document.createElement(tag); Object.keys(attrs || {}).forEach(function (k) { e.setAttribute(k, attrs[k]); }); if (text) e.textContent = text; return e; }

  // ---------------- signed out: sign in ----------------
  if (PK) q('#si-pk').hidden = false;
  call('/api/auth/methods').then(function (m) {
    q('#si-email-box').hidden = !m.email;
    q('#si-none').hidden = !!m.email;
    if (!m.email && !PK) q('#si-none').textContent = 'To sign in on a new device, ask the shop for help.';
  }).catch(function () {});


  q('#si-email-open').addEventListener('click', function () { q('#si-email-form').hidden = false; q('#si-email-open').hidden = true; q('#si-email').focus(); });
  q('#si-send').addEventListener('click', async function (e) {
    say('#si-msg', '');
    var em = q('#si-email').value.trim();
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(em)) return say('#si-msg', 'Enter the email you signed up with.');
    e.target.disabled = true;
    try {
      var j = await call('/api/auth/email/start', {email: em});
      say('#si-msg', j.message + ' Check your inbox (and spam).', 'ok');
      q('#si-code-row').hidden = false; q('#si-send').textContent = 'Send a new code'; q('#si-code').focus();
    } catch (x) { say('#si-msg', x.message); }
    finally { e.target.disabled = false; }
  });
  q('#si-code').addEventListener('input', function (e) { if (/^\d{6}$/.test(e.target.value)) q('#si-verify').click(); });
  q('#si-verify').addEventListener('click', async function (e) {
    say('#si-msg', ''); e.target.disabled = true;
    try { signedIn(await call('/api/auth/email/verify', {email: q('#si-email').value.trim(), code: q('#si-code').value.trim()})); q('#si-code').value = ''; }
    catch (x) { say('#si-msg', x.message); q('#si-code').select(); }
    finally { e.target.disabled = false; }
  });

  // ---------------- signed in: Face ID and devices ----------------
  var HOW = {email: 'Signed in with an email code', 'email-link': 'Signed in with an email link', signup: 'Where you signed up'};
  function render(d) {
    var on = d.passkeys.length > 0, list = q('#sec-pk-list'); list.textContent = '';
    // magic-link v1: members sign in with a link sent to their email; Face ID is no longer offered here.
    var st = q('#sec-pk-status'); st.className = 'status on';
    q('#sec-pk-title').textContent = 'You sign in with your email';
    q('#sec-pk-state').textContent = 'On a new phone, tap Sign in and we\'ll email you a link. Signing in there signs this phone out.';
    q('#sec-pk-add').hidden = true;
    q('#sec-pk-more').hidden = true;
    d.passkeys.forEach(function (p) {
      var row = el('div', {class: 'dev'});
      var t = el('div', {class: 'dev-t'}); t.appendChild(el('b', {}, p.label || 'Passkey')); t.appendChild(el('small', {}, 'Added ' + when(p.created)));
      row.appendChild(t);
      var b = el('button', {type: 'button', class: 'mini'}, 'Remove');
      b.addEventListener('click', async function () {
        if (!confirm('Remove this Face ID sign-in? You can turn it on again any time.')) return;
        try { await call('/api/auth/passkeys/' + encodeURIComponent(p.id), null, 'DELETE'); load(); } catch (x) { say('#sec-msg', x.message); }
      });
      row.appendChild(b); list.appendChild(row);
    });
    var devs = q('#sec-devs'); devs.textContent = '';
    d.devices.forEach(function (v) {
      var row = el('div', {class: 'dev'}), t = el('div', {class: 'dev-t'});
      t.appendChild(el('b', {}, (v.label || 'Device') + (v.thisDevice ? ' (this one)' : '')));
      t.appendChild(el('small', {}, (HOW[v.how] || 'Signed in') + (v.created ? ', ' + when(v.created) : '')));
      row.appendChild(t); devs.appendChild(row);
    });
    q('#sec-out').hidden = d.devices.length < 2;
  }
  async function load() {
    if (!tok()) return;
    try { render(await call('/api/auth/devices')); } catch (x) { if (x.status !== 401) say('#sec-msg', x.message); }
  }
  window.loadSecurity = load;
  q('#sec-out').addEventListener('click', async function () {
    if (!confirm('Sign out every other phone and computer? This one stays signed in.')) return;
    try { var j = await call('/api/auth/devices/sign-out-others', {}); say('#sec-msg', 'Signed out ' + j.signedOut + ' other device' + (j.signedOut === 1 ? '' : 's') + '.', 'ok'); load(); }
    catch (x) { say('#sec-msg', x.message); }
  });

  // ---------------- purchase confirmation (for a wallet checkout) ----------------
  // MMMConfirmPurchase({itemId, itemName, amountCents, balanceCents}) shows the item and the exact
  // amount, then asks for a code we email (no-faceid v1). Resolves to a one-time approval for exactly that item and amount
  // (good for 5 minutes), or null if the member cancels. The server must check it with consume_approval().
  var money = function (c) { return '$' + (c / 100).toFixed(2); };
  window.MMMConfirmPurchase = function (p) {  // no-faceid v1: approve with a code we email (topup-email.js)
    if (!window.MMMPayApprove) return Promise.reject(new Error('Please close and reopen the app, then try again. Nothing was charged.'));
    return MMMPayApprove.approve({itemId: p.itemId, cents: p.amountCents, what: 'Pay ' + money(p.amountCents) + ' for ' + (p.itemName || 'your order') + '.', call: call});
  };
})();
