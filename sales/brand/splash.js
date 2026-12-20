/* mmm-splash v13 (splash-sky v1: on the first open the stars twinkle for at least 1.1 s before the page comes in; reduced motion: no wait)
   mmm-splash v11 (logo-load v1 + noflash v1): one plain, still loading screen: the round Magic Mouse Memories logo
   (stars, Aegon, Chloe and Loki asleep). No moving parts, no caption, no intro show.
   It shows only on the first open of a visit, leaves as soon as the page has loaded (6 s at the very most),
   and never comes back on a reload in the same visit (so the app-update reload can't show it twice).
   noflash v1: on every other open the page used to show its bare, unfinished layout (plain title, Earn points,
   Our vision...) for about a second while the page's scripts arrived, then jump to the finished page. Now the
   page stays on its plain background until its scripts have run (DOMContentLoaded, 3 s at the very most) and
   then fades in once, already finished. The loading screen itself is never hidden by this.
   The functions other scripts call (mmmSplashDone/Ready/Hold/Stills, mmmIntroFinish) stay as harmless no-ops. */
(function(){var d=document.documentElement,K='mmm-load-seen',seen=false;
try{seen=!!sessionStorage.getItem(K);sessionStorage.setItem(K,'1')}catch(e){}
/* noflash v1 */
var pv=document.createElement('style');pv.id='mmm-noflash-css';
pv.textContent='html.mmm-prep body>*:not(#mmm-splash){visibility:hidden!important}'+
 'html.mmm-show body>*:not(#mmm-splash){animation:mmmShowIn .14s ease-out}'+
 '@keyframes mmmShowIn{from{opacity:0}to{opacity:1}}'+
 '@media (prefers-reduced-motion:reduce){html.mmm-show body>*{animation:none!important}}';
(document.head||d).appendChild(pv);d.classList.add('mmm-prep');
var shown=false;function show(){if(shown)return;shown=true;d.classList.remove('mmm-prep');d.classList.add('mmm-show');setTimeout(function(){d.classList.remove('mmm-show')},400)}
window.mmmShowPage=show;
/* wait for the welcome picture too (it is usually already on the phone), so the page doesn't jump when it lands; 0.8 s at most */
function ready(){var im=[].filter.call(document.querySelectorAll('.welcome img'),function(i){return !i.complete});
 if(!im.length)return requestAnimationFrame(show);var n=im.length,go=function(){if(--n<=0)requestAnimationFrame(show)};
 im.forEach(function(i){i.addEventListener('load',go);i.addEventListener('error',go)});setTimeout(show,800)}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',ready);else show();
setTimeout(show,3000);
addEventListener('pageshow',function(e){if(e.persisted)show()});
if(seen){d.classList.add('mmm-load-skip');var st=document.createElement('style');st.textContent='#mmm-splash{display:none!important}';(document.head||d).appendChild(st)}
var t0=Date.now(),still=false;try{still=matchMedia('(prefers-reduced-motion: reduce)').matches}catch(e){}
var gone=false;function rm(){if(gone)return;var w=seen||still?0:1100-(Date.now()-t0);if(w>0){setTimeout(rm,w);return}var s=document.getElementById('mmm-splash');if(!s){if(document.readyState!=='loading')gone=true;return}
 gone=true;s.classList.add('out');setTimeout(function(){if(s.parentNode)s.parentNode.removeChild(s)},420)}
window.mmmSplashDone=rm;window.mmmSplashReady=function(){};window.mmmSplashHold=function(){return false};
window.mmmSplashStills=function(){};window.mmmIntroFinish=function(){};
if(seen){if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',rm);else rm();return}
if(document.readyState==='complete')rm();else addEventListener('load',rm);
setTimeout(rm,6000)})();
