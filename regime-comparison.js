/* RC-v1: observational comparison on identical prospective Shadow windows. Read only. */
(function(root){'use strict';
const VERSION='0.2.20', METHOD='RC-v1', STORE='candle.signal.shadow.v1', STRATEGIES='candle.signal.strategy.v1';
const dep=(n,f)=>root[n]||(typeof module!=='undefined'?require(f):null);
const sh=dep('CandleShadowStrategy','./shadow-strategy.js'),sm=dep('CandleStrategyManager','./signal-strategy-manager.js'),fb=dep('CandleSignalFeedback','./signal-feedback.js'),lab=dep('CandleAdaptiveSignalLab','./adaptive-signal-lab.js'),sq=dep('CandleStrategyQualification','./strategy-qualification.js'),rg=dep('CandleRegimeStrategy','./regime-strategy.js');
const RULES=Object.freeze({minStrategies:2,minResolved:30,minCallsEach:15});
const axes={trend:['up','down','flat','unknown'],volatility:['high','normal','low','unknown']};
const label={up:'ขาขึ้น',down:'ขาลง',flat:'ออกข้าง',high:'ผันผวนสูง',normal:'ผันผวนปกติ',low:'ผันผวนต่ำ',unknown:'ไม่ทราบ / ข้อมูลเก่า'};
const evidence=r=>JSON.stringify(r.evidence.map(e=>[e.name,e.dir]));
function same(a,b){return a.id===b.id&&a.recordedAt===b.recordedAt&&a.entry===b.entry&&a.targetAt===b.targetAt&&a.state===b.state&&a.reason===b.reason&&evidence(a)===evidence(b)&&JSON.stringify(a.warnings)===JSON.stringify(b.warnings)&&JSON.stringify(rg.classify(a))===JSON.stringify(rg.classify(b));}
function sameOutcome(a,b){return a.price===b.price&&a.actual===b.actual&&Math.abs(a.pct-b.pct)<1e-7;}
function compare(rows,strategies,key,ids,now=Date.now()){
 if(!Number.isFinite(now))throw Error('เวลาประเมินไม่ถูกต้อง');
 const all=sh.read(JSON.stringify(rows)), ss=sm.read(JSON.stringify(strategies));
 if(!Array.isArray(ids)||new Set(ids).size!==ids.length||ids.some(id=>!ss.some(s=>s.id===id&&s.key===key&&s.savedAt<=now)))throw Error('สูตรที่เลือกไม่ตรงกลุ่มหรือเวลาบันทึก');
 const selected=ids.map(id=>ss.find(s=>s.id===id));
 const base={version:VERSION,method:METHOD,at:now,key,rules:RULES,strategies:selected.map(s=>({id:s.id,name:s.name,savedAt:s.savedAt,weights:s.weights.map(w=>w.weight)})),common:0,nonoverlap:0,overlap:0,resolved:0,pending:0,conflicts:0,trend:[],volatility:[],ready:false,descriptiveOnly:true};
 if(selected.length<RULES.minStrategies)return {...base,reason:'เลือกสูตรในกลุ่มเดียวกันอย่างน้อย 2 สูตร'};
 const maps=selected.map(s=>{const records=all.filter(r=>r.strategyId===s.id),w=s.weights.map(x=>x.weight);if(records.some(r=>fb.group(r)!==s.key||r.savedAt!==s.savedAt||r.method!==s.method||r.weights.some((x,i)=>x!==w[i])||lab.predict(r,w)!==r.candidate||r.recordedAt>now||(r.outcome&&r.outcome.checkedAt>now)))throw Error('ข้อมูล Shadow ไม่สอดคล้องกับสูตรหรือเวลา: '+s.name);return new Map(records.map(r=>[r.id,r]));});
 const common=[...maps[0].keys()].filter(id=>maps.every(m=>m.has(id))).map(id=>maps.map(m=>m.get(id))).sort((a,b)=>a[0].closedAt-b[0].closedAt);
 let conflicts=0;for(const set of common){const done=set.filter(r=>r.outcome);if(!set.every(r=>same(set[0],r))||(done.length&&!done.every(r=>sameOutcome(done[0].outcome,r.outcome))))conflicts++;}
 if(conflicts)return {...base,common:common.length,conflicts,reason:'พบข้อมูลร่วมไม่ตรงกัน • งดจัดอันดับทั้งหมด'};
 const cohort=[];let end=-Infinity;for(const set of common){if(set[0].closedAt<end)continue;cohort.push(set);end=set[0].targetAt;}
 const resolved=set=>set.every(fb.resolved);
 const tagged=cohort.map(set=>({set,...rg.classify(set[0])}));
 function bucket(axis,k){const subset=tagged.filter(x=>x[axis]===k).map(x=>x.set),done=subset.filter(resolved);const baseline=sq.score(done.map(s=>s[0]),done.map(s=>s[0].state));const metrics=selected.map((s,i)=>{const m=sq.score(done.map(set=>set[i]),done.map(set=>set[i].candidate));return {id:s.id,name:s.name,...m,delta:m.score===null?null:m.score-baseline.score,rank:null};});
 const ready=k!=='unknown'&&done.length>=RULES.minResolved&&baseline.calls>=RULES.minCallsEach&&metrics.every(m=>m.calls>=RULES.minCallsEach);
 if(ready){metrics.sort((a,b)=>b.net-a.net||a.id.localeCompare(b.id));metrics.forEach((m,i)=>{m.rank=i&&m.net===metrics[i-1].net?metrics[i-1].rank:i+1;});}
 const leaders=ready?metrics.filter(m=>m.rank===1&&m.net>baseline.net).map(m=>m.id):[];
 return {key:k,total:subset.length,resolved:done.length,pending:subset.length-done.length,ready,baseline,metrics,leaders,reason:k==='unknown'?'ไม่จัดอันดับข้อมูลไม่ทราบสภาวะ':!ready?'ข้อมูลไม่พอสำหรับอันดับ':leaders.length?'มีสูตรคะแนนสูงกว่าหลัก • เพื่อสังเกตเท่านั้น':'ยังไม่พบสูตรคะแนนสูงกว่าหลัก'};
 }
 const trend=axes.trend.map(k=>bucket('trend',k)),volatility=axes.volatility.map(k=>bucket('volatility',k)),done=cohort.filter(resolved).length,ready=[...trend,...volatility].some(b=>b.ready);
 return {...base,common:common.length,nonoverlap:cohort.length,overlap:common.length-cohort.length,resolved:done,pending:cohort.length-done,trend,volatility,ready,reason:ready?'อันดับเฉพาะสภาวะบนชุดร่วม • ไม่ใช่การอนุมัติหรือคำแนะนำซื้อขาย':'ยังไม่มีสภาวะที่ถึงเกณฑ์ • สะสม Shadow เพิ่ม'};
}
const api={compare,RULES};root.CandleRegimeComparison=api;if(typeof module!=='undefined')module.exports=api;if(typeof document==='undefined')return;
const $=id=>document.getElementById(id);if(!$('rcSection'))return;
let current=null,last=null,group=null;const fmt=x=>x==null?'—':x.toFixed(1),pct=x=>x==null?'—':fmt(x)+'%';
function table(id,buckets){const body=$(id);body.replaceChildren();for(const b of buckets){const rows=[{name:'สูตรหลัก',rank:null,delta:null,...b.baseline},...b.metrics];for(const [i,r] of rows.entries()){const tr=document.createElement('tr');for(const x of [i?'':label[b.key],i?'':`${b.resolved}/${b.total}`,r.name,r.rank??'—',`${r.wins}/${r.calls}`,pct(r.accuracy),pct(r.coverage),fmt(r.score),fmt(r.delta),i?(b.leaders.includes(r.id)?'เด่นกว่าสูตรหลักในชุดนี้':''):b.reason]){const td=document.createElement('td');td.textContent=x;tr.append(td);}body.append(tr);}}}
function clear(msg){current=null;$('rcStatus').textContent=msg;$('rcCounts').textContent='';table('rcTrend',[]);table('rcVol',[]);$('rcExport').disabled=true;}
function render(force=false){try{const raw=localStorage.getItem(STORE),sr=localStorage.getItem(STRATEGIES),key=JSON.stringify([raw,sr]);if(!force&&key===last)return;const ss=sm.read(sr),rows=sh.read(raw),sel=$('rcGroup'),prev=sel.value;sel.replaceChildren();for(const k of new Set(ss.map(s=>s.key))){const o=document.createElement('option');o.value=k;o.textContent=JSON.parse(k).join(' / ');sel.append(o);}if(ss.some(s=>s.key===prev))sel.value=prev;const currentGroup=sel.value,choices=$('rcChoices'),checked=new Set([...choices.querySelectorAll('input:checked')].map(x=>x.value)),known=new Set([...choices.querySelectorAll('input')].map(x=>x.value));choices.replaceChildren();for(const s of ss.filter(s=>s.key===currentGroup)){const l=document.createElement('label'),input=document.createElement('input');input.type='checkbox';input.value=s.id;input.checked=group!==currentGroup||!known.has(s.id)||checked.has(s.id);input.onchange=()=>render(true);l.append(input,document.createTextNode(' '+s.name));choices.append(l);}group=currentGroup;last=key;if(!currentGroup){clear('ยังไม่มีสูตรที่บันทึก • สร้างสูตรและเปิด Shadow ก่อน');return;}
 const ids=[...choices.querySelectorAll('input:checked')].map(x=>x.value),v=compare(rows,ss,currentGroup,ids);current=v;$('rcStatus').textContent=v.reason;$('rcCounts').textContent=`สูตรที่เลือก ${ids.length} • ช่วงร่วม ${v.common} • ไม่ซ้อน ${v.nonoverlap} • ตัดซ้อน ${v.overlap} • ตรวจผล ${v.resolved} • รอผล ${v.pending} • ขัดแย้ง ${v.conflicts}`;table('rcTrend',v.trend);table('rcVol',v.volatility);$('rcExport').disabled=ids.length<2;
 }catch(e){last=null;clear('เปรียบเทียบไม่ได้: '+e.message);}}
$('rcGroup').onchange=()=>render(true);$('rcRefresh').onclick=()=>render(true);$('rcExport').onclick=()=>{render(true);if(!current||current.strategies.length<2)return;const u=URL.createObjectURL(new Blob([JSON.stringify({kind:'regime-comparison',...current},null,2)],{type:'application/json'})),a=document.createElement('a');a.href=u;a.download='CANDLE-regime-comparison.json';a.click();setTimeout(()=>URL.revokeObjectURL(u),1000);};render(true);setInterval(()=>{if(!document.hidden)render()},15000);root.addEventListener('storage',e=>{if([STORE,STRATEGIES].includes(e.key))render(true)});
})(typeof globalThis!=='undefined'?globalThis:this);
