/* FINAL layout only. Keep the original menu, links, handlers, and market data intact. */
(()=>{'use strict';const header=document.querySelector('main>header'),nav=header?.querySelector('.ws-nav'),root=document.documentElement;if(!header||!nav)return;
function size(){root.style.setProperty('--fp-top',`${Math.ceil(header.getBoundingClientRect().height)+12}px`)}
// Keep the disclosure control outside the navigation; fail open when storage is unavailable.
const menuToggle=document.getElementById('fpMenuToggle'),menuKey='candle.workspace.menu.v1';
if(menuToggle){
 let collapsed=false;try{collapsed=localStorage.getItem(menuKey)==='collapsed'}catch(e){}
 function applyMenu(next,persist=false){collapsed=!!next;if(collapsed){if(nav.contains(document.activeElement))menuToggle.focus({preventScroll:true});for(const g of nav.querySelectorAll('details[open]'))g.open=false;}nav.hidden=collapsed;root.dataset.fpMenu=collapsed?'collapsed':'expanded';menuToggle.setAttribute('aria-expanded',String(!collapsed));menuToggle.textContent=collapsed?'▾ ขยายเมนู':'▴ ย่อเมนู';if(persist)try{localStorage.setItem(menuKey,collapsed?'collapsed':'expanded')}catch(e){}size();}
 menuToggle.addEventListener('click',()=>applyMenu(!collapsed,true));applyMenu(collapsed);
}
if(typeof ResizeObserver==='function')new ResizeObserver(size).observe(header);window.addEventListener('resize',size);size();
if(!location.hash){for(const a of nav.querySelectorAll('a[aria-current]'))a.removeAttribute('aria-current');nav.querySelector('a[href="#unifiedDashboard"]')?.setAttribute('aria-current','location')}
// When a drawing is created or selected, open the library so edit/delete remain discoverable.
const list=document.getElementById('ctList'),library=document.getElementById('fpLibrary');if(list&&library){list.addEventListener('change',()=>{if(list.value)library.open=true});let count=list.options.length;new MutationObserver(()=>{const next=list.options.length;if(next>count&&list.value)library.open=true;count=next}).observe(list,{childList:true})}
})();
