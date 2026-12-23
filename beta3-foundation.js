/* BETA III B3-01: manual market data diagnostics; no writes to market, ML, storage or network. */
(function(root){'use strict';
const positive=x=>Number.isFinite(x)&&x>0;
const valid=c=>!!c&&positive(c.time)&&[c.open,c.high,c.low,c.close].every(positive)&&c.high>=Math.max(c.open,c.close,c.low)&&c.low<=Math.min(c.open,c.close,c.high);
const identity=s=>s?.mode==='market'&&s.pair&&s.frame&&s.provider&&positive(s.interval)?JSON.stringify([s.pair,s.frame,s.provider,s.interval]):null;
function inspect(s,now){
 const blank={status:'not-market',count:null,gaps:null,tail:null,invalid:null,order:null,age:null,fetchAge:null,ml:false,source:null,missing:null,offGrid:null,duplicates:null,issues:[],last:null,first:null};
 if(!s||s.mode!=='market')return blank;
 const r=Array.isArray(s.candles)?s.candles:[],step=positive(s.interval)?s.interval:null;
 let gaps=0,tail=0,invalid=0,order=0,prev=null,missing=0,offGrid=0,duplicates=0,first=null,last=null;
 const seen=new Set(),issues=[];const add=(kind,from,to,count)=>{if(issues.length<12)issues.push({kind,from,to,count});};
 for(const c of r){if(!valid(c)){invalid++;add('invalid',null,null,1);prev=null;tail=0;continue;}
  if(first===null)first=c.time;last=c.time;
  if(seen.has(c.time))duplicates++;seen.add(c.time);
  if(prev!==null){const d=c.time-prev;if(d<=0){order++;add(d===0?'duplicate':'reverse',prev,c.time,1);tail=1;}else if(step&&d!==step){gaps++;tail=1;if(d>step&&d%step===0){const n=d/step-1;missing+=n;add('gap',prev,c.time,n);}else{offGrid++;add('spacing',prev,c.time,null);}}else tail++;}else tail=1;prev=c.time;}
 const age=positive(s.closedAt)&&positive(now)?now-s.closedAt:null,fetchAge=positive(s.fetchAt)&&positive(now)?now-s.fetchAt:null;
 let status='observed';
 if(invalid||order||duplicates||age<0||fetchAge<0||(positive(now)&&last!==null&&last>now))status='invalid';
 else if(!r.length||!step||age===null||fetchAge===null||typeof s.blocked!=='boolean'||!identity(s))status='unknown';
 else if(s.state!=='ok'||s.blocked||age>2*step||fetchAge>2*step)status='paused';
 else if(gaps||tail<21)status='review';
 return {status,count:r.length,gaps:step?gaps:null,tail:step?tail:null,invalid,order,age,fetchAge,ml:!!s.ml,source:[s.pair,s.frame,s.provider].filter(Boolean).join(' / ')||null,missing:step?missing:null,offGrid:step?offGrid:null,duplicates,issues,first,last};
}
function capture(s,r,now){if(!identity(s)||!['observed','review'].includes(r.status)||r.last===null)return null;return {key:identity(s),at:now,last:r.last,closedAt:s.closedAt,fetchAt:s.fetchAt,candles:s.candles.map(c=>({time:c.time,open:c.open,high:c.high,low:c.low,close:c.close}))};}
function compare(previous,s,r,now){
 const key=identity(s);let baseline=previous&&previous.key===key?previous:null;
 const current=capture(s,r,now),out={state:'baseline',baselineAt:baseline?.at??null,lastDelta:null,closedDelta:null,fetchDelta:null,overlap:0,revised:0,added:0,removed:0};
 if(!key){out.state='unavailable';return {out,next:null};}
 if(!baseline){out.state=current?'baseline':'unavailable';return {out,next:current};}
 if(r.last===null||!positive(s.closedAt)||!positive(s.fetchAt)||r.status==='invalid'||r.status==='unknown'){out.state='unavailable';return {out,next:baseline};}
 out.lastDelta=r.last-baseline.last;out.closedDelta=s.closedAt-baseline.closedAt;out.fetchDelta=s.fetchAt-baseline.fetchAt;
 const old=new Map(baseline.candles.map(c=>[c.time,c])),fresh=new Set();
 for(const c of s.candles){if(!valid(c))continue;fresh.add(c.time);const p=old.get(c.time);if(p){out.overlap++;if(['open','high','low','close'].some(k=>p[k]!==c[k]))out.revised++;}else out.added++;}
 out.removed=baseline.candles.filter(c=>!fresh.has(c.time)).length;
 if(out.lastDelta<0||out.closedDelta<0||out.fetchDelta<0)out.state='regression';
 else if(r.status==='paused')out.state='paused';
 else if(out.revised)out.state='revised';
 else if(!out.overlap)out.state='no-overlap';
 else out.state=out.lastDelta>0?'advanced':'unchanged';
 return {out,next:current&&out.state!=='regression'?current:baseline};
}
const labels={'not-market':'ยังไม่ใช่ข้อมูลตลาดจริง',unknown:'ยังตรวจข้อมูลไม่ครบ',invalid:'พบข้อมูลผิดรูปแบบ / เวลาไม่สอดคล้อง',paused:'พักตรวจ: ฟีดหรือเงื่อนไขเดิมยังไม่พร้อม',review:'มีช่วงขาดหรือแท่งต่อเนื่องน้อยกว่า 21',observed:'ไม่พบปัญหาในรายการตรวจเบื้องต้น'};
const changes={baseline:'ตั้งฐานเปรียบเทียบแล้ว (กดตรวจอีกครั้งหลังข้อมูลอัปเดต)',unavailable:'ยังไม่มีข้อมูลที่เทียบได้',regression:'พบเวลาเดินย้อนเทียบฐานเดิม • เก็บฐานเดิมไว้',paused:'ฟีดพัก/ล่าช้า • ไม่แทนฐานเดิม',revised:'พบ OHLC ของเวลาเดิมเปลี่ยน • ตรวจสอบเพิ่มเติม', 'no-overlap':'ชุดข้อมูลไม่ทับกัน • ไม่ยืนยันความต่อเนื่อง',advanced:'เวลาแท่งล่าสุดเดินหน้า',unchanged:'เวลาแท่งล่าสุดยังเท่าเดิม (อาจเป็นระหว่างรอปิดแท่ง)'};
if(typeof module!=='undefined')module.exports={inspect,compare,capture};
if(typeof document==='undefined')return;const $=id=>document.getElementById(id),panel=$('b3Foundation');if(!panel)return;
let baseline=null;const fmt=x=>x===null?'—':String(x),mins=x=>x===null?'—':`${(x/60000).toFixed(1)} นาที`,stamp=x=>x===null?'—':new Date(x).toLocaleString('th-TH');
const kinds={invalid:'แท่งผิดรูปแบบ',duplicate:'เวลาซ้ำ',reverse:'เวลาย้อน',gap:'ช่วงขาดตามกรอบ',spacing:'ระยะเวลาไม่ตรงกรอบ'};
function render(){let s=null;try{s=root.CandleRiskSnapshot?.()||null;}catch{}const now=Date.now(),r=inspect(s,now),c=compare(baseline,s,r,now);baseline=c.next;const d=c.out;
 $('b3State').textContent=labels[r.status];$('b3Source').textContent=r.source||'—';$('b3Count').textContent=fmt(r.count);$('b3Gaps').textContent=fmt(r.gaps);$('b3Tail').textContent=fmt(r.tail);$('b3Invalid').textContent=r.invalid===null?'—':`${r.invalid} / ${r.order}`;$('b3Age').textContent=mins(r.age);$('b3Fetch').textContent=mins(r.fetchAge);$('b3ML').textContent=r.ml?'ระบบเดิมรายงานว่ามีผล ML (ยังไม่รับรองความแม่นยำ)':'ยังไม่มีผล ML ที่พร้อมใช้';$('b3Train').textContent=$('mlStatus')?.textContent?.trim()||'—';$('b3Time').textContent='ตรวจ ณ '+stamp(now);
 $('b3Missing').textContent=fmt(r.missing);$('b3Spacing').textContent=fmt(r.offGrid);$('b3Duplicates').textContent=fmt(r.duplicates);$('b3Range').textContent=`${stamp(r.first)} → ${stamp(r.last)}`;
 $('b3Change').textContent=changes[d.state];$('b3BaseTime').textContent=stamp(d.baselineAt);$('b3Delta').textContent=`แท่งล่าสุด ${mins(d.lastDelta)} / เวลาปิด ${mins(d.closedDelta)} / เวลารับ ${mins(d.fetchDelta)}`;
 $('b3Overlap').textContent=d.lastDelta===null?'—':`ซ้ำช่วงเวลา ${d.overlap} • ราคาเปลี่ยน ${d.revised} • เวลาเพิ่ม ${d.added} • เวลาออกจากชุด ${d.removed}`;
 $('b3Issues').textContent=r.count===null?'—':r.issues.length?r.issues.map(i=>`${kinds[i.kind]}${i.from===null?'':` | ${stamp(i.from)} → ${stamp(i.to)}`}${i.count===null?'':` | ${i.count}`}`).join('\n'):'ไม่พบรายการในชุดตรวจ';
}
$('b3Inspect').addEventListener('click',render);$('b3ResetBase').addEventListener('click',()=>{baseline=null;render();});render();
})(typeof globalThis!=='undefined'?globalThis:this);
