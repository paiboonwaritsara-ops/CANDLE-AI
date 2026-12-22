/* RA-v1: read-only historical candidate screening; no selection, orders or storage writes. */
(function(root){'use strict';
const VERSION='0.2.21', METHOD='RA-v1', RULES=Object.freeze({minDelta:5,minStrategies:2});
const dep=(n,f)=>root[n]||(typeof module!=='undefined'?require(f):null);
const rc=dep('CandleRegimeComparison','./regime-comparison.js'), sm=dep('CandleStrategyManager','./signal-strategy-manager.js'), sh=dep('CandleShadowStrategy','./shadow-strategy.js'), si=dep('CandleSignal','./signal-intelligence.js'), fb=dep('CandleSignalFeedback','./signal-feedback.js'), rg=dep('CandleRegimeStrategy','./regime-strategy.js');
const label={up:'ขาขึ้น',down:'ขาลง',flat:'ออกข้าง',high:'ผันผวนสูง',normal:'ผันผวนปกติ',low:'ผันผวนต่ำ',unknown:'ไม่ทราบ'};
function assess(s,rows,strategies,deps,now=Date.now()){
 const out={version:VERSION,method:METHOD,at:now,rules:RULES,ready:false,candidate:null,context:null,trend:null,volatility:null,strategies:0,common:0,nonoverlap:0,warnings:[],descriptiveOnly:true};
 const stop=(status,reason)=>({...out,status,reason});
 if(!s||s.mode!=='market'||s.state!=='ok'||s.blocked||!Number.isFinite(now)||!Number.isFinite(s.closedAt)||!Number.isInteger(s.interval)||s.interval<=0||now<s.closedAt||now>=s.closedAt+s.interval||!['pair','frame','provider'].every(k=>typeof s[k]==='string'&&s[k].length)||!Number.isInteger(s.horizon)||s.horizon<1||s.horizon>100||!Number.isFinite(s.threshold)||s.threshold<0||s.threshold>100)return stop('market-not-ready','ต้องโหลดแท่งตลาดจริงล่าสุดที่ยังไม่ถึงแท่งถัดไป');
 const a=si.analyze(s,null,deps,now),m=rg.classify(a);out.context={key:fb.group(s),pair:s.pair,frame:s.frame,provider:s.provider,closedAt:s.closedAt,horizon:s.horizon,threshold:s.threshold,...m};out.warnings=a.warnings.slice();
 if(m.trend==='unknown'||m.volatility==='unknown')return stop('regime-not-ready','จำแนกสภาวะปัจจุบันไม่ได้ • '+a.reason);
 const all=sm.read(JSON.stringify(strategies)),selected=all.filter(x=>x.key===out.context.key&&x.savedAt<=s.closedAt&&x.savedAt<now);out.strategies=selected.length;
 if(selected.length<RULES.minStrategies)return stop('strategies-not-ready','ต้องมีสูตรทดลองที่บันทึกไว้ก่อนแท่งล่าสุดอย่างน้อย 2 สูตรในกลุ่มเดียวกัน');
 // Only already resolved observations known strictly before the current bar closes may inform this screen.
 // Pending observations remain in the common cohort to preserve overlap filtering; late outcomes are masked.
 const checked=sh.read(JSON.stringify(rows));const historical=checked.filter(r=>r.closedAt<s.closedAt&&r.recordedAt<s.closedAt).map(r=>r.outcome&&r.outcome.checkedAt>=s.closedAt?{...r,outcome:null}:r);
 const v=rc.compare(historical,all,out.context.key,selected.map(x=>x.id),now);out.common=v.common;out.nonoverlap=v.nonoverlap;
 if(v.conflicts)return stop('conflict','ข้อมูล Shadow ช่วงร่วมไม่สอดคล้องกัน • งดเสนอสูตร');
 out.trend=v.trend.find(b=>b.key===m.trend)||null;out.volatility=v.volatility.find(b=>b.key===m.volatility)||null;
 if(!out.trend?.ready||!out.volatility?.ready)return stop('samples-not-ready','ยังมีข้อมูลไม่พอในแนวโน้มหรือความผันผวนปัจจุบัน (30 ผลร่วม / 15 ครั้งออกทิศต่อสูตร)');
 const leader=b=>b.metrics.filter(x=>x.rank===1),t=leader(out.trend),u=leader(out.volatility);
 if(t.length!==1||u.length!==1)return stop('tie','อันดับหนึ่งร่วม • ยังไม่มีสูตรเด่นเพียงสูตรเดียว');
 if(t[0].id!==u[0].id)return stop('disagree','สูตรเด่นของแนวโน้มและความผันผวนไม่ตรงกัน • งดเสนอสูตร');
 if(![t[0].delta,u[0].delta].every(d=>Number.isFinite(d)&&d>=RULES.minDelta-1e-9))return stop('no-edge','สูตรอันดับหนึ่งยังไม่เหนือสูตรอ้างอิงอย่างน้อย 5 คะแนนต่อ 100 ผลในทั้งสองมิติ');
 const chosen=selected.find(x=>x.id===t[0].id);out.candidate={id:chosen.id,name:chosen.name,savedAt:chosen.savedAt,trendDelta:t[0].delta,volatilityDelta:u[0].delta};out.ready=true;
 return stop('candidate','พบสูตรเพื่อพิจารณาทดลองเพิ่มเติม • ไม่ใช่การอนุมัติหรือสัญญาณซื้อขาย');
}
const api={assess,RULES};root.CandleRegimeAdvisor=api;if(typeof module!=='undefined')module.exports=api;if(typeof document==='undefined')return;
const $=id=>document.getElementById(id);if(!$('raSection'))return;
let current=null,lastKey=null;const fmt=x=>Number.isFinite(x)?x.toFixed(1):'—';
function key(s){return JSON.stringify([s?.mode,s?.state,s?.blocked,s?.pair,s?.frame,s?.provider,s?.interval,s?.closedAt,s?.horizon,s?.threshold,s?.ml,s?.candles]);}
function read(){return {s:root.CandleRiskSnapshot?.(),r:localStorage.getItem('candle.signal.shadow.v1'),q:localStorage.getItem('candle.signal.strategy.v1')};}
function clear(reason){current=null;lastKey=null;$('raStatus').textContent=reason;$('raContext').textContent='';$('raCandidate').textContent='—';$('raWarnings').textContent='';$('raRows').replaceChildren();$('raExport').disabled=true;}
function draw(v){$('raStatus').textContent=v.reason;const c=v.context;$('raContext').textContent=c?`${c.pair} / ${c.frame} / ${c.provider} • ${c.horizon} แท่ง ±${c.threshold}% • ${new Date(c.closedAt).toLocaleString('th-TH')} • ${label[c.trend]} / ${label[c.volatility]} • สูตร ${v.strategies} • ช่วงร่วมไม่ซ้อน ${v.nonoverlap}`:'';$('raCandidate').textContent=v.candidate?`${v.candidate.name} • เหนือหลัก แนวโน้ม ${fmt(v.candidate.trendDelta)} / ผันผวน ${fmt(v.candidate.volatilityDelta)} คะแนนต่อ 100 ผล`:'ยังไม่เสนอสูตร';$('raWarnings').textContent=v.warnings.join(' • ');const body=$('raRows');body.replaceChildren();for(const b of [v.trend,v.volatility].filter(Boolean)){for(const r of [{name:'สูตรหลักอ้างอิง',rank:null,delta:null,...b.baseline},...b.metrics]){const tr=document.createElement('tr');for(const x of [label[b.key],`${b.resolved}/${b.total}`,r.name,r.rank??'—',`${r.wins}/${r.calls}`,fmt(r.accuracy),fmt(r.coverage),fmt(r.score),fmt(r.delta)]){const td=document.createElement('td');td.textContent=x;tr.append(td);}body.append(tr);}}$('raExport').disabled=!v.context;}
function run(){try{const {s,r,q}=read(),now=Date.now();current=assess(s,sh.read(r),sm.read(q),{E:root.CandleEngine,P:root.CandlePatterns,SR:root.CandleLevels,R:root.CandleRisk},now);lastKey=JSON.stringify([key(s),r,q]);draw(current);}catch(e){clear('ประเมินไม่ได้: '+e.message);}}
function invalidate(){if(!current)return;try{const {s,r,q}=read(),now=Date.now();if(JSON.stringify([key(s),r,q])!==lastKey||!s||now<s.closedAt||now>=s.closedAt+s.interval)clear('ข้อมูลหรือสูตรเปลี่ยนแล้ว • กดประเมินใหม่');}catch(e){clear('ข้อมูลไม่พร้อม • กดประเมินใหม่');}}
$('raRun').onclick=run;$('raExport').onclick=()=>{invalidate();if(!current?.context)return;const u=URL.createObjectURL(new Blob([JSON.stringify({kind:'regime-candidate-advisor',...current},null,2)],{type:'application/json'})),a=document.createElement('a');a.href=u;a.download='CANDLE-regime-advisor.json';a.click();setTimeout(()=>URL.revokeObjectURL(u),1000);};
document.addEventListener('visibilitychange',invalidate);root.addEventListener('storage',invalidate);setInterval(()=>{if(!document.hidden)invalidate();},5000);
})(typeof globalThis!=='undefined'?globalThis:this);
