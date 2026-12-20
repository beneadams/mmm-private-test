/* MMM Sales member-gate v1: member pages open in the Home Screen app.
   Signed-in members who open the site in an ordinary browser tab see how to add the app to their Home
   Screen (or open it again) instead of member pages. Signed-out visitors keep the welcome page, sign-up
   and sign-in everywhere. Opened from the Home Screen icon (standalone), nothing changes.
   This is a guide, not security: a browser can't prove how it was opened. The server checks every
   member request itself (wallet-api/member_gate.py and each route's own sign-in check).
   Load in <head>, before the page's own scripts. */
(function () {
  'use strict';
  var TOK = 'mmm-wallet-token';
  var html = document.documentElement;
  function tok() { try { return localStorage.getItem(TOK) || ''; } catch (e) { return ''; } }
  function mq(q) { try { return window.matchMedia && matchMedia(q).matches; } catch (e) { return false; } }
  var standalone = navigator.standalone === true || mq('(display-mode: standalone)') || mq('(display-mode: fullscreen)') ||
    mq('(display-mode: minimal-ui)') || mq('(display-mode: window-controls-overlay)');
  window.MMMGate = { standalone: standalone };
  if (standalone) { html.classList.add('mg-app'); return; }

  var css = '' +
    'html.mg-on,html.mg-on body{overflow:hidden!important;height:100%}' +
    'html.mg-on body>*:not(#mg-gate):not(.ms-wrap):not(#hh-bar):not(#hh-arrow){visibility:hidden!important}' +
    'html.mg-on .ms-wrap{z-index:2147483600!important}' +
    '#mg-gate{position:fixed;inset:0;z-index:2147483000;overflow-y:auto;-webkit-overflow-scrolling:touch;visibility:visible!important;' +
    'background:linear-gradient(180deg,#fbf7fd 0%,#f3ecfb 55%,#fde8f1 100%);color:#2f2a3d;' +
    'font:16px/1.5 -apple-system,BlinkMacSystemFont,"SF Pro Text","Segoe UI",Roboto,sans-serif;' +
    'padding:calc(18px + env(safe-area-inset-top)) 16px calc(28px + env(safe-area-inset-bottom))}' +
    '#mg-gate *{box-sizing:border-box}' +
    '#mg-gate .mg-card{max-width:520px;margin:0 auto}' +
    '#mg-gate .mg-top{display:flex;align-items:center;gap:12px;margin:4px 2px 10px}' +
    '#mg-gate .mg-logo{width:52px;height:52px;border-radius:14px;flex:none;box-shadow:0 2px 10px rgba(120,90,180,.18)}' +
    '#mg-gate h1{font-size:23px;line-height:1.2;margin:0}' +
    '#mg-gate .mg-sub{margin:0 2px 14px;color:#5d5675;font-size:15px}' +
    '#mg-gate ol{list-style:none;margin:0;padding:0;counter-reset:mg}' +
    '#mg-gate li{counter-increment:mg;position:relative;background:#fff;border:1px solid #e7def4;border-radius:18px;padding:14px 14px 14px 56px;margin-bottom:10px}' +
    '#mg-gate li::before{content:counter(mg);position:absolute;left:14px;top:14px;width:30px;height:30px;border-radius:50%;' +
    'background:linear-gradient(135deg,#e8e0fb,#f9e2ec);color:#4a3a78;font-weight:800;display:grid;place-items:center}' +
    '#mg-gate li.mg-done::before{content:"\\2713";background:#c7f2dc;color:#1f6a43}' +
    '#mg-gate li b{display:block;font-size:16.5px;margin-bottom:2px}' +
    '#mg-gate li span{display:block;color:#6b6483;font-size:14.5px}' +
    '#mg-gate .mg-btn{display:block;width:100%;min-height:46px;margin-top:10px;border:0;border-radius:14px;cursor:pointer;' +
    'background:linear-gradient(135deg,#b9a6ea,#e9a8c8);color:#fff;font-family:inherit;font-weight:700;font-size:16px;text-align:center;text-decoration:none;line-height:46px;padding:0 12px}' +
    '#mg-gate .mg-btn[disabled]{opacity:.6}' +
    '#mg-gate .mg-link{display:inline-block;margin-top:8px;color:#7a4fc0;font-weight:600;font-size:14.5px}' +
    '#mg-gate .mg-msg{margin-top:8px;font-size:14px;font-weight:600}' +
    '#mg-gate .mg-msg.ok{color:#1f6a43}#mg-gate .mg-msg.bad{color:#a12d5d}' +
    '#mg-gate details{background:rgba(255,255,255,.7);border:1px solid #e7def4;border-radius:14px;padding:10px 14px;margin:10px 0 0}' +
    '#mg-gate summary{cursor:pointer;font-weight:700;font-size:15px}' +
    '#mg-gate details p{margin:8px 0 2px;color:#5d5675;font-size:14.5px}' +
    '#mg-gate .mg-out{display:block;margin:16px auto 0;background:none;border:0;color:#6b6483;font-family:inherit;font-weight:600;font-size:14.5px;text-decoration:underline;cursor:pointer;min-height:44px}' +
    '#mg-gate .mg-note{font-size:13px;color:#7b7593;margin:12px 2px 0}';

  var st = document.createElement('style');
  st.id = 'mg-style';
  st.textContent = css;
  (document.head || html).appendChild(st);

  var ua = navigator.userAgent || '';
  var isIOS = /iPhone|iPad|iPod/i.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  var isAndroid = /Android/i.test(ua);
  var iosOtherBrowser = isIOS && /CriOS|FxiOS|EdgiOS|OPiOS/.test(ua);
  var safariMajor = (function () { var m = ua.match(/Version\/(\d+)/); return m ? parseInt(m[1], 10) : 0; })();
  // hs-hint v1: the bottom hint bar with an arrow at the real button (hs-hint.js).
  function hint(onOff) {
    if (!onOff) { if (window.MMMHint) MMMHint.hide(); return; }
    if (window.MMMHint) { MMMHint.show(); return; }
    var s = document.createElement('script'); s.src = 'hs-hint.js?v=1';
    s.onload = function () { if (gate && window.MMMHint) MMMHint.show(); };
    document.head.appendChild(s);
  }
  var bip = null;
  window.addEventListener('beforeinstallprompt', function (e) { e.preventDefault(); bip = e; var b = document.getElementById('mg-install'); if (b) b.hidden = false; });

  function el(tag, attrs, kids) {
    var e = document.createElement(tag);
    Object.keys(attrs || {}).forEach(function (k) { if (k === 'text') e.textContent = attrs[k]; else e.setAttribute(k, attrs[k]); });
    (kids || []).forEach(function (k) { e.appendChild(typeof k === 'string' ? document.createTextNode(k) : k); });
    return e;
  }
  async function call(path, body) {
    var h = { 'Content-Type': 'application/json', Authorization: 'Bearer ' + tok() };
    var r = await fetch(path, body === undefined ? { headers: h, cache: 'no-store' } : { method: 'POST', headers: h, body: JSON.stringify(body) });
    var j = {};
    try { j = await r.json(); } catch (e) {}
    if (!r.ok) { var x = new Error(j.error || ('Error ' + r.status)); x.status = r.status; x.data = j; throw x; }
    return j;
  }

  function howToAdd() {
    if (iosOtherBrowser) return 'Open this page in Safari first (copy the link). Then tap the Share button, choose Add to Home Screen, keep \u201cOpen as Web App\u201d on, and tap Add.';
    if (isIOS && safariMajor >= 27) return 'In Safari, tap the Page Menu button (left side of the address bar), then Share, then Add to Home Screen. Keep \u201cOpen as Web App\u201d on and tap Add. (If your bar has a Share button, tap that instead.)';
    if (isIOS && safariMajor === 26) return 'In Safari, tap the \u2022\u2022\u2022 More button (bottom right), then Share, then Add to Home Screen. Keep \u201cOpen as Web App\u201d on and tap Add. (If your bar has a Share button, tap that instead.)';
    if (isIOS) return 'In Safari, tap the Share button (the square with an arrow), choose Add to Home Screen, keep \u201cOpen as Web App\u201d on, and tap Add.';
    if (isAndroid && /SamsungBrowser/i.test(ua)) return 'In Samsung Internet, tap the \u2630 Menu button (bottom right), then Add page to, then Home screen, and confirm.';
    if (isAndroid) return 'In Chrome, tap the \u22ee menu, then Install app or Add to Home screen, and confirm.';
    return 'On a computer, use your browser\u2019s Install app option (Chrome or Edge: the install icon in the address bar; Safari on a Mac: File, then Add to Dock). On your phone, open this site and add it to your Home Screen.';
  }

  var gate = null, state = { passkeys: null, emailSignIn: false };

  function build() {
    if (gate) return;
    // magic-link v1: no Face ID step. In the app, members sign in with a link sent to their email.
    var inst = el('button', { type: 'button', class: 'mg-btn', id: 'mg-install', text: 'Install the app' });
    inst.hidden = !bip;
    var s1 = el('li', {}, [el('b', { text: 'Add MMM Sales to your Home Screen' }), el('span', { text: howToAdd() }), inst,
      el('a', { class: 'mg-link', href: 'install.html', text: 'Show me step by step' })]);
    var s2 = el('li', {}, [el('b', { text: 'Open it from the new icon and tap Sign in' }),
      el('span', { text: 'Type your email and tap \u201cEmail me a sign-in link.\u201d' })]);
    var s3 = el('li', {}, [el('b', { text: 'Tap the link in the email, then go back to the app' }),
      el('span', { text: 'The link opens in Safari. Tap \u201cSign me in,\u201d then open the MMM Sales icon again. It signs you in by itself. Your account, credit and orders are all there.' })]);
    var recov = el('p', { id: 'mg-recov' });
    var out = el('button', { type: 'button', class: 'mg-out', id: 'mg-out', text: 'Sign out of this browser' });
    gate = el('div', { id: 'mg-gate', role: 'dialog', 'aria-modal': 'true', 'aria-labelledby': 'mg-h' }, [
      el('div', { class: 'mg-card' }, [
        el('div', { class: 'mg-top' }, [el('img', { class: 'mg-logo', src: 'logo-round-192.png', alt: '', width: '52', height: '52' }),
          el('h1', { id: 'mg-h', text: 'Open MMM Sales from your Home Screen' })]),
        el('p', { class: 'mg-sub', id: 'mg-sub', text: 'You\u2019re signed in. Member pages open in the MMM Sales app on your Home Screen, not in a browser tab. It takes about a minute.' }),
        el('ol', {}, [s1, s2, s3]),
        el('details', {}, [el('summary', { text: 'Already added it, or deleted it?' }),
          el('p', { text: 'If the MMM Sales icon is on your Home Screen, close this tab and open the app from the icon. If you deleted it, add it again with step 1, then sign in with your email. Deleting the icon doesn\u2019t delete your account, your credit or your orders.' })]),
        el('details', {}, [el('summary', { text: 'Got a new phone, or not getting the email?' }), recov]),
        out,
        el('p', { class: 'mg-note', text: 'Signing in inside the app signs this browser out, so your account stays on one device.' })
      ])
    ]);
    document.body.appendChild(gate);
    inst.addEventListener('click', async function () { if (!bip) return; bip.prompt(); try { await bip.userChoice; } catch (e) {} bip = null; inst.hidden = true; });
    out.addEventListener('click', function () { try { localStorage.removeItem(TOK); } catch (e) {} location.href = './'; });
    paint();
    hint(true);
  }

  function paint() {
    if (!gate) return;
    document.getElementById('mg-recov').textContent =
      'On any phone, open MMM Sales, tap Sign in and type your email. We email a link only to the email on your account. ' +
      'Signing in on a new phone signs the old one out. No email? Check spam, or ask for a new link after a minute. ' +
      'If you can\u2019t get into your email, contact the shop. We\u2019ll check it\u2019s really you before helping, and we never just switch an account to a new email.';
  }

  async function refresh() {
    var t = tok();
    if (!t) return;
    try {
      var d = await call('/api/auth/devices');
      state.passkeys = d.passkeys || [];
      state.emailSignIn = !!d.emailSignIn;
      paint();
    } catch (x) {
      if (x.status === 401 && tok() === t) {
        // This browser's sign-in no longer works (for example the app signed in on this phone): back to the welcome page.
        try { localStorage.removeItem(TOK); } catch (e) {}
        location.reload();
      }
    }
  }

  function on() {
    html.classList.add('mg-on');
    if (document.body) { build(); refresh(); }
  }
  function off() {
    html.classList.remove('mg-on');
    if (gate) { gate.remove(); gate = null; }
    hint(false);
  }

  var last = tok();
  if (last) html.classList.add('mg-on');
  function start() {
    if (tok()) on();
    // Sign-up and sign-in happen on this page: show the guide as soon as a sign-in appears, hide it on sign-out.
    setInterval(function () { var t = tok(); if (t === last) return; last = t; if (t) on(); else off(); }, 800);
    window.addEventListener('storage', function (e) { if (e.key === TOK) { last = tok(); if (last) on(); else off(); } });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();
