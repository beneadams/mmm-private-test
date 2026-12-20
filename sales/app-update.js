/* app-update v3 (noflash v1): keeps the Home Screen app on the newest version without the extra reload.
   The app always fetches pages and files from the server first (network first, see sw.js), so a page that was
   just opened is already the newest version. v2 still reloaded it a second time whenever a new version of the
   app's helper (sw.js) took over in the first 15 seconds, which showed the page, then reloaded it. v3 never
   reloads a page that was just opened.
   It only reloads when the app comes back from the background after at least 2 minutes away (the screen on
   show is then the old one, kept in memory), a new version takes over within 10 seconds of coming back, and the
   member hasn't touched the page yet. The page is covered with its plain background first, so the old screen
   doesn't jump: the new one fades in when it is ready. At most one reload a minute.
   Sign-in and alerts live outside the page cache, so nothing is lost. */
(function () {
  'use strict';
  var sw = navigator.serviceWorker;
  if (!sw || !sw.getRegistration) return;
  var KEY = 'mmm-app-reloaded', AWAY = 120000, hiddenAt = 0, resumedAt = 0, touched = false;
  function check() { sw.getRegistration().then(function (r) { if (r) r.update().catch(function () {}); }).catch(function () {}); }
  function mark() { touched = true; }
  ['pointerdown', 'keydown', 'scroll'].forEach(function (t) { addEventListener(t, mark, { passive: true, capture: true }); });
  sw.addEventListener('controllerchange', function () {
    if (!resumedAt || touched) return;                       // just opened (already new), or the member is busy
    if (Date.now() - resumedAt > 10000) return;
    var last = 0; try { last = +sessionStorage.getItem(KEY) || 0; } catch (e) {}
    if (Date.now() - last < 60000) return;                    // at most one reload a minute
    try { sessionStorage.setItem(KEY, String(Date.now())); } catch (e) {}
    document.documentElement.classList.add('mmm-prep');       // plain background while the new version loads
    location.reload();
  });
  document.addEventListener('visibilitychange', function () {
    if (document.hidden) { hiddenAt = Date.now(); return; }
    if (hiddenAt && Date.now() - hiddenAt >= AWAY) { resumedAt = Date.now(); touched = false; } else { resumedAt = 0; }
    check();
  });
  if (document.readyState === 'complete') check(); else addEventListener('load', check);
})();
