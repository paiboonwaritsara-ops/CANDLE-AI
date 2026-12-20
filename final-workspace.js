/* FINAL layout only. Keep the original menu, links, handlers, and market data intact. */
(()=>{'use strict';const header=document.querySelector('main>header'),nav=header?.querySelector('.ws-nav'),root=document.documentElement;if(!header||!nav)return;
function size(){root.style.setProperty('--fp-top',`${Math.ceil(header.getBoundingClientRect().height)+12}px`)}
if(typeof ResizeObserver==='function')new ResizeObserver(size).observe(header);window.addEventListener('resize',size);size();
if(!location.hash){for(const a of nav.querySelectorAll('a[aria-current]'))a.removeAttribute('aria-current');nav.querySelector('a[href="#unifiedDashboard"]')?.setAttribute('aria-current','location')}
// When a drawing is created or selected, open the library so edit/delete remain discoverable.
const list=document.getElementById('ctList'),library=document.getElementById('fpLibrary');if(list&&library){list.addEventListener('change',()=>{if(list.value)library.open=true});let count=list.options.length;new MutationObserver(()=>{const next=list.options.length;if(next>count&&list.value)library.open=true;count=next}).observe(list,{childList:true})}
})();
