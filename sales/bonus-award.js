/* bonus-award v3 (claim-hold v1): bonus awards wait for the member to claim them, and "My rewards" lists them all.
   A bonus (the cats' hidden milestone, or one the shop sends from Seller admin) is HELD on the server: no points are
   added until the member taps Claim. Unclaimed rewards wait 7 days (the server's claimDays), then expire.
     * Award screen: one cat with a ribbon, "Hey, you got N points!" and a "Claim my N points" button. It shows right
       after the cats' milestone (peek-heads.js calls MMMBonus.show) and once per app open for a waiting reward.
       "Later" (or tapping outside) closes it and the reward keeps waiting.
     * My rewards: the button next to "Your points" (main page #pt-me, account page .rw-pts). It reads "Claim rewards"
       with a dot and the count while something waits, else "My rewards". It opens one screen with every reward:
       waiting ones (Claim each, or Claim all), claimed ones and expired ones.
   After a claim the points shown on the page update straight away. Members never see a cat tap count or the
   milestone number here. Signed-in members only.
   v2 -> v3: v2 marked an award "seen" on close; the server now adds the points at that moment instead. Ids a v2 copy
   remembered as tapped ("mmm-bonus-claimed") are sent once as a claim, then forgotten. */
/* zelle100 v1: an award with cat art (the server's a.art, e.g. the +100 Aegon and Loki design) shows that picture
   instead of the one cat, and an award that carries a badge (a.badge) says so; My rewards lists "My badges". */
(function () {
  'use strict';
  if (window.MMMBonus) return;
  var TOK = 'mmm-wallet-token';
  var API = ''; try { API = (localStorage.getItem('mmm-wallet-api') || (location.hostname.endsWith('.pythonanywhere.com') || location.hostname === 'localhost' || location.hostname === '127.0.0.1' ? location.origin : '')).replace(/\/$/, ''); } catch (e) {}
  function token() { try { return localStorage.getItem(TOK) || ''; } catch (e) { return ''; } }
  var CATS = { aegon: { name: 'Aegon', src: 'catsopen/aegon-front.webp?v=1' }, kloie: { name: 'Kloie', src: 'catsopen/kloie-front.webp?v=1' }, loki: { name: 'Loki', src: 'catsopen/loki-front.webp?v=1' } };
  var IDS = ['aegon', 'kloie', 'loki'];
  var state = { waiting: 0, waitingPoints: 0, claimDays: 7, points: null, awards: [] };
  var openF = null, busy = false;
  var shown = {};                           // award ids already popped up in this app open
  var OLD = 'mmm-bonus-claimed';            // bonus-award v2: ids tapped "Yay, thank you!" the server never got
  try { JSON.parse(sessionStorage.getItem('mmm-bonus-shown') || '[]').forEach(function (i) { shown[i] = 1; }); } catch (e) {}
  function remember(id) { shown[id] = 1; try { sessionStorage.setItem('mmm-bonus-shown', JSON.stringify(Object.keys(shown).slice(-50))); } catch (e) {} }

  var css = document.createElement('style');
  css.textContent = [
    '.bn-btn{position:relative;display:inline-flex;align-items:center;gap:6px;border:1.5px solid #e3d4fb;background:#fff;color:var(--lav-ink,#4f3a9a);border-radius:999px;padding:7px 13px;font:700 14px/1.1 inherit;font-family:inherit;cursor:pointer;white-space:nowrap;min-height:38px}',
    '.bn-btn:active{transform:scale(.96)}',
    '.bn-btn .bn-dot{position:absolute;top:-3px;right:-3px;width:12px;height:12px;border-radius:50%;background:#ef5a8c;border:2px solid #fff;display:none}',
    '.bn-btn.bn-new .bn-dot{display:block}',
    '.bn-btn.bn-new{border-color:#f3a6c4;background:#fff4f9;box-shadow:0 0 0 3px rgba(239,90,140,.12)}',
    '.bn-wrap{display:flex;justify-content:flex-end;margin:6px 0 0}',
    '.bn-ov{position:fixed;inset:0;z-index:2147483000;background:rgba(40,28,70,.55);display:flex;align-items:center;justify-content:center;padding:18px;animation:bn-fade .25s ease-out}',
    '.bn-card{position:relative;background:linear-gradient(#fff7fc,#fff);border-radius:26px;max-width:380px;width:100%;max-height:92vh;overflow:auto;padding:20px 20px 18px;text-align:center;box-shadow:0 18px 50px rgba(40,20,80,.35);animation:bn-up .35s cubic-bezier(.2,.9,.3,1.2)}',
    '.bn-cat{position:relative;width:150px;height:188px;margin:0 auto 4px}',
    '.bn-cat.bn-sm{width:96px;height:120px}',
    '.bn-art{margin:-4px -6px 6px;border-radius:18px;overflow:hidden;line-height:0}',
    '.bn-art img{width:100%;height:auto;display:block}',
    '.bn-bdg{display:flex;align-items:center;gap:10px;text-align:left;background:#fff8e6;border:1.5px solid #f5d58a;border-radius:16px;padding:8px 10px;margin:6px 0}',
    '.bn-bdg img{flex:0 0 auto;width:58px;height:58px;border-radius:50%}',
    '.bn-bdg b{display:block;color:#8a5a00;font-size:15px}',
    '.bn-bdg span{color:#5a4e2a;font-size:13.5px;line-height:1.3}',
    '.bn-list li > img{flex:0 0 auto;width:40px;height:auto;border-radius:8px}',
    '.bn-cat img{width:100%;height:100%;object-fit:contain;animation:bn-bob 2.6s ease-in-out infinite;transform-origin:50% 100%}',
    '.bn-rib{position:absolute;right:-18px;bottom:22px;width:62px;height:62px;border-radius:50%;background:radial-gradient(circle at 35% 30%,#ffe9a8,#f5b82e);border:3px solid #fff;box-shadow:0 4px 10px rgba(160,110,0,.3);display:flex;align-items:center;justify-content:center;font:800 17px/1 inherit;font-family:inherit;color:#7a4b00;transform:rotate(8deg)}',
    '.bn-sm .bn-rib{width:46px;height:46px;font-size:14px;right:-22px;bottom:10px}',
    '.bn-rib:before,.bn-rib:after{content:"";position:absolute;bottom:-20px;width:14px;height:26px;background:#ef5a8c;z-index:-1;border-radius:0 0 3px 3px}',
    '.bn-rib:before{left:14px;transform:rotate(14deg)}.bn-rib:after{right:14px;transform:rotate(-14deg)}',
    '.bn-card h2{margin:6px 0 4px;font-size:22px;color:var(--lav-ink,#4f3a9a)}',
    '.bn-card h3{margin:14px 0 2px;font-size:15px;color:var(--lav-ink,#4f3a9a);text-align:left}',
    '.bn-card p{margin:4px 0;color:#4a4264;font-size:15.5px;line-height:1.4}',
    '.bn-card .bn-say{display:inline-block;background:#f3eeff;border-radius:16px;padding:8px 12px;margin:2px 0 8px;font-weight:700;color:#4f3a9a}',
    '.bn-card .bn-fine{font-size:12.5px;color:#7a7294}',
    '.bn-card .bn-go{display:block;width:100%;margin:14px 0 0;border:0;border-radius:14px;padding:13px;background:var(--brand2,#7759c4);color:#fff;font:700 16px inherit;font-family:inherit;cursor:pointer}',
    '.bn-card .bn-go[disabled],.bn-claim[disabled]{opacity:.6;cursor:default}',
    '.bn-card .bn-later{display:block;width:100%;margin:8px 0 0;border:0;background:none;color:#6b6483;font:600 14.5px inherit;font-family:inherit;padding:8px;cursor:pointer}',
    '.bn-card .bn-msg{min-height:1.2em;font-weight:700;color:#2f7a55;font-size:14.5px}',
    '.bn-card .bn-msg.bn-bad{color:#b23a5b}',
    '.bn-list{list-style:none;margin:6px 0 0;padding:0;text-align:left}',
    '.bn-list li{display:flex;gap:10px;align-items:center;border-top:1px solid #f0eaf9;padding:9px 2px;font-size:14px;color:#4a4264}',
    '.bn-list li > b{flex:0 0 auto;min-width:40px;color:#2f7a55;font-size:15px}',
    '.bn-list li > span{flex:1 1 auto;min-width:0}',
    '.bn-list li.bn-exp{opacity:.55}.bn-list li.bn-exp > b{color:#8a83a3;text-decoration:line-through}',
    '.bn-list small{display:block;color:#8a83a3;font-size:12px}',
    '.bn-list small.bn-soon{color:#c0396b;font-weight:700}',
    '.bn-claim{flex:0 0 auto;border:0;border-radius:999px;padding:8px 14px;background:#ef5a8c;color:#fff;font:700 14px inherit;font-family:inherit;cursor:pointer;min-height:36px}',
    '.bn-done{flex:0 0 auto;color:#2f7a55;font-weight:700;font-size:13px}',
    '.bn-sum{background:#fff0f6;border:1.5px solid #f7c6da;border-radius:16px;padding:10px 12px;margin:8px 0 4px}',
    '.bn-sum b{color:#c0396b}',
    '@keyframes bn-fade{from{opacity:0}to{opacity:1}}',
    '@keyframes bn-up{from{opacity:0;transform:translateY(24px) scale(.94)}to{opacity:1;transform:none}}',
    '@keyframes bn-bob{0%,100%{transform:rotate(0)}50%{transform:rotate(-2deg) translateY(-2px)}}',
    '@media (prefers-reduced-motion: reduce){.bn-ov,.bn-card,.bn-cat img{animation:none}}'
  ].join('\n');
  document.head.appendChild(css);

  function call(path, body) {
    var tok = token();
    if (!tok || !API) return Promise.resolve(null);
    var h = { Authorization: 'Bearer ' + tok }; if (body !== undefined) h['Content-Type'] = 'application/json';
    return fetch(API + path, { method: body !== undefined ? 'POST' : 'GET', headers: h, cache: 'no-store', body: body !== undefined ? JSON.stringify(body) : undefined })
      .then(function (r) { return r.ok ? r.json() : null; }).catch(function () { return null; });
  }
  function el(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }
  function pts(n) { return n + (n === 1 ? ' point' : ' points'); }
  function day(t) { try { return new Date(t * 1000).toLocaleDateString([], { month: 'short', day: 'numeric' }); } catch (e) { return ''; } }
  function left(a) {
    var s = a.expiresAt - Date.now() / 1000;
    if (s <= 0) return 'Expired';
    var d = Math.floor(s / 86400);
    if (d >= 1) return 'Claim by ' + day(a.expiresAt) + ' (' + (d + 1) + ' days left)';
    var h = Math.max(1, Math.floor(s / 3600));
    return 'Claim today: ' + h + (h === 1 ? ' hour' : ' hours') + ' left';
  }
  function waitingList() { return state.awards.filter(function (a) { return a.status === 'waiting' && a.expiresAt > Date.now() / 1000; }); }
  function setState(j) {
    if (!j || !j.awards) return;
    state = j;
    if (state.claimDays == null) state.claimDays = 7;
    paint();
  }

  /* points on the page update right after a claim */
  function showPoints(n) {
    if (n == null) return;
    var me = document.querySelector('#pt-me b'); if (me) me.textContent = String(n);
    try { if (window.MMMRewards && window.MMMRewards.reload) window.MMMRewards.reload(); } catch (e) {}
    try { document.dispatchEvent(new CustomEvent('mmm:points', { detail: { points: n } })); } catch (e) {}
  }

  function claim(ids, msgEl, btns) {
    if (busy) return Promise.resolve(null);
    busy = true;
    (btns || []).forEach(function (b) { b.disabled = true; });
    if (msgEl) { msgEl.className = 'bn-msg'; msgEl.textContent = 'Claiming\u2026'; }
    return call('/api/bonus/claim', ids ? { ids: ids } : {}).then(function (j) {
      busy = false;
      if (!j) {
        (btns || []).forEach(function (b) { b.disabled = false; });
        if (msgEl) { msgEl.className = 'bn-msg bn-bad'; msgEl.textContent = 'That didn\u2019t go through. Check your connection and try again.'; }
        return null;
      }
      var got = 0;
      (j.claimed || []).forEach(function (id) { j.awards.forEach(function (a) { if (a.id === id) got += a.points; }); });
      setState(j);
      showPoints(j.points);
      if (msgEl) {
        if (got) { msgEl.className = 'bn-msg'; msgEl.textContent = pts(got) + ' added to your Rewards points!'; }
        else { msgEl.className = 'bn-msg bn-bad'; msgEl.textContent = 'That reward was already claimed or has expired.'; }
      }
      return j;
    });
  }

  function frame(catId, ribbon, small, art) {
    var cat = CATS[catId] || CATS[IDS[Math.floor(Math.random() * IDS.length)]];
    var ov = el('div', 'bn-ov'); ov.setAttribute('role', 'dialog'); ov.setAttribute('aria-modal', 'true');
    var card = el('div', 'bn-card');
    var pic, img;
    if (art) {
      if (/^awards\/award-100/.test(art)) cat = { name: 'Aegon and Loki' };
      pic = el('div', 'bn-art'); img = el('img'); img.src = art; img.alt = 'Bonus award: ' + (ribbon || '') + ' points, with ' + cat.name; img.draggable = false;
      pic.appendChild(img);
    } else {
      pic = el('div', 'bn-cat' + (small ? ' bn-sm' : ''));
      img = el('img'); img.src = cat.src; img.alt = cat.name; img.draggable = false;
      pic.appendChild(img);
      if (ribbon) pic.appendChild(el('div', 'bn-rib', ribbon));
    }
    card.appendChild(pic); ov.appendChild(card);
    return { ov: ov, card: card, cat: cat };
  }
  function badgeBox(b, earned) {
    var box = el('div', 'bn-bdg');
    var im = el('img'); im.src = b.art; im.alt = b.name + ' badge'; im.draggable = false; box.appendChild(im);
    var t = el('div'); t.appendChild(el('b', '', (earned ? 'You earned the ' : '') + b.name + ' badge'));
    t.appendChild(el('span', '', b.about || '')); box.appendChild(t);
    return box;
  }
  function close(f) {
    if (!f || f.closed) return;
    f.closed = true;
    if (f.ov.parentNode) f.ov.parentNode.removeChild(f.ov);
    document.removeEventListener('keydown', f.key);
    if (openF === f) openF = null;
  }
  function mount(f, focus) {
    if (openF) close(openF);
    f.ov.addEventListener('click', function (e) { if (e.target === f.ov) close(f); });
    f.key = function (e) { if (e.key === 'Escape') close(f); };
    document.addEventListener('keydown', f.key);
    document.body.appendChild(f.ov);
    openF = f;
    if (focus) setTimeout(function () { try { focus.focus({ preventScroll: true }); } catch (e) {} }, 60);
  }

  /* one award: "Hey, you got N points!" with Claim */
  function show(a, catId) {
    if (!a || a.status && a.status !== 'waiting') return;
    if (openF) return;                      // never stack screens; it's still in My rewards
    if (a.id != null) remember(a.id);
    var f = frame(catId, '+' + a.points, false, a.art);
    f.card.setAttribute('aria-label', 'Bonus award: ' + pts(a.points));
    f.card.appendChild(el('h2', '', 'Hey, you got ' + pts(a.points) + '!'));
    f.card.appendChild(el('div', 'bn-say', a.source === 'cats' ? f.cat.name + ' says thanks for all the pets!' : f.cat.name + (/ and /.test(f.cat.name) ? ' have' : ' has') + ' a bonus for you from Magic Mouse Memories.'));
    if (a.message) f.card.appendChild(el('p', '', a.message));
    if (a.badge && a.badge.art) f.card.appendChild(badgeBox(a.badge, true));
    if (a.expiresAt) f.card.appendChild(el('p', 'bn-fine', left(a) + '. Unclaimed rewards expire ' + state.claimDays + ' days after we send them.'));
    var msg = el('p', 'bn-msg'); msg.setAttribute('aria-live', 'polite');
    var go = el('button', 'bn-go', 'Claim my ' + pts(a.points)); go.type = 'button';
    var later = el('button', 'bn-later', 'Later (it waits in My rewards)'); later.type = 'button';
    go.addEventListener('click', function (e) {
      e.preventDefault(); e.stopPropagation();
      if (go.dataset.done) { close(f); return; }
      claim(a.id != null ? [a.id] : null, msg, [go, later]).then(function (j) {
        if (!j) return;
        go.disabled = false; go.dataset.done = '1'; go.textContent = 'Yay, thank you!';
        later.hidden = true;
        var more = waitingList().length;
        if (more) { later.hidden = false; later.disabled = false; later.textContent = 'See my other rewards (' + more + ')'; later.onclick = function () { close(f); openList(); }; }
      });
    });
    later.addEventListener('click', function () { if (!later.onclick) close(f); });
    f.card.appendChild(go); f.card.appendChild(later); f.card.appendChild(msg);
    f.card.appendChild(el('p', 'bn-fine', 'Points are a thank-you, not money.'));
    mount(f, go);
  }

  /* My rewards: every reward on one screen; claim one or all */
  function openList() {
    if (openF) close(openF);
    var f = frame(null, '', true);
    f.card.setAttribute('aria-label', 'My rewards');
    f.card.appendChild(el('h2', '', 'My rewards'));
    var msg = el('p', 'bn-msg'); msg.setAttribute('aria-live', 'polite');
    var body = el('div');
    f.card.appendChild(body);
    f.card.appendChild(msg);
    var closeB = el('button', 'bn-later', 'Close'); closeB.type = 'button';
    closeB.addEventListener('click', function () { close(f); });
    f.card.appendChild(closeB);
    function draw() {
      body.textContent = '';
      var wait = waitingList();
      var claimed = state.awards.filter(function (a) { return a.status === 'claimed'; });
      var expired = state.awards.filter(function (a) { return a.status === 'expired' || (a.status === 'waiting' && a.expiresAt <= Date.now() / 1000); });
      var btns = [];
      if (state.badges && state.badges.length) {
        body.appendChild(el('h3', '', 'My badges'));
        state.badges.forEach(function (b) { if (b.art) body.appendChild(badgeBox(b, false)); });
      }
      if (!state.awards.length) {
        body.appendChild(el('div', 'bn-say', f.cat.name + ' says: keep visiting. We like surprises.'));
        body.appendChild(el('p', '', 'Rewards are extra points we send now and then. When you get one, it shows up here for you to claim.'));
        return;
      }
      if (wait.length) {
        var total = wait.reduce(function (s, a) { return s + a.points; }, 0);
        var sum = el('div', 'bn-sum');
        var p = el('p'); p.appendChild(document.createTextNode('You have ')); p.appendChild(el('b', '', pts(total))); p.appendChild(document.createTextNode(' waiting to claim.'));
        sum.appendChild(p);
        sum.appendChild(el('p', 'bn-fine', 'Claim each reward within ' + state.claimDays + ' days of getting it, or it expires.'));
        if (wait.length > 1) {
          var all = el('button', 'bn-go', 'Claim all (' + pts(total) + ')'); all.type = 'button';
          all.addEventListener('click', function () { claim(null, msg, btns).then(function (j) { if (j) draw(); }); });
          btns.push(all); sum.appendChild(all);
        }
        body.appendChild(sum);
        body.appendChild(el('h3', '', 'Waiting for you'));
        var ul = el('ul', 'bn-list');
        wait.forEach(function (a) {
          var li = el('li'); li.appendChild(el('b', '', '+' + a.points));
          if (a.art) { var th = el('img'); th.src = a.art; th.alt = ''; li.appendChild(th); }
          var t = el('span', '', a.message || 'Bonus award');
          var soon = a.expiresAt - Date.now() / 1000 < 86400 * 2;
          t.appendChild(el('small', soon ? 'bn-soon' : '', left(a)));
          li.appendChild(t);
          var b = el('button', 'bn-claim', 'Claim'); b.type = 'button'; b.setAttribute('aria-label', 'Claim ' + pts(a.points));
          b.addEventListener('click', function () { claim([a.id], msg, btns).then(function (j) { if (j) draw(); }); });
          btns.push(b); li.appendChild(b); ul.appendChild(li);
        });
        body.appendChild(ul);
      } else {
        body.appendChild(el('div', 'bn-say', 'All caught up! Nothing waiting to claim.'));
      }
      if (claimed.length) {
        body.appendChild(el('h3', '', 'Claimed'));
        var cl = el('ul', 'bn-list');
        claimed.forEach(function (a) {
          var li = el('li'); li.appendChild(el('b', '', '+' + a.points));
          var t = el('span', '', a.message || 'Bonus award'); t.appendChild(el('small', '', 'Claimed ' + day(a.claimedAt || a.created)));
          li.appendChild(t); li.appendChild(el('span', 'bn-done', '\u2713 Added')); cl.appendChild(li);
        });
        body.appendChild(cl);
      }
      if (expired.length) {
        body.appendChild(el('h3', '', 'Expired'));
        var ex = el('ul', 'bn-list');
        expired.forEach(function (a) {
          var li = el('li', 'bn-exp'); li.appendChild(el('b', '', '+' + a.points));
          var t = el('span', '', a.message || 'Bonus award'); t.appendChild(el('small', '', 'Not claimed by ' + day(a.expiresAt)));
          li.appendChild(t); ex.appendChild(li);
        });
        body.appendChild(ex);
      }
      body.appendChild(el('p', 'bn-fine', 'Points are a thank-you, not money.'));
    }
    draw();
    f.redraw = draw;
    mount(f, closeB);
  }

  function paint() {
    var n = waitingList().length;
    document.querySelectorAll('.bn-btn').forEach(function (b) {
      b.classList.toggle('bn-new', n > 0);
      var t = b.querySelector('.bn-t'); if (t) t.textContent = n > 0 ? 'Claim rewards (' + n + ')' : 'My rewards';
      b.setAttribute('aria-label', n > 0 ? 'Claim rewards: ' + n + ' waiting' : 'My rewards');
    });
  }
  function load() { return call('/api/bonus').then(function (j) { if (j) setState(j); return j; }); }

  /* bonus-award v2 kept ids the member tapped "Yay, thank you!" on while offline: claim them once, then forget */
  function oldClaims() {
    var ids = [];
    try { ids = JSON.parse(localStorage.getItem(OLD) || '[]'); } catch (e) {}
    try { localStorage.removeItem(OLD); } catch (e) {}
    ids = Array.isArray(ids) ? ids.filter(function (i) { return typeof i === 'number'; }) : [];
    if (!ids.length) return Promise.resolve(null);
    return call('/api/bonus/claim', { ids: ids }).then(function (j) { if (j) { setState(j); showPoints(j.points); } return j; });
  }

  function button() {
    var b = el('button', 'bn-btn'); b.type = 'button';
    b.innerHTML = '<span aria-hidden="true">\uD83C\uDF80</span><span class="bn-t">My rewards</span><span class="bn-dot" aria-hidden="true"></span>';
    b.addEventListener('click', function () { load().then(function () { openList(); }); });
    return b;
  }
  function place() {
    if (!token()) return;
    var me = document.getElementById('pt-me');
    if (me && me.classList.contains('pt-me') && !me.parentNode.querySelector('.bn-btn')) {
      var w = el('div', 'bn-wrap'); w.appendChild(button()); me.after(w); paint();
    }
    document.querySelectorAll('.rw-pts').forEach(function (p) {
      if (p.parentNode.querySelector('.bn-btn')) return;
      var w = el('div', 'bn-wrap'); w.style.justifyContent = 'flex-start'; w.appendChild(button()); p.after(w); paint();
    });
  }

  /* after the app has fully loaded: a waiting reward pops up once per app open (two or more: My rewards opens) */
  function ready() {
    var s = document.getElementById('mmm-splash');
    return document.readyState === 'complete' && !document.documentElement.classList.contains('mmm-prep') && !(s && s.getClientRects().length);
  }
  function autoShow() {
    var n = 0;
    (function wait() {
      if (!ready() && n++ < 60) { setTimeout(wait, 500); return; }
      setTimeout(function () {
        oldClaims().then(load).then(function (j) {
          if (!j || openF) return;
          var fresh = waitingList().filter(function (a) { return !shown[a.id]; });
          if (!fresh.length) return;
          if (waitingList().length === 1) { show(fresh[0]); return; }
          fresh.forEach(function (a) { remember(a.id); });
          openList();
        });
      }, 1200);
    })();
  }

  window.MMMBonus = { show: function (a, catId) {
    if (!a) return;
    if (!state.awards.some(function (x) { return a.id != null && x.id === a.id; })) { state.awards.unshift(a); paint(); }
    show(a, catId);
    load();
  }, open: function () { load().then(openList); }, refresh: load };
  function start() {
    if (document.body.hasAttribute('data-newcomer')) return;
    var q = 0;
    place();
    new MutationObserver(function () { if (!q) q = requestAnimationFrame(function () { q = 0; place(); }); }).observe(document.body, { childList: true, subtree: true });
    if (!token()) return;
    if (document.readyState === 'complete') autoShow(); else window.addEventListener('load', autoShow);
  }
  if (document.readyState !== 'loading') start(); else document.addEventListener('DOMContentLoaded', start);
})();
