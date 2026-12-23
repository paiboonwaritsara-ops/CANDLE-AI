/* B3-05: manual chronological comparison of fixed rules on common closed-candle cases. No writes/network/timers. */
(function(root){'use strict';
const N=Number.isFinite, pos=x=>N(x)&&x>0, labels=['ขึ้น','ลง','ออกข้าง'];
const frames={'1m':60000,'5m':300000,'15m':900000,'30m':1800000,'1H':3600000,'4H':14400000,'1D':86400000};
const rules=[['majority','พื้นฐาน: ทิศมากสุดในชุดฝึก'],['flat','ออกข้างเสมอ'],['momentum','Momentum 4 แท่ง'],['sma','SMA5 / SMA20'],['reverse','สวน Momentum 4 แท่ง']];
const classify=(x,t)=>x>t?0:x< -t?1:2;
const valid=c=>c&&Number.isSafeInteger(c.time)&&c.time>0&&['open','high','low','close'].every(k=>pos(c[k]))&&c.high>=Math.max(c.open,c.close,c.low)&&c.low<=Math.min(c.open,c.close,c.high);
function build(s,h,t,now=Date.now()){
 if(!s||s.mode!=='market'||!s.pair||!s.provider||!frames[s.frame]||s.interval!==frames[s.frame]||!Array.isArray(s.candles)||!s.candles.length||s.candles.length>3000||!Number.isSafeInteger(h)||h<1||h>24||!N(t)||t<0||t>5||!pos(now)||!pos(s.closedAt)||!pos(s.fetchAt))throw Error('ข้อมูลตลาดหรือค่าทดลองไม่ครบ');
 const a=s.candles,step=s.interval;
 if(s.closedAt>now||s.fetchAt>now||a.at(-1).time+step!==s.closedAt||a.some((c,i)=>!valid(c)||c.time%step!==0||(i&&c.time<=a[i-1].time)||c.time+step>s.closedAt))throw Error('เวลา/ราคาไม่ถูกต้อง หรือไม่ตรงสมมติฐานเวลาเริ่มแท่ง');
 if(s.state!=='ok'||s.blocked!==false||now-s.closedAt>2*step||now-s.fetchAt>2*step)throw Error('พักตรวจ: ฟีดไม่พร้อมหรือล่าช้า');
 let tail=0,nextAt=0,skipped=0,overlap=0;const cases=[];
 for(let i=0;i+h<a.length;i++){
  tail=i&&a[i].time-a[i-1].time===step?tail+1:1;
  if(tail<21||a.slice(i+1,i+h+1).some((c,j)=>c.time-a[i+j].time!==step)){skipped++;continue;}
  const at=a[i].time+step,target=a[i+h].time+step;if(at<nextAt){overlap++;continue;}
  const avg=n=>a.slice(i-n+1,i+1).reduce((z,c)=>z+c.close/n,0);
  const m=(a[i].close/a[i-4].close-1)*100,fast=avg(5),slow=avg(20),spread=(fast/slow-1)*100,actual=(a[i+h].close/a[i].close-1)*100;
  if(![m,spread,actual].every(N))throw Error('ค่าคำนวณไม่ถูกต้อง');
  cases.push({at,target,label:classify(actual,t),regime:classify(spread,.1),pred:{flat:2,momentum:classify(m,t),sma:classify(spread,.1),reverse:classify(-m,t)}});nextAt=target;
 }
 const cut=Math.floor(cases.length*.7),test=cases.slice(cut),before=cases.slice(0,cut),boundary=test[0]?.at??null,train=boundary===null?[]:before.filter(c=>c.target<boundary);
 return {cases,train,test,purged:before.length-train.length,skipped,overlap,source:`${s.pair} / ${s.frame} / ${s.provider}`,n:a.length,h,t};
}
function counts(cases){const n=[0,0,0];for(const c of cases)n[c.label]++;return n;}
function majority(cases){const n=counts(cases);return n.includes(Math.max(...n))&&n.filter(x=>x===Math.max(...n)).length===1?n.indexOf(Math.max(...n)):2;}
function score(cases,id,base){const matrix=Array.from({length:3},()=>[0,0,0]);let directional=0;for(const c of cases){const p=id==='majority'?base:c.pred[id];matrix[c.label][p]++;if(p!==2)directional++;}const n=cases.length,correct=matrix.reduce((z,r,i)=>z+r[i],0),actual=matrix.map(r=>r.reduce((z,v)=>z+v,0));return {n,correct,accuracy:n?100*correct/n:null,balanced:actual.every(x=>x>0)?100*matrix.reduce((z,r,i)=>z+r[i]/actual[i],0)/3:null,directional:n?100*directional/n:null};}
function evaluate(s,h,t,now){const d=build(s,h,t,now),base=majority(d.train),trainCounts=counts(d.train),testCounts=counts(d.test),ready=d.train.length>=60&&d.test.length>=20&&trainCounts.every(x=>x>=5)&&testCounts.every(x=>x>=3);
 const rows=rules.map(([id,name])=>({id,name,train:score(d.train,id,base),test:score(d.test,id,base)}));
 const best=ready?Math.max(...rows.map(r=>r.train.balanced)):null,leaders=ready?rows.filter(r=>Math.abs(r.train.balanced-best)<1e-9):[],candidate=leaders.length===1&&leaders[0].id!=='majority'&&leaders[0].train.balanced>rows[0].train.balanced?leaders[0]:null;
 const blocks=candidate?Array.from({length:3},(_,i)=>{const a=d.test.slice(Math.floor(i*d.test.length/3),Math.floor((i+1)*d.test.length/3));return {name:`ช่วง ${i+1}`,base:score(a,'majority',base),candidate:score(a,candidate.id,base)};}):[];
 const regimes=candidate?labels.map((name,i)=>{const a=d.test.filter(c=>c.regime===i);return {name,base:score(a,'majority',base),candidate:score(a,candidate.id,base)};}):[];
 return {...d,base,trainCounts,testCounts,ready,rows,candidate,leaders:leaders.map(r=>r.name),blocks,regimes};}
if(typeof module!=='undefined')module.exports={build,score,evaluate,majority,classify};
if(typeof document==='undefined')return;const $=id=>document.getElementById(id);if(!$('scAudit'))return;
const put=(id,v)=>$(id).textContent=String(v),pct=x=>x===null?'—':x.toFixed(1)+'%',stat=s=>`${s.correct}/${s.n} (${pct(s.accuracy)})`,time=t=>t==null?'—':new Date(t).toISOString().replace('T',' ').slice(0,16)+' UTC';
function append(body,values){const tr=document.createElement('tr');for(const v of values){const td=document.createElement('td');td.textContent=String(v);tr.append(td);}body.append(tr);}
function render(){for(const id of ['scRows','scBlocks','scRegimes'])$(id).replaceChildren();for(const id of ['scSource','scCounts','scCandidate','scStatus'])put(id,'—');try{
 const hv=$('scHorizon').value.trim(),tv=$('scThreshold').value.trim();if(!hv||!tv)throw Error('กรอกค่าทดลองให้ครบ');const r=evaluate(root.CandleRiskSnapshot?.(),Number(hv),Number(tv),Date.now());
 put('scSource',`${r.source} • ${r.n} แท่ง • เป้าหมาย ${r.h} แท่ง ±${r.t}% • ตรวจ ${new Date().toLocaleString('th-TH')}`);
 put('scCounts',`ฝึก ${r.train.length}/60 [${r.trainCounts.join('/')} ขึ้น/ลง/ออกข้าง] • ทดสอบ ${r.test.length}/20 [${r.testCounts.join('/')}] • กันขอบ ${r.purged} • ข้ามช่วงข้อมูลไม่ครบ ${r.skipped} • เว้นช่วงผลลัพธ์ซ้อน ${r.overlap} • ผลฝึกสุดท้าย ${time(r.train.at(-1)?.target)} / ทดสอบเริ่ม ${time(r.test[0]?.at)}`);
 for(const v of r.rows)append($('scRows'),[v.name,stat(v.train),pct(v.train.balanced),stat(v.test),pct(v.test.balanced),pct(v.test.directional)]);
 put('scStatus',r.ready?'ผ่านเกณฑ์จำนวนสำหรับการเปรียบเทียบเชิงสำรวจ • ไม่ใช่การอนุมัติสูตร':'ข้อมูลยังไม่พอสำหรับเลือกผู้ท้าชิง • แสดงตัวเลขเพื่อวินิจฉัยเท่านั้น');
 put('scCandidate',r.candidate?`ผู้ท้าชิงจากชุดฝึกเท่านั้น: ${r.candidate.name} • ผลทดสอบ Balanced Accuracy ${pct(r.candidate.test.balanced)} เทียบพื้นฐาน ${pct(r.rows[0].test.balanced)} • ไม่เปลี่ยนสูตรหลัก`:r.ready?`ไม่เลือกผู้ท้าชิง (คะแนนฝึกเสมอหรือไม่เหนือพื้นฐาน) • กลุ่มคะแนนฝึกสูงสุด: ${r.leaders.join(' / ')}`:'ยังไม่เลือกผู้ท้าชิง');
 for(const [body,items] of [['scBlocks',r.blocks],['scRegimes',r.regimes]])for(const v of items)append($(body),[v.name,v.base.n,v.base.n>=5?stat(v.base):'ตัวอย่าง <5',v.base.n>=5?stat(v.candidate):'ตัวอย่าง <5']);
 }catch(e){put('scStatus','ตรวจไม่ได้: '+e.message);}}
$('scRun').addEventListener('click',render);
for(const id of ['scHorizon','scThreshold'])$(id).addEventListener('input',()=>{for(const k of ['scRows','scBlocks','scRegimes'])$(k).replaceChildren();for(const k of ['scSource','scCounts','scCandidate'])put(k,'—');put('scStatus','ค่าทดลองเปลี่ยนแล้ว • กดตรวจใหม่');});
})(typeof globalThis!=='undefined'?globalThis:this);
