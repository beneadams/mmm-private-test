/* MMM Sales: "My orders" on the account page (wallet.html), orders v1.
   Shows each of the member's orders with where it is: Being made, Ready to ship, Label made,
   On its way, Delivered, with the tracking link once there is one. Read only. Server text is shown
   as plain text. A label being made does not mean the carrier has it yet, and the page says so. */
(function () {
  'use strict';
  var acct = document.getElementById('acct');
  if (!acct) return;
  var TOK = 'mmm-wallet-token';
  var API = (localStorage.getItem('mmm-wallet-api') || (location.hostname.endsWith('.pythonanywhere.com') || location.hostname === 'localhost' || location.hostname === '127.0.0.1' ? location.origin : '')).replace(/\/$/, '');
  var STEPS = [['making', 'Being made'], ['ready', 'Packed'], ['label', 'Label made'], ['shipped', 'On its way'], ['delivered', 'Delivered']];

  function el(tag, attrs, kids) {
    var e = document.createElement(tag);
    if (attrs) for (var k in attrs) {
      var v = attrs[k];
      if (k === 'text') e.textContent = v; else if (k === 'class') e.className = v;
      else if (v !== null && v !== undefined && v !== false) e.setAttribute(k, v);
    }
    (kids || []).forEach(function (c) { if (c) e.appendChild(typeof c === 'string' ? document.createTextNode(c) : c); });
    return e;
  }
  var css = el('style');
  css.textContent = [
    '#ord-acct .od-o{border-top:1px solid var(--line,#e7def4);padding:12px 0}',
    '#ord-acct .od-o:first-of-type{border-top:0}',
    '#ord-acct .od-h{display:flex;justify-content:space-between;gap:8px;align-items:baseline;font-weight:800;color:var(--lav-ink,#4f3a9a)}',
    '#ord-acct .od-h small{font-weight:600;color:var(--muted,#6b6483)}',
    '#ord-acct .od-it{font-size:14px;margin:4px 0}',
    '#ord-acct .od-st{font-size:14px;margin:6px 0 0}',
    '#ord-acct .od-bar{display:flex;gap:4px;margin:8px 0 4px}',
    '#ord-acct .od-bar span{flex:1;height:6px;border-radius:999px;background:#ece6f7}',
    '#ord-acct .od-bar span.on{background:linear-gradient(90deg,#7759c4,#c25a9f)}',
    '#ord-acct .od-steps{display:flex;justify-content:space-between;font-size:11px;color:var(--muted,#6b6483)}',
    '#ord-acct .od-trk{font-size:14px;margin-top:6px;overflow-wrap:anywhere}',
    '#ord-acct .od-trk a{color:var(--lav-ink,#4f3a9a);font-weight:700}',
    '#ord-acct .od-test{display:inline-block;font-size:11px;font-weight:800;padding:1px 7px;border-radius:999px;background:#fff3c4;color:#7a5a00;margin-left:6px}',
    '#ord-acct .od-none{font-size:14px;color:var(--muted,#6b6483)}',
    '#my-orders{scroll-margin-top:110px}'
  ].join('\n');
  document.head.appendChild(css);

  function card() {
    var c = document.getElementById('ord-acct');
    if (c) return c;
    c = el('div', { class: 'card acct', id: 'ord-acct' }, [el('h3', { class: 'acct-h', id: 'my-orders' }, [el('span', { class: 'ico', 'aria-hidden': 'true', text: '\uD83D\uDCE6' }), 'My orders']), el('div', { id: 'ord-list', 'aria-live': 'polite' })]);
    var after = document.getElementById('co-acct') || acct.querySelector('.card.hero');
    if (after) after.after(c); else acct.appendChild(c);
    return c;
  }
  function when(t) { return new Date(t * 1000).toLocaleDateString([], { month: 'short', day: 'numeric' }); }
  function paint(j) {
    card();
    var box = document.getElementById('ord-list');
    box.textContent = '';
    var info = document.getElementById('an-orders-info');
    var c = document.getElementById('ord-acct');
    if (!j.orders.length) {
      if (info) { c.hidden = true; return; }  // the account page's own "No orders yet" note covers it
      box.appendChild(el('p', { class: 'od-none', text: 'No orders yet. When we start on an order for you, you can follow it here.' })); return;
    }
    c.hidden = false;
    if (info) info.hidden = true;
    j.orders.forEach(function (o) {
      var idx = -1;
      STEPS.forEach(function (s, i) { if (s[0] === o.status) idx = i; });
      var items = o.items.map(function (i) { return (i.qty > 1 ? i.qty + ' \u00d7 ' : '') + i.title + (i.option ? ' (' + i.option + ')' : ''); }).join(', ');
      var trk = null;
      if (o.tracking && o.trackUrl) trk = el('div', { class: 'od-trk' }, [o.carrier + ' tracking: ', el('a', { href: o.trackUrl, target: '_blank', rel: 'noopener', text: o.tracking })]);
      else if (o.tracking) trk = el('div', { class: 'od-trk', text: 'Tracking: ' + o.tracking + (o.test ? ' (practice number)' : '') });
      box.appendChild(el('div', { class: 'od-o' }, [
        el('div', { class: 'od-h' }, [el('span', null, [o.ref, o.test ? el('span', { class: 'od-test', text: 'TEST' }) : null]), el('small', { text: o.statusLabel + ' \u00b7 ' + when(o.updated) })]),
        el('div', { class: 'od-it', text: items }),
        o.status === 'cancelled' ? null : el('div', { class: 'od-bar', 'aria-hidden': 'true' }, STEPS.map(function (s, i) { return el('span', { class: i <= idx ? 'on' : '' }); })),
        o.status === 'cancelled' ? null : el('div', { class: 'od-steps', 'aria-hidden': 'true' }, STEPS.map(function (s) { return el('span', { text: s[1] }); })),
        el('p', { class: 'od-st', text: o.statusText + (o.shipTo && (o.status === 'ready' || o.status === 'label' || o.status === 'shipped') ? ' Shipping to ' + o.shipTo + '.' : '') }),
        trk,
        o.noteMember ? el('p', { class: 'od-st', text: o.noteMember }) : null
      ]));
    });
  }
  var seenSent = false;
  async function load() {
    var tok = localStorage.getItem(TOK) || '';
    if (!tok) return;
    try {
      var r = await fetch(API + '/api/orders/mine', { headers: { Authorization: 'Bearer ' + tok }, cache: 'no-store' });
      if (!r.ok) return;
      var j = await r.json();
      paint(j);
      var tab = acct.getAttribute('data-an-cur');
      if (j.unread && !seenSent && !acct.hidden && (!tab || tab === 'orders')) {
        seenSent = true;
        fetch(API + '/api/orders/mine/seen', { method: 'POST', headers: { Authorization: 'Bearer ' + tok }, cache: 'no-store' }).catch(function () {});
      }
    } catch (e) {}
  }
  // the account section appears after sign-in; load when it does
  var tries = 0;
  (function wait() { if (!acct.hidden) { load(); if (location.hash === '#my-orders') setTimeout(function () { var h = document.getElementById('my-orders'); if (h) h.scrollIntoView({ block: 'start' }); }, 200); } else if (tries++ < 120) setTimeout(wait, 500); })();
  document.addEventListener('visibilitychange', function () { if (!document.hidden && !acct.hidden) load(); });
  new MutationObserver(function () { if (acct.getAttribute('data-an-cur') === 'orders' && !acct.hidden) load(); }).observe(acct, { attributes: true, attributeFilter: ['data-an-cur'] });
})();
