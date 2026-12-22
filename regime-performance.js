/* RPD-v1: read-only frozen competition archive; no pooled scores or activation. */
(function(root){'use strict';
const VERSION='0.2.27',METHOD='RPD-v1';
const rcc=root.CandleRDCompetition||(typeof module!=='undefined'?require('./rd-competition.js'):null);
const bucket={up:'ขาขึ้น',down:'ขาลง',flat:'ออกข้าง',high:'ผันผวนสูง',normal:'ผันผวนปกติ',low:'ผันผวนต่ำ'};
const scopeOf=s=>JSON.stringify([s.key,s.axis,s.bucket]);
function summarize(raw,filter='all'){
 const sessions=rcc.read(raw),groups=new Map();
 for(const s of sessions){const t=s.strategy,id=scopeOf(t);if(!groups.has(id))groups.set(id,{id,key:JSON.parse(t.key),axis:t.axis,bucket:t.bucket,rounds:0,frozen:0,active:0,legacy:0});const g=groups.get(id);g.rounds++;g[s.snapshot?'frozen':s.status==='active'?'active':'legacy']++;}
 if(filter!=='all'&&!groups.has(filter))throw Error('ไม่พบกลุ่มที่เลือก');
 const selected=sessions.filter(s=>filter==='all'||scopeOf(s.strategy)===filter);
 const counts={rounds:selected.length,frozen:0,active:0,legacy:0};
 const rounds=selected.map(s=>{const t=s.strategy,state=s.snapshot?'frozen':s.status==='active'?'active':'legacy';counts[state]++;const r=s.snapshot?.report,q=r?.qualification,m=r?.status==='integrity'?null:q?.utility;
 return {id:s.id,scope:scopeOf(t),key:JSON.parse(t.key),axis:t.axis,bucket:t.bucket,strategyId:t.id,strategyName:t.name,recipeId:t.recipeId,startedAt:s.startedAt,endedAt:s.endedAt,status:s.status,state,reviewStatus:r?.status??null,resolved:q?.resolved??null,main:m?.main??null,trial:m?.trial??null,delta:m?.delta??null,warning:r?.health?.warning??null};}).sort((a,b)=>(b.endedAt??b.startedAt)-(a.endedAt??a.startedAt)||a.id.localeCompare(b.id));
 return {method:METHOD,version:VERSION,filter,groups:[...groups.values()].sort((a,b)=>a.id.localeCompare(b.id)),counts,rounds,approvalAllowed:false};
}
const api={summarize,VERSION};root.CandleRegimePerformance=api;if(typeof module!=='undefined')module.exports=api;if(typeof document==='undefined')return;
const $=id=>document.getElementById(id);if(!$('rpdSection'))return;
const fmt=v=>v==null?'—':typeof v==='number'?v.toFixed(1):String(v),date=v=>v==null?'—':new Date(v).toLocaleString('th-TH');
const stateLabel={frozen:'ผลตรึง',active:'กำลังแข่งขัน',legacy:'รอบเก่าไม่มีผลตรึง'},statusLabel={withdrawn:'ถอนแล้ว',reviewed:'ส่งตรวจแล้ว',active:'กำลังแข่งขัน'},reviewLabel={review:'เข้าเกณฑ์ส่งตรวจ',watch:'เฝ้าระวัง',integrity:'ข้อมูลไม่สอดคล้อง',insufficient:'ข้อมูลไม่พอ','not-qualified':'ไม่เข้าเกณฑ์'};
const groupLabel=g=>`${g.key.slice(0,3).join(' / ')} • ${g.key[3]} ms / ${g.key[4]} แท่ง ±${g.key[5]}% • ${bucket[g.bucket]} (${g.axis==='trend'?'แนวโน้ม':'ความผันผวน'})`;
function table(rows){const frag=document.createDocumentFragment();for(const row of rows){const tr=document.createElement('tr');for(const v of row){const td=document.createElement('td');td.textContent=v;tr.append(td);}frag.append(tr);}$('rpdRows').replaceChildren(frag);}
let current=null;
function render(){current=null;$('rpdExport').disabled=true;$('rpdCounts').textContent='';table([]);try{const raw=localStorage.getItem(rcc.STORE),all=summarize(raw),sel=$('rpdScope'),old=sel.value,options=[['all','ทุกกลุ่ม (แสดงแยกแต่ละรอบ)'],...all.groups.map(g=>[g.id,`${groupLabel(g)} · ${g.frozen}/${g.rounds} ผลตรึง`])];sel.replaceChildren();for(const [value,label] of options){const o=document.createElement('option');o.value=value;o.textContent=label;sel.append(o);}sel.value=options.some(x=>x[0]===old)?old:'all';const v=summarize(raw,sel.value),c=v.counts;current=v;$('rpdCounts').textContent=`${c.rounds} รอบ • ผลตรึง ${c.frozen} • กำลังแข่งขัน ${c.active} • รอบเก่าไม่มีผลตรึง ${c.legacy}`;$('rpdStatus').textContent=!c.rounds?'ยังไม่มีการแข่งขัน RD • เริ่มจากห้องแข่งขันเมื่อผ่านเกณฑ์ RQ-v1':!c.frozen?'ยังไม่มีผลตรึง • ไม่สร้างคะแนนจากรอบที่ยังไม่ปิดหรือรอบเก่า':'แสดงคะแนนจากผลตรึงเท่านั้น • ไม่รวมคะแนนข้ามรอบหรือข้ามกลุ่ม';
 table(v.rounds.map(r=>[groupLabel(r),`${r.strategyName} / ${r.recipeId} / ${r.id}`,`${date(r.startedAt)} → ${date(r.endedAt)}`,`${stateLabel[r.state]} • ${statusLabel[r.status]}`,r.resolved??'—',fmt(r.main?.score),fmt(r.trial?.score),fmt(r.delta),fmt(r.main?.accuracy),fmt(r.trial?.accuracy),fmt(r.main?.coverage),fmt(r.trial?.coverage),r.warning==null?'—':r.warning?'เฝ้าระวัง':'ไม่พบตามเกณฑ์',reviewLabel[r.reviewStatus]??'—']));$('rpdExport').disabled=!c.rounds;
 }catch(e){$('rpdScope').replaceChildren();$('rpdStatus').textContent='อ่านคลังไม่ได้: '+e.message+' • ไม่แก้ไขข้อมูลเดิม';}}
$('rpdScope').onchange=render;$('rpdRefresh').onclick=render;$('rpdExport').onclick=()=>{render();if(!current||!current.counts.rounds)return;const u=URL.createObjectURL(new Blob([JSON.stringify({kind:'regime-performance',exportedAt:Date.now(),...current},null,2)],{type:'application/json'})),a=document.createElement('a');a.href=u;a.download='CANDLE-regime-performance.json';a.click();setTimeout(()=>URL.revokeObjectURL(u),1000);};render();let last;setInterval(()=>{if(document.hidden)return;try{const raw=localStorage.getItem(rcc.STORE);if(raw!==last){last=raw;render();}}catch(e){render();}},15000);root.addEventListener('storage',e=>{if(e.key===rcc.STORE||e.key===null)render();});
})(typeof globalThis!=='undefined'?globalThis:this);
