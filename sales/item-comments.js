/* MMM Sales: comments under each shop item. Members see a "Comments (n)" button on every item, open the
   thread, leave a comment or a question for the shop, and like comments. Pinned comments (picked by the
   shop) come first, then the most liked. Shop replies show under the comment. Signed-out visitors see
   nothing new: the items themselves are members-only. All server text is shown as plain text. */
(function () {
  'use strict';
  var TOK = 'mmm-wallet-token';
  var API = (localStorage.getItem('mmm-wallet-api') || (location.hostname.endsWith('.pythonanywhere.com') ? location.origin : (location.hostname === 'localhost' || location.hostname === '127.0.0.1' ? location.origin : ''))).replace(/\/$/, '');
  var counts = {}, countsAt = 0, open = null, busy = false;

  var css = document.createElement('style');
  css.textContent = [
    '.ic-bar{display:flex;gap:8px;align-items:center;margin:10px 0 0}',
    '.ic-open{display:inline-flex;align-items:center;gap:6px;border:1px solid var(--line,#e7def4);background:var(--lav-soft,#efe9fb);color:var(--lav-ink,#4f3a9a);border-radius:999px;padding:7px 13px;font:600 13.5px/1.2 inherit;cursor:pointer}',
    '.ic-open:focus-visible{outline:3px solid rgba(119,89,196,.45);outline-offset:2px}',
    /* comments-beside-heart v1: the Comments button sits right after the heart, same height */
    '.fx-line .ic-open.ic-inline{flex:none;padding:4px 11px;min-height:32px;font-size:13px;white-space:nowrap}',
    '.ic-wrap{position:fixed;inset:0;z-index:80;background:rgba(40,28,70,.38);display:flex;align-items:flex-end;justify-content:center}',
    '.ic-sheet{background:#fff;width:100%;max-width:560px;max-height:88vh;border-radius:20px 20px 0 0;display:flex;flex-direction:column;box-shadow:0 -6px 30px rgba(60,40,110,.18)}',
    '.ic-head{display:flex;align-items:center;gap:10px;padding:14px 16px 10px;border-bottom:1px solid var(--line,#e7def4)}',
    '.ic-head h2{font-size:16px;margin:0;flex:1;line-height:1.25}.ic-head small{display:block;font-weight:500;color:var(--muted,#6b6483);font-size:12.5px}',
    '.ic-x{border:0;background:var(--lav-soft,#efe9fb);border-radius:999px;width:34px;height:34px;font-size:18px;cursor:pointer;color:var(--lav-ink,#4f3a9a)}',
    '.ic-list{overflow-y:auto;-webkit-overflow-scrolling:touch;padding:8px 16px;flex:1}',
    '.ic-c{padding:10px 0;border-bottom:1px solid #f1ecf8}.ic-c:last-child{border-bottom:0}',
    '.ic-c.pin{background:var(--mint-soft,#e6f9f0);margin:6px -10px;padding:10px;border-radius:12px;border:0}',
    '.ic-who{font-weight:700;font-size:13.5px}.ic-tag{display:inline-block;font-size:11px;font-weight:700;border-radius:999px;padding:2px 7px;margin-left:6px;vertical-align:1px}',
    '.ic-tag.q{background:var(--pink,#f9e2ec);color:var(--pink-ink,#93346a)}.ic-tag.p{background:var(--mint,#a3eecf);color:var(--mint-ink,#1e6a4f)}',
    '.ic-when{color:var(--muted,#6b6483);font-size:12px;margin-left:6px}',
    '.ic-body{margin:4px 0 6px;white-space:pre-wrap;word-wrap:break-word;font-size:14.5px;line-height:1.4}',
    '.ic-acts{display:flex;gap:12px;align-items:center}',
    '.ic-like{border:1px solid var(--line,#e7def4);background:#fff;border-radius:999px;padding:4px 11px;font:600 13px inherit;cursor:pointer;color:var(--pink-ink,#93346a)}',
    '.ic-like[aria-pressed="true"]{background:var(--pink,#f9e2ec);border-color:#efc3d7}',
    '.ic-del{border:0;background:none;color:var(--muted,#6b6483);font-size:12.5px;text-decoration:underline;cursor:pointer}',
    '.ic-rep{margin:8px 0 0 14px;padding:8px 10px;border-left:3px solid var(--lav,#d3c6ef);background:var(--lav-soft,#efe9fb);border-radius:0 10px 10px 0}',
    '.ic-rep .ic-who{color:var(--lav-ink,#4f3a9a)}',
    '.ic-form{border-top:1px solid var(--line,#e7def4);padding:10px 16px calc(12px + env(safe-area-inset-bottom))}',
    '.ic-form textarea{width:100%;box-sizing:border-box;min-height:62px;border:1px solid var(--line,#e7def4);border-radius:12px;padding:9px 11px;font:15px/1.35 inherit;resize:vertical}',
    '.ic-row{display:flex;flex-wrap:wrap;gap:8px 14px;align-items:center;margin-top:6px;font-size:13px}',
    '.ic-row label{display:flex;gap:6px;align-items:center}',
    '.ic-send{margin-left:auto;border:0;background:var(--lav-ink,#4f3a9a);color:#fff;border-radius:999px;padding:9px 18px;font:700 14px inherit;cursor:pointer}',
    '.ic-send:disabled{opacity:.55}',
    '.ic-msg{font-size:13px;margin-top:6px}.ic-msg.bad{color:#a3264f}.ic-msg.ok{color:var(--mint-ink,#1e6a4f)}',
    '.ic-empty{color:var(--muted,#6b6483);text-align:center;padding:22px 6px;font-size:14px}',
    '.ic-gate{font-size:13.5px;background:var(--pink-soft,#fdf1f6);border-radius:12px;padding:10px 12px}'
  ].join('\n');
  document.head.appendChild(css);

  function el(tag, attrs, kids) {
    var e = document.createElement(tag);
    if (attrs) for (var k in attrs) {
      if (k === 'text') e.textContent = attrs[k];
      else if (k === 'class') e.className = attrs[k];
      else if (k.slice(0, 2) === 'on') e.addEventListener(k.slice(2), attrs[k]);
      else if (attrs[k] !== null && attrs[k] !== undefined && attrs[k] !== false) e.setAttribute(k, attrs[k] === true ? '' : attrs[k]);
    }
    (kids || []).forEach(function (c) { if (c) e.appendChild(typeof c === 'string' ? document.createTextNode(c) : c); });
    return e;
  }
  function token() { return localStorage.getItem(TOK) || ''; }
  function member() { return !!token() && !document.body.classList.contains('mmm-guest'); }
  async function api(path, opt) {
    opt = opt || {};
    var h = {};
    if (opt.json !== undefined) { h['Content-Type'] = 'application/json'; opt.body = JSON.stringify(opt.json); }
    if (token()) h.Authorization = 'Bearer ' + token();
    var r = await fetch(API + path, { method: opt.method || 'GET', headers: h, body: opt.body, cache: 'no-store' });
    var j = {}; try { j = await r.json(); } catch (e) {}
    if (!r.ok) { var x = new Error(j.error || ('Something went wrong (' + r.status + '). Try again.')); x.status = r.status; x.code = j.code; throw x; }
    return j;
  }
  function ago(t) {
    var s = Math.max(0, Date.now() / 1000 - t);
    if (s < 60) return 'just now';
    if (s < 3600) return Math.floor(s / 60) + 'm ago';
    if (s < 86400) return Math.floor(s / 3600) + 'h ago';
    if (s < 86400 * 7) return Math.floor(s / 86400) + 'd ago';
    return new Date(t * 1000).toLocaleDateString([], { month: 'short', day: 'numeric' });
  }
  function label(n) { return n ? 'Comments (' + n + ')' : 'Comments'; }

  /* ---------- buttons on items ---------- */
  function itemId(art) { return (art.id || '').replace(/^item-/, ''); }
  function decorate() {
    if (!member()) { document.querySelectorAll('.ic-bar, .ic-open').forEach(function (b) { b.remove(); }); return; }
    document.querySelectorAll('#feed article.post').forEach(function (art) {
      var pid = itemId(art);
      if (!pid || art.querySelector('.pill.p-news')) return;
      var btn = art.querySelector('.ic-open');
      if (!btn) {
        btn = el('button', { type: 'button', class: 'ic-open', 'data-pid': pid, 'aria-haspopup': 'dialog' });
        btn.onclick = function () { openThread(pid, art); };
      }
      /* Put Comments right next to the heart when the item has one; else in its own row at the bottom. */
      var heart = art.querySelector('.fx-line .fx-heart');
      var bar = art.querySelector('.ic-bar');
      if (heart) {
        if (heart.nextElementSibling !== btn) heart.parentNode.insertBefore(btn, heart.nextSibling);
        btn.classList.add('ic-inline');
        if (bar) bar.remove();
      } else if (!bar || btn.parentNode !== bar) {
        btn.classList.remove('ic-inline');
        if (!bar) { bar = el('div', { class: 'ic-bar' }); art.appendChild(bar); }
        bar.appendChild(btn);
      }
      var n = counts[pid] || 0;
      var t = '\uD83D\uDCAC ' + label(n);
      if (btn.textContent !== t) { btn.textContent = t; btn.setAttribute('aria-label', n ? n + ' comment' + (n === 1 ? '' : 's') + ', open' : 'Comments, open'); }
    });
  }
  async function loadCounts(force) {
    if (!member()) { decorate(); return; }
    if (!force && Date.now() - countsAt < 30000) { decorate(); return; }
    try { counts = (await api('/api/items/comments/counts')).counts || {}; countsAt = Date.now(); } catch (e) {}
    decorate();
  }

  /* ---------- the thread ---------- */
  function close() {
    if (!open) return;
    open.wrap.remove(); document.body.style.overflow = '';
    var back = open.back; open = null;
    if (back && back.isConnected) back.focus();
  }
  function openThread(pid, art) {
    close();
    var title = ((art.querySelector('h4,h3,h2,.title') || {}).textContent || 'this item').trim();
    var list = el('div', { class: 'ic-list', 'aria-live': 'polite' }, [el('div', { class: 'ic-empty', text: 'Loading comments\u2026' })]);
    var sub = el('small', { text: '' });
    var x = el('button', { type: 'button', class: 'ic-x', 'aria-label': 'Close comments', text: '\u00D7', onclick: close });
    var form = el('div', { class: 'ic-form' });
    var sheet = el('div', { class: 'ic-sheet', role: 'dialog', 'aria-modal': 'true', 'aria-label': 'Comments on ' + title },
      [el('div', { class: 'ic-head' }, [el('h2', {}, [title, sub]), x]), list, form]);
    var wrap = el('div', { class: 'ic-wrap' }, [sheet]);
    wrap.addEventListener('click', function (e) { if (e.target === wrap) close(); });
    wrap.addEventListener('keydown', function (e) { if (e.key === 'Escape') close(); });
    document.body.appendChild(wrap); document.body.style.overflow = 'hidden';
    open = { pid: pid, wrap: wrap, list: list, sub: sub, form: form, back: art.querySelector('.ic-open'), data: null };
    x.focus();
    drawForm();
    load();
  }
  async function load() {
    var o = open; if (!o) return;
    try { o.data = await api('/api/items/' + encodeURIComponent(o.pid) + '/comments'); }
    catch (e) {
      o.list.innerHTML = '';
      o.list.appendChild(el('div', { class: 'ic-empty', text: e.status === 401 ? 'Join free or sign in to see comments.' : e.message }));
      return;
    }
    if (open !== o) return;
    counts[o.pid] = o.data.count; decorate();
    drawList(); drawForm();
  }
  function drawList() {
    var o = open, d = o.data, L = o.list;
    o.sub.textContent = d.count ? d.count + ' comment' + (d.count === 1 ? '' : 's') + ' \u00B7 pinned and most liked first' : 'No comments yet';
    L.innerHTML = '';
    if (!d.comments.length) { L.appendChild(el('div', { class: 'ic-empty', text: 'Be the first to say what you think, or ask the shop a question.' })); return; }
    d.comments.forEach(function (c) {
      var like = el('button', { type: 'button', class: 'ic-like', 'aria-pressed': c.liked ? 'true' : 'false',
        'aria-label': (c.liked ? 'Unlike' : 'Like') + ' comment by ' + c.author + ', ' + c.likes + ' like' + (c.likes === 1 ? '' : 's'),
        text: (c.liked ? '\u2665 ' : '\u2661 ') + c.likes });
      like.onclick = function () { toggleLike(c, like); };
      var acts = el('div', { class: 'ic-acts' }, [like]);
      if (c.mine) acts.appendChild(el('button', { type: 'button', class: 'ic-del', text: 'Delete', onclick: function () { del(c); } }));
      var head = el('div', {}, [el('span', { class: 'ic-who', text: c.author }),
        c.pinned ? el('span', { class: 'ic-tag p', text: 'Pinned by the shop' }) : null,
        c.question ? el('span', { class: 'ic-tag q', text: 'Question' }) : null,
        el('span', { class: 'ic-when', text: ago(c.created) })]);
      var box = el('div', { class: 'ic-c' + (c.pinned ? ' pin' : '') }, [head, el('div', { class: 'ic-body', text: c.body }), acts]);
      (c.replies || []).forEach(function (r) {
        box.appendChild(el('div', { class: 'ic-rep' }, [el('div', {}, [el('span', { class: 'ic-who', text: r.author }),
          el('span', { class: 'ic-tag p', text: 'Shop' }), el('span', { class: 'ic-when', text: ago(r.created) })]),
          el('div', { class: 'ic-body', text: r.body })]));
      });
      L.appendChild(box);
    });
  }
  async function toggleLike(c, btn) {
    if (btn.disabled) return; btn.disabled = true;
    try {
      var r = await api('/api/items/comments/' + encodeURIComponent(c.id) + '/like', { method: 'POST', json: { on: !c.liked } });
      c.liked = r.liked; c.likes = r.likes;
      btn.textContent = (c.liked ? '\u2665 ' : '\u2661 ') + c.likes; btn.setAttribute('aria-pressed', c.liked ? 'true' : 'false');
      btn.setAttribute('aria-label', (c.liked ? 'Unlike' : 'Like') + ' comment by ' + c.author + ', ' + c.likes + ' like' + (c.likes === 1 ? '' : 's'));
    } catch (e) { alert(e.message); }
    btn.disabled = false;
  }
  async function del(c) {
    if (!confirm('Delete your comment?')) return;
    try { var r = await api('/api/items/comments/' + encodeURIComponent(c.id), { method: 'DELETE' }); open.data.comments = r.comments; open.data.count = r.count; counts[open.pid] = r.count; drawList(); decorate(); }
    catch (e) { alert(e.message); }
  }
  function drawForm() {
    var o = open, F = o.form; F.innerHTML = '';
    var me = o.data && o.data.me;
    if (me && !me.username) {
      F.appendChild(el('div', { class: 'ic-gate' }, ['Pick a username to comment. Other members see your username, not your real name. ',
        el('a', { href: 'wallet.html#profile', text: 'Pick a username' })]));
      return;
    }
    var ta = el('textarea', { maxlength: '500', 'aria-label': 'Your comment', placeholder: 'What do you think? Ask a question or share an idea\u2026' });
    var q = el('input', { type: 'checkbox', id: 'ic-q' });
    var ok = el('input', { type: 'checkbox', id: 'ic-ok' });
    if (localStorage.getItem('mmm-cm-guidelines') === '1') ok.checked = true;
    var send = el('button', { type: 'button', class: 'ic-send', text: 'Post' });
    var msg = el('div', { class: 'ic-msg', role: 'status' });
    send.onclick = async function () {
      var v = ta.value.trim();
      if (v.length < 2) { msg.className = 'ic-msg bad'; msg.textContent = 'Write a short comment first.'; ta.focus(); return; }
      if (!ok.checked) { msg.className = 'ic-msg bad'; msg.textContent = 'Please tick the guidelines box.'; ok.focus(); return; }
      if (busy) return; busy = true; send.disabled = true; msg.textContent = '';
      try {
        var r = await api('/api/items/' + encodeURIComponent(o.pid) + '/comments', { method: 'POST', json: { body: v, question: q.checked, agree: true } });
        localStorage.setItem('mmm-cm-guidelines', '1');
        o.data.comments = r.comments; o.data.count = r.count; counts[o.pid] = r.count;
        ta.value = ''; q.checked = false; drawList(); decorate();
        msg.className = 'ic-msg ok'; msg.textContent = 'Posted. Thanks for sharing!';
      } catch (e) {
        msg.className = 'ic-msg bad'; msg.textContent = e.message;
        if (e.code === 'USERNAME_NEEDED' && o.data) { o.data.me.username = ''; drawForm(); }
      }
      busy = false; send.disabled = false;
    };
    F.appendChild(ta);
    F.appendChild(el('div', { class: 'ic-row' }, [
      el('label', { for: 'ic-q' }, [q, el('span', { text: 'This is a question for the shop' })]),
      el('label', { for: 'ic-ok' }, [ok, el('span', { text: 'I\u2019ll follow the community guidelines' })]), send]));
    F.appendChild(msg);
  }

  /* ---------- watch the item list ---------- */
  var t = 0;
  function soon() { clearTimeout(t); t = setTimeout(function () { loadCounts(false); }, 80); }
  function start() {
    var feed = document.getElementById('feed');
    if (feed) new MutationObserver(function (m) {
      for (var i = 0; i < m.length; i++) for (var j = 0; j < m[i].addedNodes.length; j++) {
        var n = m[i].addedNodes[j];
        if (n.nodeType !== 1 || !n.classList || n.classList.contains('ic-bar') || n.classList.contains('ic-open')) continue;
        if (m[i].target === feed || n.classList.contains('fx-line')) { soon(); return; }
      }
    }).observe(feed, { childList: true, subtree: true });
    new MutationObserver(soon).observe(document.body, { attributes: true, attributeFilter: ['class'] });
    document.addEventListener('visibilitychange', function () { if (document.visibilityState === 'visible') { loadCounts(true); if (open) load(); } });
    loadCounts(true);
  }
  window.MMMItemComments = { refresh: function () { loadCounts(true); } };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();
