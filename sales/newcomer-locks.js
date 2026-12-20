/* MMM Sales newcomer-locks v1: for visitors who haven't joined (and Seller admin's Newcomer view), the
   home page lists every members-only feature as a locked bar, in the same style as the locked
   Preorders / Ready to buy / Closet finds bars, and the working "Earn points" card is hidden (points
   show as one of the locked bars instead). Tapping a locked bar opens the same Join free panel as the
   other locked bars (community.js handles taps on #sections [data-cat] for visitors).
   Members see nothing new: everything here is shown only while body has the mmm-guest class. */
(function () {
  'use strict';
  var css = '' +
    'body:not(.mmm-guest) #nl-more{display:none!important}' +
    'body.mmm-guest #points{display:none!important}' +
    '#nl-more{margin-top:18px}' +
    '#nl-more h3{margin:0 0 4px;font-size:19px}' +
    '#nl-more .nl-lead{margin:0 0 10px;color:var(--muted,#6b6483);font-size:14.5px}' +
    '#nl-more .sbar{padding:10px 14px;gap:12px}' +
    '#nl-more .sbar .b-ic{width:40px;height:40px;font-size:20px;border-radius:12px}' +
    '#nl-more .sbar b{font-size:16.5px}' +
    '#nl-more .nl-sub{display:block;font-size:13.5px;color:#5a5373;line-height:1.3;margin-top:1px}' +
    '#nl-more .bars{gap:8px}';
  var LOCKS = [
    ['\uD83D\uDD0E', 'All items and search', 'Every item with photos and prices, by category'],
    ['\uD83D\uDCE3', 'News and new arrivals', 'Announcements, drops and what\u2019s just been added'],
    ['\uD83D\uDD14', 'New-item alerts', 'An alert on your phone for each new item'],
    ['\uD83D\uDCAC', 'Comments and questions', 'Ask about any item and see the shop\u2019s replies'],
    ['\u2665\uFE0F', 'Heart what\u2019s coming', 'Heart and comment on upcoming items and plans'],
    ['\uD83D\uDDF3\uFE0F', 'Vote on what\u2019s next', 'Help pick what we make next'],
    ['\uD83D\uDCA1', 'Send ideas and questions', 'Privately, straight to us'],
    ['\uD83E\uDDF5', 'Custom orders', 'Your colors, a name, a different size'],
    ['\uD83C\uDF81', 'Giveaways', 'Free to enter'],
    ['\u2B50', 'Points and your invite code', 'Earn points toward money off your orders'],
    ['\uD83D\uDC5B', 'Your wallet', 'Buy, preorder and pick up at markets. Paying opens soon']
  ];
  var BG = ['b-pre', 'b-shop', 'b-closet'];
  function build() {
    if (document.getElementById('nl-more')) return;
    var secs = document.getElementById('sections'); if (!secs) return;
    var st = document.createElement('style'); st.id = 'nl-style'; st.textContent = css; document.head.appendChild(st);
    var box = document.createElement('div'); box.id = 'nl-more';
    var h = document.createElement('h3'); h.textContent = 'Members also get'; box.appendChild(h);
    var p = document.createElement('p'); p.className = 'nl-lead'; p.textContent = 'Join free to unlock all of these.'; box.appendChild(p);
    var bars = document.createElement('div'); bars.className = 'bars';
    LOCKS.forEach(function (l, i) {
      var b = document.createElement('button');
      b.type = 'button'; b.className = 'sbar nl-lock ' + BG[i % 3]; b.setAttribute('data-cat', 'members-only');
      b.setAttribute('aria-label', l[1] + ': members only. Join free to unlock');
      b.innerHTML = '<span class="b-ic" aria-hidden="true"></span><span class="b-tx"><b></b><span class="nl-sub"></span></span><span class="b-go" aria-hidden="true">&rsaquo;</span>';
      b.querySelector('.b-ic').textContent = l[0];
      b.querySelector('b').textContent = l[1];
      b.querySelector('.nl-sub').textContent = l[2];
      bars.appendChild(b);
    });
    box.appendChild(bars);
    secs.appendChild(box);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', build); else build();
})();
