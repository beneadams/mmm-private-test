/* signup-gate v1: invite-only sign-up on the pages.
   The server decides (signup_gate.py); this only makes the pages match it.
   - An invite link (?invite=...) is remembered on this device, and the sign-up form locks to the invited email.
   - With no valid invite while sign-ups are invite-only or off, guests see "Sign in" in place of "Join free",
     and the wallet page explains how joining works now. Members never see any of this. */
(function () {
  'use strict';
  var KEY = 'mmm-invite', TOK = 'mmm-wallet-token';
  var signed = false, tok = '';
  try { signed = !!localStorage.getItem(TOK); } catch (e) {}
  try {
    var u = new URLSearchParams(location.search).get('invite') || '';
    if (/^[A-Za-z0-9_-]{16,64}$/.test(u)) { tok = u; localStorage.setItem(KEY, u); }
    else tok = localStorage.getItem(KEY) || '';
  } catch (e) {}
  if (signed) return;

  var css = document.createElement('style');
  css.textContent = '.sg-note{margin:6px 0 14px;padding:14px;border-radius:14px;background:var(--lav-soft,#efe9fb);color:#3f3180;font-size:14.5px;line-height:1.45}' +
    '.sg-note b{display:block;font-size:16px;margin-bottom:4px;color:#2f2466}.sg-lock{margin:6px 0 0;font-size:13px;color:#47388a}' +
    'body.sg-closed #j-form,body.sg-closed #join>.sub,body.sg-closed #join>h2#j-title{display:none!important}';
  (document.head || document.documentElement).appendChild(css);

  function q(s) { return document.querySelector(s); }
  function ready(f) { if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', f); else f(); }

  function relabel(root) {
    // Buttons and links that offered joining now offer signing in.
    var els = (root || document).querySelectorAll('a,button,b,span,p');
    for (var i = 0; i < els.length; i++) {
      var el = els[i];
      if (el.closest && el.closest('#join,.sg-note')) continue;
      if (el.children.length) continue;
      var t = (el.textContent || '').trim();
      if (el.tagName === 'A' && /^(Join free|Sign up)$/.test(t)) { el.textContent = 'Sign in'; el.setAttribute('href', 'wallet.html#signin'); continue; }
      if (t === 'Join free') { el.textContent = 'Members sign in'; continue; }
      if (/Join free/.test(t)) {
        var n = t.replace(/Members only\. Join free/g, 'Members only').replace(/Join free to /g, 'Sign in to ').replace(/Join free/g, 'Sign in');
        if (n !== t) el.textContent = n;
      }
      if (el.tagName === 'A' && t === 'Sign up or sign in') el.textContent = 'Sign in';
    }
    var g = q('p.w-guest');
    if (g && /Nothing to pay/.test(g.textContent)) g.textContent = 'Joining is by invitation right now. Members, sign in to see our preorders, ready-to-buy items and closet finds.';
  }

  function closedNote(st) {
    var join = q('#join');
    if (!join || join.tagName !== 'DIV' || q('.sg-note')) return;
    document.body.classList.add('sg-closed');
    var ts = document.getElementById('j-to-signin'); if (ts && ts.parentNode && ts.parentNode !== join) ts.parentNode.hidden = true;
    var d = document.createElement('div');
    d.className = 'sg-note'; d.setAttribute('role', 'status');
    var b = document.createElement('b'), p = document.createElement('div');
    var why = st.invite && !st.invite.valid ? ({ used: 'This invite has already been used. ', cancelled: 'This invite was cancelled. ',
      expired: 'This invite has expired. ', unknown: 'This invite link doesn\u2019t work. ' })[st.invite.reason] || '' : '';
    if (st.mode === 'off') { b.textContent = 'We aren\u2019t taking new sign-ups right now'; p.textContent = 'Already a member? Sign in below.'; }
    else {
      b.textContent = 'Joining is by invitation only';
      p.textContent = why + 'Right now the only way in is to apply as a beta tester. Already picked? Open the sign-up link we sent you. Each invite works only with the email it was sent to. Already a member? Sign in below.';
    }
    d.appendChild(b); d.appendChild(p);
    if (st.mode !== 'off') { // beta-flow v2: the beta application is the way in
      var ap = document.createElement('a'); ap.href = '/apply'; ap.className = 'btn'; ap.id = 'sg-apply';
      ap.style.cssText = 'display:inline-block;margin-top:10px;text-decoration:none'; ap.textContent = 'Apply to be a beta tester'; d.appendChild(ap);
    }
    join.insertBefore(d, join.firstChild);
  }

  function lockEmail(email) {
    var f = q('#j-email');
    if (!f) return;
    window.MMM_INVITE = tok;
    f.value = email; f.readOnly = true; f.setAttribute('aria-readonly', 'true');
    if (!q('.sg-lock')) {
      var s = document.createElement('p'); s.className = 'sg-lock';
      s.textContent = 'You were invited with this email. Your account must use it.';
      f.parentNode.appendChild(s);
    }
    var sub = q('#join>.sub');
    if (sub && !/invited/.test(sub.textContent)) sub.textContent = 'You\u2019re invited! ' + sub.textContent;
  }

  fetch('/api/signup/status' + (tok ? '?invite=' + encodeURIComponent(tok) : ''), { credentials: 'same-origin', cache: 'no-store' })
    .then(function (r) { return r.ok ? r.json() : null; })
    .then(function (st) {
      if (!st) return;
      window.MMM_SIGNUP = st;
      if (st.invite && !st.invite.valid) { try { localStorage.removeItem(KEY); } catch (e) {} }
      ready(function () {
        if (st.invite && st.invite.valid) { lockEmail(st.invite.email); return; }
        if (st.open) return;
        closedNote(st);
        relabel(document);
        var inv = q('a#join');  // invite.html (referral page)
        if (inv) { inv.textContent = 'Sign in'; inv.href = 'wallet.html#signin'; }
        var mo = new MutationObserver(function (ms) {
          for (var i = 0; i < ms.length; i++) for (var j = 0; j < ms[i].addedNodes.length; j++) {
            var n = ms[i].addedNodes[j];
            if (n.nodeType === 1) relabel(n.parentNode || n);
          }
        });
        mo.observe(document.body, { childList: true, subtree: true });
      });
    })
    .catch(function () {});
})();
