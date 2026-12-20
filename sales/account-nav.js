/* account-nav v1 + home-top v1 + seen-updates v1 (Updates tab: new ones on top, seen ones in their own card where they can be opened or deleted) (Rewards tab: points, how points work, referral code): a menu bar for the member account (wallet.html). One short page per tab instead of
   everything on one screen: Wallet, Add funds, Orders, Updates, Profile, Sign-in. Paw badges show what
   needs a look (from attention.js). Works with cards other scripts add later (custom requests, bank check). */
(function () {
  var acct = document.getElementById('acct');
  if (!acct || document.getElementById('an-bar')) return;
  var TABS = [
    ['wallet', 'Wallet', '\uD83D\uDC5B'], ['add', 'Add funds', '\u2795'], ['orders', 'Orders', '\uD83E\uDDF5'],
    ['rewards', 'Rewards', '\u2B50'], ['updates', 'Updates', '\uD83D\uDD14'], ['profile', 'Profile', '\uD83D\uDE42'], ['signin', 'Sign-in', '\uD83D\uDD12']
  ];
  var lastItems = [];
  var NAMES = TABS.map(function (t) { return t[0]; });
  var ALIAS = { sec: 'signin', security: 'signin', faceid: 'signin', funds: 'add', 'add-funds': 'add', requests: 'orders', 'my-orders': 'orders', activity: 'wallet', credit: 'wallet', alerts: 'updates', news: 'updates', points: 'rewards', invite: 'rewards', referral: 'rewards', bonus: 'rewards' };
  var CAT = '<span class="an-cat"><svg viewBox="0 0 64 56" aria-hidden="true"><path d="M14 48c-9-1-11-12-4-17" fill="none" stroke="#c7b3ea" stroke-width="4" stroke-linecap="round"/><path d="M16 54c0-15 7-25 18-25s18 10 18 25z" fill="#c7b3ea"/><path d="M21 33l2-15 8 9h6l8-9 2 15z" fill="#c7b3ea"/><path d="M27 37q2-2 4 0M37 37q2-2 4 0" fill="none" stroke="#6a5a92" stroke-width="1.8" stroke-linecap="round"/><path d="M32 41l2 1.5 2-1.5" fill="none" stroke="#e46aa6" stroke-width="1.6" stroke-linecap="round"/></svg></span>';

  var css = document.createElement('style');
  css.textContent = [
    '.an-bar{position:sticky;z-index:4;margin:0 -16px 14px;padding:8px 6px;background:rgba(251,247,253,.94);backdrop-filter:blur(10px);-webkit-backdrop-filter:blur(10px);border-bottom:1px solid #eadff6;display:grid;grid-template-columns:repeat(7,minmax(0,1fr));gap:2px}',
    '.an-tab{position:relative;display:flex;flex-direction:column;align-items:center;gap:2px;min-height:54px;padding:6px 2px 5px;border:0;border-radius:14px;background:transparent;color:#6a5a92;font:600 11px/1.1 var(--sans,-apple-system,sans-serif);text-align:center;min-width:0;cursor:pointer;-webkit-tap-highlight-color:transparent}',
    '.an-tab .ic{font-size:20px;line-height:24px}',
    '.an-tab[aria-selected=true]{background:linear-gradient(135deg,#efe6fb,#fbe4ef);color:#3b2f63;box-shadow:inset 0 0 0 1px #dccbf3}',
    '.an-tab[aria-selected=true]::after{content:"";position:absolute;bottom:3px;width:5px;height:5px;border-radius:50%;background:#c04f9b}',
    '.an-tab .lb{display:block;max-width:100%;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
    '.an-tab .mmm-badge{position:absolute;top:0;left:calc(50% + 4px)}',
    '.an-tab:focus-visible{outline:2px solid #8f6cc9;outline-offset:1px}',
    '#acct[data-an-cur] > [data-an]{display:none}',
    '#acct[data-an-cur] > [data-an="all"]{display:block}',
    '#acct[data-an-cur] > [hidden]{display:none!important}',
    NAMES.map(function (n) { return '#acct[data-an-cur="' + n + '"] > [data-an="' + n + '"]'; }).join(',') + '{display:block}',
    '.an-head{display:flex;align-items:center;gap:8px;margin:2px 2px 10px;color:#3b2f63;font:700 19px/1.2 var(--sans,sans-serif)}',
    '.an-head::before{content:"";width:16px;height:16px;opacity:.55;background:url("data:image/svg+xml,%3Csvg xmlns=\'http://www.w3.org/2000/svg\' viewBox=\'0 0 24 24\' fill=\'%23b48ad8\'%3E%3Cellipse cx=\'5\' cy=\'10\' rx=\'2.3\' ry=\'3\'/%3E%3Cellipse cx=\'9.5\' cy=\'5.5\' rx=\'2.3\' ry=\'3\'/%3E%3Cellipse cx=\'14.5\' cy=\'5.5\' rx=\'2.3\' ry=\'3\'/%3E%3Cellipse cx=\'19\' cy=\'10\' rx=\'2.3\' ry=\'3\'/%3E%3Cpath d=\'M12 11c3.6 0 6.5 3.6 6.5 6.6 0 2.4-2 3.4-3.6 3.4-1.3 0-1.9-.7-2.9-.7s-1.6.7-2.9.7c-1.6 0-3.6-1-3.6-3.4C5.5 14.6 8.4 11 12 11z\'/%3E%3C/svg%3E") center/contain no-repeat}',
    '.an-list{list-style:none;margin:0;padding:0}',
    '.an-list li{border-top:1px solid #eee5f7}.an-list li:first-child{border-top:0}',
    '.an-list a{display:flex;align-items:center;gap:10px;padding:12px 2px;color:#3b2f63;text-decoration:none;font-size:15px;line-height:1.35}',
    '.an-list a .k{flex:none;width:30px;height:30px;border-radius:50%;display:grid;place-items:center;background:#f3ecfc;font-size:15px}',
    '.an-list a .t{flex:1;min-width:0}.an-list a .go{color:#a497c4;font-size:20px}',
    '.an-empty .mc-nap ~ .an-cat{display:none}',
    '.an-empty .an-cat svg{width:78px;height:68px;display:block;margin:0 auto 6px}',
    '.an-empty{text-align:center;padding:14px 8px 6px;color:#6a5a92}',
    '.an-empty b{display:block;color:#3b2f63;font-size:15.5px;margin-bottom:2px}.an-empty small{font-size:13px}',
    '.an-note{font-size:13.5px;color:#6a5a92;line-height:1.45;margin:6px 0 0}',
    '#an-seen .an-seen-h{display:flex;align-items:center;gap:8px;width:100%;margin:0;padding:2px 0;border:0;background:none;color:#3b2f63;font:700 16px/1.3 var(--sans,sans-serif);text-align:left;cursor:pointer;-webkit-tap-highlight-color:transparent}',
    '#an-seen .an-seen-h .n{color:#8a7bb0;font-weight:600;font-size:14px}',
    '#an-seen .an-seen-h .chev{margin-left:auto;color:#a497c4;font-size:20px;transition:transform .2s}',
    '#an-seen .an-seen-h[aria-expanded=true] .chev{transform:rotate(90deg)}',
    '#an-seen .an-list li{display:flex;align-items:center;gap:4px}',
    '#an-seen .an-list li a{flex:1;min-width:0;color:#5b4d80}',
    '#an-seen .an-list a .k{background:#f5f2f9;filter:grayscale(.35)}',
    '#an-seen .an-list a small{display:block;color:#9a8fb8;font-size:12px;margin-top:1px}',
    '.an-del{flex:none;width:40px;height:40px;border:0;border-radius:12px;background:transparent;color:#a497c4;font-size:18px;cursor:pointer;-webkit-tap-highlight-color:transparent}',
    '.an-del:hover,.an-del:focus-visible{background:#fbe4ef;color:#c04f9b}',
    '.an-seen-foot{display:flex;align-items:center;justify-content:space-between;gap:8px;margin-top:8px;flex-wrap:wrap}',
    '.an-seen-foot .an-note{margin:0;flex:1;min-width:180px}',
    '.an-delall{border:1px solid #eadff6;background:#fff;color:#8a4f86;border-radius:999px;padding:8px 14px;font:600 13px var(--sans,sans-serif);cursor:pointer}',
    '.an-seen-empty{color:#8a7bb0;font-size:14px;margin:8px 0 2px}',
    '.an-list li.gone{opacity:0;transform:translateX(16px);transition:opacity .2s,transform .2s}',
    '@media (max-width:360px){.an-tab{font-size:10.5px}.an-tab .ic{font-size:18px}}'
  ].join('\n');
  document.head.appendChild(css);

  function el(tag, attrs, kids) {
    var e = document.createElement(tag);
    Object.keys(attrs || {}).forEach(function (k) { if (k === 'text') e.textContent = attrs[k]; else if (k === 'html') e.innerHTML = attrs[k]; else e.setAttribute(k, attrs[k]); });
    (kids || []).forEach(function (c) { if (c) e.appendChild(typeof c === 'string' ? document.createTextNode(c) : c); });
    return e;
  }

  /* ---- the bar ---- */
  var bar = el('div', { class: 'an-bar', id: 'an-bar', role: 'tablist', 'aria-label': 'Your account' });
  var btns = {};
  TABS.forEach(function (t) {
    var b = el('button', { type: 'button', class: 'an-tab', role: 'tab', id: 'an-t-' + t[0], 'aria-selected': 'false', 'data-tab': t[0] },
      [el('span', { class: 'ic', 'aria-hidden': 'true', text: t[2] }), el('span', { class: 'lb', text: t[1] })]);
    b.addEventListener('click', function () { show(t[0], true); });
    btns[t[0]] = b;
    bar.appendChild(b);
  });
  acct.insertBefore(bar, acct.firstChild);
  bar.setAttribute('data-an', 'all');
  bar.style.display = 'grid';
  function stickTop() {
    var h = document.querySelector('header');
    bar.style.top = (h && getComputedStyle(h).position === 'sticky' ? h.offsetHeight : 0) + 'px';
  }
  stickTop();
  window.addEventListener('resize', stickTop);

  /* ---- our own small cards ---- */
  var updates = el('div', { class: 'card', id: 'an-updates' }, [el('h3', { text: 'New for you' }), el('div', { id: 'an-up-body' })]);
  // seen-updates v1: updates already looked at live here (open or delete them)
  var seenBtn = el('button', { type: 'button', class: 'an-seen-h', id: 'an-seen-toggle', 'aria-expanded': 'false', 'aria-controls': 'an-seen-body' },
    [el('span', { text: 'Seen news & updates' }), el('span', { class: 'n', id: 'an-seen-n' }), el('span', { class: 'chev', 'aria-hidden': 'true', text: '\u203a' })]);
  var seenCard = el('div', { class: 'card', id: 'an-seen' }, [seenBtn, el('div', { id: 'an-seen-body', hidden: '' })]);
  var ordersInfo = el('div', { class: 'card', id: 'an-orders-info' }, [
    el('h3', { text: 'Orders and preorders' }),
    el('div', { class: 'empty an-empty', html: CAT + '<b>No orders yet</b><small>Paying from your wallet is coming soon. When you place an order or reserve a preorder, it shows here with its status.</small>' }),
    el('div', { style: 'display:flex;gap:8px;flex-wrap:wrap;margin-top:10px' }, [el('a', { class: 'btn ghost', href: './#items', text: 'Browse the shop' })])
  ]);
  acct.appendChild(updates);
  acct.appendChild(seenCard);
  acct.appendChild(ordersInfo);

  var HEAD = { wallet: 'Your wallet', add: 'Add funds', orders: 'Orders & requests', rewards: 'Rewards', updates: 'Updates', profile: 'Your profile', signin: 'Sign-in & safety' };
  var head = el('h2', { class: 'an-head', id: 'an-head', tabindex: '-1' });
  head.setAttribute('data-an', 'all');
  acct.insertBefore(head, bar.nextSibling);

  /* ---- sort every card in the account into a tab ---- */
  function classify() {
    var inAdd = false;
    Array.prototype.forEach.call(acct.children, function (c) {
      if (c === bar || c === head || c.id === 'welcome') { c.setAttribute('data-an', 'all'); return; }
      if (c.tagName === 'H2' && /^\s*Add funds/i.test(c.textContent)) inAdd = true;
      var p;
      if (c.id === 'an-updates' || c.id === 'an-seen') p = 'updates';
      else if (c.id === 'an-orders-info' || c.id === 'co-acct' || c.id === 'ord-acct') p = 'orders';
      else if (c.id === 'profile' || c.id === 'shp-addr') p = 'profile';
      else if (c.id === 'sec') p = 'signin';
      else if (c.id === 'rw-acct' || c.id === 'mi-acct' || c.getAttribute('data-an') === 'rewards') p = 'rewards';
      else if (c.classList.contains('hero') || c.querySelector('#activity')) { p = 'wallet'; if (c.querySelector('#activity')) inAdd = false; }
      else if (inAdd) p = 'add';
      else p = c.getAttribute('data-an') || 'wallet';
      if (c.getAttribute('data-an') !== p) c.setAttribute('data-an', p);
    });
    // The custom-requests card goes above the orders note
    var co = document.getElementById('co-acct');
    var oa = document.getElementById('ord-acct');  // orders v1: My orders, then the note
    if (oa) { if (co && co.nextElementSibling !== oa) co.after(oa); if (oa.nextElementSibling !== ordersInfo) oa.after(ordersInfo); }
    else if (co && co.nextElementSibling !== ordersInfo) co.after(ordersInfo);
  }
  // The Add funds title is shown by the bar, so hide the old one (keep its short line).
  Array.prototype.forEach.call(acct.querySelectorAll(':scope > h2'), function (h) { if (h !== head && /^\s*Add funds/i.test(h.textContent)) h.style.display = 'none'; });
  classify();
  new MutationObserver(function (m) {
    if (m.some(function (r) { return r.type === 'childList'; })) classify();
  }).observe(acct, { childList: true });

  /* ---- switching tabs ---- */
  var cur = null;
  function fromHash() {
    var h = (location.hash || '').replace('#', '').toLowerCase();
    h = ALIAS[h] || h;
    return NAMES.indexOf(h) >= 0 ? h : null;
  }
  function show(name, user) {
    if (NAMES.indexOf(name) < 0) name = 'wallet';
    var changed = cur !== name;
    cur = name;
    acct.setAttribute('data-an-cur', name);
    NAMES.forEach(function (n) { btns[n].setAttribute('aria-selected', n === name ? 'true' : 'false'); btns[n].tabIndex = n === name ? 0 : -1; });
    head.textContent = HEAD[name];
    if (user) {
      if (location.hash !== '#' + name) history.replaceState(null, '', '#' + name);
      if (changed) window.scrollTo(0, 0);
      btns[name].scrollIntoView({ block: 'nearest', inline: 'nearest' });
    }
    try { localStorage.setItem('mmm-acct-tab', name); } catch (e) {}
    if (changed && name !== 'updates') lastItems = [];  // seen-updates v1: what you looked at moves to Seen once you leave
    if (name === 'updates') { drawUpdates(true); loadSeen(); }
    if (name === 'wallet' && window.MMMAttn) window.MMMAttn.seen(['money']);
  }
  bar.addEventListener('keydown', function (e) {
    var i = NAMES.indexOf(cur);
    if (e.key === 'ArrowRight') i = (i + 1) % NAMES.length; else if (e.key === 'ArrowLeft') i = (i + NAMES.length - 1) % NAMES.length; else return;
    e.preventDefault(); show(NAMES[i], true); btns[NAMES[i]].focus();
  });
  window.addEventListener('hashchange', function () { var h = fromHash(); if (h && h !== cur) show(h, false); });
  // Something on the page jumps to a card (e.g. "Add funds"): open that card's tab first.
  acct.addEventListener('focusin', function (e) {
    var c = e.target; while (c && c.parentNode !== acct) c = c.parentNode;
    var p = c && c.getAttribute('data-an');
    if (p && p !== 'all' && p !== cur) show(p, false);
  });
  var wg = document.getElementById('welcome-go');
  if (wg) wg.addEventListener('click', function () { show('signin', true); }, true);
  show(fromHash() || 'wallet', false);

  /* ---- Updates tab ---- */
  var KIND = { requests: '\uD83E\uDDF5', answers: '\uD83D\uDCAC', ideas: '\uD83D\uDCA1', money: '\uD83D\uDC5B', news: '\uD83D\uDCE3', preorders: '\uD83D\uDCC5', orders: '\uD83D\uDCE6' };
  function drawUpdates(markSeen) {
    var box = document.getElementById('an-up-body');
    var s = window.MMMAttn ? window.MMMAttn.state() : { items: [] };
    var items = (s.items || []).slice();
    if (cur === 'updates') {
      // keep what was on screen when it was opened, even after it is marked seen
      lastItems.forEach(function (o) { if (!items.some(function (i) { return i.text === o.text; })) items.push(o); });
    } else lastItems = [];
    box.textContent = '';
    if (cur === 'updates') lastItems = items.slice();
    if (!items.length) {
      box.appendChild(el('div', { class: 'empty an-empty', html: CAT + '<b>All caught up</b><small>Nothing new right now. Quotes, answers, payment updates and news show up here when they arrive.</small>' }));
      drawSeen();
      return;
    }
    var ul = el('ul', { class: 'an-list' });
    items.forEach(function (it) {
      ul.appendChild(el('li', {}, [el('a', { href: it.href || '#' }, [el('span', { class: 'k', 'aria-hidden': 'true', text: KIND[it.key] || '\u2728' }), el('span', { class: 't', text: it.text }), el('span', { class: 'go', 'aria-hidden': 'true', text: '\u203a' })])]));
    });
    box.appendChild(ul);
    drawSeen();
    if (markSeen && window.MMMAttn && s.items && s.items.length) {
      window.MMMAttn.seen(['answers', 'ideas', 'money', 'news', 'preorders']);
    }
  }

  /* ---- Seen news & updates (seen-updates v1) ---- */
  // (function, not a value: the tab can open before this part of the file has run)
  function apiBase() { try { return (localStorage.getItem('mmm-wallet-api') || (location.hostname.endsWith('.pythonanywhere.com') || location.hostname === 'localhost' || location.hostname === '127.0.0.1' ? location.origin : '')).replace(/\/$/, ''); } catch (e) { return ''; } }
  var seenItems = null, seenOpen = false, seenBusy = false;
  function tok() { try { return localStorage.getItem('mmm-wallet-token') || ''; } catch (e) { return ''; } }
  function when(t) {
    if (!t) return '';
    var d = new Date(t * 1000), days = Math.floor((Date.now() - d.getTime()) / 86400000);
    if (days < 1 && d.getDate() === new Date().getDate()) return 'Today';
    if (days < 2) return 'Yesterday';
    return d.toLocaleDateString([], { month: 'short', day: 'numeric' });
  }
  function loadSeen() {
    var API = apiBase();
    if (!tok() || !API || seenBusy) return;
    seenBusy = true;
    fetch(API + '/api/me/updates/seen', { headers: { Authorization: 'Bearer ' + tok() }, cache: 'no-store' })
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (d) { if (d && d.items) { seenItems = d.items; drawSeen(); } })
      .catch(function () {})
      .then(function () { seenBusy = false; });
  }
  function shownSeen() {
    // the ones still showing as new on screen stay up top until you leave the tab
    var onTop = {};
    lastItems.forEach(function (i) { if (i.id) onTop[i.id] = 1; });
    return (seenItems || []).filter(function (i) { return !onTop[i.id]; });
  }
  function drawSeen() {
    var body = document.getElementById('an-seen-body');
    var list = shownSeen();
    document.getElementById('an-seen-n').textContent = seenItems ? '(' + list.length + ')' : '';
    seenBtn.setAttribute('aria-expanded', seenOpen ? 'true' : 'false');
    body.hidden = !seenOpen;
    if (!seenOpen) return;
    body.textContent = '';
    if (!seenItems) { body.appendChild(el('p', { class: 'an-seen-empty', text: 'Loading\u2026' })); return; }
    if (!list.length) { body.appendChild(el('p', { class: 'an-seen-empty', text: 'Nothing here. Updates you have already looked at move here.' })); return; }
    var ul = el('ul', { class: 'an-list', id: 'an-seen-list' });
    list.forEach(function (it) {
      var del = el('button', { type: 'button', class: 'an-del', 'aria-label': 'Delete: ' + it.text, title: 'Delete', text: '\uD83D\uDDD1\uFE0F' });
      del.addEventListener('click', function () { removeSeen([it.id], del.closest('li')); });
      ul.appendChild(el('li', { 'data-id': it.id }, [
        el('a', { href: it.href || '#' }, [el('span', { class: 'k', 'aria-hidden': 'true', text: KIND[it.key] || '\u2728' }),
          el('span', { class: 't' }, [it.text, el('small', { text: when(it.at) })])]),
        del]));
    });
    body.appendChild(ul);
    var all = el('button', { type: 'button', class: 'an-delall', id: 'an-seen-delall', text: 'Delete all' });
    all.addEventListener('click', function () {
      if (!confirm('Delete all ' + list.length + ' seen update' + (list.length === 1 ? '' : 's') + '? New ones will still show up.')) return;
      removeSeen(list.map(function (i) { return i.id; }), null);
    });
    body.appendChild(el('div', { class: 'an-seen-foot' }, [el('p', { class: 'an-note', text: 'Tap one to open it again, or delete the ones you don\u2019t need.' }), all]));
  }
  function removeSeen(ids, li) {
    if (!ids.length) return;
    if (li) li.classList.add('gone');
    fetch(apiBase() + '/api/me/updates/delete', { method: 'POST', headers: { Authorization: 'Bearer ' + tok(), 'Content-Type': 'application/json' }, body: JSON.stringify({ ids: ids }) })
      .then(function (r) { return r.ok ? r.json() : Promise.reject(r); })
      .then(function (d) { seenItems = d.items || []; setTimeout(drawSeen, li ? 180 : 0); })
      .catch(function () { if (li) li.classList.remove('gone'); alert('Couldn\u2019t delete that right now. Please try again.'); });
  }
  seenBtn.addEventListener('click', function () { seenOpen = !seenOpen; drawSeen(); if (seenOpen) loadSeen(); });

  /* ---- badges on the tabs ---- */
  function paint(s) {
    if (!window.MMMAttn) return;
    var c = s.counts || {};
    window.MMMAttn.badge(btns.orders, c.requests || 0);
    window.MMMAttn.badge(btns.wallet, c.money || 0);
    window.MMMAttn.badge(btns.updates, (c.answers || 0) + (c.ideas || 0) + (c.news || 0) + (c.preorders || 0) + (c.money || 0));
    if (cur === 'updates') { if ((s.items || []).length) drawUpdates(true); if (!seenItems) loadSeen(); } else drawUpdates(false);
  }
  window.addEventListener('mmm-attention', function (e) { paint(e.detail || {}); });
  if (window.MMMAttn) paint(window.MMMAttn.state());
  // Load counts once the account shows (after sign-in too).
  new MutationObserver(function () { if (!acct.hidden && window.MMMAttn) window.MMMAttn.load(); }).observe(acct, { attributes: true, attributeFilter: ['hidden'] });

})();
