/* RQ-v1: scope-specific prospective RD review; no approval or storage mutation. */
(function(root){'use strict';
const VERSION='0.2.24',METHOD='RQ-v1',SHADOW='candle.signal.shadow.v1',STRATEGIES='candle.signal.strategy.v1';
const dep=(n,f)=>root[n]||(typeof module!=='undefined'?require(f):null);
const sm=dep('CandleStrategyManager','./signal-strategy-manager.js'),sh=dep('CandleShadowStrategy','./shadow-strategy.js'),sq=dep('CandleStrategyQualification','./strategy-qualification.js'),fb=dep('CandleSignalFeedback','./signal-feedback.js');
const RULES=Object.freeze({resolved:90,calls:45,blocks:3,perBlock:15,perBlockCalls:10,delta:5,coverage:50,maxCoverageDrop:10});
function evaluate(rows,s,now=Date.now()){
 if(!sm.validRD(s)||!Number.isFinite(now)||now<s.savedAt)throw Error('ต้องเลือกสูตร RD-v1 และเวลาที่ถูกต้อง');
 const selected=sh.read(JSON.stringify(rows)).filter(r=>r.strategyId===s.id);
 const consistent=selected.filter(r=>sm.matches(r,s)&&r.recordedAt<=now&&(!r.outcome||r.outcome.checkedAt<=now));
 const sorted=consistent.slice().sort((a,b)=>a.closedAt-b.closedAt),cohort=[];let end=-Infinity;
 for(const r of sorted){if(r.closedAt<end)continue;cohort.push(r);end=r.targetAt;}
 const done=cohort.filter(fb.resolved),utility=sq.compareAll(done),{main,trial}=utility;
 const blocks=Array.from({length:RULES.blocks},(_,i)=>{const part=cohort.slice(Math.floor(cohort.length*i/RULES.blocks),Math.floor(cohort.length*(i+1)/RULES.blocks));return {index:i+1,start:part[0]?.closedAt??null,end:part.at(-1)?.targetAt??null,total:part.length,...sq.compareAll(part.filter(fb.resolved))};});
 const coverageDrop=main.coverage===null||trial.coverage===null?null:main.coverage-trial.coverage;
 const distribution={up:0,down:0,flat:0};for(const r of done)distribution[r.outcome.actual]++;
 const checks=[
 {name:'ข้อมูลตรงสูตรและสภาวะที่ตรึงไว้',ok:consistent.length===selected.length,detail:`${consistent.length}/${selected.length}`},
 {name:'ผลตรวจไม่ซ้อน ≥90',ok:done.length>=RULES.resolved,detail:done.length},
 {name:'สูตร RD ออกทิศ ≥45',ok:trial.calls>=RULES.calls,detail:trial.calls},
 {name:'แต่ละช่วง ≥15 ผล / RD ออกทิศ ≥10',ok:blocks.every(b=>b.n>=RULES.perBlock&&b.trial.calls>=RULES.perBlockCalls),detail:blocks.map(b=>`${b.n}/${b.trial.calls}`).join(' | ')},
 {name:'คะแนนสุทธิเหนือ SI-v1 ≥5 ต่อ 100 ผล',ok:utility.delta!==null&&utility.delta+1e-9>=RULES.delta,detail:utility.delta},
 {name:'คะแนนสุทธิ RD สูงกว่าการงดทุกครั้ง (>0)',ok:trial.score!==null&&trial.score>0,detail:trial.score},
 {name:'ไม่ด้อยกว่า SI-v1 และไม่ติดลบทั้ง 3 ช่วง',ok:blocks.every(b=>b.delta!==null&&b.delta>=0&&b.trial.score>=0),detail:blocks.map(b=>b.delta===null?'—':`${b.delta.toFixed(1)} / ${b.trial.score.toFixed(1)}`).join(' | ')},
 {name:'Coverage RD ≥50%',ok:trial.coverage!==null&&trial.coverage>=RULES.coverage,detail:trial.coverage},
 {name:'Coverage ลดจาก SI-v1 ไม่เกิน 10 จุด',ok:coverageDrop!==null&&coverageDrop<=RULES.maxCoverageDrop+1e-9,detail:coverageDrop}];
 const status=!checks[0].ok?'integrity':checks.slice(1,4).some(x=>!x.ok)?'insufficient':checks.every(x=>x.ok)?'review':'not-qualified';
 return {version:VERSION,ruleVersion:METHOD,at:now,rules:RULES,strategy:JSON.parse(JSON.stringify(s)),status,selected:selected.length,inconsistent:selected.length-consistent.length,nonoverlap:cohort.length,overlap:sorted.length-cohort.length,resolved:done.length,pending:cohort.length-done.length,distribution,utility,blocks,checks,competitionCandidate:status==='review',approvalAllowed:false};
}
const api={evaluate,RULES};root.CandleRDQualification=api;if(typeof module!=='undefined')module.exports=api;if(typeof document==='undefined')return;
const $=id=>document.getElementById(id);if(!$('rqSection'))return;
const labels={review:'เข้าเกณฑ์เบื้องต้น • พร้อมพิจารณาเข้าแข่งขัน RD ในรุ่นถัดไป',integrity:'ข้อมูลไม่สอดคล้อง • ห้ามสรุป',insufficient:'ข้อมูลยังไม่เพียงพอ','not-qualified':'ยังไม่เข้าเกณฑ์เบื้องต้น'};
const bucket={up:'ขาขึ้น',down:'ขาลง',flat:'ออกข้าง',high:'ผันผวนสูง',normal:'ผันผวนปกติ',low:'ผันผวนต่ำ'};
const fmt=x=>x==null?'—':typeof x==='number'?x.toFixed(1):String(x),date=x=>x==null?'—':new Date(x).toLocaleString('th-TH');let current=null;
function table(id,data){const b=$(id);b.replaceChildren();for(const row of data){const tr=document.createElement('tr');for(const v of row){const td=document.createElement('td');td.textContent=v;tr.append(td);}b.append(tr);}}
function clear(){current=null;$('rqExport').disabled=true;$('rqCounts').textContent='';for(const id of ['rqMetrics','rqBlocks','rqChecks'])table(id,[]);}
function render(){clear();try{const ss=sm.read(localStorage.getItem(STRATEGIES)).filter(sm.validRD),rr=sh.read(localStorage.getItem(SHADOW)),sel=$('rqSelect'),prev=sel.value;sel.replaceChildren();for(const s of ss){const o=document.createElement('option');o.value=s.id;o.textContent=`${s.name} · ${bucket[s.bucket]} · ${s.recipeId}`;sel.append(o);}if(ss.some(s=>s.id===prev))sel.value=prev;const s=ss.find(s=>s.id===sel.value);if(!s){$('rqStatus').textContent='ยังไม่มีสูตร RD-v1 • ลงทะเบียนในห้องค้นหาสูตรแล้วสะสม Shadow';return;}const v=evaluate(rr,s);current=v;const m=v.utility;$('rqStatus').textContent=labels[v.status];$('rqCounts').textContent=`${JSON.parse(s.key).join(' / ')} • ${bucket[s.bucket]} • ทั้งหมด ${v.selected} • ไม่ตรงสูตร ${v.inconsistent} • ตัดซ้อน ${v.overlap} • ตรวจผล ${v.resolved} • รอผล ${v.pending} • ผลจริง ขึ้น ${v.distribution.up} / ลง ${v.distribution.down} / ออกข้าง ${v.distribution.flat}`;
 table('rqMetrics',[['SI-v1',m.main],['RD-v1',m.trial]].map(([n,x])=>[n,`${x.wins}/${x.calls}`,x.wrong,x.hold,fmt(x.accuracy),fmt(x.coverage),fmt(x.score)]).concat([['งดทุกครั้ง (อ้างอิง)', '0/0',0,v.resolved,'—',v.resolved?'0.0':'—',v.resolved?'0.0':'—']]));
 table('rqBlocks',v.blocks.map(b=>[b.index,date(b.start),date(b.end),`${b.n}/${b.total}`,b.trial.calls,fmt(b.main.score),fmt(b.trial.score),fmt(b.delta)]));table('rqChecks',v.checks.map(c=>[c.name,c.ok?'ผ่าน':'ยังไม่ผ่าน',fmt(c.detail)]));$('rqExport').disabled=false;
 }catch(e){clear();$('rqStatus').textContent='ประเมินไม่ได้: '+e.message;}}
$('rqSelect').onchange=render;$('rqRefresh').onclick=render;$('rqExport').onclick=()=>{render();if(!current)return;const u=URL.createObjectURL(new Blob([JSON.stringify({kind:'rd-qualification',...current},null,2)],{type:'application/json'})),a=document.createElement('a');a.href=u;a.download='CANDLE-rd-qualification.json';a.click();setTimeout(()=>URL.revokeObjectURL(u),1000);};render();let raw=null;setInterval(()=>{if(document.hidden)return;const r=localStorage.getItem(SHADOW)+'\n'+localStorage.getItem(STRATEGIES);if(r!==raw){raw=r;render();}},15000);root.addEventListener('storage',e=>{if([SHADOW,STRATEGIES].includes(e.key))render();});
})(typeof globalThis!=='undefined'?globalThis:this);
