/* UI only: grouped navigation and reversible chart focus, no network or storage. */
(()=>{'use strict';const $=id=>document.getElementById(id),nav=document.querySelector('.ws-nav'),header=document.querySelector('main>header'),layout=document.querySelector('.layout'),gold=$('goldDashboard'),chart=$('chart'),chartButton=$('wsChartFocus'),goldButton=$('wsGoldFocus');if(!nav||!header||!layout||!gold||!chartButton||!goldButton||!chart)return;
const groups=[...nav.querySelectorAll('.ws-group')],anchors=[...nav.querySelectorAll('a[href^="#"]')];
function closeMenus(except){for(const g of groups)if(g!==except)g.open=false;}
for(const g of groups)g.querySelector('summary').addEventListener('click',()=>{if(!g.open)closeMenus(g);});
function active(hash){for(const a of anchors){if(a.hash===hash)a.setAttribute('aria-current','location');else a.removeAttribute('aria-current');}}
const chartSection=$('chartSection'),movable=[...chartSection.querySelectorAll(':scope > .cap-actions,:scope > .bridge-panel')].map(node=>{const mark=document.createComment('workspace original position');node.before(mark);return {node,mark};});
function focusChart(on,scroll=false){for(const {node,mark} of movable){if(on)chartSection.append(node);else mark.after(node);}layout.classList.toggle('ws-chart-focus',on);chartButton.setAttribute('aria-pressed',String(on));chartButton.textContent=on?'↙ คืนพื้นที่กราฟ':'⛶ ขยายพื้นที่กราฟ';if(scroll)chartSection.scrollIntoView({block:'start'});}
function focusGold(on){gold.classList.toggle('ws-gold-focus',on);goldButton.setAttribute('aria-pressed',String(on));goldButton.textContent=on?'↙ คืนกราฟทอง':'⛶ ขยายกราฟทอง';}
function revealTarget(hash){const target=$(hash.slice(1));if(!target)return;if(layout.classList.contains('ws-chart-focus')&&layout.contains(target)&&!$('chartSection').contains(target))focusChart(false);if(gold.classList.contains('ws-gold-focus')&&target.closest('.gd-prob'))focusGold(false);}
chartButton.addEventListener('click',()=>focusChart(!layout.classList.contains('ws-chart-focus'),true));goldButton.addEventListener('click',()=>focusGold(!gold.classList.contains('ws-gold-focus')));
nav.addEventListener('click',e=>{const a=e.target.closest('a[href^="#"]');if(!a)return;revealTarget(a.hash);active(a.hash);closeMenus();});
document.addEventListener('click',e=>{if(!nav.contains(e.target))closeMenus();const a=e.target.closest('a[href^="#"]');if(a)revealTarget(a.hash);},true);
window.addEventListener('hashchange',()=>{revealTarget(location.hash);active(location.hash);});
document.addEventListener('keydown',e=>{if(e.key==='Escape'){const opened=groups.find(g=>g.open);if(opened){closeMenus();opened.querySelector('summary').focus();return;}if(layout.classList.contains('ws-chart-focus')){focusChart(false);chartButton.focus({preventScroll:true});}if(gold.classList.contains('ws-gold-focus')){focusGold(false);goldButton.focus({preventScroll:true});}}else if(e.key.toLowerCase()==='f'&&!e.ctrlKey&&!e.metaKey&&!e.altKey&&(e.target===chart||e.target===chartButton)){e.preventDefault();focusChart(!layout.classList.contains('ws-chart-focus'));}});
function adjust(){const sticky=getComputedStyle(header).position==='sticky';document.documentElement.style.scrollPaddingTop=(sticky?Math.ceil(header.getBoundingClientRect().height)+12:16)+'px';}
$('liveClose')?.addEventListener('click',()=>{const g=$('liveNav')?.closest('.ws-group');if(g&&!g.open)g.querySelector('summary').focus({preventScroll:true});});
if(window.ResizeObserver)new ResizeObserver(adjust).observe(header);window.addEventListener('resize',adjust);adjust();active(location.hash||'#goldDashboard');revealTarget(location.hash);
})();
