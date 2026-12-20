/* MMM Sales: item photo gallery in the shop.
   An item with more than one photo shows one big main photo with small photos down the side.
   Tapping a small photo (or swiping the big one) shows it as the main photo. Picking a choice
   (a color...) still switches to that choice's photo, through MMMGallery.show (custom.js).
   The markup is written by index.html (class "pics gal"); this file adds the look and the taps. */
(() => {
'use strict';
const css = document.createElement('style');
css.textContent = `
.pics.gal{display:grid;grid-template-columns:minmax(0,1fr) 62px;gap:8px;overflow:visible;scroll-snap-type:none;margin:10px 0 4px;padding:0}
.pics.gal .gmw{position:relative;min-width:0}
.pics.gal .gmain{display:block;width:100%;max-width:100%;height:auto;aspect-ratio:1;object-fit:cover;border-radius:14px;touch-action:pan-y}
.pics.gal .gcount{position:absolute;right:8px;bottom:8px;background:rgba(40,30,70,.72);color:#fff;font-size:12px;font-weight:700;padding:2px 8px;border-radius:999px;pointer-events:none}
.pics.gal .gside{position:relative;min-height:62px}
.pics.gal .gthumbs{position:absolute;inset:0;display:flex;flex-direction:column;gap:7px;overflow-y:auto;overscroll-behavior:contain;scrollbar-width:thin;padding:1px}
.pics.gal .gth{flex:none;width:58px;height:58px;padding:0;margin:0;border:2px solid transparent;border-radius:11px;background:var(--card,#fff);overflow:hidden;cursor:pointer;opacity:.82}
.pics.gal .gth[aria-pressed="true"]{border-color:#9b7fe0;opacity:1;box-shadow:0 0 0 1px #9b7fe0}
.pics.gal .gth:focus-visible{outline:2px solid #4b2c91;outline-offset:1px}
.pics.gal .gth img{display:block;width:100%;height:100%;max-width:none;aspect-ratio:auto;object-fit:cover;border-radius:0;scroll-snap-align:none}
@media (min-width:560px){.pics.gal{grid-template-columns:minmax(0,1fr) 76px}.pics.gal .gth{width:72px;height:72px}}
`;
document.head.appendChild(css);

function pick(gal, btn, scroll) {
  if (!gal || !btn) return false;
  const main = gal.querySelector('.gmain'), all = [...gal.querySelectorAll('.gth')];
  const timg = btn.querySelector('img');
  if (main && timg) {
    main.src = timg.currentSrc || timg.src;
    main.alt = timg.dataset.alt || main.alt;
    if (timg.getAttribute('width')) { main.setAttribute('width', timg.getAttribute('width')); main.setAttribute('height', timg.getAttribute('height')); }
    main.dataset.img = btn.dataset.img || '';
  }
  all.forEach(b => b.setAttribute('aria-pressed', b === btn ? 'true' : 'false'));
  const cnt = gal.querySelector('.gcount');
  if (cnt) cnt.textContent = (all.indexOf(btn) + 1) + ' of ' + all.length;
  if (scroll) {      // bring the small photo into view inside its own column, never moving the page
    const box = gal.querySelector('.gthumbs');
    if (box) {
      const top = btn.offsetTop - box.offsetTop;
      if (top < box.scrollTop || top + btn.offsetHeight > box.scrollTop + box.clientHeight)
        box.scrollTo({top: Math.max(0, top - 4), behavior: 'smooth'});
    }
  }
  return true;
}

// For custom.js: show the photo with this id as the main photo of this item. True when done.
function show(art, imageId, scroll) {
  const gal = art && art.querySelector('.pics.gal'); if (!gal) return false;
  const btn = [...gal.querySelectorAll('.gth')].find(b => b.dataset.img === imageId);
  return btn ? pick(gal, btn, scroll !== false) : false;
}

document.addEventListener('click', e => {
  const b = e.target.closest && e.target.closest('.pics.gal .gth'); if (!b) return;
  e.preventDefault();
  pick(b.closest('.pics.gal'), b, true);
});

// swipe the big photo left/right for the next/previous one
let sx = null, sy = 0;
document.addEventListener('touchstart', e => {
  const m = e.target.closest && e.target.closest('.pics.gal .gmain');
  sx = m && e.touches.length === 1 ? e.touches[0].clientX : null; sy = sx === null ? 0 : e.touches[0].clientY;
}, {passive: true});
document.addEventListener('touchend', e => {
  if (sx === null) return;
  const m = e.target.closest && e.target.closest('.pics.gal'); const t = e.changedTouches[0];
  const dx = t.clientX - sx, dy = t.clientY - sy; sx = null;
  if (!m || Math.abs(dx) < 40 || Math.abs(dx) < Math.abs(dy) * 1.5) return;
  const all = [...m.querySelectorAll('.gth')], i = all.findIndex(b => b.getAttribute('aria-pressed') === 'true');
  const n = all[(i + (dx < 0 ? 1 : -1) + all.length) % all.length];
  pick(m, n, true);
}, {passive: true});

window.MMMGallery = {show};
})();
