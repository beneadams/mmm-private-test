/* MMM Sales hs-hint v1 (PREVIEW, test copy only).
   A hint bar at the bottom of the screen that says which button adds MMM to the
   Home Screen, plus a bouncing arrow pointing at the spot where that button sits
   in the phone's own browser bar (the page cannot draw on the browser bar, so the
   arrow sits at the edge of the page, lined up with the button).
   Button spots follow Apple's and Google's own help pages:
     Safari iOS 27+ (Compact tabs, default): Page Menu button, left side of the address field (bottom)
     Safari iOS 26  (Compact tabs, default): More (...) button, right end of the bar (bottom)
     Safari iOS 18 and older, or Bottom/Top tabs: Share button, middle of the bottom bar
     Chrome Android: More (three dots), top right (or bottom right if the address bar was moved down)
     Samsung Internet: Menu, bottom right.  Edge Android: Menu, middle of the bottom bar.
   Usage: MMMHint.show({ onTop: true }) / MMMHint.hide(). Auto-runs when the script
   tag has data-auto="1". Never shows inside the installed Home Screen app or on a computer. */
(function () {
  'use strict';
  if (window.MMMHint) return;

  var STORE = 'mmm-hh-layout';
  var ua = navigator.userAgent || '';
  function standalone() {
    try { if (window.matchMedia('(display-mode: standalone)').matches) return true; } catch (e) {}
    return window.navigator.standalone === true;
  }
  var isIPhone = /iPhone|iPod/.test(ua);
  var isIPad = /iPad/.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  var isAndroid = /Android/i.test(ua);
  var iosOtherBrowser = (isIPhone || isIPad) && /CriOS|FxiOS|EdgiOS|OPiOS|GSA\/|FBAN|FBAV|Instagram|Line\//.test(ua);
  var safariMajor = (function () { var m = ua.match(/Version\/(\d+)/); return m ? parseInt(m[1], 10) : 0; })();

  var SHARE_SVG = '<svg class="hh-ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3v12M7.5 7.5 12 3l4.5 4.5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/><path d="M8 10H6.5A1.5 1.5 0 0 0 5 11.5v8A1.5 1.5 0 0 0 6.5 21h11a1.5 1.5 0 0 0 1.5-1.5v-8a1.5 1.5 0 0 0-1.5-1.5H16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>';
  var PAGEMENU_SVG = '<svg class="hh-ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h16M4 12h11M4 17h6" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/></svg>';
  var MORE_H = '<span class="hh-key">&bull;&bull;&bull;</span>';
  var MORE_V = '<span class="hh-key">&#8942;</span>';
  var MENU3 = '<span class="hh-key">&#9776;</span>';

  /* edge: 'top' | 'bottom'.  x: {left:px} | {right:px} | {pct:n} = centre of the button. */
  var LAYOUTS = {
    'ios-pagemenu': { edge: 'bottom', x: { left: 92 },
      text: 'Tap ' + PAGEMENU_SVG + ' <b>Page Menu</b> (left side of the address bar, below), then <b>Share</b>, then <b>Add to Home Screen</b>.',
      alt: 'ios-share', altLabel: 'Don\u2019t see it? My bar has a Share button' },
    'ios-more': { edge: 'bottom', x: { right: 38 },
      text: 'Tap ' + MORE_H + ' <b>More</b> at the bottom right, then <b>Share</b>, then <b>Add to Home Screen</b> (tap <b>View More</b> if it\u2019s hidden).',
      alt: 'ios-share', altLabel: 'Don\u2019t see \u2022\u2022\u2022? My bar has a Share button' },
    'ios-share': { edge: 'bottom', x: { pct: 50 },
      text: 'Tap ' + SHARE_SVG + ' <b>Share</b> in the middle of the bottom bar, then scroll to <b>Add to Home Screen</b>.',
      alt: null, altLabel: '' },
    'android-top': { edge: 'top', x: { right: 24 },
      text: 'Tap ' + MORE_V + ' at the <b>top right</b> (arrow above), then <b>Install app</b> or <b>Add to Home screen</b>.',
      alt: 'android-bottom', altLabel: 'My address bar is at the bottom' },
    'android-bottom': { edge: 'bottom', x: { right: 24 },
      text: 'Tap ' + MORE_V + ' at the <b>bottom right</b>, then <b>Install app</b> or <b>Add to Home screen</b>.',
      alt: 'android-top', altLabel: 'My address bar is at the top' },
    'samsung': { edge: 'bottom', x: { pct: 90 },
      text: 'Tap ' + MENU3 + ' <b>Menu</b> at the bottom right, then <b>Add page to</b>, then <b>Home screen</b>.',
      alt: 'android-top', altLabel: 'My menu button is at the top' },
    'edge-android': { edge: 'bottom', x: { pct: 50 },
      text: 'Tap ' + MORE_H + ' <b>Menu</b> in the middle of the bottom bar, then <b>Add to phone</b>.',
      alt: 'android-top', altLabel: 'My menu button is at the top' },
    'ios-safari-first': { edge: null,
      text: 'To add MMM to your Home Screen, open this page in <b>Safari</b>. An arrow there will show you which button to tap.',
      alt: null, altLabel: '' }
  };

  function defaultLayout() {
    if (isIPhone) {
      if (iosOtherBrowser) return 'ios-safari-first';
      if (safariMajor >= 27) return 'ios-pagemenu';
      if (safariMajor === 26) return 'ios-more';
      return 'ios-share';
    }
    if (isAndroid) {
      if (/SamsungBrowser/i.test(ua)) return 'samsung';
      if (/EdgA\//.test(ua)) return 'edge-android';
      return 'android-top';
    }
    return null; /* iPad and computers: no hint */
  }
  function pickLayout() {
    var d = defaultLayout();
    if (!d) return null;
    var saved = null;
    try { saved = localStorage.getItem(STORE); } catch (e) {}
    if (saved && LAYOUTS[saved] && saved.split('-')[0] === d.split('-')[0]) return saved;
    if (saved && LAYOUTS[saved] && d === 'samsung' && saved === 'android-top') return saved;
    if (saved && LAYOUTS[saved] && d === 'edge-android' && saved === 'android-top') return saved;
    return d;
  }

  var CSS = '' +
    '#hh-bar{position:fixed;left:10px;right:10px;z-index:2147483600;max-width:520px;margin:0 auto;' +
      'background:#ffffff;color:#3b2a4a;border:2px solid #c9a3e6;border-radius:16px;' +
      'box-shadow:0 8px 28px rgba(80,40,110,.28);padding:12px 40px 12px 14px;' +
      'font:15px/1.4 -apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,sans-serif;box-sizing:border-box}' +
    '#hh-bar.hh-b{bottom:calc(env(safe-area-inset-bottom,0px) + 58px)}' +
    '#hh-bar.hh-t,#hh-bar.hh-n{bottom:calc(env(safe-area-inset-bottom,0px) + 12px)}' +
    '#hh-bar .hh-h{font-weight:700;font-size:13px;letter-spacing:.02em;color:#8a4fc0;margin:0 0 3px}' +
    '#hh-bar .hh-tx{margin:0}' +
    '#hh-bar .hh-ic{width:19px;height:19px;vertical-align:-4px;color:#2f7bf6}' +
    '#hh-bar .hh-key{display:inline-block;min-width:20px;padding:0 5px;border-radius:7px;background:#efe6f8;' +
      'color:#2f2140;font-weight:800;text-align:center;line-height:20px}' +
    '#hh-bar .hh-alt{display:inline-block;margin-top:7px;background:none;border:0;padding:4px 0;' +
      'color:#8a4fc0;font:inherit;font-size:13px;text-decoration:underline;cursor:pointer}' +
    '#hh-bar .hh-x{position:absolute;top:6px;right:6px;width:30px;height:30px;border:0;border-radius:50%;' +
      'background:#f3ecfa;color:#5b3d78;font-size:18px;line-height:30px;cursor:pointer;padding:0}' +
    '#hh-arrow{position:fixed;z-index:2147483601;width:34px;height:46px;margin-left:-17px;pointer-events:none;' +
      'filter:drop-shadow(0 2px 4px rgba(80,40,110,.35))}' +
    '#hh-arrow.hh-b{bottom:calc(env(safe-area-inset-bottom,0px) + 4px);animation:hhDown 1.1s ease-in-out infinite}' +
    '#hh-arrow.hh-t{top:calc(env(safe-area-inset-top,0px) + 4px);animation:hhUp 1.1s ease-in-out infinite}' +
    '#hh-arrow.hh-t svg{transform:rotate(180deg)}' +
    '@keyframes hhDown{0%,100%{transform:translateY(-8px)}50%{transform:translateY(0)}}' +
    '@keyframes hhUp{0%,100%{transform:translateY(8px)}50%{transform:translateY(0)}}' +
    '@media (prefers-reduced-motion:reduce){#hh-arrow{animation:none!important}}' +
    'body.hh-on #mg-gate .mg-card{margin-bottom:190px}' +
    'body.hh-top #mg-gate .mg-card{padding-top:46px}body.hh-top:not(.mg-x){padding-top:50px}body.hh-on{padding-bottom:190px!important}';

  var ARROW_SVG = '<svg viewBox="0 0 34 46" width="34" height="46" aria-hidden="true">' +
    '<path d="M17 44 2 26h9V2h12v24h9z" fill="#a866e0" stroke="#ffffff" stroke-width="2.5" stroke-linejoin="round"/></svg>';

  var state = { on: false, layout: null };

  function ensureCss() {
    if (document.getElementById('hh-css')) return;
    var s = document.createElement('style'); s.id = 'hh-css'; s.textContent = CSS;
    document.head.appendChild(s);
  }
  function placeArrow(a, L) {
    a.className = L.edge === 'top' ? 'hh-t' : 'hh-b';
    a.style.left = ''; a.style.right = '';
    if (L.x.pct != null) a.style.left = L.x.pct + '%';
    else if (L.x.left != null) a.style.left = 'calc(env(safe-area-inset-left,0px) + ' + L.x.left + 'px)';
    else a.style.left = 'calc(100% - env(safe-area-inset-right,0px) - ' + L.x.right + 'px)';
    a.setAttribute('data-layout', state.layout);
  }
  function render() {
    var L = LAYOUTS[state.layout];
    var bar = document.getElementById('hh-bar');
    if (!bar) {
      bar = document.createElement('div'); bar.id = 'hh-bar';
      bar.setAttribute('role', 'note'); bar.setAttribute('aria-live', 'polite');
      document.body.appendChild(bar);
    }
    bar.className = L.edge === 'bottom' ? 'hh-b' : (L.edge === 'top' ? 'hh-t' : 'hh-n');
    bar.setAttribute('data-layout', state.layout);
    document.body.classList.toggle('hh-top', L.edge === 'top');
    bar.innerHTML = '<p class="hh-h">Add MMM to your Home Screen</p>' +
      '<p class="hh-tx">' + L.text + '</p>' +
      (L.alt ? '<button type="button" class="hh-alt">' + L.altLabel + '</button>' : '') +
      '<button type="button" class="hh-x" aria-label="Hide this tip">&times;</button>';
    var altBtn = bar.querySelector('.hh-alt');
    if (altBtn) altBtn.addEventListener('click', function () {
      state.layout = L.alt;
      try { localStorage.setItem(STORE, L.alt); } catch (e) {}
      render();
    });
    bar.querySelector('.hh-x').addEventListener('click', function () {
      try { sessionStorage.setItem('mmm-hh-hidden', '1'); } catch (e) {}
      hide();
    });
    var a = document.getElementById('hh-arrow');
    if (L.edge) {
      if (!a) { a = document.createElement('div'); a.id = 'hh-arrow'; a.innerHTML = ARROW_SVG; document.body.appendChild(a); }
      placeArrow(a, L);
    } else if (a) { a.parentNode.removeChild(a); }
  }
  function show(opts) {
    opts = opts || {};
    if (standalone()) return false;
    try { if (!opts.force && sessionStorage.getItem('mmm-hh-hidden') === '1') return false; } catch (e) {}
    var layout = opts.layout && LAYOUTS[opts.layout] ? opts.layout : pickLayout();
    if (!layout) return false;
    state.on = true; state.layout = layout;
    ensureCss();
    document.body.classList.add('hh-on');
    render();
    return true;
  }
  function hide() {
    state.on = false;
    ['hh-bar', 'hh-arrow'].forEach(function (id) { var n = document.getElementById(id); if (n) n.parentNode.removeChild(n); });
    if (document.body) { document.body.classList.remove('hh-on'); document.body.classList.remove('hh-top'); }
  }

  window.MMMHint = { show: show, hide: hide, layouts: LAYOUTS, current: function () { return state.on ? state.layout : null; } };

  var me = document.currentScript;
  if (me && me.getAttribute('data-auto') === '1') {
    var go = function () { show(); };
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', go); else go();
  }
})();
