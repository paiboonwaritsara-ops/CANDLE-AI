/* UI-01: presentation-only workspace routing. No market, storage or strategy writes. */
(function(){'use strict';
function init(){
const groups={
 home:{label:'หน้าแรก',ids:'unifiedDashboard'},
 market:{label:'วิเคราะห์ตลาด',ids:'goldDashboard stockLab tvLiveSection visionSection captureSection data chartSection patternSection forecast signalSection srSection integratedSection riskSection technicalIndicators'},
 chart:{label:'กราฟ & วิเคราะห์',ids:'data chartSection patternSection forecast signalSection probSection srSection technicalIndicators systemStatus integratedSection riskSection'},
 trade:{label:'ซ้อมซื้อขาย',ids:'unifiedDashboard paperSection'},
 ml:{label:'ห้องทดลอง ML',ids:'mlSection backtest probSection calSection adaptiveSection autoLearnSection experienceSection experienceTrainSection learningEvalSection mlAlertsSection safeSelectionSection modelSection'},
 strategy:{label:'การแข่งขันสูตร',ids:'sfSection awSection smSection shSection rgSection rcSection rdSection raSection sqSection rqSection rccSection rpdSection srmSection slmSection sRankSection ccSection saSection'},
 stats:{label:'สถิติ / ประวัติ',ids:'stSection statsSection'},
 news:{label:'ข่าว / ปฏิทิน',ids:'ecoSection newsSection'},
 settings:{label:'ตั้งค่า / สำรอง',ids:'betaSection backupSection guide'},
 all:{label:'ทุกระบบ',ids:''}
};
const main=document.querySelector('main'), nav=document.getElementById('uiWorkspaceNav');if(!main||!nav)return;
const layout=main.querySelector(':scope > .layout'), columns=layout?Array.from(layout.children):[];
const parts=[...main.querySelectorAll(':scope > section'),...main.querySelectorAll(':scope > .layout > * > section'),...main.querySelectorAll(':scope > .layout > .center > .bottom-grid > section')];
const keys=new Map();
for(const part of parts){let id=part.id;const eyebrow=part.querySelector(':scope > .eyebrow');if(!id&&eyebrow&&eyebrow.textContent.trim()==='TECHNICAL INDICATORS')id='technicalIndicators';
if(!id&&eyebrow&&eyebrow.textContent.trim()==='SYSTEM STATUS')id='systemStatus';
if(id){const matching=Object.entries(groups).filter(([,g])=>g.ids.split(' ').includes(id)).map(([k])=>k);keys.set(part,matching.length?matching:['all']);}else if(part.classList.contains('quicklinks'))keys.set(part,['market','chart']);else keys.set(part,['market']);}
const header=nav.closest('header'), controls=document.getElementById('uiWorkspaceControls'), modeButton=document.getElementById('uiWorkspaceMode'), collapseButton=document.getElementById('uiWorkspaceCollapse');
const buttons=Array.from(nav.querySelectorAll('button[data-workspace]'));const status=document.getElementById('uiWorkspaceStatus');
let active='all';let resizeId=0;
// UI-05: filter the original ML panels in place, without replacing inputs or invoking training.
const lab=main.querySelector(':scope > .uiw-lab'), labTabs=lab?Array.from(lab.querySelectorAll('button[data-ml-view]')):[], labNote=lab?.querySelector('.uiw-lab-note');
const mlViews={
 train:{ids:'mlSection probSection adaptiveSection',note:'ฝึกและเปรียบเทียบโมเดลจากข้อมูลกราฟ · ผลทดลองไม่ใช่สัญญาณซื้อขาย'},
 collect:{ids:'autoLearnSection experienceSection',note:'ควบคุมการสะสมอัตโนมัติและตรวจคลังประสบการณ์เดิม'},
 quality:{ids:'experienceTrainSection mlAlertsSection',note:'ตรวจความพร้อม ความครบถ้วน Data Drift และฝึกจากประสบการณ์จริง'},
 validate:{ids:'backtest calSection learningEvalSection',note:'ทดสอบย้อนหลัง สอบเทียบ และประเมินผลบนข้อมูลตามเกณฑ์เดิม'},
 models:{ids:'safeSelectionSection modelSection',note:'ตรวจผู้สมัครและจัดการคลังโมเดลทดลอง · ไม่เปลี่ยนสูตรหลักอัตโนมัติ'},
 all:{ids:groups.ml.ids,note:'แสดงกล่อง ML เดิมทั้งหมด · การสลับหมวดไม่ได้หยุดการเรียนรู้ที่กำลังทำงาน'}
};
let mlView='train';
function revealMl(target){if(!target||mlView==='all')return;for(const [part,ks] of keys){if(ks.includes('ml')&&(part===target||part.contains(target))){if(mlViews[mlView].ids.split(' ').includes(part.id))return;const entry=Object.entries(mlViews).find(([name,v])=>name!=='all'&&v.ids.split(' ').includes(part.id));if(entry)mlView=entry[0];return;}}}
if(lab)lab.addEventListener('click',e=>{const b=e.target.closest('button[data-ml-view]');if(!b||!Object.hasOwn(mlViews,b.dataset.mlView)||active!=='ml')return;mlView=b.dataset.mlView;select('ml');clearHash();lab.scrollIntoView({block:'start'});});

// UI-03: collapse only presentation of the chart source panel. Never change its controls or values.
const source=document.getElementById('data'),sourceToggle=document.getElementById('uiwSourceToggle'),sourceJump=document.getElementById('uiwSourceJump');
let sourceOpen=false;
function chartResize(){cancelAnimationFrame(resizeId);resizeId=requestAnimationFrame(()=>window.dispatchEvent(new Event('resize')));}
function setSource(open){sourceOpen=Boolean(open);main.dataset.uiwSourceOpen=String(sourceOpen);if(sourceToggle){sourceToggle.setAttribute('aria-expanded',String(sourceOpen));sourceToggle.textContent=sourceOpen?'▾ ย่อแหล่งข้อมูลและการตั้งค่ากราฟ':'▸ เปิดแหล่งข้อมูลและการตั้งค่ากราฟ';}if(sourceJump)sourceJump.setAttribute('aria-expanded',String(sourceOpen));chartResize();}
if(sourceToggle)sourceToggle.addEventListener('click',()=>setSource(!sourceOpen));
if(sourceJump)sourceJump.addEventListener('click',()=>{setSource(true);if(sourceToggle){sourceToggle.focus({preventScroll:true});sourceToggle.scrollIntoView({block:'center'});}});
setSource(false);
function revealSource(target){if(source&&target&&(source===target||source.contains(target)))setSource(true);}

// UI-08: keep navigation usable even if history is restricted by an embedded browser.
function clearHash(){if(!location.hash)return;try{history.replaceState(history.state,'',location.href.split('#')[0]);}catch{/* workspace selection still succeeds */}}
let navFrame=0;
function revealActiveTab(){cancelAnimationFrame(navFrame);navFrame=requestAnimationFrame(()=>{const b=buttons.find(x=>x.dataset.workspace===active),strip=nav.querySelector('.uiw-tabs');if(!b||!strip||!b.getClientRects().length)return;const r=b.getBoundingClientRect(),t=strip.getBoundingClientRect();if(strip.scrollWidth>strip.clientWidth){if(r.left<t.left)strip.scrollLeft+=r.left-t.left-4;else if(r.right>t.right)strip.scrollLeft+=r.right-t.right+4;}if(nav.scrollHeight>nav.clientHeight){const n=nav.getBoundingClientRect();if(r.top<n.top)nav.scrollTop+=r.top-n.top-4;else if(r.bottom>n.bottom)nav.scrollTop+=r.bottom-n.bottom+4;}});}
function targetFor(hash){if(!hash||hash==='#')return null;try{return document.getElementById(decodeURIComponent(hash.slice(1)));}catch{return null;}}
function groupFor(target){if(!target)return null;const chart=document.getElementById('chartSection');if(chart&&(target===chart||(chart.contains(target)&&!['market','chart','all'].includes(active))))return 'chart';for(const [part,ks] of keys){if(part===target||part.contains(target)){if(active==='all'||ks.includes(active))return active;if(part.id==='probSection')return 'ml';return ks[0];}}return null;}
function select(key){if(!Object.hasOwn(groups,key))return;active=key;main.dataset.uiWorkspace=key;
 if(lab)lab.hidden=key!=='ml';
 for(const b of labTabs)b.setAttribute('aria-pressed',String(b.dataset.mlView===mlView));
 if(labNote)labNote.textContent=mlViews[mlView].note;
 for(const [part,ks] of keys)part.classList.toggle('uiw-off',key!=='all'&&(!ks.includes(key)||(key==='ml'&&!mlViews[mlView].ids.split(' ').includes(part.id))));
 for(const col of columns){const visible=parts.some(p=>col.contains(p)&&!p.classList.contains('uiw-off'));col.classList.toggle('uiw-off',!visible);}
 if(layout)layout.classList.toggle('uiw-off',columns.every(c=>c.classList.contains('uiw-off')));
 for(const grid of main.querySelectorAll('.layout .bottom-grid'))grid.classList.toggle('uiw-off',Array.from(grid.children).every(p=>p.classList.contains('uiw-off')));
 for(const b of buttons)b.setAttribute('aria-pressed',String(b.dataset.workspace===key));
 revealActiveTab();
 if(status)status.textContent='พื้นที่ทำงาน: '+groups[key].label+' · การสลับหมวดไม่เปลี่ยนการตั้งค่า';
 // Canvas may have resized to zero while off-screen; request existing resize handlers when shown.
 cancelAnimationFrame(resizeId);resizeId=requestAnimationFrame(()=>window.dispatchEvent(new Event('resize')));
}
function fromHash(){const t=targetFor(location.hash);if(!t)return;const k=groupFor(t);if(k==='ml'){revealMl(t);select(k);}else if(k&&k!==active)select(k);revealSource(t);}
nav.addEventListener('click',e=>{const b=e.target.closest('button[data-workspace]');if(!b)return;select(b.dataset.workspace);clearHash();if(b.dataset.workspace==='chart'){const a=document.getElementById('liveAnalysisNav');if(a)a.click();else window.scrollTo(0,0);}else window.scrollTo(0,0);});
// Existing links retain their own handlers and default anchor behavior.
document.addEventListener('click',e=>{const a=e.target.closest&&e.target.closest('a[href^="#"]');if(!a)return;const t=targetFor(a.getAttribute('href'));const k=groupFor(t);if(k==='ml'){revealMl(t);select(k);}else if(k&&k!==active)select(k);revealSource(t);},true);
window.addEventListener('hashchange',()=>{fromHash();const t=targetFor(location.hash);if(t)requestAnimationFrame(()=>t.scrollIntoView({block:'start'}));});
// Existing deep links should work on a fresh load, even into a different group.
const initial=targetFor(location.hash);select('home');if(initial){fromHash();requestAnimationFrame(()=>initial.scrollIntoView({block:'start'}));}
// UI-06: annotate existing scroll wrappers in place (no table or control replacement).
for(const table of main.querySelectorAll('table')){
 const wrap=table.parentElement;
 if(wrap?.tagName==='DIV' && (wrap.children.length===1 || wrap.style.overflowX==='auto' || /(?:scroll|table-wrap|mltable|bk-table|adv-table)/.test(wrap.className))){
  wrap.classList.add('uiw-table-scroll');
  if(!wrap.hasAttribute('tabindex'))wrap.tabIndex=0;
  if(!wrap.hasAttribute('aria-label'))wrap.setAttribute('aria-label','ตารางข้อมูล เลื่อนซ้ายขวาได้');
 }else table.classList.add('uiw-table-direct');
}
nav.hidden=false;
if(header&&controls&&modeButton&&collapseButton){
 let mode='workspace',collapsed=false;
 const wide=window.matchMedia('(min-width:900px) and (min-height:520px)');
 let geometryFrame=0, resizeFrame=0;
 function geometry(){
  geometryFrame=0;
  if(main.dataset.uiwSidebar!=='true')return;
  const h=header.getBoundingClientRect();
  main.style.setProperty('--uiw-sidebar-left',Math.max(8,h.left)+'px');
  main.style.setProperty('--uiw-sidebar-top',Math.max(8,h.bottom+10)+'px');
 }
 function queueGeometry(){if(!geometryFrame)geometryFrame=requestAnimationFrame(geometry);}
 function syncSidebar(){main.dataset.uiwSidebar=String(wide.matches&&!collapsed);queueGeometry();}
 function layoutChanged(){syncSidebar();revealActiveTab();cancelAnimationFrame(resizeFrame);resizeFrame=requestAnimationFrame(()=>window.dispatchEvent(new Event('resize')));}
 window.addEventListener('scroll',queueGeometry,{passive:true});
 window.addEventListener('resize',queueGeometry);
 if(wide.addEventListener)wide.addEventListener('change',layoutChanged);else wide.addListener(layoutChanged);
 if(typeof ResizeObserver==='function')new ResizeObserver(queueGeometry).observe(header);

 function paint(){const legacy=document.getElementById('fpMainNav');if(legacy)legacy.hidden=mode!=='legacy'||collapsed;header.dataset.uiwMenu=mode;header.dataset.uiwCollapsed=String(collapsed);modeButton.textContent=mode==='workspace'?'เมนูเดิม':'เมนูใหม่';modeButton.setAttribute('aria-pressed',String(mode==='legacy'));collapseButton.textContent=collapsed?'▾ ขยายเมนู':'▴ ย่อเมนู';collapseButton.setAttribute('aria-expanded',String(!collapsed));layoutChanged();}
 modeButton.addEventListener('click',()=>{mode=mode==='workspace'?'legacy':'workspace';collapsed=false;paint();});
 collapseButton.addEventListener('click',()=>{collapsed=!collapsed;paint();});
 controls.hidden=false;paint();
}

}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init,{once:true});else init();
})();
