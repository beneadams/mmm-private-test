/* zelle-addfunds v1: Add funds by Zelle (no fees). Turned on by the server (/api/config addFunds === 'zelle').
   The member picks an amount, agrees to the terms and approves the exact amount with an email code (no-faceid v1).
   The server saves a pending deposit with a short memo code and gives back the shop's Zelle email/phone.
   Nothing here moves money or talks to Zelle: the member sends it in their own bank app, and the shop marks it
   received in Seller admin. Until then it shows as "On the way" and can't be spent. */
/* venmo-beta v2: beta testers can pick Venmo (Friends & Family) instead of Zelle when the server sends venmoTo.
   Fee rule on every method: no-fee option only, the shop credits what actually lands, fees are on the sender's side. */
(function () {
  var cfg = null, busy = false, last = null, via = 'zelle';
  var FEE_RULE = 'Send it as <b>Friends &amp; Family</b> (personal) or your app\'s no-fee option. The shop credits the amount that actually lands in its account, so it has to match. Any fee your app charges comes out on your side. The shop doesn\'t cover fees.';
  var q = function (s) { return document.querySelector(s); };
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return {'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]; }); };
  var usd = function (c) { return '$' + (c / 100).toFixed(2); };
  var short = function (c) { return '$' + (c / 100).toFixed(c % 100 ? 2 : 0); };
  function key() { return (crypto.randomUUID ? crypto.randomUUID() : String(Date.now()) + Math.random().toString(16).slice(2)).replace(/-/g, '').slice(0, 40); }
  function amountNow() {
    var on = q('#amts button.on'), t = q('#amt').value.trim().replace(/^\$/, '');
    if (t) return /^\d+(\.\d{1,2})?$/.test(t) ? Math.round(parseFloat(t) * 100) : 0;
    return on ? +on.dataset.c : 0;
  }
  function toLine(to) { return to ? esc(to.recipient) + (to.name ? ' <small>(' + esc(to.name) + ')</small>' : '') : ''; }
  function copyBtn(text, label) { return '<button type="button" class="zl-copy" data-copy="' + esc(text) + '">' + esc(label || 'Copy') + '</button>'; }

  function css() {
    if (q('#zl-css')) return;
    var s = document.createElement('style'); s.id = 'zl-css';
    s.textContent = '.zl-steps{margin:10px 0 0;padding:12px 14px;border-radius:14px;border:1px solid rgba(160,120,220,.45);background:rgba(160,120,220,.10)}' +
      '.zl-steps ol{margin:6px 0 0 18px;padding:0}.zl-steps li{margin:8px 0;line-height:1.4}' +
      '.zl-big{display:inline-block;font-size:18px;font-weight:700;letter-spacing:.04em;margin-right:6px;word-break:break-all}' +
      '.zl-copy{font:inherit;font-size:13px;padding:6px 12px;min-height:34px;border-radius:999px;border:1px solid rgba(160,120,220,.6);background:transparent;color:inherit;cursor:pointer;vertical-align:middle}' +
      '.zl-dep{padding:12px 0;border-top:1px solid rgba(160,120,220,.25)}.zl-dep:first-child{border-top:0}' +
      '.zl-dep .zl-top{display:flex;justify-content:space-between;gap:10px;align-items:baseline}' +
      '.zl-via{display:flex;gap:8px;margin:10px 0 4px}.zl-via button{flex:1;font:inherit;font-weight:600;min-height:44px;border-radius:999px;border:1px solid rgba(160,120,220,.6);background:transparent;color:inherit;cursor:pointer}' +
      '.zl-via button[aria-pressed=true]{background:rgba(160,120,220,.28);border-color:rgba(160,120,220,1)}' +
      '.zl-fee{margin:8px 0 0;font-size:13px;line-height:1.4}' +
      '.zl-cancel{font:inherit;font-size:13px;background:none;border:0;color:inherit;opacity:.8;text-decoration:underline;padding:8px 0;cursor:pointer}';
    document.head.appendChild(s);
  }

  function venmoSteps(d, to) {
    return '<div class="zl-steps"><b>Send ' + usd(d.amountCents) + ' by Venmo</b><ol>' +
      '<li>Open Venmo and pay:<br><span class="zl-big">' + esc(to.recipient) + '</span>' + copyBtn(to.recipient) +
      '<br><small>Check the username is exactly <b>' + esc(to.recipient) + '</b> before you send.</small></li>' +
      '<li>Send exactly <span class="zl-big">' + usd(d.amountCents) + '</span>' + copyBtn((d.amountCents / 100).toFixed(2)) + '</li>' +
      '<li>Put this code in the note ("What\'s this for?"):<br><span class="zl-big">' + esc(d.memo) + '</span>' + copyBtn(d.memo) +
      '<br><small>The code tells the shop the money is yours.</small></li>' +
      '<li>Choose <b>Friends &amp; Family</b>. Leave <b>Turn on for purchases</b> OFF. That option charges a fee, and it would come out of what the shop gets.</li></ol>' +
      '<p class="zl-fee">' + FEE_RULE + '</p>' +
      '<small>It shows as <b>On the way</b> and can\'t be spent until the shop sees it arrive and confirms it.</small></div>';
  }

  function stepsHtml(d, to) {
    if (d.via === 'venmo') return venmoSteps(d, to);
    return '<div class="zl-steps"><b>Send ' + usd(d.amountCents) + ' by Zelle</b><ol>' +
      '<li>Open your bank\'s app or Zelle and send to:<br><span class="zl-big">' + esc(to.recipient) + '</span>' + copyBtn(to.recipient) +
      (to.name ? '<br><small>It should show as <b>' + esc(to.name) + '</b>.</small>' : '') + '</li>' +
      '<li>Send exactly <span class="zl-big">' + usd(d.amountCents) + '</span>' + copyBtn((d.amountCents / 100).toFixed(2)) + '</li>' +
      '<li>Put this code in the memo:<br><span class="zl-big">' + esc(d.memo) + '</span>' + copyBtn(d.memo) +
      '<br><small>The code tells the shop the money is yours.</small></li></ol>' +
      '<p class="zl-fee">' + FEE_RULE + '</p>' +
      '<small>It shows as <b>On the way</b> and can\'t be spent until the shop sees it arrive and confirms it.</small></div>';
  }

  function paint(w) {
    if (!cfg || !w) return;
    var card = q('#zl-card');
    if (!card) {
      var act = q('#activity'); if (!act) return;
      card = document.createElement('div'); card.className = 'card'; card.id = 'zl-card';
      act.closest('.card').before(card);
    }
    var deps = (w.zelleDeposits || []).filter(function (d) { return d.source === 'member' && d.status === 'pending'; });
    var zto = w.zelleTo || cfg.zelleTo, vto = w.venmoTo || cfg.venmoTo;
    if (!deps.length) { card.hidden = true; card.innerHTML = ''; return; }
    card.hidden = false;
    var allV = deps.every(function (d) { return d.via === 'venmo'; }), anyV = deps.some(function (d) { return d.via === 'venmo'; });
    card.innerHTML = '<h3>Waiting for your ' + (allV ? 'Venmo' : anyV ? 'payment' : 'Zelle') + '</h3>' + deps.map(function (d) {
      var to = d.via === 'venmo' ? (vto || (d.sendTo || null)) : zto;
      return '<div class="zl-dep" data-id="' + esc(d.id) + '"><div class="zl-top"><b>' + usd(d.amountCents) + (d.via === 'venmo' ? ' Venmo' : ' Zelle') + ' · memo ' + esc(d.memo) + '</b>' +
        '<span class="pill p-PENDING">On the way</span></div><small>Started ' + esc(new Date(d.created * 1000).toLocaleString()) + '</small>' +
        (to ? stepsHtml(d, to) : '') +
        '<button type="button" class="zl-cancel">I didn\'t send this. Cancel it</button></div>';
    }).join('');
  }

  document.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('.zl-copy');
    if (b) {
      var t = b.dataset.copy, done = function () { var o = b.textContent; b.textContent = 'Copied'; setTimeout(function () { b.textContent = o; }, 1500); };
      if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(t).then(done, done); else done();
      return;
    }
    var c = e.target.closest && e.target.closest('.zl-cancel');
    if (c) {
      var id = c.closest('.zl-dep').dataset.id;
      if (!confirm('Cancel this deposit? Only do this if you did NOT send the money. If you already sent it, keep it so the shop can match it.')) return;
      c.disabled = true;
      api('/api/wallet/zelle/' + encodeURIComponent(id) + '/cancel', {method: 'POST', body: '{}'})
        .then(function (r) { render(r.wallet); show('Canceled. Nothing was added or taken.', 'ok'); })
        .catch(function (x) { c.disabled = false; show(esc(x.message), 'bad'); });
    }
  });

  function setVia(v) {
    via = (v === 'venmo' && cfg.venmoTo) ? 'venmo' : 'zelle';
    document.querySelectorAll('.zl-via button').forEach(function (b) { b.setAttribute('aria-pressed', String(b.dataset.via === via)); });
    var nb = q('#zl-go'); if (nb) nb.textContent = via === 'venmo' ? 'Get my Venmo code' : 'Get my Zelle code';
    var how = q('#zl-how');
    if (how) how.textContent = via === 'venmo' ? 'Venmo to ' + cfg.venmoTo.recipient + ' (Friends & Family, no fees)' : 'Zelle' + (cfg.zelleTo && cfg.zelleTo.name ? ' to ' + cfg.zelleTo.name : '') + ' (no fees)';
    var vt = q('#zl-vto');
    if (vt) { vt.hidden = via !== 'venmo'; }
  }

  function setup() {
    var to = cfg.zelleTo, mn = short(cfg.minCents), hasV = !!cfg.venmoTo;
    var sub = q('#add + .sub'); if (sub) sub.innerHTML = (hasV ? 'By Zelle or Venmo, no fees.' : 'By Zelle, no fees.') + ' <span class="af-min">' + mn + '</span> minimum.';
    var hero = q('.card.hero p'); if (hero) hero.textContent = 'Zelle deposits show as On the way until the shop sees the money arrive and confirms it. Then you can spend it.';
    var rules = q('#af-rules');
    if (rules) rules.innerHTML = '<b>Minimum <span class="af-min">' + mn + '</span>, up to <span class="af-max"></span>.</b><br><b>' + (hasV ? 'By Zelle, or Venmo for beta testers.' : 'By Zelle.') + '</b> You send it from your own app.<p class="zl-fee">' + FEE_RULE + '</p>' +
      (hasV ? '<div class="zl-via" role="group" aria-label="How you\'ll send it"><button type="button" data-via="zelle" aria-pressed="true">Zelle</button><button type="button" data-via="venmo" aria-pressed="false">Venmo</button></div>' +
        '<div id="zl-vto" hidden><small>Venmo goes to <b>' + esc(cfg.venmoTo.recipient) + '</b>. Beta test option: Friends &amp; Family only.</small></div>' : '');
    document.querySelectorAll('.zl-via button').forEach(function (b) { b.onclick = function () { setVia(b.dataset.via); }; });
    var lbl = q('#amt') && q('#amt').closest('label'); if (lbl && lbl.firstChild && lbl.firstChild.nodeType === 3) lbl.firstChild.textContent = 'Or type another amount (';
    var holder = q('#holder'); if (holder) holder.closest('.card').hidden = true;
    var terms = q('ul.terms');
    if (terms) {
      var h = terms.closest('.card').querySelector('h3 .num'); if (h) h.textContent = '2';
      terms.innerHTML = '<li>Credit can be used only for Magic Mouse Memories items, preorders and shipping, online or at markets.</li>' +
        '<li>You send the money yourself by Zelle' + (hasV ? ' or Venmo' : '') + ', with the memo code we give you. These payments usually can\'t be undone, so check the name and amount before you send.</li>' +
        '<li>Fees: whether you use Zelle, Venmo or Cash App, send it as Friends &amp; Family (personal) or the app\'s no-fee option. The shop credits the net amount that actually lands in its account, so it has to match what you send. Any fee your app charges comes out on your side; the shop doesn\'t cover fees.</li>' +
        '<li>Funds show as "On the way" until the shop sees your payment arrive and confirms it, and can\'t be spent before then.</li>' +
        '<li>If a preorder or shipping costs less than what was held, the difference goes back to your credit.</li>' +
        '<li>You can ask for unused credit to be refunded to you.</li>' +
        '<li>Store credit is not a bank account and earns no interest.</li>';
    }
    var sum = q('.summary');
    if (sum) sum.innerHTML = '<span>Amount</span><b id="sum-amt">Choose an amount</b><span>How</span><b id="zl-how">Zelle' + (to && to.name ? ' to ' + esc(to.name) : '') + ' (no fees)</b><span>Spendable</span><b>When the net amount that arrived is confirmed</b>';
    var pay = q('#pay'), nb = document.createElement('button');
    nb.className = 'btn'; nb.type = 'button'; nb.id = 'zl-go'; nb.textContent = 'Get my Zelle code';
    pay.hidden = true; pay.disabled = true; pay.after(nb);
    nb.onclick = go;
    setVia('zelle');
    if (!cfg.depositsOpen) {
      nb.disabled = true;
      show(cfg.zelleSetUp ? 'Adding funds isn\'t open for your account yet. Nothing was charged.' : 'Zelle isn\'t set up for the shop yet, so adding funds is off for now. Nothing was charged.', 'wait');
    }
  }

  async function go() {
    if (busy) return;
    var c = amountNow(), b = q('#zl-go');
    if (!(c > 0)) return show('Choose an amount first.', 'bad');
    if (c < cfg.minCents || c > cfg.maxCents) return show('Enter between ' + short(cfg.minCents) + ' and ' + short(cfg.maxCents) + '.', 'bad');
    if (!q('#agree').checked) return show('Please read how store credit works and tick the box first.', 'bad');
    busy = true; b.disabled = true; show('', '');
    var k = (last && last.c === c && last.v === via) ? last.k : key();
    last = {c: c, k: k, v: via};
    try {
      var approval = await approveTopup(c);
      var r = await api('/api/wallet/zelle', {method: 'POST', body: JSON.stringify({amountCents: c, idempotencyKey: k,
        termsVersion: cfg.zelleTermsVersion, approval: approval, via: via})});
      last = null;
      render(r.wallet);
      show('Saved. Your memo code is <b>' + esc(r.deposit.memo) + '</b>. Send ' + usd(r.deposit.amountCents) + (r.deposit.via === 'venmo' ? ' by Venmo (Friends &amp; Family)' : ' by Zelle') + ' using the steps below.', 'ok');
      var zc = q('#zl-card'); if (zc && zc.scrollIntoView) setTimeout(function () { zc.scrollIntoView({behavior: 'smooth', block: 'start'}); }, 50);
      q('#amt').value = ''; document.querySelectorAll('#amts button.on').forEach(function (x) { x.classList.remove('on'); });
      if (typeof poll === 'function') poll();
    } catch (x) {
      show(esc(x.message).replace('Nothing was charged', 'Nothing was saved'), 'bad');
    } finally { busy = false; b.disabled = !cfg.depositsOpen; }
  }

  window.MMMZelle = {
    start: function (conf) {
      cfg = conf; window.MMM_ZELLE = true; css(); setup();
      var orig = window.render;
      if (typeof orig === 'function' && !orig._zl) {
        window.render = function (w) { orig(w); try { paint(w); } catch (e) {} };
        window.render._zl = true;
      }
      paint(window._w);
      try { document.dispatchEvent(new Event('change')); } catch (e) {}
    }
  };
})();
