/* MMM Sales: "Invite friends & points" on the account page (wallet.html), rewards v1.
   home-top v1: this card is now the account's own Rewards tab: your points, how points work, and what your
   MMM- code is for (your referral code), then friends, who invited you and points history.
   points-after-review v1: purchase points and a referrer's points only come once the purchase is delivered (or
   received at a market) AND the buyer reviews it. "Your purchases" lists each one with a star + words review box.
   Shows the member's own referral code and invite link (copy / share), their points, what points are
   worth, friends they invited and where each stands, and a box to add a friend's code before the first
   purchase. An invite link (wallet.html?ref=CODE) is remembered on this phone and linked to the account
   once the friend is signed in. Nothing here sends anyone an invite: the member shares their own link.
   Server text is shown as plain text. */
(function () {
  'use strict';
  var TOK = 'mmm-wallet-token', REFK = 'mmm-ref-code';
  var API = (localStorage.getItem('mmm-wallet-api') || (location.hostname.endsWith('.pythonanywhere.com') || location.hostname === 'localhost' || location.hostname === '127.0.0.1' ? location.origin : '')).replace(/\/$/, '');
  try {
    var q = new URLSearchParams(location.search), rc = q.get('ref');
    if (rc && /^[A-Za-z0-9 -]{4,14}$/.test(rc)) {
      localStorage.setItem(REFK, rc.toUpperCase());
      q.delete('ref');
      history.replaceState(null, '', location.pathname + (q.toString() ? '?' + q : '') + location.hash);
    }
  } catch (e) {}
  try {
    var saved0 = localStorage.getItem(REFK), join = document.getElementById('join');
    if (saved0 && join && !localStorage.getItem(TOK) && !document.getElementById('rw-welcome')) {
      var w = document.createElement('div');
      w.id = 'rw-welcome'; w.className = 'card';
      w.style.cssText = 'background:linear-gradient(135deg,#efe6ff,#ffe9f4);color:#3d3560;border-color:#d9cdf2';
      var h = document.createElement('h3'); h.textContent = 'Welcome! A friend invited you';
      var p = document.createElement('p'); p.style.margin = '4px 0 0'; p.style.fontSize = '14.5px';
      p.textContent = 'Joining is free. Your friend\u2019s code ' + saved0 + ' is saved and will be added to your account, so they get a thank-you when you make your first purchase.';
      w.appendChild(h); w.appendChild(p);
      var t = document.getElementById('j-title'); if (t && t.nextSibling) t.parentNode.insertBefore(w, t.nextSibling.nextSibling); else join.prepend(w);
    }
  } catch (e) {}
  var acct = document.getElementById('acct');
  if (!acct) return;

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
    '#rw-acct .rw-pts{display:flex;align-items:baseline;gap:10px;flex-wrap:wrap;margin:4px 0 10px}',
    '#rw-acct .rw-pts b{font-size:30px;color:var(--lav-ink,#4f3a9a);line-height:1}',
    '#rw-acct .rw-pts small{color:var(--muted,#6b6483);font-size:14px}',
    '#rw-acct .rw-code{display:flex;align-items:center;justify-content:space-between;gap:8px;background:#f6f1ff;border:1px dashed #b9a6e8;border-radius:14px;padding:10px 12px;margin:8px 0}',
    '#rw-acct .rw-code span{font:800 20px/1.2 ui-monospace,Menlo,monospace;letter-spacing:1px;color:var(--lav-ink,#4f3a9a)}',
    '#rw-acct .rw-row{display:flex;gap:8px;flex-wrap:wrap}',
    '#rw-acct .rw-row .btn{flex:1;min-width:130px;margin:0}',
    '#rw-acct ul.rw-how{margin:10px 0 4px;padding-left:20px;font-size:14px}',
    '#rw-acct ul.rw-how li{margin:3px 0}',
    '#rw-acct .rw-sec{margin-top:14px;border-top:1px solid var(--line,#e7def4);padding-top:10px}',
    '#rw-acct .rw-sec h4{margin:0 0 6px;font-size:15px;color:var(--lav-ink,#4f3a9a)}',
    '#rw-acct .rw-li{display:flex;justify-content:space-between;gap:8px;font-size:14px;padding:5px 0;border-top:1px solid #f1ecfa}',
    '#rw-acct .rw-li:first-of-type{border-top:0}',
    '#rw-acct .rw-li small{display:block;color:var(--muted,#6b6483)}',
    '#rw-acct .rw-plus{color:#2f7a55;font-weight:800;white-space:nowrap}',
    '#rw-acct .rw-minus{color:#a2486f;font-weight:800;white-space:nowrap}',
    '#rw-acct .rw-msg{font-size:14px;margin:6px 0 0}',
    '#rw-acct .rw-msg.bad{color:#a2486f}', '#rw-acct .rw-msg.ok{color:#2f7a55}',
    '#rw-acct .rw-add{display:flex;gap:8px;margin-top:6px}',
    '#rw-acct .rw-add input{flex:1;text-transform:uppercase;margin:0}',
    '#rw-acct .rw-add .btn{width:auto;margin:0;padding-left:16px;padding-right:16px}',
    '#rw-acct .rw-stars{display:flex;gap:4px;margin:6px 0}',
    '#rw-acct .rw-stars button{font-size:26px;line-height:1;background:none;border:0;padding:2px;color:#cfc3ea;cursor:pointer}',
    '#rw-acct .rw-stars button.on{color:#f0a531}',
    '#rw-acct .rw-rv textarea{width:100%;min-height:64px;box-sizing:border-box;margin:4px 0}',
    '#rw-acct .rw-rv .btn{margin:4px 0 0}',
    '#rw-acct .rw-tag{font-size:12px;font-weight:700;border-radius:99px;padding:2px 8px;white-space:nowrap;align-self:flex-start}',
    '#rw-acct .rw-tag.wait{background:#f1ecfa;color:#6b6483}', '#rw-acct .rw-tag.go{background:#fff1dc;color:#8a5a00}',
    '#rw-acct .rw-tag.done{background:#e3f4ea;color:#2f7a55}',
    '#rw-acct .rw-fine{font-size:12px;color:var(--muted,#6b6483);margin-top:10px}'
  ].join('\n');
  document.head.appendChild(css);

  function tok() { return localStorage.getItem(TOK) || ''; }
  async function call(path, body) {
    var h = { Authorization: 'Bearer ' + tok() };
    if (body) h['Content-Type'] = 'application/json';
    var r = await fetch(API + path, { method: body ? 'POST' : 'GET', headers: h, body: body ? JSON.stringify(body) : undefined, cache: 'no-store' });
    var j = {}; try { j = await r.json(); } catch (e) {}
    if (!r.ok) throw new Error(j.error || 'Something went wrong. Try again.');
    return j;
  }
  function card() {
    var c = document.getElementById('rw-acct');
    if (c) return c;
    c = el('div', { class: 'card acct', id: 'rw-acct', 'data-an': 'rewards' }, [
      el('h3', { class: 'acct-h', id: 'invite' }, [el('span', { class: 'ico', 'aria-hidden': 'true', text: '\u2B50' }), 'Your points']),
      el('div', { id: 'rw-body', 'aria-live': 'polite' }, [el('small', { text: 'Loading\u2026' })])]);
    var after = acct.querySelector('.card.hero');
    if (after) after.after(c); else acct.appendChild(c);
    return c;
  }
  function when(t) { return new Date(t * 1000).toLocaleDateString([], { month: 'short', day: 'numeric' }); }
  function msg(box, text, ok) { box.textContent = text; box.className = 'rw-msg ' + (ok ? 'ok' : 'bad'); }

  function paint(j) {
    try { j.link = new URL('invite.html?ref=' + encodeURIComponent(j.code), location.href).href; } catch (e) {}
    card();
    var b = document.getElementById('rw-body');
    b.textContent = '';
    var R = j.rules, per = R.pointsPerDollar;
    var worth = j.discountDollars > 0 ? 'Worth $' + j.discountDollars + ' off' : (per - Math.max(j.points, 0) % per) + ' more points to $1 off';
    b.appendChild(el('div', { class: 'rw-pts' }, [el('b', { text: String(j.points) }), el('small', { text: (j.points === 1 ? 'point \u00b7 ' : 'points \u00b7 ') + worth })]));
    var sp = R.spendPointsPerDollar;
    b.appendChild(el('div', { class: 'rw-sec', id: 'rw-howto' }, [el('h4', { text: 'How points work' }),
      el('ul', { class: 'rw-how' }, [
        el('li', { text: sp + (sp === 1 ? ' point' : ' points') + ' for every $1 you spend from your wallet, given after you receive your order and leave a review of it. Delivered alone, or a review alone, doesn\u2019t count.' }),
        el('li', { text: R.betaReferrals ? (R.referralPoints + ' points, one time, for each friend you refer who\u2019s accepted into the beta. Beta testers share their link from Refer a friend on Home. No purchase needed during beta. After beta: ' + R.referralPoints + ' points once a friend\u2019s first purchase is delivered and they review it. Nothing for later purchases.') : (R.referralPoints + ' points, one time, when a friend joins with your referral code and their first purchase is delivered and they review it. Joining alone and later purchases don\u2019t count.') }),
        el('li', { text: R.pickPoints + ' points when the shop picks a product idea you suggested.' }),
        el('li', { text: per + ' points = $1 off. Ask us to use them on an order.' })])]));
    var copyMsg = el('p', { class: 'rw-msg', 'aria-live': 'polite' });
    var share = el('button', { class: 'btn', type: 'button', text: navigator.share ? 'Share my invite' : 'Copy my invite link' });
    var copy = el('button', { class: 'btn ghost', type: 'button', text: 'Copy code' });
    var text = 'Come join me at Magic Mouse Memories! It\u2019s free, and my code ' + j.code + ' is already in the link: ';
    share.addEventListener('click', async function () {
      if (navigator.share) { try { await navigator.share({ title: 'Magic Mouse Memories', text: text, url: j.link }); } catch (e) {} return; }
      try { await navigator.clipboard.writeText(text + j.link); msg(copyMsg, 'Invite link copied. Paste it in a text or post.', true); } catch (e) { msg(copyMsg, 'Your link: ' + j.link, true); }
    });
    copy.addEventListener('click', async function () {
      try { await navigator.clipboard.writeText(j.code); msg(copyMsg, 'Code copied.', true); } catch (e) { msg(copyMsg, 'Your code is ' + j.code, true); }
    });
    b.appendChild(el('div', { class: 'rw-sec', id: 'invite-code' }, [el('h4', { text: 'Your referral code' }),
      el('div', { class: 'rw-code' }, [el('small', { text: 'Your code' }), el('span', { text: j.code })]),
      el('p', { class: 'acct-lead', text: j.code + ' is your referral code for inviting friends. The invites you send carry it, and a friend can also type it in when they join. When a friend joins with your code, you get ' + R.referralPoints + ' points, one time, once their first purchase is delivered and they leave a review of it.' + (R.betaReferrals ? ' During beta, testers get them when a friend they refer is accepted into the beta instead.' : '') }),
      el('div', { class: 'rw-row' }, [share, copy]), copyMsg]));
    if (j.sellerTier) b.appendChild(el('p', { class: 'rw-msg ok', text: 'You\u2019re on the seller tier, so you earn double purchase points.' }));

    if (j.friends.length) {
      var fs = el('div', { class: 'rw-sec' }, [el('h4', { text: 'Friends you invited' })]);
      j.friends.forEach(function (f) { fs.appendChild(el('div', { class: 'rw-li' }, [el('span', null, [f.name, el('small', { text: f.text })]), el('small', { text: when(f.joined) })])); });
      b.appendChild(fs);
    }
    if (j.referredBy) {
      b.appendChild(el('div', { class: 'rw-sec' }, [el('h4', { text: 'Who invited you' }),
        el('p', { class: 'rw-msg', text: j.referredBy.name + ' (code ' + j.referredBy.code + ')' + (j.referredBy.status === 'waiting' ? '. They get points once your first purchase is delivered and you review it.' : '.') })]));
    } else if (j.canAddCode) {
      var inp = el('input', { id: 'rw-in', placeholder: 'MMM-ABC234', maxlength: '14', autocapitalize: 'characters', autocomplete: 'off', spellcheck: 'false', 'aria-label': 'Friend\u2019s referral code' });
      var go = el('button', { class: 'btn', type: 'button', text: 'Add' });
      var am = el('p', { class: 'rw-msg', 'aria-live': 'polite' });
      var saved = localStorage.getItem(REFK);
      if (saved) inp.value = saved;
      go.addEventListener('click', async function () {
        if (!inp.value.trim()) { msg(am, 'Type the code your friend gave you.'); inp.focus(); return; }
        go.disabled = true;
        try { var r = await call('/api/rewards/referral', { code: inp.value }); localStorage.removeItem(REFK); paint(r.rewards); }
        catch (e) { msg(am, e.message); go.disabled = false; }
      });
      b.appendChild(el('div', { class: 'rw-sec' }, [el('h4', { text: 'Did a friend invite you?' }),
        el('p', { class: 'rw-msg', text: 'Add their code before your first purchase so they get credit. It can\u2019t be changed later.' }),
        el('div', { class: 'rw-add' }, [inp, go]), am]));
    }
    if (j.purchases && j.purchases.length) b.appendChild(purchases(j.purchases));
    if (j.history.length) {
      var hs = el('div', { class: 'rw-sec' }, [el('h4', { text: 'Points history' })]);
      j.history.slice(0, 20).forEach(function (h) {
        hs.appendChild(el('div', { class: 'rw-li' }, [el('span', null, [h.what, el('small', { text: h.note + ' \u00b7 ' + when(h.created) })]),
          el('span', { class: h.points > 0 ? 'rw-plus' : 'rw-minus', text: (h.points > 0 ? '+' : '') + h.points })]));
      });
      b.appendChild(hs);
    }
    b.appendChild(el('p', { class: 'rw-fine', text: 'Points are a thank-you, not money. They aren\u2019t added to your wallet balance, can\u2019t be cashed out or refunded, and have no cash value. If a purchase that earned points is cancelled or refunded, those points are taken back.' }));
  }

  function purchases(list) {
    var sec = el('div', { class: 'rw-sec', id: 'rw-buys' }, [el('h4', { text: 'Your purchases' })]);
    list.slice(0, 15).forEach(function (p) {
      var tag = p.state === 'reviewed' ? ['done', '+' + p.points + ' points'] : p.state === 'review' ? ['go', 'Review to get ' + p.points] :
        p.state === 'cancelled' ? ['wait', 'Cancelled'] : ['wait', 'Waiting for delivery'];
      var row = el('div', { class: 'rw-li' }, [el('span', null, [p.title + ' \u00b7 $' + (p.cents / 100).toFixed(2),
        el('small', { text: p.text + ' \u00b7 ' + when(p.created) })]), el('span', { class: 'rw-tag ' + tag[0], text: tag[1] })]);
      sec.appendChild(row);
      if (p.state === 'reviewed' && p.review) {
        sec.appendChild(el('small', { class: 'rw-msg', text: '\u2605'.repeat(p.review.rating) + ' \u201c' + p.review.text + '\u201d' }));
      }
      if (p.state !== 'review') return;
      var stars = 0, sb = el('div', { class: 'rw-stars', role: 'group', 'aria-label': 'Stars' });
      for (var i = 1; i <= 5; i++) (function (n) {
        var bt = el('button', { type: 'button', 'aria-label': n + (n === 1 ? ' star' : ' stars'), text: '\u2605' });
        bt.addEventListener('click', function () { stars = n; [].forEach.call(sb.children, function (x, k) { x.classList.toggle('on', k < n); }); });
        sb.appendChild(bt);
      })(i);
      var ta = el('textarea', { maxlength: '600', placeholder: 'How did it turn out? A few words', 'aria-label': 'Your review' });
      var send = el('button', { class: 'btn', type: 'button', text: 'Send review' });
      var m = el('p', { class: 'rw-msg', 'aria-live': 'polite' });
      send.addEventListener('click', async function () {
        if (!stars) { msg(m, 'Tap 1 to 5 stars.'); return; }
        if (ta.value.trim().length < 10) { msg(m, 'Write a few words (at least 10 letters).'); ta.focus(); return; }
        send.disabled = true;
        try { var r = await call('/api/rewards/review', { ref: p.ref, rating: stars, text: ta.value }); paint(r.rewards); }
        catch (e) { msg(m, e.message); send.disabled = false; }
      });
      sec.appendChild(el('div', { class: 'rw-rv' }, [sb, ta, send, el('small', { class: 'rw-fine', text: 'Your review can\u2019t be changed after you send it.' }), m]));
    });
    return sec;
  }

  async function load() {
    if (!tok()) return;
    try {
      var j = await call('/api/rewards');
      var saved = localStorage.getItem(REFK);
      if (saved && !j.referredBy && j.canAddCode && saved !== j.code) {
        try { var r = await call('/api/rewards/referral', { code: saved, fromLink: true }); j = r.rewards; localStorage.removeItem(REFK); }
        catch (e) { /* left in the box so they can see it and fix it */ }
      } else if (saved) localStorage.removeItem(REFK);
      paint(j);
    } catch (e) {}
  }
  var tries = 0;
  (function wait() {
    if (!acct.hidden && tok()) { load(); if (location.hash === '#invite') setTimeout(function () { var h = document.getElementById('invite'); if (h) h.scrollIntoView({ block: 'start' }); }, 300); }
    else if (tries++ < 240) setTimeout(wait, 500);
  })();
  document.addEventListener('visibilitychange', function () { if (!document.hidden && !acct.hidden) load(); });
  new MutationObserver(function () { if (!acct.hidden && tok() && !document.getElementById('rw-acct')) load(); }).observe(acct, { attributes: true, attributeFilter: ['hidden'] });
  window.MMMRewards = { reload: load };
})();
