/* tester-chat v1: beta testers chat with Ben and Paz.
   Only members whose beta application is at Tester see anything: a "Tester chat" card on the members' Home page
   (right under the welcome box) with a count of unread replies, and a full-screen chat that opens from it (or from #tester-chat).
   Everyone else (guests, members who aren't testers, Seller admin's Member view preview) sees nothing.
   It sends only what the tester types, to the shop. No emails or alerts; never touches money.
   chat-photo v1: a 📷 button attaches one photo to a message (shrunk on the phone first). In the chat a photo shows
   only as "Photo attached · Tap to view"; tapping loads it (with the member's sign-in) into a full-screen viewer.
   Photos are deleted 30 days after sending. */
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
    var h = { Authorization: 'Bearer ' + tok() };
    var isForm = typeof FormData !== 'undefined' && body instanceof FormData;  /* chat-photo v1: multipart, the browser sets the type */
    if (body !== undefined && !isForm) h['Content-Type'] = 'application/json';
    return fetch(API + path, { method: body !== undefined ? 'POST' : 'GET', headers: h, cache: 'no-store', body: body !== undefined ? (isForm ? body : JSON.stringify(body)) : undefined })
      .catch(function () { throw new Error('Can\u2019t reach the shop right now. Check your connection and try again.'); })
      .then(function (r) {
        return r.json().catch(function () { return {}; }).then(function (j) {
          if (!r.ok) { var x = new Error(j.error || 'Something went wrong. Please try again.'); x.status = r.status; x.data = j; throw x; }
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
    'body.mmm-member:not([data-pg=home]) #tc-card,body.wn-setup #tc-card{display:none!important}',
    '#tc-card{display:flex;align-items:center;gap:12px;width:100%;box-sizing:border-box;text-align:left;margin:14px 0 18px;padding:13px 14px;border-radius:18px;border:1px solid #cdbdf0;',
    '  background:linear-gradient(120deg,#efe9fb,#fdf1f6);color:#3b2f63;font:inherit;cursor:pointer;box-shadow:0 6px 18px rgba(119,89,196,.12);position:relative}',
    '#tc-card .ic{font-size:26px;flex:none}#tc-card .tx{flex:1;min-width:0}#tc-card b{display:block;font:800 16px var(--sans,system-ui)}',
    '#tc-card span.sub{display:block;font-size:13.5px;color:#5a4f80;line-height:1.3}',
    '#tc-card .go{flex:none;font:800 13.5px var(--sans,system-ui);color:#fff;background:#7759c4;border-radius:999px;padding:8px 13px}',
    '#tc-card .nb{position:absolute;top:-7px;right:-4px;min-width:22px;height:22px;box-sizing:border-box;padding:0 7px;border-radius:999px;background:#d63384;color:#fff;font:800 12px/22px var(--sans,system-ui);text-align:center;box-shadow:0 0 0 2px #fff}',
    '#tc-sheet{position:fixed;inset:0;z-index:2147482000;background:#fbf7fd;display:flex;flex-direction:column;color:#2f2a3d}',
    '#tc-sheet[hidden]{display:none}',
    '#tc-sheet .tc-top{flex:none;display:flex;align-items:center;gap:10px;padding:calc(10px + env(safe-area-inset-top)) 14px 10px;border-bottom:1px solid #e7def4;background:linear-gradient(135deg,#fff,#f6effd)}',
    '#tc-sheet .tc-top .av{display:flex;flex:none}#tc-sheet .tc-top .av img{width:34px;height:34px;border-radius:50%;border:2px solid #fff;object-fit:cover;background:#efe8fb}#tc-sheet .tc-top .av img+img{margin-left:-10px}',
    '#tc-sheet .tc-top .t{flex:1;min-width:0}#tc-sheet .tc-top h2{margin:0;font-size:18px;color:#3b2f63;line-height:1.2}#tc-sheet .tc-top small{display:block;font-size:12.5px;color:#6b6190}',
    '#tc-sheet .tc-close{flex:none;min-height:40px;padding:0 14px;border-radius:12px;border:1px solid rgba(155,132,217,.45);background:#fff;color:#4f3a9a;font:800 14px var(--sans,system-ui);cursor:pointer}',
    '#tc-sheet .tc-list{flex:1;overflow-y:auto;-webkit-overflow-scrolling:touch;overscroll-behavior:contain;padding:14px 12px 8px}',
    '#tc-sheet .tc-in{max-width:640px;margin:0 auto}',
    '#tc-sheet .tc-hello{background:#fff;border:1px solid #e3d9f5;border-radius:16px;padding:12px 13px;margin:0 0 14px;font-size:14px;color:#5a4f80;line-height:1.4}',
    '#tc-sheet .tc-hello b{color:#3b2f63}',
    '#tc-sheet .tc-day{text-align:center;font:700 12px var(--sans,system-ui);color:#8b80ad;margin:12px 0 6px}',
    '#tc-sheet .tc-m{display:flex;flex-direction:column;align-items:flex-start;margin:4px 0}',
    '#tc-sheet .tc-m.me{align-items:flex-end}',
    '#tc-sheet .tc-b{max-width:80%;padding:9px 12px;border-radius:18px 18px 18px 6px;background:#fff;border:1px solid #e3d9f5;font-size:15.5px;line-height:1.35;white-space:pre-wrap;overflow-wrap:anywhere;word-break:break-word}',
    '#tc-sheet .tc-m.me .tc-b{border-radius:18px 18px 6px 18px;background:linear-gradient(135deg,#7b5cff,#9a6ae0);color:#fff;border-color:transparent}',
    '#tc-sheet .tc-meta{font-size:11.5px;color:#8b80ad;margin:2px 6px 0}',
    '#tc-sheet .tc-bar{flex:none;border-top:1px solid #e7def4;background:#fff;padding:8px 10px calc(8px + env(safe-area-inset-bottom))}',
    '#tc-sheet .tc-row{max-width:640px;margin:0 auto;display:flex;gap:8px;align-items:flex-end}',
    '#tc-sheet textarea{flex:1;min-width:0;resize:none;font:16px/1.35 var(--sans,system-ui);padding:10px 12px;border:1px solid #d9cdee;border-radius:18px;max-height:140px;min-height:44px;box-sizing:border-box;background:#fbf9fe;color:inherit}',
    '#tc-sheet .tc-send{flex:none;min-height:44px;padding:0 16px;border-radius:999px;border:0;background:#7759c4;color:#fff;font:800 15px var(--sans,system-ui);cursor:pointer}',
    '#tc-sheet .tc-send:disabled{opacity:.55}',
    '#tc-sheet .tc-msg{max-width:640px;margin:0 auto 6px;font-size:13.5px;color:#a3243b}#tc-sheet .tc-msg:empty{display:none}',
    '#tc-sheet .tc-left{max-width:640px;margin:4px auto 0;font-size:11.5px;color:#8b80ad;text-align:right}',
    'html.tc-lock,html.tc-lock body{overflow:hidden!important}',
    /* chat-photo v1 */
    '#tc-sheet .tc-file{position:absolute;width:1px;height:1px;opacity:0;pointer-events:none}',
    '#tc-sheet .tc-cam{flex:none;width:44px;height:44px;border-radius:50%;border:1px solid #d9cdee;background:#fbf9fe;font-size:20px;line-height:42px;text-align:center;cursor:pointer;padding:0;box-sizing:border-box}',
    '#tc-sheet .tc-cam[aria-disabled=true]{opacity:.5;pointer-events:none}',
    '#tc-sheet .tc-att{max-width:640px;margin:0 auto 6px;display:flex;align-items:center;gap:8px;font:700 13.5px var(--sans,system-ui);color:#4f3a9a;background:#f3eefc;border:1px solid #ded2f4;border-radius:12px;padding:6px 8px 6px 11px}',
    '#tc-sheet .tc-att[hidden]{display:none}#tc-sheet .tc-att span{flex:1;min-width:0}',
    '#tc-sheet .tc-att button{flex:none;min-height:32px;padding:0 11px;border-radius:999px;border:1px solid rgba(155,132,217,.45);background:#fff;color:#4f3a9a;font:800 13px var(--sans,system-ui);cursor:pointer}',
    '#tc-sheet .tc-ph{display:flex;align-items:center;gap:6px;margin:0;padding:7px 11px;border-radius:12px;border:1px dashed #b9a6e6;background:#f6f1fd;color:#4f3a9a;font:800 14px var(--sans,system-ui);cursor:pointer;text-align:left;white-space:normal}',
    '#tc-sheet .tc-m.me .tc-ph{background:rgba(255,255,255,.18);border-color:rgba(255,255,255,.6);color:#fff}',
    '#tc-sheet .tc-ph small{font-weight:600;opacity:.85}',
    '#tc-sheet .tc-b .tc-ph+span{display:block;margin-top:6px}',
    '#tc-sheet .tc-gone{display:block;font-size:13px;font-style:italic;opacity:.8}#tc-sheet .tc-gone+span{display:block;margin-top:4px}',
    '#tc-view{position:fixed;inset:0;z-index:2147482500;background:rgba(20,14,34,.94);display:flex;flex-direction:column;align-items:center;justify-content:center;padding:calc(56px + env(safe-area-inset-top)) 12px calc(16px + env(safe-area-inset-bottom))}',
    '#tc-view img{max-width:100%;max-height:100%;object-fit:contain;border-radius:8px;background:#fff}',
    '#tc-view p{color:#fff;font:700 15px var(--sans,system-ui);text-align:center}',
    '#tc-view button{position:absolute;top:calc(10px + env(safe-area-inset-top));right:12px;min-height:40px;padding:0 16px;border-radius:12px;border:0;background:#fff;color:#4f3a9a;font:800 15px var(--sans,system-ui);cursor:pointer}'
  ].join('\n');
  document.head.appendChild(css);

  var card = null, sheet = null, listEl, inp, sendBtn, msgEl, leftEl, poll = null, last = '', unread = 0, isTester = false;
  var photo = null, pick, camBtn, attEl, viewer = null;

  /* chat-photo v1: shrink on the phone first so the upload is quick (the server checks and shrinks it again). */
  function shrink(file) {
    return new Promise(function (resolve) {
      if (!file || !window.URL || !document.createElement('canvas').getContext) return resolve(file);
      var url = URL.createObjectURL(file), img = new Image();
      img.onload = function () {
        try {
          var s = Math.min(1, 1600 / Math.max(img.naturalWidth, img.naturalHeight));
          var cv = document.createElement('canvas');
          cv.width = Math.max(1, Math.round(img.naturalWidth * s)); cv.height = Math.max(1, Math.round(img.naturalHeight * s));
          var cx = cv.getContext('2d'); cx.fillStyle = '#fff'; cx.fillRect(0, 0, cv.width, cv.height);
          cx.drawImage(img, 0, 0, cv.width, cv.height);
          URL.revokeObjectURL(url);
          cv.toBlob(function (b) { resolve(b && b.size < file.size ? b : file); }, 'image/jpeg', 0.82);
        } catch (e) { URL.revokeObjectURL(url); resolve(file); }
      };
      img.onerror = function () { URL.revokeObjectURL(url); resolve(file); };
      img.src = url;
    });
  }
  function canSend() { return !!(inp.value.trim() || photo); }
  function drawAtt() {
    attEl.hidden = !photo;
    camBtn.setAttribute('aria-label', photo ? 'Change the photo' : 'Attach a photo');
    sendBtn.disabled = !canSend() || !!sendBtn.dataset.busy;
  }
  function pickPhoto() {
    var file = pick.files && pick.files[0];
    if (!file) return;
    msgEl.textContent = '';
    if (file.type && file.type.indexOf('image/') !== 0) { msgEl.textContent = 'That file isn\u2019t a photo. Choose a picture.'; pick.value = ''; return; }
    camBtn.setAttribute('aria-disabled', 'true');
    shrink(file).then(function (b) {
      camBtn.removeAttribute('aria-disabled');
      if (b.size > 12 * 1024 * 1024) { photo = null; msgEl.textContent = 'That photo is too big. Try a different one.'; }
      else photo = b;
      pick.value = ''; drawAtt();
    });
  }
  function closeViewer() {
    if (!viewer) return;
    var im = viewer.querySelector('img'); if (im && im.src.indexOf('blob:') === 0) URL.revokeObjectURL(im.src);
    viewer.remove(); viewer = null;
  }
  function viewPhoto(m) {
    closeViewer();
    var closeB = el('button', { type: 'button', text: 'Close', on: closeViewer });
    var note = el('p', { text: 'Loading the photo\u2026' });
    viewer = el('div', { id: 'tc-view', role: 'dialog', 'aria-modal': 'true', 'aria-label': 'Photo' }, [closeB, note]);
    viewer.addEventListener('click', function (e) { if (e.target === viewer) closeViewer(); });
    viewer.addEventListener('keydown', function (e) { if (e.key === 'Escape') { e.stopPropagation(); closeViewer(); } });
    document.body.appendChild(viewer); closeB.focus();
    var v = viewer;
    fetch(API + '/api/tester-chat/photo/' + m.id, { headers: { Authorization: 'Bearer ' + tok() }, cache: 'no-store' })
      .then(function (r) { if (!r.ok) throw new Error(r.status === 404 ? 'This photo has been deleted.' : 'Couldn\u2019t open the photo. Try again.'); return r.blob(); })
      .then(function (b) {
        if (viewer !== v) return;
        var u = URL.createObjectURL(b);
        note.replaceWith(el('img', { src: u, alt: m.mine ? 'Your photo' : 'Photo from ' + (m.who || 'the shop') }));
      })
      .catch(function (e) { if (viewer === v) note.textContent = e.message && e.message.indexOf('fetch') < 0 ? e.message : 'Couldn\u2019t open the photo. Try again.'; });
  }
  function bubbleKids(m) {
    var kids = [];
    if (m.photo) kids.push(el('button', { type: 'button', class: 'tc-ph', on: function () { viewPhoto(m); } },
      ['\uD83D\uDCF7 Photo attached', el('small', { text: '\u00b7 Tap to view' })]));
    else if (m.photoGone) kids.push(el('span', { class: 'tc-gone', text: '\uD83D\uDCF7 Photo deleted after 30 days' }));
    if (m.text) kids.push(kids.length ? el('span', { text: m.text }) : m.text);
    return kids;
  }

  function paintCard() {
    if (!isTester) { if (card) card.remove(); card = null; return; }
    if (!card) {
      card = el('button', { type: 'button', id: 'tc-card', on: open }, [
        el('span', { class: 'ic', 'aria-hidden': 'true', text: '\uD83D\uDCAC' }),
        el('span', { class: 'tx' }, [el('b', { text: 'Tester chat' }), el('span', { class: 'sub', text: 'Questions, bugs or ideas? Message Ben and Paz.' })]),
        el('span', { class: 'go', text: 'Open' })]);
    }
    var wn = document.getElementById('wn'), hi = wn && wn.querySelector(':scope > .wn-hi');
    if (hi) { if (card.previousSibling !== hi) hi.after(card); }
    else if (wn && wn.parentNode === main) { if (card.previousSibling !== wn) wn.after(card); }
    else if (card.parentNode !== main) main.insertBefore(card, main.firstChild);
    var nb = card.querySelector('.nb');
    if (unread > 0) {
      if (!nb) { nb = el('span', { class: 'nb', role: 'status' }); card.appendChild(nb); }
      nb.textContent = unread > 99 ? '99+' : String(unread);
      nb.setAttribute('aria-label', unread + ' new ' + (unread === 1 ? 'reply' : 'replies'));
    } else if (nb) nb.remove();
  }

  function check() {
    if (!tok()) return;
    api('/api/tester-chat/unread').then(function (j) {
      isTester = !!j.tester; unread = j.unread || 0; paintCard();
      if (isTester && location.hash === '#tester-chat' && (!sheet || sheet.hidden)) open();
    }).catch(function (e) { if (e.status === 401) { isTester = false; paintCard(); } });
  }

  function tm(t) { return new Date(t * 1000).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' }); }
  function dayOf(t) {
    var d = new Date(t * 1000), n = new Date();
    if (d.toDateString() === n.toDateString()) return 'Today';
    var y = new Date(n); y.setDate(n.getDate() - 1);
    if (d.toDateString() === y.toDateString()) return 'Yesterday';
    return d.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' });
  }

  function build() {
    sheet = el('div', { id: 'tc-sheet', role: 'dialog', 'aria-modal': 'true', 'aria-label': 'Tester chat' });
    sheet.hidden = true;
    var av = el('span', { class: 'av', 'aria-hidden': 'true' }, [
      el('img', { src: 'catsnew/aegon-sit.webp', alt: '' }), el('img', { src: 'catsnew/kloie-sit.webp', alt: '' }), el('img', { src: 'catsnew/loki-sit.webp', alt: '' })]);
    sheet.appendChild(el('div', { class: 'tc-top' }, [av,
      el('div', { class: 't' }, [el('h2', { text: 'Tester chat' }), el('small', { text: 'Ben and Paz \u00b7 just for beta testers' })]),
      el('button', { type: 'button', class: 'tc-close', text: 'Close', on: close })]));
    listEl = el('div', { class: 'tc-list', 'aria-live': 'polite' });
    sheet.appendChild(listEl);
    inp = el('textarea', { rows: '1', maxlength: '1000', placeholder: 'Message Ben and Paz', 'aria-label': 'Your message', enterkeyhint: 'send' });
    sendBtn = el('button', { type: 'button', class: 'tc-send', text: 'Send', on: send });
    msgEl = el('p', { class: 'tc-msg', role: 'alert' });
    leftEl = el('div', { class: 'tc-left' });
    pick = el('input', { type: 'file', id: 'tc-photo', accept: 'image/*', class: 'tc-file', tabindex: '-1', 'aria-hidden': 'true' });
    camBtn = el('label', { for: 'tc-photo', class: 'tc-cam', role: 'button', tabindex: '0', 'aria-label': 'Attach a photo', title: 'Attach a photo', text: '\uD83D\uDCF7' });
    camBtn.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); pick.click(); } });
    pick.addEventListener('change', pickPhoto);
    attEl = el('div', { class: 'tc-att', id: 'tc-att' }, [el('span', { text: '\uD83D\uDCF7 Photo attached' }),
      el('button', { type: 'button', id: 'tc-photo-rm', text: 'Remove', on: function () { photo = null; drawAtt(); } })]);
    attEl.hidden = true;
    sheet.appendChild(el('div', { class: 'tc-bar' }, [msgEl, attEl, el('div', { class: 'tc-row' }, [pick, camBtn, inp, sendBtn]), leftEl,
      el('div', { class: 'tc-left', text: 'Photos are only seen by you, Ben and Paz, and are deleted after 30 days.' })]));
    inp.addEventListener('input', function () {
      inp.style.height = 'auto'; inp.style.height = Math.min(140, inp.scrollHeight) + 'px';
      var n = inp.value.length; leftEl.textContent = n > 800 ? (1000 - n) + ' characters left' : '';
      sendBtn.disabled = !canSend();
    });
    inp.addEventListener('keydown', function (e) {
      if (e.key === 'Enter' && !e.shiftKey && !e.isComposing && window.matchMedia('(hover:hover) and (pointer:fine)').matches) { e.preventDefault(); send(); }
    });
    sheet.addEventListener('keydown', function (e) { if (e.key === 'Escape') { if (viewer) closeViewer(); else close(); } });
    document.body.appendChild(sheet);
  }

  function render(msgs) {
    var key = JSON.stringify(msgs.map(function (m) { return m.id + (m.photo ? 'p' : m.photoGone ? 'g' : ''); }));
    if (key === last && listEl.firstChild) return;
    var atEnd = listEl.scrollHeight - listEl.scrollTop - listEl.clientHeight < 60;
    last = key;
    var inner = el('div', { class: 'tc-in' });
    inner.appendChild(el('div', { class: 'tc-hello' }, [el('b', { text: 'Hi! This chat is just between you and the shop.' }),
      ' Tell us about bugs, anything confusing, or ideas while you test. Ben and Paz read every message and reply here. Please don\u2019t send card numbers or passwords.']));
    var lastDay = '';
    msgs.forEach(function (m) {
      var d = dayOf(m.at);
      if (d !== lastDay) { inner.appendChild(el('div', { class: 'tc-day', text: d })); lastDay = d; }
      inner.appendChild(el('div', { class: 'tc-m' + (m.mine ? ' me' : ''), 'data-id': String(m.id) }, [
        el('div', { class: 'tc-b' }, bubbleKids(m)),
        el('div', { class: 'tc-meta', text: (m.mine ? 'You' : m.who) + ' \u00b7 ' + tm(m.at) })]));
    });
    listEl.textContent = ''; listEl.appendChild(inner);
    if (atEnd || !render.done) listEl.scrollTop = listEl.scrollHeight;
    render.done = true;
  }

  function load() {
    return api('/api/tester-chat?read=1').then(function (j) {
      if (!j.tester) { isTester = false; paintCard(); close(); return; }
      msgEl.textContent = ''; render(j.messages || []); unread = 0; paintCard();
    }).catch(function (e) { if (!listEl.querySelector('.tc-m')) msgEl.textContent = e.message; });
  }

  function send() {
    var t = inp.value.trim();
    if ((!t && !photo) || sendBtn.dataset.busy) return;
    sendBtn.disabled = true; sendBtn.dataset.busy = '1'; msgEl.textContent = '';
    var body = { text: t };
    if (photo) { body = new FormData(); body.append('text', t); body.append('photo', photo, 'photo.jpg'); sendBtn.textContent = 'Sending\u2026'; }
    api('/api/tester-chat', body).then(function (j) {
      inp.value = ''; inp.style.height = ''; leftEl.textContent = ''; photo = null; drawAtt();
      render(j.messages || []); listEl.scrollTop = listEl.scrollHeight;
    }).catch(function (e) {
      msgEl.textContent = e.message;
      if (e.data && e.data.tester === false) { isTester = false; paintCard(); }
    }).then(function () { delete sendBtn.dataset.busy; sendBtn.textContent = 'Send'; sendBtn.disabled = !canSend(); });
  }

  function open() {
    if (!isTester) return;
    if (!sheet) build();
    sheet.hidden = false; document.documentElement.classList.add('tc-lock');
    if (location.hash !== '#tester-chat') { try { history.pushState({ tc: 1 }, '', '#tester-chat'); } catch (e) {} }
    sendBtn.disabled = !canSend();
    if (!last) render([]);  // the hello note shows at once, before the conversation loads
    load();
    clearInterval(poll); poll = setInterval(function () { if (!document.hidden) load(); }, 8000);
    setTimeout(function () { if (window.matchMedia('(hover:hover) and (pointer:fine)').matches) inp.focus(); }, 50);
  }
  function close() {
    clearInterval(poll); poll = null; closeViewer();
    if (!sheet || sheet.hidden) return;
    sheet.hidden = true; document.documentElement.classList.remove('tc-lock');
    if (location.hash === '#tester-chat') {
      if (history.state && history.state.tc) history.back();
      else { try { history.replaceState(null, '', location.pathname + location.search); } catch (e) {} }
    }
  }
  window.addEventListener('popstate', function () { if (location.hash !== '#tester-chat' && sheet && !sheet.hidden) { clearInterval(poll); closeViewer(); sheet.hidden = true; document.documentElement.classList.remove('tc-lock'); } });
  window.addEventListener('hashchange', function () { if (location.hash === '#tester-chat' && isTester) open(); });
  document.addEventListener('visibilitychange', function () { if (!document.hidden) check(); });
  setInterval(function () { if (!document.hidden && (!sheet || sheet.hidden)) check(); }, 60000);
  // #wn is redrawn by whats-new.js; keep the card right under the welcome box.
  try {
    var mo = new MutationObserver(function () { if (card) paintCard(); });
    mo.observe(main, { childList: true });
    var wnEl = document.getElementById('wn'); if (wnEl) mo.observe(wnEl, { childList: true });
  } catch (e) {}
  window.MMMTesterChat = { open: open, close: close, refresh: check };
  check();
})();
