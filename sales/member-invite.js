/* member-invite v1 (signup-gate v1): members invite a friend by email, on the account page (wallet.html).
   Each invite is for one email and works once. The member shares the link themselves; nothing is emailed.
   While joining is invite-only, the old "Share my invite" referral buttons are hidden, because a referral
   link alone no longer lets anyone join (the friend's invite still carries the member's referral code). */
(function () {
  'use strict';
  var TOK = 'mmm-wallet-token';
  var acct = document.getElementById('acct');
  if (!acct) return;
  function tok() { try { return localStorage.getItem(TOK); } catch (e) { return null; } }
  function el(tag, a, kids) {
    var e = document.createElement(tag);
    for (var k in (a || {})) { if (k === 'text') e.textContent = a[k]; else e.setAttribute(k, a[k]); }
    (kids || []).forEach(function (c) { e.appendChild(typeof c === 'string' ? document.createTextNode(c) : c); });
    return e;
  }
  var css = document.createElement('style');
  css.textContent = '#mi-acct .mi-row{display:flex;gap:8px;margin-top:8px}#mi-acct .mi-row input{flex:1;min-width:0;font:16px var(--sans);padding:11px 12px;border:1px solid #d9cdee;border-radius:12px}' +
    '#mi-acct .mi-row .btn{flex:none;width:auto;margin:0;padding:11px 14px}#mi-acct .mi-msg{font-size:13.5px;margin:8px 0 0}#mi-acct .mi-msg.bad{color:#a3243b}#mi-acct .mi-msg.ok{color:#2f6b3a}' +
    '#mi-acct ul{list-style:none;padding:0;margin:10px 0 0}#mi-acct li{display:flex;align-items:center;gap:8px;padding:9px 0;border-top:1px solid var(--line,#eee);font-size:14px}' +
    '#mi-acct li span{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis}#mi-acct li small{color:var(--muted,#777)}#mi-acct .mini{flex:none}' +
    'body.mi-on #rw-acct .rw-row{display:none!important}';
  document.head.appendChild(css);

  var api = function (p, o) { return window.walletApi(p, o); };
  var shown = false;
  function share(link, email, msgEl) {
    var text = 'You\u2019re invited to Magic Mouse Memories! This invite is just for ' + email + ', so sign up with that email: ';
    if (navigator.share) { navigator.share({ title: 'Magic Mouse Memories invite', text: text, url: link }).catch(function () {}); return; }
    (navigator.clipboard ? navigator.clipboard.writeText(text + link) : Promise.reject()).then(function () {
      msgEl.className = 'mi-msg ok'; msgEl.textContent = 'Invite copied. Paste it in a text to ' + email + '.';
    }, function () { msgEl.className = 'mi-msg ok'; msgEl.textContent = 'Invite link: ' + link; });
  }
  function card() {
    var c = document.getElementById('mi-acct');
    if (c) return c;
    c = el('div', { class: 'card acct', id: 'mi-acct', 'data-an': 'wallet' }, [
      el('h3', { class: 'acct-h' }, [el('span', { class: 'ico', 'aria-hidden': 'true', text: '\u2709\uFE0F' }), 'Invite a friend to the beta']),
      el('div', { id: 'mi-body', 'aria-live': 'polite' })]);
    var after = document.getElementById('rw-acct') || acct.querySelector('.card.hero');
    if (after) after.after(c); else acct.appendChild(c);
    return c;
  }
  function paint(j) {
    if (!j.canInvite) { var o = document.getElementById('mi-acct'); if (o) o.remove(); document.body.classList.toggle('mi-on', j.mode !== 'open'); return; }
    document.body.classList.add('mi-on');
    card();
    var b = document.getElementById('mi-body'); b.textContent = '';
    b.appendChild(el('p', { class: 'acct-lead', text: 'Joining is by invitation right now. Enter your friend\u2019s email to get an invite link to send them. It works once, only for that email, for ' + j.inviteDays + ' days. When they join, they\u2019re linked to your referral code.' }));
    var inp = el('input', { type: 'email', inputmode: 'email', autocomplete: 'off', autocapitalize: 'none', spellcheck: 'false', placeholder: 'friend@example.com', 'aria-label': 'Friend\u2019s email' });
    var go = el('button', { class: 'btn', type: 'button', text: 'Invite' });
    var m = el('p', { class: 'mi-msg', role: 'status' });
    go.addEventListener('click', function () {
      var e = inp.value.trim(); if (!e) { inp.focus(); return; }
      go.disabled = true;
      api('/api/invites', { method: 'POST', body: JSON.stringify({ email: e }) }).then(function (r) {
        inp.value = ''; load(function () {
          var mm = document.querySelector('#mi-body .mi-msg');
          if (mm) { mm.className = 'mi-msg ok'; mm.textContent = 'Invite ready for ' + r.invite.email + '. Tap Send to share it.'; }
          share(r.invite.link, r.invite.email, mm || m);
        });
      }, function (er) { m.className = 'mi-msg bad'; m.textContent = er.message || 'That didn\u2019t work. Try again.'; })
        .then(function () { go.disabled = false; });
    });
    b.appendChild(el('div', { class: 'mi-row' }, [inp, go])); b.appendChild(m);
    if (j.invites.length) {
      var ul = el('ul');
      j.invites.forEach(function (v) {
        var lab = { waiting: 'Waiting', used: 'Joined', cancelled: 'Cancelled', expired: 'Expired' }[v.status];
        var li = el('li', {}, [el('span', { text: v.email }), el('small', { text: lab })]);
        if (v.status === 'waiting') {
          var s = el('button', { class: 'mini', type: 'button', text: 'Send' });
          s.addEventListener('click', function () { share(v.link, v.email, m); });
          var x = el('button', { class: 'mini', type: 'button', text: 'Cancel', 'aria-label': 'Cancel invite for ' + v.email });
          x.addEventListener('click', function () { api('/api/invites/' + v.id + '/cancel', { method: 'POST', body: '{}' }).then(function () { load(); }, function (er) { m.className = 'mi-msg bad'; m.textContent = er.message; }); });
          li.appendChild(s); li.appendChild(x);
        }
        ul.appendChild(li);
      });
      b.appendChild(ul);
    }
  }
  function load(then) {
    if (!tok() || !window.walletApi) return;
    api('/api/invites').then(function (j) { paint(j); if (then) then(); }, function () {});
  }
  var tries = 0;
  (function wait() {
    if (!acct.hidden && tok() && window.walletApi) { if (!shown) { shown = true; load(); } }
    else if (tries++ < 240) setTimeout(wait, 500);
  })();
  new MutationObserver(function () { if (!acct.hidden && tok() && !document.getElementById('mi-acct')) load(); }).observe(acct, { attributes: true, attributeFilter: ['hidden'] });
  // rewards.js repaints its card; keep ours right after it
  new MutationObserver(function () { var r = document.getElementById('rw-acct'), c = document.getElementById('mi-acct'); if (r && c && r.nextElementSibling !== c) r.after(c); }).observe(acct, { childList: true });
})();
