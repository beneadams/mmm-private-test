/* cats-topbar v1 (catrepair v1): now and then one cat walks along the top bar, behind the words "Magic Mouse Memories",
   sits by the name for a few seconds, then walks on and off the page. Small, behind the text, never blocks a tap.
   Uses the same drawings as the cat show (catshow/f), with the legs stepping in time with the move. */
(function () {
  'use strict';
  var hdr = document.querySelector('header'); if (!hdr || !hdr.querySelector('h1')) return;
  if (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  var BASE = 'catshow/', V = '?v=1', DATA = null, CATS = ['aegon', 'kloie', 'loki'], turn = Math.floor(Math.random() * 3), busy = false;
  function src(f) { return BASE + 'f/' + f + V; }
  var css = document.createElement('style');
  css.textContent = '.tb-lane{position:absolute!important;left:0;right:0;bottom:0;top:0;z-index:-1!important;pointer-events:none;overflow:hidden}' +
    '.tb-cat{position:absolute;bottom:1px;left:0;will-change:transform}' +
    '.tb-cat img{display:block;width:100%;height:100%;filter:saturate(1.18) brightness(1.04) contrast(1.04) drop-shadow(0 1px 1px rgba(0,0,0,.35))}';
  document.head.appendChild(css);
  var lane = document.createElement('div'); lane.className = 'tb-lane'; lane.setAttribute('aria-hidden', 'true'); hdr.insertBefore(lane, hdr.firstChild);
  function sleep(ms) { return new Promise(function (r) { setTimeout(r, ms); }); }
  function splashUp() { var s = document.getElementById('mmm-splash'); return !!(s && s.parentNode && !s.classList.contains('out')); }
  function decode(list) { return Promise.all(list.map(function (f) { var i = new Image(); i.src = src(f); return i.decode ? i.decode().catch(function () {}) : Promise.resolve(); })); }
  async function stroll() {
    if (busy || document.hidden || splashUp()) return; busy = true;
    var c = CATS[turn++ % 3], d = DATA[c]; if (!d) { busy = false; return; }
    var fr = d.frames, walkF = [], sitF = [];
    for (var k = 1; k <= 8; k++) walkF.push(fr['walk-' + k]);
    for (k = 1; k <= 4; k++) sitF.push(fr['sit-' + k]);
    await decode(walkF.concat(sitF));
    var H = Math.max(38, Math.min(52, hdr.clientHeight * 0.7)), W = H * (d.ar || 1.69), ft = d.walk * 1000 * 1.25, stride = W * 0.42 / 8;
    var el = document.createElement('div'); el.className = 'tb-cat'; el.style.width = W + 'px'; el.style.height = H + 'px';
    var img = document.createElement('img'); img.alt = ''; img.src = src(walkF[0]); el.appendChild(img); lane.appendChild(el);
    var x = -W; function put() { el.style.transform = 'translateX(' + x + 'px)'; } put();
    var step = 0;
    async function walkTo(x1) { while (x < x1) { if (!el.parentNode) return; img.src = src(walkF[step++ % 8]); await sleep(ft); x = Math.min(x1, x + stride); put(); } }
    try {
      // sit just past the end of the name, as if rubbing along the words
      var h1 = hdr.querySelector('h1'), r = document.createRange(); r.selectNodeContents(h1);
      var hb = hdr.getBoundingClientRect(), tb = r.getBoundingClientRect();
      var btn = hdr.querySelector('.hbtn, a'), limit = btn ? btn.getBoundingClientRect().left - hb.left - 6 : hb.width - 10;
      var bodyX = Math.min(tb.right - hb.left + H * 0.25, limit - H * 0.25);
      var sitAt = bodyX - W * (d.sitC || 0.54);
      await walkTo(sitAt);
      for (k = 0; k < 4; k++) { img.src = src(sitF[k]); await sleep(220); }
      await sleep(3800);
      for (k = 2; k >= 0; k--) { img.src = src(sitF[k]); await sleep(200); }
      await walkTo(hb.width + 10);
    } finally { el.remove(); busy = false; }
  }
  function loop(first) { setTimeout(function () { stroll().catch(function () { busy = false; }).then(function () { loop(false); }); }, first ? 9000 : 70000 + Math.random() * 50000); }
  fetch(BASE + 'data.json' + V).then(function (r) { if (!r.ok) throw r.status; return r.json(); }).then(function (d) { DATA = d; loop(true); }).catch(function () {});
  window.MMMTopbarCat = function () { if (DATA) return stroll(); };
})();
