/* Read-only diagnostics for prospective ML journal. No network or model changes. */
(function(root){'use strict';
const D=['up','down','flat'],L={up:'ขึ้น',down:'ลง',flat:'ออกข้าง'},HIGH=.7;
function inspect(rows,now=Date.now()){
 const clean=[],seen=new Set();let invalid=0,duplicates=0;
 for(const r of rows){try{const x=root.CandleStatsAdvanced.clean(r,now),k=root.CandlePredictionStats.identity(x);if(seen.has(k)){duplicates++;continue;}seen.add(k);clean.push(x);}catch{invalid++;}}
 const resolved=clean.filter(r=>r.status==='correct'||r.status==='wrong'),n=resolved.length,wrong=resolved.filter(r=>r.status==='wrong'),matrix=D.map(p=>D.map(a=>resolved.filter(r=>r.pred===p&&r.actual===a).length));
 const metric=rs=>{const count=rs.length,correct=rs.filter(r=>r.status==='correct').length;return {n:count,correct,wrong:count-correct,accuracy:count?correct/count:null,confidence:count?rs.reduce((s,r)=>s+Math.max(...r.prob),0)/count:null,brier:count?rs.reduce((s,r)=>s+r.prob.reduce((q,p,i)=>q+(p-Number(D[i]===r.actual))**2,0),0)/count:null};};
 const bins=[[0,.5],[.5,.7],[.7,.85],[.85,1.000001]].map(([lo,hi])=>({lo,hi:Math.min(hi,1),...metric(resolved.filter(r=>Math.max(...r.prob)>=lo&&Math.max(...r.prob)<hi))}));
 const types=[];for(const p of D)for(const a of D)if(p!==a)types.push({pred:p,actual:a,n:matrix[D.indexOf(p)][D.indexOf(a)]});types.sort((a,b)=>b.n-a.n);
 const high=metric(resolved.filter(r=>Math.max(...r.prob)>=HIGH));
 const overlaps=resolved.slice().sort((a,b)=>a.closedAt-b.closedAt).reduce((s,r)=>({end:Math.max(s.end,r.target),n:s.n+Number(r.closedAt<s.end)}),{end:-Infinity,n:0}).n;
 const total=metric(resolved);return {clean,resolved,invalid,duplicates,n,wrong:wrong.length,matrix,bins,types,high,total,overlaps,pending:clean.filter(r=>r.status==='pending').length,excluded:clean.filter(r=>['tie','unverifiable'].includes(r.status)).length};
}
function groups(rows,now=Date.now()){const m=new Map();for(const r of rows){try{const x=root.CandleStatsAdvanced.clean(r,now),k=root.CandlePredictionStats.group(x);if(!m.has(k))m.set(k,[]);m.get(k).push(x);}catch{}}return [...m.values()].map(rs=>({r:rs[0],...inspect(rs,now)}));}
function research(rows,now=Date.now()){const a=inspect(rows,now);return {format:'CANDLE_AI_ML_ERROR_RESEARCH',version:1,exportedAt:new Date(now).toISOString(),warning:'Resolved journal records only; not a training dataset. No feature vectors. Imported results are not independently verified.',records:a.resolved};}
const api={inspect,groups,research};root.CandleMLErrors=api;if(typeof module!=='undefined')module.exports=api;if(typeof document==='undefined')return;
const $=id=>document.getElementById(id),pct=x=>x==null?'—':(100*x).toFixed(1)+'%',stamp=t=>new Intl.DateTimeFormat('th-TH',{timeZone:'Asia/Bangkok',dateStyle:'short',timeStyle:'short'}).format(t);let selected=[];
function table(id,head,rows){const b=$(id);b.replaceChildren();if(!rows.length){b.textContent='ยังไม่มีผลที่ตรวจสอบได้';return;}const t=document.createElement('table'),h=t.createTHead().insertRow();head.forEach(v=>{const th=document.createElement('th');th.textContent=v;h.append(th);});const body=t.createTBody();for(const row of rows){const tr=body.insertRow();for(const v of row)tr.insertCell().textContent=v;}b.append(t);}
function render(rs,all){selected=rs;const a=inspect(rs),r=a.clean[0];$('errScope').textContent=r?`${r.pair} • ${r.frame} • ${r.provider} • ${r.horizon} แท่ง • ±${r.threshold}% • ${r.model}`:'ยังไม่มีกลุ่มสถิติ';for(const [id,v] of Object.entries({errN:a.n,errWrong:a.wrong,errHigh:a.high.wrong,errBrier:a.total.brier==null?'—':a.total.brier.toFixed(3)}))$(id).textContent=v;
 $('errNote').textContent=`รอผล ${a.pending} • ไม่นับเสมอ/ตรวจไม่ได้ ${a.excluded} • ผิดรูปแบบ ${a.invalid} • ซ้ำ ${a.duplicates} • ช่วงเป้าหมายทับซ้อน ${a.overlaps} รายการ`;
 const top=a.types[0];let msg=!a.n?'ยังไม่มีผลที่ตรวจสอบได้ กรุณาเก็บสถิติและตรวจผลจากแท่งปิดก่อน':a.n<30?'ตัวอย่างยังน้อย ไม่ควรสรุปว่าโมเดลมีจุดอ่อนถาวร':'ผลเฉพาะตัวอย่างที่เลือกบันทึก ไม่ยืนยันสาเหตุของความผิดพลาด';if(top.n){const leaders=a.types.filter(t=>t.n===top.n);msg+=` • รูปแบบที่ผิดบ่อยสุด${leaders.length>1?' (เสมอกัน)':''}: `+leaders.map(t=>`ทาย${L[t.pred]} แต่จริง${L[t.actual]} (${t.n} ครั้ง)`).join(' / ');}if(a.high.wrong)msg+=` • มีคำทำนายผิดที่คะแนนสูงตั้งแต่ 70% จำนวน ${a.high.wrong} ครั้ง`; $('errSummary').textContent=msg;
 table('errMatrix',['ทาย / จริง',...D.map(d=>L[d])],a.n?D.map((d,i)=>[L[d],...a.matrix[i]]):[]);
 table('errBins',['คะแนนทิศเด่น','ตรวจได้','ผิด','แม่นยำ','คะแนนเฉลี่ย','ส่วนต่างคะแนน−แม่นยำ'],a.n?a.bins.map(b=>[`${Math.round(b.lo*100)}–${b.hi===1?'100':Math.round(b.hi*100)+' (ไม่รวม)'}%`,b.n,b.wrong,pct(b.accuracy),pct(b.confidence),b.n?((b.confidence-b.accuracy)*100).toFixed(1)+' จุด':'—']):[]);
 table('errGroups',['สินทรัพย์ / กรอบ','เงื่อนไข','ตรวจได้','ผิด','แม่นยำ','Brier'],groups(all).map(g=>[g.r.pair+' / '+g.r.frame,g.r.provider+' • '+g.r.horizon+' แท่ง ±'+g.r.threshold+'% • '+g.r.model,g.n,g.wrong,pct(g.total.accuracy),g.total.brier==null?'—':g.total.brier.toFixed(3)]));
 const bad=a.resolved.filter(r=>r.status==='wrong').sort((a,b)=>b.target-a.target).slice(0,20);table('errCases',['เวลาเป้าหมาย (ไทย)','ทาย / จริง','คะแนนทิศเด่น','ราคาเปลี่ยน'],bad.map(r=>[stamp(r.target),L[r.pred]+' / '+L[r.actual],pct(Math.max(...r.prob)),r.ret.toFixed(3)+'%']));$('errExport').disabled=!a.n;
}
$('errExport').onclick=()=>{const blob=new Blob([JSON.stringify(research(selected),null,2)],{type:'application/json'}),url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download='CANDLE_AI_ML_error_research.json';document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),3000);};api.render=render;
})(typeof globalThis!=='undefined'?globalThis:this);
