/* home-icons v1 (PREVIEW ONLY): on the preview's account pages, every way Home goes back to the icon Home preview. */
(function () {
  'use strict';
  var HOME = 'home-icons.html';
  function isHome(a) { var h = a.getAttribute('href'); return h === './' || h === '/' || h === 'index.html' || h === './index.html'; }
  document.addEventListener('click', function (e) {
    var t = e.target.closest && e.target.closest('#tb-back, a[href]');
    if (!t) return;
    if (t.id === 'tb-back' || (t.tagName === 'A' && isHome(t))) { e.preventDefault(); e.stopImmediatePropagation(); location.href = HOME; return; }
    var h = t.tagName === 'A' && t.getAttribute('href');
    if (h && /^\.\/#\w+$/.test(h)) { e.preventDefault(); e.stopImmediatePropagation(); location.href = HOME + h.slice(2); }
  }, true);
  // Menu: "Favorite items" right under Shop.
  new MutationObserver(function () {
    var nav = document.querySelector('#tb-menu nav'); if (!nav || nav.querySelector('.hi-fav-link')) return;
    var shop = [].filter.call(nav.querySelectorAll('a'), function (a) { return /#shop$/.test(a.getAttribute('href') || ''); })[0];
    if (!shop) return;
    var f = shop.cloneNode(true); f.classList.add('hi-fav-link'); f.setAttribute('href', HOME + '#app-fav');
    var spans = f.querySelectorAll('span');
    if (spans.length >= 2) { spans[0].textContent = '\u2665\uFE0F'; spans[spans.length - 1].textContent = 'Favorite items'; } else f.textContent = '\u2665\uFE0F Favorite items';
    f.addEventListener('click', function (e) { e.preventDefault(); e.stopImmediatePropagation(); location.href = HOME + '#app-fav'; }, true);
    shop.parentNode.insertBefore(f, shop.nextSibling);
  }).observe(document.body, { childList: true, subtree: true });
  function label() { var b = document.querySelector('#tb-back .tb-bt'); if (b) { b.textContent = 'Home'; var bb = document.getElementById('tb-back'); bb.hidden = false; bb.setAttribute('aria-label', 'Back to Home'); } }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', label); else label();
  setTimeout(label, 600);
})();
