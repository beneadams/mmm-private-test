/* MMM Sales preorders paid from the wallet (preorders v1).
   Shop (index.html): preorder items get a "Preorder" button. Placing one takes a 50% deposit from the confirmed wallet
   balance (a one-time email code approves exactly that amount). The rest, plus shipping, is due within 3 weeks.
   Account page (wallet.html): "My preorders" with a status bar: Funds -> Printing and assembling -> Ready -> Shipped,
   a Pay button for what's left and a Cancel button that shows the exact fee first.
   The server checks everything again; the page's numbers are never trusted. */
(() => {
'use strict';
const TOK = 'mmm-wallet-token';
const tok = () => { try { return localStorage.getItem(TOK) || ''; } catch (e) { return ''; } };
const API = (localStorage.getItem('mmm-wallet-api') || (location.hostname.endsWith('.pythonanywhere.com') || location.hostname === 'localhost' || location.hostname === '127.0.0.1' ? location.origin : '')).replace(/\/$/, '');
const CAT = (localStorage.getItem('mmm-api') || '').replace(/\/$/, '');
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const money = c => '$' + ((c || 0) / 100).toFixed(2);
const day = t => new Date(t * 1000).toLocaleDateString([], {weekday: 'short', month: 'short', day: 'numeric'});
const key = () => 'p' + Date.now().toString(36) + Math.random().toString(36).slice(2, 12);
const STATES = 'AL AK AZ AR CA CO CT DE DC FL GA HI ID IL IN IA KS KY LA ME MD MA MI MN MS MO MT NE NV NH NJ NM NY NC ND OH OK OR PA RI SC SD TN TX UT VT VA WA WV WI WY PR'.split(' ');

const css = document.createElement('style');
css.textContent = `
.po-row{display:flex;align-items:center;gap:10px;flex-wrap:wrap;margin-top:8px}.po-row .howbuy{margin:0;flex:1 1 180px}
.po-btn{min-height:44px;padding:10px 20px;border:0;border-radius:999px;font:inherit;font-weight:700;font-size:15px;cursor:pointer}
.po-back{position:fixed;inset:0;background:rgba(0,0,0,.55);display:flex;align-items:flex-end;justify-content:center;z-index:60}
.po-sheet{width:100%;max-width:520px;max-height:92vh;overflow:auto;border-radius:20px 20px 0 0;padding:20px 18px calc(20px + env(safe-area-inset-bottom));background:var(--card,#fff)}
.po-sheet h3{margin:0 0 10px}.po-sheet label{display:block;font-size:14px;font-weight:600;margin:8px 0 0}
.po-sheet input,.po-sheet select{display:block;width:100%;box-sizing:border-box;min-height:44px;padding:10px 12px;margin-top:4px;border-radius:12px;border:1px solid var(--line,#ddd);font:inherit;font-size:16px;background:#fff;color:inherit}
.po-two{display:grid;grid-template-columns:1fr 1fr;gap:8px}
.po-way{display:flex;gap:8px;margin:6px 0}.po-way label{flex:1;display:flex;align-items:center;gap:8px;margin:0;padding:10px;border:1px solid var(--line,#ddd);border-radius:12px}
.po-way input,.po-terms input{width:auto;min-height:0;margin:0}
.po-sum{display:grid;grid-template-columns:auto 1fr;gap:6px 14px;margin:0 0 12px;font-size:15px}.po-sum b{text-align:right}
.po-rules{font-size:14px;margin:8px 0;padding-left:18px}.po-rules li{margin:4px 0}
.po-terms{display:flex!important;gap:10px;align-items:flex-start;font-weight:500!important;margin-top:12px!important}
.po-sheet .btn{width:100%;margin-top:12px}
#po-acct .po-o{border-top:1px solid var(--line,#e7def4);padding:12px 0}#po-acct .po-o:first-of-type{border-top:0}
#po-acct .po-h{display:flex;justify-content:space-between;gap:8px;align-items:baseline;font-weight:800;color:var(--lav-ink,#4f3a9a)}
#po-acct .po-h small{font-weight:600;color:var(--muted,#6b6483)}
#po-acct .po-it,#po-acct .po-st{font-size:14px;margin:4px 0}
#po-acct .po-bar{display:flex;gap:4px;margin:8px 0 4px}
#po-acct .po-bar span{flex:1;height:7px;border-radius:999px;background:#ece6f7;overflow:hidden;position:relative}
#po-acct .po-bar span i{position:absolute;inset:0 auto 0 0;background:linear-gradient(90deg,#7759c4,#c25a9f)}
#po-acct .po-steps{display:flex;justify-content:space-between;font-size:11px;color:var(--muted,#6b6483);gap:4px}
#po-acct .po-steps span{flex:1;text-align:center}#po-acct .po-steps span:first-child{text-align:left}#po-acct .po-steps span:last-child{text-align:right}
#po-acct .po-act{display:flex;gap:8px;flex-wrap:wrap;margin-top:8px}#po-acct .po-act .btn{min-height:40px}
#po-acct .po-none{font-size:14px;color:var(--muted,#6b6483)}
#my-preorders{scroll-margin-top:110px}
`;
document.head.appendChild(css);

async function call(path, body) {
  const h = {'Content-Type': 'application/json', Authorization: 'Bearer ' + tok()};
  let r, j = {};
  try { r = await fetch(API + path, body === undefined ? {headers: h, cache: 'no-store'} : {method: 'POST', headers: h, cache: 'no-store', body: JSON.stringify(body)}); }
  catch (e) { throw new Error("Can't reach MMM Sales. Check your connection."); }
  try { j = await r.json(); } catch (e) {}
  if (!r.ok) throw Object.assign(new Error(j.error || ('Something went wrong (' + r.status + ')')), {status: r.status, data: j});
  return j;
}
function loadPayApprove() { /* pay-email v1 */
  if (window.MMMPayApprove) return Promise.resolve();
  return new Promise(ok => { const s = document.createElement('script'); s.src = 'topup-email.js?v=3'; s.onload = s.onerror = () => ok(); document.head.appendChild(s); });
}
/* no-faceid v1: a one-time code emailed to the member (topup-email.js) */
async function approve(itemId, amountCents, what) {
  await loadPayApprove();
  if (!window.MMMPayApprove) throw new Error('Please close and reopen the app, then try again. Nothing was charged.');
  return MMMPayApprove.approve({itemId, cents: amountCents, what, call});
}
function sheetShell(html) {
  const back = document.createElement('div'); back.className = 'po-back';
  back.innerHTML = `<div class="po-sheet card" role="dialog" aria-modal="true">${html}</div>`;
  document.body.appendChild(back); document.body.style.overflow = 'hidden';
  const close = () => { back.remove(); document.body.style.overflow = ''; };
  back.addEventListener('click', e => { if (e.target === back) close(); });
  return {back, close, $: s => back.querySelector(s)};
}
function rules(q) {
  return `<ul class="po-rules">
<li><b>${money(q.depositCents)} today</b> (half) from your confirmed wallet balance holds your preorder.</li>
<li>Pay the rest${q.shippingCents == null ? ' plus shipping' : ''} by <b>${day(q.dueAt)}</b> (3 weeks). You can pay a little at a time from My preorders.</li>
<li><b>We start making it once it\u2019s paid in full</b>, shipping included. Then it\u2019s ready in ${esc(q.turnaround || '3 weeks or less')}. That\u2019s an estimate; it can be sooner. Until it\u2019s paid in full it\u2019s delayed.</li>
<li>Not paid in full by ${day(q.dueAt)}: the preorder is cancelled automatically, a 10% fee (${money(q.feeCents)}${q.shippingCents == null ? ', plus 10% of shipping once it\u2019s added' : ''}) is kept and the rest goes back to your wallet.</li>
<li>Changed your mind? Cancel free within 24 hours. After that the same 10% fee applies. Once it\u2019s paid in full and being made, message us instead.</li>
</ul>`;
}

// ------------------------------------------------------------------ shop
const feedEl = document.getElementById('feed');
let items = new Map();
async function loadItems() {
  try {
    const r = await fetch(CAT + '/api/catalog', {headers: {Authorization: 'Bearer ' + tok()}, cache: 'no-store'});
    if (!r.ok) return;
    items = new Map(((await r.json()).items || []).map(i => [String(i.id), i]));
    decorate();
  } catch (e) {}
}
function open(it) {
  return it && it.type === 'preorder' && it.priceCents > 0 && !(it.qty != null && +it.qty <= 0) &&
    !(it.closes && it.closes < new Date().toISOString().slice(0, 10));
}
function picks(art, it) {
  const sel = {}; let missing = '';
  for (const g of ((it.custom && it.custom.groups) || [])) {
    const b = [...art.querySelectorAll('.co-chips button[aria-pressed="true"]')].find(x => x.dataset.g === g.name);
    const f = [...art.querySelectorAll('select[data-g], input[data-g]')].find(x => x.dataset.g === g.name);
    let v = b ? b.dataset.v : (f ? f.value.trim() : '');
    if (g.kind === 'choice' && !v && !b && !f && g.choices && g.choices.length) v = g.default || g.choices[0].label;
    if (!v) { if (g.required !== false && g.kind === 'text' && !missing) missing = g.name; continue; }
    sel[g.name] = v;
  }
  return {sel, missing};
}
function note(art, text, kind) {
  let n = art.querySelector('.po-note');
  if (!n) { n = document.createElement('div'); n.setAttribute('role', 'alert'); (art.querySelector('.po-row') || art).after(n); }
  n.className = 'msg ' + (kind || 'info') + ' po-note'; n.textContent = text;
}
function decorate() {
  if (!feedEl || !items.size) return;
  feedEl.querySelectorAll('article.post').forEach(art => {
    const it = items.get(art.id.replace(/^item-/, ''));
    if (!it || it.type !== 'preorder') return;
    // Preorders aren't bought outright: drop the regular "Buy now" button if wallet checkout drew one.
    art.querySelectorAll('.ck-buy').forEach(b => b.remove());
    if (art.dataset.po || !open(it)) return;
    const how = art.querySelector('.howbuy'); if (!how) return;
    art.dataset.po = '1';
    how.innerHTML = 'Preorder with a 50% deposit from your wallet. The rest plus shipping is due within 3 weeks. <a href="#how">How it works</a>';
    let row = how.closest('.ck-row');
    if (!row) { row = document.createElement('div'); how.replaceWith(row); row.appendChild(how); }
    row.className = 'po-row';
    const b = document.createElement('button'); b.type = 'button'; b.className = 'btn po-btn'; b.textContent = 'Preorder';
    row.prepend(b);
    b.addEventListener('click', () => start(art, it, b));
  });
}
async function start(art, it, btn) {
  const old = art.querySelector('.po-note'); if (old) old.remove();
  const p = picks(art, it);
  if (p.missing) { note(art, 'Fill in ' + p.missing + ' first.', 'bad'); return; }
  btn.disabled = true;
  let cfg, addr = null;
  try { cfg = await call('/api/preorders/config'); try { addr = (await call('/api/account/address')).address; } catch (e) {} }
  catch (e) { btn.disabled = false; note(art, e.message, 'bad'); return; }
  btn.disabled = false;
  if (!cfg.open) { note(art, 'Online preorders aren\u2019t open for your account yet. Nothing was taken.', 'info'); return; }
  const max = it.qty != null ? Math.min(10, +it.qty) : 10;
  const s = sheetShell(`<h3>Preorder ${esc(it.title)}</h3>
${max > 1 ? `<label>How many<select id="po-q">${Array.from({length: max}, (_, i) => `<option>${i + 1}</option>`).join('')}</select></label>` : ''}
<div class="po-way" role="radiogroup" aria-label="Delivery"><label><input type="radio" name="po-way" value="ship" checked> Ship it</label><label><input type="radio" name="po-way" value="pickup"> Pick up at a market</label></div>
<div id="po-addr"><label>Name<input id="po-name" autocomplete="name"></label><label>Street<input id="po-s1" autocomplete="address-line1"></label>
<label>Apt or suite (optional)<input id="po-s2" autocomplete="address-line2"></label><div class="po-two"><label>City<input id="po-city" autocomplete="address-level2"></label>
<label>State<select id="po-st"><option value=""></option>${STATES.map(x => `<option>${x}</option>`).join('')}</select></label></div><label>ZIP<input id="po-zip" inputmode="numeric" autocomplete="postal-code"></label></div>
<div id="po-say" role="alert"></div><button type="button" class="btn" id="po-next">See the amounts</button><button type="button" class="btn ghost" id="po-no">Not now</button>`);
  const {$, close} = s;
  if (addr) { $('#po-name').value = addr.name || ''; $('#po-s1').value = addr.street1 || ''; $('#po-s2').value = addr.street2 || ''; $('#po-city').value = addr.city || ''; $('#po-st').value = addr.state || ''; $('#po-zip').value = addr.zip || ''; }
  s.back.querySelectorAll('input[name=po-way]').forEach(r => r.addEventListener('change', () => { $('#po-addr').hidden = $('input[name=po-way]:checked').value !== 'ship'; }));
  $('#po-no').addEventListener('click', close);
  const say = (t, k) => { $('#po-say').className = t ? 'msg ' + (k || 'bad') : ''; $('#po-say').textContent = t; };
  $('#po-next').addEventListener('click', async () => {
    say('');
    const delivery = $('input[name=po-way]:checked').value;
    const address = delivery === 'ship' ? {name: $('#po-name').value, street1: $('#po-s1').value, street2: $('#po-s2').value, city: $('#po-city').value, state: $('#po-st').value, zip: $('#po-zip').value, country: 'US'} : null;
    if (address && (!address.name.trim() || !address.street1.trim() || !address.city.trim() || !address.state || !/^\d{5}(-\d{4})?$/.test(address.zip.trim()))) { say('Fill in the whole ship-to address, or choose Pick up at a market.'); return; }
    const body = {productId: it.id, qty: $('#po-q') ? +$('#po-q').value : 1, choices: p.sel, delivery, address};
    let q; $('#po-next').disabled = true;
    try { q = await call('/api/preorders/quote', body); } catch (e) { $('#po-next').disabled = false; say(e.message); return; }
    confirmStep(s, it, body, q);
  });
}
function confirmStep(s, it, body, q) {
  const {$, close} = s;
  const short = q.availableCents < q.depositCents;
  s.back.querySelector('.po-sheet').innerHTML = `<h3>Preorder ${esc(q.title)}</h3>
<div class="po-sum"><span>${q.qty > 1 ? q.qty + ' \u00d7 ' + money(q.unitCents) : 'Item'}</span><b>${money(q.itemsCents)}</b>
<span>Shipping</span><b>${q.shippingCents == null ? 'Added later' : money(q.shippingCents)}</b>
<span>Total</span><b>${money(q.totalCents)}${q.shippingCents == null ? ' + shipping' : ''}</b>
<span>Deposit today (50%)</span><b>${money(q.depositCents)}</b>
<span>Rest due by ${day(q.dueAt)}</span><b>${money(q.totalCents - q.depositCents)}${q.shippingCents == null ? ' + shipping' : ''}</b></div>
<p class="small">${esc(q.shippingNote)}</p>${rules(q)}
${short ? `<div class="msg wait" role="alert">Your confirmed wallet balance is ${money(q.availableCents)}. You need ${money(q.depositCents - q.availableCents)} more for the deposit.</div><a class="btn" href="wallet.html#add">Add funds</a>` :
`<label class="po-terms"><input type="checkbox" id="po-ok"> I agree to these preorder terms and the shop\u2019s purchase terms.</label><div id="po-say" role="alert"></div><button type="button" class="btn" id="po-go">Pay ${money(q.depositCents)} deposit</button>`}
<button type="button" class="btn ghost" id="po-no">Not now</button>`;
  $('#po-no').addEventListener('click', close);
  if (short) return;
  const reqKey = key();
  const say = t => { $('#po-say').className = t ? 'msg bad' : ''; $('#po-say').textContent = t; };
  $('#po-go').addEventListener('click', async () => {
    say('');
    if (!$('#po-ok').checked) { say('Check the box to agree to the preorder terms.'); return; }
    const go = $('#po-go'); go.disabled = true;
    try {
      const ap = await approve('preorder:' + it.id, q.depositCents, 'Pay the ' + money(q.depositCents) + ' preorder deposit from your wallet for ' + (it.title || 'this item') + '.');
      const r = await call('/api/preorders', Object.assign({}, body, {idempotencyKey: reqKey, termsAccepted: true, totalCents: q.totalCents, depositCents: q.depositCents, approval: ap}));
      const pr = r.preorder;
      s.back.querySelector('.po-sheet').innerHTML = `<h3>Preorder placed \u2014 ${esc(pr.ref)}</h3><div class="msg ok" role="status">${money(pr.depositCents)} deposit paid from your wallet${r.availableCents != null ? '. You have ' + money(r.availableCents) + ' left' : ''}. Pay the remaining ${money(pr.leftCents)}${pr.shippingSet ? '' : ' plus shipping'} by ${day(pr.dueAt)}. We start making it once it\u2019s paid in full.</div><a class="btn" href="wallet.html#my-preorders">See my preorders</a><button type="button" class="btn ghost" id="po-done">Keep shopping</button>`;
      $('#po-done').addEventListener('click', close);
    } catch (e) {
      go.disabled = false;
      if (e.data && e.data.code === 'CANCELLED') return;
      if (e.data && e.data.code === 'CHANGED' && e.data.quote) { confirmStep(s, it, body, Object.assign({availableCents: q.availableCents}, e.data.quote)); s.back.querySelector('.po-sheet').insertAdjacentHTML('afterbegin', '<div class="msg wait" role="alert">The amounts changed. Check them again.</div>'); return; }
      say(e.message);
    }
  });
}
if (feedEl && tok()) {
  loadItems();
  new MutationObserver(() => setTimeout(decorate, 0)).observe(feedEl, {childList: true, subtree: true});
}

// ------------------------------------------------------------------ account page: My preorders
const acct = document.getElementById('acct');
if (!acct) return;
const STEPS = ['Funds', 'Printing and assembling', 'Ready', 'Shipped'];
function card() {
  let c = document.getElementById('po-acct');
  if (c) return c;
  c = document.createElement('div'); c.className = 'card acct'; c.id = 'po-acct'; c.hidden = true;
  c.innerHTML = '<h3 class="acct-h" id="my-preorders"><span class="ico" aria-hidden="true">\u23F3</span>My preorders</h3><div id="po-list" aria-live="polite"></div>';
  const after = document.getElementById('ord-acct') || document.getElementById('co-acct') || acct.querySelector('.card.hero');
  if (after) after.after(c); else acct.appendChild(c);
  return c;
}
function bar(p) {
  const idx = {awaiting: 0, making: 1, ready: 2, shipped: 3}[p.status];
  const fill = i => i < idx ? 100 : i === idx ? (i === 0 ? p.paidPct : (p.status === 'shipped' ? 100 : 50)) : 0;
  return `<div class="po-bar" aria-hidden="true">${STEPS.map((_, i) => `<span><i style="width:${fill(i)}%"></i></span>`).join('')}</div><div class="po-steps" aria-hidden="true">${STEPS.map(x => `<span>${x}</span>`).join('')}</div>`;
}
function line(p) {
  if (p.status === 'awaiting') {
    const left = money(p.leftCents) + (p.shippingSet ? '' : ' plus shipping (we\u2019ll add it)');
    return `Paid ${money(p.paidCents)} of ${money(p.totalCents)}${p.shippingSet ? '' : ' + shipping'}. Pay the remaining ${left} by <b>${day(p.dueAt)}</b>. <b>We start making it once it\u2019s paid in full</b>; until then it\u2019s delayed. Not paid in full by then, it\u2019s cancelled and a 10% fee is kept.`;
  }
  if (p.status === 'making') return `Paid in full ${day(p.fundedAt)}. We\u2019re printing and assembling it. Ready in ${esc(p.turnaround || '3 weeks or less')}: estimated by <b>${day(p.estReadyAt)}</b>, maybe sooner.`;
  if (p.status === 'ready') return p.delivery === 'pickup' ? `Ready ${day(p.readyAt)}. Pick it up at a market.` : `Ready ${day(p.readyAt)}. It ships next.`;
  if (p.status === 'shipped') return `Shipped ${day(p.shippedAt)}${p.tracking ? '. Tracking: ' + esc(p.tracking) : ''}.`;
  return `Cancelled ${day(p.cancelledAt)} (${esc(p.cancelReason)}). ${p.returnedCents ? money(p.returnedCents) + ' went back to your wallet' : 'Nothing was paid back'}${p.feeCents ? ', ' + money(p.feeCents) + ' fee kept' : ''}.`;
}
function paint(j) {
  const c = card(), box = document.getElementById('po-list');
  c.hidden = !j.preorders.length;
  box.innerHTML = j.preorders.map(p => `<div class="po-o" data-id="${esc(p.id)}"><div class="po-h"><span>${esc(p.ref)}</span><small>${esc(p.statusLabel)}</small></div>
<div class="po-it">${p.qty > 1 ? p.qty + ' \u00d7 ' : ''}${esc(p.title)}${Object.keys(p.choices || {}).length ? ' (' + esc(Object.entries(p.choices).map(([k, v]) => k + ': ' + v).join('; ')) + ')' : ''}</div>
${p.status === 'cancelled' ? '' : bar(p)}<div class="po-st">${line(p)}</div>
${p.status === 'awaiting' ? `<div class="po-act">${p.leftCents > 0 ? '<button type="button" class="btn sm" data-pay>Pay</button>' : ''}<button type="button" class="btn sm ghost" data-cancel>Cancel${p.cancelFeeCents ? '' : ' (free until ' + new Date(p.freeCancelUntil * 1000).toLocaleTimeString([], {hour: 'numeric', minute: '2-digit'}) + ' ' + day(p.freeCancelUntil) + ')'}</button></div>` : ''}</div>`).join('');
  box.querySelectorAll('[data-pay]').forEach(b => b.addEventListener('click', () => paySheet(j, b.closest('.po-o').dataset.id)));
  box.querySelectorAll('[data-cancel]').forEach(b => b.addEventListener('click', () => cancelSheet(j, b.closest('.po-o').dataset.id)));
}
function paySheet(j, id) {
  const p = j.preorders.find(x => x.id === id); if (!p) return;
  const s = sheetShell(`<h3>Pay toward ${esc(p.ref)}</h3><div class="po-sum"><span>Left to pay</span><b>${money(p.leftCents)}${p.shippingSet ? '' : ' + shipping'}</b><span>Due by</span><b>${day(p.dueAt)}</b><span>Confirmed in your wallet</span><b>${money(j.availableCents)}</b></div>
<label>Amount<input id="po-amt" inputmode="decimal" value="${(Math.min(p.leftCents, j.availableCents) / 100).toFixed(2)}"></label>
<p class="small">We start making it once it\u2019s paid in full${p.shippingSet ? '' : ', shipping included (we\u2019ll add shipping soon)'}.</p>
<div id="po-say" role="alert"></div><button type="button" class="btn" id="po-go">Pay</button>${j.availableCents < p.leftCents ? '<a class="btn ghost" href="#add" id="po-add">Add funds</a>' : ''}<button type="button" class="btn ghost" id="po-no">Not now</button>`);
  const {$, close} = s;
  $('#po-no').addEventListener('click', close);
  if ($('#po-add')) $('#po-add').addEventListener('click', close);
  const reqKey = key();
  const say = t => { $('#po-say').className = t ? 'msg bad' : ''; $('#po-say').textContent = t; };
  $('#po-go').addEventListener('click', async () => {
    say('');
    const cents = Math.round(parseFloat(($('#po-amt').value || '').replace('$', '')) * 100);
    if (!(cents > 0)) { say('Enter an amount.'); return; }
    if (cents > p.leftCents) { say('That\u2019s more than what\u2019s left (' + money(p.leftCents) + ').'); return; }
    if (cents > j.availableCents) { say('Your confirmed wallet balance is ' + money(j.availableCents) + '. Add funds first.'); return; }
    $('#po-go').disabled = true;
    try {
      const ap = await approve('preorder-pay:' + p.id, cents, 'Pay ' + money(cents) + ' from your wallet toward preorder ' + p.ref + '.');
      const r = await call('/api/preorders/' + encodeURIComponent(p.id) + '/pay', {amountCents: cents, idempotencyKey: reqKey, approval: ap});
      close(); load();
      if (r.preorder.status === 'making') setTimeout(() => alert('Paid in full! We\u2019re starting on it now.'), 50);
    } catch (e) { $('#po-go').disabled = false; if ((e.data || {}).code !== 'CANCELLED') say(e.message); }
  });
}
function cancelSheet(j, id, feeOverride) {
  const p = j.preorders.find(x => x.id === id); if (!p) return;
  const fee = feeOverride != null ? feeOverride : p.cancelFeeCents;
  const s = sheetShell(`<h3>Cancel ${esc(p.ref)}?</h3><p>${fee ? `It\u2019s been more than 24 hours, so the 10% cancellation fee applies: <b>${money(fee)}</b> is kept and <b>${money(p.paidCents - fee)}</b> goes back to your wallet.` : `You\u2019re within 24 hours, so it\u2019s free: all <b>${money(p.paidCents)}</b> goes back to your wallet.`}</p>
<div id="po-say" role="alert"></div><button type="button" class="btn" id="po-go">Cancel preorder</button><button type="button" class="btn ghost" id="po-no">Keep it</button>`);
  const {$, close} = s;
  $('#po-no').addEventListener('click', close);
  $('#po-go').addEventListener('click', async () => {
    $('#po-go').disabled = true;
    try { await call('/api/preorders/' + encodeURIComponent(p.id) + '/cancel', {feeCents: fee}); close(); load(); }
    catch (e) {
      if (e.data && e.data.code === 'FEE_CHANGED') { close(); cancelSheet(j, id, e.data.feeCents); return; }
      $('#po-go').disabled = false; $('#po-say').className = 'msg bad'; $('#po-say').textContent = e.message;
    }
  });
}
async function load() {
  if (!tok()) return;
  try { paint(await call('/api/preorders/mine')); } catch (e) {}
}
let tries = 0;
(function wait() { if (!acct.hidden) { load().then(() => { if (location.hash === '#my-preorders') { const h = document.getElementById('my-preorders'); if (h) h.scrollIntoView({block: 'start'}); } }); } else if (tries++ < 120) setTimeout(wait, 500); })();
document.addEventListener('visibilitychange', () => { if (!document.hidden && !acct.hidden) load(); });
})();
