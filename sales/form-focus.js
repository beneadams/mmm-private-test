/* MMM Sales: keeps the field you tap in view on phones, and runs the step-by-step sign-up.
   1. Any input, text box or choice you tap is scrolled (with its label, hint and error) into the part of
      the screen you can actually see: below the sticky header and above the on-screen keyboard.
   2. Sign-up: Next/Enter moves to the next field, problems show right under the field they belong to,
      and Create account scrolls to and focuses the first field that needs fixing. */
(function () {
  'use strict';
  var q = function (s) { return document.querySelector(s); };
  var vv = window.visualViewport;
  var reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;

  // ---------------- 1. keep the focused field in view ----------------
  function blockOf(el) { return el.closest('.fld') || el.closest('label') || el; }
  function keepInView(el, smooth) {
    if (!el || !el.getBoundingClientRect || !document.contains(el)) return;
    var vTop = vv ? vv.offsetTop : 0, vH = vv ? vv.height : window.innerHeight;
    var hdr = q('header'), top = vTop + 12;
    if (hdr) { var h = hdr.getBoundingClientRect(); if (h.bottom > vTop && getComputedStyle(hdr).position !== 'static') top = Math.max(top, h.bottom + 12); }
    var bottom = vTop + vH - 12;
    var r = blockOf(el).getBoundingClientRect();
    if (r.height > bottom - top) r = el.getBoundingClientRect(); // tall block: just the field itself
    var dy = 0;
    if (r.top < top) dy = r.top - top;
    else if (r.bottom > bottom) dy = Math.min(r.bottom - bottom, r.top - top);
    if (Math.abs(dy) > 2) window.scrollBy({ top: dy, behavior: smooth && !reduce ? 'smooth' : 'auto' });
  }
  window.MMMKeepInView = keepInView;
  var current = null, until = 0;
  function isField(t) { return t && t.matches && t.matches('input:not([type=hidden]),textarea,select,[contenteditable=true]'); }
  document.addEventListener('focusin', function (e) {
    if (!isField(e.target)) return;
    current = e.target; until = Date.now() + 1200;
    // Now, and again once the keyboard has finished sliding up (it changes the visible area).
    requestAnimationFrame(function () { keepInView(current, true); });
    setTimeout(function () { if (document.activeElement === current) keepInView(current, true); }, 320);
    setTimeout(function () { if (document.activeElement === current) keepInView(current, true); }, 650);
  });
  document.addEventListener('focusout', function (e) { if (e.target === current) current = null; });
  if (vv) {
    var t;
    vv.addEventListener('resize', function () {
      if (!current || Date.now() > until) return;
      clearTimeout(t); t = setTimeout(function () { if (current && document.activeElement === current) keepInView(current, true); }, 60);
    });
  }
  // Focus a field without the browser's own jump, then place it ourselves.
  function goTo(el) {
    if (!el) return;
    try { el.focus({ preventScroll: true }); } catch (x) { el.focus(); }
    keepInView(el, true);
  }
  window.MMMGoTo = goTo;

  // ---------------- 2. step-by-step sign-up ----------------
  var form = q('#j-form');
  if (!form) return;
  var TOK = 'mmm-wallet-token';
  var ORDER = ['#j-first', '#j-last', '#j-biz', '#j-site', '#j-email', '#j-user', '#j-real']; // WEBSITE-LINK
  var RE_USER = /^[A-Za-z][A-Za-z0-9_.]{2,19}$/;
  var touched = {};

  function check(id) {
    var v = (q(id).value || '').trim();
    switch (id) {
      case '#j-first': case '#j-last':
        var which = id === '#j-first' ? 'first' : 'last';
        if (!v) return 'Enter your ' + which + ' name.';
        if (/\d/.test(v) || !/[A-Za-z\u00C0-\u024F]/.test(v)) return 'Use your real ' + which + ' name, letters only.';
        return '';
      case '#j-email':
        if (!v) return 'Enter your email.';
        return /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(v) ? '' : 'That email doesn\u2019t look right. Check for typos, like name@example.com.';
      case '#j-user':
        v = v.replace(/^@/, '');
        if (!v) return 'Pick a username. It\u2019s the name people see on your comments.';
        if (!RE_USER.test(v)) return 'Use 3 to 20 letters, numbers, _ or . and start with a letter.';
        if (v.indexOf('..') >= 0 || /\.$/.test(v)) return 'A username can\u2019t end with a dot or have two dots in a row.';
        var hint = q('#j-user-hint');
        if (hint && /\bbad\b/.test(hint.className) && /taken/i.test(hint.textContent)) return hint.textContent.replace(/\.?$/, '.');
        return '';
      case '#j-site':
        if (!v) return '';
        if (/^[a-z][a-z0-9+.-]*:/i.test(v) && !/^https?:\/\//i.test(v) && !/^[a-z0-9.-]+\.[a-z]{2,}:\d+/i.test(v)) return 'Only website links that start with https:// or http:// are allowed.';
        if (/\s/.test(v) || !/^(https?:\/\/)?[^\/@?#]+\.[A-Za-z\u00a1-\uffff]{2,}(:\d+)?([\/?#]|$)/i.test(v)) return 'That doesn\u2019t look like a web address. Try yourshop.com';
        return '';
      case '#j-real':
        return q(id).checked ? '' : 'Tick this box to confirm the name is your real, legal name.';
    }
    return '';
  }
  function setErr(id, msg) {
    var f = q(id), box = q(id + '-err');
    if (!box) return;
    box.textContent = msg || ''; box.hidden = !msg;
    if (msg) f.setAttribute('aria-invalid', 'true'); else f.removeAttribute('aria-invalid');
    var chk = f.closest('.check'); if (chk) chk.classList.toggle('bad', !!msg);
  }
  function next(id) { var i = ORDER.indexOf(id); return i >= 0 && i < ORDER.length - 1 ? ORDER[i + 1] : null; }

  ORDER.forEach(function (id) {
    var f = q(id);
    var ev = f.type === 'checkbox' ? 'change' : 'input';
    f.addEventListener(ev, function () { if (q(id + '-err') && !q(id + '-err').hidden) setErr(id, check(id)); q('#j-msg').textContent = ''; });
    f.addEventListener('blur', function () {
      if (f.type === 'checkbox' || !q(id + '-err')) return;
      // Only complain about a field the person has typed in; an untouched empty field waits for Create account.
      if (touched[id] || f.value.trim()) { touched[id] = true; var m = check(id); if (m || !q(id + '-err').hidden) setErr(id, m); }
    });
    if (f.type !== 'checkbox') f.addEventListener('keydown', function (e) {
      if (e.key !== 'Enter' || e.isComposing) return;
      e.preventDefault();
      touched[id] = true;
      var m = check(id);
      if (m) { setErr(id, m); keepInView(f, true); return; }
      setErr(id, '');
      var n = next(id);
      if (n === '#j-real') {
        if (q('#j-real').checked) { submit(); return; }
        f.blur(); goTo(q('#j-real')); // closes the keyboard and shows the confirm box
        return;
      }
      if (n) goTo(q(n));
    });
  });

  function firstProblem() {
    var first = null;
    ORDER.forEach(function (id) { var m = check(id); setErr(id, m); if (m && !first) first = id; });
    return first;
  }
  function fieldFor(err) {
    var code = (err.data && err.data.code) || '', m = err.message || '';
    if (/^USERNAME/.test(code)) return '#j-user';
    if (code === 'INVITE_EMAIL') return '#j-email';
    if (code === 'WEBSITE') return '#j-site';
    if (/email/i.test(m)) return '#j-email';
    if (/confirm/i.test(m)) return '#j-real';
    if (/first and last name/i.test(m)) return (check('#j-first') || !check('#j-last')) ? '#j-first' : '#j-last';
    return null;
  }
  var busy = false;
  async function submit() {
    if (busy) return;
    q('#j-msg').textContent = '';
    var bad = firstProblem();
    if (bad) {
      var el = q(bad);
      if (document.activeElement && document.activeElement !== el && el.type === 'checkbox') document.activeElement.blur();
      goTo(el);
      return;
    }
    var api = window.walletApi;
    var go = q('#j-go'), label = go.textContent;
    busy = true; go.disabled = true; go.textContent = 'Creating your account\u2026';
    if (document.activeElement) document.activeElement.blur();
    try {
      var un = q('#j-user').value.trim().replace(/^@/, '');
      var r = await api('/api/customers', { method: 'POST', body: JSON.stringify({ firstName: q('#j-first').value.trim(), lastName: q('#j-last').value.trim(), email: q('#j-email').value.trim(), businessName: q('#j-biz').value.trim(), website: q('#j-site') ? q('#j-site').value.trim() : '', username: un, nameConfirmed: true, invite: window.MMM_INVITE || undefined }) });
      localStorage.setItem(TOK, r.token);
      if (q('#holder')) q('#holder').value = r.name;
      if (window.reloadWallet) await window.reloadWallet();
      var w = q('#welcome');
      if (w) {
        q('#welcome-t').textContent = 'Welcome' + (r.username ? ', @' + r.username : '') + '! Your account is ready.';
        { w.hidden = false;  // no-faceid v1: no Face ID step after sign-up
          w.querySelector('div').textContent = 'You\u2019re signed in on this device.'; q('#welcome-go').hidden = true; }
        window.scrollTo({ top: 0, behavior: reduce ? 'auto' : 'smooth' });
        try { w.focus({ preventScroll: true }); } catch (x) { w.focus(); }
      }
    } catch (err) {
      var id = fieldFor(err);
      if (id) { setErr(id, err.message.replace(/\.?$/, '.')); goTo(q(id)); }
      else {
        var d = document.createElement('div'); d.className = 'msg bad'; d.setAttribute('role', 'alert');
        d.textContent = err.message || 'Something went wrong. Please try again.';
        q('#j-msg').textContent = ''; q('#j-msg').appendChild(d); keepInView(q('#j-go'), true);
      }
    } finally { busy = false; go.disabled = false; go.textContent = label; }
  }
  form.addEventListener('submit', function (e) { e.preventDefault(); submit(); });

  // (no-faceid v1: the welcome button is never shown now.)
  var wg = q('#welcome-go');
  if (wg) wg.addEventListener('click', function () {
    var sec = q('#sec'), b = q('#sec-pk-add');
    if (sec) sec.scrollIntoView({ block: 'start', behavior: reduce ? 'auto' : 'smooth' });
    if (b && !b.hidden) setTimeout(function () { try { b.focus({ preventScroll: true }); } catch (x) { b.focus(); } }, 350);
  });

  // "Sign in instead" and links that arrive with #signin / #join.
  function toSignIn() {
    var c = q('#si-card'); if (!c) return;
    c.scrollIntoView({ block: 'start', behavior: reduce ? 'auto' : 'smooth' });
    var b = [q('#si-pk'), q('#si-email-open')].filter(function (x) { return x && !x.hidden && !x.closest('[hidden]'); })[0] || c;
    setTimeout(function () { try { b.focus({ preventScroll: true }); } catch (x) { b.focus(); } }, 350);
  }
  var link = q('#j-to-signin');
  if (link) link.addEventListener('click', function (e) { e.preventDefault(); toSignIn(); });
  function fromHash() {
    if (q('#join').hidden) return;
    if (/^#(signin|sign-in|si-card)$/.test(location.hash)) toSignIn();
    else if (/^#(join|signup|sign-up)$/.test(location.hash)) { var h = q('#j-title'); h.scrollIntoView({ block: 'start' }); try { h.focus({ preventScroll: true }); } catch (x) {} }
  }
  // The join block appears once the page knows you're signed out.
  var tries = 0, iv = setInterval(function () { if (!q('#join').hidden || ++tries > 40) { clearInterval(iv); fromHash(); } }, 100);
})();
