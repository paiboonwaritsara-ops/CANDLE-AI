/* SI-01–08. Descriptive evidence, no trading orders or calibrated probabilities. */
(function(root){'use strict';
const LABEL={up:'ขาขึ้น',down:'ขาลง',flat:'เป็นกลาง',mixed:'ขัดแย้ง',unknown:'ไม่มีข้อมูล'};
const keys=['up','down','flat'],finite=Number.isFinite,fmt=x=>finite(x)?x.toFixed(2):'—';
const direction=(v,t)=>v>t?'up':v< -t?'down':'flat';
function winner(p){if(!p||!keys.every(k=>finite(p[k])&&p[k]>=0&&p[k]<=100)||Math.abs(keys.reduce((s,k)=>s+p[k],0)-100)>1)return 'unknown';const a=keys.slice().sort((x,y)=>p[y]-p[x]);return p[a[0]]-p[a[1]]>=10?a[0]:'flat';}
function mlGate(m){return !!m&&finite(m.paired)&&m.paired>=30&&[m.pairedML,m.pairedOld,m.pairedMLBrier,m.pairedOldBrier].every(finite)&&m.pairedML>m.pairedOld&&m.pairedMLBrier<m.pairedOldBrier&&winner(m.pct)!=='unknown';}
function analyze(s,n,deps,now=Date.now()){
 const evidence=[],warnings=[];let regime=null;const add=(name,dir,detail,vote=false)=>evidence.push({name,dir,detail,vote});
 const out=(state,reason)=>({state,reason,evidence,warnings,regime,pair:s?.pair||null,frame:s?.frame||null,provider:s?.provider||null,closedAt:s?.closedAt||null,horizon:s?.horizon??null,threshold:s?.threshold??null});
 if(!s||s.mode!=='market')return out('hold','เลือกข้อมูลตลาดอ้างอิงจริงก่อน ไม่สรุปจาก Demo หรือ CSV');
 if(s.blocked||s.state!=='ok'||!finite(s.closedAt)||!finite(s.interval)||s.interval<=0||s.closedAt>now||now-s.closedAt>2*s.interval)return out('hold','ข้อมูลตลาดยังไม่พร้อม เก่า หรือไม่ตรงกับตลาดที่เลือก');
 let r=Array.isArray(s.candles)?s.candles.slice(-300):[];if(r.length<60)return out('hold','ต้องมีแท่งปิดอย่างน้อย 60 แท่ง');
 if(!r.every((x,i)=>finite(x.time)&&[x.open,x.high,x.low,x.close].every(v=>finite(v)&&v>0)&&x.high>=Math.max(x.open,x.close)&&x.low<=Math.min(x.open,x.close)&&(!i||x.time>r[i-1].time))||r.at(-1).time+s.interval!==s.closedAt)return out('hold','เวลา/ราคาแท่งไม่สอดคล้องกับข้อมูลล่าสุด');
 let start=r.length-1;while(start>0&&r[start].time-r[start-1].time===s.interval)start--;r=r.slice(start);if(r.length<60)return out('hold','ต้องมีแท่งปิดต่อเนื่องอย่างน้อย 60 แท่ง (ไม่ข้ามช่องว่างตลาด)');
 const f=deps.E.features(r).at(-1),c=r.at(-1).close,atr=deps.R.volatility(r,s.interval),gap=100*(f.e9/f.e21-1),mom=100*(c/r.at(-4).close-1);
 const trend=direction(gap,.1),momentum=f.rsi>=55&&mom>0?'up':f.rsi<=45&&mom<0?'down':'flat';
 add('EMA 9/21',trend,`ส่วนต่าง ${fmt(gap)}% • EMA9 ${fmt(f.e9)} / EMA21 ${fmt(f.e21)}`,true);
 add('RSI + โมเมนตัม 3 แท่ง',momentum,`RSI ${fmt(f.rsi)} • ราคาเปลี่ยน ${fmt(mom)}%`,true);
 const pats=deps.P.detectAt(r,r.length-1),ds=[...new Set(pats.map(x=>deps.P.catalog[x.id]?.direction).filter(x=>x==='up'||x==='down'))];
 add('รูปแบบแท่งล่าสุด',ds.length>1?'mixed':ds[0]||'flat',pats.map(x=>deps.P.catalog[x.id]?.name).filter(Boolean).join(', ')||'ไม่พบรูปแบบตามกฎ',true);
 const zones=deps.SR.nearby(deps.SR.levels(r),c),sup=zones.find(x=>x.role==='support'),res=zones.find(x=>x.role==='resistance');
 add('แนวรับ / แนวต้าน','flat',`แนวรับ ${fmt(sup?.price)} • แนวต้าน ${fmt(res?.price)} (pivot ยืนยันแล้ว)`);
 regime={method:'RI-v1',closedAt:s.closedAt,trend,volatility:['high','normal','low'].includes(atr.level)?atr.level:'unknown'};
 add('สภาวะตลาด',trend,`แนวโน้มจาก EMA • ATR ${fmt(atr.pct)}% • ความผันผวน ${atr.level||'unknown'}`);
 if(atr.level==='high')warnings.push('ความผันผวนสูงตามอันดับ ATR ย้อนหลัง');
 if(f.rsi>=70||f.rsi<=30)warnings.push('RSI อยู่ในเขตสุดโต่ง ไม่ได้ยืนยันการกลับตัว');
 const ml=mlGate(s.ml),md=ml?winner(s.ml.pct):'unknown';
 add('ML (ผลเปรียบเทียบเดิม)',md,ml?`คู่ทดสอบ ${s.ml.paired} • Accuracy ${fmt(s.ml.pairedML)}% / อ้างอิง ${fmt(s.ml.pairedOld)}% • Brier ดีกว่าค่าอ้างอิง`:'งดใช้ทิศ ML: ต้องมีคู่ทดสอบ ≥30 และ Accuracy/Brier ดีกว่าสถิติอ้างอิงทั้งคู่',ml);
 const newsKey={XAUUSD:'gold',XBTUSD:'btc',ETHUSD:'eth',SOLUSD:'sol'}[s.pair];
 let news='ยังไม่มีข่าวล่าสุดที่ตรงสินทรัพย์และเวลาแท่ง';
 if(newsKey&&n?.key===newsKey&&Array.isArray(n.rows)&&deps.N){const recent=n.rows.filter(x=>finite(x.seen)&&x.seen<=s.closedAt&&x.seen>=s.closedAt-86400000&&finite(x.retrieved)&&x.retrieved<=now);if(recent.length){const z=deps.N.summarize(newsKey,recent,s.closedAt);news=`พาดหัว 24 ชม. ก่อนแท่งปิด: หนุน ${z.counts.support} / กดดัน ${z.counts.pressure} / ไม่ชัด ${z.counts.unclear} • ไม่ใช้เป็นคะแนน`;}}
 add('ข่าว (บริบทเท่านั้น)','unknown',news);
 const votes=evidence.filter(e=>e.vote).map(e=>e.dir),up=votes.filter(d=>d==='up').length,down=votes.filter(d=>d==='down').length;
 if(votes.includes('mixed')||(up&&down))return out('hold','หลักฐานทิศทางขัดแย้งกัน');
 if(warnings.length)return out('hold','มีเงื่อนไขเฝ้าระวัง จึงงดสรุปทิศทาง');
 if(!ml)return out('hold','แสดงหลักฐานได้ แต่ยังไม่สรุปทิศทางรวมจนกว่า ML ผ่านเกณฑ์เบื้องต้น');
 if(up>=2&&trend==='up'&&md==='up')return out('up','EMA และ ML สอดคล้องกับหลักฐานที่มี (ไม่ใช่คำสั่งซื้อ)');
 if(down>=2&&trend==='down'&&md==='down')return out('down','EMA และ ML สอดคล้องกับหลักฐานที่มี (ไม่ใช่คำสั่งขาย)');
 return out('hold','หลักฐานยังไม่สอดคล้องเพียงพอ');
}
const api={analyze,winner,mlGate};root.CandleSignal=api;if(typeof module!=='undefined')module.exports=api;if(typeof document==='undefined')return;
const $=id=>document.getElementById(id),btn=$('siRun');if(!btn)return;
let result=null,signature=null,dataSignature=null;function deps(){return {E:root.CandleEngine,P:root.CandlePatterns,SR:root.CandleLevels,R:root.CandleRisk,N:root.CandleDailySummary};}
function snap(){return root.CandleRiskSnapshot?.();}function dataKey(s){return JSON.stringify([s?.mode,s?.pair,s?.frame,s?.provider,s?.closedAt,s?.interval,s?.horizon,s?.threshold,(s?.candles||[]).slice(-300).map(c=>[c.time,c.open,c.high,c.low,c.close])]);}function key(s){return JSON.stringify([dataKey(s),s?.ml]);}
function show(r){$('siResult').textContent=({up:'หลักฐานเอนขาขึ้น',down:'หลักฐานเอนขาลง',hold:'งดสรุปทิศทาง'})[r.state]+' • '+r.reason;$('siContext').textContent=`${r.pair||'—'} / ${r.frame||'—'} / ${r.provider||'—'} • แท่งปิด ${r.closedAt?new Date(r.closedAt).toLocaleString('th-TH'):'—'} • ML เป้าหมาย ${r.horizon??'—'} แท่ง ±${r.threshold??'—'}%`;$('siWarnings').textContent=r.warnings.join(' • ');const body=$('siEvidence');body.replaceChildren();for(const e of r.evidence){let tr=document.createElement('tr');for(const v of [e.name,LABEL[e.dir]||'—',e.detail]){let td=document.createElement('td');td.textContent=v;tr.append(td);}body.append(tr);} $('siExport').disabled=!r.evidence.length;}
btn.onclick=()=>{try{const s=snap();result=analyze(s,root.CandleDailySummary?.snapshot?.(),deps());signature=key(s);dataSignature=dataKey(s);show(result);document.dispatchEvent(new CustomEvent('candle:signal-evaluated',{detail:{snapshot:s,result,at:Date.now()}}));}catch(e){result=null;signature=null;show({state:'hold',reason:'ประเมินไม่ได้: '+e.message,evidence:[],warnings:[]});}};
function invalidate(){if(result){try{const s=snap(),same=key(s)===signature;if(s?.state==='loading'&&dataKey(s)===dataSignature){$('siExport').disabled=true;$('siResult').textContent='กำลังรีเฟรช • แสดงหลักฐานก่อนโหลดชั่วคราว ไม่ใช่ผลใหม่';return;}if(same&&s?.state==='ok'&&!s.blocked){const wasPaused=$('siExport').disabled&&result.evidence.length;if(wasPaused)show(result);return;}}catch{}result=null;signature=null;show({state:'hold',reason:'ชุดข้อมูลหรือผล ML เปลี่ยนแล้ว หรือข้อมูลไม่พร้อม • กดประเมินใหม่',evidence:[],warnings:[]});}}
setInterval(()=>{if(!document.hidden)invalidate();},3000);document.addEventListener('visibilitychange',invalidate);
$('siExport').onclick=()=>{invalidate();if(!result||!result.evidence.length||$('siExport').disabled)return;const u=URL.createObjectURL(new Blob([JSON.stringify({version:'0.2.20a',...result},null,2)],{type:'application/json'})),a=document.createElement('a');a.href=u;a.download='CANDLE-signal-evidence.json';a.click();setTimeout(()=>URL.revokeObjectURL(u),1000);};
})(typeof globalThis!=='undefined'?globalThis:this);
