/* nobar-welcome v3 (beta-switch LIVE): the big button's words follow Seller admin > Beta applications > Beta mode:
   on = "Join the beta", off (live) = "Join now". Read from /api/beta/apply/status (mode), remembered on the phone
   so the words don't jump on the next visit. It still opens /apply either way.
   nobar-welcome v2 (beta-flow PREVIEW): Join now opens the beta application (/apply), the only way in for now.
   nobar-welcome v1: guests' first page. Big "Join now" button (opens the join form),
   and a small "Already have an account? Sign in" line under it. Members are not touched.
   signup-gate.js renames "Join free" to "Sign in" while joining is invite-only; this keeps the big
   button as Join now, because the join page itself explains how joining works right now. */
(function () {
  'use strict';
  function guest() { return document.body && document.body.classList.contains('mmm-guest'); }
  var KEY = 'mmm-join-mode';
  var mode = 'beta';
  try { if (localStorage.getItem(KEY) === 'live') mode = 'live'; } catch (e) {}
  function label() { return mode === 'live' ? 'Join now' : 'Join the beta'; }
  function setJoin(b) {
    if (!guest()) return;
    if (b.textContent !== label()) b.textContent = label();
    if (b.getAttribute('href') !== '/apply') b.setAttribute('href', '/apply');
  }
  function init() {
    var b = document.getElementById('w-join');
    if (!b) return;
    setJoin(b);
    var cta = b.parentNode;
    if (cta && !document.querySelector('.nb-signin')) {
      var p = document.createElement('p'); p.className = 'nb-signin';
      p.appendChild(document.createTextNode('Already have an account? '));
      var a = document.createElement('a'); a.href = 'wallet.html#signin'; a.id = 'w-signin'; a.textContent = 'Sign in';
      p.appendChild(a);
      cta.parentNode.insertBefore(p, cta.nextSibling);
    }
    try {
      fetch('/api/beta/apply/status', { cache: 'no-store', credentials: 'same-origin' })
        .then(function (r) { return r.ok ? r.json() : null; })
        .then(function (d) {
          if (!d || (d.mode !== 'beta' && d.mode !== 'live')) return;
          mode = d.mode;
          try { localStorage.setItem(KEY, mode); } catch (e) {}
          setJoin(b);
        }).catch(function () {});
    } catch (e) {}
    if (window.MutationObserver) new MutationObserver(function () { setJoin(b); })
      .observe(b, { childList: true, characterData: true, subtree: true, attributes: true, attributeFilter: ['href'] });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
