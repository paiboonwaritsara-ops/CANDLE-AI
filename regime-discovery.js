/* RD-v1: offline discovery of fixed rule candidates from prospective signal logs. No activation. */
(function(root){'use strict';
const VERSION='0.2.23',METHOD='RD-v1',STORE='candle.signal.tracker.v1';
const fb=root.CandleSignalFeedback||(typeof module!=='undefined'?require('./signal-feedback.js'):null);
const RULES=Object.freeze({trainFraction:.7,minTrain:60,minTest:30,minTrainCalls:15,minTestCalls:15});
const names=['EMA 9/21','RSI + โมเมนตัม 3 แท่ง','รูปแบบแท่งล่าสุด','ML (ผลเปรียบเทียบเดิม)'];
const sign=x=>x==='up'?1:x==='down'?-1:0;
function field(r,name){const a=r.evidence.filter(x=>x&&x.name===name);return a.length===1?a[0]:null;}
function regime(r){const e=field(r,names[0]),m=field(r,'สภาวะตลาด'),trend=['up','down','flat'].includes(e?.dir)?e.dir:'unknown';
 const v=m&&m.dir===trend&&typeof m.detail==='string'?m.detail.match(/ • ความผันผวน (high|normal|low)$/):null;
 return {trend,volatility:v?v[1]:'unknown'};}
const CANDIDATES=Object.freeze([
 {id:'RD-momentum',weights:[0,1,0,0],threshold:1,minVotes:1},
 {id:'RD-pattern',weights:[0,0,1,0],threshold:1,minVotes:1},
 {id:'RD-agreement',weights:[0,1,1,0],threshold:1,minVotes:2},
 {id:'RD-momentum-bias',weights:[0,2,1,1],threshold:.5,minVotes:2},
 {id:'RD-pattern-bias',weights:[0,1,2,1],threshold:.5,minVotes:2},
 {id:'RD-trend-mix',weights:[2,1,1,1],threshold:.6,minVotes:2},
 {id:'RD-balanced',weights:[1,1,1,1],threshold:.6,minVotes:2}
].map(c=>Object.freeze({...c,weights:Object.freeze(c.weights)})));
function predict(r,c){if(!Array.isArray(r.warnings)||r.warnings.length||regime(r).trend==='unknown')return 'hold';
 let sum=0,den=0,n=0;for(let i=0;i<names.length;i++){const e=field(r,names[i]);if(!c.weights[i])continue;if(e?.dir==='mixed')return 'hold';const d=sign(e?.dir);if(d){sum+=d*c.weights[i];den+=c.weights[i];n++;}}
 return n<c.minVotes||!den||!sum||Math.abs(sum)/den<c.threshold?'hold':sum>0?'up':'down';}
function score(rows,predictor){let wins=0,losses=0,hold=0;for(const r of rows){const p=predictor(r);if(p==='hold')hold++;else if(p===r.outcome.actual)wins++;else losses++;}const n=rows.length,calls=wins+losses;return {n,calls,wins,losses,hold,accuracy:calls?100*wins/calls:null,coverage:n?100*calls/n:null,net:wins-losses,score:n?100*(wins-losses)/n:null};}
function evaluate(rows,key,axis,bucket,now=Date.now()){
 if(!Number.isFinite(now)||!({trend:['up','down','flat'],volatility:['high','normal','low']}[axis]||[]).includes(bucket))throw Error('สภาวะหรือเวลาไม่ถูกต้อง');
 const p=fb.prepare(rows),all=p.rows.filter(r=>fb.group(r)===key&&r.recordedAt<=now&&r.closedAt<=now),selected=all.filter(r=>regime(r)[axis]===bucket).sort((a,b)=>a.closedAt-b.closedAt),cohort=[];let end=-Infinity;
 for(const r of selected){if(r.closedAt<end)continue;cohort.push(r);end=r.targetAt;}
 const cut=Math.floor(cohort.length*RULES.trainFraction),first=cohort[cut]?.closedAt??null;
 const known=r=>fb.resolved(r)&&r.outcome.checkedAt<=now;
 const train=cohort.slice(0,cut).filter(r=>known(r)&&r.targetAt<=first&&r.outcome.checkedAt<first),test=cohort.slice(cut).filter(known);
 const base={version:VERSION,method:METHOD,at:now,key,axis,bucket,rules:RULES,selected:selected.length,unknown:all.filter(r=>regime(r)[axis]==='unknown').length,nonoverlap:cohort.length,overlap:selected.length-cohort.length,invalid:p.invalid,duplicates:p.duplicates,cutAt:first,train:train.length,test:test.length,excludedTrain:cut-train.length,pendingTest:cohort.length-cut-test.length,ready:false,descriptiveOnly:true};
 if(train.length<RULES.minTrain||test.length<RULES.minTest)return {...base,reason:'ข้อมูลไม่พอ: ต้องมีผลตรวจชุดฝึก ≥60 และชุดทดสอบ ≥30 ที่ไม่ซ้อน'};
 const baselineTrain=score(train,r=>r.state),trials=CANDIDATES.map(c=>({recipe:c,metrics:score(train,r=>predict(r,c))}));
 const ranked=trials.filter(t=>t.metrics.calls>=RULES.minTrainCalls).sort((a,b)=>b.metrics.net-a.metrics.net||a.recipe.id.localeCompare(b.recipe.id));
 if(!ranked.length)return {...base,trials,baselineTrain,reason:'ไม่มีสูตรทดลองที่ออกทิศอย่างน้อย 15 ครั้งในชุดฝึก'};
 const top=ranked[0]; // deterministic training-only selection; ties are explicitly reported.
 const tied=ranked.filter(t=>t.metrics.net===top.metrics.net).map(t=>t.recipe.id);
 const baselineTest=score(test,r=>r.state),candidateTest=score(test,r=>predict(r,top.recipe));
 return {...base,ready:true,reason:'ผลทดลองย้อนหลังเท่านั้น • ไม่อนุมัติสูตร • ต้องทดสอบสดชุดใหม่',trials,baselineTrain,selectedRecipe:top.recipe,tied,baselineTest,candidateTest,delta:candidateTest.score-baselineTest.score,adequateCalls:candidateTest.calls>=RULES.minTestCalls,beatsBaseline:candidateTest.net>baselineTest.net};
}
const api={regime,predict,score,evaluate,CANDIDATES,RULES};root.CandleRegimeDiscovery=api;if(typeof module!=='undefined')module.exports=api;if(typeof document==='undefined')return;
const $=id=>document.getElementById(id);if(!$('rdSection'))return;
let report=null,reportRaw=null;const fmt=x=>x==null?'—':x.toFixed(2);const labels={up:'ขาขึ้น',down:'ขาลง',flat:'ออกข้าง',high:'ผันผวนสูง',normal:'ผันผวนปกติ',low:'ผันผวนต่ำ'};
function options(){const axis=$('rdAxis').value,sel=$('rdBucket'),prev=sel.value;sel.replaceChildren();for(const k of axis==='trend'?['up','down','flat']:['high','normal','low']){const o=document.createElement('option');o.value=k;o.textContent=labels[k];sel.append(o);}if([...sel.options].some(o=>o.value===prev))sel.value=prev;else if(axis==='trend')sel.value='flat';}
function table(id,rows){const b=$(id);b.replaceChildren();for(const row of rows){const tr=document.createElement('tr');for(const x of row){const td=document.createElement('td');td.textContent=x;tr.append(td);}b.append(tr);}}
function line(name,m){return [name,m.n,`${m.wins}/${m.calls}`,m.losses,m.hold,fmt(m.accuracy),fmt(m.coverage),fmt(m.score)];}
function clear(){report=null;reportRaw=null;$('rdRegister').disabled=true;table('rdTrain',[]);table('rdTest',[]);$('rdExport').disabled=true;$('rdCounts').textContent='';$('rdCandidate').textContent='';}
function render(){clear();try{const raw=localStorage.getItem(STORE)||'[]',rows=JSON.parse(raw),p=fb.prepare(rows),sel=$('rdGroup'),prev=sel.value;sel.replaceChildren();for(const key of new Set(p.rows.map(fb.group))){const o=document.createElement('option');o.value=key;o.textContent=JSON.parse(key).join(' / ');sel.append(o);}if([...sel.options].some(o=>o.value===prev))sel.value=prev;if(!sel.value){$('rdStatus').textContent='ยังไม่มีประวัติ Signal Tracker • บันทึกผลตลาดจริงก่อน';return;}
 const v=evaluate(rows,sel.value,$('rdAxis').value,$('rdBucket').value);report=v;reportRaw=raw;$('rdRegister').disabled=!(v.ready&&v.adequateCalls&&v.beatsBaseline);$('rdStatus').textContent=v.reason;$('rdCounts').textContent=`สภาวะ ${labels[v.bucket]} • เลือก ${v.selected} • ไม่ซ้อน ${v.nonoverlap} • ตัดซ้อน ${v.overlap} • ไม่ทราบสภาวะ ${v.unknown} • ฝึก ${v.train} • ทดสอบ ${v.test} • ตัดฝึก ${v.excludedTrain} • รอผล/ไม่ถูกต้อง ${v.pendingTest} • แถวผิด/ซ้ำ ${v.invalid+v.duplicates}`;
 if(v.trials)table('rdTrain',[line('สูตรหลัก',v.baselineTrain),...v.trials.map(t=>line(t.recipe.id,t.metrics))]);if(v.ready){table('rdTest',[line('สูตรหลัก',v.baselineTest),line(v.selectedRecipe.id,v.candidateTest)]);$('rdCandidate').textContent=`สูตรที่เลือกจากชุดฝึก: ${v.selectedRecipe.id} • น้ำหนัก ${v.selectedRecipe.weights.join(' / ')} • เกณฑ์ ${v.selectedRecipe.threshold} • ขั้นต่ำ ${v.selectedRecipe.minVotes} หลักฐาน • สูตรคะแนนฝึกเสมอ ${v.tied.join(', ')} • ผลต่างชุดทดสอบ ${fmt(v.delta)} คะแนน/100${!v.adequateCalls?' • จำนวนออกทิศชุดทดสอบน้อยกว่า 15':''} • ไม่ใช่สูตรที่ผ่านอนุมัติ`;}
 $('rdExport').disabled=false;
 }catch(e){clear();$('rdStatus').textContent='ประเมินไม่ได้: '+e.message;}}
$('rdAxis').onchange=()=>{options();render();};$('rdBucket').onchange=render;$('rdGroup').onchange=render;$('rdRun').onclick=render;$('rdExport').onclick=()=>{if(!report)return;const u=URL.createObjectURL(new Blob([JSON.stringify({kind:'regime-discovery',...report},null,2)],{type:'application/json'})),a=document.createElement('a');a.href=u;a.download='CANDLE-regime-discovery.json';a.click();setTimeout(()=>URL.revokeObjectURL(u),1000);};$('rdRegister').onclick=async()=>{try{if(!report?.ready||!report.adequateCalls||!report.beatsBaseline)throw Error('ยังไม่ผ่านเงื่อนไขบันทึก');const savedReport=report,raw=reportRaw,name=$('rdName').value;if(!confirm('บันทึกสูตรทดลอง RD สำหรับสภาวะที่เลือก? ใช้ Shadow เท่านั้น ไม่เปลี่ยนสูตรหลัก'))return;const run=()=>{const sm=root.CandleStrategyManager;if(!sm)throw Error('ระบบคลังสูตรยังไม่พร้อม');if((localStorage.getItem(STORE)||'[]')!==raw||$('rdGroup').value!==savedReport.key||$('rdAxis').value!==savedReport.axis||$('rdBucket').value!==savedReport.bucket)throw Error('ข้อมูลเปลี่ยน • ทดลองค้นหาสูตรใหม่');const now=Date.now(),id=root.crypto?.randomUUID?.()||`${now}-${Math.random().toString(36).slice(2)}`,store='candle.signal.strategy.v1',a=sm.read(localStorage.getItem(store)),s=sm.freezeDiscovered(JSON.parse(raw),savedReport.key,savedReport.axis,savedReport.bucket,name,now,id,savedReport.selectedRecipe.id),next=sm.addDiscovered(a,s);localStorage.setItem(store,JSON.stringify(next));$('rdName').value='';$('rdRegister').disabled=true;$('rdRegisterStatus').textContent='บันทึก '+s.name+' สำเร็จ • ไปที่ Shadow และกดรีเฟรช • รอแท่งใหม่ในสภาวะตรงสูตร';$('smRefresh')?.click();$('shRefresh')?.click();};if(root.navigator?.locks?.request)await root.navigator.locks.request('candle.signal.strategy.v1',run);else run();}catch(e){$('rdRegisterStatus').textContent='บันทึกไม่ได้: '+e.message;}};options();render();
})(typeof globalThis!=='undefined'?globalThis:this);
