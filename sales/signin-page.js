/* magic-link v1: the page a sign-in link opens (in Safari on iPhone). It shows what is being approved and
   signs in only when the member taps "Sign me in". */
(function () {
  'use strict';
  var q = function (s) { return document.getElementById(s); };
  var TOK = 'mmm-wallet-token';
  var t = new URLSearchParams(location.search).get('t') || '';
  // Keep the link out of the address bar and history once it is read.
  try { history.replaceState(null, '', location.pathname); } catch (e) {}

  function show(id) {
    ['v-load', 'v-ask', 'v-app', 'v-here', 'v-bad'].forEach(function (v) { q(v).hidden = v !== id; });
    window.scrollTo(0, 0);
  }
  function bad(state) {
    var h = {used: 'This link was already used', expired: 'This link has expired', replaced: 'There is a newer link'}[state];
    var txt = {
      used: "Each sign-in link works once. If you're not signed in, ask for a new one.",
      expired: 'Sign-in links work for 15 minutes. Ask for a new one.',
      replaced: 'You asked for another link after this one. Use the newest email, or ask for a new link.'
    }[state];
    q('bad-h').textContent = h || "This link doesn't work";
    if (txt) q('bad-t').textContent = txt;
    show('v-bad');
  }
  async function post(path, body) {
    var r, j = {};
    try { r = await fetch(path, {method: 'POST', headers: {'Content-Type': 'application/json'}, cache: 'no-store', body: JSON.stringify(body)}); }
    catch (e) { throw new Error("Can't reach MMM Sales. Check your connection and try again."); }
    try { j = await r.json(); } catch (e) {}
    if (!r.ok) throw Object.assign(new Error(j.error || ('Something went wrong (' + r.status + ')')), {status: r.status, data: j});
    return j;
  }
  function say(text, kind) {
    var box = q('msg'); box.textContent = '';
    if (!text) return;
    var d = document.createElement('div'); d.className = 'msg ' + (kind || 'bad'); d.setAttribute('role', 'alert'); d.textContent = text; box.appendChild(d);
  }

  if (!t) return bad('');
  post('/api/auth/email/link/info', {t: t}).then(function (j) {
    if (j.state !== 'ok') return bad(j.state);
    q('a-email').textContent = j.email || '';
    q('a-from').textContent = (j.device || 'a device') + (j.fromApp ? ', MMM Sales app' : ', browser');
    q('a-when').textContent = j.asked || '';
    show('v-ask');
  }).catch(function (e) { q('v-load').querySelector('.lead').textContent = e.message; });

  q('go').addEventListener('click', async function () {
    var b = q('go'); b.disabled = true; say('');
    try {
      var j = await post('/api/auth/email/link/approve', {t: t});
      if (j.fromApp) return show('v-app');
      localStorage.setItem(TOK, j.token);
      localStorage.removeItem('mmm-link-pending');
      q('here-t').textContent = 'Welcome back' + (j.username ? ', @' + j.username : (j.name ? ', ' + j.name.split(' ')[0] : '')) + '. Next: add MMM Sales to your Home Screen.';
      show('v-here');
      setTimeout(function () { location.replace('/mmm-private-test/sales/wallet.html'); }, 1400);
    } catch (e) {
      var code = e.data && e.data.code;
      if (code && code !== 'BAD') return bad(code.toLowerCase());
      if (e.status === 410) return bad('');
      say(e.message); b.disabled = false;
    }
  });
})();
