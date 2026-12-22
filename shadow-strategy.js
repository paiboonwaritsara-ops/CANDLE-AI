/* SS-01–08: prospective shadow predictions. No orders, no changes to active strategy. */
(function(root){'use strict';
const STORE='candle.signal.shadow.v1', STRATEGIES='candle.signal.strategy.v1', LIMIT=2000, VERSION='0.2.20';
const dep=(name,file)=>root[name]||(typeof module!=='undefined'?require(file):null);
const tracker=dep('CandleSignalTracker','./signal-tracker.js'), feedback=dep('CandleSignalFeedback','./signal-feedback.js'), lab=dep('CandleAdaptiveSignalLab','./adaptive-signal-lab.js'), manager=dep('CandleStrategyManager','./signal-strategy-manager.js');
const dirs=['up','down','hold'], names=lab.weights([]).map(w=>w.name);
const key=(id,row)=>JSON.stringify([id,row.id]);
function valid(r){return feedback.valid(r)&&typeof r.strategyId==='string'&&r.strategyId.length>0&&typeof r.strategyName==='string'&&r.strategyName.length>0&&r.strategyName.length<=60&&Number.isFinite(r.savedAt)&&r.closedAt>=r.savedAt&&r.recordedAt>r.savedAt&&r.shadowId===key(r.strategyId,r)&&r.method==='AW-v1'&&dirs.includes(r.candidate)&&Array.isArray(r.weights)&&r.weights.length===4&&r.weights.every(w=>Number.isFinite(w)&&w>=.5&&w<=1.5)&&Array.isArray(r.warnings)&&(!r.outcome||feedback.resolved(r));}
function read(raw){const a=JSON.parse(raw||'[]');if(!Array.isArray(a)||a.length>LIMIT||!a.every(valid)||new Set(a.map(r=>r.shadowId)).size!==a.length)throw Error('คลัง Shadow ไม่ถูกต้อง • ไม่เขียนทับ');return a;}
function eligible(s,strategies,now){if(!s||!Number.isFinite(s.closedAt)||!Number.isFinite(s.interval)||s.interval<=0||!Number.isFinite(now)||now<s.closedAt||now>=s.closedAt+s.interval||s.mode!=='market'||s.state!=='ok'||s.blocked)return [];return strategies.filter(x=>manager.valid(x)&&x.key===tracker.group(s)&&x.savedAt<=s.closedAt&&x.savedAt<now);}
function capture(rows,s,result,strategies,now=Date.now()){
 const base=tracker.capture(s,result,now);if(!base)return {rows,added:0,duplicates:0,full:0,status:'invalid'};
 const candidates=eligible(s,strategies,now),seen=new Set(rows.map(r=>r.shadowId));let added=0,duplicates=0,full=0;const next=rows.slice();
 for(const strategy of candidates){const shadowId=key(strategy.id,base);if(seen.has(shadowId)){duplicates++;continue;}if(next.length>=LIMIT){full++;continue;}
  const weights=strategy.weights.map(x=>x.weight),candidate=lab.predict(base,weights);const m=result.regime,regime=m?.method==='RI-v1'&&m.closedAt===base.closedAt&&['up','down','flat'].includes(m.trend)&&['high','normal','low','unknown'].includes(m.volatility)&&base.evidence.filter(e=>e.name==='EMA 9/21').length===1&&base.evidence.some(e=>e.name==='EMA 9/21'&&e.dir===m.trend)?{method:m.method,closedAt:m.closedAt,trend:m.trend,volatility:m.volatility}:null;const row={...base,evidence:base.evidence.filter(e=>names.includes(e.name)).map(e=>({name:e.name,dir:e.dir})),strategyId:strategy.id,strategyName:strategy.name,savedAt:strategy.savedAt,method:strategy.method,weights,candidate,shadowId,regime};next.push(row);seen.add(shadowId);added++;
 }
 return {rows:added?next:rows,added,duplicates,full,status:candidates.length?'checked':'no-strategy'};
}
function resolve(rows,s,now=Date.now()){return tracker.resolve(rows,s,now);}
function report(rows,id,now=Date.now()){
 const selected=rows.filter(r=>r.strategyId===id&&r.recordedAt<=now).sort((a,b)=>a.closedAt-b.closedAt),cohort=[];let end=-Infinity;for(const r of selected){if(r.closedAt<end)continue;cohort.push(r);end=r.targetAt;}
 const done=cohort.filter(r=>feedback.resolved(r)&&r.outcome.checkedAt<=now),main=done.map(r=>r.state),trial=done.map(r=>r.candidate),metrics={main:lab.metrics(done,main),shadow:lab.metrics(done,trial)};let n=0,mainWins=0,shadowWins=0;for(const r of done){if(r.state==='hold'||r.candidate==='hold')continue;n++;mainWins+=Number(r.state===r.outcome.actual);shadowWins+=Number(r.candidate===r.outcome.actual);}
 return {selected:selected.length,nonoverlap:cohort.length,excluded:selected.length-cohort.length,resolved:done.length,pending:cohort.length-done.length,metrics,paired:{n,mainWins,shadowWins},ready:n>=30};
}
const api={read,eligible,capture,resolve,report,LIMIT};root.CandleShadowStrategy=api;if(typeof module!=='undefined')module.exports=api;if(typeof document==='undefined')return;
const $=id=>document.getElementById(id);if(!$('shSection'))return;
const readRows=()=>read(localStorage.getItem(STORE)),readStrategies=()=>manager.read(localStorage.getItem(STRATEGIES)),save=a=>localStorage.setItem(STORE,JSON.stringify(a));
const label={up:'ขึ้น',down:'ลง',hold:'งดสรุป',flat:'ออกข้าง'},pct=x=>x==null?'—':x.toFixed(1)+'%',date=x=>new Date(x).toLocaleString('th-TH');let auto=false;
function status(t){$('shStatus').textContent=t;}
function table(id,rows){const body=$(id);body.replaceChildren();for(const row of rows){const tr=document.createElement('tr');for(const value of row){const td=document.createElement('td');td.textContent=value;tr.append(td);}body.append(tr);}}
function render(){const rows=readRows(),strategies=readStrategies(),sel=$('shSelect'),prev=sel.value,opts=new Map(strategies.map(s=>[s.id,s.name]));for(const r of rows)if(!opts.has(r.strategyId))opts.set(r.strategyId,r.strategyName+' (สูตรถูกลบ)');sel.replaceChildren();for(const [id,name] of opts){const op=document.createElement('option');op.value=id;op.textContent=name;sel.append(op);}if(opts.has(prev))sel.value=prev;
 const v=report(rows,sel.value),selected=rows.filter(r=>r.strategyId===sel.value);$('shCount').textContent=`คลัง Shadow ${rows.length}/${LIMIT} • สูตรที่ยังใช้งาน ${strategies.length} • กลุ่มที่เลือก ${v.selected} รายการ • ไม่ซ้อน ${v.nonoverlap} • ตรวจผล ${v.resolved} • รอผล ${v.pending} • ตัดช่วงซ้อน ${v.excluded}`;
 $('shNote').textContent=`คู่ที่ทั้งสองออกทิศ ${v.paired.n} • ถูก สูตรหลัก ${v.paired.mainWins} / ทดลอง ${v.paired.shadowWins} • ${v.ready?'เพื่อสังเกตเท่านั้น ยังไม่รับรองคุณภาพ':'ยังมีคู่เปรียบเทียบน้อยกว่า 30'}`;
 table('shMetrics',Object.entries(v.metrics).map(([k,m])=>[k==='main'?'สูตรหลัก':'Shadow ทดลอง',`${m.wins}/${m.calls}`,pct(m.accuracy),pct(m.coverage),m.hold]));
 table('shRows',selected.slice().sort((a,b)=>b.closedAt-a.closedAt).slice(0,30).map(r=>[date(r.recordedAt),label[r.state],label[r.candidate],date(r.targetAt),r.outcome?label[r.outcome.actual]:'รอผล']));$('shExport').disabled=!rows.length;
}
function stop(){auto=false;$('shAuto').checked=false;}
function failure(e){stop();status('Shadow หยุดอัตโนมัติ: '+e.message+' • ไม่เขียนทับคลังเดิม');}
function onCapture(s,r,now){const rows=readRows(),v=capture(rows,s,r,readStrategies(),now);if(v.rows!==rows)save(v.rows);if(v.full){stop();status('คลังเต็ม • ส่งออกก่อน • ไม่ลบข้อมูลเดิม');}else status(v.status==='invalid'?'ไม่บันทึก: ต้องเป็นตลาดจริงและแท่งล่าสุด':v.status==='no-strategy'?'ยังไม่มีสูตรที่ตรึงไว้ก่อนแท่งปิดและตรงกลุ่ม':`บันทึกคู่คำทำนาย ${v.added} • ซ้ำ ${v.duplicates} (ไม่แก้ผลแรก)`);render();}
function tick(manual=false){try{const s=root.CandleRiskSnapshot?.(),now=Date.now(),rows=readRows(),next=resolve(rows,s,now);if(next!==rows){save(next);status('ตรวจผลตามแท่งปิดครบแล้ว');render();}if(auto&&!document.hidden){const strategies=readStrategies(),existing=new Set(next.map(r=>r.shadowId));const candidates=eligible(s,strategies,now);if(candidates.some(x=>!existing.has(JSON.stringify([x.id,JSON.stringify([tracker.group(s),s.closedAt])])))){const r=root.CandleSignal.analyze(s,root.CandleDailySummary?.snapshot?.(),{E:root.CandleEngine,P:root.CandlePatterns,SR:root.CandleLevels,R:root.CandleRisk,N:root.CandleDailySummary},now);onCapture(s,r,now);}}if(manual)render();}catch(e){failure(e);}}
$('shAuto').checked=false;$('shAuto').onchange=()=>{auto=$('shAuto').checked;status(auto?'เปิด Shadow อัตโนมัติในแท็บนี้ • ไม่โหลด API เพิ่ม':'ปิด Shadow อัตโนมัติ • การกดประเมินเองยังบันทึกได้');if(auto)tick(true);};$('shRefresh').onclick=()=>tick(true);$('shSelect').onchange=()=>{try{render()}catch(e){failure(e)}};
document.addEventListener('candle:signal-evaluated',e=>{try{onCapture(e.detail.snapshot,e.detail.result,e.detail.at);}catch(err){failure(err);}});
$('shExport').onclick=()=>{try{const rows=readRows(),u=URL.createObjectURL(new Blob([JSON.stringify({version:VERSION,kind:'shadow-strategy',exportedAt:Date.now(),rows},null,2)],{type:'application/json'})),a=document.createElement('a');a.href=u;a.download='CANDLE-shadow-strategy.json';a.click();setTimeout(()=>URL.revokeObjectURL(u),1000);}catch(e){failure(e);}};
try{render();status('พร้อม • ต้องมีสูตรที่บันทึกแล้ว • เปิดอัตโนมัติได้ หรือกดประเมินหลักฐานล่าสุด');}catch(e){failure(e);}setInterval(()=>{if(!document.hidden)tick()},15000);document.addEventListener('visibilitychange',()=>{if(!document.hidden)tick(true)});root.addEventListener('storage',e=>{if([STORE,STRATEGIES].includes(e.key))try{render()}catch(err){failure(err)}});
})(typeof globalThis!=='undefined'?globalThis:this);
