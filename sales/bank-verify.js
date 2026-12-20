/* Bank-owner check before adding funds (Plaid Identity Match, practice mode).
   Adds a panel to "Add funds" step 2. Adding funds stays locked until the bank account's owner
   matches the name and email on this shop account (or a seller approves it). */
(function () {
  'use strict';
  var q = function (s) { return document.querySelector(s); };
  var TOK = 'mmm-wallet-token';
  var state = { state: 'none', accounts: [] };
  var busy = false;

  function tok() { try { return localStorage.getItem(TOK) || ''; } catch (e) { return ''; } }
  function call(path, opt) {
    if (window.walletApi) return window.walletApi(path, opt || {});
    opt = opt || {};
    var h = { 'Content-Type': 'application/json' };
    if (tok()) h.Authorization = 'Bearer ' + tok();
    return fetch((window.MMM_API || '') + path, Object.assign({}, opt, { headers: h })).then(function (r) {
      return r.json().catch(function () { return {}; }).then(function (j) { if (!r.ok) { var e = new Error(j.error || 'Something went wrong'); e.data = j; throw e; } return j; });
    });
  }
  function el(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }

  var MSG = {
    verified: ['on', 'Bank owner verified', 'The owner of your bank account matches the name and email on your shop account. You can add funds.'],
    review: ['wait', 'Waiting for a quick check', 'We couldn\'t confirm the bank owner automatically, so Magic Mouse Memories will look at it. You can add funds once it\'s approved.'],
    stale: ['off', 'Check again', 'Your name or email changed since your bank was checked. Verify your bank again to add funds.'],
    rejected: ['off', 'Not verified', 'This bank account couldn\'t be confirmed as yours. Try a bank account in your own name.'],
    error: ['off', 'Couldn\'t check the bank', 'Nothing was added. Try again, or use another bank account in your own name.'],
    none: ['off', 'Verify your bank first', 'Before you add funds, we check that the bank account belongs to you: the owner\'s name and email at the bank have to match your shop account.']
  };

  function render() {
    var box = q('#bv-box');
    if (!box) return;
    box.textContent = '';
    var m = MSG[state.state] || MSG.none;
    var st = el('div', 'status ' + (m[0] === 'on' ? 'on' : m[0] === 'wait' ? 'wait' : 'off'));
    st.appendChild(el('span', 'light'));
    var t = el('div'); t.appendChild(el('b', null, m[1])); t.appendChild(el('small', null, m[2])); st.appendChild(t);
    box.appendChild(st);
    var ok = (state.accounts || []).filter(function (a) { return a.status === 'verified' || a.status === 'approved'; });
    if (ok.length) {
      box.appendChild(el('p', 'fine', 'Verified: ' + ok.map(function (a) { return (a.institution || 'Bank') + ' ' + (a.subtype || '') + ' ending ' + a.mask; }).join(', ') +
        '. Pay from this same account, or the transfer is held for review.'));
    }
    if (!state.identityComplete) {
      box.appendChild(el('p', 'fine', 'Add your full first and last name and your email to your account first.'));
    } else if (state.state !== 'verified' && state.state !== 'review') {
      var b = el('button', 'btn ghost', busy ? 'Opening your bank…' : 'Verify my bank account');
      b.type = 'button'; b.id = 'bv-go'; b.disabled = busy; b.onclick = start;
      box.appendChild(b);
    } else if (state.state === 'verified') {
      var l = el('button', 'linkbtn', 'Verify a different bank account'); l.type = 'button'; l.onclick = start; box.appendChild(l);
    }
    box.appendChild(el('p', 'fine', 'Practice mode: test banks only. You sign in to your bank through Plaid; we never see your bank login, and we don\'t keep access to your bank after the check.'));
    gate();
  }

  function verified() { return state.state === 'verified'; }
  function gate() {
    var pay = q('#pay'), hint = q('#pay-hint');
    if (!pay) return;
    if (!verified()) {
      pay.disabled = true;
      if (hint) hint.textContent = 'Verify your bank account in step 2 before adding funds.';
    }
  }

  function loadPlaid() {
    return new Promise(function (res, rej) {
      if (window.Plaid) return res();
      var s = document.createElement('script');
      s.src = 'https://cdn.plaid.com/link/v2/stable/link-initialize.js';
      s.onload = function () { res(); }; s.onerror = function () { rej(new Error('Couldn\'t load the bank sign-in')); };
      document.head.appendChild(s);
    });
  }

  function start() {
    if (busy) return;
    busy = true; render();
    var linkToken;
    call('/api/bank-verify/start', { method: 'POST' }).then(function (r) {
      linkToken = r.linkToken;
      return loadPlaid();
    }).then(function () {
      var h = window.Plaid.create({
        token: linkToken,
        onSuccess: function (publicToken, meta) {
          var ids = (meta && meta.accounts || []).map(function (a) { return a.id; });
          call('/api/bank-verify/finish', { method: 'POST', body: JSON.stringify({ linkToken: linkToken, publicToken: publicToken, accountIds: ids }) })
            .then(function (r) { state = r.state; })
            .catch(function (e) { if (e.data && e.data.state) state = e.data.state; alert(e.message); })
            .then(function () { busy = false; render(); if (window.ready) window.ready(); });
        },
        onExit: function () { busy = false; render(); }
      });
      h.open();
    }).catch(function (e) { busy = false; render(); alert(e.message || 'The bank check isn\'t available right now.'); });
  }

  function refresh() {
    if (!tok()) return;
    call('/api/bank-verify').then(function (s) { state = s; render(); }).catch(function () {});
  }

  function mount() {
    var holder = q('#holder');
    if (!holder || q('#bv-box')) return;
    var card = holder.closest('.card');
    var box = el('div'); box.id = 'bv-box';
    card.appendChild(box);
    if (!q('#bv-style')) {
      var css = el('style'); css.id = 'bv-style';
      css.textContent = '.status.wait{background:#fff7e6;border-color:#f6d999}.status.wait b{color:#8a5a00}.status.wait .light{background:#f0a400;box-shadow:0 0 0 4px rgba(240,164,0,.15)}' +
        '.p-HELD{background:rgba(240,164,0,.18);color:#8a5a00}#bv-box .btn{margin-top:10px}';
      document.head.appendChild(css);
    }
    // Keep the add-funds button locked until verified, whatever else enables it.
    if (typeof window.ready === 'function' && !window.ready._bv) {
      var orig = window.ready;
      window.ready = function () { orig.apply(this, arguments); gate(); };
      window.ready._bv = true;
    }
    render();
    refresh();
  }

  var origLoad = window.load;
  if (typeof origLoad === 'function') {
    window.load = function () { var p = origLoad.apply(this, arguments); Promise.resolve(p).then(refresh); return p; };
  }
  // plaid-off v1: the bank-owner step shows only when the server says Plaid is on.
  function go() { if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', mount); else mount(); }
  fetch((window.MMM_API || (location.hostname.endsWith('.pythonanywhere.com') ? location.origin : '')) + '/api/config', { cache: 'no-store' })
    .then(function (r) { return r.json(); }).then(function (c) { if (c.plaid !== false) go(); }).catch(go);
  window.bankVerifyRefresh = refresh;
})();
