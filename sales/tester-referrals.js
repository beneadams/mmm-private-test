/* tester-referrals v1 (PREVIEW, Dec 19, 2026): beta testers refer friends.
   Only members whose beta application is at Tester see anything: a "Refer a friend" card on Home (under the
   Tester chat card) and a full-screen window that opens from it (or from #refer).
   Rules shown here come from the server (/api/tester-referrals, tester_referrals.py):
   - The tester types a friend's email; the shop emails that person a link to the beta application with the
     tester's own referral code in it (filled in automatically). 3 invites per tester for now.
   - The friend fills out the normal beta application and must meet the same requirements. The link skips nothing
     and doesn't hold a spot. Only Ben & Paz can make an exception for someone who doesn't qualify.
   - During beta: 5 points, one time, as soon as a referred friend is accepted. No purchase needed (purchases are off).
   - After beta: 5 points once the friend's first purchase is delivered and reviewed. Nothing for later purchases.
   Sending an invite emails only the person the tester typed in. It never touches money. */
(function () {
  'use strict';
  var main = document.getElementById('shop');
  if (!main || window.MMMMemberView || window.MMMNewcomerView) return;
  var TOK = 'mmm-wallet-token';
  function tok() { try { return localStorage.getItem(TOK); } catch (e) { return null; } }
  if (!tok()) return;
  var API = '';
  try { API = (localStorage.getItem('mmm-wallet-api') || (location.hostname.endsWith('.pythonanywhere.com') || location.hostname === 'localhost' || location.hostname === '127.0.0.1' ? location.origin : '')).replace(/\/$/, ''); } catch (e) {}

  function api(path, body) {
    var o = { headers: { Authorization: 'Bearer ' + tok() }, cache: 'no-store' };
    if (body) { o.method = 'POST'; o.headers['Content-Type'] = 'application/json'; o.body = JSON.stringify(body); }
    return fetch(API + path, o)
      .catch(function () { throw new Error('Can\u2019t reach the shop right now. Check your connection and try again.'); })
      .then(function (r) {
        return r.json().catch(function () { return {}; }).then(function (j) {
          if (!r.ok) { var x = new Error(j.error || 'Something went wrong. Please try again.'); x.status = r.status; throw x; }
          return j;
        });
      });
  }
  function el(tag, a, kids) {
    var e = document.createElement(tag);
    for (var k in (a || {})) {
      if (k === 'text') e.textContent = a[k];
      else if (k === 'on') e.addEventListener('click', a[k]);
      else e.setAttribute(k, a[k]);
    }
    (kids || []).forEach(function (c) { if (c) e.appendChild(typeof c === 'string' ? document.createTextNode(c) : c); });
    return e;
  }

  var css = document.createElement('style');
  css.textContent = [
    'body.mmm-member:not([data-pg=home]) #tr-card,body.wn-setup #tr-card{display:none!important}',
    '#tr-card{display:flex;align-items:center;gap:12px;width:100%;box-sizing:border-box;text-align:left;margin:0 0 18px;padding:13px 14px;border-radius:18px;border:1px solid #f0c9dc;',
    '  background:linear-gradient(120deg,#fdf1f6,#fff6e8);color:#3b2f63;font:inherit;cursor:pointer;box-shadow:0 6px 18px rgba(214,51,132,.10);position:relative}',
    '#tc-card+#tr-card{margin-top:-6px}',
    '#tr-card .ic{font-size:26px;flex:none}#tr-card .tx{flex:1;min-width:0}#tr-card b{display:block;font:800 16px var(--sans,system-ui)}',
    '#tr-card span.sub{display:block;font-size:13.5px;color:#6a4f70;line-height:1.3}',
    '#tr-card .go{flex:none;font:800 13.5px var(--sans,system-ui);color:#fff;background:#c2417f;border-radius:999px;padding:8px 13px}',
    '#tr-sheet{position:fixed;inset:0;z-index:2147482000;background:#fbf7fd;display:flex;flex-direction:column;color:#2f2a3d}',
    '#tr-sheet[hidden]{display:none}',
    '#tr-sheet .tr-top{flex:none;display:flex;align-items:center;gap:10px;padding:calc(10px + env(safe-area-inset-top)) 14px 10px;border-bottom:1px solid #e7def4;background:linear-gradient(135deg,#fff,#fdf1f6)}',
    '#tr-sheet .tr-top .t{flex:1;min-width:0}#tr-sheet .tr-top h2{margin:0;font-size:18px;color:#3b2f63;line-height:1.2}#tr-sheet .tr-top small{display:block;font-size:12.5px;color:#6b6190}',
    '#tr-sheet .tr-close{flex:none;min-height:40px;padding:0 14px;border-radius:12px;border:1px solid rgba(155,132,217,.45);background:#fff;color:#4f3a9a;font:800 14px var(--sans,system-ui);cursor:pointer}',
    '#tr-sheet .tr-body{flex:1;overflow-y:auto;-webkit-overflow-scrolling:touch;overscroll-behavior:contain;padding:14px 12px calc(20px + env(safe-area-inset-bottom))}',
    '#tr-sheet .tr-in{max-width:640px;margin:0 auto}',
    '#tr-sheet .tr-box{background:#fff;border:1px solid #e3d9f5;border-radius:16px;padding:13px 14px;margin:0 0 12px}',
    '#tr-sheet .tr-box h3{margin:0 0 6px;font:800 15.5px var(--sans,system-ui);color:#3b2f63}',
    '#tr-sheet .tr-free{background:#eef8f1;border-color:#bfe3cb;color:#1f5a3a;font-size:14px;line-height:1.4}',
    '#tr-sheet .tr-free b{display:block;font-size:15px;margin-bottom:2px}',
    '#tr-sheet .tr-spots{display:flex;gap:8px;margin:4px 0 8px}',
    '#tr-sheet .tr-dot{flex:1;height:40px;border-radius:12px;border:2px dashed #d5c6f0;display:flex;align-items:center;justify-content:center;font:800 13px var(--sans,system-ui);color:#8b80ad;box-sizing:border-box}',
    '#tr-sheet .tr-dot.used{border:2px solid #c2417f;background:#fdf1f6;color:#a12f68}',
    '#tr-sheet .tr-lead{font-size:14px;color:#5a4f80;margin:0;line-height:1.4}',
    '#tr-sheet .tr-code{display:flex;align-items:center;gap:8px;margin:8px 0 0}',
    '#tr-sheet .tr-code code{flex:1;min-width:0;font:800 19px ui-monospace,Menlo,monospace;letter-spacing:.06em;color:#3b2f63;background:#f6f1ff;border:1px solid #e1d4fb;border-radius:12px;padding:9px 11px;text-align:center}',
    '#tr-sheet .tr-btn{min-height:44px;padding:0 15px;border-radius:999px;border:1px solid rgba(155,132,217,.45);background:#fff;color:#4f3a9a;font:800 14.5px var(--sans,system-ui);cursor:pointer}',
    '#tr-sheet .tr-btn.main{width:100%;margin-top:10px;border:0;background:#c2417f;color:#fff;font-size:16px}',
    '#tr-sheet .tr-btn:disabled{opacity:.5}',
    '#tr-sheet .tr-form{display:flex;flex-direction:column;gap:8px;margin:10px 0 0}',
    '#tr-sheet .tr-form label{font:700 13.5px var(--sans,system-ui);color:#4f3a9a}',
    '#tr-sheet .tr-form input{width:100%;box-sizing:border-box;min-height:46px;border-radius:12px;border:1px solid #d5c6f0;padding:0 12px;font:16px var(--sans,system-ui);color:#2f2a3d;background:#fff}',
    '#tr-sheet .tr-form .tr-btn.main{margin-top:4px}',
    '#tr-sheet .tr-mycode{font-size:13.5px;color:#6b6190;margin:8px 0 0}#tr-sheet .tr-mycode b{font-family:ui-monospace,Menlo,monospace;color:#3b2f63;letter-spacing:.04em}',
    '#tr-sheet .tr-msg{font-size:14px;margin:6px 0 0;text-align:center}#tr-sheet .tr-msg:empty{display:none}#tr-sheet .tr-msg.bad{color:#a3243b}#tr-sheet .tr-msg.good{color:#2f7a55}',
    '#tr-sheet .tr-ok{font-size:13.5px;color:#2f7a55;margin:6px 0 0;text-align:center}#tr-sheet .tr-ok:empty{display:none}',
    '#tr-sheet ol{margin:4px 0 0;padding-left:20px;font-size:14px;line-height:1.45;color:#3d3358}#tr-sheet ol li{margin:0 0 7px}',
    '#tr-sheet .tr-f{display:flex;align-items:center;gap:10px;padding:9px 0;border-top:1px solid #efe8f8}#tr-sheet .tr-f:first-of-type{border-top:0}',
    '#tr-sheet .tr-f .n{flex:1;min-width:0}#tr-sheet .tr-f b{display:block;font-size:15px;color:#3b2f63}#tr-sheet .tr-f small{display:block;font-size:13px;color:#6b6190}',
    '#tr-sheet .tr-pts{flex:none;font:800 13px var(--sans,system-ui);border-radius:999px;padding:5px 10px;background:#eef8f1;color:#2f7a55}',
    '#tr-sheet .tr-pts.wait{background:#f3eefc;color:#6b6190}',
    '#tr-sheet .tr-none{font-size:14px;color:#6b6190;margin:2px 0 0}',
    '#tr-sheet .tr-err{font-size:14px;color:#a3243b}',
    'html.tr-lock,html.tr-lock body{overflow:hidden!important}'
  ].join('\n');
  document.head.appendChild(css);

  var card = null, sheet = null, bodyEl, isTester = false, data = null;

  function paintCard() {
    if (!isTester) { if (card) card.remove(); card = null; return; }
    if (!card) {
      card = el('button', { type: 'button', id: 'tr-card', on: open }, [
        el('span', { class: 'ic', 'aria-hidden': 'true', text: '\uD83C\uDF80' }),
        el('span', { class: 'tx' }, [el('b', { text: 'Refer a friend' }), el('span', { class: 'sub' })]),
        el('span', { class: 'go', text: 'Open' })]);
    }
    var left = data ? data.left : 3;
    card.querySelector('.sub').textContent = left > 0
      ? left + ' of 3 invites left. Get ' + (data ? data.points : 5) + ' points when a friend is accepted.'
      : 'All 3 invites used. See how your friends are doing.';
    var tc = document.getElementById('tc-card'), wn = document.getElementById('wn'), hi = wn && wn.querySelector(':scope > .wn-hi');
    var after = tc || hi || (wn && wn.parentNode === main ? wn : null);
    if (after) { if (card.previousSibling !== after) after.after(card); }
    else if (card.parentNode !== main) main.insertBefore(card, main.firstChild);
  }

  function check() {
    if (!tok()) return;
    api('/api/tester-referrals').then(function (j) {
      isTester = !!j.tester; data = j.tester ? j : null; paintCard();
      if (sheet && !sheet.hidden) render();
      if (isTester && location.hash === '#refer' && (!sheet || sheet.hidden)) open();
    }).catch(function (e) { if (e.status === 401) { isTester = false; paintCard(); } });
  }

  function render() {
    var d = data, inner = el('div', { class: 'tr-in' });
    if (!d) { bodyEl.textContent = ''; bodyEl.appendChild(el('div', { class: 'tr-in' }, [el('p', { class: 'tr-lead', text: 'Loading\u2026' })])); return; }
    inner.appendChild(el('div', { class: 'tr-box tr-free' }, [el('b', { text: 'No purchase needed' }),
      'Purchases are off during beta, so you don\u2019t have to buy anything, and neither does your friend. You get ' + d.points + ' points, one time, as soon as a friend you refer is accepted into the beta.']));

    var spots = el('div', { class: 'tr-spots', role: 'img', 'aria-label': d.used + ' of ' + d.limit + ' invites used' });
    for (var i = 0; i < d.limit; i++) spots.appendChild(el('div', { class: 'tr-dot' + (i < d.used ? ' used' : ''), text: i < d.used ? 'Sent' : 'Open' }));
    var lead = d.left > 0
      ? 'You can invite ' + d.limit + ' people for now. You have ' + d.left + ' ' + (d.left === 1 ? 'invite' : 'invites') + ' left.'
      : 'You\u2019ve used all ' + d.limit + ' of your invites for now.';
    var box = el('div', { class: 'tr-box' }, [el('h3', { text: 'Invite a friend by email' }), spots, el('p', { class: 'tr-lead', text: lead })]);
    if (d.left > 0 && d.applyOpen !== false) {
      var msg = el('p', { class: 'tr-msg', 'aria-live': 'polite' });
      var fn = el('input', { type: 'text', id: 'tr-first', autocomplete: 'off', maxlength: '40', placeholder: 'First name (optional)' });
      var em = el('input', { type: 'email', id: 'tr-email', autocomplete: 'off', inputmode: 'email', autocapitalize: 'off', spellcheck: 'false', maxlength: '120', placeholder: 'friend@example.com' });
      var send = el('button', { type: 'submit', class: 'tr-btn main', text: 'Send invite' });
      var form = el('form', { class: 'tr-form', novalidate: 'novalidate' }, [el('label', { for: 'tr-first', text: 'Their first name' }), fn,
        el('label', { for: 'tr-email', text: 'Their email' }), em, send, msg]);
      form.addEventListener('submit', function (ev) {
        ev.preventDefault();
        var e = em.value.trim();
        if (!/^[^@\s]+@[^@\s]+\.[^@\s]{2,}$/.test(e)) { msg.className = 'tr-msg bad'; msg.textContent = 'Please enter their email address.'; em.focus(); return; }
        send.disabled = true; send.textContent = 'Sending\u2026'; msg.textContent = '';
        api('/api/tester-referrals/invite', { email: e, firstName: fn.value.trim() }).then(function (j) {
          data = j; paintCard(); render();
          var m = bodyEl.querySelector('.tr-sent'); if (m) m.textContent = 'Invite sent to ' + j.sentTo + '. Your referral code is in the link.';
        }).catch(function (er) { send.disabled = false; send.textContent = 'Send invite'; msg.className = 'tr-msg bad'; msg.textContent = er.message; });
      });
      box.appendChild(form);
    } else if (d.applyOpen === false) {
      box.appendChild(el('p', { class: 'tr-lead', text: 'Beta applications are closed right now, so invites are paused.' }));
    }
    box.appendChild(el('p', { class: 'tr-msg good tr-sent', 'aria-live': 'polite' }));
    box.appendChild(el('p', { class: 'tr-mycode' }, ['Your referral code: ', el('b', { text: d.code }), '. It\u2019s added to every invite link automatically.']));
    inner.appendChild(box);

    inner.appendChild(el('div', { class: 'tr-box' }, [el('h3', { text: 'How it works' }), el('ol', {}, [
      el('li', { text: 'Type your friend\u2019s email and we email them a link to the beta application, with your referral code already in it. You can invite ' + d.limit + ' people.' }),
      el('li', { text: 'Your friend goes through the full beta application and has to meet the same beta requirements as everyone else. There\u2019s no shortcut, and the invite doesn\u2019t save them a spot.' }),
      el('li', { text: 'If they don\u2019t meet the requirements, they won\u2019t be accepted. Only Ben & Paz can make an exception, and it\u2019s their choice.' }),
      el('li', { text: 'Your code only counts at the end: when your friend is accepted, you get ' + d.points + ' points right away, one time per friend. Nothing for sending the invite or for an application that isn\u2019t accepted.' }),
      el('li', { text: 'After beta, it\u2019s ' + d.points + ' points once a referred friend\u2019s first purchase is delivered and they review it. Nothing for later purchases.' })])]));

    var list = el('div', { class: 'tr-box' }, [el('h3', { text: 'Your referrals' + (d.earned ? ' \u00b7 ' + d.earned + ' points earned' : '') })]);
    if (!d.friends.length) list.appendChild(el('p', { class: 'tr-none', text: 'You haven\u2019t invited anyone yet.' }));
    d.friends.forEach(function (f) {
      list.appendChild(el('div', { class: 'tr-f' }, [el('div', { class: 'n' }, [el('b', { text: f.name }), el('small', { text: f.text })]),
        el('span', { class: 'tr-pts' + (f.points ? '' : ' wait'), text: f.points ? '+' + f.points + ' points' : 'No points yet' })]));
    });
    inner.appendChild(list);
    bodyEl.textContent = ''; bodyEl.appendChild(inner);
  }

  function build() {
    sheet = el('div', { id: 'tr-sheet', role: 'dialog', 'aria-modal': 'true', 'aria-label': 'Refer a friend' });
    sheet.hidden = true;
    sheet.appendChild(el('div', { class: 'tr-top' }, [el('div', { class: 't' }, [el('h2', { text: 'Refer a friend' }), el('small', { text: 'Beta testers only \u00b7 3 invites for now' })]),
      el('button', { type: 'button', class: 'tr-close', text: 'Close', on: close })]));
    bodyEl = el('div', { class: 'tr-body' });
    sheet.appendChild(bodyEl);
    document.body.appendChild(sheet);
  }
  function open() {
    if (!isTester) return;
    if (!sheet) build();
    sheet.hidden = false; document.documentElement.classList.add('tr-lock');
    if (location.hash !== '#refer') { try { history.pushState({ tr: 1 }, '', '#refer'); } catch (e) {} }
    render();
    api('/api/tester-referrals').then(function (j) {
      if (!j.tester) { isTester = false; paintCard(); close(); return; }
      data = j; paintCard(); render();
    }).catch(function (e) { if (!data) { bodyEl.textContent = ''; bodyEl.appendChild(el('div', { class: 'tr-in' }, [el('p', { class: 'tr-err', text: e.message })])); } });
  }
  function close() {
    if (!sheet || sheet.hidden) return;
    sheet.hidden = true; document.documentElement.classList.remove('tr-lock');
    if (location.hash === '#refer') {
      if (history.state && history.state.tr) history.back();
      else { try { history.replaceState(null, '', location.pathname + location.search); } catch (e) {} }
    }
  }
  window.addEventListener('popstate', function () { if (location.hash !== '#refer' && sheet && !sheet.hidden) { sheet.hidden = true; document.documentElement.classList.remove('tr-lock'); } });
  window.addEventListener('hashchange', function () { if (location.hash === '#refer' && isTester) open(); });
  document.addEventListener('visibilitychange', function () { if (!document.hidden) check(); });
  try {
    var mo = new MutationObserver(function () { if (card) paintCard(); });
    mo.observe(main, { childList: true });
    var wnEl = document.getElementById('wn'); if (wnEl) mo.observe(wnEl, { childList: true });
  } catch (e) {}
  window.MMMTesterReferrals = { open: open, close: close, refresh: check };
  check();
})();
