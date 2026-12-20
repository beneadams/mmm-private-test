/* refresh-fx v1: a clear cue on every refresh / check-again button.
   Tap: the button presses in. While the page is fetching: a spinning ring and
   "Refreshing..." (or "Checking..."). When it is done: a short "Updated" (or
   "Checked") with a check mark, then the normal label again. If the request
   failed, the label simply comes back and the page shows its own message.
   Works with buttons that get redrawn after the refresh: the new button flashes "Updated".
   Add data-rfx to any new button to get the same cue. */
(function () {
  if (window.MMMRefreshFx) return;
  var SEL = '[data-rfx],#rq-refresh,[data-refresh],#mb-refresh,#zem-check,#refresh,[data-a="refresh"],[data-act="refresh_tracking"]';
  var MIN = 650, GRACE = 180, MAX = 25000, DONE_MS = 1300;
  var sessions = [];

  var css = '.rfx-btn{transition:transform .12s ease,filter .12s ease,opacity .12s ease;-webkit-tap-highlight-color:transparent}' +
    '.rfx-btn:active,.rfx-btn.rfx-press{transform:scale(.94);filter:brightness(.92)}' +
    '.rfx-busy{cursor:progress;opacity:.92}' +
    '.rfx-busy::before,.rfx-done::before{content:"";display:inline-block;vertical-align:-2px;margin-right:7px;box-sizing:border-box}' +
    '.rfx-busy::before{width:13px;height:13px;border-radius:50%;border:2px solid currentColor;border-right-color:transparent;animation:rfx-spin .7s linear infinite}' +
    '.rfx-done::before{width:6px;height:11px;border:solid currentColor;border-width:0 2.5px 2.5px 0;transform:rotate(45deg);margin:0 9px 0 3px;vertical-align:0}' +
    '.rfx-done{animation:rfx-pop .35s ease}' +
    '@keyframes rfx-spin{to{transform:rotate(360deg)}}' +
    '@keyframes rfx-pop{0%{transform:scale(.94)}60%{transform:scale(1.05)}100%{transform:scale(1)}}' +
    '@media (prefers-reduced-motion:reduce){.rfx-busy::before{animation-duration:2s}.rfx-done,.rfx-btn:active,.rfx-btn.rfx-press{animation:none;transform:none}}';
  function addCss() { if (document.getElementById('rfx-css')) return; var s = document.createElement('style'); s.id = 'rfx-css'; s.textContent = css; (document.head || document.documentElement).appendChild(s); }
  addCss();

  // Count the requests a tap starts, so the cue lasts exactly as long as the work.
  var inner = window.fetch;
  if (typeof inner === 'function') {
    window.fetch = function () {
      var live = sessions.filter(function (s) { return !s.closed; });
      live.forEach(function (s) { s.n++; s.k = (s.k || 0) + 1; s.saw = true; clearTimeout(s.t); });
      var nth = live.map(function (s) { return s.k; });
      var p;
      try { p = inner.apply(this, arguments); } catch (e) { live.forEach(function (s) { s.bad = true; settle(s); }); throw e; }
      // Only the tap's own first request, or a server/network failure, counts as "didn't work";
      // a side request that answers 404 (a feature that's off) doesn't.
      Promise.resolve(p).then(function (r) { live.forEach(function (s, i) { if (r && r.ok === false && (nth[i] === 1 || r.status >= 500)) s.bad = true; settle(s); }); },
        function () { live.forEach(function (s) { s.bad = true; settle(s); }); });
      return p;
    };
  }
  function settle(s) { s.n = Math.max(0, s.n - 1); if (!s.n) { clearTimeout(s.t); s.t = setTimeout(function () { finish(s); }, GRACE); } }

  function keyOf(b) {
    if (b.id) return '#' + b.id;
    var attrs = ['data-rfx', 'data-refresh', 'data-a', 'data-act'];
    for (var i = 0; i < attrs.length; i++) if (b.hasAttribute(attrs[i])) return '[' + attrs[i] + (b.getAttribute(attrs[i]) ? '="' + b.getAttribute(attrs[i]) + '"' : '') + ']';
    return '';
  }
  function words(label) { return /updates/i.test(label) ? ['Checking\u2026', 'Up to date'] : /^\s*check/i.test(label) ? ['Checking\u2026', 'Checked'] : ['Refreshing\u2026', 'Updated']; }
  function setText(b, t) { b.textContent = t; }

  function start(b) {
    if (b.classList.contains('rfx-busy')) return;
    var label = b.classList.contains('rfx-done') && b.dataset.rfxLabel ? b.dataset.rfxLabel : b.textContent, w = words(label);
    var s = { b: b, key: keyOf(b), label: label, w: w, n: 0, saw: false, bad: false, closed: false, at: Date.now() };
    sessions.push(s);
    b.classList.add('rfx-btn', 'rfx-busy'); b.classList.remove('rfx-done'); delete b.dataset.rfxLabel;
    b.setAttribute('aria-busy', 'true');
    if (!b.style.minWidth) { s.mw = true; b.style.minWidth = b.offsetWidth + 'px'; }
    setText(b, w[0]);
    // Nothing fetched at all (an instant redraw): still show the cue briefly.
    s.t = setTimeout(function () { if (!s.saw) finish(s); }, MIN);
    s.iv = setInterval(function () { follow(s); }, 60);
    s.max = setTimeout(function () { s.bad = true; s.n = 0; finish(s); }, MAX);
  }
  // A list that redraws itself replaces the button: carry the spinner over to the new copy.
  function follow(s) {
    if (s.closed || s.b.isConnected || !s.key) return;
    var nb = null; try { nb = document.querySelector(s.key); } catch (e) {}
    if (!nb || nb === s.b) return;
    s.b = nb; s.label = nb.textContent;
    nb.classList.add('rfx-btn', 'rfx-busy'); nb.classList.remove('rfx-done'); nb.setAttribute('aria-busy', 'true');
    s.mw = !nb.style.minWidth; if (s.mw) nb.style.minWidth = nb.offsetWidth + 'px';
    setText(nb, s.w[0]);
  }
  function finish(s) {
    if (s.closed) return;
    follow(s);
    if (s.n) return;
    var wait = MIN - (Date.now() - s.at);
    if (wait > 0) { clearTimeout(s.t); s.t = setTimeout(function () { finish(s); }, wait); return; }
    s.closed = true; clearTimeout(s.t); clearTimeout(s.max); clearInterval(s.iv);
    sessions = sessions.filter(function (x) { return x !== s; });
    var b = s.b;
    if (b.isConnected) {
      b.classList.remove('rfx-busy'); b.removeAttribute('aria-busy');
      setText(b, s.label);
      if (s.mw) b.style.minWidth = '';
      if (!s.bad) flash(b, s.label, s.w[1], s.key);
      return;
    }
    // The list was redrawn: flash the new copy of the button.
    if (s.bad || !s.key) return;
    var nb = null; try { nb = document.querySelector(s.key); } catch (e) {}
    if (nb && nb.offsetParent !== null) flash(nb, nb.textContent, s.w[1], s.key);
  }
  function flash(b, label, doneWord, key) {
    var until = Date.now() + DONE_MS;
    function on(x, lab) {
      x.classList.add('rfx-btn', 'rfx-done');
      x._rfxMw = !x.style.minWidth; if (x._rfxMw) x.style.minWidth = x.offsetWidth + 'px';
      x.dataset.rfxLabel = lab; setText(x, doneWord);
    }
    function off(x) {
      if (!x.classList.contains('rfx-done')) return;
      x.classList.remove('rfx-done'); setText(x, x.dataset.rfxLabel || label); delete x.dataset.rfxLabel; if (x._rfxMw) x.style.minWidth = '';
    }
    on(b, label);
    // If the list redraws again while "Updated" shows, keep showing it on the new copy.
    var iv = setInterval(function () {
      if (Date.now() >= until) { clearInterval(iv); if (b.isConnected) off(b); return; }
      if (b.isConnected || !key) return;
      var nb = null; try { nb = document.querySelector(key); } catch (e) {}
      if (nb && nb !== b && !nb.classList.contains('rfx-busy')) { b = nb; on(b, nb.textContent); }
    }, 60);
  }

  function hit(e) { var t = e.target; return t && t.closest ? t.closest(SEL) : null; }
  // Pressed look right under the finger (also on iPhone, where :active is unreliable).
  document.addEventListener('pointerdown', function (e) { var b = hit(e); if (!b || b.disabled) return; b.classList.add('rfx-btn', 'rfx-press'); }, true);
  ['pointerup', 'pointercancel', 'pointerleave'].forEach(function (ev) {
    document.addEventListener(ev, function (e) { var b = hit(e); if (b) b.classList.remove('rfx-press'); }, true);
  });
  // Capture phase: runs before the button's own handler, so its first request is counted.
  document.addEventListener('click', function (e) {
    var b = hit(e); if (!b) return;
    b.classList.remove('rfx-press');
    if (b.disabled || b.getAttribute('aria-disabled') === 'true') return;
    start(b);
  }, true);

  window.MMMRefreshFx = { selector: SEL, start: start };
})();
