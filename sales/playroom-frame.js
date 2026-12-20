/* playroom-frame v1 (TEST COPY ONLY): runs inside the Play Room when it slides in over the icon Home.
   Adds a "‹ Home" button to the Play Room's top bar (and to a game's bar) and leaves room on the right
   for the corner arrow tab. Opened on its own, the page is unchanged. Reads nothing and sends nothing. */
(function () {
  'use strict';
  var D = document, W = window, P = null;
  try { if (W.parent !== W && W.parent.MMMPlayRoom) P = W.parent.MMMPlayRoom; } catch (e) {}
  if (!P) return;
  D.documentElement.classList.add('pr-inner');
  var st = D.createElement('style');
  st.textContent = [
    'html.pr-inner .top{padding-right:46px}',
    'html.pr-inner .top .wrap{padding-left:12px}',
    'html.pr-inner #stage .bar{padding-right:46px}',
    '.pr-home{flex:none;display:inline-flex;align-items:center;min-height:40px;padding:0 12px 0 9px;border-radius:999px;border:1px solid rgba(155,132,217,.45);',
    '  background:linear-gradient(135deg,#fff,#f6effd);color:#4f3a9a;font:800 14px system-ui,-apple-system,sans-serif;cursor:pointer;white-space:nowrap}',
    '.pr-home span{font-size:20px;line-height:1;margin:-2px 3px 0 0}'
  ].join('\n');
  D.head.appendChild(st);
  var wrap = D.querySelector('.top .wrap');
  if (!wrap) return;
  var b = D.createElement('button');
  b.type = 'button'; b.className = 'pr-home'; b.id = 'pr-home'; b.setAttribute('aria-label', 'Back to Home');
  b.innerHTML = '<span aria-hidden="true">\u2039</span>Home';
  b.addEventListener('click', function () { P.close(); });
  wrap.insertBefore(b, wrap.firstChild);
})();
