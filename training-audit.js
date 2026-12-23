/* B3-03: manual read-only ML readiness, chronological reference split and result audit. */
(function(root){'use strict';
const N=Number.isFinite, pos=x=>N(x)&&x>0, integer=x=>Number.isSafeInteger(x)&&x>=0;
const valid=c=>c&&Number.isSafeInteger(c.time)&&c.time>0&&['open','high','low','close'].every(k=>pos(c[k]))&&c.high>=Math.max(c.open,c.low,c.close)&&c.low<=Math.min(c.open,c.close);
function referenceSplit(s,now=Date.now()){
 if(!s||!['market','csv','demo'].includes(s.mode)||!Array.isArray(s.candles)||s.candles.length>3000||!Number.isSafeInteger(s.horizon)||s.horizon<1||s.horizon>100||!N(s.threshold)||s.threshold<0||!pos(now))throw Error('ชุดข้อมูลหรือการตั้งค่าไม่ครบ');
 const a=s.candles,h=s.horizon,step=s.interval,market=s.mode==='market';
 if(market&&(!Number.isSafeInteger(step)||step<=0||!pos(s.closedAt)))throw Error('ไม่พบช่วงเวลา/เวลาปิดตลาด');
 if(a.some((c,i)=>!valid(c)||(i>0&&c.time<=a[i-1].time)))throw Error('ราคาไม่ถูกต้องหรือเวลาแท่งซ้ำ/ย้อน');
 if(market&&a.some(c=>c.time+step>now||c.time+step>s.closedAt))throw Error('พบแท่งที่ยังไม่ปิดตามเวลาที่รายงาน');
 const candidates=[];let gaps=0,tail=0,warmup=0;
 for(let i=0;i<a.length;i++){
  if(!i||!market||a[i].time-a[i-1].time!==step)tail=1;else tail++;
  if(i<20||market&&tail<21){warmup++;continue;}
  if(i+h>=a.length)continue;
  if(market&&a[i+h].time-a[i].time!==h*step){gaps++;continue;}
  // All intervening steps must match, not just the sum.
  if(market&&a.slice(i+1,i+h+1).some((c,j)=>c.time-a[i+j].time!==step)){gaps++;continue;}
  const pct=(a[i+h].close/a[i].close-1)*100;
  if(!N(pct))throw Error('ผลตอบแทนไม่เป็นตัวเลข');
  candidates.push({at:a[i].time+(market?step:0),target:a[i+h].time+(market?step:0),label:pct>s.threshold?0:pct< -s.threshold?1:2});
 }
 // Reference only: chronological 70/30 by candidate count; purge labels reaching test start.
 const cut=Math.floor(candidates.length*.7),test=candidates.slice(cut),before=candidates.slice(0,cut),boundary=test[0]?.at??null;
 const train=boundary===null?[]:before.filter(r=>r.target<boundary),counts=[0,0,0];train.forEach(r=>counts[r.label]++);
 return {n:a.length,capped:a.length===3000,candidates:candidates.length,warmup,gaps,train:train.length,test:test.length,purged:before.length-train.length,counts,trainLastTarget:train.at(-1)?.target??null,testStart:boundary,isolated:!!(train.length&&test.length&&train.at(-1).target<boundary),latestTail:market?tail:null};
}
function readiness(s,ml,engine){
 if(!ml||typeof ml.readiness!=='function'||!engine)throw Error('ไม่พบตัวตรวจความพร้อม ML เดิม');
 // Work on copies; never call evaluate or modify the snapshot/market.
 const opts={horizon:s.horizon,threshold:s.threshold,interval:s.mode==='market'?s.interval:undefined};
 const r=ml.readiness(s.candles.map(c=>({...c})),opts,engine);
 if(!r||typeof r.ok!=='boolean'||![r.train,r.test,r.skipped].every(integer)||!Array.isArray(r.counts)||r.counts.length!==3||!r.counts.every(integer)||r.counts.reduce((a,b)=>a+b,0)!==r.train)throw Error('ผลตรวจความพร้อมเดิมไม่ครบหรือยอดไม่ตรง');
 const minimum=r.train>=60&&r.test>=20&&r.counts.every(v=>v>=5);
 return {ok:r.ok,minimum,train:r.train,test:r.test,counts:[...r.counts],skipped:r.skipped};
}
function result(s,matrix){
 if(s.blocked!==false||!s.ml)return {status:'unavailable'};
 const m=s.ml;
 if(!integer(m.test)||m.test===0||!N(m.accuracy)||m.accuracy<0||m.accuracy>100)return {status:'invalid'};
 if(!Array.isArray(matrix)||matrix.length!==3||matrix.some(r=>!Array.isArray(r)||r.length!==3||!r.every(integer)))return {status:'unknown',test:m.test,accuracy:m.accuracy};
 const total=matrix.flat().reduce((a,b)=>a+b,0),correct=matrix.reduce((a,r,i)=>a+r[i],0),accuracy=total?100*correct/total:null;
 return {status:total===m.test&&accuracy!==null&&Math.abs(accuracy-m.accuracy)<=.051?'consistent':'mismatch',total,correct,test:m.test,accuracy,reported:m.accuracy};
}
if(typeof module!=='undefined')module.exports={referenceSplit,readiness,result};
if(typeof document==='undefined')return;
const $=id=>document.getElementById(id);if(!$('taPanel'))return;
const put=(id,v)=>$(id).textContent=String(v),time=t=>t===null?'—':new Date(t).toLocaleString('th-TH');
const fields=['taSource','taFeed','taCounts','taClasses','taReady','taReference','taBoundary','taResult','taOriginal','taTime'];
function inspect(){fields.forEach(k=>put(k,'—'));try{
 const s=root.CandleAdaptiveSnapshot?.(),ref=referenceSplit(s,Date.now());
 put('taSource',`${s.mode} | ${s.pair||'—'} ${s.frame||'—'} | ${s.horizon} แท่ง ±${s.threshold}% | ${ref.n} แท่ง${ref.capped?' (ขอบเขตภาพข้อมูล 3000; อาจไม่ครบชุดจริง)':''}`);
 put('taFeed',s.mode==='market'?(s.blocked===false&&s.state==='ok'?'ฟีดรายงานพร้อม ณ เวลาตรวจ':'ฟีด/การตั้งค่าไม่พร้อม หรือกำลังโหลด • ไม่ยืนยันการฝึก'):'ไม่ใช่ข้อมูลตลาดจริง');
 put('taReference',`${ref.candidates} ตัวอย่างอ้างอิง • ฝึก ${ref.train} / ทดสอบ ${ref.test} • กันขอบเขต ${ref.purged} • ข้ามช่วงขาดอนาคต ${ref.gaps} • ยังไม่ผ่านช่วงอุ่นเครื่อง ${ref.warmup}`);
 put('taBoundary',`ผลฝึกสุดท้าย ${time(ref.trainLastTarget)} | ทดสอบเริ่ม ${time(ref.testStart)} • ${ref.isolated?'ไม่ทับกันในชุดอ้างอิง':'ยังตรวจการแยกช่วงไม่ได้'}`);
 try{const r=readiness(s,root.CandleML,root.CandleEngine);put('taCounts',`ฝึก ${r.train}/60 • ทดสอบ ${r.test}/20 • ข้ามช่วงขาด ${r.skipped}`);put('taClasses',`ขึ้น ${r.counts[0]}/5 • ลง ${r.counts[1]}/5 • ออกข้าง ${r.counts[2]}/5`);put('taReady',r.ok&&r.minimum&&!ref.capped&&s.blocked===false&&(!s.interval||ref.latestTail>=21)?'ผ่านจำนวนขั้นต่ำจากตัวตรวจเดิมบนภาพข้อมูลนี้ • ยังไม่ใช่ผลฝึก':`ยังไม่ยืนยันความพร้อม • ตัวตรวจเดิม ${r.ok?'รายงานพร้อม':'รายงานไม่พร้อม'}${ref.capped?' • ภาพข้อมูลอาจถูกตัด':''}`);}catch(e){put('taReady','ตรวจความพร้อมเดิมไม่ได้: '+e.message);}
 const matrix=Array.from($('mlMatrix')?.querySelectorAll('tr')||[],tr=>Array.from(tr.querySelectorAll('td'),td=>/^\d+$/.test(td.textContent.trim())?Number(td.textContent):NaN));const rr=result(s,matrix);
 put('taResult',rr.status==='consistent'?`ยอดตารางตรงกับผลที่ระบบเดิมรายงาน • ถูก ${rr.correct}/${rr.total} • Accuracy ${rr.accuracy.toFixed(1)}%`:rr.status==='mismatch'?'ยอดตารางและผลที่รายงานไม่ตรง • ตรวจใหม่เมื่อการฝึกสิ้นสุด':rr.status==='invalid'?'ผลที่รายงานมีค่าผิดรูปแบบ':rr.status==='unknown'?'มีผล ML แต่ยังอ่านตารางผลไม่ได้':'ยังไม่มีผล ML ที่พร้อมใช้งาน');
 put('taOriginal',$('mlStatus')?.textContent?.trim()||'—');put('taTime','ตรวจ ณ '+time(Date.now()));put('taStatus','ตรวจเสร็จ • ภาพ ณ เวลากด • ไม่ได้เริ่มฝึกหรือแก้ข้อมูล');
 }catch(e){put('taStatus','ตรวจไม่สำเร็จ: '+e.message+' • ไม่เปลี่ยนข้อมูล');}}
$('taInspect').addEventListener('click',inspect);
})(typeof globalThis!=='undefined'?globalThis:this);
