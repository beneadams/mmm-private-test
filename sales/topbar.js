/* topbar v1 + home-top v1 + menu-top v1 (no Home/Wallet buttons in members' bar) (no Wallet button on members' Home): one locked top bar on the shop and wallet pages.
   - Stays at the top of the screen at all times (sticky, never hides on scroll or swipe).
   - No brand name and no logo: the title only says where you are (Home, Shop, All items, Wallet, Add funds, Sign up...).
   - Buttons change with the page: Back (when there is somewhere to go back to), Sign up (visitors) or Wallet
     (members, on the shop), and Menu, always labeled "Menu".
   - On the wallet page, which has no shop menu, Menu opens a small menu of its own.
   Setup checks are untouched: member-gate.js, entry-gate.js and member-setup.js still run before this. */
(function () {
  'use strict';
  var B = document.body, D = document;
  var hdr = D.querySelector('header');
  if (!hdr || hdr.getAttribute('data-tb')) return;
  hdr.setAttribute('data-tb', '1');
  var WALLET = !!D.getElementById('acct') || /wallet\.html$/.test(location.pathname);
  function $(s) { return D.querySelector(s); }
  function member() {
    if (WALLET) { var a = D.getElementById('acct'); return !!(a && !a.hidden); }
    return B.classList.contains('mmm-member');
  }

  var css = D.createElement('style');
  css.textContent = [
    'header[data-tb]{position:-webkit-sticky!important;position:sticky!important;top:0!important;z-index:60!important;transform:none!important;',
    '  display:flex;align-items:center;gap:8px!important;min-height:58px;padding:calc(8px + env(safe-area-inset-top)) 12px 8px!important}',
    'header[data-tb] .logo,header[data-tb] small{display:none!important}',
    'header[data-tb] .ttl{flex:1;min-width:0}',
    'header[data-tb] h1{margin:0;font-size:21px!important;line-height:1.15!important;white-space:nowrap!important;overflow:hidden!important;text-overflow:ellipsis}',
    '.tb-btn,header[data-tb] .hbtn,header[data-tb] .cm-hbtn{flex:none;display:inline-flex!important;align-items:center;justify-content:center;gap:5px;',
    '  width:auto!important;min-height:40px;padding:0 12px!important;border-radius:12px!important;border:1px solid rgba(155,132,217,.45);',
    '  background:linear-gradient(135deg,#fff,#f6effd);color:#4f3a9a;font:800 14px var(--sans,system-ui);text-decoration:none;cursor:pointer;white-space:nowrap;-webkit-tap-highlight-color:transparent}',
    'header[data-tb] .cm-hbtn .cm-lbl{display:inline!important}',
    'header[data-tb] .cm-hbtn .cm-ic,.tb-btn .tb-ic{font-size:15px;line-height:1}',
    '.tb-back{padding:0 10px 0 8px!important}.tb-back .tb-ic{font-size:20px;margin-top:-2px}',
    '.tb-back[hidden],header[data-tb] .hbtn[hidden]{display:none!important}',
    'body.mmm-member header[data-tb] #hdr-wallet.tb-on{display:inline-flex!important}',
    'body header[data-tb] #hdr-wallet.tb-off{display:none!important}',
    '#pg-bar{display:none!important}',
    '@media (max-width:380px){header[data-tb]{gap:6px!important;padding-left:8px!important;padding-right:8px!important}',
    '  header[data-tb] h1{font-size:18px!important}.tb-btn,header[data-tb] .hbtn,header[data-tb] .cm-hbtn{padding:0 9px!important;font-size:13.5px}}',
    '#tb-scrim{position:fixed;inset:0;z-index:2147482000;background:rgba(40,30,70,.35)}',
    '#tb-menu{position:fixed;top:0;right:0;bottom:0;z-index:2147482001;width:min(340px,88vw);background:#fbf7fd;box-shadow:-8px 0 30px rgba(40,30,70,.25);',
    '  display:flex;flex-direction:column;font:16px/1.4 var(--sans,-apple-system,system-ui,sans-serif);color:#2f2a3d}',
    '#tb-menu .tbm-top{display:flex;align-items:center;gap:10px;padding:calc(14px + env(safe-area-inset-top)) 14px 10px 18px;background:linear-gradient(120deg,#e1d6f6,#f9e2ec 60%,#d9f6ea)}',
    '#tb-menu h2{margin:0;font-size:19px;flex:1}',
    '#tb-menu .tbm-x{width:42px;height:42px;border-radius:50%;border:0;background:#fff;color:#4f3a9a;font-size:24px;cursor:pointer}',
    '#tb-menu nav{overflow-y:auto;padding:8px 12px calc(16px + env(safe-area-inset-bottom))}',
    '#tb-menu .tbm-h{margin:14px 6px 4px;font-size:12.5px;font-weight:800;letter-spacing:.04em;text-transform:uppercase;color:#8a7bb0}',
    '#tb-menu a{display:flex;align-items:center;gap:12px;padding:12px 8px;border-radius:12px;color:#3b2f63;text-decoration:none;font-weight:600}',
    '#tb-menu a:active,#tb-menu a:hover{background:#f0e8fb}',
    '#tb-menu a .k{width:30px;height:30px;border-radius:50%;display:grid;place-items:center;background:#f3ecfc;font-size:15px;flex:none}'
  ].join('\n');
  D.head.appendChild(css);

  /* ---- clean the bar: no logo, no brand line ---- */
  var lg = hdr.querySelector('.logo'); if (lg) lg.remove();
  var sm = hdr.querySelector('small'); if (sm) sm.remove();
  var h1 = hdr.querySelector('h1');
  if (!h1) { h1 = D.createElement('h1'); var d0 = D.createElement('div'); d0.appendChild(h1); hdr.insertBefore(d0, hdr.firstChild); }
  h1.id = 'tb-title';
  var ttl = h1.parentNode; ttl.classList.add('ttl');
  Array.prototype.slice.call(hdr.children).forEach(function (a) {
    if (a.tagName === 'A' && a.id !== 'hdr-wallet' && /back to app/i.test(a.textContent)) a.remove();
  });

  /* ---- Back ---- */
  var back = D.createElement('button');
  back.type = 'button'; back.className = 'tb-btn tb-back'; back.id = 'tb-back'; back.hidden = true;
  back.innerHTML = '<span class="tb-ic" aria-hidden="true">\u2039</span><span class="tb-bt">Back</span>';
  hdr.insertBefore(back, ttl);
  back.addEventListener('click', function (e) {
    if (WALLET) { location.href = './'; return; }
    var pb = D.getElementById('pg-back');
    if (pb) { e.preventDefault(); pb.click(); }
  });

  /* ---- Sign up / Wallet ---- */
  var acc = D.getElementById('hdr-wallet');
  if (!WALLET && acc) {
    // signup-gate.js relabels sign-up links while joining is by invitation; the bar keeps its own words.
    new MutationObserver(function () { setAcc(); }).observe(acc, { childList: true, characterData: true, subtree: true, attributes: true, attributeFilter: ['href'] });
  }
  var accBusy = false;
  function setAcc() {
    if (!acc || accBusy) return; accBusy = true;
    var m = member(), want = m ? 'Wallet' : 'Sign up', href = m ? 'wallet.html' : 'wallet.html#join';
    if (acc.textContent !== want) acc.textContent = want;
    if (acc.getAttribute('href') !== href) acc.setAttribute('href', href);
    // home-top v1: on Home the member's wallet box sits right under the bar, so the bar's Wallet button is left off there.
    // Shop, All items and the other pages keep it.
    // menu-top v1: members have Wallet as a big button in the Menu, so the bar's Wallet button is left off on every shop page.
    var homeWallet = !!m;
    acc.classList.toggle('tb-on', !homeWallet); acc.classList.toggle('tb-off', homeWallet);
    accBusy = false;
  }

  /* ---- Menu ---- */
  var menuBtn;
  function placeMenu() {
    var cm = D.getElementById('cm-open');
    if (cm && cm.classList.contains('cm-tab')) { menuBtn = cm; return true; } /* corner-tab v1: the menu tab stays in the screen's top corner, not in the bar */
    if (cm) {
      cm.setAttribute('aria-label', 'Menu');
      if (cm.parentNode !== hdr || cm !== hdr.lastElementChild) hdr.appendChild(cm);
      menuBtn = cm; return true;
    }
    return false;
  }
  if (WALLET) {
    menuBtn = D.createElement('button');
    menuBtn.type = 'button'; menuBtn.className = 'tb-btn'; menuBtn.id = 'tb-menu-btn';
    menuBtn.setAttribute('aria-haspopup', 'dialog'); menuBtn.setAttribute('aria-controls', 'tb-menu'); menuBtn.setAttribute('aria-label', 'Menu');
    menuBtn.innerHTML = '<span class="tb-ic" aria-hidden="true">\u2630</span><span>Menu</span>';
    menuBtn.addEventListener('click', openMenu);
    hdr.appendChild(menuBtn);
  } else if (!placeMenu()) {
    var tries = 0, iv = setInterval(function () { if (placeMenu() || ++tries > 40) clearInterval(iv); }, 100);
  }

  /* the wallet page's own small menu */
  var TABS = [['wallet', 'Wallet', '\uD83D\uDC5B'], ['add', 'Add funds', '\u2795'], ['orders', 'Orders', '\uD83E\uDDF5'], ['rewards', 'Rewards', '\u2B50'],
    ['updates', 'Updates', '\uD83D\uDD14'], ['profile', 'Profile', '\uD83D\uDE42'], ['signin', 'Sign-in & safety', '\uD83D\uDD12']];
  var scrim, sheet, lastFocus;
  function link(txt, ic, href, fn) {
    var a = D.createElement('a'); a.href = href;
    a.innerHTML = '<span class="k" aria-hidden="true"></span><span></span>';
    a.firstChild.textContent = ic; a.lastChild.textContent = txt;
    a.addEventListener('click', function (e) { if (fn) { e.preventDefault(); closeMenu(); fn(); } else closeMenu(); });
    return a;
  }
  function head(t) { var h = D.createElement('div'); h.className = 'tbm-h'; h.textContent = t; return h; }
  function openMenu() {
    closeMenu();
    lastFocus = D.activeElement;
    scrim = D.createElement('div'); scrim.id = 'tb-scrim'; scrim.onclick = closeMenu;
    sheet = D.createElement('div'); sheet.id = 'tb-menu'; sheet.setAttribute('role', 'dialog'); sheet.setAttribute('aria-modal', 'true'); sheet.setAttribute('aria-labelledby', 'tbm-title');
    sheet.innerHTML = '<div class="tbm-top"><h2 id="tbm-title">Menu</h2><button type="button" class="tbm-x" aria-label="Close the menu">\u00d7</button></div><nav></nav>';
    sheet.querySelector('.tbm-x').onclick = closeMenu;
    var nav = sheet.querySelector('nav');
    nav.appendChild(head('Shop'));
    nav.appendChild(link('Home', '\uD83C\uDFE0', './'));
    if (member()) {
      nav.appendChild(link('Shop', '\uD83D\uDECD\uFE0F', './#shop'));
      nav.appendChild(link('All items', '\uD83D\uDD0E', './#items'));
      nav.appendChild(head('Your account'));
      TABS.forEach(function (t) {
        nav.appendChild(link(t[1], t[2], '#' + t[0], function () {
          var b = D.getElementById('an-t-' + t[0]); if (b) b.click(); else location.hash = t[0];
          window.scrollTo(0, 0);
        }));
      });
    } else {
      nav.appendChild(head('Your account'));
      nav.appendChild(link('Sign in', '\uD83D\uDD11', '#si-card', function () { goSignin(); }));
      nav.appendChild(link('Sign up', '\u2728', '#join', function () { window.scrollTo(0, 0); }));
    }
    B.appendChild(scrim); B.appendChild(sheet);
    D.addEventListener('keydown', esc);
    sheet.querySelector('.tbm-x').focus();
  }
  function esc(e) { if (e.key === 'Escape') closeMenu(); }
  function closeMenu() {
    if (sheet) { sheet.remove(); sheet = null; }
    if (scrim) { scrim.remove(); scrim = null; }
    D.removeEventListener('keydown', esc);
    if (lastFocus && lastFocus.focus) { try { lastFocus.focus(); } catch (e) {} lastFocus = null; }
  }
  function goSignin() {
    var c = D.getElementById('si-card'); if (!c) return;
    var y = c.getBoundingClientRect().top + window.pageYOffset - hdr.offsetHeight - 8;
    window.scrollTo(0, Math.max(0, y)); try { c.focus({ preventScroll: true }); } catch (e) {}
  }

  /* ---- title and buttons for where you are ---- */
  var NAMES = { wallet: 'Wallet', add: 'Add funds', orders: 'Orders', rewards: 'Rewards', updates: 'Updates', profile: 'Profile', signin: 'Sign-in & safety' };
  function update() {
    var title, backTo = '';
    if (WALLET) {
      var a = D.getElementById('acct');
      if (member()) title = NAMES[a.getAttribute('data-an-cur')] || 'Wallet';
      else title = 'Sign up';
      backTo = 'Shop';
    } else {
      var pg = B.getAttribute('data-pg') || 'home';
      if (!member()) pg = 'home';
      title = pg === 'items' ? 'All items' : pg === 'favs' ? 'Favorite items' : pg === 'shop' ? 'Shop' : 'Home';
      backTo = pg === 'items' || pg === 'favs' ? 'Shop' : pg === 'shop' ? 'Home' : ''; // fav-page v1
      // whats-new v1: a member who is still setting up sees only the label, no Back, Wallet or Menu.
      if (member() && B.classList.contains('wn-setup')) { title = 'Set up'; backTo = ''; }
      // menu-top v1: members have Home as the first big button in the Menu, so the bar has no "Home" back button.
      if (member() && backTo === 'Home') backTo = '';
    }
    if (h1.textContent !== title) h1.textContent = title;
    back.hidden = !backTo;
    var bt = back.querySelector('.tb-bt'); if (bt.textContent !== backTo && backTo) bt.textContent = backTo;
    back.setAttribute('aria-label', 'Back to ' + (backTo || 'Shop'));
    if (!WALLET) setAcc();
    else if (acc) acc.remove();
  }
  update();
  new MutationObserver(update).observe(B, { attributes: true, attributeFilter: ['class', 'data-pg'] });
  var acctEl = D.getElementById('acct');
  if (acctEl) new MutationObserver(update).observe(acctEl, { attributes: true, attributeFilter: ['hidden', 'data-an-cur'] });
  var joinEl = D.getElementById('join');
  if (joinEl) new MutationObserver(update).observe(joinEl, { attributes: true, attributeFilter: ['hidden'] });
  window.addEventListener('hashchange', update);
  if (WALLET && /^#(signin|si-card)$/.test(location.hash)) setTimeout(goSignin, 600);
  // The account tab bar sticks just under this bar: tell it the new height.
  setTimeout(function () { try { window.dispatchEvent(new Event('resize')); } catch (e) {} }, 50);
  window.MMMTopbar = { update: update };
})();
