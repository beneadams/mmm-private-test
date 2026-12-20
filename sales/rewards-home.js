/* MMM Sales: "Earn points" on the main page (index.html), rewards v1.
   Visitors: what points are and a Join free button. Members: their points and their own invite link
   (share / copy), with a link to the full points page in their account. No join button for members.
   Purchase points start when paying with the wallet opens; until then those lines say so. */
(function () {
  'use strict';
  var main = document.getElementById('shop');
  if (!main || document.getElementById('points')) return;
  var TOK = 'mmm-wallet-token';
  var API = (localStorage.getItem('mmm-wallet-api') || (location.hostname.endsWith('.pythonanywhere.com') || location.hostname === 'localhost' || location.hostname === '127.0.0.1' ? location.origin : '')).replace(/\/$/, '');
  var tok = ''; try { tok = localStorage.getItem(TOK) || ''; } catch (e) {}

  var css = document.createElement('style');
  css.textContent = [
    '#points{margin:18px 0}',
    '#points .pt-card{background:var(--card,#fff);border:1px solid var(--line,#e7def4);border-radius:20px;padding:16px;box-shadow:0 6px 18px rgba(119,89,196,.08)}',
    '#points h2{margin:0 0 4px}',
    '#points .sub{margin:0 0 10px}',
    '#points ul{list-style:none;margin:0;padding:0}',
    '#points li{display:flex;gap:10px;align-items:flex-start;padding:7px 0;border-top:1px solid var(--line,#f1ecfa);font-size:15px}',
    '#points li:first-child{border-top:0}',
    '#points li b.n{flex:0 0 52px;text-align:center;font-size:15px;color:var(--lav-ink,#4f3a9a);background:#f3eeff;border-radius:10px;padding:3px 0}',
    '#points li small{display:block;color:var(--muted,#6b6483);font-size:12.5px}',
    '#points .pt-fine{font-size:12px;color:var(--muted,#6b6483);margin:10px 0 0}',
    '#points .pt-me{display:flex;align-items:center;justify-content:space-between;gap:10px;background:#f6f1ff;border-radius:14px;padding:10px 12px;margin:0 0 10px}',
    '#points .pt-me b{font-size:24px;color:var(--lav-ink,#4f3a9a)}',
    '#points .pt-me code{font:800 16px ui-monospace,Menlo,monospace;color:var(--lav-ink,#4f3a9a)}',
    '#points .pt-row{display:flex;gap:8px;flex-wrap:wrap;margin-top:12px}',
    '#points .pt-row .btn{flex:1;min-width:130px;text-align:center}',
    '#points .pt-msg{font-size:13px;margin:6px 0 0;color:#2f7a55}',
    'body.mmm-member[data-pg=shop] #points,body.mmm-member[data-pg=items] #points{display:none!important}'
  ].join('\n');
  document.head.appendChild(css);

  var soon = ' <small>Starts when paying with your wallet opens.</small>';
  var sec = document.createElement('section');
  sec.id = 'points';
  sec.innerHTML = '<div class="pt-card"><h2>Earn points</h2><p class="sub">A thank-you for shopping with us and bringing friends.</p>' +
    '<div id="pt-me"></div>' +
    '<ul>' +
    '<li><b class="n">1</b><span>point for every $1 you spend from your wallet.' + soon + '</span></li>' +
    '<li><b class="n">5</b><span>points, one time, for each friend you refer. During beta, testers can refer 3 friends and earn them when a friend is accepted, with no purchase needed. After beta, once a friend\u2019s first purchase is delivered and reviewed. Joining alone doesn\u2019t count.</span></li>' +
    '<li><b class="n">100</b><span>points when we pick a product idea you suggested.</span></li>' +
    '<li><b class="n">100</b><span>points = $1 off an order.</span></li>' +
    '<li><b class="n">2\u00d7</b><span>Sellers we approve earn double points for purchases.</span></li>' +
    '</ul>' +
    '<p class="pt-fine">Points aren\u2019t money: they don\u2019t go into your wallet balance, can\u2019t be cashed out or refunded, and are taken back if the purchase that earned them is cancelled or refunded.</p>' +
    '<div class="pt-row" id="pt-act"></div><p class="pt-msg" id="pt-msg" aria-live="polite"></p></div>';
  var news = document.getElementById('news-btn');
  var before = document.getElementById('sections');
  if (before) main.insertBefore(sec, before); else if (news) news.after(sec); else main.appendChild(sec);

  var act = sec.querySelector('#pt-act');
  if (!tok) {
    act.innerHTML = '<a class="btn" href="wallet.html">Join free to get your invite code</a>';
    return;
  }
  act.innerHTML = '<a class="btn ghost" href="wallet.html#invite">My points &amp; invites</a>';
  fetch(API + '/api/rewards', { headers: { Authorization: 'Bearer ' + tok }, cache: 'no-store' }).then(function (r) { return r.ok ? r.json() : null; }).then(function (j) {
    if (!j) return;
    try { j.link = new URL('invite.html?ref=' + encodeURIComponent(j.code), location.href).href; } catch (e) {}
    var me = sec.querySelector('#pt-me');
    me.className = 'pt-me';
    var l = document.createElement('div'); l.innerHTML = '<small>Your points</small><br><b></b>';
    l.querySelector('b').textContent = String(j.points);
    var r = document.createElement('div'); r.style.textAlign = 'right'; r.innerHTML = '<small>Your code</small><br><code></code>';
    r.querySelector('code').textContent = j.code;
    me.appendChild(l); me.appendChild(r);
    var b = document.createElement('button');
    b.type = 'button'; b.className = 'btn';
    b.textContent = navigator.share ? 'Invite a friend' : 'Copy my invite link';
    var text = 'Come join me at Magic Mouse Memories! It\u2019s free, and my code ' + j.code + ' is already in the link: ';
    var msg = sec.querySelector('#pt-msg');
    b.addEventListener('click', async function () {
      if (navigator.share) { try { await navigator.share({ title: 'Magic Mouse Memories', text: text, url: j.link }); } catch (e) {} return; }
      try { await navigator.clipboard.writeText(text + j.link); msg.textContent = 'Invite link copied. Paste it in a text or post.'; } catch (e) { msg.textContent = 'Your link: ' + j.link; }
    });
    act.insertBefore(b, act.firstChild);
  }).catch(function () {});
})();
