/* member-pages v1: members get separate pages instead of one long home page.
   Home = welcome + news (and how buying works / our vision). #shop = Shop by section,
   #items = the item list with categories and search. Visitors who haven't joined keep the
   locked home page exactly as before. Everything else (voting, custom orders, shows, ideas,
   Member Hub, wallet) opens from the Menu. */
(function () {
  'use strict';
  var B = document.body, $ = function (s) { return document.querySelector(s); };
  var PAGES = { home: 1, shop: 1, items: 1, favs: 1 }; /* fav-page v1: #favorites = all the items this member hearted */
  var page = 'home', lastCat = 'all';
  function member() { return B.classList.contains('mmm-member'); }
  function catBtn(c) { return document.querySelector('#cats [data-cat="' + c + '"]'); }
  function setCat(c) {
    if (window.MMMSetCat) { window.MMMSetCat(c); return; }
    var q = $('#q'); if (q && q.value) { q.value = ''; q.dispatchEvent(new Event('input')); }
    var b = catBtn(c); if (b) b.click();
  }
  function heads() {
    var h = $('#browse h2'), s = $('#browse > .sub');
    if (h) h.textContent = page === 'home' ? 'News & updates' : 'Browse';
    if (s) s.textContent = page === 'home' ? 'Announcements, drops and what\u2019s coming next.' : 'Pick a category, or search by name.';
  }
  function apply(p, opts) {
    opts = opts || {};
    if (!member()) p = 'home';
    if (!PAGES[p]) p = 'home';
    var was = page; page = p;
    B.setAttribute('data-pg', p);
    heads();
    if (member()) {
      if (p === 'home') setCat('news');
      else if (p === 'items') setCat(opts.cat || (was === 'items' ? lastCat : 'all'));
    }
    if (p === 'items' && opts.cat) lastCat = opts.cat;
    if (!opts.keepScroll) window.scrollTo(0, 0);
  }
  function hashPage() {
    var h = location.hash;
    if (/^#(shop|sections|new|loved)$/.test(h)) return 'shop';
    if (/^#(items|browse)$/.test(h) || /^#item-/.test(h)) return 'items';
    if (h === '#favorites') return 'favs';
    if (h === '' || h === '#' || h === '#home' || h === '#news') return 'home';
    return null; // menu, custom order, shows and other links open over the current page
  }
  function go(p, cat) {
    var h = p === 'home' ? location.pathname + location.search : p === 'favs' ? '#favorites' : '#' + p;
    if (p === 'items' && cat) lastCat = cat;
    history.pushState({ pg: p, cat: cat || null }, '', h);
    apply(p, { cat: cat });
  }
  window.addEventListener('popstate', function (e) {
    var p = (e.state && e.state.pg) || hashPage();
    if (p) apply(p, { cat: e.state && e.state.cat, keepScroll: /^#item-/.test(location.hash) });
  });
  window.addEventListener('hashchange', function () {
    var p = hashPage();
    if (p && p !== page) apply(p, { keepScroll: /^#item-/.test(location.hash) });
  });

  // Top bar on the shop and item pages: Back, and the page name.
  var bar = document.createElement('div');
  bar.className = 'pg-bar'; bar.id = 'pg-bar';
  bar.innerHTML = '<button type="button" class="pg-back" id="pg-back">\u2039 <span>Home</span></button><b id="pg-title">Shop</b>';
  var main = $('main'); if (main) main.insertBefore(bar, main.firstChild);
  $('#pg-back').onclick = function () {
    var to = page === 'items' || page === 'favs' ? 'shop' : 'home';
    if (history.state && history.state.pg) history.back(); else go(to);
  };
  function barText() {
    $('#pg-title').textContent = page === 'items' ? 'All items' : page === 'favs' ? 'Favorite items' : 'Shop';
    $('#pg-back span').textContent = page === 'items' || page === 'favs' ? 'Shop' : 'Home';
  }

  // "All items" bar under the three section bars.
  var bars = $('#sections .bars');
  if (bars && !$('#b-all-bar')) {
    var all = document.createElement('button');
    all.type = 'button'; all.className = 'sbar b-all'; all.id = 'b-all-bar'; all.setAttribute('data-cat', 'all');
    all.innerHTML = '<span class="b-ic" aria-hidden="true">\uD83D\uDECD\uFE0F</span><span class="b-tx"><b>All items <em id="b-all"></em></b><small>Everything in one list, with search.</small></span><span class="b-go" aria-hidden="true">\u203a</span>';
    bars.appendChild(all);
  }
  // Keep the All items count in step with the item list.
  var nAll = $('#n-all');
  if (nAll) new MutationObserver(function () { var e = $('#b-all'), n = nAll.textContent.trim(); if (e) e.textContent = n ? '(' + n + ')' : ''; }).observe(nAll, { childList: true, characterData: true, subtree: true });

  // Members: section bars and the Start shopping button open their own pages.
  document.addEventListener('click', function (e) {
    if (!member() || !e.target.closest) return;
    var t = e.target.closest('#sections .sbar, #w-shop, a[href="#sections"], a[href="#shop"]');
    if (t) {
      e.preventDefault(); e.stopImmediatePropagation();
      if (t.classList.contains('sbar')) go('items', t.getAttribute('data-cat')); else go('shop');
      return;
    }
    // Small item cards on the shop page open the item on the items page.
    var m = e.target.closest('#latest a.mini, #loved-row a.mini');
    if (m && page !== 'items') {
      var id = m.getAttribute('data-id') || m.getAttribute('data-fx') || (m.getAttribute('href') || '').replace('#item-', '');
      e.preventDefault(); e.stopImmediatePropagation();
      go('items', 'all');
      setTimeout(function () { var el = document.getElementById('item-' + id); if (el) { el.scrollIntoView({ block: 'start' }); history.replaceState({ pg: 'items', cat: 'all' }, '', '#item-' + id); } }, 260);
    }
  }, true);


  // How buying works + our vision, shown with the news on the home page (members only).
  (function info() {
    var how = document.querySelector('#how .steps'), vis = document.querySelector('#vision .v-list');
    if (!how && !vis) return;
    var sec = document.createElement('section'); sec.id = 'pg-info'; sec.setAttribute('aria-label', 'About the shop');
    function box(title, sub, list, cls) {
      var d = document.createElement('details'); d.className = 'pg-info ' + cls;
      d.innerHTML = '<summary><b></b><small></small></summary>';
      d.querySelector('b').textContent = title; d.querySelector('small').textContent = sub;
      var c = list.cloneNode(true);
      Array.prototype.forEach.call(c.querySelectorAll('[id]'), function (n) { n.removeAttribute('id'); });
      Array.prototype.forEach.call(c.querySelectorAll('.act, .tag'), function (n) { n.remove(); });
      Array.prototype.forEach.call(c.querySelectorAll('li'), function (li) { if (/create your account/i.test(li.textContent.slice(0, 40))) li.remove(); });
      d.appendChild(c); return d;
    }
    if (how) sec.appendChild(box('How buying works', 'The wallet, preorders and shipping. Coming soon', how, 'pg-how'));
    if (vis) sec.appendChild(box('Our vision', 'One wallet, many shops. Made by real people. First looks for regulars', vis, 'pg-vis'));
    var br = $('#browse'); if (br) br.parentNode.insertBefore(sec, br.nextSibling);
  })();

  // The Menu's shop links and other scripts use this.
  window.MMMPages = {
    go: function (p, cat) { go(p, cat); },
    shop: function (cat) { if (cat === 'news') go('home'); else if (cat) go('items', cat); else go('shop'); },
    page: function () { return page; }
  };

  // Re-apply when someone signs in or out while the page is open.
  new MutationObserver(function () { apply(member() ? (hashPage() || page) : 'home', { keepScroll: true }); barText(); }).observe(B, { attributes: true, attributeFilter: ['class'] });
  var origApply = apply;
  apply = function (p, o) { origApply(p, o); barText(); };

  var first = hashPage() || 'home';
  history.replaceState({ pg: member() ? first : 'home', cat: null }, '', location.href);
  apply(first, { keepScroll: /^#item-/.test(location.hash) });
})();
