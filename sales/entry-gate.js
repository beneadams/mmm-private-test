/* MMM Sales entry-gate v2 (PREVIEW): brand-new visitors who open the old address directly see a friendly
   "you can't enter this way" screen with Kloie shaking her head, and a link to magicmousememories.shop.
   Never shown to: signed-in members (from either address), a signed-in seller, the Home Screen app, visitors
   who came through magicmousememories.shop or a member's invite link. The server is the real check for new
   sign-ups (wallet-api/entry_gate.py); this screen is only the friendly face of it.
   v2: no "Already a member? Sign in" side route; browser visitors are told to open the Home Screen app, or how
   to get it through magicmousememories.shop.
   v3: Kloie's head turns left and right (a real "no" shake) instead of tilting; on a computer browser the screen
   says the shop is phone-only, shows a QR code to scan with a phone, and has no button into the shop.
   The server adds this script to public pages only while ENTRY_GATE=on. */
(function () {
  'use strict';
  var SHOP = 'https://magicmousememories.shop';
  var html = document.documentElement;
  var me = document.currentScript;
  if (me && me.getAttribute('data-seller') === '1') { html.classList.add('eg-seller'); return; }
  function tok() { try { return localStorage.getItem('mmm-wallet-token') || ''; } catch (e) { return ''; } }
  if (tok()) return;                                             // registered member: always in
  if (/(?:^|;\s*)mmm_entry_ok=1(?:;|$)/.test(document.cookie)) return; // came the right way
  function mq(q) { try { return window.matchMedia && matchMedia(q).matches; } catch (e) { return false; } }
  var standalone = navigator.standalone === true || mq('(display-mode: standalone)') || mq('(display-mode: fullscreen)') ||
    mq('(display-mode: minimal-ui)');
  if (standalone) {                                              // Home Screen app: its cookies are its own
    try { fetch('/api/entry/app', { method: 'POST', credentials: 'same-origin', cache: 'no-store' }); } catch (e) {}
    return;
  }
  var ua = navigator.userAgent || '';
  var ios = /iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1);
  var android = /Android/.test(ua);
  function isComputer() {
    try {
      if (/iPhone|iPad|iPod|Android|Mobile|Silk|Kindle|BlackBerry|Opera Mini|IEMobile/i.test(ua)) return false;
      if (navigator.userAgentData && navigator.userAgentData.mobile) return false;
      if (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1) return false;   // iPad on iPadOS
      if (mq('(pointer: coarse)') && !mq('(any-pointer: fine)')) return false;  // touch-first screen
      return true;
    } catch (e) { return false; }
  }
  var pc = isComputer();
  var css;

  html.classList.add('eg-on');
  if (pc) html.classList.add('eg-pc');
  css = '' +
    'html.eg-on,html.eg-on body{overflow:hidden!important;height:100%}' +
    'html.eg-on body>*:not(#eg-gate){visibility:hidden!important}' +
    '#eg-gate{position:fixed;inset:0;z-index:2147483646;display:flex;align-items:center;justify-content:center;' +
    'padding:max(18px,env(safe-area-inset-top)) 18px max(18px,env(safe-area-inset-bottom));box-sizing:border-box;overflow-y:auto;' +
    'background:linear-gradient(180deg,#fbf7fd 0%,#f3eafc 60%,#fde9f3 100%);font-family:system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;color:#4a3d63}' +
    '#eg-gate *{box-sizing:border-box}' +
    '#eg-card{width:100%;max-width:380px;text-align:center;background:#fff;border-radius:26px;padding:22px 22px 24px;' +
    'box-shadow:0 10px 34px rgba(122,79,192,.16);border:1.5px solid #efe6fb;margin:auto}' +
    '#eg-brand{font-size:13px;letter-spacing:.08em;text-transform:uppercase;color:#9a83c2;font-weight:700;margin:0 0 8px}' +
    '#eg-cat{position:relative;height:min(190px,25vh);aspect-ratio:300/633;margin:0 auto 6px}' +
    '#eg-cat img{position:absolute;inset:0;width:100%;height:100%;display:block;user-select:none;-webkit-user-drag:none}' +
    '#eg-cat{perspective:520px}' +
    '#eg-head{transform-origin:51% 17%;animation:eg-no 2.4s ease-in-out infinite;will-change:transform}' +
    /* a head shake turns the head left and right around the neck; it does not tilt it */
    '@keyframes eg-no{0%,50%,100%{transform:translateX(0) rotateY(0)}' +
    '7%{transform:translateX(-4%) rotateY(-26deg)}15%{transform:translateX(4%) rotateY(26deg)}' +
    '23%{transform:translateX(-4%) rotateY(-24deg)}31%{transform:translateX(4%) rotateY(22deg)}' +
    '39%{transform:translateX(-2.5%) rotateY(-14deg)}45%{transform:translateX(1%) rotateY(5deg)}}' +
    '@media (prefers-reduced-motion:reduce){#eg-head{animation-duration:4s}}' +
    '#eg-card h1{font-size:22px;line-height:1.25;margin:6px 0 8px;color:#5b3d93}' +
    '#eg-card p{font-size:16px;line-height:1.45;margin:0 0 16px}' +
    '#eg-go{display:block;width:100%;padding:15px 16px;border-radius:999px;background:linear-gradient(90deg,#e58bc4,#a77be0);' +
    'color:#fff;font-weight:800;font-size:17px;text-decoration:none;box-shadow:0 4px 14px rgba(167,123,224,.35)}' +
    '#eg-go:focus-visible{outline:3px solid #5b3d93;outline-offset:3px}' +
    '.eg-box{text-align:left;background:#faf6ff;border:1.5px solid #ece2fa;border-radius:16px;padding:12px 14px;margin:14px 0 0}' +
    '.eg-box h2{font-size:16px;line-height:1.3;margin:0 0 4px;color:#5b3d93}' +
    '#eg-card .eg-box p{font-size:15px;line-height:1.4;margin:0}' +
    '.eg-box ol{margin:4px 0 0;padding-left:22px;font-size:15px;line-height:1.4}' +
    '.eg-box li{margin:3px 0}' +
    '.eg-k{font-weight:700;white-space:nowrap}' +
    '#eg-qr{display:none;text-align:center;background:#faf6ff;border:1.5px solid #ece2fa;border-radius:16px;padding:14px;margin:4px 0 0}' +
    '#eg-qr h2{font-size:19px;line-height:1.3;margin:0 0 8px;color:#5b3d93}' +
    '#eg-qr img{display:block;width:190px;height:190px;margin:0 auto 10px;padding:8px;background:#fff;border:2px solid #e6dcff;border-radius:12px;box-sizing:content-box}' +
    '#eg-card #eg-qr p{font-size:15px;line-height:1.4;margin:0}' +
    '.eg-url{font-weight:800;color:#5b3d93;user-select:all}' +
    'html.eg-pc #eg-card{max-width:420px}' +
    '@media (min-width:640px){html.eg-pc #eg-card{max-width:680px;display:grid;grid-template-columns:1fr 250px;column-gap:24px;align-items:center;padding:24px 28px 26px}' +
    'html.eg-pc #eg-brand{grid-column:1/-1}html.eg-pc #eg-cat{grid-column:1;grid-row:2}html.eg-pc #eg-h{grid-column:1;grid-row:3}' +
    'html.eg-pc #eg-pcmsg{grid-column:1;grid-row:4;margin-bottom:0}html.eg-pc #eg-qr{grid-column:2;grid-row:2/5;margin:0}}' +
    'html.eg-pc #eg-qr{display:block}' +
    'html.eg-pc #eg-go,html.eg-pc #eg-app,html.eg-pc #eg-steps,html.eg-pc #eg-phone{display:none!important}';
  add(css);

  function build() {
    if (document.getElementById('eg-gate')) return;
    var g = document.createElement('div');
    g.id = 'eg-gate';
    g.setAttribute('role', 'dialog');
    g.setAttribute('aria-modal', 'true');
    g.setAttribute('aria-labelledby', 'eg-h');
    g.innerHTML = '<div id="eg-card">' +
      '<div id="eg-brand">Magic Mouse Memories</div>' +
      '<div id="eg-cat" role="img" aria-label="Kloie the cat shaking her head no">' +
      '<img src="/mmm-private-test/sales/entry/kloie-no-body.webp?v=2" alt="" width="300" height="633">' +
      '<img id="eg-head" src="/mmm-private-test/sales/entry/kloie-no-head.webp?v=2" alt="" width="300" height="633"></div>' +
      '<h1 id="eg-h">Sorry, you can\u2019t enter this way.</h1>' +
      (pc ? '<p id="eg-pcmsg"><b>Magic Mouse Memories</b> works on phones only. It can\u2019t be used in a computer browser, so please use your phone.</p>' +
        '<div id="eg-qr"><h2>Scan with your phone</h2>' +
        '<img src="/mmm-private-test/sales/entry/shop-qr.svg?v=1" width="190" height="190" alt="QR code that opens magicmousememories.shop">' +
        '<p>Point your phone\u2019s camera at the code to open <span class="eg-url">magicmousememories.shop</span> on your phone.</p></div>'
        : '') +
      '<p id="eg-phone">Please use <b>magicmousememories.shop</b> to enter.</p>' +
      '<a id="eg-go" href="' + SHOP + '" target="_top" rel="noopener">Go to magicmousememories.shop</a>' +
      '<div class="eg-box" id="eg-app"><h2>Already have the app?</h2>' +
      '<p>Please open <b>Magic Mouse Memories</b> from the icon on your Home Screen. The shop can\u2019t be used in the browser this way.</p></div>' +
      '<div class="eg-box" id="eg-steps"><h2>Don\u2019t have the app yet?</h2><ol>' +
      '<li>Tap <b>Go to magicmousememories.shop</b> above.</li>' +
      '<li>Sign in if you\u2019re already a member. New here? Joining is by invitation, so open the invite link you were sent.</li>' +
      (ios ? '<li>Then add it to your Home Screen: in Safari tap <span class="eg-k">Share</span>, then <span class="eg-k">Add to Home Screen</span>.</li>' : android ? '<li>Then add it to your Home Screen: in Chrome tap the <span class="eg-k">\u22ee menu</span>, then <span class="eg-k">Add to Home screen</span> or <span class="eg-k">Install app</span>.</li>' : '<li>Then add it to your Home Screen. iPhone (Safari): tap <span class="eg-k">Share</span>, then <span class="eg-k">Add to Home Screen</span>. Android (Chrome): tap the <span class="eg-k">\u22ee menu</span>, then <span class="eg-k">Add to Home screen</span>.</li>') +
      '</ol></div>' +
      '</div>';
    document.body.appendChild(g);
    try { document.title = 'Please use magicmousememories.shop'; } catch (e) {}
  }
  if (document.body) build(); else document.addEventListener('DOMContentLoaded', build);

  function add(c) {
    var s = document.createElement('style');
    s.textContent = c;
    (document.head || html).appendChild(s);
  }
})();
