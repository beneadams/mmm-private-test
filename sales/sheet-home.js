/* sheet-home v1 (TEST COPY ONLY): Giveaways, Shows & markets and Custom orders slide in the same way as Wallet.
   - Their slide-in sits above the top bar (Giveaways used to slide in underneath it, so its title and close button
     were hidden and the page looked broken).
   - A "‹ Home" button on the left takes you back ("‹ Back" when it was opened from a shop page); the old × is hidden.
   - The corner arrow tab stays on top and opens the menu over it; anything picked in the menu slides it away.
   - The phone's Back button slides it away too.
   Reads nothing and sends nothing. */
(function () {
  'use strict';
  var D = document, W = window, B = D.body;
  if (!B || !D.getElementById('hi')) return;
  var SHEETS = [['gw', 'Giveaways'], ['sh', 'Shows & markets'], ['co', 'Custom orders']];
  var css = D.createElement('style');
  css.id = 'sheet-home-css';
  css.textContent = [
    '.gw-scrim,.sh-scrim,.co-scrim{z-index:60!important}',
    '.gw-panel,.sh-panel,.co-panel{z-index:61!important}',
    '.gw-top,.sh-top,.co-top{padding-right:50px!important;padding-left:12px!important;min-height:58px;box-sizing:border-box}',
    '.gw-x,.sh-x,.co-x{display:none!important}',
    '.sk-home{flex:none;display:inline-flex;align-items:center;min-height:40px;padding:0 12px 0 9px;border-radius:999px;border:1px solid rgba(155,132,217,.45);',
    '  background:linear-gradient(135deg,#fff,#f6effd);color:#4f3a9a;font:800 14px var(--sans,system-ui);cursor:pointer;white-space:nowrap}',
    '.sk-home span{font-size:20px;line-height:1;margin:-2px 3px 0 0}'
  ].join('\n');
  D.head.appendChild(css);

  var openName = null;
  function panelOf(k) { return D.querySelector('.' + k + '-panel'); }
  function isOn(p) { return !!(p && p.classList.contains('on') && !p.hidden); }
  function closeSheet(k) { var p = panelOf(k), x = p && p.querySelector('.' + k + '-x'); if (x && isOn(p)) x.click(); }
  function label(btn) {
    var home = (B.getAttribute('data-pg') || 'home') === 'home';
    btn.lastChild.textContent = home ? 'Home' : 'Back';
    btn.setAttribute('aria-label', home ? 'Back to Home' : 'Back');
  }
  function wire(k) {
    var p = panelOf(k); if (!p || p.getAttribute('data-sk')) return;
    p.setAttribute('data-sk', '1');
    var top = p.querySelector('.' + k + '-top'); if (!top) return;
    var b = D.createElement('button');
    b.type = 'button'; b.className = 'sk-home';
    b.innerHTML = '<span aria-hidden="true">\u2039</span>Home';
    b.addEventListener('click', function () { closeSheet(k); });
    top.insertBefore(b, top.firstChild);
    new MutationObserver(function () {
      var on = isOn(p);
      if (on && openName !== k) {
        openName = k; label(b);
        try { history.pushState({ pg: B.getAttribute('data-pg') || 'home', sheet: k }, '', location.href); } catch (e) {}
      } else if (!on && openName === k) {
        openName = null;
        if (history.state && history.state.sheet === k) {
          history.back();
        }
      }
    }).observe(p, { attributes: true, attributeFilter: ['class', 'hidden'] });
  }
  // the sheets are built the first time they open
  new MutationObserver(function () { SHEETS.forEach(function (s) { wire(s[0]); }); }).observe(B, { childList: true });
  SHEETS.forEach(function (s) { wire(s[0]); });

  // phone's Back: slide the open sheet away
  W.addEventListener('popstate', function (e) {
    var s = e.state || {};
    if (openName && s.sheet !== openName) { var k = openName; openName = null; closeSheet(k); }
  });
  // Something picked in the menu while a sheet is open: the sheet slides away so that page shows.
  D.addEventListener('click', function (e) {
    if (!openName || !e.target.closest) return;
    if (!e.target.closest('#cm-panel') || e.target.closest('.cm-x, .cm-back, .cm-tabs, #cm-open')) return;
    if (!e.target.closest('button, a')) return;
    var k = openName; openName = null;
    if (history.state && history.state.sheet === k) { try { history.replaceState({ pg: B.getAttribute('data-pg') || 'home' }, '', location.href); } catch (x) {} }
    closeSheet(k);
  }, true);
})();
