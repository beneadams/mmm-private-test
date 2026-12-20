/* cats v1: brings the three shop cats (cream tabby, sleepy grey tabby, black-and-white) into the pages.
   Decoration only: no data, no network calls besides three small pictures. Motion stops with Reduce Motion. */
(function () {
  'use strict';
  var NS = 'http://www.w3.org/2000/svg';
  var CATS = {
    cream: { w: 340, h: 432, src: 'cat-cream.webp?v=1', fur: '#f5e2c4', ink: '#2b2622', eyes: [[187.5, 96.5, 4.5, 7.5], [256.5, 86.5, 4.5, 7.5]] },
    tux: { w: 292, h: 429, src: 'cat-tux.webp?v=1', fur: '#47473b', ink: '#141310', eyes: [[85, 84.5, 5, 8.5], [148.5, 92, 5.5, 9]] },
    sleepy: { w: 390, h: 250, src: 'cat-sleepy.webp?v=1' }
  };
  // newcats v1: the same cats as the cat show (Aegon, Kloie, Loki), one drawing each, no eyelids
  CATS.cream = { w: 157, h: 240, src: 'catsnew/aegon-sit.webp?v=1' };
  CATS.tux = { w: 158, h: 239, src: 'catsnew/kloie-sit.webp?v=1' };
  CATS.sleepy = { w: 318, h: 134, src: 'catsnew/loki-lie.webp?v=1' };
  /* nosidecats v1: forward-facing cats (same drawings as the welcome cats) */
  CATS.kloieF = { w: 237, h: 500, src: 'catsopen/kloie-front.webp?v=1' };
  CATS.lokiF = { w: 396, h: 500, src: 'catsopen/loki-front.webp?v=1' };
  var STAR = 'M0,-10C1.4,-1.4 1.4,-1.4 10,0C1.4,1.4 1.4,1.4 0,10C-1.4,1.4 -1.4,1.4 -10,0C-1.4,-1.4 -1.4,-1.4 0,-10Z';

  function n(tag, at, kids) {
    var e = document.createElementNS(NS, tag);
    for (var k in at) if (at[k] != null) e.setAttribute(k, at[k]);
    (kids || []).forEach(function (c) { if (c) e.appendChild(c); });
    return e;
  }
  // One cat as SVG parts placed at x,y (scale s). Eyelids blink; the sleepy one breathes.
  function cat(kind, x, y, s, lidClass) {
    var c = CATS[kind]; s = s || 1;
    var g = n('g', { transform: 'translate(' + x + ' ' + y + ') scale(' + s + ')' });
    var body = n('g', { 'class': kind === 'sleepy' ? 'mc-breathe' : null });
    var img = n('image', { width: c.w, height: c.h, preserveAspectRatio: 'none' });
    img.setAttribute('href', c.src);
    img.setAttributeNS('http://www.w3.org/1999/xlink', 'xlink:href', c.src);
    body.appendChild(img);
    if (c.eyes) {
      var lid = n('g', { 'class': 'mc-lid' + (lidClass ? ' ' + lidClass : '') });
      c.eyes.forEach(function (e) {
        lid.appendChild(n('ellipse', { cx: e[0], cy: e[1], rx: e[2] + 3.5, ry: e[3] + 3, fill: c.fur }));
        lid.appendChild(n('path', { d: 'M' + (e[0] - e[2] - 3) + ' ' + (e[1] + 1) + 'Q' + e[0] + ' ' + (e[1] + 7) + ' ' + (e[0] + e[2] + 3) + ' ' + (e[1] + 1),
          fill: 'none', stroke: c.ink, 'stroke-width': 3.2, 'stroke-linecap': 'round' }));
      });
      body.appendChild(lid);
    }
    g.appendChild(body);
    return g;
  }
  function star(x, y, r, delay, color) {
    return n('path', { d: STAR, transform: 'translate(' + x + ' ' + y + ') scale(' + r / 10 + ')', fill: color || '#fff',
      'class': 'mc-star', style: 'animation-delay:' + delay + 's' });
  }
  function zzz(x, y) {
    return [1, 2, 3].map(function (i) {
      var t = n('text', { x: x, y: y, 'class': 'mc-z z' + i }); t.textContent = 'z'; return t;
    });
  }
  function svg(vb, label, kids) {
    var s = n('svg', { viewBox: vb, 'class': 'mc-svg', role: label ? 'img' : null, 'aria-hidden': label ? null : 'true', focusable: 'false' }, kids);
    if (label) s.appendChild(n('title', {}, [document.createTextNode(label)]));
    return s;
  }
  function one(kind, cls, opt) {
    opt = opt || {};
    var c = CATS[kind], h = opt.cropH || c.h;
    var kids = [cat(kind, 0, 0, 1, opt.lid)];
    if (opt.z) kids = kids.concat(zzz(c.w * 0.62, 40));
    var s = svg('0 0 ' + c.w + ' ' + h, null, kids);
    s.setAttribute('class', 'mc-svg ' + (cls || ''));
    if (opt.z) s.setAttribute('viewBox', '0 -40 ' + c.w + ' ' + (h + 40));
    return s;
  }

  // The live logo: all three cats with twinkling stars. Used by the logo preview page.
  function logo(opt) {
    opt = opt || {};
    var kids = [];
    if (opt.badge) kids.push(n('circle', { cx: 500, cy: 330, r: 470, fill: '#dcd0f3' }));
    kids.push(star(160, 30, 15, 0), star(520, 70, 20, 1.1), star(880, 20, 14, 2.2), star(410, 180, 9, .6), star(940, 250, 11, 1.7), star(40, 300, 10, 2.6), star(620, 250, 8, .3));
    kids.forEach(function (k) { if (k.getAttribute('class') === 'mc-star') { k.setAttribute('stroke', '#b9a6ea'); k.setAttribute('stroke-width', '1.6'); } });
    kids.push(cat('cream', 60, 60, 1), cat('tux', 650, 63, 1, 'd2'), cat('sleepy', 305, 262, 1));
    kids = kids.concat(zzz(560, 300));
    return svg(opt.badge ? '30 -140 940 940' : '30 -20 940 560', opt.label || null, kids);
  }

  function sparkles(box, count, cls) {
    var wrap = document.createElement('div');
    wrap.className = cls; wrap.setAttribute('aria-hidden', 'true');
    var pos = [[6, 8], [88, 6], [14, 46], [93, 40], [4, 78], [96, 74], [30, 4], [70, 3], [50, 94], [22, 92], [80, 90], [60, 52]];
    for (var i = 0; i < Math.min(count, pos.length); i++) {
      var s = svg('-10 -10 20 20', null, [star(0, 0, 10, (i * 0.7) % 3.4, '#ffffff')]);
      s.style.left = pos[i][0] + '%'; s.style.top = pos[i][1] + '%';
      wrap.appendChild(s);
    }
    box.insertBefore(wrap, box.firstChild);
    return wrap;
  }

  function welcome() {
    var w = document.querySelector('.welcome');
    if (!w || w.classList.contains('mc-on') || w.querySelector('.mc-stage')) return; // cats-alive v1 owns the welcome box when it is there
    var img = w.querySelector('img');
    if (!img) return;
    w.classList.add('mc-on');
    sparkles(w, 8, 'mc-stars');
    // the cats sit on either side of the logo, so they follow it whatever size it is
    var row = document.createElement('div');
    row.className = 'mc-lrow';
    img.parentNode.insertBefore(row, img);
    row.appendChild(img);
    row.appendChild(one('cream', 'mc-wl mc-cream'));
    row.appendChild(one('sleepy', 'mc-wl mc-nap1'));
  }
  function peekOver(target, wrapEl) {
    if (!target || !wrapEl || wrapEl.querySelector(':scope > .mc-peek')) return;
    var p = one('kloieF', 'mc-peek', { cropH: 200 }); p.style.width = '56px'; // nosidecats v1
    wrapEl.classList.add(wrapEl === target ? 'mc-peekbars' : 'mc-peekwrap');
    wrapEl.insertBefore(p, wrapEl.firstChild);
  }
  function sky() {
    if (document.querySelector('.mc-sky')) return;
    document.documentElement.classList.add('mc-sky-on');
    var s = sparkles(document.body, 10, 'mc-sky');
    s.querySelectorAll('svg').forEach(function (x) { x.querySelector('path').setAttribute('fill', '#c9b8ef'); });
  }

  // Empty lists get the sleepy cat. Error messages and "Loading" don't.
  var EMPTY = '.empty,.gw-empty,.sh-empty,.vt-empty,.cm-empty';
  function naps() {
    document.querySelectorAll(EMPTY).forEach(function (e) {
      if (e.querySelector('.mc-nap') || e.getAttribute('role') === 'alert') return;
      var t = (e.textContent || '').trim();
      if (!t || /loading|couldn|can.t|error|try again|sign in|join free/i.test(t)) return;
      if (e.offsetParent === null && !e.closest('[hidden]') && e.getClientRects().length === 0) { /* hidden for now; still fine to add */ }
      var nz = one('lokiF', 'mc-nap'); nz.style.width = '64px'; e.insertBefore(nz, e.firstChild); // nosidecats v1
    });
    var act = document.getElementById('activity');
    if (act && !act.querySelector('.mc-nap') && /^nothing yet\.?$/i.test((act.textContent || '').trim())) {
      var nz2 = one('lokiF', 'mc-nap sm'); nz2.style.width = '48px'; act.insertBefore(nz2, act.firstChild); // nosidecats v1
    }
  }

  var queued = false;
  function run() {
    queued = false;
    try {
      welcome();
      var v = document.querySelector('#vision .vision');
      if (v) peekOver(v, document.getElementById('vision'));
      var bars = document.querySelector('#sections .bars');
      if (bars) peekOver(bars, bars);
      naps();
    } catch (e) { /* decoration only: never break the page */ }
  }
  function queue() { if (!queued) { queued = true; requestAnimationFrame(run); } }

  window.MMMCats = { logo: logo, cat: one, sparkles: sparkles };
  function start() {
    if (document.body.hasAttribute('data-no-cats')) return;
    sky();
    run();
    new MutationObserver(queue).observe(document.body, { childList: true, subtree: true });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();
