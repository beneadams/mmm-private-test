/* MMM Sales: item choices and turnaround time in the shop.
   - Under each item: "How it's made: 3D printed" and "Ready in about 3 weeks" when set.
   - Its choices (Color, Metal, Style, a name to add...) as buttons or a list, with any price
     difference added to the price shown.
   - Picking a choice brings the photo of that choice to the front.
   Choices are only shown and remembered on this phone for now; nothing is ordered or paid here. */
(() => {
'use strict';
// "3 weeks" reads "about 3 weeks"; "3 weeks or less", "up to 2 weeks" etc. read as written
const readyText = t => /\b(or less|or sooner|up to|within|about|under)\b/i.test(t) ? t : 'about ' + t;
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const money = c => '$' + (c / 100).toFixed(2);
const picks = new Map();          // item id -> {group: value}

const css = document.createElement('style');
css.textContent = `
.co-policy{margin:6px 0 0;font-size:12.5px}.co-policy a{color:var(--muted,#7a7399);text-decoration:underline}
.co-meta{display:flex;flex-wrap:wrap;gap:6px;margin:8px 0 2px}.co-meta .co-turn{margin:0;display:inline-flex;align-items:center}
.co-made{display:inline-flex;align-items:center;gap:4px;padding:4px 10px;border-radius:999px;background:#f3effc;color:#5b4a8f;border:1px solid #ddd3f5;font-size:13.5px;font-weight:600}.co-made b{font-weight:700}
.co-turn{display:inline-flex;align-items:center;gap:6px;margin:8px 0 2px;padding:4px 10px;border-radius:999px;background:#eef9f3;color:#1f6b45;border:1px solid #bfe8d2;font-size:13.5px;font-weight:700}
.co-box{margin-top:10px;display:grid;gap:10px}
.co-g>span{display:block;font-size:13.5px;font-weight:700;margin-bottom:5px}
.co-g>span small{font-weight:500;color:var(--muted,#777)}
.co-chips{display:flex;flex-wrap:wrap;gap:6px}
.co-chips button{min-height:38px;padding:6px 12px;border-radius:999px;border:1px solid var(--line,#ddd);background:var(--card,#fff);color:inherit;font-family:inherit;font-size:14px;font-weight:600;cursor:pointer}
.co-chips button[aria-pressed="true"]{background:#efe6ff;border-color:#9b7fe0;color:#4b2c91;box-shadow:0 0 0 1px #9b7fe0 inset}
.co-g select,.co-g input{display:block;width:100%;box-sizing:border-box;min-height:44px;padding:10px 12px;border-radius:12px;border:1px solid var(--line,#ddd);background:var(--card,#fff);color:inherit;font-family:inherit;font-size:16px;font-weight:400}
.co-shows{font-size:12.5px;color:var(--muted,#777);margin:2px 0 0}
`;
document.head.appendChild(css);

let cat = [];
function items() { return cat; }
// Keep a copy of the members' item list: watch the page's own /api/catalog loads, and load it once now.
const prevFetch = window.fetch.bind(window);
window.fetch = async function (input, init) {
  const res = await prevFetch(input, init);
  try {
    const u = new URL(typeof input === 'string' ? input : input.url, location.href);
    if (u.origin === location.origin && u.pathname === '/api/catalog' && res.ok)
      res.clone().json().then(j => { if (j && Array.isArray(j.items)) { cat = j.items; decorate(); } }).catch(() => {});
  } catch (e) {}
  return res;
};

function defaults(it) {
  const s = {};
  for (const g of (it.custom && it.custom.groups) || []) {
    if (g.kind === 'choice') s[g.name] = g.default || (g.required === false ? '' : g.choices[0].label);
    else s[g.name] = '';
  }
  return s;
}

function extra(it, sel) {
  let n = 0;
  for (const g of it.custom.groups) if (g.kind === 'choice') { const c = g.choices.find(c => c.label === sel[g.name]); if (c) n += c.price || 0; }
  return n;
}

function bestPhoto(it, sel) {
  // Choices count in the order they are listed (Color before Metal before Style), so a photo
  // in the chosen color always beats a photo in another color that only matches the hardware.
  const names = ((it.custom && it.custom.groups) || []).filter(g => g.kind === 'choice').map(g => g.name);
  const rank = p => names.map(n => {
    const v = (p.match || {})[n];
    return v === undefined || !sel[n] ? 0 : (sel[n] === v ? 1 : -1);
  });
  let best = null, br = null;
  for (const p of it.custom.photos || []) {
    const r = rank(p);
    if (!r.some(x => x > 0)) continue;
    let better = !br;
    if (br) for (let i = 0; i < r.length; i++) { if (r[i] !== br[i]) { better = r[i] > br[i]; break; } }
    if (better) { br = r; best = p; }
  }
  return best;
}

function label(c) { return c.label + (c.price ? ` (${c.price > 0 ? '+' : '\u2212'}${money(Math.abs(c.price))})` : ''); }

function groupHtml(it, g, sel) {
  const opt = g.required === false ? ' <small>(optional)</small>' : '';
  if (g.kind === 'text') {
    return `<label class="co-g"><span>${esc(g.name)}${opt}</span><input data-g="${esc(g.name)}" maxlength="${+g.max || 40}" value="${esc(sel[g.name] || '')}" placeholder="${esc(g.hint || '')}" autocomplete="off" enterkeyhint="done"></label>`;
  }
  const short = g.choices.length <= 6 && g.choices.every(c => label(c).length <= 22);
  if (short) {
    return `<div class="co-g" role="group" aria-label="${esc(g.name)}"><span>${esc(g.name)}${opt}</span><div class="co-chips">${g.choices.map(c =>
      `<button type="button" data-g="${esc(g.name)}" data-v="${esc(c.label)}" aria-pressed="${sel[g.name] === c.label}">${esc(label(c))}</button>`).join('')}</div></div>`;
  }
  return `<label class="co-g"><span>${esc(g.name)}${opt}</span><select data-g="${esc(g.name)}">${g.required === false ? '<option value="">No preference</option>' : ''}${g.choices.map(c =>
    `<option value="${esc(c.label)}"${sel[g.name] === c.label ? ' selected' : ''}>${esc(label(c))}</option>`).join('')}</select></label>`;
}

function showPhoto(art, it, sel, scroll) {
  const pics = art.querySelector('.pics'); if (!pics) return;
  const shows = art.querySelector('.co-shows');
  const p = bestPhoto(it, sel);
  if (!p) { if (shows) shows.hidden = true; return; }
  if (pics.classList.contains('gal')) { if (window.MMMGallery) window.MMMGallery.show(art, p.image, scroll); }
  else {
  const img = pics.querySelector(`img[data-img="${CSS.escape(p.image)}"]`);
    if (img && pics.firstElementChild !== img) pics.insertBefore(img, pics.firstElementChild);
    if (scroll) pics.scrollTo({left: 0, behavior: 'smooth'});
  }
  const diff = Object.entries(p.match).filter(([k, v]) => sel[k] && sel[k] !== v);
  if (shows) { shows.hidden = !diff.length; shows.textContent = diff.length ? 'Photo shows: ' + Object.values(p.match).join(', ') : ''; }
}

function refresh(art, it, scroll) {
  const sel = picks.get(it.id);
  art.querySelectorAll('.co-chips button').forEach(b => b.setAttribute('aria-pressed', sel[b.dataset.g] === b.dataset.v));
  const pr = art.querySelector('.buyline .price');
  if (pr && it.priceCents != null) {
    const x = extra(it, sel);
    pr.textContent = x ? money(it.priceCents + x) + (it.priceNote ? ' ' + it.priceNote : '') : it.price;
  }
  showPhoto(art, it, sel, scroll);
}

function decorate() {
  const feedEl = document.getElementById('feed'); if (!feedEl) return;
  const byId = new Map(items().map(i => [String(i.id), i]));
  feedEl.querySelectorAll('article.post').forEach(art => {
    if (art.dataset.co) return;
    const it = byId.get(art.id.replace(/^item-/, '')); if (!it) return;
    art.dataset.co = '1';
    const groups = (it.custom && it.custom.groups) || [];
    // tag photos with their ids so a choice can bring its photo forward
    const imgs = art.querySelectorAll('.pics:not(.gal) img');   // the gallery (gallery.js) tags its own
    (it.images || []).forEach((m, n) => { if (imgs[n]) imgs[n].dataset.img = m.id; });
    const after = art.querySelector('.desc') || art.querySelector('h4');
    let html = '';
    if (it.made || it.turnaround) html += `<div class="co-meta">${it.made ? `<span class="co-made">How it\u2019s made: <b>${esc(it.made)}</b></span>` : ''}${it.turnaround ? `<span class="co-turn">Ready in ${esc(readyText(it.turnaround))}</span>` : ''}</div>`;
    if (groups.length) {
      if (!picks.has(it.id)) picks.set(it.id, defaults(it));
      const sel = picks.get(it.id);
      html += `<div class="co-box">${groups.map(g => groupHtml(it, g, sel)).join('')}</div>`;
    }
    if (it.type !== 'news') html += `<p class="co-policy"><a href="#community-returns" data-rp="1">Return policy</a></p>`;
    if (!html) return;
    const wrap = document.createElement('div'); wrap.className = 'co'; wrap.innerHTML = html;
    const rp = wrap.querySelector('[data-rp]');
    if (rp) rp.onclick = e => { if (window.MMMCommunity) { e.preventDefault(); window.MMMCommunity.open('returns'); } };
    if (((it.custom && it.custom.photos) || []).length && art.querySelector('.pics')) {
      const s = document.createElement('p'); s.className = 'co-shows'; s.hidden = true;
      art.querySelector('.pics').after(s);
    }
    // turnaround right under the title; choices after the description
    const turn = wrap.querySelector('.co-meta');
    if (turn) art.querySelector('h4').after(turn);
    if (wrap.childElementCount) after.after(wrap);
    if (!groups.length) return;
    wrap.addEventListener('click', e => {
      const b = e.target.closest('.co-chips button'); if (!b) return;
      const sel = picks.get(it.id); const g = groups.find(g => g.name === b.dataset.g);
      sel[b.dataset.g] = (sel[b.dataset.g] === b.dataset.v && g && g.required === false) ? '' : b.dataset.v;
      refresh(art, it, true);
    });
    wrap.addEventListener('change', e => {
      const t = e.target.closest('[data-g]'); if (!t) return;
      picks.get(it.id)[t.dataset.g] = t.value; refresh(art, it, t.tagName === 'SELECT');
    });
    wrap.addEventListener('input', e => {
      const t = e.target.closest('input[data-g]'); if (t) picks.get(it.id)[t.dataset.g] = t.value;
    });
    refresh(art, it, false);
  });
}

const feedEl = document.getElementById('feed');
if (feedEl) new MutationObserver(decorate).observe(feedEl, {childList: true});
window.fetch('/api/catalog', {cache: 'no-store'}).catch(() => {});
window.MMMCustom = {decorate, bestPhoto, defaults, extra};
})();
