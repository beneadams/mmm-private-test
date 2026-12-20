/* MMM Sales: Giveaways (members).
   A sheet that slides in from the menu (or opens with #giveaways): current and upcoming giveaways, each
   with its prize, dates, rules and a checklist of entry steps. Members join once (free, no purchase),
   then work through the steps:
   - steps the site checks itself (member, comment, heart, vote) tick on their own;
   - social follows show the platform's icon and open the account in one tap, then the member ticks "Done";
   - steps marked "seller checks" show "Waiting for a check" until a seller confirms.
   The entry counts once every required step is ticked. Server text is shown as plain text only. */
(function () {
  'use strict';
  if (!document.getElementById('feed')) return;
  var API = (localStorage.getItem('mmm-wallet-api') || (location.hostname.endsWith('.pythonanywhere.com') || location.hostname === 'localhost' || location.hostname === '127.0.0.1' ? location.origin : '')).replace(/\/$/, '');
  var TOK = 'mmm-wallet-token';
  function token() { try { return localStorage.getItem(TOK) || ''; } catch (e) { return ''; } }
  function guest() { return !token() || document.body.classList.contains('mmm-guest'); }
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
  function safeHttps(u) { try { var x = new URL(u); return x.protocol === 'https:' ? x.href : ''; } catch (e) { return ''; } }
  async function api(path, opt) {
    opt = opt || {};
    var h = {};
    if (opt.json !== undefined) { h['Content-Type'] = 'application/json'; opt.body = JSON.stringify(opt.json); }
    if (token()) h.Authorization = 'Bearer ' + token();
    var r; try { r = await fetch(API + path, { method: opt.method || 'GET', headers: h, body: opt.body, cache: 'no-store' }); }
    catch (e) { throw new Error('Can\u2019t reach the shop right now. Check your connection.'); }
    var j = {}; try { j = await r.json(); } catch (e) {}
    if (!r.ok) { var x = new Error(j.error || ('Something went wrong (' + r.status + '). Try again.')); x.status = r.status; throw x; }
    return j;
  }
  function when(ts) { return new Date(ts * 1000).toLocaleString([], { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' }); }
  function left(ts) {
    var s = ts - Date.now() / 1000; if (s <= 0) return '';
    var d = Math.floor(s / 86400), h = Math.floor(s % 86400 / 3600);
    return d >= 1 ? d + (d === 1 ? ' day' : ' days') : h >= 1 ? h + (h === 1 ? ' hour' : ' hours') : 'under an hour';
  }
  function icon(p, size) { return window.MMMSocial ? window.MMMSocial.icon(p, size) : el('span', { text: '\uD83C\uDF10' }); }

  var css = el('style');
  css.textContent = [
    '.gw-scrim{position:fixed;inset:0;z-index:60;background:rgba(43,32,110,.38);backdrop-filter:blur(2px)}',
    '.gw-panel{position:fixed;top:0;right:0;bottom:0;z-index:61;width:min(460px,96vw);display:flex;flex-direction:column;background:var(--bg,#fbf7fd);box-shadow:-12px 0 40px rgba(43,32,110,.25);transform:translateX(105%);transition:transform .3s cubic-bezier(.2,.8,.2,1);border-radius:22px 0 0 22px;overflow:hidden;text-align:left}',
    '.gw-panel.on{transform:none}',
    '.gw-top{padding:calc(14px + env(safe-area-inset-top)) 14px 10px 18px;background:linear-gradient(120deg,#f9e2ec,#e1d6f6 55%,#d9f6ea);display:flex;align-items:center;gap:8px}',
    '.gw-top h2{margin:0;font:800 19px var(--round,system-ui);flex:1}',
    '.gw-x{width:42px;height:42px;border-radius:50%;border:0;background:rgba(255,255,255,.8);font-size:22px;line-height:1;color:#4f3a9a;cursor:pointer}',
    '.gw-body{flex:1;overflow-y:auto;padding:14px 16px calc(28px + env(safe-area-inset-bottom));-webkit-overflow-scrolling:touch}',
    '.gw-empty{color:var(--muted,#6b6483);font-size:14px;margin:6px 0 12px}',
    '.gw-sec{margin:16px 0 6px;font:800 12px var(--sans,system-ui);letter-spacing:.12em;text-transform:uppercase;color:var(--brand,#a8559a)}',
    '.gw-card{background:#fff;border:1px solid var(--line,#e7def4);border-radius:20px;padding:14px;margin:0 0 14px;box-shadow:0 4px 16px rgba(119,89,196,.08)}',
    '.gw-ph{display:flex;gap:6px;overflow-x:auto;margin:-2px -2px 10px;scroll-snap-type:x mandatory}',
    '.gw-ph img{flex:none;width:100%;max-height:220px;object-fit:cover;border-radius:14px;scroll-snap-align:start}',
    '.gw-ph.multi img{width:82%}',
    '.gw-card h3{margin:0 0 2px;font:800 18px var(--round,system-ui)}',
    '.gw-prize{margin:0 0 6px;font-weight:700;color:var(--lav-ink,#4f3a9a)}',
    '.gw-shop{margin:0 0 4px;font-size:12.5px;color:var(--muted,#6b6483)}',
    '.gw-meta{display:flex;flex-wrap:wrap;gap:6px;margin:0 0 8px;font-size:12.5px}',
    '.gw-pill{display:inline-block;padding:3px 9px;border-radius:999px;background:var(--lav-soft,#efe9fb);color:var(--lav-ink,#4f3a9a);font-weight:700}',
    '.gw-pill.open{background:#e6f9f0;color:#1e6a4f}.gw-pill.ended{background:#f3eef7;color:#6b6483}',
    '.gw-desc{margin:0 0 8px;font-size:14px;white-space:pre-line}',
    '.gw-free{margin:0 0 10px;font-size:13px;color:#1e6a4f;font-weight:700}',
    '.gw-steps{list-style:none;margin:6px 0 10px;padding:0}',
    '.gw-steps li{display:flex;align-items:center;gap:10px;padding:9px 0;border-top:1px solid var(--line,#e7def4);font-size:14px}',
    '.gw-steps li:first-child{border-top:0}',
    '.gw-ck{flex:none;width:26px;height:26px;border-radius:50%;display:grid;place-items:center;border:2px solid #cdbfe9;color:#fff;font:900 14px var(--sans,system-ui)}',
    '.gw-steps li.done .gw-ck{background:#3fae84;border-color:#3fae84}',
    '.gw-steps li.waiting .gw-ck{background:#f3c969;border-color:#f3c969;color:#5b4300}',
    '.gw-steps li.rejected .gw-ck{background:#e57a8e;border-color:#e57a8e}',
    '.gw-st{flex:1;min-width:0}.gw-st b{display:block;font-weight:700}.gw-st small{display:block;color:var(--muted,#6b6483);font-size:12.5px}',
    '.gw-soc{display:inline-flex;align-items:center;gap:8px;text-decoration:none;color:inherit}',
    '.gw-soc .mmm-sicon{flex:none;border-radius:10px}',
    '.gw-btn{display:inline-flex;align-items:center;justify-content:center;min-height:42px;padding:0 16px;border-radius:14px;border:0;background:linear-gradient(135deg,#7759c4,#c25a9f);color:#fff;font:800 15px var(--sans,system-ui);cursor:pointer;text-decoration:none}',
    '.gw-btn.ghost{background:#fff;color:#4f3a9a;border:1px solid rgba(155,132,217,.45)}',
    '.gw-btn.small{min-height:36px;padding:0 12px;font-size:13px;border-radius:12px}',
    '.gw-btn[disabled]{opacity:.55}',
    '.gw-rules{margin:0 0 10px;font-size:13.5px}.gw-rules summary{cursor:pointer;font-weight:700;color:var(--lav-ink,#4f3a9a)}.gw-rules p{white-space:pre-line;margin:6px 0 0}',
    '.gw-agree{display:flex;gap:8px;align-items:flex-start;margin:0 0 10px;font-size:14px}.gw-agree input{width:20px;height:20px;margin:1px 0 0;flex:none}',
    '.gw-status{margin:8px 0 0;padding:10px 12px;border-radius:14px;font-size:14px;font-weight:700}',
    '.gw-status.ok{background:#e6f9f0;color:#1e6a4f}.gw-status.wait{background:#fff6dd;color:#6a4f00}.gw-status.bad{background:#fde9ee;color:#93346a}',
    '.gw-follow{display:flex;flex-wrap:wrap;gap:10px;margin:6px 0 4px}',
    '.gw-follow a{display:inline-flex;flex-direction:column;align-items:center;gap:4px;text-decoration:none;color:var(--ink,#2f2a3d);font-size:11.5px;font-weight:700;min-width:58px}',
    '.gw-follow .mmm-sicon{border-radius:12px;box-shadow:0 3px 10px rgba(43,32,110,.15)}',
    'body.gw-lock{overflow:hidden}'
  ].join('\n');
  document.head.appendChild(css);

  var hideT = 0, panel, scrim, body, isOpen = false, lastFocus = null, data = null, busy = false;
  function build() {
    scrim = el('div', { class: 'gw-scrim', hidden: true, onclick: close });
    body = el('div', { class: 'gw-body' });
    panel = el('div', { class: 'gw-panel', role: 'dialog', 'aria-modal': 'true', 'aria-label': 'Giveaways', hidden: true }, [
      el('div', { class: 'gw-top' }, [el('h2', { text: '\uD83C\uDF81 Giveaways' }), el('button', { type: 'button', class: 'gw-x', 'aria-label': 'Close', text: '\u00d7', onclick: close })]), body]);
    document.body.appendChild(scrim); document.body.appendChild(panel);
    document.addEventListener('keydown', function (e) { if (isOpen && e.key === 'Escape') close(); });
  }
  function open() {
    if (!panel) build();
    clearTimeout(hideT); lastFocus = document.activeElement; isOpen = true;
    scrim.hidden = false; panel.hidden = false; document.body.classList.add('gw-lock');
    requestAnimationFrame(function () { panel.classList.add('on'); });
    load();
  }
  function close() {
    if (!isOpen) return; isOpen = false;
    panel.classList.remove('on'); document.body.classList.remove('gw-lock');
    hideT = setTimeout(function () { panel.hidden = true; scrim.hidden = true; }, 300);
    if (/^#giveaways/.test(location.hash)) history.replaceState(null, '', location.pathname + location.search);
    if (lastFocus && lastFocus.focus) lastFocus.focus();
  }
  async function load() {
    body.textContent = '';
    if (guest()) { joinView(); return; }
    body.appendChild(el('p', { class: 'gw-empty', role: 'status', text: 'Loading\u2026' }));
    try { data = await api('/api/giveaways'); render(); }
    catch (e) { body.textContent = ''; if (e.status === 401) joinView(); else body.appendChild(el('p', { class: 'gw-empty', role: 'alert', text: e.message })); }
  }
  function joinView() {
    body.appendChild(el('p', { class: 'gw-desc', text: 'Giveaways are for members. Joining is free, and entering never needs a purchase.' }));
    body.appendChild(el('a', { class: 'gw-btn', href: 'wallet.html', text: 'Join free or sign in' }));
  }
  function followRow(list) {
    if (!list || !list.length) return null;
    return el('div', {}, [el('p', { class: 'gw-sec', text: 'Follow us' }), el('div', { class: 'gw-follow' }, list.map(function (s) {
      var u = safeHttps(s.url); if (!u) return null;
      return el('a', { href: u, target: '_blank', rel: 'noopener noreferrer', 'aria-label': s.label + ' (opens in a new tab)' }, [icon(s.platform, 44), s.platformName || '']);
    }))]);
  }
  function render() {
    body.textContent = '';
    var gs = (data && data.giveaways) || [];
    var live = gs.filter(function (g) { return g.phase === 'open' || g.phase === 'upcoming'; });
    var past = gs.filter(function (g) { return g.phase === 'ended' || g.phase === 'closed'; });
    if (!gs.length) body.appendChild(el('p', { class: 'gw-empty', text: 'No giveaways right now. When we run one, it shows up here.' }));
    if (live.length) { body.appendChild(el('p', { class: 'gw-sec', text: 'Now and coming up' })); live.forEach(function (g) { body.appendChild(card(g)); }); }
    if (past.length) { body.appendChild(el('p', { class: 'gw-sec', text: 'Ended' })); past.forEach(function (g) { body.appendChild(card(g)); }); }
    var f = followRow(data && data.socials); if (f) body.appendChild(f);
  }
  function stepRow(g, s, st) {
    var state = (st && st.state) || 'todo', mark = { done: '\u2713', waiting: '\u2026', rejected: '!' }[state] || '';
    var sub = '';
    if (s.auto) sub = state === 'done' ? 'Checked by the site' : 'Ticks on its own once you do it';
    else if (state === 'waiting') sub = 'Waiting for us to check';
    else if (state === 'rejected') sub = 'We couldn\u2019t confirm this. Try again and tick it.';
    else if (s.confirm) sub = 'We check this one';
    if (!s.required) sub = (sub ? sub + ' \u00b7 ' : '') + 'Optional';
    var label = s.label;
    if (s.kind === 'comment' || s.kind === 'heart') label = s.label + (s.productTitle ? ': ' + s.productTitle : '');
    if (s.kind === 'vote' && s.optionTitle) label = s.label + ': ' + s.optionTitle;
    var main;
    var u = s.url && safeHttps(s.url);
    if (u) main = el('a', { class: 'gw-soc', href: u, target: '_blank', rel: 'noopener noreferrer', 'aria-label': label + ' (opens in a new tab)' }, [icon(s.platform, 34), el('span', { class: 'gw-st' }, [el('b', { text: label }), sub ? el('small', { text: sub }) : null])]);
    else main = el('span', { class: 'gw-st' }, [el('b', { text: label }), sub ? el('small', { text: sub }) : null]);
    var act = null, canAct = g.entered && g.phase === 'open';
    if (canAct && !s.auto) {
      if (state === 'done' && !s.confirm) act = el('button', { type: 'button', class: 'gw-btn ghost small', text: 'Undo', onclick: function () { markStep(g, s, false); } });
      else if (state === 'todo' || state === 'rejected') act = el('button', { type: 'button', class: 'gw-btn small', text: 'Done', onclick: function () { markStep(g, s, true); } });
    } else if (canAct && s.auto && state !== 'done') {
      if (s.kind === 'vote') act = el('button', { type: 'button', class: 'gw-btn ghost small', text: 'Vote', onclick: function () { close(); setTimeout(function () { if (window.MMMCommunity) window.MMMCommunity.open('vote'); }, 320); } });
      else if (s.productId) act = el('button', { type: 'button', class: 'gw-btn ghost small', text: 'Open item', onclick: function () { close(); setTimeout(function () { location.hash = '#item-' + s.productId; }, 320); } });
      else act = el('button', { type: 'button', class: 'gw-btn ghost small', text: 'Shop', onclick: function () { close(); setTimeout(function () { if (window.MMMPages) window.MMMPages.shop('all'); }, 320); } });
    }
    return el('li', { class: state }, [el('span', { class: 'gw-ck', 'aria-label': { done: 'Done', waiting: 'Waiting for a check', rejected: 'Not confirmed' }[state] || 'To do', text: mark }), main, act]);
  }
  function card(g) {
    var c = el('article', { class: 'gw-card', id: 'gw-' + g.id });
    if (g.photos && g.photos.length) c.appendChild(el('div', { class: 'gw-ph' + (g.photos.length > 1 ? ' multi' : '') }, g.photos.map(function (p) { return el('img', { src: API + p, alt: g.prize || g.title, loading: 'lazy' }); })));
    if (g.shopName && g.shop !== 'mmm') c.appendChild(el('p', { class: 'gw-shop', text: 'From ' + g.shopName }));
    c.appendChild(el('h3', { text: g.title }));
    if (g.prize) c.appendChild(el('p', { class: 'gw-prize', text: '\uD83C\uDF81 ' + g.prize }));
    var ph = { open: 'Open', upcoming: 'Coming up', ended: 'Ended', closed: 'Ended' }[g.phase];
    var tm = g.phase === 'upcoming' ? 'Starts ' + when(g.starts) : g.phase === 'open' ? 'Ends ' + when(g.ends) + (left(g.ends) ? ' \u00b7 ' + left(g.ends) + ' left' : '') : 'Ended ' + when(g.ends);
    c.appendChild(el('div', { class: 'gw-meta' }, [el('span', { class: 'gw-pill ' + (g.phase === 'open' ? 'open' : g.phase === 'upcoming' ? '' : 'ended'), text: ph }), el('span', { text: tm })]));
    if (g.body) c.appendChild(el('p', { class: 'gw-desc', text: g.body }));
    c.appendChild(el('p', { class: 'gw-free', text: g.freeLine }));
    var states = {}; (g.myStates || []).forEach(function (x) { states[x.id] = x; });
    c.appendChild(el('p', { class: 'gw-sec', text: 'How to enter' }));
    c.appendChild(el('ul', { class: 'gw-steps' }, g.steps.map(function (s) { return stepRow(g, s, g.entered || s.kind === 'member' ? states[s.id] : null); })));
    if (g.rules) c.appendChild(el('details', { class: 'gw-rules' }, [el('summary', { text: 'Rules' }), el('p', { text: g.rules })]));
    if (g.phase === 'open' && !g.entered) {
      var box = el('input', { type: 'checkbox', id: 'gw-ag-' + g.id });
      var btn = el('button', { type: 'button', class: 'gw-btn', text: 'Enter the giveaway', onclick: function () { enter(g, box.checked, btn); } });
      c.appendChild(el('label', { class: 'gw-agree', for: 'gw-ag-' + g.id }, [box, el('span', { text: g.rules ? 'I\u2019ve read the rules.' : 'I understand: one entry per member, free to enter.' })]));
      c.appendChild(btn);
    }
    if (g.entered) {
      var waiting = (g.myStates || []).some(function (x) { return x.state === 'waiting'; });
      var cls = g.qualified ? 'ok' : waiting ? 'wait' : 'bad';
      var txt = g.qualified ? 'You\u2019re entered. Every step is done.' : waiting ? 'Almost there. We still need to check a step.' : (g.phase === 'open' ? 'You\u2019ve joined. Finish the steps above to be entered.' : 'Some steps weren\u2019t finished before it ended.');
      if (g.won) { cls = 'ok'; txt = 'You won! We\u2019ll be in touch.'; }
      c.appendChild(el('p', { class: 'gw-status ' + cls, role: 'status', text: txt }));
    }
    if (g.winner && !g.won) c.appendChild(el('p', { class: 'gw-status ok', text: 'Winner: ' + g.winner }));
    c.appendChild(el('p', { class: 'gw-empty', style: 'margin:8px 0 0;font-size:12.5px', text: g.entries + (g.entries === 1 ? ' member has' : ' members have') + ' joined' }));
    return c;
  }
  function swap(ng) {
    var i = data.giveaways.findIndex(function (x) { return x.id === ng.id; });
    if (i >= 0) data.giveaways[i] = ng;
    var old = document.getElementById('gw-' + ng.id);
    if (old) old.replaceWith(card(ng)); else render();
  }
  async function enter(g, agreed, btn) {
    if (busy) return;
    if (!agreed) { alert(g.rules ? 'Please read the rules and tick the box first.' : 'Please tick the box first.'); return; }
    busy = true; btn.disabled = true;
    try { swap((await api('/api/giveaways/' + encodeURIComponent(g.id) + '/enter', { method: 'POST', json: { agree: true } })).giveaway); }
    catch (e) { alert(e.message); btn.disabled = false; }
    busy = false;
  }
  async function markStep(g, s, done) {
    if (busy) return; busy = true;
    try { swap((await api('/api/giveaways/' + encodeURIComponent(g.id) + '/steps/' + encodeURIComponent(s.id), { method: 'POST', json: { done: done } })).giveaway); }
    catch (e) { alert(e.message); }
    busy = false;
  }
  // Steps the site checks (comment, heart, vote) update when the member comes back to the sheet.
  document.addEventListener('visibilitychange', function () { if (isOpen && !document.hidden && !guest()) load(); });
  function fromHash() { if (/^#giveaways$/.test(location.hash)) open(); }
  window.addEventListener('hashchange', fromHash);
  setTimeout(fromHash, 400);
  window.MMMGiveaways = { open: open, close: close };
})();
