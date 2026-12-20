/* profile-review v1: when a seller asks a member to fix their profile (a joke name, area or website), this covers the
   site with a short form until they do. The server blocks that member's other requests too (403 PROFILE_FIX), so this
   is the friendly face of a real block. Nothing here touches money or sends anything. */
(function () {
  'use strict';
  var TOK = 'mmm-wallet-token';
  var API = (localStorage.getItem('mmm-wallet-api') || (location.hostname === 'localhost' || location.hostname === '127.0.0.1' ? 'http://localhost:5005' : location.origin)).replace(/\/$/, '');
  function tok() { try { return localStorage.getItem(TOK) || ''; } catch (e) { return ''; } }
  function call(path, opt) {
    var h = { 'Content-Type': 'application/json', Authorization: 'Bearer ' + tok() };
    return fetch(API + path, Object.assign({ cache: 'no-store' }, opt || {}, { headers: h })).then(function (r) {
      return r.json().catch(function () { return {}; }).then(function (j) { j._status = r.status; return j; });
    });
  }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  var shown = false;

  function field(id, label, hint, type, value) {
    return '<label style="display:block;margin:12px 0 4px;font-weight:600" for="pf-' + id + '">' + esc(label) + '</label>' +
      '<input id="pf-' + id + '" type="' + (type || 'text') + '" value="' + esc(value || '') + '" autocomplete="off" ' +
      'style="width:100%;box-sizing:border-box;padding:12px;border:1px solid #d8c8e8;border-radius:12px;font-size:16px">' +
      (hint ? '<div style="font-size:13px;color:#7a6a88;margin-top:3px">' + esc(hint) + '</div>' : '');
  }

  function show(rv) {
    if (shown) return;
    shown = true;
    var f = rv.fields || [];
    var html = '<div style="max-width:420px;margin:8vh auto;background:#fff;border-radius:22px;padding:22px 20px;box-shadow:0 10px 40px rgba(80,40,120,.25);font-family:inherit;color:#3d2f4a">' +
      '<h2 style="margin:0 0 6px;font-size:22px">Please update your profile</h2>' +
      '<p style="margin:0 0 6px;line-height:1.4">Some of what\'s on your profile can\'t be used on Magic Mouse Memories. ' +
      'Please enter ' + f.map(function (k) { return esc((rv.ask || {})[k] || k); }).join(', ') + ' to keep using the site.</p>';
    if (f.indexOf('name') >= 0) {
      html += field('first', 'First name', '', 'text', '') + field('last', 'Last name', '', 'text', '') +
        '<label style="display:flex;gap:8px;align-items:flex-start;margin-top:10px;font-size:14px"><input id="pf-confirm" type="checkbox" style="margin-top:3px"> This is my real name.</label>';
    }
    if (f.indexOf('username') >= 0) html += field('username', 'Username', 'Letters, numbers and _ only.', 'text', '');
    if (f.indexOf('business') >= 0) html += field('business', 'Business name', 'Leave it empty if you don\'t have one.', 'text', '');
    if (f.indexOf('area') >= 0) html += field('area', 'Your area', 'Your city or state, like "Clermont, FL". You can leave it empty.', 'text', '');
    if (f.indexOf('website') >= 0) html += field('website', 'Your website', 'A website that opens, like yourshop.com. Leave it empty if you don\'t have one.', 'url', '');
    html += '<div id="pf-err" role="alert" style="color:#b3261e;margin-top:12px;min-height:1em;font-size:14px"></div>' +
      '<button id="pf-save" type="button" style="width:100%;margin-top:10px;padding:14px;border:0;border-radius:14px;background:#9b6fc4;color:#fff;font-size:17px;font-weight:700">Save and continue</button></div>';
    var o = document.createElement('div');
    o.id = 'mmm-profile-fix';
    o.setAttribute('role', 'dialog');
    o.setAttribute('aria-modal', 'true');
    o.style.cssText = 'position:fixed;inset:0;z-index:2147483000;background:rgba(246,238,252,.97);overflow:auto;padding:12px;-webkit-overflow-scrolling:touch';
    o.innerHTML = html;
    document.body.appendChild(o);
    document.documentElement.style.overflow = 'hidden';
    var btn = o.querySelector('#pf-save');
    btn.addEventListener('click', function () {
      var v = function (id) { var el = o.querySelector('#pf-' + id); return el ? el.value.trim() : undefined; };
      var body = {};
      if (f.indexOf('name') >= 0) { body.firstName = v('first'); body.lastName = v('last'); body.nameConfirmed = !!(o.querySelector('#pf-confirm') || {}).checked; }
      if (f.indexOf('username') >= 0) body.username = v('username');
      if (f.indexOf('business') >= 0) body.businessName = v('business');
      if (f.indexOf('area') >= 0) body.area = v('area');
      if (f.indexOf('website') >= 0) body.website = v('website');
      btn.disabled = true;
      btn.textContent = 'Checking…';
      o.querySelector('#pf-err').textContent = '';
      call('/api/me/review', { method: 'POST', body: JSON.stringify(body) }).then(function (j) {
        if (j._status === 200 && j.needed === false) {
          o.querySelector('#pf-err').style.color = '#2e7d32';
          o.querySelector('#pf-err').textContent = j.websitePending ? 'Thanks! Your website will show once we\'ve checked it.' : 'Thanks!';
          setTimeout(function () { location.reload(); }, 900);
          return;
        }
        o.querySelector('#pf-err').textContent = j.error || 'Something went wrong. Try again.';
        btn.disabled = false;
        btn.textContent = 'Save and continue';
      }).catch(function () {
        o.querySelector('#pf-err').textContent = 'No connection. Try again.';
        btn.disabled = false;
        btn.textContent = 'Save and continue';
      });
    });
  }

  function check() {
    if (!tok()) return;
    call('/api/me/review').then(function (j) { if (j._status === 200 && j.needed) show(j); }).catch(function () {});
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', check); else check();
  document.addEventListener('visibilitychange', function () { if (!document.hidden) check(); });
})();
