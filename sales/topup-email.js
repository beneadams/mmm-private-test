/* MMM Sales topup-email v1 + pay-email v1 (PREVIEW).
   pay-email v1: MMMPayApprove.approve({itemId, cents, what, call}) -> Promise of a one-time approval for exactly
   that item and amount, used by Add funds (wallet.html), Buy now (checkout.js) and preorders (preorders.js).
   no-faceid v1 (Dec 19, 2026): Face ID was removed for everyone. The 6-digit code is emailed straight away;
   it's the only way to approve.
   call(path, body): the page's own API helper (GET when body is undefined).
   Rejects with an Error (e.data.code from the server, or CANCELLED) whose message says nothing was charged.

   topup-email v1: confirm adding money with a code emailed to the member's own address,
   (no-faceid v1: the only approval now).
   MMMTopupEmail.approve(cents, why, post) -> Promise of a one-time approval for exactly that amount.
   Rejects with an Error whose message says nothing was charged. The server decides everything:
   the code goes only to the email already on the account (wallet-api/topup_email.py). */
(function () {
  'use strict';
  var TOK = 'mmm-wallet-token', ITEM = 'wallet-topup';
  function money(c) { return '$' + (c / 100).toFixed(2); }
  function el(tag, attrs, kids) {
    var e = document.createElement(tag);
    Object.keys(attrs || {}).forEach(function (k) { if (k === 'text') e.textContent = attrs[k]; else e.setAttribute(k, attrs[k]); });
    (kids || []).forEach(function (k) { e.appendChild(typeof k === 'string' ? document.createTextNode(k) : k); });
    return e;
  }
  async function call(method, path, body) {
    var h = { 'Content-Type': 'application/json' }, t = '';
    try { t = localStorage.getItem(TOK) || ''; } catch (e) {}
    if (t) h.Authorization = 'Bearer ' + t;
    var r = await fetch(path, { method: method, headers: h, cache: 'no-store', body: body ? JSON.stringify(body) : undefined });
    var j = {}; try { j = await r.json(); } catch (e) {}
    if (!r.ok) throw Object.assign(new Error(j.error || ('Something went wrong (' + r.status + '). Nothing was charged.')), { data: j, status: r.status });
    return j;
  }
  var css = '#te-wrap{position:fixed;inset:0;z-index:2147482000;background:rgba(30,20,50,.45);display:flex;align-items:flex-end;justify-content:center;' +
    'padding:12px 12px calc(12px + env(safe-area-inset-bottom))}' +
    '#te-wrap .card{width:100%;max-width:480px;margin:0;max-height:92vh;overflow:auto;box-shadow:0 10px 40px rgba(60,30,100,.3)}' +
    '#te-wrap h3{margin:0 0 6px;font-size:19px}#te-wrap p{margin:6px 0;font-size:14.5px;line-height:1.45}' +
    '#te-wrap .te-note{font-size:13px;opacity:.85}#te-wrap .te-code{letter-spacing:.35em;font-size:22px;text-align:center;font-variant-numeric:tabular-nums}' +
    '#te-wrap .te-row{display:flex;gap:8px}#te-wrap .te-row .btn{margin-top:10px}' +
    '@media (min-width:600px){#te-wrap{align-items:center}}' +
    /* pay-email v1: the payment sheet brings its own look, so it's the same on the shop and wallet pages */
    '#te-wrap.te-pay .card{background:#fff;color:#2b2140;border-radius:22px;padding:20px 18px 16px;box-sizing:border-box;font-family:inherit}' +
    '#te-wrap.te-pay h3{color:#3d2a6b;font-size:20px}#te-wrap.te-pay label{display:block;font-weight:600;font-size:14px;margin:12px 0 6px}' +
    '#te-wrap.te-pay .te-code{display:block;width:100%;box-sizing:border-box;min-height:52px;border:1.5px solid #cfc3e6;border-radius:14px;background:#faf8fe;color:#2b2140;padding:8px}' +
    '#te-wrap.te-pay .te-code:focus{outline:none;border-color:#7b4fc9;box-shadow:0 0 0 3px rgba(123,79,201,.2)}' +
    '#te-wrap.te-pay .btn{display:block;width:100%;box-sizing:border-box;min-height:48px;margin:10px 0 0;padding:12px 16px;border-radius:999px;border:0;' +
    'font:inherit;font-weight:700;font-size:16px;text-align:center;text-decoration:none;cursor:pointer;color:#fff;background:linear-gradient(90deg,#7b4fc9,#c0559b)}' +
    '#te-wrap.te-pay .btn.ghost{background:#fff;color:#4b2f86;border:1.5px solid #d8cdee}#te-wrap.te-pay .btn:disabled{opacity:.55;cursor:default}' +
    '#te-wrap.te-pay .msg{margin:12px 0 0;padding:10px 12px;border-radius:12px;font-size:14px;line-height:1.4}' +
    '#te-wrap.te-pay .msg.ok{background:#e9f8ef;color:#1d6b3f}#te-wrap.te-pay .msg.bad{background:#fdecef;color:#9b1c3a}#te-wrap.te-pay .msg.wait{background:#f3effa;color:#4b2f86}' +
    '#te-wrap.te-pay [hidden]{display:none!important}';

  function approve(cents, why, post) {
    /* post(path, body): the page's own API helper (wallet.html apiKeep), so the right server is used. */
    function P(path, body) { return post ? post(path, body) : call('POST', path, body); }
    return new Promise(function (resolve, reject) {
      if (!document.getElementById('te-css')) document.head.appendChild(el('style', { id: 'te-css', text: css }));
      var old = document.getElementById('te-wrap'); if (old) old.remove();
      var chid = null, timer = null, done = false;
      var msg = el('div', { class: 'msg', role: 'status', id: 'te-msg', hidden: '' });
      var intro = el('p', { id: 'te-intro', text: (why ? why + ' ' : '') + 'We can email you a 6-digit code to confirm adding ' + money(cents) + '. It goes only to the email on your account.' });
      var note = el('p', { class: 'te-note', text: 'The code works once, only for ' + money(cents) + ', for 10 minutes.' });
      var send = el('button', { type: 'button', class: 'btn', id: 'te-send', text: 'Email me a code' });
      var codeLab = el('label', { for: 'te-code', text: 'Code from the email' });
      var code = el('input', { id: 'te-code', class: 'te-code', inputmode: 'numeric', autocomplete: 'one-time-code', maxlength: '6', pattern: '[0-9]*', placeholder: '000000' });
      var ok = el('button', { type: 'button', class: 'btn', id: 'te-ok', text: 'Confirm ' + money(cents) });
      var again = el('button', { type: 'button', class: 'btn ghost', id: 'te-again', text: 'Send a new code' });
      var codeBox = el('div', { id: 'te-codebox', hidden: '' }, [codeLab, code, ok, again]);
      var cancel = el('button', { type: 'button', class: 'btn ghost', id: 'te-cancel', text: 'Cancel' });
      var wrap = el('div', { id: 'te-wrap', role: 'dialog', 'aria-modal': 'true', 'aria-labelledby': 'te-h' }, [
        el('div', { class: 'card' }, [el('h3', { id: 'te-h', text: 'Confirm with an email code' }), intro, note, send, codeBox, msg, cancel])]);
      document.body.appendChild(wrap);
      function say(t, kind) { msg.hidden = !t; msg.className = 'msg ' + (kind || ''); msg.textContent = t || ''; }
      function finish(err, val) { if (done) return; done = true; clearInterval(timer); wrap.remove(); if (err) reject(err); else resolve(val); }
      function cooldown(s) {
        clearInterval(timer); again.disabled = true;
        var left = s; again.textContent = 'Send a new code (' + left + 's)';
        timer = setInterval(function () { left--; if (left <= 0) { clearInterval(timer); again.disabled = false; again.textContent = 'Send a new code'; } else again.textContent = 'Send a new code (' + left + 's)'; }, 1000);
      }
      async function ask(btn) {
        btn.disabled = true; say('Sending\u2026', 'wait');
        try {
          var j = await P('/api/auth/approve/email/start', { itemId: ITEM, amountCents: cents });
          chid = j.challengeId; send.hidden = true; codeBox.hidden = false; code.value = '';
          say('We sent a code to ' + j.to + '. Check your email (and spam), then type it here.', 'ok');
          cooldown(j.resendIn || 60); try { code.focus(); } catch (e) {}
        } catch (e) {
          btn.disabled = false;
          if (e.data && e.data.code === 'WAIT' && e.data.retryIn && chid) cooldown(Math.min(e.data.retryIn, 900));
          if (e.data && (e.data.code === 'EMAIL_OFF' || e.data.code === 'VERIFY_EMAIL' || e.data.code === 'DEPOSITS_LOCKED')) send.disabled = true;
          say(e.message, 'bad');
        }
      }
      send.onclick = function () { ask(send); };
      again.onclick = function () { ask(again); };
      code.oninput = function () { code.value = code.value.replace(/\D/g, '').slice(0, 6); };
      ok.onclick = async function () {
        if (code.value.length !== 6) { say('Type the 6-digit code from the email.', 'bad'); return; }
        ok.disabled = true; say('Checking\u2026', 'wait');
        try {
          var j = await P('/api/auth/approve/email/verify', { itemId: ITEM, amountCents: cents, challengeId: chid, code: code.value });
          finish(null, j.approval);
        } catch (e) { ok.disabled = false; say(e.message, 'bad'); }
      };
      code.onkeydown = function (e) { if (e.key === 'Enter') ok.onclick(); };
      cancel.onclick = function () { finish(new Error('Cancelled. Nothing was charged.')); };
    });
  }

  /* ---- pay-email v1 ---- */
  function payApprove(o) {
    var itemId = o.itemId, cents = o.cents;
    function C(path, body) { return o.call ? o.call(path, body) : call(body === undefined ? 'GET' : 'POST', path, body); }
    return new Promise(function (resolve, reject) {
      if (!document.getElementById('te-css')) document.head.appendChild(el('style', { id: 'te-css', text: css }));
      var old = document.getElementById('te-wrap'); if (old) old.remove();
      var chid = null, timer = null, done = false, st = {};
      var msg = el('div', { class: 'msg', role: 'status', id: 'te-msg', hidden: '' });
      var what = el('p', { id: 'te-what', text: o.what || ('Approve ' + money(cents) + '.') });
      var send = el('button', { type: 'button', class: 'btn ghost', id: 'te-send', text: 'Email me a code', hidden: '' });
      var codeLab = el('label', { for: 'te-code', text: 'Code from the email' });
      var code = el('input', { id: 'te-code', class: 'te-code', inputmode: 'numeric', autocomplete: 'one-time-code', maxlength: '6', pattern: '[0-9]*', placeholder: '000000' });
      var ok = el('button', { type: 'button', class: 'btn', id: 'te-ok', text: 'Confirm ' + money(cents) });
      var again = el('button', { type: 'button', class: 'btn ghost', id: 'te-again', text: 'Send a new code' });
      var note = el('p', { class: 'te-note', text: 'The code works once, only for ' + money(cents) + (itemId === ITEM ? '' : ' on this order') + ', for 10 minutes. Never share it with anyone.' });
      var codeBox = el('div', { id: 'te-codebox', hidden: '' }, [codeLab, code, ok, again, note]);
      var acct = el('a', { class: 'btn ghost', id: 'te-acct', href: 'wallet.html#sec', text: 'Go to my account', hidden: '' });
      var cancel = el('button', { type: 'button', class: 'btn ghost', id: 'te-cancel', text: 'Cancel' });
      var wrap = el('div', { id: 'te-wrap', class: 'pay te-pay', role: 'dialog', 'aria-modal': 'true', 'aria-labelledby': 'te-h' }, [
        el('div', { class: 'card' }, [el('h3', { id: 'te-h', text: 'Approve ' + money(cents) }), what, send, codeBox, msg, acct, cancel])]);
      document.body.appendChild(wrap);
      function say(t, kind) { msg.hidden = !t; msg.className = 'msg ' + (kind || ''); msg.textContent = t || ''; }
      function finish(err, val) { if (done) return; done = true; clearInterval(timer); wrap.remove(); if (err) reject(err); else resolve(val); }
      function cooldown(s) {
        clearInterval(timer); again.disabled = true;
        var left = s; again.textContent = 'Send a new code (' + left + 's)';
        timer = setInterval(function () { left--; if (left <= 0) { clearInterval(timer); again.disabled = false; again.textContent = 'Send a new code'; } else again.textContent = 'Send a new code (' + left + 's)'; }, 1000);
      }
      var STOP = { NEED_FUNDS: 1, NOT_BUYABLE: 1, NOT_DUE: 1, DEPOSITS_LOCKED: 1 };
      async function ask(btn) {
        btn.disabled = true; say('Sending a code\u2026', 'wait');
        try {
          var j = await C('/api/auth/approve/email/start', { itemId: itemId, amountCents: cents });
          chid = j.challengeId; send.hidden = true; codeBox.hidden = false; code.value = '';
          say('We sent a 6-digit code to ' + j.to + '. Check your email (and spam), then type it here.', 'ok');
          cooldown(j.resendIn || 60); try { code.focus(); } catch (e) {}
        } catch (e) {
          var d = e.data || {};
          if (STOP[d.code]) { finish(e); return; }
          btn.disabled = false;
          if (d.code === 'WAIT' && d.retryIn && chid) cooldown(Math.min(d.retryIn, 900));
          if (d.code === 'WAIT' && !chid) { send.hidden = false; send.textContent = 'Email me a code'; }
          if (d.code === 'EMAIL_OFF' || d.code === 'VERIFY_EMAIL') { send.disabled = true; again.disabled = true; acct.hidden = d.code !== 'VERIFY_EMAIL'; }
          say(e.message, 'bad');
        }
      }
      send.onclick = function () { ask(send); };
      again.onclick = function () { ask(again); };
      code.oninput = function () { code.value = code.value.replace(/\D/g, '').slice(0, 6); if (/bad/.test(msg.className)) say(''); };
      ok.onclick = async function () {
        if (code.value.length !== 6) { say('Type the 6-digit code from the email.', 'bad'); return; }
        ok.disabled = true; say('Checking\u2026', 'wait');
        try {
          var j = await C('/api/auth/approve/email/verify', { itemId: itemId, amountCents: cents, challengeId: chid, code: code.value });
          finish(null, j.approval);
        } catch (e) { ok.disabled = false; say(e.message, 'bad'); }
      };
      code.onkeydown = function (e) { if (e.key === 'Enter') ok.onclick(); };
      cancel.onclick = function () { finish(Object.assign(new Error('Cancelled. Nothing was charged.'), { data: { code: 'CANCELLED' } })); };
      (async function () {
        say('One moment\u2026', 'wait');
        try { st = await C('/api/auth/approve/email'); } catch (e) { st = {}; }
        if (done) return;
        say('');
        if (st.available) { ask(send); return; }
        if (st.emailVerified === false) { acct.hidden = false; say('Confirm your email on your account page first. Then you can approve with a code we email you.', 'bad'); return; }
        say('Email codes aren\u2019t working right now. Please try again later. Nothing was charged.', 'bad');
      })();
    });
  }
  window.MMMPayApprove = { approve: payApprove };
  window.MMMTopupEmail = { approve: approve };
})();
