/* Foreground, local-only readiness notification center. No model writes or network. */
(function(root){'use strict';
const KEY='candle.ml.alerts.v1',E='candle.ml.experience.v1',M='candle.ml.experience.models.v1',J='candle.ml.journal.v1',MAX=80,N=Number.isFinite;
const blank=()=>({version:1,enabled:true,active:[],history:[]});
const str=(s,n)=>typeof s==='string'&&s.length>0&&s.length<=n;
function valid(s){return !!s&&s.version===1&&typeof s.enabled==='boolean'&&Array.isArray(s.active)&&s.active.length<=520&&s.active.every(k=>str(k,1000))&&new Set(s.active).size===s.active.length&&Array.isArray(s.history)&&s.history.length<=MAX&&s.history.every(r=>r&&str(r.key,1000)&&str(r.text,500)&&['info','warn'].includes(r.level)&&Number.isSafeInteger(r.at)&&r.at>0&&r.at<8640000000000000);}
const alert=(key,text,level='info')=>({key,text,level});
function transition(s,alerts,now=Date.now()){if(!valid(s))throw Error('ประวัติแจ้งเตือนไม่ถูกต้อง');if(!s.enabled)return {...s,active:[]};const old=new Set(s.active),next=[...new Map(alerts.map(a=>[a.key,a])).values()],active=next.map(a=>a.key).sort();const history=[...s.history,...next.filter(a=>!old.has(a.key)).map(a=>({...a,at:now}))].slice(-MAX);const out={...s,active,history};if(!valid(out))throw Error('ข้อมูลแจ้งเตือนไม่ผ่านการตรวจ');return out;}
function label(g){const a=JSON.parse(g);return `${a[0]} • ${a[1]} • ${a[2]} • ${a[4]} แท่ง • ±${a[5]}%`;}
function capacity(n,max,key,title){return n>=max?alert('full:'+key,`${title}เต็ม ${n}/${max} • สำรองข้อมูลก่อนจัดการคลัง`,'warn'):n>=Math.ceil(max*.9)?alert('near:'+key,`${title}ใกล้เต็ม ${n}/${max} • เตรียมสำรองข้อมูล`,'warn'):null;}
function inspect(records,models,journal,d,now=Date.now()){
 const p=d.T.prepare(records,d.validate,now);d.L.modelList(models,d.names,now);
 if(!Array.isArray(journal)||journal.length>500||!journal.every(r=>r&&Array.isArray(r.prob)&&r.prob.length===3&&N(r.savedAt)&&N(r.target)&&N(r.close)&&['pending','correct','wrong','tie','unverifiable'].includes(r.status)))throw Error('คลังสถิติผิดรูปแบบ');
 const alerts=[capacity(records.length,500,'experience','คลังประสบการณ์'),capacity(journal.length,500,'journal','คลังสถิติ'),capacity(models.length,6,'models','คลังโมเดลจากประสบการณ์')].filter(Boolean);
 let ready=0,passed=0;const groups=[];
 for(const [g,rs] of p.groups){const s=d.T.split(rs);groups.push({group:g,used:s.sizes.reduce((a,b)=>a+b,0),sizes:s.sizes,ok:s.ok});if(s.ok){ready++;alerts.push(alert('train:'+g,`พร้อมทดลองฝึก • ${label(g)}`));}}
 for(const g of new Set(models.map(m=>m.group))){const a=d.S.assess(models,records,g,d,now);const n=a.rows.filter(r=>r.ok).length;if(n){passed+=n;alerts.push(alert('model:'+g,`มีผู้สมัครผ่านเกณฑ์ ${n} ชุด • ${label(g)} • ตรวจและยืนยันด้วยตนเอง`));}}
 return {alerts,ready,passed,groups,experience:records.length,journal:journal.length,models:models.length};
}
function feed(a,previous=[],now=Date.now()){
 if(!a||a.mode!=='market')return {text:'ยังไม่ได้โหลดตลาดจริง • ไม่เฝ้าข้อมูลจำลองหรือ CSV',alerts:[]};
 const key='feed:'+JSON.stringify([a.pair,a.provider,a.frame]),name=`${a.pair} • ${a.frame}`;
 if(a.state==='loading')return {text:name+' • กำลังโหลด',alerts:previous.filter(x=>x.key===key)};
 if(a.state==='stopped'||a.state==='idle')return {text:name+' • หยุด/ยังไม่เริ่มรีเฟรช',alerts:[]};
 const bad=a.state!=='ok'||a.blocked||!N(a.interval)||a.interval<=0||!N(a.closedAt)||!N(a.fetchAt)||a.closedAt>now||a.fetchAt>now||now-a.closedAt>2*a.interval||now-a.fetchAt>180000;
 return bad?{text:name+' • ข้อมูลไม่พร้อม / ล่าช้า',alerts:[alert(key,`${name} • ข้อมูลตลาดไม่พร้อมหรือล่าช้า (อาจเป็นช่วงตลาดปิด) • ไม่ยืนยันสัญญาณ ML`,'warn')]}:{text:name+' • ข้อมูลแท่งปิดพร้อม',alerts:[]};
}
const api={blank,valid,transition,inspect,feed,capacity};root.CandleMLAlerts=api;if(typeof module!=='undefined')module.exports=api;if(typeof document==='undefined')return;
const $=id=>document.getElementById(id);if(!$('mlAlertsSection'))return;const txt=(id,v)=>$(id).textContent=v,date=t=>new Date(t).toLocaleString('th-TH',{timeZone:'Asia/Bangkok'});let cache=null,previousFeed=[],busy=false;
const deps=()=>({T:root.CandleExperienceTrain,L:root.CandleLearningEval,S:root.CandleSafeSelection,A:root.CandleAdaptive,names:root.CandleML.names,validate:r=>root.CandleExperience.valid(r)});
function read(){const raw=localStorage.getItem(KEY),s=raw===null?blank():JSON.parse(raw);if(!valid(s))throw Error('ประวัติแจ้งเตือนเสียหาย • ไม่เขียนทับ');return {raw,s};}
function save(raw,s){if(localStorage.getItem(KEY)!==raw)throw Error('การตั้งค่าเปลี่ยนจากอีกแท็บ • ตรวจใหม่');const next=JSON.stringify(s);if(next!==raw)localStorage.setItem(KEY,next);}
function rows(id,items){const box=$(id);box.replaceChildren();for(const a of items){const div=document.createElement('div');div.className='ma-item';const p=document.createElement('div');p.className=a.level==='warn'?'yellow':'green';p.textContent=(a.level==='warn'?'⚠ ':'● ')+a.text;div.append(p);if(a.at){const t=document.createElement('div');t.className='smalltext muted';t.textContent=date(a.at);div.append(t);}box.append(div);}if(!items.length){const p=document.createElement('p');p.className='muted';p.textContent='ไม่มีรายการ';box.append(p);}}
function refresh(force=false){if(busy)return;busy=true;try{const {raw,s}=read(),now=Date.now(),data=[E,M,J].map(k=>localStorage.getItem(k)||'[]'),sig=JSON.stringify(data);if(force||!cache||cache.sig!==sig||now-cache.at>=60000||now<cache.at){let report;try{report=inspect(...data.map(JSON.parse),deps(),now);}catch(e){report={error:e.message,alerts:[alert('storage','ตรวจคลังไม่ได้ • '+String(e.message).slice(0,350),'warn')]};}cache={sig,at:now,report};}const r=cache.report,f=feed(root.CandleJournalSnapshot?.(),previousFeed,now);previousFeed=f.alerts;const current=[...r.alerts,...f.alerts];const next=transition(s,current,now);save(raw,next);$('maEnabled').checked=next.enabled;txt('maFeed',f.text);txt('maCounts',r.error?'ตรวจคลังไม่ได้':`ประสบการณ์ ${r.experience}/500 • สถิติ ${r.journal}/500 • โมเดล ${r.models}/6`);txt('maReady',r.error?'ไม่สามารถประเมินความพร้อม':`พร้อมฝึก ${r.ready} กลุ่ม • ผู้สมัครผ่านเกณฑ์ ${r.passed} ชุด`);txt('maStatus',next.enabled?`เปิดแจ้งเตือน • ${current.length} สถานะปัจจุบัน • ตรวจล่าสุด ${date(now)}`:'ปิดการเก็บแจ้งเตือนใหม่ • ยังแสดงสถานะปัจจุบัน');rows('maCurrent',current);rows('maHistory',next.history.slice().reverse());$('maClear').disabled=!next.history.length;txt('maBadge',next.enabled?`แจ้งเตือน ML (${current.length})`:'แจ้งเตือน ML (ปิด)');}catch(e){txt('maStatus',String(e.message));$('maClear').disabled=true;txt('maBadge','แจ้งเตือน ML');}finally{busy=false;}}
$('maEnabled').onchange=()=>{try{const {raw,s}=read();save(raw,{...s,enabled:$('maEnabled').checked,active:[]});refresh(true);}catch(e){txt('maStatus',e.message);}};
$('maClear').onclick=()=>{if(!confirm('ล้างเฉพาะประวัติแจ้งเตือน? คลัง ML ไม่ถูกลบ'))return;try{const {raw,s}=read();save(raw,{...s,history:[]});refresh();}catch(e){txt('maStatus',e.message);}};
$('maRefresh').onclick=()=>refresh(true);refresh(true);setInterval(()=>{if(!document.hidden)refresh();},5000);document.addEventListener('visibilitychange',()=>{if(!document.hidden)refresh(true);});
})(typeof globalThis!=='undefined'?globalThis:this);
