/* peek-heads v4 (cat-taps v1): taps count on the server for signed-in members (POST /api/cats/tap). The count is never shown
   to members; a tap shows a small "+1" (or "-1" on the hiss) when the server counted it. A hidden milestone on the server
   gives a Rewards bonus; its award screen comes from bonus-award.js. Pacing: one cat greets the member a moment after the
   app has fully loaded (page loaded, loading screen gone, member view on), then one cat at a time every few minutes
   (4 to 7 min). The timing carries over between pages in the same visit, so moving between pages doesn't bring a new
   cat right away. Also on the account page (wallet.html) once signed in.
   v3 (PREVIEW): adds Nolan's hiss rule. Tap 1 = meow/purr, +1. Tap 2 on the same head = no point, a warning. Tap 3 = the cat hisses and 1 point comes off (never below zero).
   v2: : one cat head at a time peeks up from behind something on the page, at random times.
   Signed-in members only (never on signed-out front page, newcomer view, or Seller admin).
   Heads are cut from the original drawings (the same cats as the welcome picture), all facing forward, never flipped.
   Tap a head once: a meow or a purr, a little heart, and the tap is counted (one tap per head). Reduce Motion: no peeks. Sound follows the cats' sound switch. */
/* home-top v1: no peeking heads on the Welcome back card. */
(function () {
  'use strict';
  var CFG = window.MMMPeekHeadsConfig || {};
  var BASE = CFG.base || 'peekheads/';
  var CATS = [
    { id: 'aegon', name: 'Aegon', src: BASE + 'aegon.webp?v=1', ratio: 247 / 240, pitch: 1.0 },
    { id: 'kloie', name: 'Kloie', src: BASE + 'kloie.webp?v=1', ratio: 241 / 240, pitch: 1.16 },
    { id: 'loki', name: 'Loki', src: BASE + 'loki.webp?v=1', ratio: 256 / 240, pitch: 0.84 }
  ];
  var SEL = CFG.spots || 'section, .card, #news-btn, .sbar, .bars > *, .latest, .notify, .a2hs, footer, .btn, #tc-card, .wn-tile, .wn-feat, #points, .pt-me, #acct .box, #acct .card, #rw-acct, #acct section > div';
  var GREET = CFG.greet || [1500, 3000], EVERY = CFG.every || [240000, 420000], RETRY = 20000, AWAY = 10 * 60000;
  var W = CFG.size || 48;
  var SNDKEY = 'mmm-cat-sound', NEXTKEY = 'mmm-peek-next', GREETKEY = 'mmm-peek-greeted', TOK = 'mmm-wallet-token';
  var API = ''; try { API = (localStorage.getItem('mmm-wallet-api') || (location.hostname.endsWith('.pythonanywhere.com') || location.hostname === 'localhost' || location.hostname === '127.0.0.1' ? location.origin : '')).replace(/\/$/, ''); } catch (e) {}
  function token() { try { return localStorage.getItem(TOK) || ''; } catch (e) { return ''; } }
  function ss(k, v) { try { if (v === undefined) return +(sessionStorage.getItem(k) || 0); sessionStorage.setItem(k, String(v)); } catch (e) { return 0; } }
  var reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  function soundOn() { try { return localStorage.getItem(SNDKEY) !== 'off'; } catch (e) { return true; } }
  function rnd(a, b) { return a + Math.random() * (b - a); }

  /* ---- the tap tracker: the server keeps the count (members never see it) ---- */
  function count(cat, delta, x, y) {
    var tok = token();
    if (!tok || !API) return;
    fetch(API + '/api/cats/tap', { method: 'POST', cache: 'no-store', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + tok },
      body: JSON.stringify({ cat: cat.id, result: delta > 0 ? 'pet' : 'hiss' }) })
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (j) {
        if (!j) return;
        if (j.shown) score(x, y, j.shown);
        if (j.award) setTimeout(function () { if (window.MMMBonus) window.MMMBonus.show(j.award, cat.id); }, 1400);
        try { window.dispatchEvent(new CustomEvent('mmm-peek-tap', { detail: { cat: cat.id, delta: delta > 0 ? 1 : -1, counted: !!j.counted } })); } catch (e) {}
      }).catch(function () {});
  }
  function score(x, y, txt) {
    var p = document.createElement('div'); p.className = 'ph-score' + (txt.charAt(0) === '-' ? ' ph-score-minus' : ''); p.setAttribute('aria-hidden', 'true');
    p.textContent = txt.replace('-', '\u2212');
    p.style.left = Math.round(Math.max(18, Math.min(document.documentElement.clientWidth - 18, x))) + 'px';
    p.style.top = Math.round(Math.max(70, y)) + 'px';
    document.body.appendChild(p);
    setTimeout(function () { p.remove(); }, 1500);
  }

  /* ---- sounds (made in the browser, no sound files) ---- */
  var ac = null;
  function audio() {
    if (!ac) { var AC = window.AudioContext || window.webkitAudioContext; if (!AC) return null; ac = new AC(); }
    if (ac.state === 'suspended') ac.resume();
    return ac;
  }
  function meow(p) {
    var a = audio(); if (!a) return;
    var t = a.currentTime + 0.01, dur = 0.72;
    var o = a.createOscillator(); o.type = 'sawtooth';
    o.frequency.setValueAtTime(430 * p, t);
    o.frequency.linearRampToValueAtTime(720 * p, t + 0.16);
    o.frequency.linearRampToValueAtTime(640 * p, t + 0.34);
    o.frequency.exponentialRampToValueAtTime(380 * p, t + dur);
    var f = a.createBiquadFilter(); f.type = 'bandpass'; f.Q.value = 5;
    f.frequency.setValueAtTime(700 * p, t);
    f.frequency.linearRampToValueAtTime(1900 * p, t + 0.18);
    f.frequency.linearRampToValueAtTime(1500 * p, t + 0.4);
    f.frequency.linearRampToValueAtTime(750 * p, t + dur);
    var f2 = a.createBiquadFilter(); f2.type = 'lowpass'; f2.frequency.value = 3400;
    var g = a.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(0.5, t + 0.06);
    g.gain.setValueAtTime(0.5, t + 0.42);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(f); f.connect(f2); f2.connect(g); g.connect(a.destination);
    o.start(t); o.stop(t + dur + 0.05);
  }
  function purr(p) {
    var a = audio(); if (!a) return;
    var t = a.currentTime + 0.01, dur = 1.3, n = Math.floor(a.sampleRate * dur);
    var buf = a.createBuffer(1, n, a.sampleRate), d = buf.getChannelData(0), last = 0;
    for (var i = 0; i < n; i++) { last = (last + 0.04 * (Math.random() * 2 - 1)) / 1.04; d[i] = last * 3.2; }
    var src = a.createBufferSource(); src.buffer = buf;
    var lp = a.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 340 * p; lp.Q.value = 0.8;
    var am = a.createGain(); am.gain.value = 0.5;
    var lfo = a.createOscillator(); lfo.frequency.value = 25 * p;
    var depth = a.createGain(); depth.gain.value = 0.5; lfo.connect(depth); depth.connect(am.gain);
    var env = a.createGain();
    env.gain.setValueAtTime(0.0001, t);
    env.gain.exponentialRampToValueAtTime(0.18, t + 0.18);
    env.gain.setValueAtTime(0.18, t + 0.5);
    env.gain.exponentialRampToValueAtTime(0.06, t + 0.66);
    env.gain.exponentialRampToValueAtTime(0.17, t + 0.84);
    env.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(lp); lp.connect(am); am.connect(env); env.connect(a.destination);
    src.start(t); lfo.start(t); src.stop(t + dur); lfo.stop(t + dur);
  }
  function hiss(p) {
    var a = audio(); if (!a) return;
    var t = a.currentTime + 0.01, dur = 0.85, n = Math.floor(a.sampleRate * dur);
    var buf = a.createBuffer(1, n, a.sampleRate), d = buf.getChannelData(0);
    for (var i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
    var src = a.createBufferSource(); src.buffer = buf;
    var hp = a.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 2200 * p;
    var bp = a.createBiquadFilter(); bp.type = 'peaking'; bp.frequency.value = 5200 * p; bp.Q.value = 1.2; bp.gain.value = 9;
    var g = a.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(0.55, t + 0.025);  // sharp 'kh' start
    g.gain.exponentialRampToValueAtTime(0.28, t + 0.12);
    g.gain.setValueAtTime(0.28, t + 0.5);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(hp); hp.connect(bp); bp.connect(g); g.connect(a.destination);
    src.start(t); src.stop(t + dur);
  }
  var lastSound = '';
  function sound(cat) {
    if (!soundOn()) return '';
    // a meow or a purr, at random, never the same one three times running
    var s = Math.random() < 0.5 ? 'meow' : 'purr';
    if (s === lastSound && Math.random() < 0.5) s = s === 'meow' ? 'purr' : 'meow';
    lastSound = s;
    try { (s === 'meow' ? meow : purr)(cat.pitch); } catch (e) {}
    return s;
  }

  /* ---- where a head can peek from ---- */
  function walletPage() { return /(?:^|\/)wallet(?:\.html)?$/i.test(location.pathname); }
  function memberOk() {
    var b = document.body;
    if (!b || b.hasAttribute('data-no-cats') || b.hasAttribute('data-newcomer') || b.classList.contains('mmm-newcomer')) return false;
    if (/(?:^|\/)(?:admin|seller|pos)(?:\/|\.html|$)/i.test(location.pathname)) return false;
    if (walletPage()) {   // the account page: only once signed in and the account view is showing
      var acct = document.getElementById('acct');
      return !!(token() && acct && !acct.hidden);
    }
    if (CFG.memberOnly !== false) {
      if (!b.classList.contains('mmm-member') || b.classList.contains('mmm-guest')) return false;
    }
    return true;
  }
  function splashUp() {
    if (document.documentElement.classList.contains('mmm-prep')) return true;
    var s = document.getElementById('mmm-splash');
    if (s && s.getClientRects().length && getComputedStyle(s).display !== 'none' && getComputedStyle(s).visibility !== 'hidden') return true;
    return !!document.querySelector('.mc-splash');
  }
  /* "fully loaded": the page and its pictures are in, the loading screen is gone and the member view is on */
  function appReady() { return document.readyState === 'complete' && !splashUp() && memberOk(); }
  function quietOk() {
    if (!memberOk()) return false;
    if (document.hidden || splashUp() || document.querySelector('.bn-ov')) return false;
    var a = document.activeElement;
    if (a && /^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName)) return false;
    var open = document.querySelectorAll('dialog[open],[aria-modal="true"],.modal.open,.sheet.open,.ov.on,.overlay.on');
    for (var i = 0; i < open.length; i++) { var r = open[i].getBoundingClientRect(); if (r.width && r.height) return false; }
    return true;
  }
  function topBarBottom() {   // the lowest sticky/fixed bar at the top (header, the account page's tab bar)
    var b = 0;
    document.querySelectorAll(CFG.topbar || 'header,.topbar,.an-bar').forEach(function (t) {
      var cs = getComputedStyle(t), r = t.getBoundingClientRect();
      if ((cs.position === 'sticky' || cs.position === 'fixed') && r.height && r.top < 120) b = Math.max(b, r.bottom);
    });
    return b;
  }
  /* a head only peeks from behind something you can see: a filled card, button or panel (not a see-through wrapper) */
  function alpha(c) { var m = /rgba?\(([^)]+)\)/.exec(c || ''); if (!m) return 0; var p = m[1].split(/[ ,\/]+/).filter(Boolean); return p.length > 3 ? parseFloat(p[3]) : 1; }
  function solid(e) {
    var cs = getComputedStyle(e);
    if (cs.visibility === 'hidden' || parseFloat(cs.opacity) < 0.9) return false;
    if (alpha(cs.backgroundColor) >= 0.6 || (cs.backgroundImage && cs.backgroundImage !== 'none')) return true;
    return parseFloat(cs.borderTopWidth) >= 1 && cs.borderTopStyle !== 'none' && alpha(cs.borderTopColor) >= 0.6;
  }
  /* the top edge of e is really showing at these x's (nothing is on top of it there) */
  function edgeShows(e, x0, x1, y) {
    var xs = [x0 + 4, (x0 + x1) / 2, x1 - 4];
    for (var i = 0; i < xs.length; i++) { var h = document.elementFromPoint(xs[i], y + 3); if (!h || (h !== e && !e.contains(h))) return false; }
    return true;
  }
  function overlaps(a, b) { return a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top; }
  function spots(H) {
    var vh = window.innerHeight, vw = document.documentElement.clientWidth, top = topBarBottom() + 8;
    var no = []; document.querySelectorAll(CFG.avoid || '.mmm-cats-open img, #mc-stage').forEach(function (e) { var r = e.getBoundingClientRect(); if (r.width) no.push(r); });
    var out = [];
    document.querySelectorAll(SEL).forEach(function (e) {
      if (e.closest('[hidden]') || e.closest('.ph-peek') || !solid(e)) return;
      var r = e.getBoundingClientRect();
      if (r.width < W + 30 || r.height < 24) return;
      if (r.top - H * 0.8 < top || r.top > vh - 30) return; // the whole head must fit on screen, under the top bar
      var rad = Math.min(parseFloat(getComputedStyle(e).borderTopLeftRadius) || 0, r.width / 2);
      var lo = Math.max(r.left + rad + 8, 6), hi = Math.min(r.right - rad - W - 8, vw - W - 6);   // only the straight part of the edge
      if (hi <= lo) return;
      var x = Math.round(rnd(lo, hi)), box = { left: x, right: x + W, top: r.top - H, bottom: r.top };
      for (var i = 0; i < no.length; i++) if (overlaps(box, no[i])) return;
      if (!edgeShows(e, x, x + W, r.top)) return;
      out.push({ dx: x - r.left, el: e });
    });
    return out;
  }

  /* ---- one peek ---- */
  var busy = false, lastCat = -1;
  function peek(force) {
    if (!memberOk()) return false;
    if (busy || document.querySelector('.ph-peek')) return false;
    if (!force && !quietOk()) return false;
    var ci; do { ci = Math.floor(Math.random() * CATS.length); } while (ci === lastCat && CATS.length > 1);
    lastCat = ci;
    var cat = CATS[ci], H = Math.round(W * cat.ratio), show = Math.round(H * 0.8);
    var list = spots(H); if (!list.length) return false;
    var sp = list[Math.floor(Math.random() * list.length)];
    busy = true;
    var el = sp.el, box = document.createElement('div');
    box.className = 'ph-peek ph-fixed';
    function place() { var r = el.getBoundingClientRect(); box.style.left = Math.round(r.left + sp.dx) + 'px'; box.style.top = Math.round(r.top - H) + 'px'; return r; }
    box.style.width = W + 'px'; box.style.height = H + 'px'; place();
    var btn = document.createElement('button');
    btn.type = 'button'; btn.className = 'ph-head';
    btn.setAttribute('aria-label', cat.name + ' is peeking. Tap to pet ' + cat.name);
    btn.style.height = H + 'px';
    var img = document.createElement('img'); img.src = cat.src; img.alt = ''; img.draggable = false;
    btn.appendChild(img); box.appendChild(btn);
    (CFG.host ? document.querySelector(CFG.host) : document.body).appendChild(box);
    var inT = 900, hold = Math.round(rnd(3200, 5200)), outT = 800, tilt = (Math.random() < 0.5 ? -1 : 1) * rnd(2, 5);
    var from = 'translateY(' + H + 'px)', up = 'translateY(' + (H - show) + 'px)';
    var a = btn.animate([
      { transform: from },
      { transform: up + ' rotate(0deg)', offset: inT / (inT + hold + outT) },
      { transform: up + ' rotate(' + tilt + 'deg)', offset: (inT + hold * 0.5) / (inT + hold + outT) },
      { transform: up + ' rotate(0deg)', offset: (inT + hold) / (inT + hold + outT) },
      { transform: from }
    ], { duration: inT + hold + outT, easing: 'ease-in-out', fill: 'both' });
    var done = false;
    function end() { if (done) return; done = true; box.remove(); busy = false; }
    // the head stays glued to its edge: it moves with the page every frame, and if the edge scrolls under the top bar,
    // off the screen, goes away or gets covered, the head is gone at once (never left hanging in the air)
    var frames = 0;
    (function follow() {
      if (done) return;
      if (!el.isConnected || el.closest('[hidden]')) { end(); return; }
      var r = place();
      if (!r.width || r.top - show < topBarBottom() || r.top > window.innerHeight - 10) { end(); return; }
      if (++frames % 15 === 0) { box.style.visibility = 'hidden'; var ok = edgeShows(el, r.left + sp.dx, r.left + sp.dx + W, r.top); box.style.visibility = ''; if (!ok) { end(); return; } }
      requestAnimationFrame(follow);
    })();
    a.onfinish = end;
    var safety = setTimeout(end, inT + hold + outT + 600);
    // Nolan's rule: tap 1 = meow/purr and +1; tap 2 = no point, the cat warns you; tap 3 = HISS and -1, then it leaves.
    var taps = 0, duckTimer = null, STAY = 2600;
    function duck(delay) {
      clearTimeout(duckTimer);
      duckTimer = setTimeout(function () {
        if (done) return;
        var b = btn.animate([{ transform: up }, { transform: from }], { duration: 700, easing: 'ease-in', fill: 'both' });
        b.onfinish = end; setTimeout(end, 1200);
      }, delay);
    }
    function holdUp() { try { a.cancel(); } catch (e) {} clearTimeout(safety); btn.style.transform = up; }
    btn.addEventListener('click', function (ev) {
      ev.preventDefault();
      if (done || taps >= 3) return;
      taps++;
      var r = btn.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + 6;
      var vw = document.documentElement.clientWidth, sx = r.right + 20 < vw - 24 ? r.right + 16 : r.left - 16, sy = r.top + r.height * 0.3;   // the +1 / -1 goes beside the head
      if (taps === 1) {
        holdUp();
        var s = sound(cat); count(cat, 1, sx, sy);
        pop(x, y, '', s);
        btn.setAttribute('aria-label', cat.name + ' was petted. Once is enough.');
        btn.animate([{ transform: up + ' rotate(0deg)' }, { transform: up + ' rotate(-7deg)' }, { transform: up + ' rotate(6deg)' }, { transform: up + ' rotate(0deg)' }], { duration: 520, easing: 'ease-in-out' });
        duck(STAY);   // stays up a while longer, so a second or third tap is possible
      } else if (taps === 2) {
        holdUp();
        pop(x, y, 'careful…', 'warn');
        btn.classList.add('ph-warn');
        btn.setAttribute('aria-label', cat.name + ' is getting annoyed. One more tap and ' + cat.name + ' hisses.');
        btn.animate([{ transform: up }, { transform: up + ' translateY(4px)' }, { transform: up }], { duration: 300, easing: 'ease-out' });
        duck(STAY);
      } else {
        holdUp();
        if (soundOn()) { try { hiss(cat.pitch); } catch (e) {} }
        count(cat, -1, sx, sy);
        pop(x, y, 'hiss!', 'hiss');
        btn.classList.remove('ph-warn'); btn.classList.add('ph-hiss');
        btn.style.pointerEvents = 'none';
        btn.setAttribute('aria-disabled', 'true');
        btn.setAttribute('aria-label', cat.name + ' hissed.');
        btn.animate([{ transform: up + ' translateX(0)' }, { transform: up + ' translateX(-4px) rotate(-3deg)' }, { transform: up + ' translateX(4px) rotate(3deg)' }, { transform: up + ' translateX(-3px) rotate(-2deg)' }, { transform: up + ' translateX(3px) rotate(2deg)' }, { transform: up + ' translateX(0)' }], { duration: 480, easing: 'linear' });
        duck(1100);
      }
    });
    return true;
  }
  var HEART = '<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path fill="#f39ac0" d="M12 21s-7.5-4.6-9.6-9.2C.9 8.4 3 5 6.4 5c2 0 3.6 1.1 4.6 2.6C12 6.1 13.6 5 15.6 5 19 5 21.1 8.4 19.6 11.8 17.5 16.4 12 21 12 21z"/></svg>';
  var ANGRY = '<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><g stroke="#e0483e" stroke-width="2.6" stroke-linecap="round" fill="none"><path d="M4 9c2.5 0 4-1.5 4-4"/><path d="M20 9c-2.5 0-4-1.5-4-4"/><path d="M4 15c2.5 0 4 1.5 4 4"/><path d="M20 15c-2.5 0-4 1.5-4 4"/></g></svg>';
  function pop(x, y, txt, s) {
    var p = document.createElement('div'); p.className = 'ph-pop'; p.setAttribute('aria-hidden', 'true');
    var icon = s === 'hiss' ? ANGRY : s === 'warn' ? '' : HEART;
    if (s === 'hiss') p.className += ' ph-pop-hiss'; else if (s === 'warn') p.className += ' ph-pop-warn';
    p.innerHTML = icon + '<b></b>'; p.lastChild.textContent = s === 'meow' ? 'meow!' : s === 'purr' ? 'purr…' : txt;
    p.style.left = Math.round(Math.max(40, Math.min(document.documentElement.clientWidth - 40, x))) + 'px';
    p.style.top = Math.round(Math.max(60, y)) + 'px';
    document.body.appendChild(p);
    setTimeout(function () { p.remove(); }, 1600);
  }

  /* ---- pacing: a greeting once the app has fully loaded, then one cat every few minutes ---- */
  var timer = 0, readySince = 0;
  function schedule(at) { clearTimeout(timer); ss(NEXTKEY, at); timer = setTimeout(tick, Math.max(0, at - Date.now())); }
  function tick() {
    if (document.hidden) return;   // picks up again when the app comes back
    var ok = false; try { ok = peek(false); } catch (e) { busy = false; }
    if (ok) schedule(Date.now() + rnd(EVERY[0], EVERY[1]));
    else schedule(Date.now() + RETRY);   // not a good moment (typing, a window open, scrolled away): try again soon
  }
  function greetWhenReady() {
    clearTimeout(timer);
    readySince = 0;
    (function wait() {
      if (document.hidden) return;
      if (!appReady()) { readySince = 0; timer = setTimeout(wait, 400); return; }
      if (!readySince) readySince = Date.now();
      if (Date.now() - readySince < 800) { timer = setTimeout(wait, 200); return; }   // settled, not mid-swap
      ss(GREETKEY, Date.now());
      schedule(Date.now() + rnd(GREET[0], GREET[1]));
    })();
  }
  var hiddenAt = 0;
  function begin() {
    var last = ss(GREETKEY);
    if (!last || Date.now() - last > 6 * 3600000) { greetWhenReady(); return; }   // first page of this visit: greet
    var next = ss(NEXTKEY);   // moving between pages: keep the same pace
    (function wait() { if (!appReady()) { timer = setTimeout(wait, 500); return; } schedule(Math.max(next || 0, Date.now() + rnd(EVERY[0], EVERY[1]) / 3)); })();
  }
  document.addEventListener('visibilitychange', function () {
    if (document.hidden) { hiddenAt = Date.now(); clearTimeout(timer); return; }
    if (hiddenAt && Date.now() - hiddenAt >= AWAY) greetWhenReady();   // back in the app after a while: a fresh greeting
    else schedule(Math.max(ss(NEXTKEY), Date.now() + RETRY));
  });
  window.MMMPeekHeads = { peek: function () { return peek(true); }, nextAt: function () { return ss(NEXTKEY); }, ready: appReady };
  function start() { if (reduce || document.body.hasAttribute('data-no-cats')) return; if (document.readyState === 'complete') begin(); else window.addEventListener('load', begin); }
  if (document.readyState !== 'loading') start(); else document.addEventListener('DOMContentLoaded', start);
})();
