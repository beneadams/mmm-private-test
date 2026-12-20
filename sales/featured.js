/* MMM Sales shop: members-only items, product categories, hearts and "Most loved".
   Load BEFORE the page's main script: items (/api/catalog) are for signed-up customers only, so this
   adds the customer's sign-in to that request. Everything else waits for the page to render.
   Ranking: more hearts first, then the seller's picks, then newest. No sales numbers are used. */
(() => {
'use strict';
const TOK = 'mmm-wallet-token';
const token = () => localStorage.getItem(TOK) || '';

// 1) Send the customer's sign-in with the items request (same site only).
const rawFetch = window.fetch.bind(window);
window.fetch = function (input, init) {
  try {
    const url = new URL(typeof input === 'string' ? input : input.url, location.href);
    if (url.origin === location.origin && url.pathname === '/api/catalog' && token()) {
      init = Object.assign({}, init || {});
      const h = new Headers(init.headers || (typeof input !== 'string' && input.headers) || {});
      if (!h.has('Authorization')) h.set('Authorization', 'Bearer ' + token());
      init.headers = h;
    }
  } catch (e) {}
  return rawFetch(input, init);
};

const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));
const $ = s => document.querySelector(s);
let meta = {items: {}, categories: [], top: []}, items = {}, pickCat = '', sort = 'loved', busy = false;
// fav-filter v1: a Favorites switch right beside the search box shows only the items this member hearted.
let favOnly = false;
const favCount = () => Object.keys(meta.items || {}).filter(id => meta.items[id].hearted && items[id] && items[id].type !== 'news').length;

function css() {
  const s = document.createElement('style');
  s.textContent = `
body.mmm-guest #loved,body.mmm-guest #fx-tools,body.mmm-guest #fx-fav,body.mmm-guest #fx-favnote{display:none!important}
#fx-qrow{display:flex;gap:8px;align-items:stretch;margin:0 0 8px}
#fx-qrow .search{flex:1;min-width:0;margin:0}
#fx-fav{flex:none;display:inline-flex;align-items:center;gap:5px;min-height:46px;padding:0 13px;border-radius:12px;border:1px solid var(--line,#e7def4);background:var(--card,#fff);color:var(--pink-ink,#93346a);font-family:inherit;font-size:15px;font-weight:700;cursor:pointer;white-space:nowrap}
#fx-fav .fx-fh{font-size:17px;line-height:1}
#fx-fav small{font-size:12.5px;font-weight:700;min-width:20px;padding:1px 6px;border-radius:999px;background:var(--pink,#f9e2ec);color:var(--pink-ink,#93346a)}
#fx-fav[aria-pressed=true]{background:linear-gradient(135deg,#f9e2ec,#f4c9dc);border-color:#e59bbd}
#fx-fav[aria-pressed=true] small{background:#fff}
#fx-favnote{display:flex;align-items:center;gap:8px;margin:2px 2px 6px;font-size:13.5px;color:var(--pink-ink,#93346a);font-weight:600}
/* fav-page v1: the Favorite items page (#favorites). On that page only the favorites show. */
#fav-page{display:none}
body.mmm-member[data-pg=favs] #fav-page{display:block}
body.mmm-member[data-pg=favs] main > :not(#pg-bar):not(#fav-page){display:none!important}
body.mmm-guest #fav-page{display:none!important}
#fav-page h2{margin:4px 0 2px}
#fav-page .sub{margin:0 0 12px}
#fav-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px}
@media (min-width:640px){#fav-grid{grid-template-columns:repeat(3,minmax(0,1fr))}}
@media (min-width:960px){#fav-grid{grid-template-columns:repeat(4,minmax(0,1fr))}}
.fav-card{position:relative;display:flex;flex-direction:column;border:1px solid var(--line,#e7def4);background:var(--card,#fff);border-radius:16px;overflow:hidden;box-shadow:0 2px 10px rgba(91,63,143,.07);transition:opacity .2s}
.fav-open{display:flex;flex-direction:column;flex:1;border:0;background:none;padding:0;margin:0;text-align:left;font:inherit;color:inherit;cursor:pointer}
.fav-im{display:block;width:100%;aspect-ratio:1/1;background:linear-gradient(135deg,#efe9fb,#fdf1f6) center/cover no-repeat}
.fav-tx{display:flex;flex-direction:column;gap:3px;padding:9px 10px 44px}
.fav-tx b{font-size:14.5px;line-height:1.25;color:var(--ink,#2f2a3d);display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}
.fav-tx .fav-pr{font-weight:800;color:var(--pink-ink,#93346a);font-size:14.5px}
.fav-tx small{font-size:12px;color:var(--muted,#6b6483);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.fav-card .fx-heart{position:absolute;left:10px;bottom:9px;margin:0}
.fav-card.fav-off{opacity:.55}
.fav-card .fav-offnote{position:absolute;right:10px;bottom:15px;font-size:11.5px;font-weight:700;color:var(--muted,#6b6483)}
#fav-empty{text-align:center;padding:28px 16px;border:1px dashed #e3cde0;border-radius:16px;background:#fff9fc}
#fav-empty .fav-big{font-size:34px;color:#d0457f;line-height:1}
#fav-empty p{margin:8px 0 14px;color:var(--muted,#6b6483)}
#fav-empty button{min-height:44px;padding:0 18px;border-radius:12px;border:1px solid #d9c6f3;background:linear-gradient(135deg,#fdf0f8,#efe6fd);color:#4f3a9a;font:800 15px var(--sans,system-ui);cursor:pointer}
#fx-favnote button{margin-left:auto;border:0;background:none;color:var(--muted,#6b6483);font:inherit;font-weight:600;text-decoration:underline;cursor:pointer;padding:4px 0}
#loved .sub{margin-bottom:8px}
#loved .mini .fx-h{display:inline-block;margin-left:6px;font-size:12px;font-weight:700;color:var(--pink-ink,#93346a)}
#fx-tools{margin:10px 0 2px}
#fx-tools .fx-lbl{display:block;font-size:13px;font-weight:700;color:var(--muted,#6b6483);margin:8px 0 6px}
#fx-cats{display:flex;gap:6px;overflow-x:auto;-webkit-overflow-scrolling:touch;padding-bottom:4px}
#fx-cats button{flex:none;border:1px solid var(--line,#e7def4);background:var(--card,#fff);color:var(--ink,#2f2a3d);border-radius:999px;padding:7px 12px;font-family:inherit;font-size:14px;font-weight:600;cursor:pointer}
#fx-cats button[aria-pressed=true]{background:linear-gradient(135deg,var(--lav,#e8e0fb),var(--pink,#f9e2ec));border-color:#b9a6ea}
#fx-cats button small{font-weight:500;color:var(--muted,#6b6483);margin-left:4px}
#fx-sortrow{display:flex;align-items:center;gap:8px;margin-top:8px;font-size:14px}
#fx-sort{flex:1;max-width:240px;padding:8px 10px;border-radius:12px;border:1px solid var(--line,#e7def4);background:var(--card,#fff);color:inherit;font-family:inherit;font-size:15px;font-weight:400}
.fx-heart{margin-left:auto;border:1px solid var(--line,#e7def4);background:var(--card,#fff);color:var(--pink-ink,#93346a);border-radius:999px;padding:4px 10px;font-family:inherit;font-size:13px;font-weight:700;cursor:pointer;min-height:32px}
.fx-heart[aria-pressed=true]{background:var(--pink,#f9e2ec);border-color:#efb7cf}
.fx-pick{display:inline-block;font-size:11.5px;font-weight:700;padding:2px 8px;border-radius:999px;background:var(--mint,#dff5ea);color:var(--mint-ink,#1e6a4f)}
.fx-line{display:flex;align-items:center;gap:8px;margin:4px 0 6px}.fx-cats{flex:1;min-width:0;font-size:12.5px;color:var(--muted,#6b6483)}
`;
  document.head.appendChild(s);
}

async function getJ(path) {
  const r = await rawFetch(path, {headers: {Authorization: 'Bearer ' + token()}, cache: 'no-store'});
  if (!r.ok) throw new Error(r.status);
  return r.json();
}

async function load() {
  if (!token()) return;
  try {
    const [m, c] = await Promise.all([getJ('/api/shop/meta'), getJ('/api/catalog')]);
    meta = m; items = {}; (c.items || []).forEach(i => { items[i.id] = i; });
  } catch (e) { return; }
  favLoaded = true; renderFavPage();
  renderLoved(); renderTools(); decorate(); hint();
}

// 2) "Most loved" row on the home page.
function renderLoved() {
  let sec = $('#loved');
  const anchor = $('#new');
  if (!sec && anchor) {
    sec = document.createElement('section'); sec.id = 'loved';
    sec.innerHTML = '<h2>Most loved</h2><p class="sub">Our picks and member favorites. The more hearts an item gets, the higher it goes.</p><div class="latest" id="loved-row"></div>';
    anchor.parentNode.insertBefore(sec, anchor);
  }
  if (!sec) return;
  const list = (meta.top || []).map(id => items[id]).filter(Boolean);
  sec.hidden = !list.length;
  $('#loved-row').innerHTML = list.map(i => {
    const im = (i.images || [])[0], m = meta.items[i.id] || {};
    return `<a class="mini fx-mini" href="#item-${esc(i.id)}" data-fx="${esc(i.id)}"><span class="im" ${im ? `style="background-image:url('${esc(im.url)}')"` : ''}></span><div>${m.featured ? '<span class="fx-pick">Our pick</span>' : ''}<b>${esc(i.title)}</b><small>${esc(i.price || '')}${m.hearts ? `<span class="fx-h">&#9829; ${+m.hearts}</span>` : ''}</small></div></a>`;
  }).join('');
  sec.querySelectorAll('[data-fx]').forEach(a => a.onclick = e => { e.preventDefault(); e.stopImmediatePropagation(); show(a.dataset.fx); });
}

// fav-page v1: the Favorite items page. Every item this member hearted, as a grid of cards.
// An item un-hearted here stays (faded) until they leave the page, so they can tap the heart again.
const favOff = new Set();
let favLoaded = false;
function favList() {
  return Object.keys(meta.items || {}).filter(id => items[id] && items[id].type !== 'news' && (meta.items[id].hearted || favOff.has(id)))
    .map(id => items[id]).sort((a, b) => String(b.posted || '').localeCompare(String(a.posted || '')));
}
function renderFavPage() {
  const main = document.querySelector('main'); if (!main) return;
  let sec = $('#fav-page');
  if (!sec) {
    sec = document.createElement('section'); sec.id = 'fav-page'; sec.setAttribute('aria-label', 'Favorite items');
    sec.innerHTML = '<h2>Favorite items</h2><p class="sub" id="fav-sub"></p><div id="fav-grid"></div>';
    const bar = $('#pg-bar'); if (bar) bar.after(sec); else main.insertBefore(sec, main.firstChild);
  }
  const list = favList(), grid = $('#fav-grid'), sub = $('#fav-sub'), n = favCount();
  if (!favLoaded) { sub.textContent = 'Loading your favorites\u2026'; grid.innerHTML = ''; return; }
  sub.textContent = n ? 'You\u2019ve hearted ' + n + (n === 1 ? ' item' : ' items') + '. Tap one to see it, or tap \u2665 to take it off.' : '';
  if (!list.length) {
    grid.innerHTML = '';
    let e = $('#fav-empty');
    if (!e) {
      e = document.createElement('div'); e.id = 'fav-empty';
      e.innerHTML = '<div class="fav-big" aria-hidden="true">&#9829;</div><p>No favorites yet. Tap \u2665 on any item and it shows up here.</p><button type="button" id="fav-browse">Browse all items</button>';
      grid.after(e);
      $('#fav-browse').onclick = () => { if (window.MMMPages) window.MMMPages.go('items', 'all'); };
    }
    return;
  }
  const e = $('#fav-empty'); if (e) e.remove();
  grid.innerHTML = list.map(i => {
    const im = (i.images || [])[0], m = meta.items[i.id] || {}, off = !m.hearted;
    return `<div class="fav-card${off ? ' fav-off' : ''}" data-fav="${esc(i.id)}"><button type="button" class="fav-open" data-favgo="${esc(i.id)}" aria-label="${esc(i.title)}${i.price ? ', ' + esc(i.price) : ''}. Open this item"><span class="fav-im" ${im ? `style="background-image:url('${esc(im.url)}')"` : ''}></span><span class="fav-tx"><b>${esc(i.title)}</b>${i.price ? `<span class="fav-pr">${esc(i.price)}</span>` : ''}${m.category ? `<small>${esc(m.category)}</small>` : ''}</span></button><button type="button" class="fx-heart" data-h="${esc(i.id)}" aria-pressed="${!off}" aria-label="${off ? 'Add back to favorites' : 'Take off favorites'}">&#9829; <span>${+m.hearts || 0}</span></button>${off ? '<span class="fav-offnote">Removed</span>' : ''}</div>`;
  }).join('');
  grid.querySelectorAll('[data-favgo]').forEach(b => b.onclick = () => {
    const id = b.dataset.favgo;
    if (window.MMMPages) window.MMMPages.go('items', 'all');
    // wait for the page switch to finish its own scroll, then go to the item (and once more in case a slow phone was still settling)
    setTimeout(() => show(id), 300);
    setTimeout(() => { const a = document.getElementById('item-' + id); if (a && document.body.getAttribute('data-pg') === 'items') { const r = a.getBoundingClientRect(); if (r.top > innerHeight || r.bottom < 0) a.scrollIntoView({block: 'start'}); } }, 900);
  });
}
window.MMMFavs = {count: () => (favLoaded ? favCount() : null), render: () => renderFavPage()};

function show(id) {
  // Clear the section and search filters so the item is on the list, then go to it.
  pickCat = ''; favOnly = false; const all = document.querySelector('#cats [data-cat="all"]'); if (all) all.click();
  const q = $('#q'); if (q && q.value) { q.value = ''; q.dispatchEvent(new Event('input')); }
  renderTools();
  setTimeout(() => { decorate(); const el = document.getElementById('item-' + id); if (el) { el.scrollIntoView({block: 'start'}); history.replaceState(null, '', '#item-' + id); } }, 220);
}

// 3) Category chips and sort, under the search box.
function renderTools() {
  const q = $('#q'); if (!q) return;
  // fav-filter v1: put the search box and the Favorites switch on one row.
  let row = $('#fx-qrow');
  if (!row) {
    row = document.createElement('div'); row.id = 'fx-qrow';
    q.parentNode.insertBefore(row, q); row.appendChild(q);
    row.insertAdjacentHTML('beforeend', '<button type="button" id="fx-fav" aria-pressed="false" aria-label="Show only my favorites"><span class="fx-fh" aria-hidden="true">&#9829;</span>Favorites<small id="fx-favn">0</small></button>');
    row.insertAdjacentHTML('afterend', '<p id="fx-favnote" role="status" hidden></p>');
    $('#fx-fav').onclick = () => { favOnly = !favOnly; clearKeep(); renderFav(); decorate(); if (favOnly) { const b = $('#browse'); if (b && b.getBoundingClientRect().top < 0) $('#fx-qrow').scrollIntoView({block: 'start'}); } };
  }
  renderFav();
  let box = $('#fx-tools');
  if (!box) {
    box = document.createElement('div'); box.id = 'fx-tools';
    box.innerHTML = '<span class="fx-lbl" id="fx-cats-l">Product type</span><div id="fx-cats" role="group" aria-labelledby="fx-cats-l"></div>' +
      '<label id="fx-sortrow">Sort <select id="fx-sort"><option value="loved">Most loved first</option><option value="new">Newest first</option><option value="low">Price: low to high</option><option value="high">Price: high to low</option></select></label>';
    ($('#fx-favnote') || row).after(box);
    $('#fx-sort').onchange = e => { sort = e.target.value; decorate(); hint(); };
  }
  const cats = meta.categories || [];
  $('#fx-cats-l').hidden = $('#fx-cats').hidden = !cats.length;
  $('#fx-cats').innerHTML = [`<button type="button" data-c="" aria-pressed="${!pickCat}">All types</button>`]
    .concat(cats.map(c => `<button type="button" data-c="${esc(c.name)}" aria-pressed="${pickCat === c.name}">${esc(c.name)}<small>${+c.count}</small></button>`)).join('');
  $('#fx-cats').querySelectorAll('button').forEach(b => b.onclick = () => { pickCat = b.dataset.c; renderTools(); decorate(); });
}

function clearKeep() { document.querySelectorAll('article.post[data-fx-keep]').forEach(a => delete a.dataset.fxKeep); }
function renderFav() {
  const b = $('#fx-fav'), n = favCount(); if (!b) return;
  b.setAttribute('aria-pressed', favOnly); $('#fx-favn').textContent = n;
  b.setAttribute('aria-label', favOnly ? 'Showing only your favorites. Tap to show everything.' : 'Show only my favorites (' + n + ')');
  const note = $('#fx-favnote');
  note.hidden = !favOnly;
  if (favOnly) { note.innerHTML = (n ? 'Showing only items you hearted.' : 'You haven\u2019t hearted anything yet.') + ' <button type="button" id="fx-favall">Show everything</button>'; $('#fx-favall').onclick = () => { favOnly = false; clearKeep(); renderFav(); decorate(); }; }
}

function hint() {
  const n = $('#catnote'); if (!n) return;
  if (n.textContent === 'Everything posted, newest first.' || n.dataset.fxh === n.textContent) {
    n.textContent = n.dataset.fxh = {loved: 'Everything posted. Most hearts first, then our picks, then newest.', new: 'Everything posted, newest first.', low: 'Everything posted, lowest price first.', high: 'Everything posted, highest price first.'}[sort];
  }
}

// 4) Hearts, category tags, the category filter and the order of the item list.
function priceOf(i) { return i && i.priceCents != null ? i.priceCents : null; }
function decorate() {
  const feed = $('#feed'); if (!feed || busy) return;
  busy = true;
  try {
    const posts = [...feed.querySelectorAll('article.post')];
    let shown = 0;
    posts.forEach(a => {
      const id = a.id.replace(/^item-/, ''), m = meta.items[id], i = items[id];
      if (m && !a.querySelector('.fx-heart') && i && i.type !== 'news') {
        const metaRow = a.querySelector('.meta');
        if (m.featured && metaRow) metaRow.insertAdjacentHTML('beforeend', '<span class="fx-pick">Our pick</span>');
        const h4 = a.querySelector('h4');
        const heart = `<button type="button" class="fx-heart" data-h="${esc(id)}" aria-pressed="${!!m.hearted}" aria-label="Heart this item">&#9829; <span>${+m.hearts}</span></button>`;
        if (h4) h4.insertAdjacentHTML('afterend', `<div class="fx-line"><span class="fx-cats">${esc(m.category || '')}</span>${heart}</div>`);
      }
      const ok = (!pickCat || (m && m.category === pickCat)) && (!favOnly || (m && m.hearted) || a.dataset.fxKeep === '1');
      a.hidden = !ok; if (ok) shown++;
    });
    const key = a => { const id = a.id.replace(/^item-/, ''); return {m: meta.items[id] || {hearts: 0}, i: items[id] || {}}; };
    const sorted = posts.slice().sort((x, y) => {
      const A = key(x), B = key(y);
      if (sort === 'loved') { const d = (B.m.hearts || 0) - (A.m.hearts || 0); if (d) return d; const f = (B.m.featured ? 1 : 0) - (A.m.featured ? 1 : 0); if (f) return f; }
      if (sort === 'low' || sort === 'high') { const pa = priceOf(A.i), pb = priceOf(B.i); if (pa != null || pb != null) { if (pa == null) return 1; if (pb == null) return -1; const d = sort === 'low' ? pa - pb : pb - pa; if (d) return d; } }
      return String(B.i.posted || '').localeCompare(String(A.i.posted || ''));
    });
    if (sorted.some((a, n) => a !== posts[n])) sorted.forEach(a => feed.appendChild(a));
    let empty = $('#fx-empty');
    if (posts.length && !shown) {
      if (!empty) { empty = document.createElement('div'); empty.id = 'fx-empty'; empty.className = 'empty'; feed.appendChild(empty); }
      empty.textContent = favOnly
        ? (favCount() ? 'None of your favorites match here. Try All, All types or a different search.' : 'No favorites yet. Tap \u2665 on any item to save it here.')
        : 'Nothing in \u201c' + pickCat + '\u201d here. Try All types, or another section.';
    } else if (empty) empty.remove();
  } finally { setTimeout(() => { busy = false; }, 0); }
}

async function toggleHeart(btn) {
  const id = btn.dataset.h, on = btn.getAttribute('aria-pressed') !== 'true';
  btn.disabled = true;
  try {
    const r = await rawFetch('/api/shop/products/' + encodeURIComponent(id) + '/heart', {method: 'POST', cache: 'no-store',
      headers: {Authorization: 'Bearer ' + token(), 'Content-Type': 'application/json'}, body: JSON.stringify({on})});
    const j = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error(j.error || 'Couldn\u2019t save that. Try again.');
    const m = meta.items[id] || (meta.items[id] = {category: ''});
    m.hearted = j.hearted; m.hearts = j.hearts;
    document.querySelectorAll('.fx-heart[data-h="' + CSS.escape(id) + '"]').forEach(b => { b.setAttribute('aria-pressed', j.hearted); b.querySelector('span').textContent = j.hearts; });
    // fav-filter v1: an item un-hearted while Favorites is on stays put until the filter changes, so the list doesn't jump.
    const art = document.getElementById('item-' + id); if (art) { if (favOnly && !j.hearted) art.dataset.fxKeep = '1'; else delete art.dataset.fxKeep; }
    renderFav();
    // fav-page v1: on the Favorite items page an un-hearted card stays (faded) until they leave the page.
    if (document.body.getAttribute('data-pg') === 'favs') { if (!j.hearted) favOff.add(id); else favOff.delete(id); }
    renderFavPage();
  } catch (e) {
    const t = $('#toast'); if (t) { t.textContent = e.message; t.classList.add('show'); setTimeout(() => t.classList.remove('show'), 2800); }
  } finally { btn.disabled = false; }
}

function boot() {
  css();
  document.addEventListener('click', e => { const b = e.target.closest && e.target.closest('.fx-heart'); if (b) { e.preventDefault(); toggleHeart(b); } });
  const feed = $('#feed');
  if (feed) new MutationObserver(() => { if (!busy) { decorate(); hint(); } }).observe(feed, {childList: true});
  renderFavPage();
  // fav-page v1: build the page fresh each time a member opens it; drop faded cards once they leave.
  let lastPg = document.body.getAttribute('data-pg');
  new MutationObserver(() => { const pg = document.body.getAttribute('data-pg'); if (pg !== lastPg) { if (lastPg === 'favs') favOff.clear(); lastPg = pg; if (pg === 'favs') renderFavPage(); } }).observe(document.body, {attributes: true, attributeFilter: ['data-pg']});
  load();
  setInterval(() => { if (document.visibilityState === 'visible') load(); }, 5 * 60 * 1000);
  window.addEventListener('storage', e => { if (e.key === TOK) load(); });
}
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
})();
