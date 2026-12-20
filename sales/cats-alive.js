/* newcats v1: every cat here is now one of the new drawings (catsnew/), the same cats as the cat show.
   onecat v1: no extra peeking cat while the three welcome cats are on screen.
   cats-persona v2 (the original drawings): Aegon (left, the whitish one) is everywhere, Loki (middle, grey) naps and cuddles, Kloie (right, our tabby) bats her yarn and loves shrimp.
   cats-alive v1: the three shop cats live on the front page in place of the logo.
   Calm on purpose: one small move every few seconds, one peek now and then (each cat takes a turn),
   and a soft purr only when a cat is tapped. Sound can be turned off; Reduce Motion keeps everything still. */
(function () {
  'use strict';
  var D = 'cats2/';
  var V = '?v=2';
  var FILE = { cream: '../cats4/cream', tux: 'tux', sleepy: 'sleepy' }; // Aegon's drawing, a little lighter
  var NEWCAT = { cream: 'aegon-sit', tux: 'kloie-sit', sleepy: 'loki-lie' }; // newcats v1
  var KINDS = {
    cream: { name: 'Aegon, our white cat', head: true, lids: { vb: '0 0 340 432', fur: '#f8f1e6', ink: '#2b2622', eyes: [[187.5, 96.5, 4.5, 7.5], [256.5, 86.5, 4.5, 7.5]] }, purr: 1.08 },
    tux: { name: 'Kloie, our tabby', head: true, lids: { vb: '0 0 292 429', fur: '#47473b', ink: '#141310', eyes: [[85, 84.5, 5, 8.5], [148.5, 92, 5.5, 9]] }, purr: 0.94 },
    sleepy: { name: 'Loki, our grey cat', head: false, purr: 0.8 }
  };
  // newcats v1: one drawing per cat, no separate head or eyelids
  KINDS.cream.name = 'Aegon'; KINDS.tux.name = 'Kloie, our calico'; KINDS.sleepy.name = 'Loki, our grey tabby';
  for (var nk in KINDS) { KINDS[nk].head = false; KINDS[nk].lids = null; }
  var ORDER = ['cream', 'tux', 'cream', 'sleepy']; // Aegon gets around the most
  var reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  var SNDKEY = 'mmm-cat-sound';
  function soundOn() { try { return localStorage.getItem(SNDKEY) !== 'off'; } catch (e) { return true; } }

  function h(tag, cls, at) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    for (var k in at || {}) e.setAttribute(k, at[k]);
    return e;
  }
  function img(src) { var i = h('img', '', { src: D + src + V, alt: '', draggable: 'false', decoding: 'async' }); return i; }
  var SVGNS = 'http://www.w3.org/2000/svg';
  function lids(L) {
    var s = document.createElementNS(SVGNS, 'svg');
    s.setAttribute('viewBox', L.vb); s.setAttribute('class', 'mc-lids'); s.setAttribute('aria-hidden', 'true');
    s.setAttribute('preserveAspectRatio', 'none');
    L.eyes.forEach(function (e) {
      var g = document.createElementNS(SVGNS, 'g'); g.setAttribute('class', 'lid');
      var el = document.createElementNS(SVGNS, 'ellipse');
      el.setAttribute('cx', e[0]); el.setAttribute('cy', e[1]); el.setAttribute('rx', e[2] + 3.5); el.setAttribute('ry', e[3] + 3); el.setAttribute('fill', L.fur);
      var p = document.createElementNS(SVGNS, 'path');
      p.setAttribute('d', 'M' + (e[0] - e[2] - 3) + ' ' + (e[1] + 1) + 'Q' + e[0] + ' ' + (e[1] + 7) + ' ' + (e[0] + e[2] + 3) + ' ' + (e[1] + 1));
      p.setAttribute('fill', 'none'); p.setAttribute('stroke', L.ink); p.setAttribute('stroke-width', '3.2'); p.setAttribute('stroke-linecap', 'round');
      g.appendChild(el); g.appendChild(p); s.appendChild(g);
    });
    return s;
  }
  function zz() {
    var s = document.createElementNS(SVGNS, 'svg'); s.setAttribute('class', 'mc-zz'); s.setAttribute('aria-hidden', 'true');
    ['z', 'z'].forEach(function (t, i) { var x = document.createElementNS(SVGNS, 'text'); x.setAttribute('x', i * 6); x.setAttribute('y', 30); x.textContent = t; s.appendChild(x); });
    return s;
  }
  // One cat, built from layers (body, head, ears) so parts can move on their own.
  function makeCat(kind) {
    var k = KINDS[kind];
    if (NEWCAT[kind]) { // newcats v1
      var nb = h('button', 'mc-c mc-new mc-' + kind, { type: 'button', 'aria-label': 'Pet ' + k.name, 'data-kind': kind });
      var nbd = h('span', 'mc-bd'); nb.appendChild(nbd);
      nbd.appendChild(h('img', '', { src: 'catsnew/' + NEWCAT[kind] + '.webp?v=1', alt: '', draggable: 'false', decoding: 'async' }));
      if (kind === 'sleepy') nb.appendChild(zz());
      return nb;
    }
    var b = h('button', 'mc-c mc-' + kind, { type: 'button', 'aria-label': 'Pet ' + k.name, 'data-kind': kind });
    var bd = h('span', 'mc-bd'); b.appendChild(bd);
    bd.appendChild(img(FILE[kind] + '-body.webp'));
    var holder = bd;
    if (k.head) { var hd = h('span', 'mc-hd'); bd.appendChild(hd); hd.appendChild(img(FILE[kind] + '-head.webp')); holder = hd; }
    [0, 1].forEach(function (i) { var e = h('span', 'mc-ear e' + i); e.appendChild(img(FILE[kind] + '-ear' + i + '.webp')); holder.appendChild(e); });
    if (k.lids) holder.appendChild(lids(k.lids));
    if (kind === 'sleepy') b.appendChild(zz());
    return b;
  }

  /* ---- small moves ---- */
  function once(el, cls, ms) { if (reduce) return; el.classList.remove(cls); void el.offsetWidth; el.classList.add(cls); setTimeout(function () { el.classList.remove(cls); }, ms); }
  function blink(c) { if (reduce || !KINDS[c.dataset.kind].lids) return; c.classList.add('bl'); setTimeout(function () { c.classList.remove('bl'); }, 160); }
  function twitch(c) { var e = c.querySelectorAll('.mc-ear'); if (!e.length) return; once(e[Math.random() < 0.5 ? 0 : 1], 'tw', 750); }
  function tilt(c) {
    var hd = c.querySelector('.mc-hd'); if (!hd || reduce) return;
    hd.classList.remove('tl', 'tr'); hd.classList.add(Math.random() < 0.5 ? 'tl' : 'tr');
    setTimeout(function () { hd.classList.remove('tl', 'tr'); }, 2600 + Math.random() * 1500);
  }
  function busy(c, ms) { if (c.dataset.busy) return true; c.dataset.busy = '1'; setTimeout(function () { delete c.dataset.busy; }, ms); return false; }
  function cat(k) { return stageCats.filter(function (c) { return c.dataset.kind === k; })[0]; }
  function idle(c) {
    if (c.dataset.busy) return;
    var kind = c.dataset.kind, r = Math.random();
    if (kind === 'sleepy') { if (r < 0.5) twitch(c); else if (r < 0.75) snuggle(c); return; }   // Loki: mostly naps
    if (kind === 'tux') {                                                                      // Kloie: eyes on the string
      if (r < 0.3) watch(c); else if (r < 0.62) pounce(c); else if (r < 0.82) twitch(c); else blink(c);
      return;
    }
    if (r < 0.32) zoom(c); else if (r < 0.52) tilt(c); else if (r < 0.75) twitch(c); else blink(c);  // Aegon: off he goes
  }

  /* ---- personalities ---- */
  function anim(el, frames, ms, ease) { try { return el.animate(frames, { duration: ms, easing: ease || 'ease-in-out' }); } catch (e) { return null; } }
  // Kloie watches her string, head tipped toward it
  function watch(c) {
    var hd = c.querySelector('.mc-hd'); if (!hd || reduce) return;
    hd.classList.remove('tl', 'tl'); hd.classList.add('tl'); blink(c);
    setTimeout(function () { hd.classList.remove('tl'); }, 2600);
  }
  // Kloie crouches, wiggles and bats the string
  function pounce(c) {
    if (reduce || busy(c, 2200)) return;
    var hd = c.querySelector('.mc-hd'); if (hd) { hd.classList.remove('tl'); hd.classList.add('tl'); }
    anim(c, [
      { transform: 'none' },
      { transform: 'translate(0,2px) scale(1.02,.95)', offset: .25 },
      { transform: 'translate(-1px,2px) scale(1.02,.95)', offset: .33 },
      { transform: 'translate(1px,2px) scale(1.02,.95)', offset: .41 },
      { transform: 'translate(-7px,-12px) rotate(-5deg) scale(.98,1.04)', offset: .58 },
      { transform: 'translate(-3px,0) rotate(-1deg)', offset: .78 },
      { transform: 'none' }], 1500);
    setTimeout(function () { var t = toy; if (t) { t.classList.remove('hit'); void t.offsetWidth; t.classList.add('hit'); setTimeout(function () { t.classList.remove('hit'); }, 1600); } }, 860);
    setTimeout(function () { if (hd) hd.classList.remove('tl'); }, 2000);
  }
  // Aegon zips across the box and back, leaving little paw prints
  var PAW = '<svg viewBox="0 0 20 20" width="11" height="11"><g fill="#b9a6ea"><ellipse cx="10" cy="13" rx="4.6" ry="3.8"/><circle cx="4.6" cy="8" r="2"/><circle cx="8" cy="4.6" r="2"/><circle cx="12" cy="4.6" r="2"/><circle cx="15.4" cy="8" r="2"/></g></svg>';
  function zoom(c) {
    var st = c.parentNode; if (reduce || !st || busy(c, 4200)) return;
    var cr0 = c.getBoundingClientRect(), sr0 = st.getBoundingClientRect(), dir = (cr0.left + cr0.width / 2 < sr0.left + sr0.width / 2) ? -1 : 1;
    var dist = dir * Math.round(st.clientWidth * 0.46), hop = [];
    for (var i = 0; i <= 6; i++) hop.push({ transform: 'translate(' + (-dist * i / 6) + 'px,' + (i % 2 ? -9 : 0) + 'px) rotate(' + (i % 2 ? -4 * dir : 0) + 'deg)', offset: i / 6 * 0.38 });
    hop.push({ transform: 'translate(' + -dist + 'px,0)', offset: 0.6 });
    for (var j = 1; j <= 4; j++) hop.push({ transform: 'translate(' + (-dist + dist * j / 4) + 'px,' + (j % 2 ? -7 : 0) + 'px)', offset: 0.6 + j / 4 * 0.36 });
    hop.push({ transform: 'none', offset: 1 });
    c.style.zIndex = 3;
    var a = anim(c, hop, 3600, 'linear');
    setTimeout(function () { var hd = c.querySelector('.mc-hd'); if (hd) { var tc = dir < 0 ? 'tl' : 'tr'; hd.classList.add(tc); setTimeout(function () { hd.classList.remove(tc); }, 700); } blink(c); }, 1500);
    setTimeout(function () { c.style.zIndex = ''; }, 3700);
    // paw prints along the floor
    var cr = c.getBoundingClientRect(), sr = st.getBoundingClientRect(), x0 = cr.left - sr.left + cr.width / 2;
    for (var p = 1; p <= 4; p++) (function (p) {
      setTimeout(function () {
        var e = h('span', 'mc-paw', { 'aria-hidden': 'true' }); e.innerHTML = PAW;
        e.style.left = Math.round(x0 - dist * p / 4 - 5) + 'px'; e.style.bottom = (p % 2 ? 0 : 6) + 'px';
        st.appendChild(e); setTimeout(function () { e.remove(); }, 2400);
      }, p * 300);
    })(p);
  }
  // Loki shifts a little closer to Kloie and sighs
  function snuggle(c) {
    if (reduce || busy(c, 4200)) return;
    anim(c, [{ transform: 'none' }, { transform: 'translate(5px,0) scale(1.015,.985)', offset: .35 }, { transform: 'translate(5px,0) scale(1.015,.985)', offset: .7 }, { transform: 'none' }], 4000);
  }
  // Now and then Loki wakes just enough to tussle with Kloie, then goes back to sleep
  function scrap() {
    var l = cat('sleepy'), ch = cat('tux'), st = l && l.parentNode;
    if (reduce || !l || !ch || l.dataset.busy || ch.dataset.busy || document.hidden) return;
    busy(l, 2600); busy(ch, 2600);
    anim(l, [{ transform: 'none' }, { transform: 'translate(8px,-2px) rotate(4deg)', offset: .2 }, { transform: 'translate(2px,0) rotate(-1deg)', offset: .4 }, { transform: 'translate(8px,-2px) rotate(4deg)', offset: .6 }, { transform: 'none' }], 1800);
    anim(ch, [{ transform: 'none' }, { transform: 'translate(-3px,-7px) rotate(-5deg)', offset: .25 }, { transform: 'translate(2px,0) rotate(3deg)', offset: .45 }, { transform: 'translate(-3px,-6px) rotate(-4deg)', offset: .65 }, { transform: 'none' }], 1800);
    if (st && !st.querySelector('.mc-bub')) { var sr = st.getBoundingClientRect(), lr = l.getBoundingClientRect(); bubble(st, 'mrrp! play?', lr.left - sr.left + lr.width * 0.75, lr.top - sr.top + 4); }
  }
  // A shrimp turns up by Kloie, and she cannot keep calm about it
  var SHRIMP = '<svg viewBox="0 0 40 30" width="30" height="23"><path d="M33 9c-2-6-12-8-19-4C7 9 5 17 9 22c2 3 6 4 9 2-3-1-5-3-4-6 1-4 6-5 9-3 3 2 2 6 0 7 6 1 11-4 10-13z" fill="#f7a58f" stroke="#c96a55" stroke-width="1.6" stroke-linejoin="round"/><path d="M17 8c1 3 0 6-2 8M23 7c1 3 1 6-1 8M28 8c0 3-1 5-2 7" stroke="#e98670" stroke-width="1.3" fill="none" stroke-linecap="round"/><circle cx="31" cy="9" r="1.4" fill="#3a2a2a"/><path d="M33 7c3-3 5-3 7-2M33 8c3-1 5 0 6 1" stroke="#c96a55" stroke-width="1" fill="none" stroke-linecap="round"/><path d="M9 22l-6 3 2-5" fill="#f7a58f" stroke="#c96a55" stroke-width="1.4" stroke-linejoin="round"/></svg>';
  function shrimp() {
    var ch = cat('tux'), st = ch && ch.parentNode;
    if (reduce || !ch || !st || ch.dataset.busy || document.hidden || st.querySelector('.mc-shrimp')) return;
    busy(ch, 4200);
    var cr = ch.getBoundingClientRect(), sr = st.getBoundingClientRect();
    var s = h('span', 'mc-shrimp', { 'aria-hidden': 'true' }); s.innerHTML = SHRIMP;
    s.style.left = Math.round(cr.left - sr.left - 26) + 'px';
    st.appendChild(s);
    var hd = ch.querySelector('.mc-hd');
    setTimeout(function () { if (hd) { hd.classList.remove('tl'); hd.classList.add('tr'); } blink(ch); }, 500);
    setTimeout(function () {
      // the shrimp dance: a quick excited wiggle and two happy hops
      anim(ch, [{ transform: 'none' }, { transform: 'translate(0,-10px) rotate(-4deg)', offset: .14 }, { transform: 'translate(0,0) rotate(3deg)', offset: .28 },
        { transform: 'translate(2px,0) rotate(-3deg)', offset: .36 }, { transform: 'translate(-2px,0) rotate(3deg)', offset: .44 }, { transform: 'translate(2px,0) rotate(-3deg)', offset: .52 },
        { transform: 'translate(-4px,-12px) rotate(-4deg)', offset: .68 }, { transform: 'translate(-8px,0) rotate(0)', offset: .84 }, { transform: 'none' }], 1900);
      if (!st.querySelector('.mc-bub')) bubble(st, 'SHRIMP?!', cr.left - sr.left + cr.width * 0.35, cr.top - sr.top + 4);
      hearts(st, cr.left - sr.left + cr.width * 0.35, cr.top - sr.top + 10, 3);
    }, 1000);
    setTimeout(function () { s.classList.add('gone'); }, 2400);   // ...and it is gone
    setTimeout(function () { s.remove(); if (hd) hd.classList.remove('tr'); }, 3200);
  }

  /* ---- the purr (made in the browser, no sound files) ---- */
  var ac = null;
  function purr(rate) {
    if (!soundOn()) return;
    try {
      if (!ac) { var AC = window.AudioContext || window.webkitAudioContext; if (!AC) return; ac = new AC(); }
      if (ac.state === 'suspended') ac.resume();
      var t = ac.currentTime, dur = 1.25, n = Math.floor(ac.sampleRate * dur);
      var buf = ac.createBuffer(1, n, ac.sampleRate), d = buf.getChannelData(0), last = 0;
      for (var i = 0; i < n; i++) { last = (last + 0.04 * (Math.random() * 2 - 1)) / 1.04; d[i] = last * 3.2; }
      var src = ac.createBufferSource(); src.buffer = buf;
      var lp = ac.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 340 * rate; lp.Q.value = 0.8;
      var am = ac.createGain(); am.gain.value = 0.5;
      var lfo = ac.createOscillator(); lfo.frequency.value = 25 * rate;
      var depth = ac.createGain(); depth.gain.value = 0.5; lfo.connect(depth); depth.connect(am.gain);
      var env = ac.createGain();
      env.gain.setValueAtTime(0.0001, t);
      env.gain.exponentialRampToValueAtTime(0.16, t + 0.18);
      env.gain.setValueAtTime(0.16, t + 0.45);
      env.gain.exponentialRampToValueAtTime(0.05, t + 0.62);
      env.gain.exponentialRampToValueAtTime(0.15, t + 0.8);
      env.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      src.connect(lp); lp.connect(am); am.connect(env); env.connect(ac.destination);
      src.start(t); lfo.start(t); src.stop(t + dur); lfo.stop(t + dur);
    } catch (e) { /* sound is a nice extra only */ }
  }

  /* ---- hearts and bubbles ---- */
  var HEART = '<svg viewBox="0 0 24 24" width="16" height="16"><path fill="#f39ac0" d="M12 21s-7.5-4.6-9.6-9.2C.9 8.4 3 5 6.4 5c2 0 3.6 1.1 4.6 2.6C12 6.1 13.6 5 15.6 5 19 5 21.1 8.4 19.6 11.8 17.5 16.4 12 21 12 21z"/></svg>';
  function hearts(host, x, y, count) {
    if (reduce) return;
    for (var i = 0; i < count; i++) {
      var s = h('span', 'mc-heart', { 'aria-hidden': 'true' });
      s.innerHTML = HEART;
      s.style.left = (x - 8 + (i - (count - 1) / 2) * 12) + 'px'; s.style.top = (y - 8) + 'px';
      s.style.setProperty('--dx', ((i - (count - 1) / 2) * 10) + 'px');
      s.style.animationDelay = (i * 0.18) + 's';
      host.appendChild(s);
      setTimeout(function (el) { return function () { el.remove(); }; }(s), 2800);
    }
  }
  function bubble(host, text, x, y, tail) {
    var b = h('div', 'mc-bub', { 'aria-hidden': 'true' });
    b.textContent = text; host.appendChild(b);
    var w = b.offsetWidth, hw = host.clientWidth || document.documentElement.clientWidth;
    var left = Math.max(4, Math.min(x - w / 2, hw - w - 4));
    b.style.left = left + 'px'; b.style.top = (y - b.offsetHeight - 8) + 'px';
    b.style.setProperty('--tail', Math.max(12, Math.min(w - 12, x - left)) + 'px');
    setTimeout(function () { b.remove(); }, reduce ? 2200 : 2700);
    return b;
  }
  var PURRS = { cream: 'prrrp! hi!', tux: 'purrr… shrimp?', sleepy: 'zzz… purr' };
  function pet(c, host) {
    purr(KINDS[c.dataset.kind].purr);
    if (!c.dataset.busy) once(c, 'pet', 1150);
    if (c.dataset.kind !== 'sleepy') { blink(c); setTimeout(function () { blink(c); }, 260); }
    var hr = host.getBoundingClientRect(), cr = c.getBoundingClientRect();
    var x = cr.left - hr.left + cr.width / 2, y = cr.top - hr.top + (c.dataset.kind === 'sleepy' ? cr.height * 0.25 : cr.height * 0.12);
    if (!host.querySelector('.mc-bub')) bubble(host, PURRS[c.dataset.kind], x, y);
    hearts(host, x, y - 6, c.dataset.kind === 'sleepy' ? 3 : 2);
  }

  /* ---- the welcome scene ---- */
  var stageCats = [], toy = null;
  function stage() {
    var st = document.getElementById('mc-stage');
    if (!st || st.dataset.on) return null;
    st.dataset.on = '1';
    st.setAttribute('role', 'group');
    st.setAttribute('aria-label', 'Our three shop cats. Tap one to pet it.');
    st.appendChild(h('span', 'mc-floor', { 'aria-hidden': 'true' }));
    ['cream', 'sleepy', 'tux'].forEach(function (k) {
      var c = makeCat(k); st.appendChild(c); stageCats.push(c);
      c.addEventListener('click', function () { pet(c, st); });
    });
    toy = h('span', 'mc-toy', { 'aria-hidden': 'true' });
    toy.innerHTML = '<svg viewBox="0 0 24 60" width="24" height="60"><path d="M12 0C11 14 13 26 12 44" stroke="#b49fe0" stroke-width="1.6" fill="none" stroke-linecap="round"/><circle cx="12" cy="49" r="7.5" fill="#f6b5cf" stroke="#d983a8" stroke-width="1.2"/><path d="M6 46c3 2 9 2 12 0M5.5 51c4 2 9 2 13-1M9 42.5c1 4 1 9-1 13" stroke="#d983a8" stroke-width="1" fill="none" stroke-linecap="round"/></svg>';
    st.appendChild(toy);
    var w = st.closest('.welcome');
    if (w) {
      w.classList.add('mc-alive');
      if (window.MMMCats && MMMCats.sparkles && !w.querySelector('.mc-stars')) { try { MMMCats.sparkles(w, 8, 'mc-stars'); } catch (e) {} }
      var snd = h('button', 'mc-snd', { type: 'button', 'aria-pressed': soundOn() ? 'true' : 'false', 'aria-label': 'Cat purr sound' });
      snd.innerHTML = '<svg class="on" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 9v6h4l5 4V5L8 9z" fill="currentColor"/><path d="M16.5 8.5a5 5 0 0 1 0 7M19 6a8.5 8.5 0 0 1 0 12"/></svg>' +
        '<svg class="off" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 9v6h4l5 4V5L8 9z" fill="currentColor"/><path d="M17 9l5 6M22 9l-5 6"/></svg>';
      snd.title = 'Purr sound on or off';
      snd.addEventListener('click', function () {
        var on = !soundOn();
        try { localStorage.setItem(SNDKEY, on ? 'on' : 'off'); } catch (e) {}
        snd.setAttribute('aria-pressed', on ? 'true' : 'false');
        if (on) purr(1);
      });
      w.appendChild(snd);
    }
    return st;
  }

  /* ---- the occasional peek ---- */
  function home() {
    var pg = document.body.getAttribute('data-pg');
    return !!document.getElementById('mc-stage') && (!pg || pg === 'home') && !document.hidden;
  }
  /* away from the welcome box (the shop pages, the wallet and the rest) a cat only peeks in now and then from the side,
     never over a form being typed in, the opening screen, or anything open on top of the page */
  function quietOk() {
    if (document.hidden || document.getElementById('mmm-splash')) return false;
    var a = document.activeElement;
    if (a && /^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName)) return false;
    var open = document.querySelectorAll('dialog[open],[aria-modal="true"],.modal.open,.sheet.open,.ov.on,.overlay.on');
    for (var i = 0; i < open.length; i++) { var r = open[i].getBoundingClientRect(); if (r.width && r.height) return false; }
    return true;
  }
  function visible(el) {
    if (!el) return null;
    var r = el.getBoundingClientRect(), vh = window.innerHeight;
    if (!r.width || !r.height || el.closest('[hidden]')) return null;
    if (getComputedStyle(el).display === 'none') return null;
    return r.top > 110 && r.top < vh - 60 ? r : null;
  }
  function cards() {
    var list = ['#news-btn', '#pg-info .card', '#notify-card', '#sections .bars', '#new .latest', '.notify', '.a2hs'];
    var out = [];
    list.forEach(function (s) { document.querySelectorAll(s).forEach(function (e) { var r = visible(e); if (r && r.width > 160) out.push({ el: e, r: r }); }); });
    return out;
  }
  /* onecat v1: while the three welcome cats are on screen, no copy of them peeks in too */
  function stageInView() {
    var st = document.getElementById('mc-stage');
    if (!st || document.hidden) return false;
    var r = st.getBoundingClientRect();
    if (!r.width || !r.height) return false;
    var vh = window.innerHeight || document.documentElement.clientHeight;
    return Math.min(r.bottom, vh) - Math.max(r.top, 0) > 24;
  }
  var retract = null;
  function onView() { if (retract && stageInView()) retract(); }
  window.addEventListener('scroll', onView, { passive: true });
  window.addEventListener('resize', onView);
  var turn = 0, spotTurn = 0, peeking = false;
  var SPOTS = ['right', 'card', 'left', 'news', 'bottom'];
  var spot0 = null;
  function peek(opt) { return; /* nosidecats v1: the side-looking peeking cats are retired; members get the forward-facing peeking heads (peek-heads.js) */
    var away = typeof opt === 'boolean' ? opt : !!(opt && opt.away); if (typeof opt === 'boolean') opt = null;
    if (peeking || stageInView()) return; // onecat v1
    if (away) { if (!quietOk()) return; opt = opt || {}; if (!opt.spot) opt.spot = spotTurn % 2 ? 'left' : 'right'; } else if (!home()) return;
    var kind = (opt && opt.kind) || ORDER[turn % ORDER.length];
    if (opt && opt.spot) spot0 = opt.spot;
    var spot = spot0 || SPOTS[spotTurn % SPOTS.length]; spot0 = null;
    var vw = document.documentElement.clientWidth, vh = window.innerHeight;
    var target = null;
    if (spot === 'news' || spot === 'card') {
      var cs = cards();
      if (spot === 'news') target = cs.filter(function (c) { return c.el.id === 'news-btn'; })[0];
      if (!target && cs.length) target = cs[(turn + spotTurn) % cs.length];
      if (!target) spot = (turn % 2) ? 'left' : 'right';
    }
    turn++; spotTurn++;
    peeking = true;
    var c = makeCat(kind);
    var box = h('div', 'mc-pk'), pw = h('div', 'mc-pw');
    box.setAttribute('aria-hidden', 'true');
    c.tabIndex = -1;
    pw.appendChild(c); box.appendChild(pw);
    var W = kind === 'sleepy' ? 128 : 64, ratio = { cream: 240 / 157, tux: 239 / 158, sleepy: 134 / 318 }[kind], H = W * ratio; // newcats v1
    c.style.width = W + 'px'; c.style.height = H + 'px';
    var from, to = 'translate(0,0)', bub = null, sx = 0, sy = 0, mode = 'fixed';
    if (kind === 'sleepy') {
      // the sleepy cat scoots in sideways, head first, and naps a moment
      var vis = Math.round(W * 0.45);
      if (target) {
        mode = 'abs';
        var r = target.r, top = r.top + window.scrollY - H + 4;
        box.className = 'mc-pk abs';
        box.style.cssText = 'left:' + (r.left + 6) + 'px;top:' + top + 'px;width:' + (r.width - 12) + 'px;height:' + H + 'px';
        pw.style.cssText = 'right:0;top:0;width:' + W + 'px;height:' + H + 'px';
        from = 'translate(' + (W + 8) + 'px,0)'; to = 'translate(-' + Math.round(r.width * 0.12) + 'px,0)';
        sx = r.right - 6 - W * 0.7 - r.width * 0.12; sy = r.top - H + 18;
      } else {
        var y = Math.round(vh * (0.35 + Math.random() * 0.3));
        var right = spot !== 'left';
        box.style.cssText = (right ? 'right:0;' : 'left:0;') + 'top:' + y + 'px;width:' + vis + 'px;height:' + H + 'px';
        pw.style.cssText = (right ? 'left:0;' : 'right:0;') + 'top:0;width:' + W + 'px;height:' + H + 'px';
        if (!right) pw.className = 'mc-pw flip';
        from = 'translate(' + (right ? vis : -vis) + 'px,0)';
        sx = right ? vw - vis * 0.6 : vis * 0.6; sy = y + 4;
      }
    } else if (spot === 'left' || spot === 'right') {
      // leans in from the side of the screen, head first
      var vis2 = Math.round(H * 0.42), y2 = Math.round(vh * (0.3 + Math.random() * 0.35));
      var R = spot === 'right';
      box.style.cssText = (R ? 'right:0;' : 'left:0;') + 'top:' + y2 + 'px;width:' + vis2 + 'px;height:' + W + 'px';
      pw.className = 'mc-pw ' + (R ? 'rot-r' : 'rot-l');
      c.style.transformOrigin = '0 0';
      c.style.transform = R ? 'translate(0,' + W + 'px) rotate(-90deg)' : 'translate(' + H + 'px,0) rotate(90deg)';
      pw.style.cssText = (R ? 'left:0;' : 'right:0;') + 'top:0;width:' + H + 'px;height:' + W + 'px';
      from = 'translate(' + (R ? vis2 : -vis2) + 'px,0)';
      sx = R ? vw - vis2 - 4 : vis2 + 4; sy = y2 + 4;
    } else {
      // pops its head up from the bottom of the screen, or from behind a card
      var vis3 = Math.round(H * 0.45), left, top3;
      if (target) {
        mode = 'abs';
        var rr = target.r;
        left = Math.round(rr.left + rr.width * (turn % 2 ? 0.74 : 0.62));
        left = Math.min(left, rr.right - W - 8);
        top3 = rr.top + window.scrollY - vis3;
        box.className = 'mc-pk abs';
        sy = rr.top - vis3;
      } else {
        left = turn % 2 ? vw - W - 18 : 18;
        top3 = null; sy = vh - vis3;
      }
      box.style.cssText = 'left:' + left + 'px;' + (top3 == null ? 'bottom:0;' : 'top:' + top3 + 'px;') + 'width:' + W + 'px;height:' + vis3 + 'px';
      pw.style.cssText = 'left:0;top:0;width:' + W + 'px;height:' + H + 'px';
      from = 'translate(0,' + vis3 + 'px)';
      sx = left + W / 2;
    }
    document.body.appendChild(box);
    var hold = 4200, inT = 1400, outT = 1300;
    var anim = pw.animate([{ transform: from }, { transform: to, offset: inT / (inT + hold + outT) }, { transform: to, offset: (inT + hold) / (inT + hold + outT) }, { transform: from }],
      { duration: inT + hold + outT, easing: 'ease-in-out', fill: 'both' });
    var done = false;
    retract = function () { retract = null; if (done) return; if (bub) { bub.remove(); bub = null; } try { var t = anim.currentTime || 0, out0 = inT + hold; if (t < out0) anim.currentTime = t < inT ? out0 + (outT * (1 - t / inT)) : out0; } catch (e) { end(); } }; // onecat v1
    function end() { if (done) return; done = true; retract = null; box.remove(); if (bub) bub.remove(); peeking = false;
      if (kind === 'cream' && (spot === 'left' || spot === 'right') && !(opt && opt.again) && !stageInView() && Math.random() < 0.6) setTimeout(function () { try { peek({ kind: 'cream', spot: spot === 'left' ? 'right' : 'left', again: 1 }); } catch (e) { peeking = false; } }, 1200); }
    anim.onfinish = end;
    setTimeout(end, inT + hold + outT + 400);
    // a little hello near the news, now and then
    setTimeout(function () {
      if (done) return;
      blink(c);
      if (spot === 'news' && target) {
        var layer = h('div', '', { 'aria-hidden': 'true' });
        layer.style.cssText = 'position:absolute;left:0;top:0;width:100%;height:0;z-index:7;pointer-events:none';
        document.body.appendChild(layer);
        bub = layer;
        bubble(layer, target.el.id === 'news-btn' ? (kind === 'cream' ? 'meow! news inside' : kind === 'tux' ? 'meow… see what’s new' : 'mrrow… news') : 'meow', Math.max(70, Math.min(vw - 70, sx)), sy + window.scrollY + 4);
      } else if (Math.random() < 0.5) twitch(c);
    }, inT + 300);
    setTimeout(function () { if (!done) blink(c); }, inT + 2600);
    pw.addEventListener('click', function () {
      purr(KINDS[kind].purr);
      var cr = c.getBoundingClientRect();
      var layer = h('div', '', { 'aria-hidden': 'true' });
      layer.style.cssText = 'position:fixed;inset:0;z-index:7;pointer-events:none';
      document.body.appendChild(layer);
      hearts(layer, cr.left + cr.width / 2, cr.top + cr.height / 2, 2);
      setTimeout(function () { layer.remove(); }, 3000);
      try { anim.currentTime = Math.max(anim.currentTime, inT + hold - 300); } catch (e) {}
    });
  }

  /* ---- a quiet written "meow" by a section title now and then (text only, no sound) ---- */
  var MEOWS = [['#news-btn .nb-tx b', 'meow! news'], ['#new > h2', 'meow'], ['#sections > h2', 'meow'], ['#news-btn .nb-tx b', 'meow'], ['#pg-info h2', 'meow']];
  var meowTurn = 0;
  function textRect(el) { try { var rg = document.createRange(); rg.selectNodeContents(el); var rs = rg.getClientRects(); var r = rs[rs.length - 1]; if (r && r.width) return r; } catch (e) {} return el.getBoundingClientRect(); }
  function meow() {
    if (!home() || peeking || document.querySelector('.mc-meow,.mc-pk,.mc-splash,#mmm-splash')) return;
    for (var i = 0; i < MEOWS.length; i++) {
      var m = MEOWS[(meowTurn + i) % MEOWS.length], el = document.querySelector(m[0]);
      var r = el && visible(el.closest('button,section') || el) && textRect(el);
      if (!r || !r.width || r.top < 90 || r.bottom > window.innerHeight - 40) continue;
      meowTurn += i + 1;
      var vw = document.documentElement.clientWidth;
      var t = h('span', 'mc-meow', { 'aria-hidden': 'true' });
      t.innerHTML = '<svg viewBox="0 0 20 20" width="12" height="12"><g fill="#b9a6ea"><ellipse cx="10" cy="13" rx="4.6" ry="3.8"/><circle cx="4.6" cy="8" r="2"/><circle cx="8" cy="4.6" r="2"/><circle cx="12" cy="4.6" r="2"/><circle cx="15.4" cy="8" r="2"/></g></svg><i></i>';
      t.lastChild.textContent = m[1];
      document.body.appendChild(t);
      var tw = t.offsetWidth, left = r.right + 8;
      if (left + tw > vw - 8) left = Math.max(8, vw - tw - 8);
      t.style.left = Math.round(left) + 'px'; t.style.top = Math.round(r.top + window.scrollY + r.height / 2 - t.offsetHeight / 2 - (left < r.right ? r.height : 0)) + 'px';
      setTimeout(function () { t.remove(); }, 3600);
      return;
    }
  }

  function awayLoop() {
    // away from the front page: the first peek after about 25 seconds, then one every 45-75 seconds
    (function aloop(first) {
      setTimeout(function () { try { if (!home()) peek(true); } catch (e) { peeking = false; } aloop(false); }, first ? 25000 : 45000 + Math.random() * 30000);
    })(true);
  }
  function start() {
    if (document.body.hasAttribute('data-no-cats')) return;
    var st = stage();
    if (!st) { if (!reduce) awayLoop(); return; }
    if (reduce) return; // still cats, no peeks, no idle moves
    awayLoop();
    // one small move every 4-7 seconds, by one cat at a time
    (function loop() {
      setTimeout(function () {
        if (!document.hidden) { var r = Math.random(); idle(cat(r < 0.42 ? 'cream' : r < 0.84 ? 'tux' : 'sleepy')); }
        loop();
      }, 4000 + Math.random() * 3000);
    })();
    // Kloie's shrimp: first after 16 seconds, then every 50-80 seconds; Loki tussles with her every 70-110 seconds
    (function sloop(first) { setTimeout(function () { try { shrimp(); } catch (e) {} sloop(false); }, first ? 16000 : 50000 + Math.random() * 30000); })(true);
    (function tloop(first) { setTimeout(function () { try { scrap(); } catch (e) {} tloop(false); }, first ? 38000 : 70000 + Math.random() * 40000); })(true);
    // a written meow by a section title: first after 25 seconds, then every 55-85 seconds
    (function mloop(first) { setTimeout(function () { try { meow(); } catch (e) {} mloop(false); }, first ? 25000 : 55000 + Math.random() * 30000); })(true);
    // a peek now and then: the first after 9 seconds, then every 22-32 seconds; the cats take turns
    (function ploop(first) {
      setTimeout(function () { try { peek(); } catch (e) { peeking = false; } ploop(false); }, first ? 9000 : 22000 + Math.random() * 10000);
    })(true);
  }
  window.MMMCatsAlive = { stageInView: stageInView, peek: function (o) { peeking = false; peek(o); }, purr: purr, zoom: function () { zoom(cat('cream')); }, pounce: function () { pounce(cat('tux')); }, shrimp: shrimp, scrap: scrap, meow: meow, snuggle: function () { snuggle(cat('sleepy')); } };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();
