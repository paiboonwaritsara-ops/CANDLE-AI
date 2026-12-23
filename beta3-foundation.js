/* BETA III foundation: read-only snapshot diagnostics, no training, storage or network changes. */
(function(root){'use strict';
const positive=x=>Number.isFinite(x)&&x>0;
function inspect(s,now){
 if(!s||s.mode!=='market')return {status:'not-market',count:null,gaps:null,tail:null,invalid:null,order:null,age:null,fetchAge:null,ml:false,source:null};
 const r=Array.isArray(s.candles)?s.candles:[],step=positive(s.interval)?s.interval:null;
 let gaps=0,tail=0,invalid=0,order=0,prev=null;
 for(const c of r){const valid=!!c&&positive(c.time)&&[c.open,c.high,c.low,c.close].every(positive)&&c.high>=Math.max(c.open,c.close,c.low)&&c.low<=Math.min(c.open,c.close,c.high);
 if(!valid){invalid++;prev=null;tail=0;continue;}
 if(prev!==null){const d=c.time-prev;if(d<=0){order++;tail=1;}else if(step&&d!==step){gaps++;tail=1;}else tail++;}else tail=1;prev=c.time;}
 const age=positive(s.closedAt)&&positive(now)?now-s.closedAt:null,fetchAge=positive(s.fetchAt)&&positive(now)?now-s.fetchAt:null;
 let status='observed';
 if(!r.length||!step||age===null||fetchAge===null||typeof s.blocked!=='boolean'||!s.provider||!s.pair||!s.frame)status='unknown';
 else if(invalid||order||age<0||fetchAge<0)status='invalid';
 else if(s.state!=='ok'||s.blocked||age>2*step||fetchAge>2*step)status='paused';
 else if(gaps||tail<21)status='review';
 return {status,count:r.length,gaps:step?gaps:null,tail:step?tail:null,invalid,order,age,fetchAge,ml:!!s.ml,source:[s.pair,s.frame,s.provider].filter(Boolean).join(' / ')||null};
}
const labels={'not-market':'ยังไม่ใช่ข้อมูลตลาดจริง',unknown:'ยังตรวจข้อมูลไม่ครบ',invalid:'พบข้อมูลผิดรูปแบบ / เวลาไม่สอดคล้อง',paused:'พักตรวจ: ฟีดหรือเงื่อนไขเดิมยังไม่พร้อม',review:'มีช่วงขาดหรือแท่งต่อเนื่องน้อยกว่า 21',observed:'ไม่พบปัญหาในรายการตรวจเบื้องต้น'};
if(typeof module!=='undefined')module.exports={inspect};
if(typeof document==='undefined')return;const $=id=>document.getElementById(id),panel=$('b3Foundation');if(!panel)return;
const fmt=x=>x===null?'—':String(x),mins=x=>x===null?'—':`${(x/60000).toFixed(1)} นาที`;
function render(){let s=null;try{s=root.CandleRiskSnapshot?.()||null;}catch{}const r=inspect(s,Date.now());$('b3State').textContent=labels[r.status];$('b3Source').textContent=r.source||'—';$('b3Count').textContent=fmt(r.count);$('b3Gaps').textContent=fmt(r.gaps);$('b3Tail').textContent=fmt(r.tail);$('b3Invalid').textContent=r.invalid===null?'—':`${r.invalid} / ${r.order}`;$('b3Age').textContent=mins(r.age);$('b3Fetch').textContent=mins(r.fetchAge);$('b3ML').textContent=r.ml?'ระบบเดิมรายงานว่ามีผล ML (ยังไม่รับรองความแม่นยำ)':'ยังไม่มีผล ML ที่พร้อมใช้';$('b3Train').textContent=$('mlStatus')?.textContent?.trim()||'—';$('b3Time').textContent='ตรวจ ณ '+new Date().toLocaleString('th-TH');}
$('b3Inspect').addEventListener('click',render);render();
})(typeof globalThis!=='undefined'?globalThis:this);
