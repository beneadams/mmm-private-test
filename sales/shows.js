/* MMM Sales: Shows & Markets ("Where to find us").
   - Shop page: a card above "What's new" with the next shows, a "Shows & Markets" tile in the slide-out
     menu, and a sheet with a little month calendar and the full upcoming list (opens with #shows).
   - Each show: date, time in the show's own time zone, place/address or online link, details,
     "Add to Google Calendar" (opens Google's add-event page; the visitor saves it in their own
     calendar) and "Apple / Outlook (.ics)".
   Open to everyone, signed in or not. Server text is shown as plain text only. */
(function () {
  'use strict';
  if (!document.getElementById('feed')) return;
  var API = (localStorage.getItem('mmm-wallet-api') || (location.hostname.endsWith('.pythonanywhere.com') || location.hostname === 'localhost' || location.hostname === '127.0.0.1' ? location.origin : '')).replace(/\/$/, '');
  var DOW = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];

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
  function d0(iso) { var p = iso.split('-'); return new Date(+p[0], +p[1] - 1, +p[2]); }
  function iso(d) { return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2); }
  function dayLabel(s, long) { return d0(s).toLocaleDateString([], long ? { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' } : { weekday: 'short', month: 'short', day: 'numeric' }); }
  function t12(hm) { var h = +hm.slice(0, 2), m = hm.slice(3); return ((h % 12) || 12) + (m === '00' ? '' : ':' + m) + (h < 12 ? ' AM' : ' PM'); }
  function whenText(s) {
    var d = s.startDate === s.endDate ? dayLabel(s.startDate) : dayLabel(s.startDate) + ' \u2013 ' + dayLabel(s.endDate);
    if (s.allDay) return d + ' \u00b7 All day';
    return d + ' \u00b7 ' + t12(s.startTime) + ' \u2013 ' + t12(s.endTime) + ' ' + (s.tzAbbr || s.tzLabel);
  }
  function days(s) { var out = [], d = d0(s.startDate), e = d0(s.endDate); while (d <= e && out.length < 20) { out.push(iso(d)); d.setDate(d.getDate() + 1); } return out; }

  var css = el('style');
  css.textContent = [
    '.sh-card{margin:18px 0;border-radius:24px;padding:16px;background:linear-gradient(150deg,#fff 0%,#e6f9f0 55%,#efe9fb 100%);border:1px solid var(--line,#e7def4);box-shadow:var(--shadow,0 6px 22px rgba(119,89,196,.1))}',
    '.sh-card .k{margin:0;font:800 12px var(--sans,system-ui);letter-spacing:.12em;text-transform:uppercase;color:var(--brand,#a8559a)}',
    '.sh-card h2{margin:4px 0 4px;font:800 19px var(--round,system-ui)}',
    '.sh-card p.sub2{margin:0 0 10px;font-size:14px;color:var(--muted,#6b6483)}',
    '.sh-mini{list-style:none;margin:0 0 12px;padding:0}',
    '.sh-mini li{display:flex;gap:10px;align-items:center;padding:8px 0;border-top:1px solid var(--line,#e7def4)}',
    '.sh-mini li:first-child{border-top:0}',
    '.sh-date{flex:none;width:48px;text-align:center;border-radius:12px;background:#fff;border:1px solid var(--line,#e7def4);padding:4px 0;line-height:1.1}',
    '.sh-date small{display:block;font:800 11px var(--sans,system-ui);text-transform:uppercase;color:var(--pink-ink,#93346a)}',
    '.sh-date b{font:800 19px var(--round,system-ui);color:var(--lav-ink,#4f3a9a)}',
    '.sh-mini .t{flex:1;min-width:0;font-size:14px}',
    '.sh-mini .t b{display:block;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}',
    '.sh-mini .t span{display:block;color:var(--muted,#6b6483);font-size:12.5px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}',
    '.sh-btn{display:inline-flex;align-items:center;justify-content:center;min-height:44px;padding:0 18px;border-radius:14px;border:0;background:linear-gradient(135deg,#7759c4,#c25a9f);color:#fff;font:800 15px var(--sans,system-ui);cursor:pointer;text-decoration:none}',
    '.sh-btn.ghost{background:#fff;color:#4f3a9a;border:1px solid rgba(155,132,217,.45)}',
    '.sh-btn.small{min-height:38px;padding:0 12px;font-size:13.5px}',
    '.sh-empty{color:var(--muted,#6b6483);font-size:14px;margin:0 0 10px}',
    '.sh-scrim{position:fixed;inset:0;z-index:64;background:rgba(43,32,110,.38);backdrop-filter:blur(2px)}',
    '.sh-panel{position:fixed;top:0;right:0;bottom:0;z-index:65;width:min(460px,96vw);display:flex;flex-direction:column;background:var(--bg,#fbf7fd);box-shadow:-12px 0 40px rgba(43,32,110,.25);transform:translateX(105%);transition:transform .3s cubic-bezier(.2,.8,.2,1);border-radius:22px 0 0 22px;overflow:hidden;text-align:left;font-family:var(--sans,system-ui);color:var(--ink,#2f2a3d)}',
    '.sh-panel.on{transform:none}',
    '.sh-top{padding:calc(14px + env(safe-area-inset-top)) 14px 10px 18px;background:linear-gradient(120deg,#d9f6ea,#e1d6f6 55%,#f9e2ec);display:flex;align-items:center;gap:8px}',
    '.sh-top h2{margin:0;font:800 19px var(--round,system-ui);flex:1}',
    '.sh-x{width:42px;height:42px;border-radius:50%;border:0;background:rgba(255,255,255,.8);font-size:22px;line-height:1;color:#4f3a9a;cursor:pointer}',
    '.sh-body{flex:1;overflow-y:auto;padding:14px 16px calc(28px + env(safe-area-inset-bottom));-webkit-overflow-scrolling:touch}',
    '.sh-cal{background:#fff;border:1px solid var(--line,#e7def4);border-radius:18px;padding:10px 12px 12px;margin:0 0 14px}',
    '.sh-cal-h{display:flex;align-items:center;justify-content:space-between;margin-bottom:6px}',
    '.sh-cal-h b{font:800 16px var(--round,system-ui);color:var(--lav-ink,#4f3a9a)}',
    '.sh-cal-h button{width:40px;height:40px;border-radius:50%;border:1px solid var(--line,#e7def4);background:#fff;color:#4f3a9a;font-size:18px;cursor:pointer}',
    '.sh-grid{display:grid;grid-template-columns:repeat(7,1fr);gap:3px;text-align:center}',
    '.sh-grid .dw{font:700 11.5px var(--sans,system-ui);color:var(--muted,#6b6483);padding:2px 0}',
    '.sh-grid button{position:relative;aspect-ratio:1;min-height:36px;border:0;border-radius:10px;background:none;font:600 14px var(--sans,system-ui);color:var(--ink,#2f2a3d);cursor:default;padding:0}',
    '.sh-grid button.has{background:var(--lav-soft,#efe9fb);color:var(--lav-ink,#4f3a9a);font-weight:800;cursor:pointer}',
    '.sh-grid button.has::after{content:"";position:absolute;left:50%;bottom:4px;width:6px;height:6px;margin-left:-3px;border-radius:50%;background:#e0599b}',
    '.sh-grid button.today{box-shadow:inset 0 0 0 2px #9fdcc3}',
    '.sh-grid button.sel{background:linear-gradient(135deg,#7759c4,#c25a9f);color:#fff}',
    '.sh-grid button.sel::after{background:#fff}',
    '.sh-filter{display:flex;justify-content:space-between;align-items:center;gap:8px;font-size:13.5px;color:var(--muted,#6b6483);margin:0 0 8px}',
    '.sh-filter button{border:0;background:none;color:var(--lav-ink,#4f3a9a);font:700 13.5px var(--sans,system-ui);text-decoration:underline;cursor:pointer;padding:6px 0}',
    '.sh-ev{background:#fff;border:1px solid var(--line,#e7def4);border-radius:18px;padding:12px 14px;margin:0 0 12px;box-shadow:0 4px 14px rgba(119,89,196,.06)}',
    '.sh-pill{display:inline-block;font:800 11px var(--sans,system-ui);letter-spacing:.04em;text-transform:uppercase;padding:3px 9px;border-radius:999px;background:var(--mint-soft,#e6f9f0);color:var(--mint-ink,#1e6a4f)}',
    '.sh-pill.online{background:var(--pink,#f9e2ec);color:var(--pink-ink,#93346a)}',
    '.sh-pill.other{background:var(--lav-soft,#efe9fb);color:var(--lav-ink,#4f3a9a)}',
    '.sh-ev h3{margin:8px 0 4px;font:800 16px var(--round,system-ui);overflow-wrap:anywhere}',
    '.sh-ev .w{font-weight:700;font-size:14px;margin:2px 0}',
    '.sh-ev .p{font-size:14px;margin:2px 0;overflow-wrap:anywhere}',
    '.sh-ev .p a{color:var(--lav-ink,#4f3a9a);font-weight:700}',
    '.sh-ev .d{white-space:pre-line;overflow-wrap:anywhere;font-size:14px;color:var(--muted,#6b6483);margin:6px 0 0}',
    '.sh-ev .acts{display:flex;gap:8px;flex-wrap:wrap;margin-top:10px}',
    '.sh-hint{font-size:12.5px;color:var(--muted,#6b6483);margin:4px 0 0}',
    'body.sh-lock{overflow:hidden}'
  ].join('\n');
  document.head.appendChild(css);

  var shows = null, loading = null;
  function load(force) {
    if (shows && !force) return Promise.resolve(shows);
    if (loading && !force) return loading;
    loading = fetch(API + '/api/shows', { cache: 'no-store' }).then(function (r) { if (!r.ok) throw new Error(); return r.json(); })
      .then(function (j) { shows = j.shows || []; loading = null; return shows; })
      .catch(function () { loading = null; throw new Error('Can\u2019t load our shows right now. Try again in a bit.'); });
    return loading;
  }

  /* ---------------- one show ---------------- */
  function showCard(s) {
    var link = safeHttps(s.link), g = safeHttps(s.google);
    var where = [];
    if (s.place) where.push(el('b', { text: s.place }));
    if (s.address) { if (where.length) where.push(el('br')); where.push(document.createTextNode(s.address)); }
    var acts = el('div', { class: 'acts' }, [
      g ? el('a', { class: 'sh-btn small', href: g, target: '_blank', rel: 'noopener noreferrer' }, ['Add to Google Calendar']) : null,
      el('a', { class: 'sh-btn small ghost', href: API + s.ics, download: '' }, ['Apple / Outlook (.ics)'])]);
    return el('article', { class: 'sh-ev', id: 'show-' + s.id }, [
      el('span', { class: 'sh-pill ' + s.kind, text: s.kindLabel }),
      el('h3', { text: s.title }),
      el('p', { class: 'w', text: whenText(s) }),
      where.length ? el('p', { class: 'p' }, where) : null,
      link ? el('p', { class: 'p' }, [s.kind === 'online' ? 'Watch: ' : 'Link: ', el('a', { href: link, target: '_blank', rel: 'noopener noreferrer nofollow', text: (function () { try { return new URL(link).hostname.replace(/^www\./, ''); } catch (e) { return link; } })() })]) : null,
      s.details ? el('p', { class: 'd', text: s.details }) : null,
      acts]);
  }

  /* ---------------- sheet with calendar ---------------- */
  var panel, scrim, body, isOpen = false, lastFocus, month = null, sel = '';
  function build() {
    scrim = el('div', { class: 'sh-scrim', hidden: true, onclick: close });
    body = el('div', { class: 'sh-body', tabindex: '-1' });
    panel = el('div', { class: 'sh-panel', role: 'dialog', 'aria-modal': 'true', 'aria-labelledby': 'sh-title', hidden: true }, [
      el('div', { class: 'sh-top' }, [el('img', { src: 'logo-round-192.png', alt: '', width: '40', height: '40' }), el('h2', { id: 'sh-title', text: 'Shows & Markets' }),
        el('button', { type: 'button', class: 'sh-x', 'aria-label': 'Close', onclick: close }, ['\u00d7'])]), body]);
    document.addEventListener('keydown', function (e) { if (isOpen && e.key === 'Escape') { e.preventDefault(); close(); } });
    document.body.appendChild(scrim); document.body.appendChild(panel);
  }
  function open(id) {
    if (!panel) build();
    lastFocus = document.activeElement; isOpen = true;
    scrim.hidden = false; panel.hidden = false; document.body.classList.add('sh-lock');
    requestAnimationFrame(function () { panel.classList.add('on'); });
    body.textContent = ''; body.appendChild(el('p', { class: 'sh-empty', text: 'Loading\u2026' }));
    load(true).then(function () {
      var first = shows[0] ? d0(shows[0].startDate) : new Date();
      var t = id && shows.filter(function (s) { return s.id === id; })[0];
      if (t) first = d0(t.startDate);
      month = new Date(first.getFullYear(), first.getMonth(), 1); sel = '';
      render();
      if (t) { var n = document.getElementById('show-' + id); if (n) n.scrollIntoView({ block: 'start' }); }
      else body.focus({ preventScroll: true });
    }).catch(function (x) { body.textContent = ''; body.appendChild(el('p', { class: 'sh-empty', text: x.message })); });
  }
  function close() {
    if (!isOpen) return; isOpen = false;
    panel.classList.remove('on'); document.body.classList.remove('sh-lock');
    setTimeout(function () { panel.hidden = true; scrim.hidden = true; }, 300);
    if (/^#shows/.test(location.hash)) history.replaceState(null, '', location.pathname + location.search);
    if (lastFocus && lastFocus.focus) lastFocus.focus();
  }
  function byDay() {
    var m = {};
    shows.forEach(function (s) { days(s).forEach(function (d) { (m[d] = m[d] || []).push(s); }); });
    return m;
  }
  function render() {
    body.textContent = '';
    body.appendChild(el('p', { class: 'sh-hint', style: 'margin:0 0 12px;font-size:13.5px', text: 'Markets, events and online shows where you can find Magic Mouse Memories. Tap \u201cAdd to Google Calendar\u201d to save one in your own calendar.' }));
    var map = byDay(), todayIso = iso(new Date());
    var grid = el('div', { class: 'sh-grid', role: 'grid', 'aria-label': 'Show days' });
    DOW.forEach(function (d) { grid.appendChild(el('span', { class: 'dw', 'aria-hidden': 'true', text: d })); });
    var y = month.getFullYear(), mo = month.getMonth(), lead = new Date(y, mo, 1).getDay(), n = new Date(y, mo + 1, 0).getDate();
    for (var i = 0; i < lead; i++) grid.appendChild(el('span'));
    for (var d = 1; d <= n; d++) {
      var di = iso(new Date(y, mo, d)), has = map[di];
      (function (di, has, d) {
        grid.appendChild(el('button', { type: 'button', class: (has ? 'has' : '') + (di === todayIso ? ' today' : '') + (di === sel ? ' sel' : ''),
          'aria-label': new Date(y, mo, d).toLocaleDateString([], { weekday: 'long', month: 'long', day: 'numeric' }) + (has ? ', ' + has.length + (has.length === 1 ? ' show' : ' shows') : ''),
          'aria-pressed': has ? String(di === sel) : null, disabled: !has, text: String(d),
          onclick: function () { sel = sel === di ? '' : di; render(); } }));
      })(di, has, d);
    }
    var title = month.toLocaleDateString([], { month: 'long', year: 'numeric' });
    body.appendChild(el('div', { class: 'sh-cal' }, [el('div', { class: 'sh-cal-h' }, [
      el('button', { type: 'button', 'aria-label': 'Previous month', onclick: function () { month = new Date(y, mo - 1, 1); sel = ''; render(); } }, ['\u2039']),
      el('b', { 'aria-live': 'polite', text: title }),
      el('button', { type: 'button', 'aria-label': 'Next month', onclick: function () { month = new Date(y, mo + 1, 1); sel = ''; render(); } }, ['\u203a'])]), grid]));
    if (!shows.length) {
      body.appendChild(el('p', { class: 'sh-empty', text: 'No upcoming shows posted yet. Check back soon, or turn on notifications to hear about new pieces.' }));
      return;
    }
    var L = sel ? (map[sel] || []) : shows;
    body.appendChild(el('div', { class: 'sh-filter' }, sel ? [el('span', { text: 'Shows on ' + dayLabel(sel, true) }), el('button', { type: 'button', onclick: function () { sel = ''; render(); } }, ['Show all upcoming'])]
      : [el('span', { text: shows.length === 1 ? '1 upcoming show' : shows.length + ' upcoming shows' })]));
    L.forEach(function (s) { body.appendChild(showCard(s)); });
    body.appendChild(el('p', { class: 'sh-hint', text: 'Times are shown in each show\u2019s own time zone. Google Calendar and the .ics file save it at the right time for wherever you are. We never add anything to your calendar for you.' }));
  }

  /* ---------------- front card + menu tile ---------------- */
  function frontCard() {
    if (document.getElementById('sh-card')) return;
    var list = el('ul', { class: 'sh-mini' }), foot = el('div', { style: 'display:flex;gap:8px;flex-wrap:wrap' });
    var c = el('section', { class: 'sh-card', id: 'sh-card', 'aria-labelledby': 'sh-card-h' }, [
      el('p', { class: 'k', text: 'Shows & Markets' }), el('h2', { id: 'sh-card-h', text: 'Where to find us' }), list, foot]);
    var anchor = document.getElementById('new');
    if (anchor && anchor.parentNode) anchor.parentNode.insertBefore(c, anchor); else return;
    load().then(function (L) {
      list.textContent = ''; foot.textContent = '';
      if (!L.length) {
        list.replaceWith(el('p', { class: 'sh-empty', text: 'No upcoming shows posted yet. Our next markets and online shows will be listed here.' }));
        return;
      }
      L.slice(0, 3).forEach(function (s) {
        var d = d0(s.startDate);
        list.appendChild(el('li', {}, [el('span', { class: 'sh-date', 'aria-hidden': 'true' }, [el('small', { text: d.toLocaleDateString([], { month: 'short' }) }), el('b', { text: String(d.getDate()) })]),
          el('span', { class: 't' }, [el('b', { text: s.title }), el('span', { text: whenText(s).split(' \u00b7 ').slice(1).join(' \u00b7 ') + (s.place ? ' \u00b7 ' + s.place : (s.kind === 'online' ? ' \u00b7 Online' : '')) })]),
          el('button', { type: 'button', class: 'sh-btn small ghost', 'aria-label': 'Details for ' + s.title, onclick: function () { open(s.id); } }, ['Details'])]));
      });
      foot.appendChild(el('button', { type: 'button', class: 'sh-btn', onclick: function () { open(); } }, [L.length > 3 ? 'See all ' + L.length + ' and the calendar' : 'See the calendar']));
    }).catch(function (x) { list.replaceWith(el('p', { class: 'sh-empty', text: x.message })); });
  }
  function menuTile() {
    var bodyEl = document.getElementById('cm-body'), title = document.getElementById('cm-title');
    if (!bodyEl || !title || title.textContent !== 'Menu' || document.getElementById('sh-tile')) return;
    var t = el('button', { type: 'button', class: 'cm-tile', id: 'sh-tile', onclick: function () {
      var x = document.querySelector('#cm-panel .cm-x'); if (x) x.click();
      setTimeout(function () { open(); }, 330);
    } }, [el('span', { class: 'cm-tile-ic', 'aria-hidden': 'true', text: '\uD83D\uDCC5' }),
      el('span', { class: 'cm-tile-tx' }, [el('b', { text: 'Shows & Markets' }), el('small', { text: 'Where to find us next. Add dates to your calendar' })]),
      el('span', { class: 'cm-tile-go', 'aria-hidden': 'true', text: '\u203a' })]);
    var after = null;
    Array.prototype.forEach.call(bodyEl.querySelectorAll('.cm-tile'), function (x) { var b = x.querySelector('b'); if (b && /Whatnot|social|About/i.test(x.textContent)) after = after || x; });
    if (after) after.before(t); else bodyEl.appendChild(t);
  }
  function fromHash() { var m = /^#shows(?:-([a-f0-9]{6,32}))?$/.exec(location.hash); if (m) open(m[1]); }

  window.MMMShows = { open: open, close: close };
  frontCard();
  new MutationObserver(menuTile).observe(document.body, { childList: true, subtree: true });
  window.addEventListener('hashchange', fromHash);
  setTimeout(fromHash, 300);
})();
