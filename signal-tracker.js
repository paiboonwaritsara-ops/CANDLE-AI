/* ST-01–08: immutable first observation per closed candle and target settings. Local only. */
(function(root){'use strict';
const STORE='candle.signal.tracker.v1',LIMIT=2000,F=Number.isFinite,states=['up','down','hold'];
const group=x=>JSON.stringify([x.pair,x.frame,x.provider,x.interval,x.horizon,x.threshold]);
const id=x=>JSON.stringify([group(x),x.closedAt]);
function capture(s,r,now=Date.now()){
 if(!s||!r||s.mode!=='market'||s.state!=='ok'||s.blocked||!states.includes(r.state)||!Array.isArray(r.evidence)||!r.evidence.length)return null;
 if(![s.pair,s.frame,s.provider].every(x=>typeof x==='string'&&x.length>0)||!F(now)||!F(s.closedAt)||!Number.isInteger(s.interval)||s.interval<=0||!Number.isInteger(s.horizon)||s.horizon<1||s.horizon>100||!F(s.threshold)||s.threshold<0||s.threshold>100)return null;
 if(now<s.closedAt||now>=s.closedAt+s.interval||!['pair','frame','provider','closedAt','horizon','threshold'].every(k=>r[k]===s[k]))return null;
 const b=s.candles?.at(-1);if(!b||b.time+s.interval!==s.closedAt||!F(b.close)||b.close<=0)return null;
 const row={pair:s.pair,frame:s.frame,provider:s.provider,interval:s.interval,horizon:s.horizon,threshold:s.threshold,closedAt:s.closedAt,recordedAt:now,targetAt:s.closedAt+s.interval*s.horizon,entry:b.close,state:r.state,reason:String(r.reason||'').slice(0,500),evidence:r.evidence.slice(0,12).map(e=>({name:String(e.name).slice(0,100),dir:String(e.dir).slice(0,30),detail:String(e.detail).slice(0,500)})),warnings:(r.warnings||[]).slice(0,10).map(x=>String(x).slice(0,300)),outcome:null};row.id=id(row);return row;
}
function add(rows,row){if(!row)return {rows,status:'invalid'};if(rows.some(x=>x.id===row.id))return {rows,status:'duplicate'};if(rows.length>=LIMIT)return {rows,status:'full'};return {rows:[...rows,row],status:'saved'};}
function resolve(rows,s,now=Date.now()){
 if(!s||s.mode!=='market'||s.state!=='ok'||s.blocked||!F(s.closedAt)||!F(s.interval)||s.interval<=0||s.closedAt>now||now-s.closedAt>2*s.interval||!Array.isArray(s.candles))return rows;
 const map=new Map(),bad=new Set();for(const c of s.candles){if(!F(c.time)||!F(c.close)||c.close<=0)continue;const t=c.time+s.interval;if(t>s.closedAt||t>now)continue;if(map.has(t))bad.add(t);map.set(t,c.close);}
 let changed=false;const next=rows.map(r=>{if(r.outcome||r.pair!==s.pair||r.frame!==s.frame||r.provider!==s.provider||r.interval!==s.interval||r.targetAt>now||r.targetAt>s.closedAt||r.recordedAt>=r.targetAt)return r;
 // Require the original candle and every following closed candle. Never substitute nearest price.
 if(bad.has(r.closedAt)||map.get(r.closedAt)!==r.entry)return r;
 for(let i=1;i<=r.horizon;i++){const t=r.closedAt+i*r.interval;if(bad.has(t)||!map.has(t))return r;}
 const exit=map.get(r.targetAt),pct=100*(exit/r.entry-1),tol=1e-9,actual=pct>r.threshold+tol?'up':pct< -r.threshold-tol?'down':'flat';changed=true;return {...r,outcome:{price:exit,pct,actual,correct:r.state==='hold'?null:r.state===actual,checkedAt:now}};
 });return changed?next:rows;
}
function stats(rows){const resolved=rows.filter(r=>r.outcome),calls=resolved.filter(r=>r.state!=='hold'),wins=calls.filter(r=>r.outcome.correct===true).length,non=[],last=new Map();for(const r of calls.slice().sort((a,b)=>a.closedAt-b.closedAt)){const g=group(r);if(r.closedAt<(last.get(g)??-Infinity))continue;non.push(r);last.set(g,r.targetAt);}
 const nonWins=non.filter(r=>r.outcome.correct===true).length;return {total:rows.length,pending:rows.length-resolved.length,resolved:resolved.length,hold:rows.filter(r=>r.state==='hold').length,holdResolved:resolved.length-calls.length,calls:calls.length,wins,accuracy:calls.length?100*wins/calls.length:null,coverage:resolved.length?100*calls.length/resolved.length:null,non:non.length,nonWins,nonAccuracy:non.length?100*nonWins/non.length:null};}
const api={capture,add,resolve,stats,group,LIMIT};root.CandleSignalTracker=api;if(typeof module!=='undefined')module.exports=api;if(typeof document==='undefined')return;
const $=id=>document.getElementById(id),panel=$('stSection');if(!panel)return;
const label={up:'ขึ้น',down:'ลง',flat:'ออกข้าง',hold:'งดสรุป'},date=x=>new Date(x).toLocaleString('th-TH'),percent=x=>x===null?'—':x.toFixed(2)+'%';let rows=[],ready=false;
function read(){const raw=localStorage.getItem(STORE);const a=raw?JSON.parse(raw):[];if(!Array.isArray(a)||a.length>LIMIT||a.some(r=>!r||typeof r.id!=='string'||!states.includes(r.state)||!F(r.closedAt)||!F(r.targetAt)||!F(r.entry)))throw Error('คลังสัญญาณมีรูปแบบไม่ถูกต้อง');return a;}
function save(a){localStorage.setItem(STORE,JSON.stringify(a));rows=a;}
function status(t){$('stStatus').textContent=t;}
function render(){const select=$('stGroup'),previous=select.value,groups=[...new Map(rows.map(r=>[group(r),r])).entries()];select.replaceChildren();for(const [k,r] of groups){const op=document.createElement('option');op.value=k;op.textContent=`${r.pair} / ${r.frame} / ${r.provider} · ${r.horizon} แท่ง ±${r.threshold}%`;select.append(op);}if(groups.some(([k])=>k===previous))select.value=previous;else{let s;try{s=root.CandleRiskSnapshot?.()}catch{}if(s&&groups.some(([k])=>k===group(s)))select.value=group(s);}
 const chosen=rows.filter(r=>group(r)===select.value),v=stats(chosen);$('stSummary').textContent=`ทั้งหมด ${v.total} • ตรวจผลแล้ว ${v.resolved} • รอผล/ข้อมูล ${v.pending} • งดสรุป ${v.hold} (ตรวจผลแล้ว ${v.holdResolved})`; $('stMetrics').textContent=`ทิศทางถูก ${v.wins}/${v.calls} (${percent(v.accuracy)}) • อัตราการออกทิศทางในชุดตรวจผล ${percent(v.coverage)} • ชุดไม่ซ้อน ${v.nonWins}/${v.non} (${percent(v.nonAccuracy)})`; $('stCaution').textContent=v.non<30?'ตัวอย่างไม่ซ้อนยังน้อยกว่า 30 • ยังไม่ใช้รับรองความแม่นยำ':'เป็นผลสังเกตย้อนหลังจากครั้งที่กดบันทึก ไม่ใช่การรับรองความแม่นยำ';
 const body=$('stRows');body.replaceChildren();for(const r of chosen.slice().sort((a,b)=>b.closedAt-a.closedAt).slice(0,30)){const tr=document.createElement('tr');for(const x of [date(r.closedAt),label[r.state],r.entry.toFixed(2),date(r.targetAt),r.outcome?`${label[r.outcome.actual]} (${r.outcome.pct.toFixed(3)}%)`:'รอผล/ข้อมูล',r.outcome?(r.state==='hold'?'ไม่ให้คะแนน':r.outcome.correct?'ถูก':'ผิด'):'—']){const td=document.createElement('td');td.textContent=x;tr.append(td);}body.append(tr);} $('stExport').disabled=!rows.length;$('stCapacity').textContent=`คลังในเครื่อง ${rows.length}/${LIMIT} • แสดง 30 รายการล่าสุดของกลุ่ม`;
}
function refresh(manual=false){if(!ready)return;try{rows=read();const next=resolve(rows,root.CandleRiskSnapshot?.());if(next!==rows){save(next);status('ตรวจผลจากแท่งปิดตรงเวลาแล้ว');render();}else if(manual){render();status('ตรวจแล้ว • รายการที่ยังไม่มีแท่งครบหรือกราฟไม่ตรงกลุ่มจะคงรอผล');}}catch(e){status('ตรวจผลไม่ได้: '+e.message);}}
try{rows=read();ready=true;render();}catch(e){status('เปิดคลังไม่ได้: '+e.message+' • ไม่เขียนทับข้อมูลเดิม');}
document.addEventListener('candle:signal-evaluated',e=>{if(!ready)return;try{rows=read();const row=capture(e.detail.snapshot,e.detail.result,e.detail.at),v=add(rows,row);if(v.status==='saved'){save(v.rows);render();$('stGroup').value=group(row);render();status('บันทึกผลครั้งแรกก่อนรู้ผลจริงแล้ว');}else status(({invalid:'ไม่บันทึก: ต้องเป็นหลักฐานตลาดจริงบนแท่งล่าสุดที่ยังไม่ถึงแท่งถัดไป',duplicate:'บันทึกแท่งและกลุ่มนี้แล้ว • รักษาผลแรก ไม่แก้ย้อนหลัง',full:'คลังเต็ม • ส่งออกข้อมูลก่อน ยังไม่ลบประวัติเดิม'})[v.status]);refresh();}catch(err){status('บันทึกไม่ได้: '+err.message);}});
$('stGroup').onchange=render;$('stCheck').onclick=()=>refresh(true);$('stExport').onclick=()=>{try{rows=read();const u=URL.createObjectURL(new Blob([JSON.stringify({version:'0.2.14',kind:'signal-performance',exportedAt:Date.now(),rows},null,2)],{type:'application/json'})),a=document.createElement('a');a.href=u;a.download='CANDLE-signal-performance.json';a.click();setTimeout(()=>URL.revokeObjectURL(u),1000);}catch(e){status('ส่งออกไม่ได้: '+e.message);}};
setInterval(()=>{if(!document.hidden)refresh();},15000);document.addEventListener('visibilitychange',()=>{if(!document.hidden)refresh(true)});root.addEventListener('storage',e=>{if(e.key===STORE&&ready)try{rows=read();render()}catch(err){status(err.message)}});
})(typeof globalThis!=='undefined'?globalThis:this);
