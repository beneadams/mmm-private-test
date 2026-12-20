/* home-icons v1 (PREVIEW ONLY, opened as home-icons.html; the live Home page index.html does not load this file).
   Members get a Home page laid out like a phone's home screen:
   - a "Needs your attention" box at the top, closed until tapped, listing what needs a look (news you haven't seen,
     rewards waiting to be claimed, replies, orders, money);
   - a grid of app-style icons. Each icon opens its own page, and every page has a "Home" button back.
     A red count or a "New" tag sits on any icon with something new inside.
   Guests and members still setting up keep the normal page. It only reads; the one thing it writes is the same
   "news seen" mark the live page already sends when a member opens the news. No money, orders or alerts. */
(function () {
  'use strict';
  var B = document.body, D = document, main = D.getElementById('shop');
  if (!main) return;
  var WALLET = 'wallet-icons.html';
  /* account pages slide in over Home when the panel is there (wallet-panel.js), else open as their own page */
  function goW(tab) { if (window.MMMWalletPanel) window.MMMWalletPanel.open(tab); else location.href = WALLET + '#' + tab; }
  try { sessionStorage.setItem('mmm-home-page', 'home-icons.html'); } catch (e) {}

  function el(tag, a, kids) {
    var e = D.createElement(tag);
    for (var k in (a || {})) {
      if (k === 'text') e.textContent = a[k];
      else if (k === 'on') e.addEventListener('click', a[k]);
      else e.setAttribute(k, a[k]);
    }
    (kids || []).forEach(function (c) { if (c) e.appendChild(typeof c === 'string' ? D.createTextNode(c) : c); });
    return e;
  }
  function member() { return B.classList.contains('mmm-member'); }
  function $(s, r) { return (r || D).querySelector(s); }

  /* ---------- the home screen ---------- */
  var home = el('section', { id: 'hi', 'aria-label': 'Home' });
  var hello = el('div', { class: 'hi-hello' }, [el('b', { id: 'hi-name', text: 'Welcome back' }), el('span', { id: 'hi-sub', text: 'Tap an icon to open it.' })]);
  var attn = el('div', { class: 'hi-attn', id: 'hi-attn' });
  var attnBtn = el('button', { type: 'button', class: 'hi-attn-btn', id: 'hi-attn-btn', 'aria-expanded': 'false', 'aria-controls': 'hi-attn-list' });
  var attnList = el('div', { class: 'hi-attn-list', id: 'hi-attn-list', hidden: '' });
  attn.appendChild(attnBtn); attn.appendChild(attnList);
  attnBtn.addEventListener('click', function () {
    if (!attnItems.length) return;
    var open = attnList.hidden;
    attnList.hidden = !open; attnBtn.setAttribute('aria-expanded', String(open)); attn.classList.toggle('open', open);
    var al = attnBtn.getAttribute('aria-label') || ''; attnBtn.setAttribute('aria-label', al.replace(/Tap to (open|close)$/, 'Tap to ' + (open ? 'close' : 'open')));
  });
  var grid = el('div', { class: 'hi-grid', id: 'hi-grid', role: 'list' });
  home.appendChild(hello); home.appendChild(attn); home.appendChild(grid);
  main.insertBefore(home, main.firstChild);

  /* ---------- a page of its own, with a Home button ---------- */
  var page = el('section', { id: 'hi-page', hidden: '', 'aria-labelledby': 'hi-ptitle' });
  var pbar = el('div', { class: 'hi-pbar' }, [
    el('button', { type: 'button', class: 'hi-back', id: 'hi-back', 'aria-label': 'Back to Home', on: function () { back(); } }, [el('span', { 'aria-hidden': 'true', text: '\u2039' }), ' Home']),
    el('h2', { id: 'hi-ptitle', text: '' })
  ]);
  var pbody = el('div', { class: 'hi-pbody', id: 'hi-pbody' });
  page.appendChild(pbar); page.appendChild(pbody);
  main.insertBefore(page, home.nextSibling);

  var moved = [], cur = null;
  function moveIn(node) {
    if (!node) return;
    var ph = D.createComment('hi-place'); node.parentNode.insertBefore(ph, node);
    moved.push([node, ph]); pbody.appendChild(node);
  }
  function restore() {
    moved.forEach(function (m) { if (m[1].parentNode) m[1].parentNode.insertBefore(m[0], m[1]); m[1].remove(); });
    moved = []; pbody.textContent = '';
  }
  var PAGES = {
    news: { title: 'News & updates', fill: function () {
      if (window.MMMSetCat) window.MMMSetCat('news');
      moveIn(D.getElementById('browse'));
      if (window.MMMAttn) window.MMMAttn.seen(['news']);
    } },
    new: { title: 'New in the shop', fill: function () { moveIn(D.getElementById('wn')); } },
    help: { title: 'How it works', fill: function () {
      var i = D.getElementById('pg-info'); moveIn(i);
      if (i) Array.prototype.forEach.call(i.querySelectorAll('details'), function (d) { d.open = true; });
    } }
  };
  /* icon-slide v1 (TEST COPY): New items, News and How it works slide in over Home like Wallet does,
     instead of swapping the Home page out. */
  var slideT = 0;
  function showPage(name) {
    var P = PAGES[name]; if (!P) return;
    clearTimeout(slideT);
    if (cur || moved.length) restore();
    cur = name;
    $('#hi-ptitle').textContent = P.title;
    P.fill();
    var was = page.classList.contains('hi-on-slide');
    page.hidden = false; B.classList.add('hi-in-page'); B.setAttribute('data-hi-page', name);
    page.scrollTop = 0;
    if (!was) { void page.offsetWidth; requestAnimationFrame(function () { page.classList.add('hi-on-slide'); }); }
    setTitle(P.title);
    setTimeout(function () { try { $('#hi-back').focus({ preventScroll: true }); } catch (e) {} }, 30);
  }
  function closePage() {
    if (!cur) return;
    cur = null;
    page.classList.remove('hi-on-slide'); B.classList.remove('hi-in-page'); B.removeAttribute('data-hi-page');
    setTitle(null); paint();
    clearTimeout(slideT);
    // let it slide away first, then put the shop's parts back where they live
    slideT = setTimeout(function () { if (cur) return; restore(); page.hidden = true; paint(); }, 300);
  }
  function openPage(name) {
    history.pushState({ pg: 'home', hi: name }, '', '#app-' + name);
    showPage(name);
  }
  function back() {
    if (history.state && history.state.hi) history.back(); else { closePage(); try { history.replaceState({ pg: 'home' }, '', location.pathname + location.search); } catch (e) {} }
  }
  window.addEventListener('popstate', function (e) {
    var s = e.state || {};
    if (s.hi && PAGES[s.hi]) showPage(s.hi); else closePage();
  });
  // Leaving Home (Shop, an item, the Menu's links) closes the page so everything goes back where it lives.
  new MutationObserver(function () { if (B.getAttribute('data-pg') !== 'home') closePage(); paintMode(); }).observe(B, { attributes: true, attributeFilter: ['data-pg', 'class'] });

  function setTitle(t) {
    setTimeout(function () { var h = D.getElementById('tb-title'); if (h) h.textContent = t || (B.getAttribute('data-pg') === 'home' ? 'Home' : h.textContent); }, 0);
  }

  /* ---------- pages that already exist elsewhere: open them with a way back to Home ---------- */
  var shopFromHome = false;
  function homeLabel() {
    if (!shopFromHome) return;
    var s = $('#pg-back span'); if (s && s.textContent !== 'Home') s.textContent = 'Home';
    var t = $('#tb-back .tb-bt'); if (t && t.textContent !== 'Home') t.textContent = 'Home';
    // icon-slide v1: the Shop page opened from its icon gets a "‹ Home" button too (it had no way back but the Menu)
    var tb = $('#tb-back');
    if (tb && tb.hidden && B.getAttribute('data-pg') === 'shop') { tb.hidden = false; tb.setAttribute('aria-label', 'Back to Home'); }
  }
  function homeBack() {
    // Shop and item pages opened from an icon: their Back button says Home and comes straight back here.
    shopFromHome = true; setTimeout(homeLabel, 60);
  }
  new MutationObserver(function () { if (B.getAttribute('data-pg') === 'home') shopFromHome = false; else homeLabel(); }).observe(D.documentElement, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ['data-pg'] });
  function shop(cat) { if (!window.MMMPages) return; if (cat) window.MMMPages.go('items', cat); else window.MMMPages.go('shop'); homeBack(); }
  function panel(view) {
    if (!window.MMMCommunity) return;
    window.MMMCommunity.open(view);
    fromHome = true;
    // icon-slide v1: the phone's Back button slides it away, like Wallet
    try { history.pushState({ pg: 'home', cmv: view }, '', location.href); } catch (e) {}
    watchPanel();
    setTimeout(function () { var b = $('#cm-panel .cm-back'); if (b) { b.textContent = '\u2039 Home'; b.setAttribute('aria-label', 'Back to Home'); } }, 0);
  }
  var fromHome = false, cmWatch = null;
  function cmOpen() { var p = $('#cm-panel'); return !!(p && !p.hidden && p.classList.contains('on')); }
  function watchPanel() {
    var p = $('#cm-panel'); if (!p || cmWatch) return;
    var seen = false;
    cmWatch = new MutationObserver(function () {
      if (cmOpen()) { seen = true; return; }
      if (!seen) return;
      seen = false;
      if (history.state && history.state.cmv) history.back();
    });
    cmWatch.observe(p, { attributes: true, attributeFilter: ['class', 'hidden'] });
  }
  window.addEventListener('popstate', function (e) {
    var s = e.state || {};
    if (!s.cmv && fromHome && cmOpen()) { fromHome = false; var x = $('#cm-panel .cm-x'); if (x) x.click(); }
  });
  // The panel's Back button goes to Home (not the Menu) when the page was opened from an icon.
  D.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('#cm-panel .cm-back');
    if (b && fromHome) { e.preventDefault(); e.stopImmediatePropagation(); fromHome = false; var x = $('#cm-panel .cm-x'); if (x) x.click(); return; }
    if (e.target.closest && e.target.closest('#cm-open, #cm-panel .cm-x, .cm-scrim')) fromHome = false;
  }, true);
  function favorites() {
    shop('all');
    setTimeout(function () { var f = D.getElementById('fx-fav'); if (f && f.getAttribute('aria-pressed') !== 'true') f.click(); }, 200);
  }
  function claim() { var c = $('#wn .wn-cpill') || $('#wn .wb2-dot.gift'); if (c) c.click(); else goW('rewards'); }
  /* attention-clear v1 (TEST COPY): opening something from Home marks it looked at, so it leaves "Needs your attention"
     and its badge goes away. The posts stay in their own sections (News, Preorders, ...). Groups the page itself marks
     (orders, custom-order replies) are read again a moment later. Only the top alert box and the badges change. */
  var looked = {};
  function lookedAt(icon) { looked[icon] = curTag[icon] || 0; }
  function clear(keys, icon) {
    if (icon) { lookedAt(icon); soon(); }
    var A = window.MMMAttn; if (!A) return;
    if (keys && keys.length) A.seen(keys);
    setTimeout(function () { A.load(); }, 1500);
    setTimeout(function () { A.load(); }, 4500);
  }

  /* ---------- the icons ---------- */
  // key, emoji, label, colours, action
  var ICONS = [
    ['new', '\uD83C\uDD95', 'New items', '#ff8fc1,#d63384', function () { openPage('new'); lookedAt('new'); }],
    ['news', '\uD83D\uDCF0', 'News', '#b79cff,#7b5cff', function () { openPage('news'); }],
    ['shop', '\uD83D\uDECD\uFE0F', 'Shop', '#ffb3d1,#e0609f', function () { shop(''); lookedAt('shop'); }],
    ['preorder', '\uD83D\uDCC5', 'Preorders', '#a8c8ff,#5a7cf0', function () { shop('preorder'); clear(['preorders'], 'preorder'); }],
    ['regular', '\u2728', 'Ready to buy', '#9fe6c4,#2fa874', function () { shop('regular'); lookedAt('regular'); }],
    ['clearance', '\uD83D\uDC5A', 'Closet finds', '#ffd59a,#f08a3c', function () { shop('clearance'); lookedAt('clearance'); }],
    ['fav', '\u2665\uFE0F', 'Favorites', '#ffb0c0,#e8476b', favorites],
    ['wallet', '\uD83D\uDC5B', 'Wallet', '#c9b6ff,#6a4fd8', function () { goW('wallet'); clear(['money']); }],
    ['rewards', '\u2B50', 'Points & badges', '#ffe08a,#f2a900', function () { goW('rewards'); }],
    ['orders', '\uD83D\uDCE6', 'My orders', '#c6d6ff,#6b84d6', function () { goW('orders'); clear([]); }],
    ['invite', '\uD83D\uDC8C', 'Invite a friend', '#ffc4e1,#c94f9b', function () { goW('rewards'); }],
    ['chat', '\uD83D\uDCAC', 'Tester chat', '#a6e7f0,#2a9bb5', function () { if (window.MMMTesterChat) window.MMMTesterChat.open(); }],
    ['custom', '\uD83E\uDDF5', 'Custom orders', '#f6b8ff,#b04fd1', function () { if (window.MMMCustomOrders) window.MMMCustomOrders.open('mine'); clear([]); }],
    ['vote', '\uD83D\uDDF3\uFE0F', 'Vote', '#b8f0d8,#3bb38a', function () { panel('vote'); }],
    ['coming', '\uD83C\uDF1F', 'Coming up', '#ffd3a8,#ef7f52', function () { panel('coming'); }],
    ['give', '\uD83C\uDF81', 'Giveaways', '#ffb8c8,#e5506f', function () { if (window.MMMGiveaways) window.MMMGiveaways.open(); }],
    ['shows', '\uD83C\uDFAA', 'Shows & markets', '#c2b4ff,#8a5cf5', function () { if (window.MMMShows) window.MMMShows.open(); }],
    ['ideas', '\uD83D\uDCA1', 'Ideas & questions', '#fff0a0,#e8b81a', function () { panel('share'); clear(['ideas', 'answers']); }],
    ['makes', '\uD83C\uDFA8', 'What people make', '#ffc0f0,#d65cc0', function () { panel('showcase'); }],
    ['profile', '\uD83D\uDE42', 'Profile', '#d5c8f5,#8a76c9', function () { goW('profile'); }],
    ['help', '\u2753', 'How it works', '#cfe0ff,#7c93d8', function () { openPage('help'); }],
    ['about', '\uD83C\uDFE0', 'About us', '#f9d0e3,#c86f9b', function () { panel('about'); }]
  ];
  var btns = {};
  ICONS.forEach(function (c) {
    var b = el('button', { type: 'button', class: 'hi-app', 'data-app': c[0], role: 'listitem', on: c[4] }, [
      el('span', { class: 'hi-ic', style: 'background:linear-gradient(145deg,' + c[3] + ')', 'aria-hidden': 'true' }, [el('span', { text: c[1] })]),
      el('span', { class: 'hi-lbl', text: c[2] })
    ]);
    btns[c[0]] = b; grid.appendChild(b);
  });

  /* ---------- what is new, read from the shop's own data ---------- */
  function num(t) { var m = String(t || '').match(/\d+/); return m ? +m[0] : 0; }
  var curTag = {};
  function tag(key, val, label) {
    var b = btns[key]; if (!b) return;
    curTag[key] = val;
    // attention-clear v1: a count already looked at this visit stays hidden until something newer comes in
    if (typeof val === 'number' && looked[key] != null) { if (val > (typeof looked[key] === 'number' ? looked[key] : 0)) delete looked[key]; else val = 0; }
    var t = b.querySelector('.hi-tag'), base = b.querySelector('.hi-lbl').textContent;
    if (!val) { if (t) t.remove(); if (b.getAttribute('aria-label') !== base) b.setAttribute('aria-label', base); return; }
    var txt = typeof val === 'string' ? val : (val > 99 ? '99+' : String(val)), cls = 'hi-tag' + (typeof val === 'string' ? ' word' : '');
    var aria = base + ', ' + (label || (typeof val === 'string' ? val : val + ' new'));
    if (t && t.textContent === txt && t.className === cls && b.getAttribute('aria-label') === aria) return; // unchanged: no DOM write
    if (!t) { t = el('span', { class: 'hi-tag', 'aria-hidden': 'true' }); b.querySelector('.hi-ic').appendChild(t); }
    if (t.textContent !== txt) t.textContent = txt;
    if (t.className !== cls) t.className = cls;
    b.setAttribute('aria-label', aria);
  }
  var attnItems = [], attnSig = null;
  function paint() {
    var wn = D.getElementById('wn'), st = window.MMMAttn ? window.MMMAttn.state() : { counts: {}, items: [] };
    var c = st.counts || {};
    // greeting
    var h = wn && $('.wn-hi h2', wn);
    if (h && h.textContent && !/^Welcome back$/.test(h.textContent)) { var nm = h.textContent.replace('Welcome back, ', 'Hi, ') + '!', ne = $('#hi-name'); if (ne.textContent !== nm) ne.textContent = nm; }
    // counts from the members' board
    var nNew = wn ? num((($('h3 .wn-ct', wn) || {}).textContent)) : 0;
    tag('new', nNew, nNew + ' new items');
    var tiles = {};
    if (wn) Array.prototype.forEach.call(wn.querySelectorAll('.wn-tile'), function (t) { var b = $('b', t); if (b) tiles[b.textContent] = num(($('.nb', t) || {}).textContent); });
    tag('preorder', tiles['Preorders'] || c.preorders || 0);
    tag('regular', tiles['Ready to buy'] || 0);
    tag('clearance', tiles['Closet finds'] || 0);
    var shopNew = (tiles['Preorders'] || 0) + (tiles['Ready to buy'] || 0) + (tiles['Closet finds'] || 0);
    tag('shop', shopNew);
    tag('news', c.news || 0, (c.news || 0) + ' unread');
    var feats = {};
    if (wn) Array.prototype.forEach.call(wn.querySelectorAll('.wn-feat b'), function (b) { feats[b.firstChild ? b.firstChild.textContent : ''] = 1; });
    var gift = wn && ($('.wn-cpill', wn) || $('.wb2-dot.gift', wn));
    var plus = wn && $('.wb2-dot:not(.gift)', wn);
    tag('rewards', gift ? '\uD83C\uDF80' : plus ? plus.textContent : 0, gift ? 'reward to claim' : plus ? plus.textContent + ' points' : '');
    tag('wallet', (c.money || 0), (c.money || 0) + ' to look at');
    tag('orders', c.orders || 0);
    tag('custom', c.requests || 0, (c.requests || 0) + ' replies');
    tag('ideas', (c.ideas || 0) + (c.answers || 0), 'new answers');
    tag('invite', feats['Invite a friend'] ? 'New' : 0);
    tag('vote', feats['Vote on what\u2019s next'] ? 'New' : 0);
    tag('give', feats['Giveaways'] ? 'New' : 0);
    // tester chat: only for testers (the chat card exists), with its unread count
    var tc = D.getElementById('tc-card');
    if (btns.chat.hidden !== !tc) btns.chat.hidden = !tc;
    if (tc) tag('chat', num((tc.querySelector('.tc-n, .tc-ct, em, i') || {}).textContent));

    // Needs your attention
    attnItems = [];
    if (gift) attnItems.push({ ic: '\uD83C\uDF80', text: 'You have a reward to claim', go: claim });
    (st.items || []).forEach(function (it) {
      var k = it.key, go;
      if (k === 'news') go = function () { openPage('news'); setTimeout(function () { var id = String(it.id || '').split(':')[1], n = id && D.getElementById('item-' + id); if (n) n.scrollIntoView({ block: 'start' }); }, 120); };
      else if (k === 'requests') go = function () { if (window.MMMCustomOrders) window.MMMCustomOrders.open('mine'); clear([]); };
      else if (k === 'ideas' || k === 'answers') go = function () { panel('share'); clear(['ideas', 'answers']); };
      else if (k === 'preorders') go = function () { shop('preorder'); clear(['preorders'], 'preorder'); };
      else if (k === 'orders') go = function () { goW('orders'); clear([]); };
      else if (k === 'money') go = function () { goW('wallet'); clear(['money']); };
      else go = function () { clear([k]); if (it.href) location.href = it.href; };
      var ic = { news: '\uD83D\uDCF0', requests: '\uD83E\uDDF5', ideas: '\uD83D\uDCA1', answers: '\uD83D\uDCA1', preorders: '\uD83D\uDCC5', orders: '\uD83D\uDCE6', money: '\uD83D\uDC5B' }[k] || '\uD83D\uDD14';
      attnItems.push({ ic: ic, text: String(it.text || '').replace(/^News: /, 'New post: '), go: go });
    });
    if (tc && num((tc.querySelector('.tc-n, .tc-ct, em, i') || {}).textContent)) attnItems.push({ ic: '\uD83D\uDCAC', text: 'New reply in Tester chat', go: function () { window.MMMTesterChat && window.MMMTesterChat.open(); } });
    var n = attnItems.length;
    // attention-clear v1: redraw the box only when what it lists changed, so nothing on the page blinks
    var sig = n + '|' + attnItems.map(function (a) { return a.ic + a.text; }).join('|');
    if (sig === attnSig) return;
    attnSig = sig;
    attnBtn.textContent = '';
    attnBtn.appendChild(el('span', { class: 'hi-bell', 'aria-hidden': 'true', text: n ? '\uD83D\uDD14' : '\u2705' }));
    attnBtn.appendChild(el('span', { class: 'hi-attn-tx' }, [el('b', { text: n ? 'Needs your attention' : 'You\u2019re all caught up' }), el('small', { text: n ? 'Tap to see ' + (n === 1 ? 'it' : 'them') : 'Nothing needs you right now' })]));
    if (n) { attnBtn.appendChild(el('span', { class: 'hi-attn-n', text: String(n) })); attnBtn.appendChild(el('span', { class: 'hi-chev', 'aria-hidden': 'true', text: '\u203A' })); }
    attn.classList.toggle('none', !n);
    attnBtn.setAttribute('aria-label', n ? n + ' thing' + (n === 1 ? '' : 's') + ' need your attention. Tap to ' + (attnList.hidden ? 'open' : 'close') : 'Nothing needs your attention');
    attnList.textContent = '';
    attnItems.forEach(function (it) {
      attnList.appendChild(el('button', { type: 'button', class: 'hi-attn-it', on: it.go }, [
        el('span', { 'aria-hidden': 'true', class: 'ic', text: it.ic }), el('span', { class: 'tx', text: it.text }), el('span', { 'aria-hidden': 'true', class: 'go', text: '\u203A' })]));
    });
    if (!n) { attnList.hidden = true; attn.classList.remove('open'); attnBtn.setAttribute('aria-expanded', 'false'); }
  }
  var pt = null;
  function soon() { clearTimeout(pt); pt = setTimeout(paint, 80); }
  window.addEventListener('mmm-attention', soon);
  // Repaint when the shop's own parts change (not when the icon Home itself changes, so it never loops).
  new MutationObserver(function (ms) {
    for (var i = 0; i < ms.length; i++) { var t = ms[i].target; if (!(home.contains(t) || t === home)) { soon(); return; } }
  }).observe(main, { childList: true, subtree: true, characterData: true });

  /* ---------- Menu: "Favorite items" right under Shop ---------- */
  function addFavToMenu() {
    if (!member()) return;
    var box = D.querySelector('#cm-panel .cm-shops');
    if (!box || box.querySelector('.hi-fav-shop')) return;
    var first = box.querySelector('.cm-shop'); if (!first) return;
    var f = el('button', { type: 'button', class: 'cm-shop hi-fav-shop', on: function () {
      var x = D.querySelector('#cm-panel .cm-x'); if (x) x.click();
      setTimeout(favorites, 330);
    } }, [el('span', { 'aria-hidden': 'true', text: '\u2665\uFE0F' }), ' Favorite items']);
    // copy the look of the Menu's other shop buttons (same icon/label parts)
    var ic = first.firstElementChild;
    if (ic && ic.className) { f.textContent = ''; f.appendChild(el('span', { class: ic.className, 'aria-hidden': 'true', text: '\u2665\uFE0F' })); f.appendChild(el('span', { class: (first.children[1] || {}).className || '', text: 'Favorite items' })); }
    // The Menu lays these out two to a row, so it goes after the button beside Shop: that puts it right underneath Shop.
    var beside = first.nextElementSibling, cols = getComputedStyle(box).gridTemplateColumns.split(' ').length;
    var after = (cols >= 2 && beside) ? beside : first;
    after.parentNode.insertBefore(f, after.nextSibling);
  }
  new MutationObserver(function (ms) {
    for (var i = 0; i < ms.length; i++) if (ms[i].addedNodes.length) { addFavToMenu(); return; }
  }).observe(B, { childList: true, subtree: true });

  function paintMode() {
    var on = member() && !B.classList.contains('wn-setup');
    B.classList.toggle('hi-on', on);
  }
  paintMode(); paint();
  // Opening the preview with #app-news etc. goes straight to that page.
  var m = /^#app-(\w+)$/.exec(location.hash);
  if (m && m[1] === 'fav') { history.replaceState({ pg: 'home' }, '', location.pathname + location.search); setTimeout(function () { if (member()) favorites(); }, 900); }
  else if (m && PAGES[m[1]]) { history.replaceState({ pg: 'home' }, '', location.pathname + location.search); setTimeout(function () { if (member()) openPage(m[1]); }, 400); }
  /* combo v1 (PREVIEW ONLY): the Menu's house Home button and Wallet box (points-home v1) work with the icon Home.
     The house always lands on the icon grid (closing any icon page that was open); the Wallet box opens the preview's wallet. */
  D.addEventListener('click', function (e) {
    var t = e.target.closest && e.target.closest('#cm-home, #cm-wallet');
    if (!t) return;
    if (t.id === 'cm-wallet') { e.preventDefault(); e.stopImmediatePropagation(); goW('wallet'); return; }
    fromHome = false; shopFromHome = false;
    setTimeout(function () {
      if (cur) { closePage(); try { history.replaceState({ pg: 'home' }, '', location.pathname + location.search); } catch (x) {} }
      paint();
    }, 420);
  }, true);
  window.MMMHomeIcons = { open: openPage, home: back, paint: paint };
})();
