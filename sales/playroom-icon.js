/* playroom-icon v1 (TEST COPY ONLY): a "Play Room" button on the icon Home, right after Giveaways.
   - Its picture is Loki (the approved front art, only cropped) with a ball of pink yarn, on a soft round icon
     like the other titled buttons.
   - Tapping it slides the Play Room in over Home, the same way Wallet does (playroom.html in a frame).
     The Play Room keeps its own bedtime, today's best and game rules; nothing here changes them.
   - "‹ Home" at the top of the Play Room, the house in the menu, or the phone's Back takes you back Home.
     If a game is open, the phone's Back closes the game first, then the Play Room.
   - The corner arrow tab stays on top, so the menu opens over it; picking something in the menu slides it away.
   Reads nothing and sends nothing. */
(function () {
  'use strict';
  var D = document, W = window, B = D.body;
  var grid = D.getElementById('hi-grid');
  if (!B || !grid || W.MMMPlayRoom) return;
  var SRC = 'playroom.html?v=1';

  var css = D.createElement('style');
  css.id = 'pr-css';
  css.textContent = [
    '#hi .hi-app[data-app="play"] .hi-ic{background:linear-gradient(160deg,#ece2ff,#ffdeee)}',
    '#hi .hi-app[data-app="play"] .hi-ic::after{display:none}',
    '#hi .hi-app[data-app="play"] .hi-ic > span:first-child{position:absolute;inset:0;z-index:1;display:block}',
    '#hi .hi-app[data-app="play"] .hi-ic img{display:block;width:100%;height:100%;border-radius:50%}',
    '#pr{position:fixed;inset:0;z-index:60;background:#f6e9f7;transform:translateX(102%);visibility:hidden;',
    '  transition:transform .28s cubic-bezier(.2,.8,.2,1),visibility 0s linear .28s;box-shadow:-12px 0 40px rgba(43,32,110,.22);will-change:transform}',
    '#pr.on{transform:none;visibility:visible;transition:transform .28s cubic-bezier(.2,.8,.2,1),visibility 0s}',
    '#pr iframe{position:absolute;inset:0;width:100%;height:100%;border:0;background:transparent;opacity:0;transition:opacity .15s}',
    '#pr.ready iframe{opacity:1}',
    '#pr-shell{position:absolute;inset:0;pointer-events:none}',
    '#pr.ready #pr-shell{display:none}',
    '#pr-shell .pr-bar{display:flex;align-items:center;gap:10px;min-height:58px;padding:calc(8px + env(safe-area-inset-top)) 46px 8px 12px;box-sizing:border-box;',
    '  background:rgba(246,233,247,.92);border-bottom:1px solid #ead9f2}',
    '.pr-home{flex:none;display:inline-flex;align-items:center;min-height:40px;padding:0 12px 0 9px;border-radius:999px;border:1px solid rgba(155,132,217,.45);',
    '  background:linear-gradient(135deg,#fff,#f6effd);color:#4f3a9a;font:800 14px var(--sans,system-ui);cursor:pointer;white-space:nowrap;pointer-events:auto}',
    '.pr-home span{font-size:20px;line-height:1;margin:-2px 3px 0 0}',
    '#pr-shell h2{margin:0;font:800 21px var(--round,var(--sans,system-ui));color:#3b2f63}',
    '#pr-shell .pr-load{margin:28px auto;width:34px;height:34px;border-radius:50%;border:4px solid #eadff9;border-top-color:#9b6ad8;animation:prspin .8s linear infinite}',
    '@keyframes prspin{to{transform:rotate(360deg)}}',
    'body.pr-open{overflow:hidden}',
    '@media (prefers-reduced-motion:reduce){#pr,#pr.on{transition:none}}'
  ].join('\n');
  D.head.appendChild(css);

  /* ---------- the button ---------- */
  var btn = D.createElement('button');
  btn.type = 'button'; btn.className = 'hi-app'; btn.setAttribute('data-app', 'play'); btn.setAttribute('role', 'listitem');
  btn.innerHTML = '<span class="hi-ic" aria-hidden="true"><span><img src="playroom-icon-192.png?v=1" alt="" width="68" height="68"></span></span><span class="hi-lbl">Play Room</span>';
  btn.setAttribute('aria-label', 'Play Room');
  btn.addEventListener('click', function () { open(); });
  var give = grid.querySelector('.hi-app[data-app="give"]');
  grid.insertBefore(btn, give ? give.nextSibling : null);

  /* ---------- the slide-in ---------- */
  var pr = D.createElement('div');
  pr.id = 'pr'; pr.setAttribute('aria-hidden', 'true'); pr.setAttribute('role', 'dialog'); pr.setAttribute('aria-label', 'Play Room');
  pr.innerHTML = '<div id="pr-shell"><div class="pr-bar"><button type="button" class="pr-home" aria-label="Back to Home"><span aria-hidden="true">\u2039</span>Home</button><h2>Play Room</h2></div><div class="pr-load" aria-label="Loading"></div></div>';
  B.appendChild(pr);
  pr.querySelector('.pr-home').addEventListener('click', function () { close(); });
  try { pr.inert = true; } catch (e) {}

  var frame = null, isOpen = false;
  function load() {
    if (frame) return;
    frame = D.createElement('iframe');
    frame.title = 'Play Room';
    frame.allow = 'autoplay; fullscreen; vibrate';
    frame.addEventListener('load', function () { pr.classList.add('ready'); });
    frame.src = SRC;
    pr.appendChild(frame);
  }
  function open() {
    load();
    if (!isOpen) {
      isOpen = true;
      try { history.pushState({ pg: B.getAttribute('data-pg') || 'home', pr: 1 }, '', location.href); } catch (e) {}
    }
    pr.classList.add('on'); pr.removeAttribute('aria-hidden'); try { pr.inert = false; } catch (e) {}
    B.classList.add('pr-open');
    // the Play Room shows the cats asleep or awake by the clock right now
    try { var w = frame.contentWindow; if (w.__playroom) w.__playroom.refresh(); } catch (e) {}
  }
  function hide() {
    if (!isOpen) return;
    isOpen = false;
    // a game left open closes with the Play Room, so it is not still running underneath
    try { var w = frame.contentWindow; if (w.__playroom) { w.__playroom.close(); w.scrollTo(0, 0); } } catch (e) {}
    pr.classList.remove('on'); pr.setAttribute('aria-hidden', 'true'); try { pr.inert = true; } catch (e) {}
    B.classList.remove('pr-open');
  }
  function close() {
    if (!isOpen) return;
    var stepBack = !!(history.state && history.state.pr);
    hide();
    if (stepBack) { try { history.back(); } catch (e) {} }
  }
  W.addEventListener('popstate', function (e) {
    var s = e.state || {};
    if (!s.pr) hide();
  });
  // Something picked in the menu (the house included) while the Play Room is open: it slides away so that page shows.
  D.addEventListener('click', function (e) {
    if (!isOpen || !e.target.closest) return;
    if (!e.target.closest('#cm-panel') || e.target.closest('.cm-x, .cm-back, .cm-tabs, #cm-open')) return;
    if (!e.target.closest('button, a')) return;
    if (history.state && history.state.pr) { try { history.replaceState({ pg: B.getAttribute('data-pg') || 'home' }, '', location.href); } catch (x) {} }
    hide();
  }, true);
  // Warm the Play Room up a few seconds after Home shows, so it opens quickly when tapped.
  setTimeout(function () {
    try { var l = D.createElement('link'); l.rel = 'prefetch'; l.href = SRC; D.head.appendChild(l); } catch (e) {}
  }, 3000);
  W.MMMPlayRoom = { open: open, close: close, isOpen: function () { return isOpen; } };
})();
