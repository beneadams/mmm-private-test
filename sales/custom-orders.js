/* MMM Sales: custom order requests for members.
   - Shop page: a "Request a custom order" tile in the slide-out menu, a small card on the front page,
     and "Want it customized?" under each item (prefills the item).
   - Account page (wallet.html): a card with the member's requests and their status.
   Requests are private between the member and the sellers. Signed-out visitors see a locked teaser.
   All server text is shown as plain text. Every check also happens on the server. */
(function () {
  'use strict';
  var TOK = 'mmm-wallet-token';
  var API = (localStorage.getItem('mmm-wallet-api') || (location.hostname.endsWith('.pythonanywhere.com') || location.hostname === 'localhost' || location.hostname === '127.0.0.1' ? location.origin : '')).replace(/\/$/, '');
  var MAXP = 3;
  var onShop = !!document.getElementById('feed');
  var onAcct = !!document.getElementById('acct');

  function el(tag, attrs, kids) {
    var e = document.createElement(tag);
    if (attrs) for (var k in attrs) {
      var v = attrs[k];
      if (k === 'text') e.textContent = v;
      else if (k === 'class') e.className = v;
      else if (k.slice(0, 2) === 'on') e.addEventListener(k.slice(2), v);
      else if (v !== null && v !== undefined && v !== false) e.setAttribute(k, v === true ? '' : v);
    }
    (kids || []).forEach(function (c) { if (c) e.appendChild(typeof c === 'string' ? document.createTextNode(c) : c); });
    return e;
  }
  function token() { return localStorage.getItem(TOK) || ''; }
  async function api(path, opt) {
    opt = opt || {};
    var h = {};
    if (opt.json !== undefined) { h['Content-Type'] = 'application/json'; opt.body = JSON.stringify(opt.json); }
    if (token()) h.Authorization = 'Bearer ' + token();
    var r;
    try { r = await fetch(API + path, { method: opt.method || 'GET', headers: h, body: opt.body, cache: 'no-store' }); }
    catch (e) { throw new Error('Can\u2019t reach the shop right now. Check your connection and try again.'); }
    var j = {}; try { j = await r.json(); } catch (e) {}
    if (r.status === 413) throw new Error('Those photos are too big together. Try fewer or smaller photos.');
    if (!r.ok) { var x = new Error(j.error || ('Something went wrong (' + r.status + '). Try again.')); x.status = r.status; throw x; }
    return j;
  }
  function when(t) { return new Date(t * 1000).toLocaleDateString([], { month: 'short', day: 'numeric' }); }
  function dateLabel(d) { var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(d || ''); if (!m) return d; try { return new Date(+m[1], m[2] - 1, +m[3]).toLocaleDateString([], { month: 'short', day: 'numeric', year: 'numeric' }); } catch (e) { return d; } }

  /* ---------------- styles (match community.css / theme.css) ---------------- */
  var css = el('style');
  css.textContent = [
    '.co-scrim{position:fixed;inset:0;z-index:64;background:rgba(43,32,110,.38);backdrop-filter:blur(2px)}',
    '.co-panel{position:fixed;top:0;right:0;bottom:0;z-index:65;width:min(460px,96vw);display:flex;flex-direction:column;background:var(--bg,#fbf7fd);box-shadow:-12px 0 40px rgba(43,32,110,.25);transform:translateX(105%);transition:transform .3s cubic-bezier(.2,.8,.2,1);border-radius:22px 0 0 22px;overflow:hidden;text-align:left;font-family:var(--sans,system-ui);color:var(--ink,#2f2a3d)}',
    '.co-panel.on{transform:none}',
    '.co-top{padding:calc(14px + env(safe-area-inset-top)) 14px 10px 18px;background:linear-gradient(120deg,#e1d6f6,#f9e2ec 60%,#d9f6ea);display:flex;align-items:center;gap:8px}',
    '.co-top h2{margin:0;font:800 19px var(--round,system-ui);flex:1}',
    '.co-x{width:42px;height:42px;border-radius:50%;border:0;background:rgba(255,255,255,.8);font-size:22px;line-height:1;color:#4f3a9a;cursor:pointer}',
    '.co-tabs{display:flex;gap:6px;padding:10px 14px;border-bottom:1px solid var(--line,#e7def4);background:#fff}',
    '.co-tabs button{flex:1;border:1px solid var(--line,#e7def4);background:#fff;border-radius:999px;padding:8px 12px;font:700 14px var(--sans,system-ui);color:#4f3a9a;cursor:pointer;min-height:40px}',
    '.co-tabs button[aria-selected="true"]{background:linear-gradient(135deg,#7759c4,#c25a9f);color:#fff;border-color:transparent}',
    '.co-tabs .co-dot{display:inline-block;min-width:18px;margin-left:6px;padding:0 6px;border-radius:999px;background:#e0599b;color:#fff;font-size:12px}',
    '.co-body{flex:1;overflow-y:auto;padding:14px 16px calc(28px + env(safe-area-inset-bottom));-webkit-overflow-scrolling:touch}',
    '.co-sec{background:#fff;border:1px solid var(--line,#e7def4);border-radius:18px;padding:12px 14px;margin:0 0 12px;box-shadow:0 4px 14px rgba(119,89,196,.06)}',
    '.co-sec h3{margin:0 0 4px;font:800 15px var(--round,system-ui);color:var(--lav-ink,#4f3a9a)}',
    '.co-panel label{display:block;font:700 14px var(--sans,system-ui);margin:10px 0 4px}',
    '.co-panel label .opt{font-weight:500;color:var(--muted,#6b6483);font-size:12.5px;margin-left:4px}',
    '.co-panel textarea,.co-panel input[type=text],.co-panel input[type=number],.co-panel input[type=date],.co-panel select{width:100%;box-sizing:border-box;border:1px solid var(--line,#e7def4);border-radius:12px;padding:10px 12px;font:16px var(--sans,system-ui);background:#fff;color:var(--ink,#2f2a3d);min-height:44px}',
    '.co-panel textarea{min-height:76px;resize:vertical}',
    '.co-row2{display:grid;grid-template-columns:1fr 1fr;gap:10px}',
    '.co-hint{font-size:12.5px;color:var(--muted,#6b6483);margin:4px 0 0}',
    '.co-count{font-size:12px;color:var(--muted,#6b6483);text-align:right;margin-top:2px}',
    '.co-chk{display:flex;gap:8px;align-items:flex-start;font-weight:500!important;font-size:14px!important}',
    '.co-chk input{margin-top:3px;width:18px;height:18px;flex:none}',
    '.co-hp{position:absolute!important;left:-9999px!important;width:1px;height:1px;overflow:hidden}',
    '.co-btn{display:inline-flex;align-items:center;justify-content:center;min-height:44px;padding:0 18px;border-radius:14px;border:0;background:linear-gradient(135deg,#7759c4,#c25a9f);color:#fff;font:800 15px var(--sans,system-ui);cursor:pointer;text-decoration:none}',
    '.co-btn.ghost{background:#fff;color:#4f3a9a;border:1px solid rgba(155,132,217,.45)}',
    '.co-btn.small{min-height:38px;padding:0 14px;font-size:14px}',
    '.co-btn[disabled]{opacity:.6}',
    '.co-note{background:var(--pink-soft,#fdf1f6);border:1px solid #f3d3e2;border-radius:14px;padding:10px 12px;font-size:13.5px;line-height:1.45;margin:12px 0}',
    '.co-note b{color:var(--pink-ink,#93346a)}',
    '.co-note a,.co-note button.co-link{color:var(--lav-ink,#4f3a9a);font:inherit;font-weight:700;background:none;border:0;padding:0;text-decoration:underline;cursor:pointer}',
    '.co-msg{border-radius:12px;padding:10px 12px;margin:10px 0;font-size:14px}',
    '.co-msg.ok{background:var(--mint-soft,#e6f9f0);color:var(--mint-ink,#1e6a4f)}',
    '.co-msg.bad{background:#fde8ec;color:var(--bad,#c9405a)}',
    '.co-thumbs{display:flex;gap:8px;flex-wrap:wrap;margin-top:8px}',
    '.co-thumb{position:relative;width:76px;height:76px;border-radius:12px;overflow:hidden;border:1px solid var(--line,#e7def4);background:var(--lav-soft,#efe9fb)}',
    '.co-thumb img{width:100%;height:100%;object-fit:cover;display:block}',
    '.co-thumb button{position:absolute;top:3px;right:3px;width:26px;height:26px;border-radius:50%;border:0;background:rgba(255,255,255,.92);color:#93346a;font-size:16px;line-height:1;cursor:pointer}',
    '.co-chip{display:flex;align-items:center;gap:8px;background:var(--lav-soft,#efe9fb);border-radius:12px;padding:8px 10px;font-size:14px}',
    '.co-chip b{flex:1;min-width:0;overflow-wrap:anywhere}',
    '.co-chip button{border:0;background:#fff;border-radius:999px;padding:6px 10px;font:700 13px var(--sans,system-ui);color:#4f3a9a;cursor:pointer}',
    '.co-pill{display:inline-block;font:800 11px var(--sans,system-ui);letter-spacing:.04em;text-transform:uppercase;padding:3px 9px;border-radius:999px;background:var(--lav-soft,#efe9fb);color:var(--lav-ink,#4f3a9a)}',
    '.co-pill.reviewing{background:var(--peach,#fae9e6);color:var(--peach-ink,#8a4b14)}',
    '.co-pill.quoted{background:var(--pink,#f9e2ec);color:var(--pink-ink,#93346a)}',
    '.co-pill.accepted,.co-pill.done{background:var(--mint-soft,#e6f9f0);color:var(--mint-ink,#1e6a4f)}',
    /* co-date v1: tidy date field on iPhone (no overflow, same height, left aligned, placeholder) */
    '.co-row2{grid-template-columns:minmax(0,2fr) minmax(0,3fr);align-items:end}',
    '@media(max-width:350px){.co-row2{grid-template-columns:minmax(0,1fr)}}',
    '.co-row2>div{min-width:0}',
    '.co-panel .mmm-cdate{position:relative;display:block;min-width:0;margin:0;padding:0;border:0;background:none}',
    '.co-panel .mmm-cdate input[type=date]{-webkit-appearance:none;appearance:none;display:block;width:100%;max-width:100%;min-width:0;height:44px;margin:0;padding:0 36px 0 12px;line-height:42px;text-align:left;background:#fff url("data:image/svg+xml,%3Csvg xmlns=%27http://www.w3.org/2000/svg%27 viewBox=%270 0 24 24%27 fill=%27none%27 stroke=%27%237759c4%27 stroke-width=%272%27 stroke-linecap=%27round%27%3E%3Crect x=%273%27 y=%275%27 width=%2718%27 height=%2716%27 rx=%273%27/%3E%3Cpath d=%27M3 10h18M8 3v4M16 3v4%27/%3E%3C/svg%3E") no-repeat right 11px center/18px 18px;color:var(--ink,#2f2a3d)}',
    '.co-panel .mmm-cdate input[type=date]:focus{outline:none;border-color:#9b84d9;box-shadow:0 0 0 3px rgba(155,132,217,.25)}',
    '.co-panel .mmm-cdate input[type=date]::-webkit-date-and-time-value{text-align:left;margin:0;padding:0;min-height:42px;line-height:42px}',
    '.co-panel .mmm-cdate input[type=date]::-webkit-datetime-edit{padding:0;line-height:42px}',
    '.co-panel .mmm-cdate input[type=date]::-webkit-calendar-picker-indicator{position:absolute;right:0;top:0;width:44px;height:44px;margin:0;padding:0;opacity:0;cursor:pointer}',
    '.mmm-cdate.mmm-cdate-empty input[type=date]:not(:focus)::-webkit-datetime-edit{color:transparent}',
    '.mmm-cdate.mmm-cdate-empty input[type=date]:not(:focus){color:transparent;-webkit-text-fill-color:transparent}',
    '.mmm-cdate.mmm-cdate-empty input[type=date]:not(:focus)::-webkit-datetime-edit-month-field,.mmm-cdate.mmm-cdate-empty input[type=date]:not(:focus)::-webkit-datetime-edit-day-field,.mmm-cdate.mmm-cdate-empty input[type=date]:not(:focus)::-webkit-datetime-edit-year-field,.mmm-cdate.mmm-cdate-empty input[type=date]:not(:focus)::-webkit-datetime-edit-text{color:transparent}',
    '.mmm-cdate .mmm-cdate-ph{position:absolute;left:13px;top:0;line-height:44px;font:16px var(--sans,system-ui);line-height:44px;color:var(--muted,#6b6483);pointer-events:none;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:calc(100% - 48px)}',
    '.mmm-cdate:not(.mmm-cdate-empty) .mmm-cdate-ph,.mmm-cdate input:focus+.mmm-cdate-ph{display:none}',
    '.co-pill.declined{background:#eeedf2;color:#5d5a6b}',
    '.co-req{background:#fff;border:1px solid var(--line,#e7def4);border-radius:18px;padding:12px 14px;margin:0 0 12px}',
    '.co-req.unread{border-color:#c9b6f0;box-shadow:0 0 0 2px rgba(155,132,217,.18)}',
    '.co-req-h{display:flex;align-items:center;justify-content:space-between;gap:8px;font-size:12.5px;color:var(--muted,#6b6483)}',
    '.co-req h4{margin:8px 0 4px;font:800 16px var(--round,system-ui);overflow-wrap:anywhere}',
    '.co-pre{white-space:pre-line;overflow-wrap:anywhere;margin:4px 0;font-size:14px}',
    '.co-facts{display:flex;flex-wrap:wrap;gap:6px 12px;font-size:13px;color:var(--muted,#6b6483);margin:6px 0}',
    '.co-quote{background:linear-gradient(135deg,#fdf1f6,#efe9fb);border-radius:14px;padding:10px 12px;margin:10px 0}',
    '.co-quote b.p{font:800 20px var(--round,system-ui);color:var(--pink-ink,#93346a)}',
    '.co-thread{margin:8px 0 0;padding:0;list-style:none}',
    '.co-thread li{font-size:14px;padding:7px 10px;border-radius:12px;margin:6px 0;max-width:88%;white-space:pre-line;overflow-wrap:anywhere}',
    '.co-thread li.seller{background:var(--lav-soft,#efe9fb)}',
    '.co-thread li.member{background:var(--mint-soft,#e6f9f0);margin-left:auto}',
    '.co-thread li.status{background:none;max-width:100%;padding:2px 0;font-size:12.5px;color:var(--muted,#6b6483);text-align:center}',
    '.co-thread small{display:block;font-size:11.5px;color:var(--muted,#6b6483);margin-top:2px}',
    '.co-reply{display:flex;gap:8px;align-items:flex-end;margin-top:8px}',
    '.co-reply textarea{min-height:44px!important;flex:1}',
    '.co-empty{color:var(--muted,#6b6483);font-size:14px;text-align:center;padding:12px}',
    '.co-lockbox{text-align:center;padding:18px 10px}',
    '.co-lockbox .ic{font-size:30px}',
    '.co-card{margin:18px 0;border-radius:24px;padding:16px;background:linear-gradient(150deg,#fff 0%,#efe9fb 60%,#fdf1f6 100%);border:1px solid var(--line,#e7def4);box-shadow:var(--shadow,0 6px 22px rgba(119,89,196,.1))}',
    '.co-card .k{margin:0;font:800 12px var(--sans,system-ui);letter-spacing:.12em;text-transform:uppercase;color:var(--brand,#a8559a)}',
    '.co-card h2{margin:4px 0 4px;font:800 19px var(--round,system-ui)}',
    '.co-card p{margin:0 0 10px;font-size:14px;color:var(--muted,#6b6483)}',
    '.co-card .cta{display:flex;gap:8px;flex-wrap:wrap}',
    '.co-ilink{margin:8px 0 0;font-size:13.5px;color:var(--muted,#6b6483)}',
    '.co-ilink button{border:0;background:none;padding:0;font:700 13.5px var(--sans,system-ui);color:var(--lav-ink,#4f3a9a);text-decoration:underline;cursor:pointer}',
    '.co-acct-list{margin:6px 0 10px;padding:0;list-style:none}',
    '.co-acct-list li{display:flex;justify-content:space-between;align-items:center;gap:8px;padding:8px 0;border-top:1px solid var(--line,#e7def4);font-size:14px}',
    '.co-acct-list li:first-child{border-top:0}',
    '.co-acct-list span.t{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}',
    'body.co-lock{overflow:hidden}'
  ].join('\n');
  document.head.appendChild(css);

  /* ---------------- the sheet ---------------- */
  var panel, scrim, body, tabsEl, lastFocus, isOpen = false, view = 'form';
  var draft = { itemId: '', itemTitle: '', photos: [] };
  var mine = null, items = null;

  function build() {
    scrim = el('div', { class: 'co-scrim', hidden: true, onclick: close });
    body = el('div', { class: 'co-body', id: 'co-body', tabindex: '-1' });
    tabsEl = el('div', { class: 'co-tabs', role: 'tablist' });
    panel = el('div', { class: 'co-panel', id: 'co-panel', role: 'dialog', 'aria-modal': 'true', 'aria-labelledby': 'co-title', hidden: true }, [
      el('div', { class: 'co-top' }, [el('img', { src: 'logo-round-192.png', alt: '', width: '40', height: '40' }), el('h2', { id: 'co-title', text: 'Custom orders' }),
        el('button', { type: 'button', class: 'co-x', 'aria-label': 'Close', onclick: close }, ['\u00d7'])]), tabsEl, body]);
    document.addEventListener('keydown', function (e) { if (isOpen && e.key === 'Escape') { e.preventDefault(); close(); } });
    document.body.appendChild(scrim); document.body.appendChild(panel);
  }
  function open(which, item) {
    if (!panel) build();
    if (item) { draft.itemId = item.id || ''; draft.itemTitle = item.title || ''; }
    if (!isOpen) lastFocus = document.activeElement;
    isOpen = true; scrim.hidden = false; panel.hidden = false; document.body.classList.add('co-lock');
    requestAnimationFrame(function () { panel.classList.add('on'); });
    if (which === 'mine') mine = null;
    show(which || 'form');
    setTimeout(function () { var x = panel.querySelector('.co-x'); if (x) x.focus(); }, 60);
  }
  function close() {
    if (!isOpen) return; isOpen = false;
    panel.classList.remove('on'); document.body.classList.remove('co-lock');
    setTimeout(function () { if (!isOpen) { panel.hidden = true; scrim.hidden = true; } }, 320);
    if (/^#custom-(order|requests)/.test(location.hash)) history.replaceState(null, '', location.pathname + location.search);
    if (lastFocus && lastFocus.focus) lastFocus.focus();
  }
  function tabs() {
    tabsEl.textContent = '';
    tabsEl.hidden = !token();
    var unread = mine ? mine.filter(function (r) { return r.unread; }).length : 0;
    [['form', 'New request'], ['mine', 'My requests']].forEach(function (t) {
      var b = el('button', { type: 'button', role: 'tab', 'aria-selected': view === t[0] ? 'true' : 'false', onclick: function () { if (t[0] === 'mine') mine = null; show(t[0]); } }, [t[1]]);
      if (t[0] === 'mine' && unread) b.appendChild(el('span', { class: 'co-dot', text: String(unread), 'aria-label': unread + ' with news' }));
      tabsEl.appendChild(b);
    });
  }
  function show(which) {
    view = which; tabs(); body.textContent = ''; body.scrollTop = 0;
    if (!token()) return viewLocked();
    if (which === 'mine') viewMine(); else viewForm();
  }

  function viewLocked() {
    body.appendChild(el('div', { class: 'co-sec co-lockbox' }, [
      el('div', { class: 'ic', 'aria-hidden': 'true', text: '\uD83D\uDD12' }),
      el('h3', { text: 'Custom orders are for members' }),
      el('p', { class: 'co-hint', text: 'Join free to ask us for something made just for you: your colors, a name, a different size. We reply with a price and a ready time, and nothing is charged until you say yes.' }),
      el('div', { style: 'display:flex;gap:8px;justify-content:center;margin-top:12px;flex-wrap:wrap' }, [el('a', { class: 'co-btn', href: 'wallet.html', text: 'Join free' }), el('a', { class: 'co-btn ghost', href: 'wallet.html', text: 'Sign in' })])]));
  }

  /* ---------------- new request form ---------------- */
  function counter(input, max) {
    var c = el('div', { class: 'co-count', 'aria-hidden': 'true', text: '0/' + max });
    input.addEventListener('input', function () { c.textContent = input.value.length + '/' + max; });
    return c;
  }
  function returnsLink() {
    return el('button', { type: 'button', class: 'co-link', onclick: function () {
      if (window.MMMCommunity) { close(); setTimeout(function () { window.MMMCommunity.open('returns'); }, 330); }
      else location.href = './#community-returns';
    } }, ['Return policy']);
  }
  async function loadItems() {
    if (items) return items;
    try { var j = await api('/api/catalog'); items = (j.items || []).filter(function (i) { return i.id && i.title && i.type !== 'news'; }).map(function (i) { return { id: i.id, title: i.title }; }).sort(function (a, b) { return a.title.localeCompare(b.title); }); }
    catch (e) { items = []; }
    return items;
  }
  function viewForm() {
    var msg = el('div', { role: 'status', 'aria-live': 'polite' });
    var want = el('textarea', { id: 'co-want', name: 'want', maxlength: '600', required: true, placeholder: 'For example: Mouse ears like the Core Ears, in teal and gold, with a bow' });
    var details = el('textarea', { id: 'co-details', name: 'details', maxlength: '1000', placeholder: 'Colors, size, names or words to add, anything else' });
    var qty = el('input', { type: 'number', id: 'co-qty', name: 'qty', min: '1', max: '50', value: '1', inputmode: 'numeric' });
    var today = new Date(); today.setMinutes(today.getMinutes() - today.getTimezoneOffset());
    var need = el('input', { type: 'date', id: 'co-need', name: 'needBy', min: today.toISOString().slice(0, 10) });
    var needBox = el('span', { class: 'mmm-cdate mmm-cdate-empty' }, [need, el('span', { class: 'mmm-cdate-ph', 'aria-hidden': 'true', text: 'Pick a date' })]);
    var needSync = function () { needBox.className = 'mmm-cdate' + (need.value ? '' : ' mmm-cdate-empty'); };
    need.addEventListener('input', needSync); need.addEventListener('change', needSync); need.addEventListener('blur', needSync);
    var budget = el('input', { type: 'text', id: 'co-budget', name: 'budget', maxlength: '40', placeholder: 'e.g. $30 to $40', inputmode: 'text' });
    var hp = el('input', { type: 'text', name: 'website', tabindex: '-1', autocomplete: 'off' });
    var agree = el('input', { type: 'checkbox', id: 'co-agree' });
    var file = el('input', { type: 'file', accept: 'image/*', multiple: true, hidden: true, onchange: function () { addPhotos(file.files); file.value = ''; } });
    var thumbs = el('div', { class: 'co-thumbs' });
    var addBtn = el('button', { type: 'button', class: 'co-btn ghost small', onclick: function () { file.click(); } }, ['Add photos']);
    var itemBox = el('div');

    function drawItem() {
      itemBox.textContent = '';
      if (draft.itemId) {
        itemBox.appendChild(el('div', { class: 'co-chip' }, [el('span', { 'aria-hidden': 'true', text: '\u2728' }), el('b', { text: draft.itemTitle }),
          el('button', { type: 'button', 'aria-label': 'Remove ' + draft.itemTitle, onclick: function () { draft.itemId = ''; draft.itemTitle = ''; drawItem(); } }, ['Change'])]));
        return;
      }
      var sel = el('select', { id: 'co-item', 'aria-label': 'Item it\u2019s based on' }, [el('option', { value: '', text: 'None, or not sure' })]);
      sel.onchange = function () { var o = sel.options[sel.selectedIndex]; draft.itemId = sel.value; draft.itemTitle = sel.value ? o.textContent : ''; if (sel.value) drawItem(); };
      itemBox.appendChild(sel);
      loadItems().then(function (list) { list.forEach(function (i) { sel.appendChild(el('option', { value: i.id, text: i.title })); }); });
    }
    function drawThumbs() {
      thumbs.textContent = '';
      draft.photos.forEach(function (p, n) {
        thumbs.appendChild(el('div', { class: 'co-thumb' }, [el('img', { src: p.url, alt: 'Reference photo ' + (n + 1) }),
          el('button', { type: 'button', 'aria-label': 'Remove photo ' + (n + 1), onclick: function () { URL.revokeObjectURL(p.url); draft.photos.splice(n, 1); drawThumbs(); } }, ['\u00d7'])]));
      });
      addBtn.hidden = draft.photos.length >= MAXP;
    }
    async function addPhotos(list) {
      var arr = Array.prototype.slice.call(list || []);
      for (var i = 0; i < arr.length; i++) {
        if (draft.photos.length >= MAXP) { say(msg, 'You can add ' + MAXP + ' photos at most.', 'bad'); break; }
        var f = arr[i];
        if (!/^image\//.test(f.type || 'image/')) { say(msg, 'That file isn\u2019t a photo.', 'bad'); continue; }
        var blob = await shrink(f);
        if (blob.size > 12 * 1024 * 1024) { say(msg, 'That photo is too big (12 MB at most).', 'bad'); continue; }
        draft.photos.push({ blob: blob, url: URL.createObjectURL(blob) });
      }
      drawThumbs();
    }

    var send = el('button', { type: 'submit', class: 'co-btn', style: 'width:100%' }, ['Send my request']);
    var form = el('form', { novalidate: true, onsubmit: async function (e) {
      e.preventDefault(); say(msg, '');
      if (want.value.trim().length < 5) { say(msg, 'Tell us what you\u2019d like made (a sentence is fine).', 'bad'); want.focus(); return; }
      var q = parseInt(qty.value, 10);
      if (!(q >= 1 && q <= 50)) { say(msg, 'Quantity has to be between 1 and 50.', 'bad'); qty.focus(); return; }
      if (!agree.checked) { say(msg, 'Please tick the box to say you understand how custom requests work.', 'bad'); agree.focus(); return; }
      var fd = new FormData();
      fd.append('want', want.value); fd.append('details', details.value); fd.append('qty', String(q));
      fd.append('needBy', need.value); fd.append('budget', budget.value); fd.append('itemId', draft.itemId || '');
      fd.append('contact', (form.querySelector('input[name=co-contact]:checked') || {}).value || 'app');
      fd.append('agree', '1'); fd.append('website', hp.value);
      draft.photos.forEach(function (p, n) { fd.append('photos', p.blob, 'photo' + (n + 1) + '.jpg'); });
      send.disabled = true; send.textContent = 'Sending\u2026';
      try {
        await api('/api/custom-orders', { method: 'POST', body: fd });
        draft.photos.forEach(function (p) { URL.revokeObjectURL(p.url); });
        draft = { itemId: '', itemTitle: '', photos: [] };
        mine = null; await loadMine();
        show('mine');
        body.insertBefore(el('div', { class: 'co-msg ok', role: 'status', text: 'Request sent! We\u2019ll reply here with questions or a quote. Nothing is charged.' }), body.firstChild);
      } catch (x) { say(msg, x.message, 'bad'); send.disabled = false; send.textContent = 'Send my request'; }
    } }, [
      el('p', { class: 'co-hint', style: 'margin:0 0 12px', text: 'Tell us what you\u2019d like and we\u2019ll reply with a price and a ready time. Only you and our shop can see your request.' }),
      el('div', { class: 'co-sec' }, [el('h3', { text: 'What you\u2019d like' }),
        el('label', { for: 'co-want' }, ['What should we make?']), want, counter(want, 600),
        el('label', { for: 'co-item' }, ['Based on one of our items', el('span', { class: 'opt', text: 'optional' })]), itemBox,
        el('label', { for: 'co-details' }, ['Colors, size, names, other details', el('span', { class: 'opt', text: 'optional' })]), details, counter(details, 1000)]),
      el('div', { class: 'co-sec' }, [el('h3', { text: 'How many and when' }),
        el('div', { class: 'co-row2' }, [el('div', {}, [el('label', { for: 'co-qty' }, ['Quantity']), qty]),
          el('div', {}, [el('label', { for: 'co-need' }, ['Need it by', el('span', { class: 'opt', text: 'optional' })]), needBox])]),
        el('label', { for: 'co-budget' }, ['Budget', el('span', { class: 'opt', text: 'optional' })]), budget]),
      el('div', { class: 'co-sec' }, [el('h3', { text: 'Reference photos' }),
        el('p', { class: 'co-hint', text: 'Up to ' + MAXP + ' photos of something similar, colors you like, or a sketch. Optional.' }), thumbs, el('div', { style: 'margin-top:8px' }, [addBtn]), file]),
      el('div', { class: 'co-sec' }, [el('h3', { text: 'How we reach you' }),
        el('label', { class: 'co-chk' }, [el('input', { type: 'radio', name: 'co-contact', value: 'app', checked: true }), 'Reply in my account (on this site)']),
        el('label', { class: 'co-chk' }, [el('input', { type: 'radio', name: 'co-contact', value: 'email' }), 'Reply here and email me too']),
        el('p', { class: 'co-hint', text: 'We use the email on your account. It\u2019s never shown to anyone else.' })]),
      el('label', { class: 'co-hp', 'aria-hidden': 'true' }, ['Leave this empty', hp]),
      el('div', { class: 'co-note' }, [el('b', { text: 'Good to know: ' }), 'A request isn\u2019t an order yet. It becomes one only after we send a quote and you accept it. Nothing is charged now. Custom items are final sale, as in our ', returnsLink(), '.']),
      el('label', { class: 'co-chk' }, [agree, 'I understand: this is a request, and custom items are final sale.']),
      msg, el('div', { style: 'margin-top:12px' }, [send])]);
    body.appendChild(form);
    drawItem(); drawThumbs();
  }
  function say(box, t, k) { box.textContent = ''; if (t) box.appendChild(el('div', { class: 'co-msg ' + (k || 'ok'), text: t })); }
  // Shrink big phone photos before upload (keeps uploads fast; the server re-saves them anyway).
  function shrink(f) {
    return new Promise(function (res) {
      if (!window.URL || !document.createElement('canvas').getContext) return res(f);
      var img = new Image(), u = URL.createObjectURL(f);
      img.onload = function () {
        try {
          var s = Math.min(1, 1600 / Math.max(img.naturalWidth, img.naturalHeight));
          var c = document.createElement('canvas'); c.width = Math.round(img.naturalWidth * s); c.height = Math.round(img.naturalHeight * s);
          c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
          c.toBlob(function (b) { URL.revokeObjectURL(u); res(b && b.size < f.size ? b : f); }, 'image/jpeg', 0.85);
        } catch (e) { URL.revokeObjectURL(u); res(f); }
      };
      img.onerror = function () { URL.revokeObjectURL(u); res(f); };
      img.src = u;
    });
  }

  /* ---------------- my requests ---------------- */
  async function loadMine() {
    if (!token()) { mine = []; return mine; }
    try { mine = (await api('/api/custom-orders/mine')).requests || []; } catch (e) { if (e.status === 401) mine = []; else throw e; }
    updateBadges();
    return mine;
  }
  function viewMine() {
    var box = el('div', {}, [el('p', { class: 'co-empty', text: 'Loading\u2026' })]);
    body.appendChild(box);
    (mine ? Promise.resolve(mine) : loadMine()).then(function (list) {
      box.textContent = '';
      if (!list.length) {
        box.appendChild(el('div', { class: 'co-sec co-lockbox' }, [el('h3', { text: 'No requests yet' }), el('p', { class: 'co-hint', text: 'When you send one, you\u2019ll see its status, our replies and any quote here.' }),
          el('button', { type: 'button', class: 'co-btn', style: 'margin-top:10px', onclick: function () { show('form'); } }, ['Request a custom order'])]));
        return;
      }
      list.forEach(function (r) { box.appendChild(reqCard(r)); });
      tabs();
      var news = list.filter(function (r) { return r.unread; });
      news.forEach(function (r) { api('/api/custom-orders/' + encodeURIComponent(r.id) + '/seen', { method: 'POST', json: {} }).catch(function () {}); r.unread = false; });
      if (news.length) setTimeout(function () { tabs(); updateBadges(); }, 1500);
    }).catch(function (e) { box.textContent = ''; box.appendChild(el('div', { class: 'co-msg bad', text: e.message })); });
  }
  function reqCard(r) {
    var card = el('article', { class: 'co-req' + (r.unread ? ' unread' : ''), id: 'co-req-' + r.id });
    function redraw(nr) { var n = reqCard(nr); card.replaceWith(n); var i = mine.findIndex(function (x) { return x.id === nr.id; }); if (i >= 0) mine[i] = nr; }
    card.appendChild(el('div', { class: 'co-req-h' }, [el('span', { class: 'co-pill ' + r.status, text: r.statusLabel }), el('span', { text: 'Sent ' + when(r.created) })]));
    card.appendChild(el('h4', { text: r.itemTitle ? 'Based on: ' + r.itemTitle : 'Custom request' }));
    card.appendChild(el('p', { class: 'co-pre', text: r.want }));
    if (r.details) card.appendChild(el('p', { class: 'co-pre', style: 'color:var(--muted,#6b6483)', text: r.details }));
    var facts = ['Quantity ' + r.qty];
    if (r.needBy) facts.push('Need by ' + dateLabel(r.needBy));
    if (r.budget) facts.push('Budget ' + r.budget);
    if (r.photos.length) facts.push(r.photos.length + ' photo' + (r.photos.length === 1 ? '' : 's'));
    card.appendChild(el('div', { class: 'co-facts' }, facts.map(function (f) { return el('span', { text: f }); })));
    if (r.photos.length) {
      var th = el('div', { class: 'co-thumbs' });
      r.photos.forEach(function (u, n) { th.appendChild(el('div', { class: 'co-thumb' }, [el('img', { alt: 'Your photo ' + (n + 1), 'data-src': u })])); });
      card.appendChild(th); authImgs(th);
    }
    if (r.quote) {
      var q = el('div', { class: 'co-quote' }, [el('div', { class: 'co-hint', style: 'margin:0', text: 'Our quote' }), el('b', { class: 'p', text: r.quote }),
        el('div', { style: 'font-size:14px', text: 'Ready in ' + r.quoteReady + (r.qty > 1 ? ' \u00b7 for all ' + r.qty : '') })]);
      if (r.canAnswerQuote) {
        var m = el('div', { role: 'status' });
        var ans = async function (a) {
          try { var j = await api('/api/custom-orders/' + encodeURIComponent(r.id) + '/answer', { method: 'POST', json: { answer: a, quoteCents: r.quoteCents } }); redraw(j.request); }
          catch (x) { say(m, x.message, 'bad'); if (x.status === 409) { mine = null; setTimeout(function () { show('mine'); }, 1500); } }
        };
        q.appendChild(el('p', { class: 'co-hint', text: 'Accepting says yes to this price and time. It\u2019s not a payment: you\u2019ll pay through your wallet once wallet checkout opens. Custom items are final sale.' }));
        q.appendChild(el('div', { style: 'display:flex;gap:8px;margin-top:8px;flex-wrap:wrap' }, [
          el('button', { type: 'button', class: 'co-btn small', onclick: function () { ans('accept'); } }, ['Accept quote']),
          el('button', { type: 'button', class: 'co-btn ghost small', onclick: function () { ans('decline'); } }, ['No thanks'])]));
        q.appendChild(m);
      } else if (r.status === 'accepted') q.appendChild(el('p', { class: 'co-hint', text: 'You accepted. Payment will go through your wallet once wallet checkout opens.' }));
      card.appendChild(q);
    }
    var th2 = el('ul', { class: 'co-thread' });
    r.messages.forEach(function (mm) {
      th2.appendChild(el('li', { class: mm.kind === 'status' ? 'status' : mm.who }, [mm.kind === 'status' ? (mm.who === 'seller' ? 'Shop: ' : 'You: ') + mm.text : mm.text,
        mm.kind === 'status' ? null : el('small', { text: (mm.who === 'seller' ? 'Magic Mouse Memories' : 'You') + ' \u00b7 ' + when(mm.at) })]));
    });
    if (r.messages.length) card.appendChild(th2);
    if (r.status !== 'done' && r.status !== 'declined') {
      var ta = el('textarea', { maxlength: '800', rows: '1', 'aria-label': 'Write to the shop about this request', placeholder: 'Write to us\u2026' });
      var m2 = el('div', { role: 'status' });
      var sb = el('button', { type: 'button', class: 'co-btn small', onclick: async function () {
        if (ta.value.trim().length < 2) { ta.focus(); return; }
        sb.disabled = true;
        try { var j = await api('/api/custom-orders/' + encodeURIComponent(r.id) + '/message', { method: 'POST', json: { text: ta.value } }); redraw(j.request); }
        catch (x) { say(m2, x.message, 'bad'); sb.disabled = false; }
      } }, ['Send']);
      card.appendChild(el('div', { class: 'co-reply' }, [ta, sb])); card.appendChild(m2);
    }
    return card;
  }
  // Photos are private: fetch them with the member's sign-in, then show them.
  function authImgs(root) {
    Array.prototype.forEach.call(root.querySelectorAll('img[data-src]'), function (img) {
      fetch(API + img.getAttribute('data-src'), { headers: { Authorization: 'Bearer ' + token() }, cache: 'no-store' })
        .then(function (r) { if (!r.ok) throw 0; return r.blob(); }).then(function (b) { img.src = URL.createObjectURL(b); }).catch(function () { img.alt = 'Photo unavailable'; });
    });
  }

  /* ---------------- hooks on the shop page ---------------- */
  function updateBadges() {
    var n = mine ? mine.filter(function (r) { return r.unread; }).length : 0;
    Array.prototype.forEach.call(document.querySelectorAll('[data-co-count]'), function (b) { b.hidden = !n; b.textContent = n; });
  }
  function menuTile() {
    var bodyEl = document.getElementById('cm-body'), title = document.getElementById('cm-title');
    if (!bodyEl || !title || title.textContent !== 'Menu' || document.getElementById('co-tile')) return;
    var t = el('button', { type: 'button', class: 'cm-tile', id: 'co-tile', onclick: function () {
      var x = document.querySelector('#cm-panel .cm-x'); if (x) x.click();
      setTimeout(function () { open('form'); }, 330);
    } }, [el('span', { class: 'cm-tile-ic', 'aria-hidden': 'true', text: '\uD83E\uDDF5' }),
      el('span', { class: 'cm-tile-tx' }, [el('b', { text: 'Request a custom order' }), el('small', { text: token() ? 'Your colors, names, sizes. See your requests' : 'Members only. Join free' })]),
      el('span', { class: 'co-dot', 'data-co-count': '', hidden: true, style: 'min-width:18px;padding:0 6px;border-radius:999px;background:#e0599b;color:#fff;font-size:12px;text-align:center' }),
      el('span', { class: 'cm-tile-go', 'aria-hidden': 'true', text: '\u203a' })]);
    var tiles = bodyEl.querySelectorAll('.cm-tile'), after = null;
    Array.prototype.forEach.call(tiles, function (x) { var b = x.querySelector('b'); if (b && /Ideas/.test(b.textContent)) after = x; });
    if (after) after.after(t); else bodyEl.appendChild(t);
    updateBadges();
  }
  function frontCard() {
    if (document.getElementById('co-card')) return;
    var c = el('section', { class: 'co-card', id: 'co-card', 'aria-labelledby': 'co-card-h' }, [
      el('p', { class: 'k', text: 'Custom orders' }), el('h2', { id: 'co-card-h', text: 'Want something made just for you?' }),
      el('p', { text: token() ? 'Your colors, a name, a different size. Send a request and we\u2019ll reply with a price and a ready time.' : 'Members can request custom orders: your colors, a name, a different size. Join free to send one.' }),
      el('div', { class: 'cta' }, token() ? [el('button', { type: 'button', class: 'co-btn', onclick: function () { open('form'); } }, ['Request a custom order']),
        el('button', { type: 'button', class: 'co-btn ghost', onclick: function () { open('mine'); } }, ['My requests', el('span', { 'data-co-count': '', hidden: true, style: 'margin-left:6px;min-width:18px;padding:0 6px;border-radius:999px;background:#e0599b;color:#fff;font-size:12px' })])]
        : [el('span', { class: 'co-btn ghost', 'aria-hidden': 'true', style: 'cursor:default' }, ['\uD83D\uDD12 Members only']), el('a', { class: 'co-btn', href: 'wallet.html', text: 'Join free' })])]);
    var anchor = document.getElementById('votes') || document.getElementById('community') || document.getElementById('members-only') || document.getElementById('sections');
    if (anchor && anchor.parentNode) anchor.parentNode.insertBefore(c, anchor.nextSibling);
  }
  function itemLinks() {
    if (!token()) return;
    Array.prototype.forEach.call(document.querySelectorAll('#feed article.post'), function (a) {
      if (a.querySelector('.co-ilink') || a.querySelector('.pill.p-news')) return;
      var id = (a.id || '').replace(/^item-/, ''), h = a.querySelector('h4');
      if (!id || !h) return;
      a.appendChild(el('p', { class: 'co-ilink' }, ['Want it customized? ', el('button', { type: 'button', onclick: function () { open('form', { id: id, title: h.textContent }); } }, ['Request a custom order'])]));
    });
  }
  function fromHash() {
    if (location.hash === '#custom-order') open('form');
    else if (location.hash === '#custom-requests') open('mine');
  }

  /* ---------------- account page card ---------------- */
  function acctCard() {
    var acct = document.getElementById('acct');
    if (!acct || document.getElementById('co-acct')) return;
    var list = el('ul', { class: 'co-acct-list' });
    var c = el('div', { class: 'card acct', id: 'co-acct' }, [el('h3', { class: 'acct-h' }, [el('span', { class: 'ico', 'aria-hidden': 'true', text: '\uD83E\uDDF5' }), 'Your custom order requests']),
      el('p', { class: 'acct-lead', text: 'Private between you and our shop. See our replies, quotes and status.' }), list,
      el('div', { style: 'display:flex;gap:8px;flex-wrap:wrap' }, [el('a', { class: 'btn', href: './#custom-order', text: 'Request a custom order' }), el('a', { class: 'btn ghost', href: './#custom-requests', text: 'See all and reply' })])]);
    var prof = document.getElementById('profile');
    if (prof) prof.after(c); else acct.appendChild(c);
    var draw = function () {
      list.textContent = '';
      if (!token()) return;
      loadMine().then(function (rs) {
        list.textContent = '';
        if (!rs.length) { list.appendChild(el('li', {}, [el('span', { class: 't', text: 'No requests yet.' })])); return; }
        rs.slice(0, 5).forEach(function (r) {
          list.appendChild(el('li', {}, [el('span', { class: 't', text: (r.unread ? '\u2022 ' : '') + (r.itemTitle || r.want) }), el('span', { class: 'co-pill ' + r.status, text: r.statusLabel })]));
        });
      }).catch(function () {});
    };
    draw();
    new MutationObserver(function () { if (!acct.hidden) draw(); }).observe(acct, { attributes: true, attributeFilter: ['hidden'] });
  }

  /* ---------------- start ---------------- */
  window.MMMCustomOrders = { open: open, close: close };
  if (onShop) {
    frontCard();
    var t = 0;
    new MutationObserver(function () { clearTimeout(t); t = setTimeout(itemLinks, 80); }).observe(document.getElementById('feed'), { childList: true });
    itemLinks();
    new MutationObserver(menuTile).observe(document.body, { childList: true, subtree: true });
    window.addEventListener('hashchange', fromHash);
    setTimeout(fromHash, 300);
    if (token()) loadMine().catch(function () {});
  }
  if (onAcct) acctCard();
})();
