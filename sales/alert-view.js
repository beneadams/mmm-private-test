/* alert-photo v1 (Dec 19, 2026): an alert from "Message a group" opens the shop at ./?alert=<token>.
   This shows that alert's title, message and photo, so iPhones (which don't show pictures in alerts) see the photo too. */
(function () {
  'use strict';
  var m = /[?&]alert=([0-9a-f]{24})(?:&|$)/.exec(location.search);
  if (!m) return;
  var token = m[1];
  try {  // take the token out of the address so a refresh or a share doesn't open it again
    var q = new URLSearchParams(location.search); q.delete('alert');
    var qs = q.toString();
    history.replaceState(history.state, '', location.pathname + (qs ? '?' + qs : '') + location.hash);
  } catch (e) {}
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return {'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]; }); };
  var css = '.av-wrap{position:fixed;inset:0;z-index:10000;background:rgba(48,36,92,.55);display:flex;align-items:center;justify-content:center;padding:16px;'
    + 'padding-top:max(16px,env(safe-area-inset-top));padding-bottom:max(16px,env(safe-area-inset-bottom))}'
    + '.av-card{background:#fff;color:#2f2a3d;border-radius:18px;max-width:460px;width:100%;max-height:100%;overflow:auto;-webkit-overflow-scrolling:touch;box-shadow:0 12px 40px rgba(0,0,0,.25);'
    + 'font-family:inherit}'
    + '.av-card img{display:block;width:100%;height:auto;max-height:60vh;object-fit:contain;background:#f4eef8;border-radius:18px 18px 0 0}'
    + '.av-in{padding:16px 18px 18px}.av-from{font-size:13px;color:#6b5f80;margin:0 0 4px}'
    + '.av-in h2{font-size:20px;margin:0 0 6px;line-height:1.25}.av-in p{margin:0 0 14px;white-space:pre-wrap;line-height:1.45;font-size:16px}'
    + '.av-btn{display:block;width:100%;border:0;border-radius:12px;padding:12px;font-size:16px;font-weight:700;background:#7a4fb5;color:#fff;cursor:pointer}';
  function show(d) {
    if (document.querySelector('.av-wrap')) return;
    var st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);
    var w = document.createElement('div');
    w.className = 'av-wrap'; w.setAttribute('role', 'dialog'); w.setAttribute('aria-modal', 'true'); w.setAttribute('aria-label', d.title || 'Alert');
    var when = '';
    try { when = new Date(d.sentAt * 1000).toLocaleDateString(undefined, {month: 'short', day: 'numeric'}); } catch (e) {}
    w.innerHTML = '<div class="av-card">' + (d.photo ? '<img src="' + esc(d.photo) + '" alt="Photo from Magic Mouse Memories">' : '')
      + '<div class="av-in"><div class="av-from">Magic Mouse Memories' + (when ? ' \u00b7 ' + esc(when) : '') + '</div>'
      + '<h2>' + esc(d.title) + '</h2><p>' + esc(d.body) + '</p><button type="button" class="av-btn">Close</button></div></div>';
    var img = w.querySelector('img');
    if (img) img.onerror = function () { img.remove(); };
    var close = function () { w.remove(); document.removeEventListener('keydown', onKey); };
    var onKey = function (e) { if (e.key === 'Escape') close(); };
    w.querySelector('.av-btn').onclick = close;
    w.addEventListener('click', function (e) { if (e.target === w) close(); });
    document.addEventListener('keydown', onKey);
    document.body.appendChild(w);
    w.querySelector('.av-btn').focus({preventScroll: true});
  }
  function afterSplash(fn) {  // wait for the opening logo to fade, up to 8 seconds
    var t0 = Date.now();
    (function tick() {
      var sp = document.getElementById('mmm-splash'), gone = !sp || sp.classList.contains('out');
      if (!gone) { try { gone = getComputedStyle(sp).visibility === 'hidden' || getComputedStyle(sp).display === 'none'; } catch (e) {} }
      if (gone || Date.now() - t0 > 8000) setTimeout(fn, 300); else setTimeout(tick, 200);
    })();
  }
  function go() {
    fetch('/api/alerts/' + token, {cache: 'no-store', credentials: 'same-origin'})
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (d) { if (d && d.title) afterSplash(function () { show(d); }); })
      .catch(function () {});
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', go); else go();
})();
