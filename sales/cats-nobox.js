/* cats-nobox v2 (LIVE): smaller cats at the top of the welcome area, then "Welcome to" / "Magic Mouse Memories". */
(function(){function go(){var w=document.querySelector('.welcome');if(!w||w.querySelector('.mmm-cats-open'))return;
var d=document.createElement('div');d.className='mmm-cats-open';
d.innerHTML='<img src="catsopen/three-cats.webp?v=1" alt="Aegon, Kloie and Loki">';
var h=w.querySelector('h2');w.insertBefore(d,h||w.firstChild);
if(h&&/Magic Mouse Memories/.test(h.textContent)){h.classList.add('mmm-wtitle');
h.innerHTML='<span class="w-to">Welcome to</span><span class="w-brand">Magic Mouse Memories</span>'}}
if(document.readyState!='loading')go();else document.addEventListener('DOMContentLoaded',go)})();
