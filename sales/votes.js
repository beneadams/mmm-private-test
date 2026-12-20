/* MMM Sales: Vote on what's next. Members vote on ideas and upcoming items the sellers post, see the
   ranking, and can suggest an idea (a seller approves it before it can be voted on). Visitors see a
   locked teaser. The menu view is drawn by community.js through window.MMMVotes.view(). Server text is
   always shown as plain text. */
(function () {
  'use strict';
  var TOK = 'mmm-wallet-token';
  var API = (localStorage.getItem('mmm-wallet-api') || (location.hostname.endsWith('.pythonanywhere.com') ? location.origin : (location.hostname === 'localhost' || location.hostname === '127.0.0.1' ? location.origin : ''))).replace(/\/$/, '');
  var data = null, failed = false, mine = null, teaserOpen = null, busy = {};
  var panelBody = null, panelCtx = null, showClosed = false, formOpen = false;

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
  async function api(path, opt) {
    opt = opt || {};
    var h = {};
    if (opt.json !== undefined) { h['Content-Type'] = 'application/json'; opt.body = JSON.stringify(opt.json); }
    else if (opt.form) opt.body = opt.form; /* suggest-photo v1: multipart, the browser sets the type */
    if (token()) h.Authorization = 'Bearer ' + token();
    var r = await fetch(API + path, { method: opt.method || 'GET', headers: h, body: opt.body, cache: 'no-store' });
    var j = {}; try { j = await r.json(); } catch (e) {}
    if (!r.ok) { var x = new Error(j.error || ('Something went wrong (' + r.status + '). Try again.')); x.status = r.status; x.code = j.code; throw x; }
    return j;
  }
  function plural(n, w) { return n + ' ' + w + (n === 1 ? '' : 's'); }
  function guest() { return !token() || document.body.classList.contains('mmm-guest'); }
  function openMenu(view) { if (window.MMMCommunity) window.MMMCommunity.open(view); }

  /* ---------------- data ---------------- */
  async function load() {
    failed = false;
    if (!token()) { data = null; try { teaserOpen = (await api('/api/votes/teaser')).open; } catch (e) { teaserOpen = null; } paint(); return; }
    try { data = await api('/api/votes'); }
    catch (e) {
      if (e.status === 401) { data = null; try { teaserOpen = (await api('/api/votes/teaser')).open; } catch (x) {} }
      else failed = true;
    }
    paint();
  }
  async function loadMine() {
    if (!token()) return;
    try { mine = (await api('/api/votes/mine')).suggestions || []; } catch (e) { mine = null; }
    if (panelBody && panelBody.isConnected) drawPanel();
  }
  function paint() {
    drawHome();
    if (panelBody && panelBody.isConnected && !(panelBody.contains(document.activeElement) && document.activeElement.matches('input,textarea'))) drawPanel();
  }

  async function toggle(o, btn, msg) {
    if (busy[o.id]) return;
    if (guest()) { openMenu('join'); return; }
    busy[o.id] = true; btn.disabled = true;
    try {
      var r = await api('/api/votes/' + encodeURIComponent(o.id) + '/vote', { method: 'POST', json: { on: !o.voted } });
      o.voted = r.voted; o.votes = r.votes;
      await load();
      var again = document.querySelector('[data-vote-id="' + o.id + '"]'); if (again && btn.matches(':focus')) again.focus();
    } catch (e) {
      if (msg) { msg.className = 'cm-msg bad'; msg.textContent = e.message; }
      if (e.status === 401) openMenu('join');
    } finally { busy[o.id] = false; btn.disabled = false; }
  }

  /* ---------------- one vote option ---------------- */
  function voteBtn(o, msg) {
    var closed = o.status !== 'open';
    var b = el('button', { type: 'button', class: 'vt-btn', 'data-vote-id': o.id, 'aria-pressed': o.voted ? 'true' : 'false', disabled: closed || null,
      'aria-label': closed ? 'Voting closed: ' + plural(o.votes, 'vote') : (o.voted ? 'Voted for ' + o.title + '. Tap to take your vote back' : 'Vote for ' + o.title) },
      [el('span', { class: 'vt-ic', 'aria-hidden': 'true', text: o.voted ? '\u2714' : '\u25B2' }), el('span', { text: closed ? 'Closed' : (o.voted ? 'Voted' : 'Vote') })]);
    b.onclick = function () { toggle(o, b, msg); };
    return b;
  }
  function bar(o, max) {
    var pct = max ? Math.round(o.votes * 100 / max) : 0;
    return el('div', { class: 'vt-bar', 'aria-hidden': 'true' }, [el('i', { style: 'width:' + Math.max(pct, o.votes ? 6 : 0) + '%' })]);
  }
  function card(o, max, compact) {
    var msg = el('p', { class: 'cm-msg', role: 'status' });
    var photos = o.photos || [];
    var gallery = null;
    if (photos.length && !compact) {
      gallery = el('div', { class: 'vt-photos' + (photos.length > 1 ? ' many' : '') }, photos.map(function (p, i) {
        return el('img', { src: API + p, alt: i === 0 ? o.title : o.title + ', photo ' + (i + 1), loading: 'lazy' });
      }));
    }
    var thumb = compact ? el('div', { class: 'vt-th', 'aria-hidden': 'true' }, photos.length ? [el('img', { src: API + photos[0], alt: '', loading: 'lazy' })] : ['\uD83D\uDCA1']) : null;
    var top = o.status === 'open' && o.rank === 1 && o.votes > 0;
    return el('article', { class: 'vt-card' + (compact ? ' compact' : '') + (o.voted ? ' voted' : ''), id: 'vote-' + o.id }, [
      gallery,
      el('div', { class: 'vt-in' }, [
        thumb,
        el('div', { class: 'vt-main' }, [
          el('div', { class: 'vt-head' }, [
            o.rank ? el('span', { class: 'vt-rank' + (top ? ' top' : ''), text: '#' + o.rank }) : null,
            el(compact ? 'b' : 'h4', { class: 'vt-title', text: o.title })]),
          (!compact && o.body) ? el('p', { class: 'vt-txt', text: o.body }) : null,
          o.suggestedBy ? el('small', { class: 'vt-by', text: 'Suggested by @' + o.suggestedBy }) : null,
          bar(o, max),
          el('div', { class: 'vt-foot' }, [el('span', { class: 'vt-n', text: plural(o.votes, 'vote') + (top ? ' \u00b7 leading' : '') }), voteBtn(o, msg)]),
          msg])])]);
  }
  function maxOf(list) { return list.reduce(function (m, o) { return Math.max(m, o.votes); }, 0); }

  /* ---------------- front page block ---------------- */
  var home;
  function placeHome() {
    if (home && home.isConnected) return home;
    home = el('section', { class: 'vt-home cm-teaser', id: 'votes', 'aria-labelledby': 'vt-h' });
    var anchor = document.getElementById('community') || document.getElementById('members-only') || document.getElementById('notify-card') || document.getElementById('sections');
    if (!anchor) return null;
    var after = anchor.id === 'community' ? anchor : anchor;
    after.parentNode.insertBefore(home, after.nextSibling);
    return home;
  }
  function drawHome() {
    var h = placeHome(); if (!h) return;
    h.textContent = '';
    h.appendChild(el('p', { class: 'cm-kick', text: 'Members vote' }));
    h.appendChild(el('h2', { id: 'vt-h', text: 'Vote on what\u2019s next' }));
    if (guest() || !data) {
      h.classList.add('locked');
      var n = teaserOpen;
      h.appendChild(el('p', { class: 'vt-sub', text: (n ? plural(n, 'idea') + ' open for voting right now. ' : '') + 'Members help pick what we make next and can suggest their own ideas.' }));
      h.appendChild(el('div', { class: 'vt-lockrow', 'aria-hidden': 'true' }, [0, 1, 2].map(function (i) {
        return el('div', { class: 'vt-ghost' }, [el('span', { text: '\uD83D\uDD12' }), el('i', { style: 'width:' + [78, 52, 30][i] + '%' })]);
      })));
      h.appendChild(el('div', { class: 'cta' }, [el('a', { class: 'cm-btn', href: 'wallet.html', text: 'Join free to vote' }),
        el('a', { class: 'cm-btn ghost', href: 'wallet.html', text: 'Sign in' })]));
      return;
    }
    h.classList.remove('locked');
    if (failed) { h.appendChild(el('p', { class: 'cm-empty', text: 'Couldn\u2019t load the votes right now. Pull down to refresh.' })); return; }
    var list = data.open || [];
    if (!list.length) {
      h.appendChild(el('p', { class: 'cm-empty', text: 'Nothing to vote on yet. New ideas and upcoming items will show up here for you to vote on. Got an idea? Suggest it!' }));
    } else {
      h.appendChild(el('p', { class: 'vt-sub', text: plural(list.length, 'idea') + ' open \u00b7 tap Vote on the ones you want. You can change your mind any time.' }));
      var mx = maxOf(list);
      var box = el('div', { class: 'vt-list' });
      list.slice(0, 3).forEach(function (o) { box.appendChild(card(o, mx, true)); });
      h.appendChild(box);
    }
    h.appendChild(el('div', { class: 'cta', style: 'margin-top:8px' }, [
      list.length ? el('button', { type: 'button', class: 'cm-btn', onclick: function () { openMenu('vote'); } }, [list.length > 3 ? 'See all ' + list.length + ' & vote' : 'See details']) : null,
      el('button', { type: 'button', class: 'cm-btn ghost', onclick: function () { formOpen = true; openMenu('vote'); } }, ['Suggest an idea'])]));
  }

  /* ---------------- the menu view ---------------- */
  function view(body, ctx) {
    panelBody = body; panelCtx = ctx || {};
    drawPanel();
    load(); loadMine();
  }
  function drawPanel() {
    var body = panelBody; if (!body) return;
    body.textContent = '';
    body.appendChild(el('p', { class: 'vt-intro', text: 'Help pick what we make next. Vote for as many ideas as you like, one vote each. Tap again to take a vote back.' }));
    if (guest()) {
      body.appendChild(el('div', { class: 'cm-gate' }, ['Voting is for members. ', el('a', { href: 'wallet.html', text: 'Join free or sign in' }), ' \u2014 no card needed.']));
      if (teaserOpen) body.appendChild(el('p', { class: 'cm-empty', text: plural(teaserOpen, 'idea') + ' open for voting right now.' }));
      return;
    }
    if (!data) { body.appendChild(el('p', { class: 'cm-empty', text: failed ? 'Couldn\u2019t load the votes. Try again in a moment.' : 'Loading\u2026' })); return; }
    var list = data.open || [];
    body.appendChild(el('p', { class: 'cm-sec', text: 'Open for voting' + (list.length ? ' (' + list.length + ')' : '') }));
    if (!list.length) body.appendChild(el('div', { class: 'vt-empty' }, [el('span', { 'aria-hidden': 'true', text: '\uD83D\uDDF3\uFE0F' }), el('b', { text: 'Nothing to vote on yet' }), el('span', { text: 'When we post new ideas or upcoming items, they\u2019ll show up here. You can suggest one below.' })]));
    else {
      var mx = maxOf(list);
      if (data.myVotes) body.appendChild(el('p', { class: 'vt-mine', text: 'You\u2019ve voted for ' + plural(data.myVotes, 'idea') + '.' }));
      list.forEach(function (o) { body.appendChild(card(o, mx, false)); });
    }
    body.appendChild(suggestBox());
    var closed = data.closed || [];
    if (closed.length) {
      var tog = el('button', { type: 'button', class: 'cm-fold vt-fold', 'aria-expanded': showClosed ? 'true' : 'false' }, [el('span', { text: 'Past votes (' + closed.length + ')' }), el('span', { class: 'cm-fold-ic', 'aria-hidden': 'true', text: showClosed ? '\u2212' : '+' })]);
      tog.onclick = function () { showClosed = !showClosed; drawPanel(); };
      body.appendChild(tog);
      if (showClosed) { var cm = maxOf(closed); closed.forEach(function (o) { body.appendChild(card(o, cm, false)); }); }
    }
  }
  function suggestBox() {
    var wrap = el('div', { class: 'vt-suggest', id: 'vt-suggest' });
    wrap.appendChild(el('p', { class: 'cm-sec', text: 'Suggest an idea' }));
    var uname = data && data.username;
    if (!uname) {
      wrap.appendChild(el('div', { class: 'cm-gate' }, ['Pick a username to suggest ideas. Other members see your username, not your real name. ', el('a', { href: 'wallet.html#profile', text: 'Choose a username' })]));
    } else if (!formOpen) {
      wrap.appendChild(el('p', { class: 'vt-small', text: 'Have something you\u2019d love us to make? Send it in. We look at every idea, and the ones we pick go up for a vote with your username on them.' }));
      wrap.appendChild(el('button', { type: 'button', class: 'cm-btn ghost', onclick: function () { formOpen = true; drawPanel(); var t = document.getElementById('vt-s-title'); if (t) t.focus(); } }, ['Suggest an idea']));
    } else {
      var msg = el('p', { class: 'cm-msg', role: 'status' });
      var title = el('input', { type: 'text', id: 'vt-s-title', maxlength: '80', autocomplete: 'off', enterkeyhint: 'next', placeholder: 'e.g. Glow-in-the-dark pumpkin ears' });
      var details = el('textarea', { id: 'vt-s-body', maxlength: String(DETAILS_MAX), rows: '5', 'aria-describedby': 'vt-s-count', placeholder: 'Colors, sizes, what it\u2019s for, anything that helps (optional)' });
      var count = el('span', { class: 'vt-count', id: 'vt-s-count', 'aria-label': '0 of ' + DETAILS_MAX + ' characters used' }, ['0 / ' + DETAILS_MAX]);
      var bar = el('span', { class: 'vt-countbar', 'aria-hidden': 'true' }, [el('i')]);
      function counted() {
        var n = details.value.length, left = DETAILS_MAX - n;
        count.textContent = n + ' / ' + DETAILS_MAX;
        count.setAttribute('aria-label', n + ' of ' + DETAILS_MAX + ' characters used, ' + left + ' left');
        var st = n >= DETAILS_MAX ? 'full' : n >= DETAILS_MAX * 0.9 ? 'near' : '';
        count.className = 'vt-count' + (st ? ' ' + st : ''); bar.className = 'vt-countbar' + (st ? ' ' + st : '');
        bar.firstChild.style.width = Math.min(100, n / DETAILS_MAX * 100) + '%';
      }
      details.addEventListener('input', counted);
      var photo = null;
      var pick = el('input', { type: 'file', id: 'vt-s-photo', accept: 'image/*', class: 'vt-file' });
      var shot = el('div', { class: 'vt-shot', hidden: true });
      var addBtn = el('label', { for: 'vt-s-photo', class: 'cm-btn ghost vt-addphoto', role: 'button' }, ['\uD83D\uDCF7 Add a photo']);
      addBtn.setAttribute('tabindex', '0');
      addBtn.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); pick.click(); } });
      function drawShot() {
        shot.textContent = '';
        if (!photo) { shot.hidden = true; addBtn.hidden = false; return; }
        var u = URL.createObjectURL(photo);
        var im = el('img', { src: u, alt: 'Your photo' }); im.onload = function () { URL.revokeObjectURL(u); };
        shot.appendChild(im);
        shot.appendChild(el('button', { type: 'button', class: 'cm-btn ghost', onclick: function () { photo = null; pick.value = ''; drawShot(); addBtn.focus(); } }, ['Remove photo']));
        shot.hidden = false; addBtn.hidden = true;
      }
      pick.onchange = async function () {
        var file = pick.files && pick.files[0];
        if (!file) return;
        if (file.type && file.type.indexOf('image/') !== 0) { msg.className = 'cm-msg bad'; msg.textContent = 'That file isn\u2019t a photo. Choose a picture.'; pick.value = ''; return; }
        msg.className = 'cm-msg'; msg.textContent = '';
        photo = await shrink(file);
        if (photo.size > 12 * 1024 * 1024) { photo = null; pick.value = ''; msg.className = 'cm-msg bad'; msg.textContent = 'That photo is too big. Try a different one.'; }
        drawShot();
      };
      var hp = el('input', { type: 'text', name: 'website', class: 'cm-hp', tabindex: '-1', autocomplete: 'off', 'aria-hidden': 'true' });
      var send = el('button', { type: 'submit', class: 'cm-btn' }, ['Send idea']);
      var f = el('form', { class: 'cm-form', novalidate: true }, [
        el('label', { for: 'vt-s-title', text: 'Your idea' }), title,
        el('div', { class: 'vt-labelrow' }, [el('label', { for: 'vt-s-body', text: 'A few details' }), count]), details, bar,
        el('p', { class: 'vt-label', text: 'A photo (optional)' }),
        el('div', { class: 'vt-photo' }, [pick, addBtn, shot]),
        el('p', { class: 'vt-small', text: 'Only the MMM team sees your photo, never other members. We delete it once we\u2019ve looked at your idea, or after 14 days.' }), hp,
        el('p', { class: 'vt-small', text: 'Shown as @' + uname + ' if we put it up for a vote. No links, please.' }),
        el('div', { class: 'cta' }, [send, el('button', { type: 'button', class: 'cm-btn ghost', onclick: function () { formOpen = false; drawPanel(); } }, ['Cancel'])]), msg]);
      f.onsubmit = async function (e) {
        e.preventDefault();
        if (title.value.trim().length < 3) { msg.className = 'cm-msg bad'; msg.textContent = 'Give your idea a short name.'; title.focus(); return; }
        send.disabled = true; msg.className = 'cm-msg'; msg.textContent = 'Sending\u2026';
        try {
          if (photo) {
            var fd = new FormData();
            fd.append('title', title.value); fd.append('body', details.value); fd.append('website', hp.value);
            fd.append('photo', photo, 'idea.jpg');
            await api('/api/votes/suggest', { method: 'POST', form: fd });
          } else {
            await api('/api/votes/suggest', { method: 'POST', json: { title: title.value, body: details.value, website: hp.value } });
          }
          formOpen = false; await loadMine(); drawPanel();
          var s = document.getElementById('vt-sent'); if (s) s.focus();
        } catch (x) { msg.className = 'cm-msg bad'; msg.textContent = x.message; send.disabled = false; }
      };
      wrap.appendChild(f);
    }
    if (mine && mine.length) {
      wrap.appendChild(el('p', { class: 'vt-small', id: 'vt-sent', tabindex: '-1', style: 'margin-top:12px;font-weight:700', text: 'Your ideas' }));
      wrap.appendChild(el('ul', { class: 'vt-mylist' }, mine.slice(0, 8).map(function (s) {
        var st = s.status === 'approved' ? (s.votable ? 'Up for a vote!' : 'Picked \u2014 coming soon') : s.status === 'waiting' ? 'Waiting for a look' : s.status === 'not accepted' ? 'Not accepted' + (s.reason ? ': ' + s.reason : '') : 'Not this time';
        return el('li', {}, [el('span', { text: s.title }), s.hasPhoto ? el('small', { class: 'vt-st', text: 'Photo sent' }) : null, el('small', { class: 'vt-st ' + s.status.replace(' ', '-'), text: st })]);
      })));
    }
    return wrap;
  }

  /* suggest-photo v1: shrink the picture on the phone first so the upload is quick (the server shrinks it again). */
  var DETAILS_MAX = 1000;
  function shrink(file) {
    return new Promise(function (resolve) {
      if (!file || !window.URL || !document.createElement('canvas').getContext) return resolve(file);
      var url = URL.createObjectURL(file), img = new Image();
      img.onload = function () {
        try {
          var s = Math.min(1, 1280 / Math.max(img.naturalWidth, img.naturalHeight));
          var cv = document.createElement('canvas');
          cv.width = Math.max(1, Math.round(img.naturalWidth * s)); cv.height = Math.max(1, Math.round(img.naturalHeight * s));
          var cx = cv.getContext('2d'); cx.fillStyle = '#fff'; cx.fillRect(0, 0, cv.width, cv.height);
          cx.drawImage(img, 0, 0, cv.width, cv.height);
          URL.revokeObjectURL(url);
          cv.toBlob(function (b) { resolve(b && b.size < file.size ? b : file); }, 'image/jpeg', 0.8);
        } catch (e) { URL.revokeObjectURL(url); resolve(file); }
      };
      img.onerror = function () { URL.revokeObjectURL(url); resolve(file); };
      img.src = url;
    });
  }

  window.MMMVotes = { view: view, reload: load };
  function start() {
    placeHome(); load();
    // Membership can change (sign in/out in another tab); refresh when the page comes back.
    document.addEventListener('visibilitychange', function () { if (!document.hidden) load(); });
    var obs = new MutationObserver(function () { var g = document.body.classList.contains('mmm-guest'); if (g !== obs.g) { obs.g = g; load(); } });
    obs.g = document.body.classList.contains('mmm-guest');
    obs.observe(document.body, { attributes: true, attributeFilter: ['class'] });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();
