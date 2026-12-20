/* wallet-panel v1 (TEST COPY ONLY): the account pages (Wallet, Points & badges, My orders, Invite a friend, Profile)
   slide in from the side over the icon Home, the same way the menu does, instead of loading a whole new page.
   - The account page is loaded quietly in the background a moment after Home shows, so it is ready before it is tapped.
   - Tapping an icon slides it in at once; if it is not ready yet (first seconds after opening), a light page with the
     right title shows and the account fills in when it arrives.
   - The corner arrow tab and its count stay on top, so the menu works from every page. The account page's old
     "Menu" button is hidden while it sits in the panel.
   - "Home" (and the phone's Back) slides it away again, straight back to the icon buttons.
   The same file runs inside the account page when it is in the panel (it then only wires the Home button and links).
   Reads nothing and sends nothing by itself. */
(function () {
  'use strict';
  var D = document, W = window;
  var inFrame = false;
  try { inFrame = W.frameElement && W.parent !== W && W.parent.MMMWalletPanel; } catch (e) {}

  /* ---------------- inside the panel (the account page) ---------------- */
  if (inFrame) {
    var P = W.parent.MMMWalletPanel;
    D.documentElement.classList.add('wp-inner');
    var st = D.createElement('style');
    st.textContent = 'html.wp-inner #tb-menu-btn,html.wp-inner #tb-menu,html.wp-inner #tb-scrim{display:none!important}' +
      /* leave room on the right of the bar for the corner arrow tab */
      'html.wp-inner header[data-tb]{padding-right:46px!important}';
    (D.head || D.documentElement).appendChild(st);
    function isHome(h) { return h === './' || h === '/' || h === 'index.html' || h === './index.html' || h === 'home-icons.html' || h === './home-icons.html'; }
    // window capture runs before the page's own document listeners (home-icons-back.js), so these win.
    W.addEventListener('click', function (e) {
      var t = e.target.closest && e.target.closest('#tb-back, a[href]');
      if (!t) return;
      if (t.id === 'tb-back') { e.preventDefault(); e.stopImmediatePropagation(); P.close(); return; }
      var h = t.getAttribute('href') || '';
      if (t.target === '_blank' || /^(#|javascript:|mailto:|tel:|sms:)/i.test(h)) return;
      if (/^(\.\/)?(wallet(-icons)?\.html)?#\w[\w-]*$/.test(h) && /wallet/.test(h)) { e.preventDefault(); e.stopImmediatePropagation(); location.hash = h.split('#')[1]; return; }
      e.preventDefault(); e.stopImmediatePropagation();
      if (isHome(h)) { P.close(); return; }
      var m = /^(?:\.\/)?(?:index\.html|home-icons\.html)?(#[\w-]+)$/.exec(h);
      if (m) { P.close(); P.home(m[1]); return; }
      try { W.parent.location.href = new URL(h, location.href).href; } catch (x) {}
    }, true);
    return;
  }

  /* ---------------- on the icon Home ---------------- */
  var B = D.body;
  if (!B || !D.getElementById('hi') || W.MMMWalletPanel) return;
  var SRC = 'wallet-icons.html';
  var TITLES = { wallet: 'Wallet', add: 'Add funds', orders: 'Orders', rewards: 'Rewards', updates: 'Updates', profile: 'Profile', signin: 'Sign-in' };
  var css = D.createElement('style');
  css.id = 'wp-css';
  css.textContent = [
    '#wp{position:fixed;inset:0;z-index:60;background:var(--bg,#fbf7fd);transform:translateX(102%);visibility:hidden;',
    '  transition:transform .28s cubic-bezier(.2,.8,.2,1),visibility 0s linear .28s;box-shadow:-12px 0 40px rgba(43,32,110,.22);will-change:transform}',
    '#wp.on{transform:none;visibility:visible;transition:transform .28s cubic-bezier(.2,.8,.2,1),visibility 0s}',
    '#wp iframe{position:absolute;inset:0;width:100%;height:100%;border:0;background:transparent;opacity:0;transition:opacity .15s}',
    '#wp.ready iframe{opacity:1}',
    '#wp-shell{position:absolute;inset:0;pointer-events:none}',
    '#wp.ready #wp-shell{display:none}',
    '#wp-shell .wp-bar{display:flex;align-items:center;gap:8px;min-height:58px;padding:calc(8px + env(safe-area-inset-top)) 46px 8px 12px;box-sizing:border-box;',
    '  border-bottom:3px solid transparent;border-image:linear-gradient(90deg,#d86bb0,#f0b03c) 1}',
    '#wp-shell .wp-back{display:inline-flex;align-items:center;min-height:40px;padding:0 10px 0 8px;border-radius:12px;border:1px solid rgba(155,132,217,.45);',
    '  background:linear-gradient(135deg,#fff,#f6effd);color:#4f3a9a;font:800 14px var(--sans,system-ui);pointer-events:auto}',
    '#wp-shell h2{margin:0;font:800 21px var(--round,var(--sans,system-ui));color:#7b5cd6}',
    '#wp-shell .wp-load{margin:28px auto;width:34px;height:34px;border-radius:50%;border:4px solid #eadff9;border-top-color:#9b6ad8;animation:wpspin .8s linear infinite}',
    '@keyframes wpspin{to{transform:rotate(360deg)}}',
    'body.wp-open{overflow:hidden}',
    '@media (prefers-reduced-motion:reduce){#wp,#wp.on{transition:none}}',
    /* tab-fit v1: the arrow tab sits inside the top bar (it used to hang below its line), and its count sits on the
       tab's left corner, where it can be seen (it used to run off the right edge of the screen) */
    'html body .cm-tab{top:calc(env(safe-area-inset-top) + 7px);height:42px}',
    'html body #cm-open .mmm-badge.abs{right:auto;left:-12px;top:-7px}'
  ].join('\n');
  D.head.appendChild(css);

  var wp = D.createElement('div');
  wp.id = 'wp'; wp.setAttribute('aria-hidden', 'true'); wp.setAttribute('role', 'dialog'); wp.setAttribute('aria-label', 'Your account');
  wp.innerHTML = '<div id="wp-shell"><div class="wp-bar"><button type="button" class="wp-back">\u2039 Home</button><h2 id="wp-title">Wallet</h2></div><div class="wp-load" aria-label="Loading"></div></div>';
  B.appendChild(wp);
  wp.querySelector('.wp-back').addEventListener('click', function () { close(); });
  try { wp.inert = true; } catch (e) {}

  var frame = null, ready = false, want = null, isOpen = false;
  function frameReady() {
    var d; try { d = frame.contentDocument; } catch (e) { return false; }
    return !!(d && d.readyState !== 'loading' && d.getElementById('an-bar') && !d.documentElement.classList.contains('mmm-prep'));
  }
  function load(tab) {
    if (frame) return;
    frame = D.createElement('iframe');
    frame.title = 'Your account';
    frame.src = SRC + '#' + (tab || 'wallet');
    wp.appendChild(frame);
    var n = 0;
    (function poll() {
      if (frameReady()) { ready = true; wp.classList.add('ready'); if (want) show(want); return; }
      if (++n < 400) setTimeout(poll, 50);
    })();
  }
  function show(tab) {
    if (!ready) return;
    var w = frame.contentWindow;
    try {
      if (w.location.hash !== '#' + tab) w.location.hash = tab;
      w.scrollTo(0, 0);
      if (tab === 'profile' && w.loadProfile) w.loadProfile();
    } catch (e) {}
    want = null;
  }
  function open(tab) {
    tab = tab || 'wallet';
    D.getElementById('wp-title').textContent = TITLES[tab] || 'Wallet';
    load(tab);
    if (ready) show(tab); else want = tab;
    if (!isOpen) {
      isOpen = true;
      try { history.pushState({ pg: B.getAttribute('data-pg') || 'home', wp: tab }, '', location.href); } catch (e) {}
    }
    wp.classList.add('on'); wp.removeAttribute('aria-hidden'); try { wp.inert = false; } catch (e) {}
    B.classList.add('wp-open');
  }
  function hide() {
    if (!isOpen) return;
    isOpen = false;
    wp.classList.remove('on'); wp.setAttribute('aria-hidden', 'true'); try { wp.inert = true; } catch (e) {}
    B.classList.remove('wp-open');
    // what was looked at in the account (money, rewards) can change the counts on Home and on the tab
    setTimeout(function () { try { if (W.MMMAttn && W.MMMAttn.load) W.MMMAttn.load(); if (W.MMMHomeIcons) W.MMMHomeIcons.paint(); } catch (e) {} }, 350);
  }
  function close() {
    if (!isOpen) return;
    if (history.state && history.state.wp) history.back(); else hide();
  }
  W.addEventListener('popstate', function (e) {
    var s = e.state || {};
    if (s.wp) { if (!isOpen) open(s.wp); } else hide();
  });
  // A link back to Home with a place in it (for example #app-fav): go there on Home.
  function home(hash) { location.href = 'home-icons.html' + (hash || ''); }

  // Links anywhere on Home (the menu included) that point at the account pages open the panel instead.
  D.addEventListener('click', function (e) {
    if (!B.classList.contains('mmm-member')) return;
    var a = e.target.closest && e.target.closest('a[href]');
    if (a) {
      var m = /^(?:\.\/)?wallet(?:-icons)?\.html(?:#([\w-]+))?$/.exec(a.getAttribute('href') || '');
      if (m && !/join|signin/.test(m[1] || '')) {
        e.preventDefault(); e.stopImmediatePropagation();
        var x = D.querySelector('#cm-panel .cm-x'); if (B.classList.contains('cm-lock') && x) x.click();
        open(m[1] || 'wallet'); return;
      }
    }
    // Anything else picked in the menu while the account is open: the account slides away so that page shows.
    if (isOpen && e.target.closest && e.target.closest('#cm-panel') && !e.target.closest('#cm-wallet, .cm-x, .cm-back, .cm-tabs, #cm-open')) {
      var tile = e.target.closest('button, a');
      if (tile) { hide(); try { history.replaceState({ pg: B.getAttribute('data-pg') || 'home' }, '', location.href); } catch (x) {} }
    }
  }, true);

  // Get the account page ready in the background once Home has settled.
  function warm() { if (B.classList.contains('mmm-member') && !B.classList.contains('wn-setup')) load('wallet'); }
  function later() { (W.requestIdleCallback || function (f) { return setTimeout(f, 1) })(function () { setTimeout(warm, 600); }, { timeout: 2500 }); }
  if (D.readyState === 'complete') later(); else W.addEventListener('load', later);

  W.MMMWalletPanel = { open: open, close: close, home: home, isOpen: function () { return isOpen; } };

  // Sent here from an account page that was opened on its own (home-icons.html?wp=rewards): slide that page in.
  var q = /[?&]wp=([\w-]+)/.exec(location.search);
  if (q) {
    try { history.replaceState(history.state, '', location.pathname + location.hash); } catch (e) {}
    var t0 = q[1];
    (function go(n) { if (B.classList.contains('mmm-member')) open(t0); else if (n < 60) setTimeout(function () { go(n + 1); }, 100); })(0);
  }
})();
