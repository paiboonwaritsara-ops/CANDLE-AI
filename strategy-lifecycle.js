/* SLM-v1: local read-only inventory + round history. No approval, pause command, or data mutation. */
(function(root){'use strict';
const VERSION='0.2.29',METHOD='SLM-v1',dep=(n,f)=>root[n]||(typeof module!=='undefined'?require(f):null);
const sm=dep('CandleStrategyManager','./signal-strategy-manager.js'),sh=dep('CandleShadowStrategy','./shadow-strategy.js'),rq=dep('CandleRDQualification','./rd-qualification.js'),rcc=dep('CandleRDCompetition','./rd-competition.js'),srm=dep('CandleStrategyReliability','./strategy-reliability.js');
const stores={strategies:'candle.signal.strategy.v1',shadow:'candle.signal.shadow.v1',rounds:rcc.STORE};
const canonical=x=>Array.isArray(x)?x.map(canonical):x&&typeof x==='object'?Object.fromEntries(Object.keys(x).sort().map(k=>[k,canonical(x[k])])):x;
const identity=s=>JSON.stringify(canonical(s));
const order=(a,b)=>(b.endedAt??b.startedAt)-(a.endedAt??a.startedAt)||a.id.localeCompare(b.id);
function stage(rounds,q,method,registered){
 if(!registered)return 'archived';
 if(method!=='RD-v1')return 'aw-experimental';
 if(rounds.some(r=>r.roundStatus==='active'))return 'competing';
 const latest=rounds.slice().sort(order)[0];
 if(latest){if(latest.state==='integrity')return 'integrity';if(latest.roundStatus==='withdrawn')return 'round-withdrawn';if(latest.state==='watch')return 'watch';if(latest.state==='reviewed-evidence')return 'reviewed';if(latest.state==='legacy')return 'legacy';return 'review-pending';}
 if(q==='integrity')return 'integrity';if(q==='review')return 'eligible';if(q==='insufficient')return 'collecting';return 'not-qualified';
}
function summarize(rawStrategies,rawShadow,rawRounds,now=Date.now()){
 if(!Number.isFinite(now))throw Error('เวลาประเมินไม่ถูกต้อง');
 const registry=sm.read(rawStrategies),shadow=sh.read(rawShadow),sessions=rcc.read(rawRounds),report=srm.summarize(rawRounds);
 const groups=new Map(registry.map(s=>[identity(s),{strategy:s,registered:true,rounds:[]}]));
 const byId=new Map(report.rows.map(r=>[r.id,r]));
 for(const s of sessions){const key=identity(s.strategy);if(!groups.has(key))groups.set(key,{strategy:s.strategy,registered:false,rounds:[]});const r=byId.get(s.id);if(!r)throw Error('ไม่พบผล SRM ของรอบ');groups.get(key).rounds.push(r);}
 const rows=[...groups.values()].map(g=>{const s=g.strategy;const rounds=g.rounds.slice().sort(order);let q=null;
 if(g.registered&&s.method==='RD-v1') {const v=rq.evaluate(shadow,s,now);q={status:v.status,resolved:v.resolved,pending:v.pending,delta:v.utility.delta};}
 const status=stage(rounds,q?.status,s.method,g.registered);
 return {id:s.id,name:s.name,method:s.method,recipeId:s.recipeId??null,key:s.key,axis:s.axis??null,bucket:s.bucket??null,savedAt:s.savedAt,registered:g.registered,status,qualification:q,rounds:rounds.map(r=>({id:r.id,roundStatus:r.roundStatus,state:r.state,startedAt:r.startedAt,endedAt:r.endedAt,resolved:r.resolved,delta:r.delta})),approvalAllowed:false};
 }).sort((a,b)=>Number(b.registered)-Number(a.registered)||b.savedAt-a.savedAt||a.id.localeCompare(b.id));
 return {version:VERSION,method:METHOD,at:now,rows,registryCount:registry.length,roundCount:sessions.length,approvalAllowed:false};
}
const api={summarize,stage,VERSION};root.CandleStrategyLifecycle=api;if(typeof module!=='undefined')module.exports=api;if(typeof document==='undefined')return;
const $=id=>document.getElementById(id);if(!$('slmSection'))return;
const labels={'archived':'เก็บประวัติ (สูตรต้นทางไม่ตรง/ไม่มี)','aw-experimental':'AW ทดลอง (นอกเกณฑ์ RD)','competing':'กำลังแข่งขัน','integrity':'ข้อมูลไม่สอดคล้อง','round-withdrawn':'รอบล่าสุดถอน/พักการแข่งขัน','watch':'เฝ้าระวัง','reviewed':'ส่งตรวจแล้ว • ไม่ได้เปิดใช้','legacy':'รอบเก่าไม่มีผลตรึง','review-pending':'ผลรอบยังไม่ยืนยัน','eligible':'เข้าเกณฑ์เริ่มแข่งขัน • รอตรวจ','collecting':'สะสมหลักฐาน','not-qualified':'ยังไม่เข้าเกณฑ์'};
const qLabels={review:'ผ่านเกณฑ์ RQ',insufficient:'หลักฐานไม่พอ','not-qualified':'ไม่เข้าเกณฑ์',integrity:'ข้อมูลไม่สอดคล้อง'};
const states={active:'กำลังแข่งขัน',legacy:'ไม่มีผลตรึง',integrity:'ข้อมูลไม่สอดคล้อง',insufficient:'หลักฐานไม่พอ',watch:'เฝ้าระวัง','not-qualified':'ไม่เข้าเกณฑ์','reviewed-evidence':'ผ่านเกณฑ์ส่งตรวจ','withdrawn-evidence':'ถอนรอบแม้ผ่านตัวชี้วัด'};
const bucket={up:'ขาขึ้น',down:'ขาลง',flat:'ออกข้าง',high:'ผันผวนสูง',normal:'ผันผวนปกติ',low:'ผันผวนต่ำ'};
const fmt=x=>Number.isFinite(x)?x.toFixed(1):'—',date=x=>x==null?'—':new Date(x).toLocaleString('th-TH');
let current=null,last=null;
function render(){current=null;$('slmExport').disabled=true;$('slmRows').replaceChildren();$('slmCounts').textContent='';try{const raw=Object.values(stores).map(k=>localStorage.getItem(k));const all=summarize(...raw);const f=$('slmFilter').value;const rows=all.rows.filter(r=>f==='all'||f==='registered'&&r.registered||f==='archived'&&!r.registered||f==='watch'&&(r.status==='watch'||r.rounds.some(x=>x.state==='watch')));current={...all,filter:f,rows};$('slmCounts').textContent=`สูตรในคลัง ${all.registryCount} • รอบแข่งขัน ${all.roundCount} • แสดง ${rows.length} รายการ`;
$('slmStatus').textContent=all.rows.length?'สถานะจากคลังสูตรและประวัติรอบจริง • ไม่ใช่การอนุมัติหรือคำสั่งซื้อขาย':'ยังไม่มีสูตรทดลอง • บันทึกจากห้องทดลองก่อน';
for(const r of rows){const tr=document.createElement('tr');let group;try{group=JSON.parse(r.key).join(' / ');}catch{group=r.key;}const q=r.qualification;const vals=[`${r.name} / ${r.id}`,`${r.method}${r.recipeId?' / '+r.recipeId:''}`,`${group}${r.bucket?' • '+bucket[r.bucket]:''}`,labels[r.status],q?`${qLabels[q.status]} • ${q.resolved} ผล • Δ ${fmt(q.delta)}`:'—',date(r.savedAt)];for(const v of vals){const td=document.createElement('td');td.textContent=v;tr.append(td);}const td=document.createElement('td');if(!r.rounds.length)td.textContent='ยังไม่มีรอบ';else{const d=document.createElement('details'),s=document.createElement('summary');s.textContent=`${r.rounds.length} รอบ • ${r.rounds[0].id}`;d.append(s);for(const x of r.rounds){const p=document.createElement('p');p.textContent=`${x.id} • ${x.roundStatus==='withdrawn'?'ถอนรอบ':x.roundStatus==='reviewed'?'ส่งตรวจ':'เปิดรอบ'} / ${states[x.state]} • ${date(x.startedAt)} → ${date(x.endedAt)} • ${x.resolved??'—'} ผล • Δ ${fmt(x.delta)}`;d.append(p);}td.append(d);}tr.append(td);$('slmRows').append(tr);}
$('slmExport').disabled=!rows.length;last=JSON.stringify(raw);
}catch(e){$('slmStatus').textContent='อ่านคลังไม่ได้: '+e.message+' • ไม่แก้ไขข้อมูลเดิม';}}
$('slmFilter').onchange=render;$('slmRefresh').onclick=render;$('slmExport').onclick=()=>{render();if(!current?.rows.length)return;const u=URL.createObjectURL(new Blob([JSON.stringify({kind:'strategy-lifecycle',...current},null,2)],{type:'application/json'})),a=document.createElement('a');a.href=u;a.download='CANDLE-strategy-lifecycle.json';a.click();setTimeout(()=>URL.revokeObjectURL(u),1000);};
render();setInterval(()=>{if(document.hidden)return;try{const raw=JSON.stringify(Object.values(stores).map(k=>localStorage.getItem(k)));if(raw!==last)render();}catch(e){render();}},15000);root.addEventListener('storage',e=>{if(e.key===null||Object.values(stores).includes(e.key))render();});
})(typeof globalThis!=='undefined'?globalThis:this);
