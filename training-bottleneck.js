/* FIX-05 manual read-only training diagnostics. Reference windows are NOT the production sampler. */
(function(root){'use strict';
const int=n=>Number.isSafeInteger(n)&&n>=0, positive=n=>Number.isFinite(n)&&n>0;
function validate(s,now){if(!s||s.mode!=='market'||!s.pair||!s.frame||!s.provider||!Array.isArray(s.candles)||s.candles.length>719||!int(s.interval)||s.interval<60000||s.interval>86400000||!int(s.horizon)||s.horizon<1||s.horizon>100||!Number.isFinite(s.threshold)||s.threshold<0||!positive(s.closedAt)||!positive(now))throw Error('ต้องมีชุดตลาดจริงพร้อมกรอบเวลาและค่าฝึกที่ตรวจได้');
 const a=s.candles;for(let i=0;i<a.length;i++){const c=a[i];if(!c||!int(c.time)||!c.time||c.time+s.interval>Math.min(now,s.closedAt)||i&&c.time<=a[i-1].time||!['open','high','low','close'].every(k=>positive(c[k]))||c.high<Math.max(c.open,c.close,c.low)||c.low>Math.min(c.open,c.close))throw Error('พบแท่งราคา/เวลาไม่ถูกต้อง หรือแท่งยังไม่ปิด');}return a;}
function windows(s,now=Date.now()){
 const a=validate(s,now),n=a.length,h=s.horizon,step=s.interval;let tail=0,warm=0,pastGap=0,futureShort=0,futureGap=0,valid=0,nonOverlap=0,lastEnd=-Infinity;const labels=[0,0,0];
 for(let i=0;i<n;i++){
  tail=i&&a[i].time-a[i-1].time===step?tail+1:1;
  if(i<20){warm++;continue;}if(tail<21){pastGap++;continue;}if(i+h>=n){futureShort++;continue;}
  let ok=true;for(let j=i+1;j<=i+h;j++)if(a[j].time-a[j-1].time!==step){ok=false;break;}if(!ok){futureGap++;continue;}
  const pct=(a[i+h].close/a[i].close-1)*100;if(!Number.isFinite(pct))throw Error('ผลตอบแทนไม่ถูกต้อง');
  valid++;labels[pct>s.threshold?0:pct< -s.threshold?1:2]++;
  if(a[i].time>=lastEnd){nonOverlap++;lastEnd=a[i+h].time;}
 }
 return {n,warm,pastGap,futureShort,futureGap,valid,nonOverlap,labels,tail};
}
function readReady(a,s,ml,engine){if(!ml||typeof ml.readiness!=='function'||!engine)throw Error('ไม่พบตัวตรวจความพร้อม ML เดิม');const r=ml.readiness(a.map(c=>({...c})),{horizon:s.horizon,threshold:s.threshold,interval:s.interval},engine);if(!r||typeof r.ok!=='boolean'||![r.train,r.test,r.skipped].every(int)||!Array.isArray(r.counts)||r.counts.length!==3||!r.counts.every(int)||r.counts.reduce((x,y)=>x+y,0)!==r.train)throw Error('ผลตัวตรวจเดิมไม่ครบหรือยอดไม่ตรง');return {ok:r.ok,train:r.train,test:r.test,skipped:r.skipped,counts:[...r.counts],needTrain:Math.max(0,60-r.train),needTest:Math.max(0,20-r.test),needClass:r.counts.map(v=>Math.max(0,5-v))};}
function audit(s,ml,engine,now=Date.now()){
 const ref=windows(s,now),a=s.candles;const observed=readReady(a,s,ml,engine),prefix=[];
 for(const removed of [16,4]){if(a.length-removed<21)continue;try{const b=a.slice(0,-removed);prefix.push({removed,n:b.length,closedAt:b.at(-1).time+s.interval,...readReady(b,s,ml,engine)});}catch(e){prefix.push({removed,error:e.message});}}
 return {ref,observed,prefix,feedReady:s.state==='ok'&&s.blocked===false,tailReady:ref.tail>=21};
}
if(typeof module!=='undefined')module.exports={windows,readReady,audit};if(typeof document==='undefined')return;
const $=id=>document.getElementById(id);if(!$('tbPanel'))return;
const put=(id,v)=>$(id).textContent=String(v),fmt=t=>new Date(t).toLocaleString('th-TH',{timeZone:'Asia/Bangkok',hour12:false});
const ids=['tbSource','tbActual','tbNeed','tbGate','tbRef','tbPrefix','tbTime'];
$('tbInspect').addEventListener('click',()=>{ids.forEach(id=>put(id,'—'));try{const s=root.CandleAdaptiveSnapshot?.(),r=audit(s,root.CandleML,root.CandleEngine),a=r.observed,w=r.ref;put('tbSource',`${s.pair} / ${s.provider} / ${s.frame} • ${w.n} แท่ง • คาด ${s.horizon} แท่ง ±${s.threshold}% • ปิดล่าสุด ${fmt(s.closedAt)}`);put('tbActual',`ฝึก ${a.train}/60 • ทดสอบ ${a.test}/20 • ขึ้น/ลง/ออกข้าง ${a.counts.join('/')} • ข้ามช่วงขาดตามตัวตรวจเดิม ${a.skipped} • ตัวตรวจรายงาน ${a.ok?'พร้อม':'ไม่พร้อม'}`);put('tbNeed',`ขาดฝึก ${a.needTrain} ตัวอย่าง • ขาดทดสอบ ${a.needTest} • ขาดแต่ละทิศ ${a.needClass.join('/')} (ขึ้น/ลง/ออกข้าง) • ไม่ใช่จำนวนแท่งที่ต้องเพิ่ม`);put('tbGate',`${r.feedReady?'ฟีด/การตั้งค่ารายงานพร้อม':'ฟีด/การตั้งค่าไม่พร้อม'} • ต่อเนื่องท้ายชุด ${w.tail}/21 • ${r.tailReady?'ผ่านจำนวนแท่งต่อเนื่อง':'รอแท่งต่อเนื่อง'} • ไม่ได้ยืนยันผลฝึก`);put('tbRef',`แท่งทั้งหมด ${w.n} = อุ่นเครื่องแรก ${w.warm} + ประวัติไม่ต่อเนื่อง ${w.pastGap} + ยังไม่มีผลอนาคตครบ ${w.futureShort} + ผลอนาคตข้ามช่วงขาด ${w.futureGap} + หน้าต่างอ้างอิงใช้ได้ ${w.valid}\nหน้าต่างแบบไม่ทับช่วงผลตอบแทน (อนุญาตใช้จุดปลายร่วมกัน) ${w.nonOverlap} • ขึ้น/ลง/ออกข้างของหน้าต่างทั้งหมด ${w.labels.join('/')}\nเป็นกฎอ้างอิง 21 แท่ง ไม่ใช่เหตุผลคัดทิ้งจริงของแกน ML`);put('tbPrefix',r.prefix.map(p=>p.error?`ตัดท้าย ${p.removed} แท่ง: ตรวจไม่ได้ (${p.error})`:`ตัดท้าย ${p.removed} แท่ง • ${p.n} แท่ง • ปิด ${fmt(p.closedAt)} • ฝึก ${p.train} • ทดสอบ ${p.test} • ต่างจากปัจจุบัน (ปัจจุบัน − ชุดตัด) ฝึก ${a.train-p.train} / ทดสอบ ${a.test-p.test}`).concat(`ปัจจุบัน • ${w.n} แท่ง • ฝึก ${a.train} • ทดสอบ ${a.test}`).join('\n'));put('tbTime','ตรวจ ณ '+fmt(Date.now()));put('tbStatus','ตรวจเสร็จ • ไม่ได้ฝึก ไม่เปลี่ยนข้อมูล ไม่เพิ่ม API');}catch(e){put('tbStatus','ตรวจไม่ได้: '+e.message+' • ไม่เปลี่ยนข้อมูล');}});
})(typeof globalThis!=='undefined'?globalThis:this);
