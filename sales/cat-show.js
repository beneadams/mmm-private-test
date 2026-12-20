/* cat-show v3 (catrepair v1): one simple round, the same drawing all the way through. Each cat walks in (legs step with the move),
   sits, says hello and walks off; Kloie gets her shrimp, Loki gets "smack!" words on his rump (no hand). No size change between poses,
   no squeeze/flip when a pose changes, no front-facing grooming, no yarn, no lying down, no two-cat yarn scene.
   cat-show v2 (intro-show v1): the cat show is the front page's opening introduction.
   On the first open of the app (front page), the full show plays once on the opening screen, then the page appears.
   Its drawings are loaded and decoded before the first cat walks in, so nothing jumps in size; Skip ends it at once.
   In the welcome box the cats then just chill (the still cats); the play button there replays the show on request.
   --- v1 notes:
   Aegon, Kloie and Loki take turns: each walks in, sits, says hello, licks a paw and lies down.
   Kloie gets her shrimp, Loki bats the yarn and gets his rump patted, then Aegon and Kloie play with the yarn together.
   Decoration only: it starts after the page has loaded, loads each cat's drawings just before its turn,
   stops counting when the box is off screen, the app is in the background or the Pause button is tapped,
   and stays off with Reduce Motion (the still cats stay then). Until the first drawings arrive the old cats stay. */
(function () {
  'use strict';
  var host = document.getElementById('mc-stage');
  if (!host || !window.fetch || !window.Promise) return;
  try { if (matchMedia('(prefers-reduced-motion: reduce)').matches) return; } catch (e) {}
  var BASE = 'catshow/', V = '?v=1';
  var ORDER = ['aegon', 'kloie', 'loki']; // catrepair v1: no duo scene
  var GROOM = [1, 2, 3, 5, 4, 6, 4, 6, 7, 7, 6, 5, 3, 2, 1];
  var LIE = {
    aegon: [[1, 140], [2, 140], [3, 140], [4, 140], [5, 450], [6, 240], [5, 200], [6, 240], [5, 300], [7, 900], [5, 300], [8, 650], [9, 700], [4, 150], [3, 150], [2, 150], [1, 220]],
    kloie: [[1, 240], [2, 240], [3, 240], [4, 700], [5, 900], [6, 750], [5, 250], [6, 750], [7, 900], [8, 800], [3, 260], [2, 260], [1, 320]],
    loki: [[1, 380], [2, 420], [3, 460], [4, 700], [5, 600], [6, 700], [7, 2300], [6, 500], [8, 800], [4, 420], [3, 450], [2, 450], [1, 450]]
  };
  var CH = 0.56; // a cat's height as a share of the box height
  // anti-shrink: a sitting cat is drawn about as tall as a walking one, so sitting poses are shown a little bigger, easing in as it sits
  function kOf() { return 1; } // catrepair v1: same size in every pose
  // Loki's rump (base of the tail) in each pat drawing: share of the drawing's width, height up from the floor in cat heights
  var RUMP = { 'pat-1': [0.306, 0.594], 'pat-2': [0.334, 0.605], 'pat-3': [0.274, 0.573] };

  var DATA = null, stage, bubble, zzz, hand, hearts, pbtn;
  var userPaused = false, inView = true, runId = 0, where = 'box', built = false, short = false, mix = false;
  function paused() { return document.hidden || (where === 'box' && (userPaused || !inView || !!document.querySelector('#mmm-splash:not(.out)'))); }
  function h(tag, cls, html) { var e = document.createElement(tag); if (cls) e.className = cls; if (html) e.innerHTML = html; return e; }
  function src(f) { return BASE + 'f/' + f + V; }

  // ---- loading: each act's drawings just before it plays ----
  var cache = {};
  function framesOf(act) {
    var out = [];
    function add(set) { for (var k in set) out.push(set[k]); }
    if (act === 'duo') { add(DATA.aegon.duo.frames); add(DATA.kloie.duo.frames); }
    else add(DATA[act].frames);
    return out;
  }
  function load(act) {
    if (!cache[act]) cache[act] = Promise.all(framesOf(act).map(function (f) {
      return new Promise(function (res, rej) { var i = new Image(); i.onload = function () { (i.decode ? i.decode() : Promise.resolve()).then(res, res); }; i.onerror = rej; i.src = src(f); });
    }));
    return cache[act];
  }

  // ---- time that stops while paused ----
  function sleep(ms, id) { return new Promise(function (res, rej) { var acc = 0, last = performance.now(); (function tick() { if (id !== runId) return rej('stop'); var t = performance.now(); if (!paused()) acc += (t - last) * (window.MMM_CS_SPEED || 1); last = t; if (acc >= ms) return res(); setTimeout(tick, Math.max(5, Math.min(30, ms - acc))); })(); }); }
  function tween(ms, fn, id) { return new Promise(function (res, rej) { var acc = 0, last = performance.now(); (function f() { if (id !== runId) return rej('stop'); var t = performance.now(); if (!paused()) acc += (t - last) * (window.MMM_CS_SPEED || 1); last = t; var u = Math.min(1, acc / ms); fn(u); if (u < 1) requestAnimationFrame(f); else res(); })(); }); }
  function easeOut(u) { return 1 - Math.pow(1 - u, 2.2); }
  function ease(u) { return u < 0.5 ? 2 * u * u : 1 - Math.pow(-2 * u + 2, 2) / 2; }
  function lin(u) { return u; }
  function quiet(p) { p.catch(function () {}); return p; }
  function floorY() { return stage.clientHeight * 0.91; }

  // ---- ball of yarn, its loose strand, the shrimp dish ----
  var ballEl, strandPath, dishEl;
  var B = { x: 0, y: 0, rot: 0, sq: 1, D: 30, on: false }, ST = { on: false, ax: 0, ay: 0, taut: false };
  function props() {
    ballEl = h('div', 'cs-prop', '<svg viewBox="-50 -50 100 100" width="100%" height="100%" style="overflow:visible"><g class="y"><circle r="44" fill="#f3b8c6" stroke="#b8697e" stroke-width="3.4"/><path d="M-38 -20C-11 -33 20 -31 40 -11M-42 4C-13 -11 22 -9 43 9M-33 24C-9 11 20 13 35 29M-15 -42C-29 -11 -27 20 -11 42M9 -43C-4 -11 -2 22 13 42M26 -35C15 -9 18 18 29 33" fill="none" stroke="#c97a8f" stroke-width="2.6" stroke-linecap="round"/></g></svg>');
    stage.appendChild(ballEl);
    var sv = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); sv.setAttribute('class', 'cs-strand');
    sv.innerHTML = '<path fill="none" stroke="#c97a8f" stroke-width="2" stroke-linecap="round"/>'; stage.appendChild(sv); strandPath = sv.querySelector('path');
    function shrimp(x, y, s, rot) { return '<g class="sh" transform="translate(' + x + ' ' + y + ') rotate(' + rot + ') scale(' + s + ')"><path d="M-16 4C-18 -12 -2 -20 10 -14C18 -10 20 0 14 8" fill="none" stroke="#a85a3c" stroke-width="11" stroke-linecap="round"/><path d="M-16 4C-18 -12 -2 -20 10 -14C18 -10 20 0 14 8" fill="none" stroke="#f4a07c" stroke-width="8" stroke-linecap="round"/><path d="M-11 -8l5 3M-3 -14l2 5M6 -14l-1 5M13 -7l-4 3" stroke="#d9774f" stroke-width="1.6" stroke-linecap="round"/><path d="M14 8l7 4-2 -8z" fill="#f08a62" stroke="#a85a3c" stroke-width="1.4" stroke-linejoin="round"/><circle cx="-15" cy="1" r="1.3" fill="#4a3f3a"/></g>'; }
    dishEl = h('div', 'cs-prop', '<svg viewBox="-60 -34 120 50" width="100%" height="100%" style="overflow:visible"><ellipse cx="0" cy="6" rx="52" ry="9" fill="#fff" stroke="#9fb7c9" stroke-width="3"/><path d="M-52 6C-46 16 46 16 52 6" fill="#e3eef5" stroke="#9fb7c9" stroke-width="3"/>' + shrimp(-22, -4, 0.95, -12) + shrimp(2, -8, 1, 8) + shrimp(24, -3, 0.9, -4) + '</svg>');
    stage.appendChild(dishEl);
    // the hand that pats Loki: a cartoon hand in a lavender sleeve, reaching in from the top left. Its palm touches at the viewBox origin.
    hand = h('div', 'cs-hand', '<svg viewBox="-180 -110 200 120" width="100%" height="100%" style="overflow:visible"><path d="M-230 -170L-150 -170L-58 -52L-104 -16Z" fill="#d9c8f5" stroke="#8a6cc8" stroke-width="3" stroke-linejoin="round"/><path d="M-70 -64L-48 -38L-92 -6L-112 -30Z" fill="#c4adef" stroke="#8a6cc8" stroke-width="3" stroke-linejoin="round"/><path d="M-66 -46C-46 -50 -24 -38 -4 -28C10 -21 22 -14 21 -6C20 1 9 2 -3 0C-24 -3 -50 -2 -78 -16C-84 -24 -80 -40 -66 -46Z" fill="#f6d5c1" stroke="#a7735d" stroke-width="3" stroke-linejoin="round"/><path d="M-30 -9C-16 -8 -4 -7 9 -4M-33 -17C-18 -16 -3 -14 12 -11M-36 -25C-22 -24 -8 -21 6 -18" fill="none" stroke="#c08a72" stroke-width="2" stroke-linecap="round"/><path d="M-56 -14C-48 -2 -34 3 -22 1" fill="none" stroke="#a7735d" stroke-width="2.6" stroke-linecap="round"/></svg>');
    stage.appendChild(hand);
    hearts = h('div', 'cs-hearts', '<i>&#9829;</i><i>&#9829;</i><i>&#9829;</i>'); stage.appendChild(hearts);
  }
  function drawBall() {
    if (!B.on) { ballEl.style.display = 'none'; strandPath.setAttribute('d', ''); return; }
    ballEl.style.display = 'block'; ballEl.style.width = B.D + 'px'; ballEl.style.height = B.D + 'px';
    ballEl.style.transform = 'translate(' + (B.x - B.D / 2) + 'px,' + (-B.y) + 'px) scale(' + B.sq + ',' + (1 / B.sq) + ')';
    ballEl.querySelector('.y').setAttribute('transform', 'rotate(' + B.rot + ')');
    if (!ST.on) { strandPath.setAttribute('d', ''); return; }
    var fy = floorY(), r = B.D / 2, bx = B.x, by = fy - B.y - r * 0.35, ax = ST.ax, ay = fy - ST.ay - 1;
    if (ST.taut) { strandPath.setAttribute('d', 'M' + ax + ' ' + ay + ' L' + bx + ' ' + by); return; }
    var n = 8, d = 'M' + ax + ' ' + ay;
    for (var i = 1; i <= n; i++) { var t = i / n, x = ax + (bx - ax) * t, y = (i === n ? by : fy - 1 - Math.sin(t * Math.PI * 3) * 1.6 * (1 - t) - (t > 0.85 ? (t - 0.85) / 0.15 * (fy - 1 - by) : 0)); d += ' L' + x.toFixed(1) + ' ' + y.toFixed(1); }
    strandPath.setAttribute('d', d);
  }
  function ballSet(o) { for (var k in o) B[k] = o[k]; drawBall(); }
  function rollTo(x1, ms, id, ez) { ez = ez || easeOut; var x0 = B.x, r0 = B.rot; return tween(ms, function (u) { var x = x0 + (x1 - x0) * ez(u); ballSet({ x: x, rot: r0 + (x - x0) / (B.D / 2) * 57.3 }); }, id); }
  async function squash(id, amt) { amt = amt || 1.18; ballSet({ sq: amt }); await sleep(70, id); ballSet({ sq: 1 / 1.06 }); await sleep(60, id); ballSet({ sq: 1 }); }
  async function arc(x1, y1, peak, ms, id) { var x0 = B.x, y0 = B.y, r0 = B.rot; await tween(ms, function (u) { var x = x0 + (x1 - x0) * u, y = y0 + (y1 - y0) * u + peak * 4 * u * (1 - u); ballSet({ x: x, y: Math.max(0, y), rot: r0 + u * 300 * Math.sign(x1 - x0) }); }, id); }
  async function bounceDown(ms, id) { var y0 = B.y; await tween(ms, function (u) { ballSet({ y: y0 * (1 - u * u) }); }, id); await squash(id, 1.22); await tween(ms * 0.45, function (u) { ballSet({ y: y0 * 0.18 * 4 * u * (1 - u) }); }, id); await squash(id, 1.08); }
  function shrimpLeft(n) { var g = dishEl.querySelectorAll('.sh'); for (var i = 0; i < g.length; i++) g[i].style.display = i < n ? '' : 'none'; }

  // ---- cats ----
  function makeCat(c, opt) {
    opt = opt || {};
    var d = DATA[c], set = opt.duo ? d.duo : d, duo = !!opt.duo;
    var el = h('div', 'cs-cat', '<span class="ci"><span class="cr"><img alt="" draggable="false"></span></span>'); stage.appendChild(el);
    var H = stage.clientHeight * CH * (duo ? set.hs : 1) * (opt.k || 1), W = H * set.ar;
    el.style.width = W + 'px'; el.style.height = H + 'px';
    var ci = el.querySelector('.ci'), cr = el.querySelector('.cr'), img = el.querySelector('img');
    var o = duo ? 0.5 : d.sitC;
    ci.style.transformOrigin = (o * 100) + '% 100%';
    var cat = {
      el: el, W: W, H: H, d: d, fs: set, flip: !!opt.flip, x: 0, k: 1, sx: 1, rot: 0, name: '',
      paint: function () { ci.style.transform = 'scale(' + (this.k * this.sx) + ',' + this.k + ')'; cr.style.transform = this.rot ? 'rotate(' + this.rot + 'deg)' : ''; },
      set: function (n) {
        this.name = n; img.src = src(set.frames[n]);
        var t = (set.tall && set.tall[n]) || 1; img.style.height = (t * 100) + '%';
        this.k = kOf(n, duo); this.paint();
      },
      // a quick squeeze that hides the swap between two poses that don't follow on (replaces the old cross-fade, which showed both drawings at once)
      turn: async function (n, id, flipTo) {
        var me = this;
        if (flipTo !== undefined) { me.flip = flipTo; me.move(me.x); }
        me.sx = 1; me.set(n); // catrepair v1: a plain swap, no squeeze that flattens the cat
        await sleep(60, id);
      },
      move: function (x) { this.x = x; el.style.transform = 'translateX(' + x + 'px)' + (this.flip ? ' scaleX(-1)' : ''); },
      at: function (r) { var l = o + (r - o) * this.k; return this.flip ? this.x + (1 - l) * this.W : this.x + l * this.W; }
    };
    cr.style.transformOrigin = '64% 100%';
    return cat;
  }
  async function walk(cat, x0, x1, id, fast) {
    fast = fast || 1;
    var p = cat.d.pace, ft = cat.d.walk * 1000 * p / fast, speed = cat.W * (cat.fs === cat.d ? 0.42 : 0.4) / (ft * 8 / 1000);
    // catrepair v1: each step of the body goes with its leg drawing (as in the walk the user liked), so the feet don't slide
    var dist = x1 - x0, dur = Math.abs(dist) / speed * 1000, t = 0, k = 0; cat.move(x0);
    while (t < dur) { cat.set('walk-' + (k % 8 + 1)); var step = Math.min(ft, dur - t); await sleep(step, id); t += step; cat.move(x0 + dist * Math.min(1, t / dur)); k++; }
  }
  async function say(cat, id) {
    var d = cat.d; bubble.innerHTML = d.line.replace(d.name, '<b>' + d.name + '</b>'); bubble.classList.add('on');
    await sleep(3000, id); bubble.classList.remove('on'); await sleep(300, id);
  }
  async function groom(cat, id) { var p = cat.d.pace; for (var i = 0; i < GROOM.length; i++) { var g = GROOM[i]; cat.set('groom-' + g); await sleep((g === 7 ? 420 : 300) * p, id); } await sleep(400, id); }
  async function lie(cat, c, id) {
    var p = cat.d.pace, L = LIE[c];
    for (var i = 0; i < L.length; i++) {
      var k = L[i][0], ms = L[i][1]; cat.set('lie-' + k);
      if (c === 'loki' && k === 7) { zzz.style.left = cat.at(0.86) + 'px'; zzz.style.top = (floorY() - cat.H * 0.62) + 'px'; zzz.style.opacity = 1; await sleep(ms * p, id); zzz.style.opacity = 0; }
      else await sleep(ms * p, id);
    }
  }
  async function seq(cat, list, p, id) { for (var i = 0; i < list.length; i++) { cat.set(list[i][0]); await sleep(list[i][1] * p, id); } }
  async function yarnSolo(cat, id) {
    var S = stage.clientWidth, d = cat.d, p = d.pace;
    B.D = cat.H * 0.26; var r = B.D / 2;
    cat.set('play-3'); var hit = cat.at(d.tip[0]) - r * 0.15; cat.set('play-1'); // the swat lands on the near side of the ball
    ballSet({ on: true, x: S + r + 10, y: 0, rot: 0, sq: 1 }); await rollTo(hit, 1500 * p, id); await sleep(600 * p, id);
    cat.set('play-2'); await sleep(260 * p, id); cat.set('play-3'); quiet(squash(id));
    var away = Math.min(S - B.D, hit + S * 0.22), r1 = quiet(rollTo(away, 900, id)); await sleep(260 * p, id); cat.set('play-4'); await sleep(320 * p, id); cat.set('play-1'); await r1;
    await sleep(500 * p, id); await rollTo(hit, 1300 * p, id); await sleep(350 * p, id);
    cat.set('play-2'); await sleep(220 * p, id); cat.set('play-3'); quiet(squash(id));
    var r2 = quiet(rollTo(S + B.D, 800, id, lin)); await sleep(260 * p, id); cat.set('play-4'); await sleep(350 * p, id); cat.set('play-1'); await r2; ballSet({ on: false });
    await sleep(500 * p, id);
  }
  // catrepair v1: the shrimp dish is already waiting; Kloie walks in, creeps up the last bit, eats, and the dish fades away after she leaves
  function dishSize(cat) { var dw = cat.H * 0.5, dh = dw * 50 / 120; dishEl.style.width = dw + 'px'; dishEl.style.height = dh + 'px'; return [dw, dh]; }
  async function kloieIn(cat, center, id) {
    var d = cat.d, p = d.pace, sz = dishSize(cat), dw = sz[0], dh = sz[1];
    cat.move(center); var dx = cat.at(d.mouth) - dw * 0.27; cat.move(-cat.W);
    shrimpLeft(3); dishEl.style.transition = 'opacity .5s'; dishEl.style.opacity = 0; dishEl.style.display = 'block';
    dishEl.style.transform = 'translate(' + dx + 'px,' + (dh * 0.18) + 'px)';
    await sleep(40, id); dishEl.style.opacity = 1; await sleep(500, id);
    var creep = center - cat.W * 0.3;
    await walk(cat, -cat.W, creep, id);
    await walk(cat, creep, center, id, 0.55); // slower: creeping up on the shrimp
    cat.set('eat-1'); await sleep(700 * p, id);
    cat.set('eat-2'); await sleep(700 * p, id);
    async function bite(left) { cat.set('eat-3'); await sleep(260 * p, id); shrimpLeft(left); cat.set('eat-4'); await sleep(320 * p, id); cat.set('eat-5'); await sleep(380 * p, id); cat.set('eat-4'); await sleep(260 * p, id); cat.set('eat-5'); await sleep(420 * p, id); }
    await bite(2); cat.set('eat-6'); await sleep(250 * p, id); await bite(1); cat.set('eat-6'); await sleep(250 * p, id); await bite(0);
    cat.set('eat-6'); await sleep(450 * p, id);
    cat.set('eat-7'); await sleep(900 * p, id); cat.set('eat-8'); await sleep(400, id);
  }
  async function dishAway(id) { if (dishEl.style.display !== 'block') return; dishEl.style.opacity = 0; await sleep(550, id); dishEl.style.display = 'none'; dishEl.style.opacity = 1; }
  // Loki gets pats on the rump: front end down, rump up, tail up, happy squint. No hand: each pat is a "smack!" that pops by his rump as it bounces.
  async function pats(cat, id) {
    var p = cat.d.pace, pose = 'pat-1';
    function target() { var t = RUMP[pose]; return [cat.at(t[0]), floorY() - t[1] * cat.H + cat.H * 0.02]; }
    function heartsOn(on) { if (!on) { hearts.classList.remove('on'); return; } var t = target(); hearts.style.left = cat.at(0.8) + 'px'; hearts.style.top = (floorY() - cat.H * 0.75) + 'px'; hearts.classList.add('on'); }
    function smack(i, lift) {
      var t = target(), fs = Math.max(16, cat.H * 0.13);
      var e = h('div', 'cs-smack', '<span class="ln l1"></span><span class="ln l2"></span><span class="ln l3"></span><b>smack!</b>');
      e.style.fontSize = fs + 'px';
      e.style.left = (t[0] - cat.W * 0.1 - (i % 2 ? fs * 0.3 : 0)) + 'px'; e.style.top = (t[1] - lift + cat.H * (i % 2 ? 0.14 : -0.1)) + 'px';
      e.style.setProperty('--r', (i % 2 ? -10 : 8) + 'deg');
      stage.appendChild(e); setTimeout(function () { e.remove(); }, 900);
    }
    await sleep(400, id); cat.set('pat-1'); pose = 'pat-1'; await sleep(450 * p, id);
    cat.set('pat-2'); pose = 'pat-2'; await sleep(350, id);
    var arcW = (0.64 - RUMP['pat-2'][0]) * cat.W, maxRot = 2.6, lift = 0;
    for (var i = 0; i < 6; i++) {
      if (i === 3) { cat.set('pat-3'); pose = 'pat-3'; }
      if (i === 1) heartsOn(true);
      smack(i, lift); // the pat lands: rump dips a touch...
      await tween(90, function (u) { cat.rot = -maxRot * 0.3 * (1 - u) + 1.2 * u; cat.paint(); }, id);
      await tween(160, function (u) { cat.rot = 1.2 - (1.2 + maxRot) * easeOut(u); cat.paint(); lift = arcW * Math.sin(maxRot * easeOut(u) * Math.PI / 180); }, id); // ...then pushes up for more
      await tween(380, function (u) { cat.rot = -maxRot * (1 - u * 0.7); cat.paint(); lift = arcW * Math.sin(-cat.rot * Math.PI / 180); }, id);
    }
    await sleep(500, id); heartsOn(false);
    await tween(500, function (u) { cat.rot = -maxRot * 0.3 * (1 - u); cat.paint(); }, id);
    cat.rot = 0; cat.paint();
    cat.set('pat-2'); await sleep(500 * p, id); cat.set('pat-1'); await sleep(300 * p, id); cat.set('sit-1'); await sleep(250 * p, id);
  }
  async function show(c, id) {
    var cat = makeCat(c), S = stage.clientWidth, d = cat.d, p = d.pace;
    try {
      var center = S / 2 - cat.W * d.sitC;
      if (c === 'kloie') await kloieIn(cat, center, id);
      else await walk(cat, -cat.W, center, id);
      await seq(cat, [['sit-1', 220], ['sit-2', 200], ['sit-3', 200], ['sit-4', 380]], p, id);
      await say(cat, id);
      if (c === 'loki') {
        await seq(cat, [['sit-3', 220], ['sit-2', 220], ['sit-1', 300]], p, id);
        await pats(cat, id);
        await seq(cat, [['sit-2', 220], ['sit-3', 220], ['sit-4', 300]], p, id);
      }
      await sleep(300 * p, id);
      await seq(cat, [['sit-3', 200], ['sit-2', 200], ['sit-1', 200]], p, id);
      await walk(cat, cat.x, S + 10, id);
      await dishAway(id);
    } finally { cat.el.remove(); bubble.classList.remove('on'); zzz.style.opacity = 0; ballSet({ on: false }); ST.on = false; dishEl.style.display = 'none'; hand.style.display = 'none'; hearts.classList.remove('on'); }
  }
  async function duo(id) {
    var S = stage.clientWidth, Hs = stage.clientHeight, a0 = DATA.aegon.duo, k0 = DATA.kloie.duo;
    var D = Hs * CH * 0.2;
    var wA = Hs * CH * a0.hs * a0.ar, wK = Hs * CH * k0.hs * k0.ar;
    var span = (a0.tips['play-3'] - a0.left) * wA + (k0.tips['play-3'] - k0.left) * wK + 1.5 * D;
    var k = Math.min(1, S * 0.97 / span); D *= k;
    var A = makeCat('aegon', { duo: true, k: k }), K = makeCat('kloie', { duo: true, flip: true, k: k });
    var r = D / 2, ov = 0.55 * r;
    function tA(n) { return A.at(A.fs.tips[n]) + r - ov; }
    function tK(n) { return K.at(K.fs.tips[n]) - r + ov; }
    var xA = S / 2 - 0.75 * D - (r - ov) - A.fs.tips['play-3'] * A.W;
    var xK = S / 2 + 0.75 * D + (r - ov) - (1 - K.fs.tips['play-3']) * K.W;
    try {
      await Promise.all([walk(A, -A.W, xA, id), walk(K, S + 10, xK, id)]);
      await Promise.all([A.turn('play-1', id), K.turn('play-1', id)]); await sleep(450, id);
      B.D = D; ballSet({ on: true, x: tA('play-3'), y: Hs, rot: 0, sq: 1 }); ST.on = false;
      var wig = quiet((async function () { for (var i = 0; i < 3; i++) { K.set('play-8'); await sleep(170, id); K.set('play-1'); await sleep(170, id); } })());
      await bounceDown(520, id); await wig;
      A.set('play-2'); await sleep(260, id); A.set('play-3');
      ST.on = true; ST.taut = false; ST.ax = B.x - r * 0.8; ST.ay = 0; quiet(squash(id));
      var r1 = quiet(rollTo(tK('play-3'), 720, id));
      await sleep(240, id); A.set('play-1'); await sleep(330, id); K.set('play-2'); await sleep(150, id); K.set('play-3'); await r1; quiet(squash(id, 1.1));
      K.set('play-4'); await rollTo(tK('play-4'), 120, id);
      for (var i = 0; i < 4; i++) { ballSet({ rot: B.rot + (i % 2 ? 6 : -6) }); await sleep(120, id); }
      K.set('play-6'); await rollTo(tK('play-6'), 300, id); await sleep(200, id);
      K.set('play-2'); await sleep(240, id); K.set('play-3'); quiet(squash(id));
      var r2 = quiet(rollTo(tA('play-5'), 760, id));
      await sleep(240, id); K.set('play-1');
      A.set('play-8'); await sleep(170, id); A.set('play-1'); await sleep(170, id); A.set('play-8'); await sleep(130, id); A.set('play-5'); await r2; quiet(squash(id, 1.14));
      await sleep(500, id);
      A.set('play-6'); await rollTo(tA('play-6'), 300, id); await sleep(150, id);
      A.set('play-2'); await sleep(220, id); A.set('play-3'); quiet(squash(id));
      var air = K.fs.tips.air, ax = K.at(air[0]) - r * 0.4, ay = air[1] * K.H - r;
      var r3 = quiet(arc(ax, Math.max(0, ay), Hs * 0.16, 620, id));
      await sleep(250, id); A.set('play-1'); await sleep(180, id); K.set('play-7'); await r3; await squash(id, 1.15);
      await bounceDown(300, id);
      K.set('play-5'); await rollTo(tK('play-5'), 220, id);
      await sleep(250, id);
      for (var j = 0; j < 2; j++) {
        A.set('play-3'); ST.ax = A.at(A.fs.tips['play-3']) - 2; ST.taut = false; drawBall(); await sleep(260, id);
        A.set('play-6'); ST.taut = true; ST.ax = A.at(A.fs.tips['play-6']) - 2; ST.ay = 2;
        for (var q = 0; q < 3; q++) { ballSet({ rot: B.rot + (q % 2 ? -8 : 8), x: B.x - 1.5 }); await sleep(90, id); }
        await sleep(200, id);
      }
      K.set('play-1'); ST.taut = false; ST.ay = 0;
      var r4 = quiet(rollTo(tA('play-5'), 480, id)); await sleep(300, id); A.set('play-5'); await r4; quiet(squash(id, 1.12));
      await sleep(450, id);
      K.set('play-8'); await sleep(200, id); K.set('play-1'); await sleep(200, id);
      A.set('play-6'); await rollTo(tA('play-6'), 200, id); A.set('play-2'); await sleep(200, id); A.set('play-3'); quiet(squash(id));
      var r5 = quiet(rollTo(S + D * 2, 1100, id, lin));
      await sleep(350, id);
      await Promise.all([K.turn('walk-1', id, false), (async function () { await sleep(60, id); A.set('walk-1'); })()]);
      await r5; ballSet({ on: false }); ST.on = false;
      await Promise.all([walk(K, K.x, S + 10, id, 1.8), (async function () { await sleep(200, id); await walk(A, A.x, S + 10, id, 1.8); })()]);
    } finally { A.el.remove(); K.el.remove(); ballSet({ on: false }); ST.on = false; }
  }
  async function run(once, list) {
    var order = list || ORDER;
    var id = ++runId;
    try {
      while (true) {
        for (var i = 0; i < order.length; i++) {
          var act = order[i];
          try { await load(act); } catch (e) { continue; } // a drawing didn't load: skip that turn this time round
          if (id !== runId) return;
          quiet(load(order[(i + 1) % order.length]));
          if (act === 'duo') await duo(id); else await show(act, id);
          await sleep(short ? 500 : 1500, id);
        }
        if (once) return id === runId;
        await sleep(4000, id);
      }
    } catch (e) { if (e !== 'stop') { try { console.warn('cat-show', e); } catch (x) {} } }
    return false;
  }

  function build() {
    if (built) return; built = true;
    stage = h('div', 'cs-stage'); stage.setAttribute('aria-hidden', 'true');
    bubble = h('div', 'cs-bubble'); zzz = h('div', 'cs-zzz', '<span>z</span><span>z</span><span>z</span>');
    stage.appendChild(bubble); stage.appendChild(zzz); props();
  }
  function setBtn() { pbtn.classList.toggle('is-paused', userPaused); pbtn.setAttribute('aria-label', userPaused ? 'Watch the cats' : 'Pause the cats'); }
  // ---- the welcome box: still cats chilling; the button plays the show there, and pauses it again ----
  function boxReady() {
    if (pbtn) return;
    where = 'box'; userPaused = true;
    pbtn = h('button', 'cs-pause'); pbtn.type = 'button';
    pbtn.innerHTML = '<svg viewBox="0 0 20 20" aria-hidden="true"><path class="pa" d="M6 4h3v12H6zM11 4h3v12h-3z"/><path class="pl" d="M6 4l10 6-10 6z"/></svg>';
    setBtn();
    pbtn.addEventListener('click', function (e) {
      e.preventDefault(); e.stopPropagation();
      if (!host.classList.contains('cs-on')) {
        build(); where = 'box'; host.insertBefore(stage, pbtn); host.classList.add('cs-on'); userPaused = false; setBtn(); run(); return;
      }
      userPaused = !userPaused; setBtn();
    });
    host.appendChild(pbtn);
    if ('IntersectionObserver' in window) new IntersectionObserver(function (es) { inView = es[es.length - 1].isIntersecting; }, { threshold: 0.2 }).observe(host);
  }

  // ---- the opening introduction: the whole show, once, on the opening screen ----
  // Only on the front page's first-launch intro (splash.js marks it with mmm-sp-intro). The opening screen waits with
  // no cats drawn until the first cat's drawings are decoded; if they aren't in within 4 seconds the still cats show instead.
  function intro(d) {
    var sp = document.getElementById('mmm-splash'), play = sp && sp.querySelector('.sp-play');
    if (!play || !document.documentElement.classList.contains('mmm-sp-intro') || sp.classList.contains('out')) return false;
    function alive() { return !!sp.parentNode && !sp.classList.contains('out'); }
    // the first time the app is opened on this phone: everybody introduces themselves (the full round, shortened);
    // after that each opening is one cat's short hello, picked at random (catrepair v1)
    var first = true; try { first = !localStorage.getItem('mmm-intro-full'); } catch (e) {}
    function seen() { try { localStorage.setItem('mmm-intro-full', '1'); } catch (e) {} }
    var list = ORDER.filter(function (a) { return a !== 'duo'; }); // first time: the three introductions (the yarn duo comes up in later mixes)
    if (!first) { list = ORDER.slice(); /* catrepair v1: later openings = one cat's short hello */ for (var q = list.length - 1; q > 0; q--) { var r = Math.floor(Math.random() * (q + 1)), t = list[q]; list[q] = list[r]; list[r] = t; } list = list.slice(0, 1); }
    document.documentElement.setAttribute('data-intro', first ? 'full' : list.join(','));
    var ok = false;
    Promise.race([load(list[0]).then(function () { ok = true; }), new Promise(function (r) { setTimeout(r, 4000); })]).then(function () {
      if (!alive()) return boxReady();
      if (!ok || !window.mmmSplashHold || !window.mmmSplashHold()) { if (window.mmmSplashStills) window.mmmSplashStills(); return boxReady(); }
      build(); where = 'splash'; short = true; mix = !first; play.classList.add('cs-sp'); play.appendChild(stage);
      var myRun, watch = setInterval(function () {
        if (alive()) return;
        clearInterval(watch); if (where === 'splash') { seen(); runId++; where = 'box'; short = false; mix = false; if (stage.parentNode) stage.parentNode.removeChild(stage); boxReady(); }
      }, 120);
      run(true, list).then(function (finished) {
        clearInterval(watch);
        if (where === 'splash') { seen(); where = 'box'; short = false; mix = false; if (finished && window.mmmIntroFinish) window.mmmIntroFinish(); if (stage.parentNode) stage.parentNode.removeChild(stage); boxReady(); }
      });
    });
    return true;
  }
  function start() { boxReady(); }
  fetch(BASE + 'data.json' + V).then(function (r) { if (!r.ok) throw r.status; return r.json(); }).then(function (d) {
    DATA = d;
    if (!intro(d)) { if (document.readyState === 'complete') start(); else addEventListener('load', start); }
  }).catch(function () { if (window.mmmSplashStills) window.mmmSplashStills(); /* keep the still cats */ });
  window.MMMCatShow = { pause: function (v) { userPaused = v !== false; if (pbtn) setBtn(); }, restart: function () { if (DATA && host.classList.contains('cs-on')) run(); } };
})();
