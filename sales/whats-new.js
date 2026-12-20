/* whats-new v1 + home-top v1 + wallet-box v2 (no cats in the greeting; wallet box shows money then points; Claim reward button). The members' front page.
   - A member who is fully set up (email confirmed, Home Screen app opened, alerts on) no longer sees the welcome
     and sign-up style cards. The top of Home becomes "What's new for you": a greeting with the wallet balance, the
     newest items (marked New when the member hasn't seen them), tiles for Preorders, Ready to buy, Closet finds,
     News, Coming up and Points, and "New for members" cards for features as they are turned on.
     Every card opens its own area, so nobody has to dig through the Menu.
   - A member who is not set up yet sees "Finish setting up" first, with a button for each step still missing.
   - Guests are not touched: the page keeps its Join / Sign in flow.
   It only reads (GET). It sends nothing, and it changes no order, payment or wallet. */
(function () {
  'use strict';
  var main = document.getElementById('shop');
  if (!main) return;
  var TOK = 'mmm-wallet-token', LS = window.localStorage;
  function g(k) { try { return LS.getItem(k); } catch (e) { return null; } }
  function s(k, v) { try { LS.setItem(k, v); } catch (e) {} }
  function tok() { return g(TOK); }
  var preview = !!window.MMMMemberView;

  /* Features that are turned on for members. Add a line here when something new goes live; it shows as
     "New" on members' front page for 21 days, or until the member opens it. need() hides it while it's off. */
  var FEATURES = [
    { key: 'pay-code', on: '2026-12-18', icon: '\uD83D\uDD10', title: 'Pay with an email code',
      text: 'Buy now, preorders and Add funds now email you a 6-digit code to approve.', go: 'wallet' },
    { key: 'invite', on: '2026-12-18', icon: '\uD83D\uDC8C', title: 'Invite a friend',
      text: 'Joining is invite-only. Send a friend their own invite from your account.', go: 'invite' },
    { key: 'points', on: '2026-12-14', icon: '\u2B50', title: 'Earn points',
      text: 'Points for orders and invites, saved on your account.', go: 'points', need: 'points' },
    { key: 'vote', on: '2026-12-14', icon: '\uD83D\uDDF3\uFE0F', title: 'Vote on what\u2019s next',
      text: 'Help pick what we make next.', go: 'vote', need: 'votes' },
    { key: 'giveaway', on: '2026-12-14', icon: '\uD83C\uDF81', title: 'Giveaways',
      text: 'Enter the members\u2019 giveaway.', go: 'giveaways', need: 'giveaways' }
  ];

  // Seen items, read before the page marks today's items as seen, so "New" means new since the last visit.
  var seen = null;
  try { seen = JSON.parse(g('mmm-seen') || 'null'); } catch (e) {}
  var seenFeat = {};
  try { seenFeat = JSON.parse(g('mmm-wn-feat') || '{}') || {}; } catch (e) {}

  var css = document.createElement('style');
  css.textContent = [
    'body.wn-full .welcome,body.wn-full #a2hs,body.wn-full #notify-card,body.wn-setup #a2hs,body.wn-setup #notify-card{display:none!important}',
    'body.mmm-member:not([data-pg=home]) #wn{display:none!important}',
    '#wn{margin-bottom:22px;color:#3b2f63}',
    '#wn .wn-hi{border-radius:24px;padding:16px 16px 14px;background:linear-gradient(135deg,#d9cdf3,#f6dcea 60%,#d6f5e7);box-shadow:0 8px 22px rgba(119,89,196,.16);display:flex;align-items:center;gap:12px}',
    '#wn .wn-hello{flex:1;min-width:0}#wn .wn-side{margin-left:auto;flex:none;display:flex;flex-direction:column;align-items:stretch;gap:7px}',
    '#wn .wn-claim{display:inline-flex;align-items:center;justify-content:center;gap:5px;border:0;border-radius:12px;padding:8px 10px;background:linear-gradient(135deg,#7b5cff,#d63384);color:#fff;font:800 13.5px var(--sans);cursor:pointer;white-space:nowrap;box-shadow:0 4px 12px rgba(214,51,132,.28)}#wn .wn-claim i{font-style:normal;font:800 11px var(--sans);background:#fff;color:#d63384;border-radius:999px;padding:1px 6px}',
    '#wn .wn-hi h2{font-size:20px;margin:0;color:#3b2f63;line-height:1.2}#wn .wn-hi p{margin:2px 0 0;font-size:14px;color:#5a4f80}',
    '#wn .wn-side{position:relative}#wn .wb2{position:relative;text-align:center;min-width:104px;padding:8px 12px 9px}#wn .wb2 .wb2-lbl{display:block;padding-right:12px;font:800 11px var(--sans);letter-spacing:.08em;text-transform:uppercase;color:#7759c4;margin-bottom:4px}#wn .wb2 .wn-money{font:800 19px var(--sans)}#wn .wb2 .wb2-pts{display:block;margin-top:6px;padding-top:6px;border-top:1px solid #eee6f9;font:800 19px var(--sans);color:#4f3a9a;font-variant-numeric:tabular-nums}',
    '#wn .wb2-dot{position:absolute;top:-11px;right:-11px;z-index:2;min-width:24px;height:24px;border:0;border-radius:999px;background:#e0245e;color:#fff;font:800 11.5px/24px var(--sans);padding:0 6px;box-shadow:0 0 0 2px #fff;cursor:pointer}#wn .wb2-dot.gift{background:#fff;color:#d63384;box-shadow:0 0 0 2px #d63384;font-size:12px;animation:wb2p 1.6s ease-in-out infinite}@keyframes wb2p{50%{transform:scale(1.15)}}@media (prefers-reduced-motion:reduce){#wn .wb2-dot.gift{animation:none}}',
    '#wn .wn-cpill{display:inline-flex;align-items:center;gap:4px;margin-top:8px;border:0;border-radius:999px;padding:4px 11px;background:linear-gradient(135deg,#7b5cff,#d63384);color:#fff;font:800 12.5px var(--sans);cursor:pointer;box-shadow:0 2px 8px rgba(214,51,132,.25)}',
    '#wn .wn-bal{margin-left:auto;flex:none;text-align:right;text-decoration:none;background:#fff;border:1px solid #d8cbf2;border-radius:14px;padding:7px 11px;color:#4f3a9a;font:700 15px var(--sans);line-height:1.15}#wn .wn-bal small{display:block;font:600 11.5px var(--sans);color:#7a6fa3}#wn .wn-side .wn-bal{margin-left:0}#wn .wn-bal .wn-money{display:block;font:800 17px var(--sans)}#wn .wn-bal .wn-pts{display:block;margin-top:5px;padding-top:5px;border-top:1px solid #eee6f9;font:700 13.5px var(--sans);color:#4f3a9a}',
    '#wn h3{font-size:17px;margin:18px 2px 8px;color:#3b2f63;display:flex;align-items:baseline;gap:8px}#wn h3 .wn-ct{font:700 12.5px var(--sans);color:#fff;background:#d63384;border-radius:999px;padding:2px 8px}#wn h3 .wn-ok{font:600 13px var(--sans);color:#7a6fa3}',
    '#wn .wn-strip{display:flex;gap:10px;overflow-x:auto;scroll-snap-type:x mandatory;padding:2px 2px 6px;margin:0 -2px;-webkit-overflow-scrolling:touch}',
    '#wn .wn-it{flex:0 0 140px;scroll-snap-align:start;background:#fff;border:1px solid #e3d9f5;border-radius:16px;overflow:hidden;text-align:left;padding:0;cursor:pointer;color:#3b2f63;font:inherit;position:relative}',
    '#wn .wn-it .im{aspect-ratio:1;background:#efe8fb center/cover}#wn .wn-it .t{font:700 13.5px/1.25 var(--sans);padding:7px 9px 0;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;min-height:34px}',
    '#wn .wn-it .p{font:600 13px var(--sans);color:#7a6fa3;padding:2px 9px 9px}#wn .wn-tag{position:absolute;top:7px;left:7px;font:800 11px var(--sans);letter-spacing:.02em;border-radius:999px;padding:3px 8px;color:#fff;background:#7b5cff}#wn .wn-tag.new{background:#d63384}',
    '#wn .wn-grid{display:grid;grid-template-columns:1fr 1fr;gap:10px}@media(min-width:560px){#wn .wn-grid{grid-template-columns:1fr 1fr 1fr}}',
    '#wn .wn-tile{display:flex;flex-direction:column;align-items:flex-start;gap:3px;text-align:left;background:#fff;border:1px solid #e3d9f5;border-radius:16px;padding:12px;cursor:pointer;color:#3b2f63;font:inherit;text-decoration:none;min-height:96px;position:relative}',
    '#wn .wn-tile .ic{font-size:22px;line-height:1}#wn .wn-tile b{font:800 15px var(--sans)}#wn .wn-tile span{font-size:13px;color:#6b6190;line-height:1.3}#wn .wn-tile .nb{position:absolute;top:9px;right:9px;font:800 11px var(--sans);color:#fff;background:#d63384;border-radius:999px;padding:2px 7px}',
    '#wn .wn-tile.dim{opacity:.72}',
    '#wn .wn-feat{display:flex;align-items:center;gap:12px;width:100%;text-align:left;background:#fff;border:1px solid #e3d9f5;border-radius:16px;padding:12px;margin-bottom:8px;cursor:pointer;color:#3b2f63;font:inherit}',
    '#wn .wn-feat .ic{font-size:24px;flex:none}#wn .wn-feat b{display:block;font:800 15px var(--sans)}#wn .wn-feat span{font-size:13.5px;color:#6b6190}#wn .wn-feat .go{margin-left:auto;flex:none;font:700 13px var(--sans);color:#4f3a9a}#wn .wn-feat em{font:800 11px var(--sans);font-style:normal;color:#fff;background:#d63384;border-radius:999px;padding:2px 7px;margin-left:6px;vertical-align:2px}',
    '#wn .wn-setup{background:#fff;border:1px solid #d8cbf2;border-radius:22px;padding:16px;box-shadow:0 8px 22px rgba(119,89,196,.12)}',
    '#wn .wn-setup h2{font-size:20px;margin:0 0 4px;color:#3b2f63}#wn .wn-setup>p{margin:0 0 12px;font-size:14.5px;color:#5a4f80}',
    '#wn .wn-bar{height:8px;border-radius:99px;background:#efe8fb;overflow:hidden;margin:0 0 12px}#wn .wn-bar i{display:block;height:100%;background:linear-gradient(90deg,#7b5cff,#d63384);border-radius:99px}',
    '#wn .wn-step{display:flex;align-items:center;gap:10px;padding:10px 0;border-top:1px solid #f0eaf9}#wn .wn-step .ck{flex:none;width:26px;height:26px;border-radius:50%;display:grid;place-items:center;font:800 13px var(--sans);background:#efe8fb;color:#4f3a9a}',
    '#wn .wn-step,#wn .wn-step.done{background:none;border-left:0;border-right:0;border-bottom:0;border-radius:0;margin:0}#wn .wn-step.done .ck{background:#2fbf71;color:#fff}#wn .wn-step .tx{flex:1;min-width:0}#wn .wn-step .tx b{display:block;font:700 15px var(--sans)}#wn .wn-step .tx span{font-size:13px;color:#6b6190}#wn .wn-step.done .tx b{color:#6b6190}',
    '#wn .wn-step .btn{flex:none;width:auto;margin:0}#wn .wn-later{margin:12px 0 0;font-size:13.5px;color:#6b6190}',
    /* Still setting up: the page is only the Finish setting up card. No welcome section, shop, cats or footer,
       and the top bar keeps only its label (no Back, Wallet or Menu). Pop-up steps (email, alerts) still open. */
    'html body.wn-setup #shop>:not(#wn),html body.wn-setup>footer,html body.wn-setup .ph-peek,html body.wn-setup .ph-head,html body.wn-setup .ph-pop,html body.wn-setup .mc-pk,html body.wn-setup .mc-pw,html body.wn-setup .mmm-cats-open,html body.wn-setup #cm-panel{display:none!important}',
    'html body.wn-setup.mmm-member #wn{display:block!important}',
    'html body.wn-setup.mmm-member header[data-tb] #hdr-wallet,html body.wn-setup.mmm-member header[data-tb] #hdr-wallet.tb-on,html body.wn-setup header[data-tb] #cm-open,html body.wn-setup header[data-tb] .cm-hbtn,html body.wn-setup header[data-tb] #tb-back,html body.wn-setup #pg-bar{display:none!important}'
  ].join('');
  document.head.appendChild(css);

  function el(tag, a, kids) {
    var e = document.createElement(tag);
    for (var k in (a || {})) {
      if (k === 'text') e.textContent = a[k];
      else if (k === 'on') e.addEventListener('click', a[k]);
      else e.setAttribute(k, a[k]);
    }
    (kids || []).forEach(function (c) { if (c) e.appendChild(typeof c === 'string' ? document.createTextNode(c) : c); });
    return e;
  }
  function get(path, auth) {
    var h = {};
    if (auth && tok()) h.Authorization = 'Bearer ' + tok();
    return fetch(path, { headers: h, cache: 'no-store' }).then(function (r) { return r.ok ? r.json() : null; }).catch(function () { return null; });
  }
  function money(c) { return '$' + (Math.round(c) / 100).toFixed(2); }
  function day(iso) {
    var d = new Date(String(iso).length <= 10 ? iso + 'T12:00:00' : iso);
    return isNaN(d) ? '' : d.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' });
  }
  function isMember() { return !!tok(); }

  // Where each card goes.
  function go(where, arg) {
    var P = window.MMMPages;
    if (where === 'item') {
      if (P) P.go('items', 'all');
      setTimeout(function () {
        var c = document.getElementById('item-' + arg);
        if (c) { c.scrollIntoView({ block: 'start' }); try { history.replaceState(history.state, '', '#item-' + arg); } catch (e) {} }
      }, 350);
      return;
    }
    if (where === 'preorder' || where === 'regular' || where === 'clearance') { if (P) P.shop(where); return; }
    if (where === 'news') {
      if (window.MMMSetCat) window.MMMSetCat('news');
      var b = document.getElementById('browse'); if (b) b.scrollIntoView({ behavior: 'smooth', block: 'start' });
      return;
    }
    if (where === 'shows' && window.MMMShows) return window.MMMShows.open();
    if (where === 'giveaways' && window.MMMGiveaways) return window.MMMGiveaways.open();
    if ((where === 'coming' || where === 'vote') && window.MMMCommunity) return window.MMMCommunity.open(where, arg);
    if (where === 'wallet') { location.href = 'wallet.html'; return; }
    if (where === 'invite') { location.href = 'wallet.html#rewards'; return; }
    if (where === 'points') { location.href = 'wallet.html#rewards'; return; }
  }

  var box = el('div', { id: 'wn', 'aria-live': 'polite' });
  box.hidden = true;
  var anchor = main.querySelector('.welcome');
  main.insertBefore(box, anchor || main.firstChild);

  // Remember the last state so the right page shows on open, without the old cards flashing first.
  function mode(m) {
    document.body.classList.toggle('wn-full', m === 'full');
    document.body.classList.toggle('wn-setup', m === 'setup');
    if (m) s('mmm-wn-mode', m);
    if (m === 'setup') { try { window.scrollTo(0, 0); } catch (e) {} }
    if (window.MMMTopbar) window.MMMTopbar.update();
  }
  if (isMember()) mode(preview ? 'full' : g('mmm-wn-mode'));
  // While the board loads, hold its place so the top of the page isn't empty.
  if (document.body.classList.contains('wn-full')) {
    box.appendChild(el('div', { class: 'wn-hi' }, [el('div', {}, [el('h2', { text: 'Welcome back' }), el('p', { text: 'Getting what\u2019s new\u2026' })])]));
    box.hidden = false;
  }

  /* ---------- Not set up yet ---------- */
  var STEP_UI = {
    emailConfirmed: { t: 'Confirm your email', d: 'So we can send your receipts and payment codes.', b: 'Confirm', act: function () { window.MMMSetup && window.MMMSetup.email(); } },
    appOpened: { t: 'Add the app to your Home Screen', d: 'Open the shop from its own icon, like an app.', b: 'Show me how', act: function () { location.href = 'install.html'; } },
    phoneLinked: { t: 'Turn on alerts', d: 'Get a note on your phone when something new drops.', b: 'Turn on', act: function () { window.MMMSetup && window.MMMSetup.alerts(); } }
  };
  function drawSetup(st) {
    var steps = (st.steps || []).filter(function (x) { return STEP_UI[x.key]; });
    var done = steps.filter(function (x) { return x.done; }).length;
    var card = el('div', { class: 'wn-setup' }, [
      el('h2', { text: 'Finish setting up' }),
      el('p', { text: done + ' of ' + steps.length + ' done.' }),
      el('div', { class: 'wn-bar' }, [el('i', { style: 'width:' + Math.round(100 * done / Math.max(1, steps.length)) + '%' })])
    ]);
    steps.forEach(function (x, i) {
      var u = STEP_UI[x.key];
      if (x.key === 'appOpened' && !x.done && (navigator.standalone || matchMedia('(display-mode: standalone)').matches)) {
        u = Object.assign({}, u, { b: '' , d: 'You\u2019re in the app now. This ticks off in a moment.' });
      }
      card.appendChild(el('div', { class: 'wn-step' + (x.done ? ' done' : '') }, [
        el('span', { class: 'ck', text: x.done ? '\u2713' : String(i + 1) }),
        el('div', { class: 'tx' }, [el('b', { text: u.t }), el('span', { text: x.done ? 'Done' : u.d })]),
        (!x.done && u.b) ? el('button', { class: 'btn sm', type: 'button', text: u.b, on: u.act }) : null
      ]));
    });
    card.appendChild(el('p', { class: 'wn-later', text: 'When all ' + steps.length + ' are done, this page opens your shop.' }));
    box.textContent = ''; box.appendChild(card); box.hidden = false;
  }

  /* ---------- Fully set up: What's new for you ---------- */
  function drawBoard(d) {
    lastBoard = d;
    var items = d.items, me = d.me || {};
    box.textContent = '';
    var name = (me.firstName || me.first_name || (me.name || '').split(' ')[0] || '').trim();
    // home-top v1: no cats here. The greeting sits at the top, the wallet box shows money, then points under it,
    // and a "Claim reward" button sits right beside it while a reward is waiting to be claimed.
    var hi = el('div', { class: 'wn-hi' }, [
      el('div', { class: 'wn-hello' }, [el('h2', { text: name ? 'Welcome back, ' + name : 'Welcome back' }), el('p', { text: 'Here\u2019s what is new for you.' })])
    ]);
    // wallet-box v2: the box is labelled Wallet, money on top, points under it with the word under the number. It never
    // grows: a waiting reward shows as a bow on the box's corner and a small "Claim" pill under the greeting; new points
    // show as a red "+N" on the corner. Tapping the corner, or the pill, opens the reward screen.
    var seenPts = parseInt(g('mmm-pts-seen'), 10);
    if (d.points != null && (isNaN(seenPts) || d.points < seenPts)) { s('mmm-pts-seen', String(d.points)); seenPts = d.points; }
    var newPts = d.points != null && !isNaN(seenPts) && d.points > seenPts ? d.points - seenPts : 0;
    if (d.unclaimed > 0) hi.firstChild.appendChild(el('button', { class: 'wn-cpill', type: 'button', on: claim, 'aria-label': d.unclaimed > 1 ? 'Claim your ' + d.unclaimed + ' rewards' : 'Claim your reward' }, [
      el('span', { 'aria-hidden': 'true', text: '\uD83C\uDF80' }), d.unclaimed > 1 ? 'Claim (' + d.unclaimed + ')' : 'Claim'
    ]));
    if (d.balance != null || d.points != null) {
      var side = el('div', { class: 'wn-side' });
      side.appendChild(el('a', { class: 'wn-bal wb2', href: 'wallet.html' }, [
        el('span', { class: 'wb2-lbl', text: 'Wallet' }),
        d.balance != null ? el('span', { class: 'wn-money', text: money(d.balance) }) : null,
        d.balance != null ? el('small', { text: 'ready to spend' }) : null,
        d.points != null ? el('span', { class: 'wb2-pts', text: Number(d.points).toLocaleString() }) : null,
        d.points != null ? el('small', { text: d.points === 1 ? 'point' : 'points' }) : null
      ]));
      if (d.unclaimed > 0) side.appendChild(el('button', { class: 'wb2-dot gift', type: 'button', on: claim, 'aria-label': 'You have a reward to claim', text: '\uD83C\uDF80' }));
      else if (newPts) side.appendChild(el('button', { class: 'wb2-dot', type: 'button', 'aria-label': newPts + ' new points', text: '+' + newPts,
        on: function () { s('mmm-pts-seen', String(d.points)); location.href = 'wallet.html#rewards'; } }));
      hi.appendChild(side);
    }
    box.appendChild(hi);

    // Newest items
    var shopItems = items.filter(function (i) { return i.type !== 'news'; });
    var fresh = seen ? shopItems.filter(function (i) { return seen.indexOf(i.id) < 0; }) : [];
    var list = (fresh.length ? fresh : shopItems).slice().sort(function (a, b) { return String(b.posted || '').localeCompare(String(a.posted || '')); }).slice(0, 12);
    var h = el('h3', {}, [fresh.length ? 'New since your last visit' : 'Latest in the shop',
      fresh.length ? el('span', { class: 'wn-ct', text: String(fresh.length) }) : el('span', { class: 'wn-ok', text: 'You\u2019re all caught up' })]);
    box.appendChild(h);
    var strip = el('div', { class: 'wn-strip' });
    list.forEach(function (i) {
      var isNew = fresh.indexOf(i) >= 0;
      var tag = isNew ? 'New' : i.type === 'preorder' ? 'Preorder' : i.type === 'clearance' ? 'Closet find' : '';
      var im0 = i.images && i.images[0], pic = (im0 && (im0.url || im0)) || i.image || '';
      if (typeof pic !== 'string') pic = '';
      strip.appendChild(el('button', { class: 'wn-it', type: 'button', 'aria-label': i.title, on: function () { go('item', i.id); } }, [
        el('div', { class: 'im', style: pic ? 'background-image:url("' + String(pic).replace(/"/g, '') + '")' : '' }),
        tag ? el('span', { class: 'wn-tag' + (isNew ? ' new' : ''), text: tag }) : null,
        el('div', { class: 't', text: i.title || '' }),
        el('div', { class: 'p', text: i.priceCents != null ? money(i.priceCents) : (i.price || '') })
      ]));
    });
    box.appendChild(strip);

    // Tiles
    function count(t) { return shopItems.filter(function (i) { return i.type === t; }); }
    function newIn(arr) { return arr.filter(function (i) { return fresh.indexOf(i) >= 0; }).length; }
    var pre = count('preorder'), reg = count('regular'), clo = count('clearance');
    var closing = pre.map(function (i) { return i.closes || ''; }).filter(Boolean).sort()[0];
    var news = items.filter(function (i) { return i.type === 'news'; }).sort(function (a, b) { return String(b.posted || '').localeCompare(String(a.posted || '')); })[0];
    var tiles = [];
    function tile(ic, title, line, where, nNew, arg, dim) {
      tiles.push(el('button', { class: 'wn-tile' + (dim ? ' dim' : ''), type: 'button', on: function () { go(where, arg); } }, [
        el('span', { class: 'ic', 'aria-hidden': 'true', text: ic }), el('b', { text: title }), el('span', { text: line }),
        nNew ? el('i', { class: 'nb', text: nNew + ' new' }) : null
      ]));
    }
    tile('\uD83D\uDCC5', 'Preorders', pre.length ? pre.length + ' open' + (closing ? ' \u00B7 next closes ' + day(closing) : '') : 'None open right now', 'preorder', newIn(pre), null, !pre.length);
    tile('\uD83D\uDECD\uFE0F', 'Ready to buy', reg.length + ' items', 'regular', newIn(reg));
    tile('\uD83D\uDC5A', 'Closet finds', clo.length ? clo.length + ' one-offs' : 'Nothing right now', 'clearance', newIn(clo), null, !clo.length);
    if (news) tile('\uD83D\uDCF0', 'News', news.title, 'news');
    var show = (d.shows || []).filter(function (x) { return String(x.endDate || x.startDate || '') >= new Date().toISOString().slice(0, 10); })[0];
    var plans = (d.posts || []).filter(function (p) { return p.kind === 'item' || p.kind === 'plan'; });
    if (show) tile('\uD83C\uDFAA', 'Coming up', String(show.title || show.name || '').split(':')[0] + ' \u00B7 ' + day(show.startDate), 'shows');
    if (plans.length) tile('\u2728', 'What\u2019s coming', plans[0].title + (plans.length > 1 ? ' + ' + (plans.length - 1) + ' more' : ''), 'coming');
    if (d.points != null) tile('\u2B50', 'Your points', d.points + ' points', 'points');
    box.appendChild(el('h3', { text: 'Jump right in' }));
    box.appendChild(el('div', { class: 'wn-grid' }, tiles));

    // New for members (features turned on recently)
    var now = Date.now(), have = { points: d.points != null, votes: d.votes > 0, giveaways: d.giveaways > 0 };
    var feats = FEATURES.filter(function (f) {
      if (f.need && !have[f.need]) return false;
      if (seenFeat[f.key]) return false;
      return now - new Date(f.on + 'T00:00:00').getTime() < 21 * 864e5;
    });
    if (feats.length) {
      box.appendChild(el('h3', { text: 'New for members' }));
      feats.forEach(function (f) {
        box.appendChild(el('button', { class: 'wn-feat', type: 'button', on: function () { seenFeat[f.key] = 1; s('mmm-wn-feat', JSON.stringify(seenFeat)); go(f.go); } }, [
          el('span', { class: 'ic', 'aria-hidden': 'true', text: f.icon }),
          el('div', {}, [el('b', {}, [f.title, el('em', { text: 'New' })]), el('span', { text: f.text })]),
          el('span', { class: 'go', 'aria-hidden': 'true', text: 'Open \u203A' })
        ]));
      });
    }
    box.hidden = false;
  }

  // home-top v1: "Claim reward" opens the rewards area when there is one, else each waiting reward's claim screen.
  // It sends nothing itself: the claim is the member's own "Yay, thank you!" tap on that screen.
  var lastBoard = null, claimWatch = null;
  function claim() {
    if (window.MMMRewardsArea && window.MMMRewardsArea.open) window.MMMRewardsArea.open();
    else if (window.MMMBonus) {
      get('/api/bonus', true).then(function (j) {
        var waiting = ((j && j.awards) || []).filter(function (a) { return a.status ? a.status === 'waiting' : (!a.seen && !a.claimed); });
        if (waiting.length > 1 && window.MMMBonus.open) { window.MMMBonus.open(); return; }
        if (!waiting.length) { if (window.MMMBonus.open) window.MMMBonus.open(); return; }
        waiting.slice().reverse().forEach(function (a) { window.MMMBonus.show(a); });
      });
    } else { location.href = 'wallet.html#rewards'; return; }
    // Refresh the wallet box and the button once the reward is claimed.
    clearInterval(claimWatch);
    var n = 0;
    claimWatch = setInterval(function () {
      if (++n > 40) { clearInterval(claimWatch); return; }
      Promise.all([get('/api/bonus', true), get('/api/rewards', true), get('/api/wallet', true)]).then(function (r) {
        if (!lastBoard || !r[0]) return;
        var left = r[0].unseen || 0;
        if (left !== lastBoard.unclaimed || (r[1] && r[1].points != null && r[1].points !== lastBoard.points)) {
          lastBoard.unclaimed = left;
          if (r[1] && r[1].points != null) { lastBoard.points = r[1].points; s('mmm-pts-seen', String(r[1].points)); }
          if (r[2] && r[2].availableCents != null && !preview) lastBoard.balance = r[2].availableCents;
          drawBoard(lastBoard);
          if (!left) clearInterval(claimWatch);
        }
      });
    }, 3000);
  }

  // A "Yay, thank you!" tap anywhere (the popup that opens by itself, too) refreshes the box and the button.
  document.addEventListener('click', function (e) {
    var t = e.target && e.target.closest && e.target.closest('.bn-go');
    if (!t || !lastBoard) return;
    setTimeout(function () {
      Promise.all([get('/api/bonus', true), get('/api/rewards', true)]).then(function (r) {
        if (!lastBoard || !r[0]) return;
        lastBoard.unclaimed = r[0].unseen || 0;
        if (r[1] && r[1].points != null) { lastBoard.points = r[1].points; s('mmm-pts-seen', String(r[1].points)); }
        drawBoard(lastBoard);
      });
    }, 1500);
  }, true);

  function load() {
    if (!isMember()) { box.hidden = true; mode(null); document.body.classList.remove('wn-full', 'wn-setup'); return; }
    var setupP = preview ? Promise.resolve({ fullySetUp: true }) : get('/api/me/setup', true);
    setupP.then(function (st) {
      if (!st) { box.hidden = true; mode(null); document.body.classList.remove('wn-full', 'wn-setup'); return; }
      if (!st.fullySetUp) { mode('setup'); drawSetup(st); watch(); return; }
      mode('full');
      Promise.all([
        get('/api/catalog', true), get('items.json'), get('/api/wallet', true), get('/api/shows'), get('/api/community', true),
        get('/api/rewards', true), get('/api/votes', true), get('/api/giveaways', true),
        preview ? Promise.resolve(null) : get('/api/bonus', true)
      ]).then(function (r) { try { board(r); } catch (e) { if (window.console) console.error('whats-new', e); } });
    });
  }
  function board(r) {
      {
        var cat = (r[0] && r[0].items) || [], base = Array.isArray(r[1]) ? r[1] : ((r[1] && r[1].items) || []);
        var ids = {}; cat.forEach(function (i) { ids[i.id] = 1; });
        var items = cat.concat(base.filter(function (i) { return !ids[i.id]; }));
        var me = r[2] || {}, rw = r[5];
        var bal = me.availableCents != null ? me.availableCents : null;
        drawBoard({
          items: items, me: me.customer || me, balance: preview ? null : bal,
          shows: (r[3] && r[3].shows) || [], posts: (r[4] && r[4].posts) || [],
          points: rw && rw.points != null ? rw.points : null,
          votes: r[6] ? ((r[6].open || r[6].votes || []).length || 0) : 0,
          giveaways: r[7] ? ((r[7].giveaways || []).length || 0) : 0,
          unclaimed: r[8] && r[8].unseen ? r[8].unseen : 0, awards: (r[8] && r[8].awards) || []
        });
      }
  }

  // While steps are missing, check again when the member comes back from a step (email link, Home Screen, alerts).
  var watching = false;
  function watch() {
    if (watching) return; watching = true;
    var n = 0, t = setInterval(function () {
      if (++n > 24 || !document.body.classList.contains('wn-setup')) { clearInterval(t); watching = false; return; }
      if (!document.hidden) load();
    }, 5000);
  }
  document.addEventListener('visibilitychange', function () { if (!document.hidden && isMember()) load(); });
  window.addEventListener('storage', function (e) { if (e.key === TOK) load(); });
  /* reward-check v1 (TEST COPY): each time the alerts are checked (every 90 seconds while the app is open, and when it is
     opened again) also check for a reward waiting to be claimed. Only when that number changes is the board redrawn,
     so a new reward shows up on Home ("You have a reward to claim", the bow on Points & badges) without reopening. */
  var rwBusy = false;
  window.addEventListener('mmm-attention', function () {
    if (rwBusy || preview || !lastBoard || !isMember() || document.hidden) return;
    rwBusy = true;
    get('/api/bonus', true).then(function (j) {
      rwBusy = false;
      if (!j || !lastBoard) return;
      var left = j.unseen || 0;
      if (left !== (lastBoard.unclaimed || 0)) { lastBoard.unclaimed = left; lastBoard.awards = j.awards || lastBoard.awards; drawBoard(lastBoard); }
    }, function () { rwBusy = false; });
  });
  window.MMMWhatsNew = { reload: load, _seen: function () { return seen ? seen.length : null; } };
  load();
})();
