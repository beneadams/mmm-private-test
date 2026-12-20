/* MMM Sales wallet checkout in the shop (checkout v1).
   Members get a "Buy now" button on each item they can buy online.
   - Not enough spendable credit for the item: a short note says how much more is needed, then the
     Add funds page opens (wallet.html#add). Nothing is taken.
   - Enough credit: a checkout sheet (quantity, ship or pick up, purchase terms), then a one-time email code (pay-email v1; no-faceid v1) approves
     exactly that item and amount, and the server takes it from the wallet and makes the order.
   The server checks everything again (price, stock, balance, approval); the page's numbers are never trusted. */
(() => {
'use strict';
const TOK = 'mmm-wallet-token';
const tok = () => { try { return localStorage.getItem(TOK) || ''; } catch (e) { return ''; } };
if (!tok()) return;
const API = (localStorage.getItem('mmm-wallet-api') || (location.hostname.endsWith('.pythonanywhere.com') ? location.origin : '')).replace(/\/$/, '');
const CAT = (localStorage.getItem('mmm-api') || '').replace(/\/$/, '');
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const money = c => '$' + (c / 100).toFixed(2);
const ADD_URL = 'wallet.html#add';
const STATES = 'AL AK AZ AR CA CO CT DE DC FL GA HI ID IL IN IA KS KY LA ME MD MA MI MN MS MO MT NE NV NH NJ NM NY NC ND OH OK OR PA RI SC SD TN TX UT VT VA WA WV WI WY PR'.split(' ');

const css = document.createElement('style');
css.textContent = `
.ck-row{display:flex;align-items:center;gap:10px;flex-wrap:wrap;margin-top:8px}
.ck-row .howbuy{margin:0;flex:1 1 180px}
.ck-buy{min-height:44px;padding:10px 20px;border:0;border-radius:999px;font:inherit;font-weight:700;font-size:15px;cursor:pointer}
.ck-note{margin-top:8px}
.ck-back{position:fixed;inset:0;background:rgba(0,0,0,.55);display:flex;align-items:flex-end;justify-content:center;z-index:60}
.ck-sheet{width:100%;max-width:520px;max-height:92vh;overflow:auto;margin:0;border-radius:20px 20px 0 0;padding:20px 18px calc(20px + env(safe-area-inset-bottom));background:var(--card,#fff)}
.ck-sheet h3{margin:0 0 10px}
.ck-sum{display:grid;grid-template-columns:auto 1fr;gap:6px 14px;margin:0 0 12px;font-size:15px}.ck-sum b{text-align:right}
.ck-sheet label{display:block;font-size:14px;font-weight:600;margin:8px 0 0}
.ck-sheet input,.ck-sheet select{display:block;width:100%;box-sizing:border-box;min-height:44px;padding:10px 12px;margin-top:4px;border-radius:12px;border:1px solid var(--line,#ddd);font:inherit;font-size:16px;background:#fff;color:inherit}
.ck-two{display:grid;grid-template-columns:1fr 1fr;gap:8px}
.ck-way{display:flex;gap:8px;margin:6px 0}.ck-way label{flex:1;display:flex;align-items:center;gap:8px;margin:0;padding:10px;border:1px solid var(--line,#ddd);border-radius:12px;font-weight:600}
.ck-way input{width:auto;min-height:0;margin:0}
.ck-terms{display:flex!important;gap:10px;align-items:flex-start;font-weight:500!important;margin-top:12px!important}.ck-terms input{width:auto;min-height:0;margin-top:3px}
.ck-sheet .btn{width:100%;margin-top:12px}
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
async function approvePay(itemId, cents, what) {
  await loadPayApprove();
  if (!window.MMMPayApprove) throw new Error('Please close and reopen the app, then try again. Nothing was charged.');
  return MMMPayApprove.approve({itemId, cents, what, call});
}
const key = () => 'b' + Date.now().toString(36) + Math.random().toString(36).slice(2, 12);

let items = new Map();
async function loadItems() {
  try {
    const r = await fetch(CAT + '/api/catalog', {headers: {Authorization: 'Bearer ' + tok()}, cache: 'no-store'});
    if (!r.ok) return;
    const j = await r.json();
    items = new Map((j.items || []).map(i => [String(i.id), i]));
    decorate();
  } catch (e) {}
}

function buyable(it) {
  if (!it || !['regular', 'preorder', 'clearance'].includes(it.type) || it.priceCents == null || it.priceCents <= 0) return false;
  if (it.qty != null && +it.qty <= 0) return false;
  if (it.type === 'preorder' && it.closes && it.closes < new Date().toISOString().slice(0, 10)) return false;
  if (it.shipMode && it.shipMode !== 'included') return false;
  return true;
}

// The member's picks, read from the item's own choice buttons and fields (custom.js draws them).
function picks(art, it) {
  const groups = (it.custom && it.custom.groups) || [];
  const sel = {}; let extra = 0; const parts = []; let missing = '';
  for (const g of groups) {
    let v = '';
    const b = [...art.querySelectorAll('.co-chips button[aria-pressed="true"]')].find(x => x.dataset.g === g.name);
    const f = [...art.querySelectorAll('select[data-g], input[data-g]')].find(x => x.dataset.g === g.name);
    v = b ? b.dataset.v : (f ? f.value.trim() : '');
    if (g.kind === 'choice' && !v && g.required !== false && !b && !f && g.choices && g.choices.length) v = g.default || g.choices[0].label;
    if (!v) { if (g.required !== false && g.kind === 'text' && !missing) missing = g.name; continue; }
    sel[g.name] = v; parts.push(g.name + ': ' + v);
    if (g.kind === 'choice') { const c = (g.choices || []).find(c => c.label === v); if (c) extra += c.price || 0; }
  }
  return {sel, unit: it.priceCents + extra, parts, missing};
}

function note(art, text, kind) {
  let n = art.querySelector('.ck-note');
  if (!n) { n = document.createElement('div'); n.setAttribute('role', 'alert'); art.querySelector('.ck-row').after(n); }
  n.className = 'msg ' + (kind || 'info') + ' ck-note'; n.textContent = text;
  return n;
}

function needFunds(art, need, close) {
  if (close) close();
  note(art, 'You need ' + money(need) + ' more in your wallet to buy this. Taking you to Add funds\u2026', 'wait');
  setTimeout(() => { location.href = ADD_URL; }, 2200);
}

function decorate() {
  const feed = document.getElementById('feed'); if (!feed || !items.size) return;
  feed.querySelectorAll('article.post').forEach(art => {
    if (art.dataset.ck) return;
    const it = items.get(art.id.replace(/^item-/, ''));
    if (!buyable(it)) return;
    const how = art.querySelector('.howbuy'); if (!how) return;
    art.dataset.ck = '1';
    how.innerHTML = 'Paid from your wallet balance. <a href="#how">How it works</a>';
    const row = document.createElement('div'); row.className = 'ck-row';
    how.replaceWith(row); row.appendChild(how);
    const b = document.createElement('button'); b.type = 'button'; b.className = 'btn ck-buy'; b.textContent = 'Buy now';
    row.prepend(b);
    b.addEventListener('click', () => start(art, it, b));
  });
}

async function start(art, it, btn) {
  const old = art.querySelector('.ck-note'); if (old) old.remove();
  const p = picks(art, it);
  if (p.missing) { note(art, 'Fill in ' + p.missing + ' first.', 'bad'); return; }
  btn.disabled = true;
  let w;
  try { w = await call('/api/wallet'); }
  catch (e) { btn.disabled = false; note(art, e.status === 401 ? 'Sign in again on your account page first.' : e.message, 'bad'); return; }
  btn.disabled = false;
  const avail = w.availableCents || 0;
  if (avail < p.unit) { needFunds(art, p.unit - avail); return; }
  sheet(art, it, p, avail);
}

async function sheet(art, it, p, avail) {
  const maxQ = Math.max(1, Math.min(10, it.qty != null ? +it.qty : 10, Math.floor(avail / p.unit)));
  const back = document.createElement('div'); back.className = 'ck-back'; back.setAttribute('role', 'dialog'); back.setAttribute('aria-modal', 'true'); back.setAttribute('aria-labelledby', 'ck-t');
  back.innerHTML = `<div class="ck-sheet card"><h3 id="ck-t">Checkout</h3>
  <div class="ck-sum"><span>Item</span><b>${esc(it.title)}</b>${p.parts.length ? `<span>Choices</span><b>${esc(p.parts.join(', '))}</b>` : ''}
  <span>Price</span><b>${money(p.unit)}</b>${it.shipMode === 'included' || !it.shipMode ? '<span>Shipping</span><b>Included (U.S.)</b>' : ''}</div>
  ${maxQ > 1 ? `<label>Quantity<select id="ck-q">${Array.from({length: maxQ}, (_, i) => `<option>${i + 1}</option>`).join('')}</select></label>` : ''}
  <div class="ck-sum" style="margin-top:12px"><span>Total from your wallet</span><b id="ck-total">${money(p.unit)}</b><span>Wallet after</span><b id="ck-left">${money(avail - p.unit)}</b></div>
  <div class="ck-way" role="radiogroup" aria-label="How you get it"><label><input type="radio" name="ck-way" value="ship" checked> Ship to me</label><label><input type="radio" name="ck-way" value="pickup"> Pick up at a market</label></div>
  <div id="ck-addr"><label>Name<input id="ck-name" autocomplete="name" maxlength="60"></label>
  <label>Street address<input id="ck-s1" autocomplete="address-line1" maxlength="35"></label>
  <label>Apartment or unit (optional)<input id="ck-s2" autocomplete="address-line2" maxlength="35"></label>
  <label>City<input id="ck-city" autocomplete="address-level2" maxlength="40"></label>
  <div class="ck-two"><label>State<select id="ck-st" autocomplete="address-level1"><option value="">Pick</option>${STATES.map(s => `<option>${s}</option>`).join('')}</select></label>
  <label>ZIP<input id="ck-zip" inputmode="numeric" autocomplete="postal-code" maxlength="10"></label></div></div>
  <label class="ck-terms"><input type="checkbox" id="ck-ok"><span>I agree to the purchase terms: all sales are final, with no returns, exchanges or buyer\u2019s-remorse refunds. Shipping damage is handled separately. <a href="#community-returns" id="ck-rp">Return policy</a></span></label>
  <button type="button" class="btn" id="ck-go">Pay ${money(p.unit)}</button>
  <button type="button" class="btn ghost" id="ck-no">Cancel</button>
  <div id="ck-msg" aria-live="polite"></div></div>`;
  document.body.appendChild(back);
  const $ = s => back.querySelector(s);
  const close = () => back.remove();
  const qty = () => $('#ck-q') ? +$('#ck-q').value : 1;
  const total = () => p.unit * qty();
  const say = (t, k) => { $('#ck-msg').innerHTML = t ? `<div class="msg ${k || 'bad'}" role="alert">${t}</div>` : ''; };
  const upd = () => { $('#ck-total').textContent = money(total()); $('#ck-left').textContent = money(avail - total()); $('#ck-go').textContent = 'Pay ' + money(total()); /* pay-email v1 */ };
  if ($('#ck-q')) $('#ck-q').addEventListener('change', upd);
  back.querySelectorAll('input[name=ck-way]').forEach(r => r.addEventListener('change', () => { $('#ck-addr').hidden = $('input[name=ck-way]:checked').value !== 'ship'; }));
  $('#ck-no').addEventListener('click', close);
  back.addEventListener('click', e => { if (e.target === back) close(); });
  $('#ck-rp').addEventListener('click', e => { if (window.MMMCommunity) { e.preventDefault(); close(); window.MMMCommunity.open('returns'); } });
  try {
    const a = (await call('/api/account/address')).address;
    if (a) { $('#ck-name').value = a.name || ''; $('#ck-s1').value = a.street1 || ''; $('#ck-s2').value = a.street2 || ''; $('#ck-city').value = a.city || ''; $('#ck-st').value = a.state || ''; $('#ck-zip').value = a.zip || ''; }
  } catch (e) {}
  $('#ck-go').focus();
  const reqKey = key();
  $('#ck-go').addEventListener('click', async () => {
    say('');
    const way = $('input[name=ck-way]:checked').value;
    if (!$('#ck-ok').checked) { say('Please check the box to agree to the purchase terms.'); return; }
    const address = way === 'ship' ? {name: $('#ck-name').value, street1: $('#ck-s1').value, street2: $('#ck-s2').value, city: $('#ck-city').value, state: $('#ck-st').value, zip: $('#ck-zip').value, country: 'US'} : null;
    if (address && (!address.name.trim() || !address.street1.trim() || !address.city.trim() || !address.state || !/^\d{5}(-\d{4})?$/.test(address.zip.trim()))) { say('Fill in the whole ship-to address, or choose Pick up at a market.'); return; }
    const amt = total(); const go = $('#ck-go'); go.disabled = true;
    try {
      /* no-faceid v1: a one-time code emailed to the member (topup-email.js) */
      const ap = await approvePay(it.id, amt, 'Pay ' + money(amt) + ' from your wallet for ' + (it.title || 'this item') + '.');
      const r = await call('/api/checkout/buy', {itemId: it.id, choices: p.sel, qty: qty(), key: reqKey, delivery: way, address, termsAccepted: true, expectCents: amt, approval: ap});
      const ref = r.order && (r.order.ref || r.order.number) || '';
      back.querySelector('.ck-sheet').innerHTML = `<h3>Order placed${ref ? ' \u2014 ' + esc(ref) : ''}</h3><div class="msg ok" role="status">${money(amt)} was paid from your wallet${r.availableCents != null ? '. You have ' + money(r.availableCents) + ' left' : ''}. We\u2019ll let you know as your order moves along.</div><a class="btn" href="wallet.html#my-orders">See my orders</a><button type="button" class="btn ghost" id="ck-done">Keep shopping</button>`;
      back.querySelector('#ck-done').addEventListener('click', () => { close(); loadItems(); });
    } catch (x) {
      go.disabled = false;
      const d = x.data || {};
      if (d.code === 'NEED_FUNDS') { needFunds(art, d.neededCents || amt, close); return; }
      if (d.code === 'CANCELLED') return;
      if (d.code === 'PRICE_CHANGED') { say(esc(x.message) + ' Close this and tap Buy now again.'); return; }
      say(esc(x.message));
    }
  });
}

const feed = document.getElementById('feed');
if (feed) new MutationObserver(() => setTimeout(decorate, 0)).observe(feed, {childList: true});
loadItems();
})();
