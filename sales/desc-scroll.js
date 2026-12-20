/* Long item descriptions scroll inside their own box, so one long write-up
   doesn't push the rest of the shop down. Short ones stay as they are. */
(() => {
const css = document.createElement('style');
css.textContent = `
.post .desc{max-height:8.7em;overflow-y:auto;-webkit-overflow-scrolling:touch;overscroll-behavior-y:auto}
.post .desc.long{padding:8px 12px 10px;margin:4px 0 0;border-radius:12px;background:var(--lav-soft,#efe9fb);border:1px solid var(--line,#e7def4);
  -webkit-mask-image:linear-gradient(#000 calc(100% - 26px),rgba(0,0,0,.25));mask-image:linear-gradient(#000 calc(100% - 26px),rgba(0,0,0,.25))}
.post .desc.long.end{-webkit-mask-image:none;mask-image:none}
.post .desc.long:focus-visible{outline:3px solid rgba(119,89,196,.45);outline-offset:2px}
.post .desc-more{margin:4px 2px 0;font-size:12.5px;font-weight:600;color:var(--muted,#6b6483)}
.post .desc-more[hidden]{display:none}
`;
document.head.appendChild(css);

function mark(d) {
  const art = d.closest('.post'); if (!art) return;
  const long = d.scrollHeight > d.clientHeight + 4;
  let tip = art.querySelector('.desc-more');
  d.classList.toggle('long', long);
  if (long) {
    d.tabIndex = 0; d.setAttribute('role', 'region'); d.setAttribute('aria-label', 'Description, scroll for more');
    if (!tip) { tip = document.createElement('p'); tip.className = 'desc-more'; tip.textContent = 'Scroll the box for more \u2193'; d.after(tip); }
    end(d);
  } else {
    d.removeAttribute('tabindex'); d.removeAttribute('role'); d.removeAttribute('aria-label');
    if (tip) tip.remove();
  }
}
function end(d) {
  const atEnd = d.scrollTop + d.clientHeight >= d.scrollHeight - 4;
  d.classList.toggle('end', atEnd);
  const tip = d.closest('.post') && d.closest('.post').querySelector('.desc-more');
  if (tip) tip.hidden = atEnd;
}
let t = 0;
function all() { clearTimeout(t); t = setTimeout(() => document.querySelectorAll('.post .desc').forEach(mark), 60); }
document.addEventListener('scroll', e => { const d = e.target; if (d && d.classList && d.classList.contains('long')) end(d); }, true);
window.addEventListener('resize', all);
const feed = document.getElementById('feed');
if (feed) new MutationObserver(all).observe(feed, { childList: true });
if (document.fonts && document.fonts.ready) document.fonts.ready.then(all);
all();
})();
