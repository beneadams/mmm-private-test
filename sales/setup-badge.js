/* MMM Sales setup-badge v1 (+ alerts-status v1): a member's three setup steps and their "Fully set up" badge.
   1) Confirm your email   2) Open MMM Sales from your Home Screen   3) Turn on alerts
   - When the page runs as the installed Home Screen app (iPhone navigator.standalone, or display-mode standalone /
     fullscreen / minimal-ui on Android and others), it tells the server once per session: POST /api/me/app-open.
     A browser tab, or tapping an install link, never counts. A browser can't prove how it was opened, so this is a
     sign that someone really uses the app, not a security check.
   - On the account page (wallet.html, #acct) it shows the steps with a button for each one still to do, and the badge
     once all three are done. Email and alerts come from the server (confirmed email, alerts linked to this account).
   - It never asks for notification permission by itself: only the member's tap on "Turn on alerts" does.
   Loaded on index.html and wallet.html after member-setup.js. */
(function () {
  'use strict';
  var TOK = 'mmm-wallet-token';
  var API = (localStorage.getItem('mmm-wallet-api') || (location.hostname === 'localhost' || location.hostname === '127.0.0.1' ? 'http://localhost:5005' : location.origin)).replace(/\/$/, '');
  function tok() { try { return localStorage.getItem(TOK) || ''; } catch (e) { return ''; } }
  function mq(q) { try { return window.matchMedia && matchMedia(q).matches; } catch (e) { return false; } }
  var standalone = navigator.standalone === true || mq('(display-mode: standalone)') || mq('(display-mode: fullscreen)') ||
    mq('(display-mode: minimal-ui)') || mq('(display-mode: window-controls-overlay)');
  window.MMMSetupBadge = { standalone: standalone };

  function call(path, opt) {
    var h = { 'Content-Type': 'application/json' }, t = tok();
    if (t) h.Authorization = 'Bearer ' + t;
    return fetch(API + path, Object.assign({ cache: 'no-store' }, opt || {}, { headers: h })).then(function (r) {
      return r.json().catch(function () { return {}; }).then(function (j) { if (!r.ok) { var e = new Error(j.error || ('Error ' + r.status)); e.status = r.status; throw e; } return j; });
    });
  }

  // ---- 1) tell the server this account opened the Home Screen app (once per session per sign-in)
  function reportOpen() {
    var t = tok();
    if (!standalone || !t) return Promise.resolve(null);
    var key = 'mmm-app-open:' + t.slice(-12);
    try { if (sessionStorage.getItem(key)) return Promise.resolve(null); } catch (e) {}
    return call('/api/me/app-open', { method: 'POST', body: JSON.stringify({ standalone: true }) }).then(function (j) {
      try { sessionStorage.setItem(key, '1'); } catch (e) {}
      return j;
    }).catch(function () { return null; });
  }

  // ---- 2) the account page card
  var css = '' +
    '#mmm-setup .sb-steps{list-style:none;margin:10px 0 0;padding:0}' +
    '#mmm-setup .sb-steps li{display:flex;align-items:center;gap:12px;padding:11px 0;border-top:1px solid #eee7f7}' +
    '#mmm-setup .sb-steps li:first-child{border-top:0}' +
    '#mmm-setup .sb-dot{flex:none;width:30px;height:30px;border-radius:50%;display:grid;place-items:center;font-weight:800;font-size:15px;background:linear-gradient(135deg,#e8e0fb,#f9e2ec);color:#4a3a78}' +
    '#mmm-setup li.done .sb-dot{background:#c7f2dc;color:#1f6a43}' +
    '#mmm-setup .sb-txt{flex:1;min-width:0}#mmm-setup .sb-txt b{display:block;font-size:15.5px}#mmm-setup .sb-txt small{display:block;color:#6b6483;font-size:13.5px;line-height:1.35}' +
    '#mmm-setup li.done .sb-txt b{color:#1f6a43}' +
    '#mmm-setup .sb-st{display:inline-block;margin-top:4px;padding:2px 8px;border-radius:999px;font-size:12px;font-weight:700;background:#f3eefc;color:#6b6483}' +
    '#mmm-setup .sb-st.on{background:#c7f2dc;color:#1f6a43}' +
    '#mmm-setup .sb-go{flex:none;border:0;border-radius:12px;padding:9px 13px;min-height:40px;background:linear-gradient(135deg,#b9a6ea,#e9a8c8);color:#fff;font:700 14px/1.1 inherit;font-family:inherit;cursor:pointer;text-decoration:none;display:inline-flex;align-items:center}' +
    '#mmm-setup .sb-go[disabled]{opacity:.55;cursor:default}' +
    '#mmm-setup .sb-bar{height:7px;border-radius:7px;background:#eee7f7;overflow:hidden;margin-top:6px}#mmm-setup .sb-bar i{display:block;height:100%;background:linear-gradient(90deg,#b9a6ea,#e9a8c8);border-radius:7px}' +
    '#mmm-setup .sb-badge{display:flex;align-items:center;gap:14px;margin:12px 0 4px;padding:14px;border-radius:18px;background:linear-gradient(135deg,#f3ecfb,#fde8f1);border:2px solid #e3d6f6}' +
    '#mmm-setup .sb-medal{position:relative;flex:none;width:92px;height:92px;border-radius:50%;background:radial-gradient(circle at 50% 38%,#fff 0,#fff 52%,#efe6fb 53%,#e5d8f8 100%);border:3px solid #c9b4ee;box-shadow:0 3px 12px rgba(120,90,180,.22);overflow:hidden}' +
    '#mmm-setup .sb-medal img{position:absolute;bottom:6px;height:52px;width:auto}' +
    '#mmm-setup .sb-medal .c1{left:2px;height:46px}#mmm-setup .sb-medal .c2{left:50%;transform:translateX(-50%);height:54px;z-index:1}#mmm-setup .sb-medal .c3{right:2px;height:46px}' +
    '#mmm-setup .sb-medal .ck{position:absolute;top:6px;left:50%;transform:translateX(-50%);width:24px;height:24px;border-radius:50%;background:#2f9a64;color:#fff;font:800 14px/24px sans-serif;text-align:center;z-index:2}' +
    '#mmm-setup .sb-badge b{display:block;font-size:18px;color:#4f3a9a;line-height:1.2}#mmm-setup .sb-badge small{display:block;color:#5d5675;font-size:13.5px;margin-top:2px}' +
    '#mmm-setup .sb-note{font-size:13px;color:#7b7593;margin:8px 0 0}';

  var HELP = {
    emailConfirmed: 'We send a 6-digit code to the email on your account.',
    appOpened: 'Add MMM Sales to your Home Screen, then open it from that icon.',
    phoneLinked: 'Get an alert for new items, preorders and your orders.'
  };
  var DONE_TXT = { emailConfirmed: 'Email confirmed', appOpened: 'Opened from your Home Screen', phoneLinked: 'Alerts are on' };

  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function day(ts) { try { return new Date(ts * 1000).toLocaleDateString(undefined, { month: 'long', day: 'numeric', year: 'numeric' }); } catch (e) { return ''; } }

  var emailReady = null;
  function button(step) {
    if (step.done) return '';
    if (step.key === 'emailConfirmed') return emailReady === false ? '<button class="sb-go" type="button" disabled>Soon</button>' : '<button class="sb-go" type="button" data-sb="email">Confirm</button>';
    if (step.key === 'appOpened') return standalone ? '' : '<a class="sb-go" href="install.html">How to</a>';
    if (step.key === 'phoneLinked') return '<button class="sb-go" type="button" data-sb="alerts">Turn on</button>';
    return '';
  }
  // alerts-status v1: what this phone itself says about alerts (read only, never asks): 'granted', 'denied', 'default' or ''
  function perm() { try { return ('Notification' in window) ? Notification.permission : ''; } catch (e) { return ''; } }
  function help(step) {
    if (step.done && step.key === 'phoneLinked') return 'Linked to your account on this phone.';
    if (step.done) return '';
    if (step.key === 'phoneLinked' && perm() === 'denied') return 'Alerts are off for MMM Sales on this phone. To allow them: Settings \u203a Notifications \u203a MMM Sales \u203a Allow Notifications.';
    if (step.key === 'phoneLinked' && standalone && perm() === 'granted') return 'Alerts are allowed on this phone but not linked to your account yet. Tap Turn on to link them.';
    if (step.key === 'emailConfirmed' && emailReady === false) return 'Email codes aren\u2019t switched on yet. The shop is finishing this, so check back soon.';
    if (step.key === 'appOpened' && standalone) return 'You\u2019re in the app now. This updates in a moment.';
    if (step.key === 'phoneLinked' && !standalone) return 'Open MMM Sales from your Home Screen first, then turn on alerts there.';
    return HELP[step.key] || '';
  }

  function render(box, d) {
    var pct = Math.round(d.done * 100 / (d.total || 1));
    var head = d.fullySetUp
      ? '<div class="sb-badge" role="img" aria-label="Fully set up badge"><div class="sb-medal" aria-hidden="true"><span class="ck">\u2713</span>' +
        '<img class="c1" src="badge/aagon.webp" alt=""><img class="c2" src="badge/chloe.webp" alt=""><img class="c3" src="badge/loki.webp" alt=""></div>' +
        '<div><b>Fully Set Up</b><small>You\u2019re part of the clan! Aegon, Kloie and Loki say welcome.</small>' +
        (d.badgeSince ? '<small>Earned ' + esc(day(d.badgeSince)) + '</small>' : '') + '</div></div>'
      : '<p class="acct-lead" style="margin:4px 0 0">Finish these ' + d.total + ' steps to earn your <b>Fully Set Up</b> badge and join the clan.</p>' +
        '<div class="sb-bar" aria-hidden="true"><i style="width:' + pct + '%"></i></div><small style="color:#6b6483">' + d.done + ' of ' + d.total + ' done</small>' +
        (d.badgeSince ? '<p class="sb-note">You earned the badge on ' + esc(day(d.badgeSince)) + '. Finish the step below to show it again.</p>' : '');
    var steps = d.steps.map(function (s, i) {
      return '<li class="' + (s.done ? 'done' : '') + '"><span class="sb-dot" aria-hidden="true">' + (s.done ? '\u2713' : (i + 1)) + '</span>' +
        '<span class="sb-txt"><b>' + esc(s.done ? DONE_TXT[s.key] || s.label : s.label) + '</b>' + (help(s) ? '<small>' + esc(help(s)) + '</small>' : '') +
        '<span class="sb-st' + (s.done ? ' on' : '') + '">' + (s.done ? 'Done' : 'Not done yet') + '</span></span>' + button(s) + '</li>';
    }).join('');
    box.innerHTML = '<h3 class="acct-h"><span class="ico" aria-hidden="true">&#10024;</span>' + (d.fullySetUp ? 'Your member badge' : 'Finish setting up') + '</h3>' +
      head + '<ol class="sb-steps">' + steps + '</ol>';
    var e = box.querySelector('[data-sb="email"]'), a = box.querySelector('[data-sb="alerts"]');
    if (e) e.onclick = function () { if (window.MMMSetup && MMMSetup.email) MMMSetup.email(); };
    if (a) a.onclick = function () { if (window.MMMSetup && MMMSetup.alerts) MMMSetup.alerts(); };
  }

  // alerts-status v1: if this phone already allows alerts (for example it was set up as the seller's alert phone, or the
  // link was lost), quietly link its existing sign-up to this account. Only when permission is already 'granted', so it
  // never shows the Allow box; asking is left to the member's tap on "Turn on". Tried once per page load.
  var linkTried = false;
  function autoLink(d) {
    var st = d && d.steps && d.steps.filter(function (s) { return s.key === 'phoneLinked'; })[0];
    if (!st || st.done || linkTried || perm() !== 'granted' || !window.MMMPush || !MMMPush.supported()) return Promise.resolve(d);
    if (MMMPush.ios && !standalone) return Promise.resolve(d);
    linkTried = true;
    return navigator.serviceWorker.getRegistration().then(function (r) { return r && r.pushManager.getSubscription(); }).then(function (sub) {
      if (!sub) return d;  // allowed but no sign-up here yet: the Turn on button makes one
      return MMMPush.post('/api/push/subscribe', { subscription: sub.toJSON() }).then(function () {
        return call('/api/me/alerts', { method: 'POST', body: JSON.stringify({ endpoint: sub.endpoint }) });
      }).then(function () { try { localStorage.setItem('mmm-setup-alerts', '1'); } catch (e) {} return call('/api/me/setup'); });
    }).catch(function () { return d; });
  }

  var busy = false;
  function refresh() {
    var acct = document.getElementById('acct');
    if (!acct || !tok() || busy) return;
    busy = true;
    var st = emailReady === null ? call('/api/verify/status').then(function (j) { emailReady = !!(j.verified || j.emailReady); }).catch(function () {}) : Promise.resolve();
    st.then(reportOpen).then(function () { return call('/api/me/setup'); }).then(autoLink).then(function (d) {
      var box = document.getElementById('mmm-setup');
      if (!box) {
        if (!document.getElementById('sb-style')) { var s = document.createElement('style'); s.id = 'sb-style'; s.textContent = css; document.head.appendChild(s); }
        box = document.createElement('div'); box.className = 'card acct'; box.id = 'mmm-setup';
        var hero = acct.querySelector('.card.hero');
        if (hero && hero.nextSibling) acct.insertBefore(box, hero.nextSibling); else acct.appendChild(box);
      }
      render(box, d);
    }).catch(function () {}).then(function () { busy = false; });
  }

  function boot() {
    reportOpen();
    if (!document.getElementById('acct')) return;  // the shop pages only report the app launch
    refresh();
    // back from Settings (alerts allowed there) or another tab: show the newest state
    document.addEventListener('visibilitychange', function () { if (document.visibilityState === 'visible') refresh(); });
    var last = tok();
    setInterval(function () { var t = tok(); if (t !== last) { last = t; emailReady = null; var b = document.getElementById('mmm-setup'); if (b && !t) b.remove(); if (t) refresh(); } }, 1500);
  }
  window.MMMSetupBadge.refresh = refresh;
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
})();
