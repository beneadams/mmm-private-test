/* MMM Sales community side panel: how to join, the plan, upcoming items and plans (hearts and short
   comments for signed-up customers), the community showcase, private questions and ideas, business
   links and the community guidelines. All text from the server is shown as plain text. */
(function () {
  'use strict';
  var TOK = 'mmm-wallet-token';
  var API = (localStorage.getItem('mmm-wallet-api') || (location.hostname.endsWith('.pythonanywhere.com') ? location.origin : (location.hostname === 'localhost' || location.hostname === '127.0.0.1' ? location.origin : ''))).replace(/\/$/, '');
  var state = { posts: [], business: { about: '', links: [] }, me: { signedIn: false, name: '' }, limits: { comment: 280, idea: 1000 }, loaded: false, failed: false, mine: null };
  var tab = 'join', lastFocus = null, open = false;

  function el(tag, attrs, kids) {
    var e = document.createElement(tag);
    if (attrs) for (var k in attrs) {
      if (k === 'text') e.textContent = attrs[k];
      else if (k === 'class') e.className = attrs[k];
      else if (k.slice(0, 2) === 'on') e.addEventListener(k.slice(2), attrs[k]);
      else if (attrs[k] !== null && attrs[k] !== undefined && attrs[k] !== false) e.setAttribute(k, attrs[k] === true ? '' : attrs[k]);
    }
    (kids || []).forEach(function (c) { if (c) e.appendChild(typeof c === 'string' ? document.createTextNode(c) : c); });
    return e;
  }
  function token() { return localStorage.getItem(TOK) || ''; }
  async function api(path, opt) {
    opt = opt || {};
    var h = {};
    if (opt.json !== undefined) { h['Content-Type'] = 'application/json'; opt.body = JSON.stringify(opt.json); }
    if (token()) h.Authorization = 'Bearer ' + token();
    var r = await fetch(API + path, { method: opt.method || 'GET', headers: h, body: opt.body, cache: 'no-store' });
    var j = {}; try { j = await r.json(); } catch (e) {}
    if (!r.ok) { var x = new Error(j.error || ('Something went wrong (' + r.status + '). Try again.')); x.status = r.status; x.code = j.code; throw x; }
    return j;
  }
  function ago(t) {
    var s = Math.max(1, Math.floor(Date.now() / 1000 - t));
    if (s < 60) return 'just now'; if (s < 3600) return Math.floor(s / 60) + 'm ago';
    if (s < 86400) return Math.floor(s / 3600) + 'h ago'; if (s < 86400 * 30) return Math.floor(s / 86400) + 'd ago';
    return new Date(t * 1000).toLocaleDateString();
  }
  var EMOJI = { item: '\u2728', plan: '\uD83D\uDDD3\uFE0F', showcase: '\uD83C\uDFA8' };

  /* ---------------- page hooks: header button, side tab, home teaser ---------------- */
  var holder, lockCard;
  function hooks() {
    var hdr = document.querySelector('header');
    if (hdr) {
      /* corner-tab v1: no Menu button in the bar; a small arrow tab in the top right corner opens the menu, and the same arrow closes it */
      if (!arrowBtn) arrowBtn = el('button', { type: 'button', class: 'cm-tab', id: 'cm-open', 'aria-haspopup': 'dialog', 'aria-controls': 'cm-panel', 'aria-expanded': 'false', 'aria-label': 'Open the menu', onclick: function () { if (dragJustEnded) return; if (open) closePanel(); else openPanel('menu'); } }, [el('span', { class: 'cm-tab-ar', 'aria-hidden': 'true', text: '\u2039' })]);
      document.body.appendChild(arrowBtn);
    }
    var wm = document.getElementById('w-menu'); if (wm) wm.onclick = function () { openPanel('menu'); };
    // The long reads (vision, get started, how the wallet works, your wallet) live in the menu now.
    holder = el('div', { id: 'cm-holder', hidden: true });
    document.body.appendChild(holder);
    ['vision', 'start', 'how', 'wallet'].forEach(function (id) { var n = document.getElementById(id); if (n) { n.setAttribute('data-cm-moved', ''); holder.appendChild(n); } });
    // Members-only card, shown instead of the items to people who haven't joined.
    var secs = document.getElementById('sections');
    lockCard = el('section', { class: 'cm-lock', id: 'members-only', 'aria-labelledby': 'cm-lock-h' }, [
      el('div', { class: 'cm-lock-ic', 'aria-hidden': 'true', text: '\uD83D\uDD12' }),
      el('h2', { id: 'cm-lock-h', text: 'Members see everything' }),
      el('p', { text: 'Join free to see every item, preorder and closet find, heart what you love and send us ideas.' }),
      el('ul', { class: 'cm-lock-list' }, [el('li', { text: 'Free to join' }), el('li', { text: 'No card needed' }), el('li', { text: 'Nothing to pay until you buy' })]),
      el('div', { class: 'cta' }, [el('a', { class: 'btn', href: 'wallet.html', text: 'Join free' }), el('button', { type: 'button', class: 'btn ghost', onclick: function () { openPanel('join'); } }, ['How joining works'])]),
      el('p', { class: 'cm-lock-in' }, ['Already joined? ', el('a', { href: 'wallet.html', text: 'Sign in' })])]);
    if (secs) secs.parentNode.insertBefore(lockCard, secs.nextSibling);
    // Guests: section bars, News and item links open the join screen instead of the items.
    document.addEventListener('click', function (e) {
      if (!document.body.classList.contains('mmm-guest')) return;
      var t = e.target.closest && e.target.closest('#sections [data-cat], #news-btn, #cats [data-cat], a[href="#sections"], a[href^="#item-"]');
      if (!t || (panel && panel.contains(t))) return;
      e.preventDefault(); e.stopImmediatePropagation(); openPanel('join');
    }, true);
    var news = document.getElementById('news-btn');
    if (news) {
      var t = el('section', { class: 'cm-teaser', id: 'community', 'aria-labelledby': 'cm-t-h' }, [
        el('p', { class: 'cm-kick', text: 'Community' }),
        el('h2', { id: 'cm-t-h', text: 'Coming up: heart what you love' }),
        el('div', { class: 'cm-row', id: 'cm-t-row' }, [el('p', { class: 'cm-empty', text: 'Loading\u2026' })]),
        el('div', { class: 'cta', style: 'margin-top:8px' }, [
          el('button', { type: 'button', class: 'cm-btn', onclick: function () { openPanel('coming'); } }, ['See what\u2019s coming']),
          el('button', { type: 'button', class: 'cm-btn ghost', onclick: function () { openPanel('share'); } }, ['Share an idea'])])]);
      var anchor = document.getElementById('notify-card') || secs;
      if (anchor) anchor.parentNode.insertBefore(t, anchor.nextSibling);
    }
    /* member-pages v1: no Member Hub card on the home page; the hub is in the Menu */
    document.body.classList.add('mmm-hub-on');
    setGuest(!token());
  }
  /* member-hub v1: one compact card on the home page instead of the stacked community blocks */
  function goCustom(which) { if (window.MMMCustomOrders) window.MMMCustomOrders.open(which); }
  function goShows() { if (window.MMMShows) window.MMMShows.open(); }
  function goGive() { if (window.MMMGiveaways) window.MMMGiveaways.open(); }
  /* giveaways v1: brand icons for social links (social-icons.js); falls back to the old letter badge */
  function socIcon(p, size) { return window.MMMSocial ? window.MMMSocial.icon(p, size) : el('span', { class: 'ic', 'aria-hidden': 'true', text: ABBR[p] || '\uD83C\uDF10' }); }
  function followIcons() {
    var ls = (state.business.links || []).filter(function (l) { return l.platform && l.platform !== 'web'; });
    if (!ls.length) return null;
    return el('div', { class: 'cm-follow', role: 'group', 'aria-label': 'Follow us' }, ls.map(function (l) {
      return el('a', { href: l.url, target: '_blank', rel: 'noopener noreferrer', 'aria-label': l.label + ' (opens in a new tab)' }, [socIcon(l.platform, 42), el('span', { text: window.MMMSocial ? window.MMMSocial.name(l.platform) : l.label })]);
    }));
  }
  /* social icons v2: the same Follow us icons at the bottom of the home page */
  function renderFooter() {
    var box = document.getElementById('foot-follow'); if (!box) return;
    var f = followIcons(); box.textContent = '';
    box.hidden = !f; if (f) { box.appendChild(el('p', { class: 'cm-sec', text: 'Follow us' })); box.appendChild(f); }
  }
  function coBadge() {
    return el('span', { class: 'hub-dot', 'data-co-count': '', hidden: true, 'aria-label': 'custom requests with news' });
  }
  function hubHome() {
    if (document.getElementById('member-hub')) return;
    var chip = function (ic, label, fn) { return el('button', { type: 'button', class: 'hub-chip', onclick: fn }, [el('span', { 'aria-hidden': 'true', text: ic }), label]); };
    var sec = el('section', { class: 'hub-home', id: 'member-hub', 'aria-labelledby': 'hub-h' }, [
      el('button', { type: 'button', class: 'hubbtn', id: 'hub-btn', 'aria-haspopup': 'dialog', 'aria-controls': 'cm-panel', onclick: function () { openPanel('hub'); } }, [
        el('span', { class: 'hb-ic', 'aria-hidden': 'true', text: '\uD83C\uDF88' }),
        el('span', { class: 'hb-tx' }, [el('b', { id: 'hub-h', text: 'Member Hub' }), el('small', { class: 'hb-sub', text: 'Vote on what\u2019s next, custom orders, shows & markets and ideas' })]),
        coBadge(), el('span', { class: 'hb-go', 'aria-hidden': 'true', text: '\u203a' })]),
      el('div', { class: 'hub-chips', role: 'group', 'aria-label': 'Member Hub shortcuts' }, [
        chip('\uD83D\uDDF3\uFE0F', 'Vote', function () { openPanel('vote'); }),
        chip('\uD83E\uDDF5', 'Custom orders', function () { goCustom('form'); }),
        chip('\uD83D\uDCC5', 'Shows & Markets', goShows),
        chip('\uD83C\uDF81', 'Giveaways', goGive),
        chip('\uD83D\uDCA1', 'Ideas', function () { openPanel('share'); })])]);
    var anchor = document.getElementById('notify-card') || document.getElementById('members-only') || document.getElementById('sections');
    if (anchor) anchor.parentNode.insertBefore(sec, anchor.nextSibling);
    document.body.classList.add('mmm-hub-on');
  }
  function nextShowText() {
    var b = document.querySelector('#sh-card .sh-mini li .t b'), s = document.querySelector('#sh-card .sh-mini li .sh-date');
    if (!b) return '';
    return 'Next: ' + (s ? s.textContent.replace(/^(\D+)(\d+)$/, '$1 $2') + ' \u00b7 ' : '') + b.textContent;
  }
  function viewHub() {
    var guest = document.body.classList.contains('mmm-guest');
    if (guest) body.appendChild(el('div', { class: 'cm-hello' }, [el('b', { text: 'Join free to take part' }), el('span', { text: 'Members vote, comment and request custom orders. No card needed.' }), el('a', { class: 'cm-btn', href: 'wallet.html', text: 'Join free' })]));
    else body.appendChild(el('p', { class: 'hub-lead', text: 'Everything for members, each in its own place. Tap where you want to go.' }));
    var t = function (ic, title, sub, fn, extra) {
      return el('button', { type: 'button', class: 'cm-tile', onclick: fn }, [el('span', { class: 'cm-tile-ic', 'aria-hidden': 'true', text: ic }),
        el('span', { class: 'cm-tile-tx' }, [el('b', { text: title }), el('small', { text: sub })]), extra || null, el('span', { class: 'cm-tile-go', 'aria-hidden': 'true', text: '\u203a' })]);
    };
    var away = function (fn) { return function () { closePanel(); setTimeout(fn, 330); }; };
    var sub = function (v) { return function () { show(v); setTimeout(function () { backBtn.focus(); }, 30); }; };
    body.appendChild(el('p', { class: 'cm-sec', text: 'Have your say' }));
    body.appendChild(t('\uD83D\uDDF3\uFE0F', 'Vote on what\u2019s next', 'Help pick what we make next, or suggest an idea', sub('vote')));
    body.appendChild(t('\u2728', 'Coming up', 'Heart upcoming items and plans', sub('coming')));
    body.appendChild(t('\uD83D\uDCA1', 'Ideas & questions', 'Send us an idea or a question', sub('share')));
    body.appendChild(el('p', { class: 'cm-sec', text: 'Made for you' }));
    body.appendChild(t('\uD83E\uDDF5', 'Request a custom order', guest ? 'Members only. Join free' : 'Your colors, a name, a different size', away(function () { goCustom('form'); })));
    if (!guest) {
      var d = coBadge(), src = document.querySelector('#hub-btn [data-co-count]');
      if (src) { d.hidden = src.hidden; d.textContent = src.textContent; }
      body.appendChild(t('\uD83D\uDCEC', 'My custom requests', 'See our replies, quotes and status', away(function () { goCustom('mine'); }), d));
    }
    body.appendChild(el('p', { class: 'cm-sec', text: 'Find us' }));
    body.appendChild(t('\uD83C\uDF81', 'Giveaways', guest ? 'Members only. Join free' : 'Free to enter. See what\u2019s on', away(goGive)));
    body.appendChild(t('\uD83D\uDCC5', 'Shows & Markets', nextShowText() || 'Where to find us next. Add dates to your calendar', away(goShows)));
    body.appendChild(t(VIEWS.about[1], VIEWS.about[0], 'Whatnot, social media and more', sub('about')));
    var fh = followIcons(); if (fh) body.appendChild(fh);
    body.appendChild(el('p', { class: 'cm-sec', text: 'Community' }));
    body.appendChild(t(VIEWS.showcase[1], VIEWS.showcase[0], 'Creations from our community', sub('showcase')));
    body.appendChild(t(VIEWS.rules[1], VIEWS.rules[0], 'Six short rules', sub('rules')));
  }
  function setGuest(g) {
    document.body.classList.toggle('mmm-guest', g);
    document.body.classList.toggle('mmm-member', !g);
  }
  function renderTeaser() {
    var row = document.getElementById('cm-t-row'); if (!row) return;
    row.textContent = '';
    if (state.failed) { row.appendChild(el('p', { class: 'cm-empty', text: 'Couldn\u2019t load the community right now. Pull down to refresh.' })); return; }
    var list = state.posts.slice(0, 6);
    if (!list.length) { row.appendChild(el('p', { class: 'cm-empty', text: 'New items and plans will show up here soon. Open the community panel to see how to join and to send us your ideas.' })); return; }
    list.forEach(function (p) {
      var ph = el('div', { class: 'cm-ph', 'aria-hidden': 'true' }, p.photo ? [el('img', { src: API + p.photo, alt: '', loading: 'lazy' })] : [EMOJI[p.kind] || '\u2728']);
      row.appendChild(el('button', { type: 'button', class: 'cm-mini', onclick: function () { openPanel(p.kind === 'showcase' ? 'showcase' : 'coming', p.id); } }, [ph,
        el('div', { class: 'cm-mt' }, [el('small', { text: p.kindLabel + (p.when ? ' \u00b7 ' + p.when : '') }), el('b', { text: p.title }), el('small', { text: '\u2665 ' + p.hearts + '  \u00b7  ' + p.comments.length + ' comment' + (p.comments.length === 1 ? '' : 's') })])]));
    });
  }

  /* ---------------- the side panel ---------------- */
  var VIEWS = {
    join: ['Join free', '\uD83D\uDC9C'], vision: ['Our vision', '\uD83C\uDF1F'], how: ['How buying works', '\uD83D\uDC5B'],
    vote: ['Vote on what\u2019s next', '\uD83D\uDDF3\uFE0F'], coming: ['Coming up', '\u2728'], showcase: ['What people make', '\uD83C\uDFA8'], share: ['Ideas & questions', '\uD83D\uDCA1'],
    about: ['About us & links', '\uD83C\uDFE0'], rules: ['Community guidelines', '\uD83E\uDD1D'], returns: ['Return policy', '\uD83D\uDCE6'], hub: ['Member Hub', '\uD83C\uDF88'], menu: ['Menu', '']
  };
  var panel, scrim, body, backBtn, titleEl, arrowBtn, parentView = 'menu';
  /* drawer-menu v1: swipe the drawer toward the right edge (finger or mouse) to slide it away */
  var drag = null, dragJustEnded = false;
  /* corner-tab v1: the arrow tab rides on the drawer's left edge while it is open (pixels, so Safari animates it) */
  function tabAt(px) { if (arrowBtn) arrowBtn.style.transform = open && panel ? 'translateX(' + Math.round((px || 0) - panel.offsetWidth) + 'px)' : ''; }
  window.addEventListener('resize', function () { if (open) tabAt(0); });
  function setDragX(px) {
    var t = px > 0 ? 'translateX(' + px + 'px)' : '';
    panel.style.transform = t;
    if (arrowBtn) { tabAt(px); arrowBtn.classList.toggle('cm-drag', px > 0); }
    scrim.style.opacity = px > 0 ? String(Math.max(0, 1 - px / Math.max(1, panel.offsetWidth))) : '';
  }
  function sideScroller(t) {
    for (var n = t; n && n !== panel; n = n.parentElement) {
      if (n.scrollWidth > n.clientWidth + 2) { var ox = getComputedStyle(n).overflowX; if (ox === 'auto' || ox === 'scroll') return true; }
    }
    return false;
  }
  function dragStart(e) {
    if (!open || drag) return;
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    var t = e.target;
    if (t && t.closest && t.closest('input,textarea,select,[contenteditable="true"]')) return;
    if (panel.contains(t) && sideScroller(t)) return;
    drag = { id: e.pointerId, x: e.clientX, y: e.clientY, dx: 0, on: false, t: Date.now(), from: e.currentTarget };
  }
  function dragMove(e) {
    if (!drag || e.pointerId !== drag.id) return;
    var dx = e.clientX - drag.x, dy = e.clientY - drag.y;
    if (!drag.on) {
      if (Math.abs(dx) < 10 && Math.abs(dy) < 10) return;
      if (Math.abs(dy) > Math.abs(dx) || dx < 0) { drag = null; return; }
      drag.on = true; drag.t = Date.now(); drag.x0 = e.clientX;
      panel.classList.add('cm-drag'); scrim.classList.add('cm-drag');
    }
    drag.dx = Math.max(0, dx);
    setDragX(drag.dx);
    if (e.cancelable) e.preventDefault();
  }
  function dragEnd(e, cancelled) {
    if (!drag || e.pointerId !== drag.id) return;
    var d = drag; drag = null;
    if (!d.on) return;
    var w = panel.offsetWidth || 1, ms = Math.max(1, Date.now() - d.t);
    var shut = !cancelled && (d.dx > w * 0.28 || (d.dx > 40 && d.dx / ms > 0.45));
    panel.classList.remove('cm-drag'); scrim.classList.remove('cm-drag');
    void panel.offsetWidth;
    setDragX(0);
    /* a drag must not also count as a tap on whatever the finger started on */
    dragJustEnded = true;
    var stop = function (ev) { ev.stopPropagation(); ev.preventDefault(); };
    window.addEventListener('click', stop, true);
    setTimeout(function () { dragJustEnded = false; window.removeEventListener('click', stop, true); }, 350);
    if (shut) closePanel();
  }
  function swipeSetup() {
    [panel, scrim].forEach(function (n) { n.addEventListener('pointerdown', dragStart); });
    window.addEventListener('pointermove', dragMove, { passive: false });
    window.addEventListener('pointerup', function (e) { dragEnd(e, false); });
    window.addEventListener('pointercancel', function (e) { dragEnd(e, true); });
  }
  function build() {
    scrim = el('div', { class: 'cm-scrim', hidden: true, onclick: function () { if (!dragJustEnded) closePanel(); } });
    backBtn = el('button', { type: 'button', class: 'cm-back', 'aria-label': 'Back to the menu', hidden: true, onclick: function () { show(parentView); backBtn.blur(); var f = body.querySelector('button'); if (f) f.focus(); } }, ['\u2039 Menu']);
    titleEl = el('h2', { id: 'cm-title' }, ['Menu']);
    body = el('div', { class: 'cm-body', id: 'cm-body', tabindex: '-1' });
    panel = el('div', { class: 'cm-panel', id: 'cm-panel', role: 'dialog', 'aria-modal': 'true', 'aria-labelledby': 'cm-title', hidden: true }, [
      el('div', { class: 'cm-top' }, [/* topbar v1: old logo removed */ backBtn, titleEl,
        el('button', { type: 'button', class: 'cm-x', 'aria-label': 'Close the menu', onclick: closePanel }, ['\u00d7'])]),
      body]);
    swipeSetup();
    document.addEventListener('keydown', function (e) {
      if (!open || e.key !== 'Escape') return;
      e.preventDefault(); if (tab !== 'menu') { show(tab === 'hub' ? 'menu' : parentView); var f = body.querySelector('button,a[href]'); if (f) f.focus(); } else closePanel();
    });
    panel.addEventListener('keydown', function (e) {
      if (e.key !== 'Tab') return;
      var f = [arrowBtn].concat(Array.prototype.slice.call(panel.querySelectorAll('button,a[href],input,textarea,select,[tabindex]:not([tabindex="-1"])'))).filter(function (x) { return x && !x.disabled && (x === arrowBtn || x.offsetParent !== null) && !x.closest('.cm-hp'); });
      if (!f.length) return;
      if (e.shiftKey && document.activeElement === f[0]) { f[f.length - 1].focus(); e.preventDefault(); }
      else if (!e.shiftKey && document.activeElement === f[f.length - 1]) { f[0].focus(); e.preventDefault(); }
    });
    document.body.appendChild(scrim); document.body.appendChild(panel);
  }
  function openPanel(which, postId) {
    if (!panel) build();
    if (!open) { lastFocus = document.activeElement; tab = 'menu'; }
    scrim.hidden = false; panel.hidden = false; open = true;
    document.body.classList.add('cm-lock');
    if (arrowBtn) { tabAt(0); arrowBtn.setAttribute('aria-expanded', 'true'); arrowBtn.setAttribute('aria-label', 'Close the menu'); }
    requestAnimationFrame(function () { scrim.classList.add('on'); panel.classList.add('on'); });
    show(which || 'menu', postId);
    setTimeout(function () { if (postId) return; var x = which && which !== 'menu' ? backBtn : arrowBtn; if (x) x.focus({ preventScroll: true }); }, 60);
    load();
  }
  function closePanel() {
    if (!open) return; open = false; drag = null;
    panel.classList.remove('cm-drag'); scrim.classList.remove('cm-drag'); panel.style.transform = ''; scrim.style.opacity = '';
    scrim.classList.remove('on'); panel.classList.remove('on');
    document.body.classList.remove('cm-lock');
    if (arrowBtn) { arrowBtn.style.transform = ''; arrowBtn.classList.remove('cm-drag'); arrowBtn.setAttribute('aria-expanded', 'false'); arrowBtn.setAttribute('aria-label', 'Open the menu'); }
    setTimeout(function () { if (!open) { scrim.hidden = true; panel.hidden = true; } }, 320);
    if (/^#(community-|post-|member-hub$|hub$)/.test(location.hash)) history.replaceState(null, '', location.pathname + location.search);
    if (lastFocus && lastFocus.focus) lastFocus.focus();
  }
  function show(which, postId) {
    if (!VIEWS[which]) which = 'menu';
    if (which === 'menu' || which === 'hub') parentView = 'menu';
    else if (tab === 'hub') parentView = 'hub';
    else if (tab === 'menu') parentView = 'menu';
    tab = which;
    titleEl.textContent = VIEWS[which][0];
    /* drawer-menu v1: the main Menu shows no title bar; other views keep their title and Back button */
    panel.classList.toggle('cm-at-menu', which === 'menu');
    if (which === 'menu') panel.setAttribute('aria-label', 'Menu'); else panel.removeAttribute('aria-label');
    backBtn.hidden = which === 'menu';
    var bl = which === 'hub' || parentView === 'menu' ? 'Menu' : 'Member Hub';
    backBtn.textContent = '\u2039 ' + bl; backBtn.setAttribute('aria-label', 'Back to the ' + bl);
    render(postId);
    if (!postId) body.scrollTop = 0;
  }
  function render(postId) {
    if (!body) return;
    Array.prototype.forEach.call(body.querySelectorAll('[data-cm-moved]'), function (n) { holder.appendChild(n); });
    body.textContent = '';
    ({ menu: viewMenu, join: viewJoin, vision: viewVision, how: viewHow, coming: viewComing, showcase: viewShowcase, share: viewShare, about: viewAbout, rules: viewRules, returns: viewReturns, vote: viewVote, hub: viewHub })[tab]();
    if (postId) {
      var c = document.getElementById('cm-post-' + postId);
      if (c) { c.scrollIntoView({ block: 'start' }); var h = c.querySelector('h4'); if (h) { h.tabIndex = -1; h.focus(); } }
    }
  }
  function moveIn(id) { var n = document.getElementById(id); if (n) body.appendChild(n); }

  /* ---------------- the menu ---------------- */
  function tile(view, sub) {
    return el('button', { type: 'button', class: 'cm-tile', onclick: function () { show(view); var b = backBtn; setTimeout(function () { b.focus(); }, 30); } }, [
      el('span', { class: 'cm-tile-ic', 'aria-hidden': 'true', text: VIEWS[view][1] }), el('span', { class: 'cm-tile-tx' }, [el('b', { text: VIEWS[view][0] }), el('small', { text: sub })]), el('span', { class: 'cm-tile-go', 'aria-hidden': 'true', text: '\u203a' })]);
  }
  function shopLink(label, cat, ic) {
    return el('button', { type: 'button', class: 'cm-shop', onclick: function () {
      closePanel();
      if (document.body.classList.contains('mmm-guest')) { setTimeout(function () { openPanel('join'); }, 340); return; }
      if (window.MMMPages) { setTimeout(function () { window.MMMPages.shop(cat); }, 330); return; }
      var b = document.querySelector('#sections [data-cat="' + cat + '"]') || document.getElementById('news-btn');
      setTimeout(function () { if (b) b.click(); }, 330);
    } }, [el('span', { 'aria-hidden': 'true', text: ic }), label]);
  }
  function money(c) { return '$' + ((+c || 0) / 100).toFixed(2); }
  /* points-home v1: the wallet tile shows the wallet balance and the member's points side by side */
  function pointsNow() {
    var n = null;
    try { var x = JSON.parse(localStorage.getItem('mmm-points-last') || 'null'); if (x && x.points != null) n = +x.points; } catch (e) {}
    return n;
  }
  var ptsLoading = false;
  function loadPoints() {
    if (ptsLoading || !token()) return; ptsLoading = true;
    api('/api/rewards').then(function (j) {
      ptsLoading = false;
      if (j && j.points != null) {
        try { localStorage.setItem('mmm-points-last', JSON.stringify({ points: +j.points, t: Date.now() })); } catch (e) {}
        var a = document.getElementById('cm-wallet'); if (a && open && tab === 'menu') a.replaceWith(walletTile());
      }
    }, function () { ptsLoading = false; });
  }
  function walletTile() {
    var w = window.MMMWallet || null, c = null;
    if (w && w.availableCents != null) c = w.availableCents;
    else { try { var x = JSON.parse(localStorage.getItem('mmm-wallet-last') || 'null'); if (x && x.availableCents != null) c = x.availableCents; } catch (e) {} }
    var pts = pointsNow();
    var pend = w && w.pendingCents ? money(w.pendingCents) + ' pending' : 'To spend';
    var ptxt = pts == null ? '\u2026' : pts.toLocaleString('en-US');
    return el('a', { class: 'cm-tile cm-wallet', href: 'wallet.html', id: 'cm-wallet', 'aria-label': 'Wallet, balance ' + (c == null ? 'loading' : money(c)) + ', ' + (pts == null ? 'points loading' : ptxt + (pts === 1 ? ' point' : ' points')) + '. Open your wallet' }, [
      el('span', { class: 'cm-wl-tx' }, [
        el('b', { class: 'cm-wl-h' }, [el('span', { 'aria-hidden': 'true', text: '\uD83D\uDC5B ' }), 'Wallet']),
        el('span', { class: 'cm-wl-stats' }, [
          el('span', { class: 'cm-stat cm-stat-money' }, [el('b', { class: 'cm-bal', text: c == null ? '\u2026' : money(c) }), el('small', { text: pend })]),
          el('span', { class: 'cm-stat cm-stat-pts' }, [el('b', { class: 'cm-pts', id: 'cm-pts', text: ptxt }), el('small', { text: pts === 1 ? 'Point' : 'Points' })])
        ])
      ]),
      el('span', { class: 'cm-tile-go', 'aria-hidden': 'true', text: '\u203a' })]);
  }
  function goTile(ic, title, sub, fn) {
    return el('button', { type: 'button', class: 'cm-tile', onclick: function () { closePanel(); setTimeout(fn, 330); } }, [
      el('span', { class: 'cm-tile-ic', 'aria-hidden': 'true', text: ic }), el('span', { class: 'cm-tile-tx' }, [el('b', { text: title }), el('small', { text: sub })]), el('span', { class: 'cm-tile-go', 'aria-hidden': 'true', text: '\u203a' })]);
  }
  /* points-home v1: Home stays first, drawn as a little house members tap */
  var HOUSE = '<svg viewBox="0 0 100 96" aria-hidden="true" focusable="false"><defs><linearGradient id="cmhg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#f6a8cf"/><stop offset="1" stop-color="#a98bf0"/></linearGradient></defs>' +
    '<path d="M50 6 L94 44 Q97 47 93 49 L84 49 L84 88 Q84 92 80 92 L20 92 Q16 92 16 88 L16 49 L7 49 Q3 47 6 44 Z" fill="url(#cmhg)" stroke="#fff" stroke-width="3" stroke-linejoin="round"/>' +
    '<rect x="68" y="16" width="9" height="18" rx="2" fill="#c58ee6" stroke="#fff" stroke-width="2.5"/>' +
    '<path d="M42 92 L42 72 Q42 66 50 66 Q58 66 58 72 L58 92 Z" fill="#fff" opacity=".92"/><circle cx="54.5" cy="80" r="1.8" fill="#a98bf0"/>' +
    '<path d="M50 30 c-3.5-6-12-3-8.5 3.5 l8.5 8 l8.5-8 C62 27 53.5 24 50 30z" fill="#fff"/></svg>';
  function homeTile() {
    var b = el('button', { type: 'button', class: 'cm-house', id: 'cm-home', 'aria-label': 'Home, news and updates', onclick: function () {
      closePanel();
      setTimeout(function () { if (window.MMMPages) window.MMMPages.shop('news'); else { var b = document.getElementById('news-btn'); if (b) b.click(); } try { window.scrollTo(0, 0); } catch (e) {} }, 330);
    } }, [el('span', { class: 'cm-house-ic' }), el('b', { class: 'cm-house-tx', text: 'Home' })]);
    b.firstChild.innerHTML = HOUSE;
    return b;
  }
  function favTile() {
    var n = window.MMMFavs ? window.MMMFavs.count() : null;
    return el('button', { type: 'button', class: 'cm-tile cm-fav', id: 'cm-fav', 'aria-label': 'Favorite items' + (n == null ? '' : ', ' + n + ' saved') + '. Open your favorites', onclick: function () {
      closePanel();
      setTimeout(function () { if (window.MMMPages) window.MMMPages.go('favs'); else location.hash = '#favorites'; }, 330);
    } }, [
      el('span', { class: 'cm-tile-ic', 'aria-hidden': 'true', text: '\u2665' }),
      el('span', { class: 'cm-tile-tx' }, [el('b', { text: 'Favorite items' }), el('small', { text: 'Everything you\u2019ve hearted, in one place' })]),
      n ? el('span', { class: 'cm-favn', text: String(n) }) : null,
      el('span', { class: 'cm-tile-go', 'aria-hidden': 'true', text: '\u203a' })]);
  }
  function viewMenu() {
    var guest = document.body.classList.contains('mmm-guest');
    /* compact-menu v1: every choice is a small icon tile in a 3-across grid so the whole menu fits on one screen */
    var grid = function (kids) { return el('div', { class: 'cm-grid' }, kids.filter(Boolean)); };
    if (guest) body.appendChild(el('div', { class: 'cm-hello' }, [el('b', { text: 'Join free to see everything' }), el('span', { text: 'No card needed. Nothing to pay until you buy.' }), el('a', { class: 'cm-btn', href: 'wallet.html', text: 'Join free' })]));
    else {
      if (state.me.name) body.appendChild(el('p', { class: 'cm-hi', text: 'Hi, ' + state.me.name.split(' ')[0] + '!' }));
      body.appendChild(el('div', { class: 'cm-hwrow' }, [homeTile(), walletTile()]));
      loadPoints();
    }
    body.appendChild(el('p', { class: 'cm-sec', text: 'Shop' + (guest ? ' (members)' : '') }));
    var shops = [shopLink('Preorders', 'preorder', '\uD83D\uDCC5'), shopLink('Ready to buy', 'regular', '\u2728'), shopLink('Closet finds', 'clearance', '\uD83D\uDCE6')];
    if (guest) shops.push(shopLink('News', 'news', '\uD83D\uDCE3'));
    else { shops.unshift(shopLink('Shop by section', '', '\uD83D\uDECD\uFE0F')); shops.push(shopLink('All items', 'all', '\uD83D\uDD0E')); shops.unshift(favTile()); }
    body.appendChild(grid(shops));
    if (guest) {
      body.appendChild(el('p', { class: 'cm-sec', text: 'Get started' }));
      body.appendChild(grid([tile('join', 'Free, takes a minute'), tile('how', 'The wallet, preorders, shipping'), tile('vision', 'Where we\u2019re headed')]));
    }
    body.appendChild(el('p', { class: 'cm-sec', text: 'Members' }));
    body.appendChild(grid([
      tile('vote', 'Help pick what we make next'),
      goTile('\uD83E\uDDF5', 'Custom orders', guest ? 'Members only. Join free' : 'Request one, or see your requests', function () { goCustom('form'); }),
      guest ? null : goTile('\uD83D\uDCEC', 'My custom requests', 'Our replies, quotes and status', function () { goCustom('mine'); }),
      goTile('\uD83C\uDF81', 'Giveaways', guest ? 'Members only. Join free' : 'Free to enter. See what\u2019s on', goGive),
      goTile('\uD83D\uDCC5', 'Shows & Markets', 'Where to find us next', goShows),
      tile('share', 'Send us an idea or a question')]));
    body.appendChild(el('p', { class: 'cm-sec', text: 'Community & good to know' }));
    body.appendChild(grid([tile('coming', 'Heart upcoming items and plans'), tile('showcase', 'Creations from our community'), tile('about', 'Whatnot, social media and more'), tile('rules', 'Six short rules'), tile('returns', 'All sales final, broken items, shipping')]));
    var fm = followIcons(); if (fm) { body.appendChild(el('p', { class: 'cm-sec', text: 'Follow us' })); body.appendChild(fm); }
  }
  // The wallet balance in the menu updates when the home page reads it.
  window.addEventListener('mmm-wallet', function () { if (open && tab === 'menu') { var a = document.getElementById('cm-wallet'); if (a) a.replaceWith(walletTile()); } });
  document.addEventListener('mmm:points', function () { setTimeout(loadPoints, 900); });
  // Long lists show just their bold headings; tap one to read it.
  function compact(list) {
    if (!list || list.getAttribute('data-cm-compact')) return;
    list.setAttribute('data-cm-compact', '1');
    Array.prototype.forEach.call(list.children, function (li, i) {
      var head = li.querySelector('b'); if (!head) return;
      var more = el('div', { class: 'cm-more', id: 'cm-more-' + list.className.replace(/\W/g, '') + i });
      Array.prototype.slice.call(li.childNodes).forEach(function (n) { if (n !== head && !(n.contains && n.contains(head))) more.appendChild(n); });
      var btn = el('button', { type: 'button', class: 'cm-fold', 'aria-expanded': 'false', 'aria-controls': more.id });
      btn.appendChild(head); btn.appendChild(el('span', { class: 'cm-fold-ic', 'aria-hidden': 'true', text: '+' }));
      btn.onclick = function () { var on = btn.getAttribute('aria-expanded') !== 'true'; btn.setAttribute('aria-expanded', on ? 'true' : 'false'); li.classList.toggle('cm-open', on); };
      li.textContent = ''; li.appendChild(btn); li.appendChild(more);
    });
  }
  function viewVote() {
    if (window.MMMVotes) window.MMMVotes.view(body, { signedIn: state.me.signedIn });
    else body.appendChild(el('p', { class: 'cm-empty', text: 'Loading\u2026' }));
  }
  function viewVision() { moveIn('vision'); compact(body.querySelector('.v-list')); }
  function viewHow() { moveIn('how'); moveIn('wallet'); compact(body.querySelector('#how .steps')); }
  function gate(what) {
    return el('div', { class: 'cm-gate' }, ['Only signed-up customers can ' + what + '. ', el('a', { href: 'wallet.html', text: 'Sign up or sign in' }), ' \u2014 it\u2019s free, no card needed.']);
  }

  /* ---------------- Join: how to join + the overall plan ---------------- */
  function viewJoin() {
    var signed = state.me.signedIn;
    body.appendChild(el('div', { class: 'cm-free' }, [el('b', { text: 'Joining is free.' }), ' No card, no payment. Nothing is required until you buy something.']));
    body.appendChild(el('ol', { class: 'cm-steps' }, [
      el('li', {}, [el('b', { text: signed ? 'You\u2019re a member' : 'Join free' }), el('br'), signed ? ('Signed in as ' + state.me.name + (state.me.username ? ' (@' + state.me.username + ')' : '') + '.') : 'Your real first and last name (the one on your ID), your email, and a username. A business name is optional.']),
      el('li', {}, [el('b', { text: 'See everything' }), el('br'), 'Members see every preorder, item and closet find.']),
      el('li', {}, [el('b', { text: 'Turn on alerts' }), el('br'), 'Tap the bell at the top to hear about new pieces first.']),
      el('li', {}, [el('b', { text: 'Heart, comment, share ideas' }), el('br'), 'Help us decide what to make next.'])]));
    body.appendChild(signed ? el('a', { class: 'cm-btn ghost', href: 'wallet.html', style: 'width:100%', text: 'Open my account' }) : el('a', { class: 'cm-btn', href: 'wallet.html', style: 'width:100%', text: 'Join free' }));
    body.appendChild(el('p', { class: 'cm-fine', text: 'Your real name must be your real name: nicknames and made-up names aren\u2019t accepted there. Your username can be anything friendly. Other members see your username, and your real name only if you choose to show it on your profile. We don\u2019t check IDs or emails. Your email is never shown to others.' }));
  }

  /* ---------------- posts (Coming up + Showcase) ---------------- */
  function loadingOr(list, emptyText) {
    if (!state.loaded && !state.failed) { body.appendChild(el('p', { class: 'cm-empty', role: 'status', text: 'Loading\u2026' })); return true; }
    if (state.failed) { body.appendChild(el('div', {}, [el('p', { class: 'cm-msg bad', role: 'alert', text: 'Couldn\u2019t load the community. Check your connection.' }), el('button', { type: 'button', class: 'cm-btn ghost', onclick: load }, ['Try again'])])); return true; }
    if (!list.length) { body.appendChild(el('p', { class: 'cm-empty', text: emptyText })); return true; }
    return false;
  }
  function viewComing() {
    body.appendChild(el('h3', { text: 'What\u2019s coming' }));
    body.appendChild(el('p', { text: 'Upcoming items and plans. Heart what you love and tell us what you think \u2014 it helps us decide what to make next.' }));
    if (!state.me.signedIn) body.appendChild(gate('heart and comment'));
    var list = state.posts.filter(function (p) { return p.kind !== 'showcase'; });
    if (loadingOr(list, 'Nothing posted here yet. Check back soon, or send us an idea for what you\u2019d love to see.')) return;
    list.forEach(function (p) { body.appendChild(card(p)); });
  }
  function viewShowcase() {
    body.appendChild(el('h3', { text: 'What people are making' }));
    body.appendChild(el('p', { text: 'Ideas and creations from our community and maker friends, shared with their OK.' }));
    var list = state.posts.filter(function (p) { return p.kind === 'showcase'; });
    if (loadingOr(list, 'The showcase is just getting started. Make something? Share a photo with us and tick \u201cOK to feature\u201d \u2014 you could be first.')) {
      if (state.loaded) body.appendChild(el('button', { type: 'button', class: 'cm-btn', onclick: function () { show('share'); } }, ['Share what you make']));
      return;
    }
    if (!state.me.signedIn) body.appendChild(gate('heart and comment'));
    list.forEach(function (p) { body.appendChild(card(p)); });
  }
  function card(p) {
    var c = el('article', { class: 'cm-card', id: 'cm-post-' + p.id });
    if (p.photo) c.appendChild(el('img', { src: API + p.photo, alt: 'Photo: ' + p.title, loading: 'lazy' }));
    var b = el('div', { class: 'cm-cb' });
    b.appendChild(el('div', {}, [el('span', { class: 'cm-tag ' + p.kind, text: p.kindLabel }), p.when ? el('span', { class: 'cm-when', text: p.when }) : null]));
    b.appendChild(el('h4', { text: p.title }));
    if (p.body) b.appendChild(el('p', { class: 'cm-txt', text: p.body }));
    if (p.credit) b.appendChild(el('p', { class: 'cm-credit', text: 'Shared by ' + p.credit }));
    var heart = el('button', { type: 'button', class: 'cm-heart', 'aria-pressed': p.hearted ? 'true' : 'false', 'aria-label': (p.hearted ? 'Remove your heart' : 'Heart this') + ' (' + p.hearts + ')' }, [el('span', { class: 'h', 'aria-hidden': 'true', text: p.hearted ? '\u2665' : '\u2661' }), el('span', { text: String(p.hearts) })]);
    var msg = el('p', { class: 'cm-msg', role: 'status' });
    heart.onclick = async function () {
      if (!state.me.signedIn) { msg.className = 'cm-msg bad'; msg.textContent = 'Sign up or sign in to heart things.'; return; }
      heart.disabled = true;
      try { var r = await api('/api/community/posts/' + encodeURIComponent(p.id) + '/heart', { method: 'POST', json: { on: !p.hearted } }); p.hearted = r.hearted; p.hearts = r.hearts; msg.textContent = ''; replace(c, p); renderTeaser(); }
      catch (e) { heart.disabled = false; handleAuth(e); msg.className = 'cm-msg bad'; msg.textContent = e.message; }
    };
    var share = el('button', { type: 'button', class: 'cm-share', onclick: function () { sharePost(p, msg); } }, [el('span', { 'aria-hidden': 'true', text: '\u2197' }), 'Share']);
    b.appendChild(el('div', { class: 'cm-acts' }, [heart, share, el('span', { style: 'font-size:13px;color:var(--muted)', text: p.comments.length + ' comment' + (p.comments.length === 1 ? '' : 's') })]));
    b.appendChild(msg);
    var cm = el('div', { class: 'cm-cm' });
    p.comments.forEach(function (m) {
      var who = m.username ? el('button', { type: 'button', class: 'cm-who', 'aria-expanded': 'false', text: m.author, 'aria-label': 'See ' + m.author + '\u2019s profile' }) : el('b', { text: m.author });
      if (m.username) who.onclick = function () { toggleProfile(who, m.username, row); };
      var row = el('div', { class: 'cm-c' }, [who, el('span', { style: 'font-size:12px;color:var(--muted)', text: '  ' + ago(m.created) }), el('p', { text: m.body })]);
      if (m.mine) row.appendChild(el('button', { type: 'button', text: 'Delete my comment', onclick: async function () {
        try { var r = await api('/api/community/comments/' + encodeURIComponent(m.id), { method: 'DELETE' }); if (r.post) { Object.assign(p, r.post); replace(c, p); } } catch (e) { msg.className = 'cm-msg bad'; msg.textContent = e.message; }
      } }));
      cm.appendChild(row);
    });
    if (state.me.signedIn && !state.me.username) cm.appendChild(el('div', { class: 'cm-gate' }, ['Pick a username to comment. Other members see your username, not your real name. ', el('a', { href: 'wallet.html#profile', text: 'Pick a username' })]));
    else if (state.me.signedIn) cm.appendChild(commentForm(p, c));
    b.appendChild(cm);
    c.appendChild(b);
    return c;
  }
  // Tap a username to see that member's profile: only what they chose to share.
  async function toggleProfile(btn, username, row) {
    var open = row.querySelector('.cm-prof');
    if (open) { open.remove(); btn.setAttribute('aria-expanded', 'false'); return; }
    var box = el('div', { class: 'cm-prof', role: 'region', 'aria-label': 'Profile of @' + username, text: 'Loading\u2026' });
    row.appendChild(box); btn.setAttribute('aria-expanded', 'true');
    if (!state.me.signedIn) { box.textContent = ''; box.appendChild(el('span', {}, ['Members can see profiles. ', el('a', { href: 'wallet.html', text: 'Join free' })])); return; }
    try {
      var j = await api('/api/profiles/' + encodeURIComponent(username)), pr = j.profile;
      box.textContent = '';
      box.appendChild(el('b', { text: '@' + pr.username }));
      if (pr.name) box.appendChild(el('div', { text: pr.name }));
      if (pr.business) box.appendChild(el('div', { text: pr.business }));
      // WEBSITE-LINK: member's own link, shown only when they share it; opens outside the shop.
      if (pr.website && /^https?:\/\//i.test(pr.website)) box.appendChild(el('div', { class: 'cm-site' }, [
        el('a', { href: pr.website, target: '_blank', rel: 'nofollow noopener noreferrer ugc', referrerpolicy: 'no-referrer', text: '\uD83D\uDD17 ' + (pr.websiteHost || pr.website) }),
        el('small', { text: 'Their own website, opens outside the shop' })]));
      if (pr.area) box.appendChild(el('div', { text: '\uD83D\uDCCD ' + pr.area }));
      if (pr.about) box.appendChild(el('p', { text: pr.about }));
      if (pr.memberSince) box.appendChild(el('small', { text: 'Member since ' + pr.memberSince }));
      if (!pr.name && !pr.business && !pr.website && !pr.area && !pr.about && !pr.memberSince) box.appendChild(el('small', { text: 'This member keeps their profile private.' }));
      if (j.mine) box.appendChild(el('a', { href: 'wallet.html#profile', text: 'Edit my profile' }));
    } catch (e) { handleAuth(e); box.textContent = e.message; }
  }
  function replace(c, p) { var n = card(p); c.replaceWith(n); var h = n.querySelector('.cm-heart'); if (h) h.focus(); }
  function commentForm(p, c) {
    var max = state.limits.comment, id = 'cm-c-' + p.id;
    var ta = el('textarea', { id: id, maxlength: String(max), rows: '2', placeholder: 'Leave a short comment', required: true });
    var count = el('div', { class: 'cm-count', 'aria-live': 'polite', text: '0/' + max });
    ta.oninput = function () { count.textContent = ta.value.length + '/' + max; };
    var agree = el('input', { type: 'checkbox', id: id + '-ok' });
    if (localStorage.getItem('mmm-cm-guidelines') === '1') agree.checked = true;
    var msg = el('p', { class: 'cm-msg', role: 'status' });
    var btn = el('button', { type: 'submit', class: 'cm-btn', style: 'min-height:40px;margin-top:6px', text: 'Post comment' });
    var f = el('form', { class: 'cm-form', novalidate: true }, [el('label', { for: id, text: 'Your comment' }), ta, count,
      el('label', { class: 'cm-chk', for: id + '-ok' }, [agree, el('span', { text: 'I\u2019ll follow the community guidelines.' })]), btn, msg]);
    f.onsubmit = async function (e) {
      e.preventDefault(); msg.className = 'cm-msg';
      var v = ta.value.trim();
      if (v.length < 2) { msg.className = 'cm-msg bad'; msg.textContent = 'Write a short comment first.'; ta.focus(); return; }
      if (!agree.checked) { msg.className = 'cm-msg bad'; msg.textContent = 'Please tick the guidelines box.'; agree.focus(); return; }
      btn.disabled = true; btn.textContent = 'Posting\u2026';
      try {
        var r = await api('/api/community/posts/' + encodeURIComponent(p.id) + '/comments', { method: 'POST', json: { body: v, agree: true } });
        localStorage.setItem('mmm-cm-guidelines', '1');
        Object.assign(p, r.post); var n = card(p); c.replaceWith(n);
        var s = n.querySelector('.cm-cm form .cm-msg'); if (s) { s.className = 'cm-msg ok'; s.textContent = 'Your comment is posted.'; }
        renderTeaser();
      } catch (x) { handleAuth(x); btn.disabled = false; btn.textContent = 'Post comment'; msg.className = 'cm-msg bad'; msg.textContent = x.message; }
    };
    return f;
  }
  async function sharePost(p, msg) {
    var url = location.origin + location.pathname + '#post-' + p.id;
    var data = { title: p.title + ' \u00b7 Magic Mouse Memories', text: p.title, url: url };
    try {
      if (navigator.share) { await navigator.share(data); return; }
      await navigator.clipboard.writeText(url); msg.className = 'cm-msg ok'; msg.textContent = 'Link copied. Paste it anywhere to share.';
    } catch (e) {
      if (e && e.name === 'AbortError') return;
      msg.className = 'cm-msg'; msg.textContent = 'Copy this link to share: ' + url;
    }
  }

  /* ---------------- Share an idea / ask a question ---------------- */
  function viewShare() {
    body.appendChild(el('h3', { text: 'Share an idea or ask a question' }));
    body.appendChild(el('p', { text: 'Tell us what you\u2019d love to see, ask us anything, or show us something you make. It comes privately to us \u2014 we get an alert and reply here.' }));
    if (!state.me.signedIn) { body.appendChild(gate('send ideas and questions')); return; }
    var max = state.limits.idea;
    var topic = el('select', { id: 'cm-i-topic' }, [['idea', 'An idea for something to make'], ['question', 'A question'], ['make', 'Something I make (photo welcome)'], ['other', 'Something else']].map(function (o) { return el('option', { value: o[0], text: o[1] }); }));
    var title = el('input', { type: 'text', id: 'cm-i-title', maxlength: '80', placeholder: 'Optional', autocomplete: 'off' });
    var ta = el('textarea', { id: 'cm-i-body', maxlength: String(max), rows: '5', required: true, placeholder: 'What would you love to see?' });
    var count = el('div', { class: 'cm-count', text: '0/' + max });
    ta.oninput = function () { count.textContent = ta.value.length + '/' + max; };
    var photo = el('input', { type: 'file', id: 'cm-i-photo', accept: 'image/jpeg,image/png,image/webp,image/heic,image/heif' });
    var feat = el('input', { type: 'checkbox', id: 'cm-i-feat' });
    var agree = el('input', { type: 'checkbox', id: 'cm-i-ok' });
    if (localStorage.getItem('mmm-cm-guidelines') === '1') agree.checked = true;
    var hp = el('div', { class: 'cm-hp', 'aria-hidden': 'true' }, [el('label', { for: 'cm-i-web', text: 'Leave this empty' }), el('input', { type: 'text', id: 'cm-i-web', tabindex: '-1', autocomplete: 'off' })]);
    var msg = el('p', { class: 'cm-msg', role: 'status', 'aria-live': 'polite' });
    var btn = el('button', { type: 'submit', class: 'cm-btn', style: 'margin-top:10px', text: 'Send to Magic Mouse Memories' });
    var f = el('form', { class: 'cm-form', novalidate: true }, [
      el('label', { for: 'cm-i-topic', text: 'What is it?' }), topic,
      el('label', { for: 'cm-i-title', text: 'Title' }), title,
      el('label', { for: 'cm-i-body', text: 'Your message' }), ta, count,
      el('label', { for: 'cm-i-photo', text: 'Photo (optional)' }), photo,
      el('label', { class: 'cm-chk', for: 'cm-i-feat' }, [feat, el('span', { text: 'OK to feature this on the site with my first name and last initial (and business name). We\u2019ll pick what to share; nothing is public until we post it.' })]),
      el('label', { class: 'cm-chk', for: 'cm-i-ok' }, [agree, el('span', { text: 'I\u2019ll follow the community guidelines.' })]),
      hp, btn, msg]);
    f.onsubmit = async function (e) {
      e.preventDefault(); msg.className = 'cm-msg';
      if (ta.value.trim().length < 5) { msg.className = 'cm-msg bad'; msg.textContent = 'Tell us a little more (a sentence is fine).'; ta.focus(); return; }
      if (!agree.checked) { msg.className = 'cm-msg bad'; msg.textContent = 'Please tick the guidelines box.'; agree.focus(); return; }
      if (photo.files[0] && photo.files[0].size > 12 * 1024 * 1024) { msg.className = 'cm-msg bad'; msg.textContent = 'That photo is too big (12 MB at most).'; return; }
      var fd = new FormData();
      fd.append('topic', topic.value); fd.append('title', title.value); fd.append('body', ta.value);
      fd.append('mayFeature', feat.checked ? 'true' : 'false'); fd.append('agree', 'true'); fd.append('website', document.getElementById('cm-i-web').value);
      if (photo.files[0]) fd.append('photo', photo.files[0]);
      btn.disabled = true; btn.textContent = 'Sending\u2026';
      try {
        await api('/api/community/ideas', { method: 'POST', body: fd });
        localStorage.setItem('mmm-cm-guidelines', '1');
        f.reset(); count.textContent = '0/' + max; if (localStorage.getItem('mmm-cm-guidelines') === '1') agree.checked = true;
        msg.className = 'cm-msg ok'; msg.textContent = 'Thanks! We got it. You\u2019ll see our reply below when we answer.';
        state.mine = null; loadMine(mineBox);
      } catch (x) { handleAuth(x); msg.className = 'cm-msg bad'; msg.textContent = x.message; }
      btn.disabled = false; btn.textContent = 'Send to Magic Mouse Memories';
    };
    body.appendChild(f);
    body.appendChild(el('h3', { text: 'Your messages' }));
    var mineBox = el('div', { 'aria-live': 'polite' }, [el('p', { class: 'cm-empty', text: 'Loading\u2026' })]);
    body.appendChild(mineBox);
    loadMine(mineBox);
  }
  async function loadMine(box) {
    try { var r = await api('/api/community/mine'); state.mine = r.ideas; }
    catch (e) { handleAuth(e); box.textContent = ''; box.appendChild(el('p', { class: 'cm-msg bad', text: 'Couldn\u2019t load your messages. ' + e.message })); return; }
    box.textContent = '';
    if (!state.mine.length) { box.appendChild(el('p', { class: 'cm-empty', text: 'Nothing sent yet.' })); return; }
    state.mine.forEach(function (i) {
      box.appendChild(el('div', { class: 'cm-mine' }, [el('b', { text: i.topicLabel + (i.title ? ': ' + i.title : '') }), el('span', { style: 'font-size:12px;color:var(--muted)', text: '  ' + ago(i.created) + (i.photo ? ' \u00b7 photo' : '') }),
        el('p', { style: 'margin:4px 0 0;white-space:pre-line', text: i.body }),
        i.reply ? el('div', { class: 'rp' }, [el('b', { text: 'Magic Mouse Memories replied: ' }), el('span', { style: 'white-space:pre-line', text: i.reply })]) : el('p', { style: 'margin:6px 0 0;font-size:13px;color:var(--muted)', text: 'Sent. We haven\u2019t replied yet.' })]));
    });
  }

  /* ---------------- About us: business info + links typed by the seller ---------------- */
  var ABBR = { whatnot: 'W', instagram: 'IG', facebook: 'f', tiktok: 'TT', etsy: 'E', youtube: '\u25B6', pinterest: 'P', x: 'X', threads: '@', web: '\uD83C\uDF10' };
  function viewAbout() {
    body.appendChild(el('h3', { text: 'About Magic Mouse Memories' }));
    if (state.business.about) body.appendChild(el('p', { style: 'white-space:pre-line', text: state.business.about }));
    else body.appendChild(el('p', { text: 'A small family business making unique, theme-park-inspired 3D prints that bring the magic home.' }));
    body.appendChild(el('h3', { text: 'Find us' }));
    if (!state.loaded && !state.failed) { body.appendChild(el('p', { class: 'cm-empty', text: 'Loading\u2026' })); return; }
    if (!state.business.links.length) { body.appendChild(el('p', { class: 'cm-empty', text: 'Our Whatnot, social media and other links will be listed here soon.' })); return; }
    var box = el('div', { class: 'cm-links' });
    state.business.links.forEach(function (l) {
      var host = ''; try { host = new URL(l.url).hostname.replace(/^www\./, ''); } catch (e) {}
      box.appendChild(el('a', { href: l.url, target: '_blank', rel: 'noopener noreferrer' }, [socIcon(l.platform, 34), el('span', {}, [l.label, el('small', { text: host })])]));
    });
    body.appendChild(box);
  }

  /* ---------------- Return policy: written by the seller in Seller admin ---------------- */
  function viewReturns() {
    if (!state.loaded && !state.failed) { body.appendChild(el('p', { class: 'cm-empty', role: 'status', text: 'Loading\u2026' })); return; }
    var b = state.business || {};
    if (b.returnPolicyDraft) body.appendChild(el('p', { class: 'cm-fine', text: 'Draft: we\u2019re still finalizing this policy.' }));
    var text = b.returnPolicy || '';
    if (!text) { body.appendChild(el('p', { class: 'cm-empty', text: 'Our return policy will be posted here soon.' })); return; }
    text.split(/\n\s*\n/).forEach(function (blk) {
      var lines = blk.split('\n'), sec = el('div', { class: 'cm-rp', style: 'margin-top:16px' });
      if (lines.length > 1) { sec.appendChild(el('h3', { text: lines[0] })); lines = lines.slice(1); }
      sec.appendChild(el('p', { style: 'white-space:pre-line;margin-top:4px', text: lines.join('\n') }));
      body.appendChild(sec);
    });
  }

  /* ---------------- Guidelines ---------------- */
  function viewRules() {
    body.appendChild(el('h3', { text: 'Community guidelines' }));
    body.appendChild(el('p', { text: 'This is a place to support each other. Keep it kind, keep it real, and take part.' }));
    body.appendChild(el('ol', { class: 'cm-rules' }, [
      el('li', {}, [el('b', { text: 'Respect each other. ' }), 'Be kind and constructive. No insults, harassment or hateful comments.']),
      el('li', {}, [el('b', { text: 'Support the community. ' }), 'Heart what you love, cheer on other makers, share ideas and give helpful feedback.']),
      el('li', {}, [el('b', { text: 'Not just self-promotion. ' }), 'It\u2019s great to share what you make, but don\u2019t use the community only to advertise. Comments can have one link at most.']),
      el('li', {}, [el('b', { text: 'Joining is the first step, taking part is what counts. ' }), 'Signing up gives you a voice here; being part of the community means contributing to it.']),
      el('li', {}, [el('b', { text: 'Be yourself. ' }), 'Use your real name. Only share photos and ideas that are yours to share.']),
      el('li', {}, [el('b', { text: 'Keep private things private. ' }), 'Don\u2019t post addresses, phone numbers or payment details in comments.'])]));
    body.appendChild(el('p', { style: 'font-size:14px;color:var(--muted)', text: 'We may hide or remove comments that don\u2019t follow these guidelines.' }));
  }

  /* ---------------- data ---------------- */
  function handleAuth(e) {
    if (e && e.status === 401 && token()) { localStorage.removeItem(TOK); state.me = { signedIn: false, name: '' }; setGuest(true); }
  }
  var loading = null;
  function load() { if (!loading) loading = doLoad().finally(function () { loading = null; }); return loading; }
  async function doLoad() {
    state.failed = false;
    try {
      var j;
      try { j = await api('/api/community'); }
      catch (e) { if (e.status === 401 && token()) { localStorage.removeItem(TOK); j = await api('/api/community'); } else throw e; }
      state.posts = j.posts || []; state.business = j.business || state.business; state.me = j.me || state.me; state.limits = j.limits || state.limits;
      state.loaded = true;
      setGuest(!state.me.signedIn);
    } catch (e) { state.failed = true; }
    renderTeaser(); renderFooter();
    if (open && !(body && body.contains(document.activeElement) && document.activeElement.matches('textarea,input,select'))) render();
  }
  function fromHash() {
    var m = /^#post-([A-Za-z0-9_]+)$/.exec(location.hash);
    if (m) { var p = state.posts.find(function (x) { return x.id === m[1]; }); openPanel(p && p.kind === 'showcase' ? 'showcase' : 'coming', m[1]); return; }
    var t = /^#community-(menu|join|vision|how|coming|showcase|share|about|rules|returns|vote|hub)$/.exec(location.hash);
    if (t) openPanel(t[1]);
    else if (/^#(member-)?hub$/.test(location.hash)) openPanel('hub');
  }
  hooks();
  load().then(fromHash);
  window.addEventListener('hashchange', fromHash);
  window.MMMCommunity = { open: openPanel, reload: load };
})();
