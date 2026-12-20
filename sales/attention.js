/* attention v1: paw badges for members (things that need a look). Counts come from /api/me/attention.
   On the home app: a count on the menu button, on the Wallet tile and on My custom requests.
   Other pages (the account) read window.MMMAttn and the 'mmm-attention' event. Shows nothing to guests. */
(function () {
  if (window.MMMAttn) return;
  var TOK = 'mmm-wallet-token';
  var API = (localStorage.getItem('mmm-wallet-api') || (location.hostname.endsWith('.pythonanywhere.com') || location.hostname === 'localhost' || location.hostname === '127.0.0.1' ? location.origin : '')).replace(/\/$/, '');
  var PAW = "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='%23ffffff'%3E%3Cellipse cx='5' cy='10' rx='2.3' ry='3'/%3E%3Cellipse cx='9.5' cy='5.5' rx='2.3' ry='3'/%3E%3Cellipse cx='14.5' cy='5.5' rx='2.3' ry='3'/%3E%3Cellipse cx='19' cy='10' rx='2.3' ry='3'/%3E%3Cpath d='M12 11c3.6 0 6.5 3.6 6.5 6.6 0 2.4-2 3.4-3.6 3.4-1.3 0-1.9-.7-2.9-.7s-1.6.7-2.9.7c-1.6 0-3.6-1-3.6-3.4C5.5 14.6 8.4 11 12 11z'/%3E%3C/svg%3E";
  var css = document.createElement('style');
  css.id = 'mmm-attn-css';
  css.textContent = [
    '.mmm-badge{display:inline-flex;align-items:center;justify-content:center;gap:2px;min-width:20px;height:20px;padding:0 6px 0 5px;box-sizing:border-box;border-radius:999px;background:linear-gradient(135deg,#e46aa6,#c04f9b);color:#fff;font:800 11.5px/1 -apple-system,BlinkMacSystemFont,"Segoe UI",sans-serif;box-shadow:0 0 0 2px #fff,0 2px 6px rgba(192,79,155,.35);pointer-events:none;flex:none;animation:mmmBadgeIn .3s cubic-bezier(.2,1.5,.4,1)}',
    '.mmm-badge::before{content:"";width:10px;height:10px;background:url("' + PAW + '") center/contain no-repeat}',
    '.mmm-badge.abs{position:absolute;top:-5px;right:-5px;z-index:2}',
    '.mmm-badge.dot{min-width:12px;height:12px;padding:0}.mmm-badge.dot::before{width:8px;height:8px}',
    '.cm-hbtn{position:relative}',
    '.cm-tile .mmm-badge{margin-left:auto;margin-right:2px}',
    '@keyframes mmmBadgeIn{from{transform:scale(.4);opacity:0}}',
    '@media (prefers-reduced-motion:reduce){.mmm-badge{animation:none}}'
  ].join('\n');
  document.head.appendChild(css);

  var state = { counts: {}, total: 0, items: [], signedIn: false };
  function token() { try { return localStorage.getItem(TOK) || ''; } catch (e) { return ''; } }

  function badge(host, n, cls) {
    if (!host) return;
    var b = host.querySelector(':scope > .mmm-badge');
    if (!n) { if (b) b.remove(); return; }
    var want = 'mmm-badge' + (cls ? ' ' + cls : ''), txt = n > 99 ? '99+' : String(n);
    if (b && b.className === want && b.textContent === txt) return; // unchanged: no DOM write (keeps observers calm)
    if (!b) { b = document.createElement('span'); host.appendChild(b); }
    b.className = want;
    b.textContent = txt;
    b.setAttribute('aria-label', n + ' new');
    b.setAttribute('role', 'status');
  }

  function others() { return Math.max(0, state.total - (state.counts.requests || 0)); }

  function paintHome() {
    badge(document.getElementById('cm-open'), state.total, 'abs');
    var panel = document.getElementById('cm-panel');
    if (!panel) return;
    badge(document.getElementById('cm-wallet'), others());
    panel.querySelectorAll('.cm-tile').forEach(function (t) {
      var b = t.querySelector('.cm-tile-tx b');
      var name = b ? b.textContent.trim() : '';
      if (name === 'My custom requests') badge(t, state.counts.requests || 0);
      else if (name === 'Preorders') badge(t, state.counts.preorders || 0);
    });
  }

  var painting = false;
  function paint() {
    if (painting) return;
    painting = true;
    try { paintHome(); } finally { painting = false; }
    try { if (navigator.setAppBadge) { if (state.total) navigator.setAppBadge(state.total); else navigator.clearAppBadge(); } } catch (e) {}
  }

  var busy = null;
  function load() {
    if (!token() || !API) { state = { counts: {}, total: 0, items: [], signedIn: false }; paint(); return Promise.resolve(state); }
    if (busy) return busy;
    busy = fetch(API + '/api/me/attention', { headers: { Authorization: 'Bearer ' + token() }, cache: 'no-store' })
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (d) {
        if (d) state = d;
        paint();
        window.dispatchEvent(new CustomEvent('mmm-attention', { detail: state }));
        return state;
      })
      .catch(function () { return state; })
      .then(function (s) { busy = null; return s; });
    return busy;
  }

  function seen(keys) {
    if (!token() || !API || !keys || !keys.length) return Promise.resolve();
    var has = keys.some(function (k) { return state.counts[k]; });
    if (!has) return Promise.resolve();
    return fetch(API + '/api/me/attention/seen', { method: 'POST', headers: { Authorization: 'Bearer ' + token(), 'Content-Type': 'application/json' }, body: JSON.stringify({ keys: keys }) })
      .catch(function () {}).then(load);
  }

  window.MMMAttn = { load: load, seen: seen, badge: badge, state: function () { return state; } };

  // The menu panel redraws its tiles each time it opens: paint them again when it changes.
  var mo = new MutationObserver(function () { if (!painting) paintHome(); });
  function watch() { mo.observe(document.body, { childList: true, subtree: true }); }
  if (document.body) watch(); else document.addEventListener('DOMContentLoaded', watch);

  document.addEventListener('visibilitychange', function () { if (!document.hidden) load(); });
  window.addEventListener('mmm-wallet', function () { load(); });
  setInterval(function () { if (!document.hidden) load(); }, 90000);
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', load); else load();
})();
