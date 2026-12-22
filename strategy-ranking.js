/* SR-v1: shared chronological cohort, descriptive ranking only. No writes or orders. */
(function(root){'use strict';
const VERSION='0.2.16', STORE='candle.signal.shadow.v1', STRATEGIES='candle.signal.strategy.v1';
const dep=(n,f)=>root[n]||(typeof module!=='undefined'?require(f):null);
const sh=dep('CandleShadowStrategy','./shadow-strategy.js'),sm=dep('CandleStrategyManager','./signal-strategy-manager.js'),fb=dep('CandleSignalFeedback','./signal-feedback.js'),lab=dep('CandleAdaptiveSignalLab','./adaptive-signal-lab.js'),sq=dep('CandleStrategyQualification','./strategy-qualification.js');
const RULES=Object.freeze({resolved:90,paired:60,perBlock:15,blocks:3});
const dir=x=>x==='up'||x==='down';
const evidence=r=>JSON.stringify(r.evidence.map(e=>[e.name,e.dir]));
const same=(a,b)=>a.id===b.id&&a.recordedAt===b.recordedAt&&a.entry===b.entry&&a.state===b.state&&a.reason===b.reason&&evidence(a)===evidence(b)&&JSON.stringify(a.warnings)===JSON.stringify(b.warnings);
const sameOutcome=(a,b)=>a.price===b.price&&a.actual===b.actual&&Math.abs(a.pct-b.pct)<1e-7;
function compare(rows,strategies,key,now=Date.now()){
 if(!Number.isFinite(now))throw Error('เวลาประเมินไม่ถูกต้อง');
 const all=sh.read(JSON.stringify(rows)), ss=sm.read(JSON.stringify(strategies)).filter(s=>s.key===key);
 const assessments=ss.map(s=>({s,q:sq.evaluate(all,s,now)}));
 const eligible=assessments.filter(x=>['review','not-qualified'].includes(x.q.status));
 const base={version:VERSION,ruleVersion:'SR-v1',at:now,key,rules:RULES,strategies:assessments.map(({s,q})=>({id:s.id,name:s.name,status:q.status,resolved:q.resolved,paired:q.paired.n})),eligible:eligible.length,common:0,nonoverlap:0,overlap:0,resolved:0,pending:0,conflicts:0,paired:0,blocks:[],ranking:[],baseline:null,ready:false};
 if(eligible.length<2)return {...base,reason:'ต้องมีอย่างน้อย 2 สูตรที่มีข้อมูลรายสูตรเพียงพอและตรงสูตร'};
 const maps=eligible.map(({s})=>new Map(all.filter(r=>r.strategyId===s.id).map(r=>[r.id,r])));
 const shared=[...maps[0].keys()].filter(id=>maps.every(m=>m.has(id))).map(id=>maps.map(m=>m.get(id))).sort((a,b)=>a[0].closedAt-b[0].closedAt);
 let conflicts=0;for(const set of shared){const first=set[0],done=set.filter(r=>r.outcome);if(!set.every(r=>same(first,r))||(done.length&&!done.every(r=>sameOutcome(done[0].outcome,r.outcome))))conflicts++;}
 if(conflicts)return {...base,common:shared.length,conflicts,reason:'พบคู่คำทำนายเวลา/หลักฐาน/ผลจริงไม่ตรงกัน • ไม่จัดอันดับ'};
 const cohort=[];let end=-Infinity;for(const set of shared){if(set[0].closedAt<end)continue;cohort.push(set);end=set[0].targetAt;}
 const resolved=set=>set.every(r=>fb.resolved(r)&&r.outcome.checkedAt<=now);
 const paired=set=>resolved(set)&&dir(set[0].state)&&set.every(r=>dir(r.candidate));
 const done=cohort.filter(resolved),calls=cohort.filter(paired);
 const parts=Array.from({length:3},(_,i)=>cohort.slice(Math.floor(cohort.length*i/3),Math.floor(cohort.length*(i+1)/3)));
 const blocks=parts.map((part,i)=>({index:i+1,start:part[0]?.[0].closedAt??null,end:part.at(-1)?.[0].targetAt??null,resolved:part.filter(resolved).length,paired:part.filter(paired).length}));
 const info={...base,common:shared.length,nonoverlap:cohort.length,overlap:shared.length-cohort.length,resolved:done.length,pending:cohort.length-done.length,paired:calls.length,blocks};
 if(done.length<RULES.resolved||calls.length<RULES.paired||blocks.some(b=>b.paired<RULES.perBlock))return {...info,reason:'ช่วงร่วมยังไม่พอ • ต้องตรวจผล ≥90 คู่ที่ทุกสูตรออกทิศ ≥60 และแต่ละช่วง ≥15'};
 const mainWins=calls.filter(set=>set[0].state===set[0].outcome.actual).length;
 const main=lab.metrics(done.map(set=>set[0]),done.map(set=>set[0].state));
 const mainBlocks=parts.map(part=>{const p=part.filter(paired);return 100*p.filter(set=>set[0].state===set[0].outcome.actual).length/p.length;});
 const ranking=eligible.map(({s,q},i)=>{const wins=calls.filter(set=>set[i].candidate===set[i].outcome.actual).length,acc=100*wins/calls.length,metrics=lab.metrics(done.map(set=>set[i]),done.map(set=>set[i].candidate));const blockAccuracy=parts.map(part=>{const p=part.filter(paired);return 100*p.filter(set=>set[i].candidate===set[i].outcome.actual).length/p.length;});return {id:s.id,name:s.name,qualification:q.status,wins,n:calls.length,accuracy:acc,delta:100*(wins-mainWins)/calls.length,coverage:metrics.coverage,blockAccuracy,worst:Math.min(...blockAccuracy),spread:Math.max(...blockAccuracy)-Math.min(...blockAccuracy)};}).sort((a,b)=>b.wins-a.wins||a.id.localeCompare(b.id));
 ranking.forEach((r,i)=>{r.rank=i&&r.wins===ranking[i-1].wins?ranking[i-1].rank:i+1;});
 return {...info,ready:true,reason:'อันดับเชิงพรรณนาบนคู่ร่วมเดียวกัน • ไม่ใช่การอนุมัติสูตรหรือรับรองกำไร',baseline:{wins:mainWins,n:calls.length,accuracy:100*mainWins/calls.length,coverage:main.coverage,blockAccuracy:mainBlocks},ranking};
}
const api={compare,RULES};root.CandleStrategyRanking=api;if(typeof module!=='undefined')module.exports=api;if(typeof document==='undefined')return;
const $=id=>document.getElementById(id);if(!$('sRankSection'))return;
const labels={review:'เข้าเกณฑ์ SQ', 'not-qualified':'ยังไม่เข้าเกณฑ์ SQ',insufficient:'ข้อมูลไม่พอ',integrity:'ข้อมูลไม่ตรงสูตร'};const fmt=x=>x==null?'—':x.toFixed(1),date=x=>x==null?'—':new Date(x).toLocaleString('th-TH');let current=null;
function table(id,data){const b=$(id);b.replaceChildren();for(const row of data){const tr=document.createElement('tr');for(const x of row){const td=document.createElement('td');td.textContent=x;tr.append(td);}b.append(tr);}}
function render(){current=null;try{const ss=sm.read(localStorage.getItem(STRATEGIES)),rows=sh.read(localStorage.getItem(STORE)),sel=$('sRankGroup'),prev=sel.value;sel.replaceChildren();for(const key of new Set(ss.map(s=>s.key))){const op=document.createElement('option');op.value=key;op.textContent=JSON.parse(key).join(' / ');sel.append(op);}if(ss.some(s=>s.key===prev))sel.value=prev;if(!sel.value){$('sRankStatus').textContent='ยังไม่มีสูตรทดลองที่บันทึก';$('sRankCounts').textContent='';for(const id of ['sRankEligibility','sRankRanks','sRankBlocks'])table(id,[]);$('sRankExport').disabled=true;return;}
 const v=compare(rows,ss,sel.value);current=v;$('sRankStatus').textContent=v.reason;$('sRankCounts').textContent=`สูตรพร้อมเปรียบเทียบ ${v.eligible}/${v.strategies.length} • ช่วงร่วม ${v.common} • ตัดซ้อน ${v.overlap} • ตรวจผล ${v.resolved} • รอผล ${v.pending} • ขัดแย้ง ${v.conflicts} • คู่ทุกสูตรออกทิศ ${v.paired}`;
 table('sRankEligibility',v.strategies.map(s=>[s.name,labels[s.status],s.resolved,s.paired]));table('sRankRanks',v.ready?[['—','สูตรหลัก','อ้างอิง',`${v.baseline.wins}/${v.baseline.n}`,fmt(v.baseline.accuracy),'—',fmt(v.baseline.coverage),v.baseline.blockAccuracy.map(fmt).join(' / ')],...v.ranking.map(r=>[r.rank,r.name,labels[r.qualification],`${r.wins}/${r.n}`,fmt(r.accuracy),fmt(r.delta),fmt(r.coverage),r.blockAccuracy.map(fmt).join(' / ')])]:[]);table('sRankBlocks',v.blocks.map(b=>[b.index,date(b.start),date(b.end),b.resolved,b.paired]));$('sRankExport').disabled=false;
 }catch(e){$('sRankStatus').textContent='เปรียบเทียบไม่ได้: '+e.message;$('sRankCounts').textContent='';for(const id of ['sRankEligibility','sRankRanks','sRankBlocks'])table(id,[]);$('sRankExport').disabled=true;}}
$('sRankGroup').onchange=render;$('sRankRefresh').onclick=render;$('sRankExport').onclick=()=>{render();if(!current)return;const u=URL.createObjectURL(new Blob([JSON.stringify({kind:'strategy-ranking',...current},null,2)],{type:'application/json'})),a=document.createElement('a');a.href=u;a.download='CANDLE-strategy-ranking.json';a.click();setTimeout(()=>URL.revokeObjectURL(u),1000);};render();let lastRaw=null;setInterval(()=>{if(document.hidden)return;const raw=localStorage.getItem(STORE)+'\n'+localStorage.getItem(STRATEGIES);if(raw!==lastRaw){lastRaw=raw;render();}},15000);root.addEventListener('storage',e=>{if([STORE,STRATEGIES].includes(e.key))render();});
})(typeof globalThis!=='undefined'?globalThis:this);
