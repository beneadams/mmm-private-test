/* MMM Sales market pickup for members (market-pickup v1).
   Shop: a "Pick up at a market" button on items, shown only when the shop has turned pickup on for an upcoming market.
   The member picks the market and says how they'll pay:
     - Wallet (recommended, no fee): paid in full now; an emailed code approves exactly that amount (no-faceid v1).
     - Cash at the market table: not paid until the seller records the cash. Preorders can't be cash unless the shop allows it.
     - Card ahead of time: sign the market acknowledgment, then pay by card during the shop's card payment window.
   Account page: "My market pickups" with payment and pickup status, and the next step for each one.
   The server checks everything again; numbers on this page are never trusted. */
(() => {
'use strict';
const TOK = 'mmm-wallet-token';
const tok = () => { try { return localStorage.getItem(TOK) || ''; } catch (e) { return ''; } };
if (!tok()) return;
const API = (localStorage.getItem('mmm-wallet-api') || (location.hostname.endsWith('.pythonanywhere.com') ? location.origin : '')).replace(/\/$/, '');
const CAT = (localStorage.getItem('mmm-api') || '').replace(/\/$/, '');
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const money = c => '$' + ((c || 0) / 100).toFixed(2);
const when = iso => { if (!iso) return ''; try { return new Date(iso).toLocaleString([], {weekday: 'short', month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit'}); } catch (e) { return iso; } };
const day = (s, e) => { if (!s) return ''; try { return new Date(s + 'T12:00:00').toLocaleDateString([], {weekday: 'short', month: 'short', day: 'numeric'}) + (e && e !== s ? ' \u2013 ' + new Date(e + 'T12:00:00').toLocaleDateString([], {month: 'short', day: 'numeric'}) : ''); } catch (x) { return s; } };
const key = () => 'p' + Date.now().toString(36) + Math.random().toString(36).slice(2, 12);

const css = document.createElement('style');
css.textContent = `
.mp-btn{min-height:44px;padding:10px 18px;border-radius:999px;font:inherit;font-weight:700;font-size:15px;cursor:pointer;margin-top:8px}
.mp-back{position:fixed;inset:0;background:rgba(0,0,0,.55);display:flex;align-items:flex-end;justify-content:center;z-index:60}
.mp-sheet{width:100%;max-width:520px;max-height:92vh;overflow:auto;margin:0;border-radius:20px 20px 0 0;padding:20px 18px calc(20px + env(safe-area-inset-bottom));background:var(--card,#fff)}
.mp-sheet h3{margin:0 0 10px}.mp-sheet .btn{width:100%;margin-top:12px}
.mp-sheet label{display:block;font-size:14px;font-weight:600;margin:10px 0 0}
.mp-sheet select,.mp-sheet input[type=text]{display:block;width:100%;box-sizing:border-box;min-height:44px;padding:10px 12px;margin-top:4px;border-radius:12px;border:1px solid var(--line,#ddd);font:inherit;font-size:16px;background:#fff;color:inherit}
.mp-ways{display:grid;gap:8px;margin-top:6px}
.mp-ways label{display:flex;gap:10px;align-items:flex-start;margin:0;padding:12px;border:1px solid var(--line,#ddd);border-radius:12px;font-weight:600}
.mp-ways label small{display:block;font-weight:400;opacity:.8;margin-top:2px}
.mp-ways input{margin-top:3px}.mp-ways label[aria-disabled=true]{opacity:.5}
.mp-sum{display:grid;grid-template-columns:auto 1fr;gap:6px 14px;margin:12px 0 0;font-size:15px}.mp-sum b{text-align:right}
.mp-ack{max-height:38vh;overflow:auto;border:1px solid var(--line,#ddd);border-radius:12px;padding:10px 12px;font-size:14px;line-height:1.45}
.mp-ack p{margin:0 0 8px}
.mp-check{display:flex!important;gap:10px;align-items:flex-start;font-weight:500!important}.mp-check input{margin-top:3px}
.mp-item{border-top:1px solid var(--line,#eee);padding:12px 0}.mp-item:first-child{border-top:0}
.mp-tags{display:flex;gap:6px;flex-wrap:wrap;margin:6px 0}
.mp-tag{font-size:12px;font-weight:700;padding:3px 9px;border-radius:999px;background:#eef}
.mp-tag.ok{background:#dff5e3}.mp-tag.wait{background:#fff3cd}.mp-tag.bad{background:#f8d7da}
.mp-item .btn{min-height:44px;margin:6px 6px 0 0}
#my-pickups{scroll-margin-top:110px}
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
function loadPayApprove() { /* no-faceid v1: approve with a one-time code emailed to the member (topup-email.js) */
  if (window.MMMPayApprove) return Promise.resolve();
  return new Promise(ok => { const s = document.createElement('script'); s.src = 'topup-email.js?v=3'; s.onload = s.onerror = () => ok(); document.head.appendChild(s); });
}
async function approve(itemId, amountCents) {
  await loadPayApprove();
  if (!window.MMMPayApprove) throw new Error('Please close and reopen the app, then try again. Nothing was charged.');
  return MMMPayApprove.approve({itemId, cents: amountCents, what: 'Pay ' + money(amountCents) + ' from your wallet for a market pickup.', call});
}
function sheet(html) {
  const back = document.createElement('div'); back.className = 'mp-back'; back.setAttribute('role', 'dialog'); back.setAttribute('aria-modal', 'true');
  back.innerHTML = '<div class="mp-sheet card">' + html + '</div>';
  document.body.appendChild(back);
  back.addEventListener('click', e => { if (e.target === back) back.remove(); });
  return back;
}
const windowLine = m => {
  if (m.cardWindow === 'open') return 'Card payments are open now, until ' + when(m.cardCloses) + '.';
  if (m.cardWindow === 'not_yet') return 'Card payments open ' + when(m.cardOpens) + ' and close ' + when(m.cardCloses) + '. You can sign the form now and pay then.';
  if (m.cardWindow === 'closed') return 'Card payments for this market have closed.';
  return 'The shop hasn\u2019t set the card payment day yet.';
};
const feeLine = m => (m.cardFeeBps || m.cardFeeCents) ? 'Card fee: ' + [m.cardFeeBps ? (m.cardFeeBps / 100) + '%' : '', m.cardFeeCents ? money(m.cardFeeCents) : ''].filter(Boolean).join(' + ') + '.' : 'No card fee.';

let info = null;   // {markets, acknowledgment, walletOpen}
async function loadInfo() {
  try { info = await call('/api/pickup/markets'); } catch (e) { info = null; }
  return info;
}

// ------------------------------------------------------------------ shop: Pick up at a market
const feedEl = document.getElementById('feed');
let items = new Map();
function pickable(it) {
  if (!it || !['regular', 'preorder', 'clearance'].includes(it.type) || !(it.priceCents > 0)) return false;
  if (it.qty != null && +it.qty <= 0) return false;
  return !(it.type === 'preorder' && it.closes && it.closes < new Date().toISOString().slice(0, 10));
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
function decorate() {
  if (!feedEl || !items.size || !info || !info.markets.length) return;
  feedEl.querySelectorAll('article.post').forEach(art => {
    if (art.dataset.mp) return;
    const it = items.get(art.id.replace(/^item-/, ''));
    if (!pickable(it)) return;
    const anchor = art.querySelector('.po-row') || art.querySelector('.ck-row') || art.querySelector('.howbuy');
    if (!anchor) return;
    art.dataset.mp = '1';
    const b = document.createElement('button'); b.type = 'button'; b.className = 'btn ghost mp-btn'; b.textContent = 'Pick up at a market';
    anchor.after(b);
    b.addEventListener('click', () => {
      const p = picks(art, it);
      if (p.missing) { alert('Fill in ' + p.missing + ' first.'); return; }
      start(it, p.sel);
    });
  });
}
async function loadItems() {
  try {
    const r = await fetch(CAT + '/api/catalog', {headers: {Authorization: 'Bearer ' + tok()}, cache: 'no-store'});
    if (!r.ok) return;
    items = new Map(((await r.json()).items || []).map(i => [String(i.id), i]));
    decorate();
  } catch (e) {}
}

function start(it, sel) {
  const ms = info.markets;
  const pre = it.type === 'preorder';
  const s = sheet(`<h3>Pick up at a market</h3>
  <div><b>${esc(it.title)}</b>${Object.keys(sel).length ? '<br><small>' + esc(Object.entries(sel).map(([k, v]) => k + ': ' + v).join(', ')) + '</small>' : ''}</div>
  <label>Which market<select id="mp-m">${ms.map(m => `<option value="${esc(m.showId)}">${esc(m.title)} \u2014 ${esc(day(m.startDate, m.endDate))}${m.place ? ', ' + esc(m.place) : ''}</option>`).join('')}</select></label>
  <div id="mp-where" style="font-size:14px;margin-top:4px"></div>
  <label>Quantity<select id="mp-q">${Array.from({length: Math.max(1, Math.min(10, it.qty != null ? +it.qty : 10))}, (_, i) => `<option>${i + 1}</option>`).join('')}</select></label>
  <label>How you\u2019ll pay</label>
  <div class="mp-ways" role="radiogroup" aria-label="How you'll pay">
    <label><input type="radio" name="mp-w" value="wallet" ${info.walletOpen ? 'checked' : 'disabled'}><span>From my wallet now <small>Recommended. No fee. Paid in full right away with a code we email you, so it\u2019s all set when you get there.${info.walletOpen ? '' : ' (Not open to everyone yet.)'}</small></span></label>
    <label id="mp-cash-l"><input type="radio" name="mp-w" value="cash" ${info.walletOpen ? '' : 'checked'}><span>Cash at the market table <small>Bring the exact total. It isn\u2019t paid until we take your cash at the table.</small></span></label>
    <label><input type="radio" name="mp-w" value="card"><span>Card, ahead of time <small id="mp-card-s"></small></span></label>
  </div>
  <div class="mp-sum" id="mp-sum"></div>
  <div id="mp-say" aria-live="polite"></div>
  <button type="button" class="btn" id="mp-go">Continue</button><button type="button" class="btn ghost" id="mp-no">Not now</button>`);
  const $ = q => s.querySelector(q);
  const say = (t, k) => { $('#mp-say').innerHTML = t ? `<div class="msg ${k || 'bad'}" role="alert">${t}</div>` : ''; };
  const market = () => ms.find(m => m.showId === $('#mp-m').value);
  const way = () => (s.querySelector('input[name=mp-w]:checked') || {}).value;
  let q = null;
  async function requote() {
    const m = market();
    $('#mp-where').textContent = [m.place, m.address].filter(Boolean).join(', ') + (m.note ? ' \u2014 ' + m.note : '');
    $('#mp-card-s').textContent = 'Sign the market acknowledgment, then pay by card before the market. ' + feeLine(m) + ' ' + windowLine(m);
    const cashOff = pre && !m.cashPreorders;
    const cl = $('#mp-cash-l'); cl.setAttribute('aria-disabled', cashOff ? 'true' : 'false'); cl.querySelector('input').disabled = cashOff;
    if (cashOff) { cl.querySelector('small').textContent = 'Preorders are paid before we make them, so cash at pickup isn\u2019t offered for this one.'; if (way() === 'cash') $('input[value=card]').checked = true; }
    say(''); q = null; $('#mp-sum').innerHTML = '';
    if (!way()) return;
    try {
      q = await call('/api/pickup/quote', {showId: m.showId, itemId: it.id, qty: +$('#mp-q').value, choices: sel, method: way()});
      $('#mp-sum').innerHTML = `<span>Item total</span><b>${money(q.subtotalCents)}</b>${q.feeCents ? `<span>Card fee</span><b>${money(q.feeCents)}</b>` : ''}<span>${way() === 'cash' ? 'Bring in cash' : 'You pay'}</span><b>${money(q.totalCents)}</b>`;
    } catch (e) { say(esc(e.message)); }
  }
  s.querySelectorAll('select, input[name=mp-w]').forEach(x => x.addEventListener('change', requote));
  $('#mp-no').addEventListener('click', () => s.remove());
  requote();
  const reqKey = key();
  $('#mp-go').addEventListener('click', async () => {
    if (!q) { await requote(); if (!q) return; }
    const m = market(), w = way(), go = $('#mp-go');
    const body = {showId: m.showId, itemId: it.id, qty: +$('#mp-q').value, choices: sel, method: w, key: reqKey, expectCents: q.totalCents};
    go.disabled = true; say('');
    try {
      if (w === 'wallet') body.approval = await approve(q.approvalItem, q.totalCents);
      const r = await call('/api/pickup/orders', body);
      const p = r.pickup;
      if (w === 'card') { s.remove(); ackSheet(p, m); return; }
      $('.mp-sheet').innerHTML = `<h3>Reserved \u2014 ${esc(p.code)}</h3><div class="msg ok" role="status">${w === 'wallet' ? money(p.totalCents) + ' was paid from your wallet. It\u2019s all set.' : 'Bring ' + money(p.totalCents) + ' in cash to our table. It counts as paid once we take your cash.'} Pick it up at ${esc(p.market)}${m.startDate ? ' on ' + esc(day(m.startDate, m.endDate)) : ''}. Show this code: <b>${esc(p.code)}</b>.</div><a class="btn" href="wallet.html#my-pickups">See my market pickups</a><button type="button" class="btn ghost" id="mp-done">Keep shopping</button>`;
      s.querySelector('#mp-done').addEventListener('click', () => s.remove());
    } catch (e) {
      go.disabled = false;
      const d = e.data || {};
      if (d.code === 'NEED_FUNDS') { say(esc(e.message) + ' <a href="wallet.html#add">Add funds</a>'); return; }
      if (d.code === 'CANCELLED') return;
      if (d.code === 'PRICE_CHANGED') { say(esc(e.message)); requote(); return; }
      say(esc(e.message));
    }
  });
}

// The market acknowledgment, then the card step. Same wording as the shop's acknowledgment form.
function ackSheet(p, m) {
  const a = info.acknowledgment;
  const s = sheet(`<h3>Market acknowledgment</h3>
  <p style="margin:0 0 8px">Card payments need this signed first. <b>${esc(p.item)}</b> \u00d7${p.qty}, pickup at ${esc(p.market)} \u2014 ${money(p.totalCents)}${p.feeCents ? ' including a ' + money(p.feeCents) + ' card fee' : ''}.</p>
  <div class="mp-ack"><p>${esc(a.intro)}</p>${a.paragraphs.map(x => `<p>${esc(x)}</p>`).join('')}</div>
  <label class="mp-check"><input type="checkbox" id="mp-ok"><span>I have read and agree to this acknowledgment.</span></label>
  <label>Type your full name to sign<input type="text" id="mp-name" autocomplete="name" maxlength="80"></label>
  <div id="mp-say" aria-live="polite"></div>
  <button type="button" class="btn" id="mp-sign">Sign</button><button type="button" class="btn ghost" id="mp-no">Later</button>`);
  const $ = q => s.querySelector(q);
  const say = (t, k) => { $('#mp-say').innerHTML = t ? `<div class="msg ${k || 'bad'}" role="alert">${t}</div>` : ''; };
  $('#mp-no').addEventListener('click', () => { s.remove(); paintList(); });
  $('#mp-sign').addEventListener('click', async () => {
    if (!$('#mp-ok').checked) { say('Check the box first.'); return; }
    try {
      const r = await call('/api/pickup/orders/' + encodeURIComponent(p.id) + '/acknowledge', {agree: true, version: a.version, sha256: a.sha256, typedName: $('#mp-name').value});
      s.remove(); cardStep(r.pickup, m);
    } catch (e) { say(esc(e.message)); }
  });
}
async function cardStep(p) {
  let html;
  try {
    const r = await call('/api/pickup/orders/' + encodeURIComponent(p.id) + '/card/start', {});
    html = `<h3>Pay ${money(r.amountCents)} by card</h3><div class="msg ok" role="status">Signed. ${esc(r.note)}</div>${r.cardLink ? `<a class="btn" href="${esc(r.cardLink)}" target="_blank" rel="noopener">Pay by card with Square</a>` : '<div class="msg info">The shop will send you the card payment link.</div>'}<p style="font-size:14px">It shows as paid here once the shop confirms your Square payment.</p>`;
  } catch (e) {
    html = `<h3>Signed \u2014 ${esc(p.code)}</h3><div class="msg wait" role="status">${esc(e.message)}</div><p style="font-size:14px">Your pickup is saved. Paying from your wallet ahead of time has no fee.</p>`;
  }
  const s = sheet(html + '<a class="btn ghost" href="wallet.html#my-pickups">See my market pickups</a><button type="button" class="btn ghost" id="mp-x">Close</button>');
  s.querySelector('#mp-x').addEventListener('click', () => { s.remove(); paintList(); });
}

if (feedEl) {
  loadInfo().then(() => { if (info && info.markets.length) { loadItems(); new MutationObserver(() => setTimeout(decorate, 0)).observe(feedEl, {childList: true, subtree: true}); } });
}

// ------------------------------------------------------------------ account page: My market pickups
const acct = document.getElementById('acct');
function listCard() {
  let c = document.getElementById('mp-acct');
  if (c) return c;
  c = document.createElement('div'); c.className = 'card acct'; c.id = 'mp-acct'; c.hidden = true;
  c.innerHTML = '<h3 class="acct-h" id="my-pickups"><span class="ico" aria-hidden="true">\u{1F6CD}\uFE0F</span>My market pickups</h3><div id="mp-list" aria-live="polite"></div>';
  const after = document.getElementById('po-acct') || document.getElementById('ord-acct') || acct.querySelector('.card.hero');
  if (after) after.after(c); else acct.appendChild(c);
  return c;
}
const PAY = {PAID: ['Paid', 'ok'], UNPAID: ['Not paid yet', 'wait'], CARD_STARTED: ['Waiting for card payment', 'wait'], CANCELLED: ['Cancelled', 'bad']};
const PICK = {RESERVED: 'Reserved', READY: 'Ready for pickup', PICKED_UP: 'Picked up', CANCELLED: 'Cancelled'};
function next(p) {
  if (p.payStatus === 'CANCELLED') return 'Cancelled' + (p.cancelNote ? ' (' + esc(p.cancelNote) + ')' : '') + (p.refundCents ? '. ' + money(p.refundCents) + ' went back to your wallet.' : '.');
  if (p.pickupStatus === 'PICKED_UP') return 'Picked up ' + when(p.pickedUpAt) + '. Enjoy!';
  if (p.payStatus === 'PAID') return 'Paid by ' + esc(p.paidHow) + '. Show code <b>' + esc(p.code) + '</b> at our table.';
  if (p.method === 'cash') return 'Bring ' + money(p.totalCents) + ' in cash to our table and show code <b>' + esc(p.code) + '</b>. It counts as paid once we take your cash.';
  if (!p.acknowledged) return 'Sign the market acknowledgment, then pay by card ahead of time.';
  return windowLine(p) + ' Pay exactly ' + money(p.totalCents) + ' and put ' + esc(p.code) + ' in the payment note.';
}
async function paintList() {
  if (!acct) return;
  let j; try { j = await call('/api/pickup/orders'); } catch (e) { return; }
  const c = listCard();
  if (!j.pickups.length) { c.hidden = true; return; }
  if (!info) await loadInfo();
  c.hidden = false;
  c.querySelector('#mp-list').innerHTML = j.pickups.map(p => `<div class="mp-item" data-id="${esc(p.id)}"><b>${esc(p.item)}</b> \u00d7${p.qty} \u2014 ${money(p.totalCents)}${p.choices ? '<br><small>' + esc(p.choices) + '</small>' : ''}<br><small>${esc(p.market)}${p.marketStart ? ', ' + esc(when(p.marketStart)) : ''} \u00b7 ${esc(p.code)}</small>
    <div class="mp-tags"><span class="mp-tag ${PAY[p.payStatus][1]}">${PAY[p.payStatus][0]}</span><span class="mp-tag">${{wallet: 'Wallet', cash: 'Cash at pickup', card: 'Card ahead'}[p.method]}</span>${p.payStatus !== 'CANCELLED' ? `<span class="mp-tag ${p.pickupStatus === 'READY' ? 'ok' : ''}">${PICK[p.pickupStatus]}</span>` : ''}</div>
    <div style="font-size:14px">${next(p)}</div>
    ${p.method === 'card' && p.payStatus !== 'PAID' && p.payStatus !== 'CANCELLED' ? (p.acknowledged ? (p.cardWindow === 'open' ? '<button type="button" class="btn" data-a="pay">Pay by card</button>' : '') : '<button type="button" class="btn" data-a="sign">Sign the acknowledgment</button>') : ''}
    ${p.payStatus !== 'PAID' && p.payStatus !== 'CANCELLED' ? '<button type="button" class="btn ghost" data-a="cancel">Cancel</button>' : ''}</div>`).join('');
  c.querySelectorAll('.mp-item button').forEach(b => b.addEventListener('click', async () => {
    const p = j.pickups.find(x => x.id === b.closest('.mp-item').dataset.id);
    if (b.dataset.a === 'sign') { if (info) ackSheet(p, null); return; }
    if (b.dataset.a === 'pay') { cardStep(p); return; }
    if (b.dataset.a === 'cancel' && confirm('Cancel this pickup? Nothing has been paid on it.')) {
      try { await call('/api/pickup/orders/' + encodeURIComponent(p.id) + '/cancel', {}); } catch (e) { alert(e.message); }
      paintList();
    }
  }));
  if (location.hash === '#my-pickups') c.scrollIntoView();
}
if (acct) paintList();
})();
