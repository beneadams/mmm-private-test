/* Small brand-colored icons for social links: window.MMMSocial.icon(platform, size) returns an <svg>.
   platform is the key the server gives (instagram, tiktok, facebook, whatnot, youtube, pinterest, x,
   etsy, threads, whatsapp, snapchat, ...). Anything else gets a plain lavender globe.
   v2: more platforms, MMMSocial.list() for pick-a-platform buttons, MMMSocial.start(p) = the link's
   usual start (like https://wa.me/) so a seller only types the rest. */
(function () {
  'use strict';
  var NS = 'http://www.w3.org/2000/svg', n = 0;
  function mk(tag, attrs, parent) {
    var e = document.createElementNS(NS, tag);
    for (var k in attrs) e.setAttribute(k, attrs[k]);
    if (parent) parent.appendChild(e);
    return e;
  }
  function text(svg, t, color, size) {
    var e = mk('text', { x: '24', y: '24', 'text-anchor': 'middle', 'dominant-baseline': 'central', fill: color,
      'font-family': 'Arial Black,Arial,Helvetica,sans-serif', 'font-weight': '900', 'font-size': String(size || 22) }, svg);
    e.textContent = t;
  }
  var DRAW = {
    instagram: function (s) {
      var id = 'mmmig' + (++n), g = mk('linearGradient', { id: id, x1: '0', y1: '1', x2: '1', y2: '0' }, mk('defs', {}, s));
      [['0', '#feda75'], ['.3', '#fa7e1e'], ['.6', '#d62976'], ['1', '#4f5bd5']].forEach(function (c) { mk('stop', { offset: c[0], 'stop-color': c[1] }, g); });
      mk('rect', { width: '48', height: '48', rx: '12', fill: 'url(#' + id + ')' }, s);
      mk('rect', { x: '12', y: '12', width: '24', height: '24', rx: '7', fill: 'none', stroke: '#fff', 'stroke-width': '3' }, s);
      mk('circle', { cx: '24', cy: '24', r: '5.6', fill: 'none', stroke: '#fff', 'stroke-width': '3' }, s);
      mk('circle', { cx: '31.2', cy: '16.8', r: '1.8', fill: '#fff' }, s);
    },
    facebook: function (s) {
      mk('rect', { width: '48', height: '48', rx: '12', fill: '#1877F2' }, s);
      mk('path', { d: 'M26.5 40V26.2h4.6l.7-5.4h-5.3v-3.4c0-1.6.4-2.6 2.7-2.6h2.8V10a38 38 0 0 0-4.1-.2c-4.1 0-6.9 2.5-6.9 7.1v3.9h-4.6v5.4H21V40z', fill: '#fff' }, s);
    },
    tiktok: function (s) {
      mk('rect', { width: '48', height: '48', rx: '12', fill: '#111' }, s);
      var d = 'M27.5 10h4.6c.3 3.4 2.4 5.6 5.9 5.9v4.6c-2.2.1-4.1-.6-5.9-1.8v9.2c0 5.3-4 8.6-8.6 8.6a8.3 8.3 0 0 1-8.3-8.3c0-5 4.4-8.8 9.6-8v4.8c-2.5-.7-4.9 1-4.9 3.4a3.7 3.7 0 0 0 7.5.3z';
      mk('path', { d: d, fill: '#25F4EE', transform: 'translate(-1.4 -1.2)' }, s);
      mk('path', { d: d, fill: '#FE2C55', transform: 'translate(1.4 1.2)' }, s);
      mk('path', { d: d, fill: '#fff' }, s);
    },
    whatnot: function (s) {
      mk('rect', { width: '48', height: '48', rx: '12', fill: '#FFE14D' }, s);
      mk('path', { d: 'M9 15h6l3.6 12.5L22 15h4l3.4 12.5L33 15h6l-6.6 19h-5.1L24 22.6 20.7 34h-5.1z', fill: '#111' }, s);
    },
    youtube: function (s) {
      mk('rect', { width: '48', height: '48', rx: '12', fill: '#FF0000' }, s);
      mk('path', { d: 'M20 16.5v15l12.5-7.5z', fill: '#fff' }, s);
    },
    pinterest: function (s) { mk('rect', { width: '48', height: '48', rx: '12', fill: '#E60023' }, s); text(s, 'P', '#fff', 26); },
    x: function (s) {
      mk('rect', { width: '48', height: '48', rx: '12', fill: '#111' }, s);
      mk('path', { d: 'M13 13h6.5l5.4 7.4L31 13h3.6l-8 9.4L35.5 35H29l-5.9-8.1L16 35h-3.6l9-10.4z', fill: '#fff' }, s);
    },
    threads: function (s) { mk('rect', { width: '48', height: '48', rx: '12', fill: '#111' }, s); text(s, '@', '#fff', 26); },
    etsy: function (s) { mk('rect', { width: '48', height: '48', rx: '12', fill: '#F1641E' }, s); text(s, 'E', '#fff', 24); },
    whatsapp: function (s) {
      mk('rect', { width: '48', height: '48', rx: '12', fill: '#25D366' }, s);
      mk('path', { d: 'M24 11.5a12.4 12.4 0 0 0-10.7 18.7L11.6 36.5l6.5-1.7A12.4 12.4 0 1 0 24 11.5z', fill: 'none', stroke: '#fff', 'stroke-width': '2.6', 'stroke-linejoin': 'round' }, s);
      mk('path', { d: 'M19.6 18.2c.4-.4 1-.5 1.4 0l1.3 2.4c.2.4.1.9-.2 1.2l-.7.7c.7 1.6 2 2.9 3.7 3.7l.7-.7c.3-.3.8-.4 1.2-.2l2.4 1.3c.5.3.5 1 .1 1.4-1 1.1-2.3 1.5-3.6 1-3.3-1.2-5.6-3.5-6.8-6.8-.5-1.3-.1-2.7.5-4z', fill: '#fff' }, s);
    },
    messenger: function (s) {
      var id = 'mmmmsg' + (++n), g = mk('linearGradient', { id: id, x1: '0', y1: '1', x2: '1', y2: '0' }, mk('defs', {}, s));
      mk('stop', { offset: '0', 'stop-color': '#0099FF' }, g); mk('stop', { offset: '.6', 'stop-color': '#A033FF' }, g); mk('stop', { offset: '1', 'stop-color': '#FF5280' }, g);
      mk('rect', { width: '48', height: '48', rx: '12', fill: 'url(#' + id + ')' }, s);
      mk('path', { d: 'M24 11c-7.3 0-13 5.3-13 12.5 0 3.8 1.6 7.1 4.2 9.3V38l4.6-2.5c1.3.4 2.7.6 4.2.6 7.3 0 13-5.3 13-12.5S31.3 11 24 11z', fill: '#fff' }, s);
      mk('path', { d: 'M15.5 27.5l5.6-6 3 3 5.9-3.1-5.6 6-3-3z', fill: '#7a3cff' }, s);
    },
    snapchat: function (s) {
      mk('rect', { width: '48', height: '48', rx: '12', fill: '#FFFC00' }, s);
      mk('path', { d: 'M24 11c4.6 0 7.4 3.4 7.2 7.6l-.1 2.6c.8.3 1.8-.4 2.4 0 .7.5.2 1.3-.6 1.7-.9.4-2.2.7-2 1.6.6 2.5 2.9 4.4 4.9 5 .6.2.5 1-.2 1.3-.9.4-2.3.4-2.7.9-.3.5-.1 1.5-.8 1.6-1 .2-2.3-.4-3.9.2-1.4.5-2.4 2-4.2 2s-2.8-1.5-4.2-2c-1.6-.6-2.9 0-3.9-.2-.7-.1-.5-1.1-.8-1.6-.4-.5-1.8-.5-2.7-.9-.7-.3-.8-1.1-.2-1.3 2-.6 4.3-2.5 4.9-5 .2-.9-1.1-1.2-2-1.6-.8-.4-1.3-1.2-.6-1.7.6-.4 1.6.3 2.4 0l-.1-2.6C16.6 14.4 19.4 11 24 11z', fill: '#fff', stroke: '#111', 'stroke-width': '1.6', 'stroke-linejoin': 'round' }, s);
    },
    linkedin: function (s) {
      mk('rect', { width: '48', height: '48', rx: '12', fill: '#0A66C2' }, s);
      mk('rect', { x: '12', y: '19', width: '5.4', height: '17', fill: '#fff' }, s);
      mk('circle', { cx: '14.7', cy: '13.6', r: '3.2', fill: '#fff' }, s);
      mk('path', { d: 'M21.5 19h5.2v2.4c.8-1.5 2.7-2.8 5.3-2.8 5 0 5.9 3.2 5.9 7.4V36h-5.4v-8.6c0-2-.1-4.4-2.7-4.4-2.7 0-3 2.1-3 4.3V36h-5.3z', fill: '#fff' }, s);
    },
    discord: function (s) {
      mk('rect', { width: '48', height: '48', rx: '12', fill: '#5865F2' }, s);
      mk('path', { d: 'M33.6 15.4a22 22 0 0 0-5.4-1.7l-.7 1.4a20 20 0 0 0-7 0l-.7-1.4a22 22 0 0 0-5.4 1.7C11 20.6 10.1 25.6 10.5 30.5a22 22 0 0 0 6.6 3.3l1.4-2.3c-.8-.3-1.5-.7-2.2-1.1l.5-.4a15.6 15.6 0 0 0 14.4 0l.5.4c-.7.4-1.4.8-2.2 1.1l1.4 2.3a22 22 0 0 0 6.6-3.3c.5-5.7-.9-10.6-3.9-15.1z', fill: '#fff' }, s);
      mk('ellipse', { cx: '19.4', cy: '26', rx: '2.3', ry: '2.6', fill: '#5865F2' }, s);
      mk('ellipse', { cx: '28.6', cy: '26', rx: '2.3', ry: '2.6', fill: '#5865F2' }, s);
    },
    telegram: function (s) {
      mk('rect', { width: '48', height: '48', rx: '12', fill: '#229ED9' }, s);
      mk('path', { d: 'M11 23.4l23.6-9.1c1.1-.4 2 .3 1.7 1.9l-4 18.9c-.3 1.3-1.1 1.7-2.2 1l-6.1-4.5-2.9 2.8c-.3.3-.6.6-1.3.6l.4-6.2 11.3-10.2c.5-.4-.1-.7-.8-.3l-14 8.8-6-1.9c-1.3-.4-1.3-1.3.3-1.8z', fill: '#fff' }, s);
    },
    twitch: function (s) {
      mk('rect', { width: '48', height: '48', rx: '12', fill: '#9146FF' }, s);
      mk('path', { d: 'M15 11l-3 6v17h6v4h4l4-4h5l7-7V11zm21 15l-4 4h-6l-3.5 3.5V30H17V14h19z', fill: '#fff' }, s);
      mk('path', { d: 'M23 18h3v7h-3zm7 0h3v7h-3z', fill: '#fff' }, s);
    },
    reddit: function (s) {
      mk('rect', { width: '48', height: '48', rx: '12', fill: '#FF4500' }, s);
      mk('ellipse', { cx: '24', cy: '28', rx: '11', ry: '7.5', fill: '#fff' }, s);
      mk('circle', { cx: '34.5', cy: '22.5', r: '2.6', fill: '#fff' }, s); mk('circle', { cx: '13.5', cy: '22.5', r: '2.6', fill: '#fff' }, s);
      mk('circle', { cx: '30.5', cy: '13.5', r: '2.2', fill: '#fff' }, s);
      mk('path', { d: 'M24 20.5l1.8-7.2 4.7 1', fill: 'none', stroke: '#fff', 'stroke-width': '1.6' }, s);
      mk('circle', { cx: '20', cy: '27', r: '1.8', fill: '#FF4500' }, s); mk('circle', { cx: '28', cy: '27', r: '1.8', fill: '#FF4500' }, s);
      mk('path', { d: 'M20 31c2.4 1.6 5.6 1.6 8 0', fill: 'none', stroke: '#FF4500', 'stroke-width': '1.5', 'stroke-linecap': 'round' }, s);
    },
    linktree: function (s) {
      mk('rect', { width: '48', height: '48', rx: '12', fill: '#43E55E' }, s);
      mk('path', { d: 'M22.2 29h3.6v9h-3.6zM12 19.5h8.6l-6.1-5.8 2.5-2.6 4.3 4.4V9.5h3.6v6l4.3-4.4 2.5 2.6-6.1 5.8H36v3.6h-8.7l6.2 6-2.5 2.5L24 24.5l-7 7.1-2.5-2.5 6.2-6H12z', fill: '#111' }, s);
    },
    bluesky: function (s) {
      mk('rect', { width: '48', height: '48', rx: '12', fill: '#1185FE' }, s);
      mk('path', { d: 'M16.5 13.5c3 2.3 6.3 6.9 7.5 9.4 1.2-2.5 4.5-7.1 7.5-9.4 2.2-1.6 5.7-2.9 5.7 1.1 0 .8-.5 6.7-.7 7.6-.9 3.3-4.2 4.1-7.2 3.6 5.2.9 6.5 3.8 3.7 6.8-5.4 5.5-7.7-1.4-8.3-3.1L24 28.7l-.7 0.8c-.6 1.7-2.9 8.6-8.3 3.1-2.8-3-1.5-5.9 3.7-6.8-3 .5-6.3-.3-7.2-3.6-.2-.9-.7-6.8-.7-7.6 0-4 3.5-2.7 5.7-1.1z', fill: '#fff' }, s);
    },
    spotify: function (s) {
      mk('rect', { width: '48', height: '48', rx: '12', fill: '#1DB954' }, s);
      [['M13 19c7-2.3 15-1.8 22 1.8', '3.2'], ['M14.5 25c6-1.8 12.5-1.3 18.3 1.6', '2.7'], ['M16 30.5c5-1.3 10-1 14.6 1.2', '2.3']].forEach(function (a) {
        mk('path', { d: a[0], fill: 'none', stroke: '#111', 'stroke-width': a[1], 'stroke-linecap': 'round' }, s);
      });
    },
    amazon: function (s) {
      mk('rect', { width: '48', height: '48', rx: '12', fill: '#232F3E' }, s); text(s, 'a', '#fff', 28);
      mk('path', { d: 'M13 31c6.5 4 15.5 4 22 0', fill: 'none', stroke: '#FF9900', 'stroke-width': '2.6', 'stroke-linecap': 'round' }, s);
      mk('path', { d: 'M31.5 29.5l3.8 1.2-1 3.8', fill: 'none', stroke: '#FF9900', 'stroke-width': '2.2', 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }, s);
    },
    ebay: function (s) {
      mk('rect', { width: '48', height: '48', rx: '12', fill: '#fff', stroke: '#e5e5e5', 'stroke-width': '1' }, s);
      var t = mk('text', { x: '24', y: '25', 'text-anchor': 'middle', 'dominant-baseline': 'central', 'font-family': 'Arial,Helvetica,sans-serif', 'font-weight': '700', 'font-size': '17', 'letter-spacing': '-1' }, s);
      [['e', '#E53238'], ['b', '#0064D2'], ['a', '#F5AF02'], ['y', '#86B817']].forEach(function (c) { var ts = mk('tspan', { fill: c[1] }, t); ts.textContent = c[0]; });
    },
    poshmark: function (s) { mk('rect', { width: '48', height: '48', rx: '12', fill: '#7F0353' }, s); text(s, 'P', '#fff', 26); },
    mercari: function (s) { mk('rect', { width: '48', height: '48', rx: '12', fill: '#4DC9FF' }, s); text(s, 'm', '#fff', 28); },
    shopify: function (s) {
      mk('rect', { width: '48', height: '48', rx: '12', fill: '#95BF47' }, s);
      mk('path', { d: 'M15 17h18l-1.6 19H16.6z', fill: '#fff' }, s);
      mk('path', { d: 'M19.5 18v-2.5a4.5 4.5 0 0 1 9 0V18', fill: 'none', stroke: '#fff', 'stroke-width': '2.4' }, s);
      text(s, 'S', '#95BF47', 14); 
    },
    web: function (s) {
      var id = 'mmmweb' + (++n), g = mk('linearGradient', { id: id, x1: '0', y1: '0', x2: '1', y2: '1' }, mk('defs', {}, s));
      mk('stop', { offset: '0', 'stop-color': '#b394e8' }, g); mk('stop', { offset: '1', 'stop-color': '#e88fbf' }, g);
      mk('rect', { width: '48', height: '48', rx: '12', fill: 'url(#' + id + ')' }, s);
      mk('circle', { cx: '24', cy: '24', r: '11', fill: 'none', stroke: '#fff', 'stroke-width': '2.6' }, s);
      mk('ellipse', { cx: '24', cy: '24', rx: '4.6', ry: '11', fill: 'none', stroke: '#fff', 'stroke-width': '2.2' }, s);
      mk('path', { d: 'M13 24h22', stroke: '#fff', 'stroke-width': '2.2' }, s);
    }
  };
  /* [key, name, usual start of the link, host test]. Order = order of the pick-a-platform buttons. */
  var LIST = [
    ['facebook', 'Facebook', 'https://www.facebook.com/', /(^|\.)(facebook\.com|fb\.com|fb\.me)$/],
    ['instagram', 'Instagram', 'https://www.instagram.com/', /(^|\.)instagram\.com$/],
    ['tiktok', 'TikTok', 'https://www.tiktok.com/@', /(^|\.)tiktok\.com$/],
    ['whatnot', 'Whatnot', 'https://www.whatnot.com/user/', /(^|\.)whatnot\.com$/],
    ['whatsapp', 'WhatsApp', 'https://wa.me/', /(^|\.)(wa\.me|whatsapp\.com)$/],
    ['messenger', 'Messenger', 'https://m.me/', /(^|\.)(m\.me|messenger\.com)$/],
    ['youtube', 'YouTube', 'https://www.youtube.com/@', /(^|\.)(youtube\.com|youtu\.be)$/],
    ['pinterest', 'Pinterest', 'https://www.pinterest.com/', /(^|\.)pinterest\.[a-z.]+$|(^|\.)pin\.it$/],
    ['x', 'X', 'https://x.com/', /(^|\.)(x\.com|twitter\.com)$/],
    ['threads', 'Threads', 'https://www.threads.net/@', /(^|\.)threads\.(net|com)$/],
    ['snapchat', 'Snapchat', 'https://www.snapchat.com/add/', /(^|\.)snapchat\.com$/],
    ['bluesky', 'Bluesky', 'https://bsky.app/profile/', /(^|\.)bsky\.app$/],
    ['linkedin', 'LinkedIn', 'https://www.linkedin.com/in/', /(^|\.)linkedin\.com$/],
    ['discord', 'Discord', 'https://discord.gg/', /(^|\.)(discord\.gg|discord\.com)$/],
    ['telegram', 'Telegram', 'https://t.me/', /(^|\.)(t\.me|telegram\.me)$/],
    ['twitch', 'Twitch', 'https://www.twitch.tv/', /(^|\.)twitch\.tv$/],
    ['reddit', 'Reddit', 'https://www.reddit.com/user/', /(^|\.)reddit\.com$/],
    ['linktree', 'Linktree', 'https://linktr.ee/', /(^|\.)linktr\.ee$/],
    ['spotify', 'Spotify', 'https://open.spotify.com/', /(^|\.)spotify\.com$/],
    ['etsy', 'Etsy', 'https://www.etsy.com/shop/', /(^|\.)etsy\.com$/],
    ['amazon', 'Amazon', 'https://www.amazon.com/', /(^|\.)(amazon\.com|amzn\.to)$/],
    ['ebay', 'eBay', 'https://www.ebay.com/str/', /(^|\.)ebay\.com$/],
    ['poshmark', 'Poshmark', 'https://poshmark.com/closet/', /(^|\.)poshmark\.com$/],
    ['mercari', 'Mercari', 'https://www.mercari.com/u/', /(^|\.)mercari\.com$/],
    ['shopify', 'Shopify', 'https://', /(^|\.)myshopify\.com$/],
    ['web', 'Other website', 'https://', null]
  ];
  var NAMES = {}, START = {};
  LIST.forEach(function (r) { NAMES[r[0]] = r[1]; START[r[0]] = r[2]; });
  NAMES.web = 'Website';
  function key(p) { p = String(p || '').toLowerCase(); return p === 'twitter' ? 'x' : (DRAW[p] ? p : 'web'); }
  function icon(platform, size) {
    var s = mk('svg', { viewBox: '0 0 48 48', width: String(size || 34), height: String(size || 34), 'aria-hidden': 'true', focusable: 'false', class: 'mmm-sicon' });
    DRAW[key(platform)](s);
    return s;
  }
  function fromUrl(u) {
    var h = ''; try { h = new URL(u).hostname.replace(/^www\./, '').toLowerCase(); } catch (e) {}
    for (var i = 0; i < LIST.length; i++) if (LIST[i][3] && LIST[i][3].test(h)) return LIST[i][0];
    return 'web';
  }
  window.MMMSocial = { icon: icon, fromUrl: fromUrl, name: function (p) { return NAMES[key(p)] || 'Website'; },
    start: function (p) { return START[key(p)] || 'https://'; },
    list: function () { return LIST.map(function (r) { return { key: r[0], name: r[1], start: r[2] }; }); } };
})();
