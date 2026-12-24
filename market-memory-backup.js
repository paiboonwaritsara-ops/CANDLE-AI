/* Local market memory migration. No network. Strict validation and atomic, non-destructive import. */
(function(root){'use strict';
const FORMAT='CANDLE_AI_MARKET_MEMORY', DB='candle.market.memory.v1', STORE='series', MAX=8*1024*1024, SERIES=200, LIMIT=719;
const pairs=['XAUUSD','XBTUSD','ETHUSD','SOLUSD'], frames=[1,5,15,30,60,240,1440];
function check(x,msg){if(!x)throw Error(msg||'ข้อมูลไม่ถูกต้อง');}
function shape(r,now){
 check(r&&r.schema===1&&typeof r.key==='string'&&r.key.length<=200,'รูปแบบคลังไม่ถูกต้อง');
 let a;try{a=JSON.parse(r.key);}catch{throw Error('รหัสตลาดไม่ถูกต้อง');}
 check(Array.isArray(a)&&a.length===3&&pairs.includes(a[0])&&typeof a[1]==='string'&&a[1].trim()===a[1]&&a[1].length>0&&a[1].length<=120&&!/[\x00-\x1f\x7f]/.test(a[1])&&frames.includes(a[2])&&JSON.stringify(a)===r.key,'รหัสตลาดไม่รองรับ');
 check(Number.isSafeInteger(r.savedAt)&&r.savedAt>0&&r.savedAt<=now&&Array.isArray(r.rows)&&r.rows.length>0&&r.rows.length<=LIMIT,'เวลา/จำนวนแท่งไม่ถูกต้อง');
 let prev=0;const rows=r.rows.map(c=>{check(c&&Number.isSafeInteger(c.time)&&c.time>prev&&c.time+a[2]*60000<=r.savedAt&&[c.open,c.high,c.low,c.close].every(x=>Number.isFinite(x)&&x>0)&&c.high>=Math.max(c.open,c.close,c.low)&&c.low<=Math.min(c.open,c.close,c.high),'แท่งเทียนผิดรูปแบบ ซ้ำ ยังไม่ปิด หรือเรียงเวลาไม่ถูกต้อง');prev=c.time;const out={time:c.time,open:c.open,high:c.high,low:c.low,close:c.close};if(Object.hasOwn(c,'volume')){check(c.volume===null||Number.isFinite(c.volume)&&c.volume>=0,'ปริมาณผิดรูปแบบ');out.volume=c.volume;}return out;});
 return {schema:1,key:r.key,savedAt:r.savedAt,rows};
}
function validate(records,now=Date.now()){check(Array.isArray(records)&&records.length<=SERIES,'จำนวนชุดตลาดเกินขอบเขต');const a=records.map(r=>shape(r,now));check(new Set(a.map(r=>r.key)).size===a.length,'ชุดตลาดซ้ำ');return a.sort((x,y)=>x.key.localeCompare(y.key));}
function create(records,now=Date.now()){return {format:FORMAT,version:1,app:'0.3.13',createdAt:new Date(now).toISOString(),records:validate(records,now)};}
function parse(text,now=Date.now()){check(typeof text==='string'&&new TextEncoder().encode(text).length<=MAX,'ไฟล์เกิน 8 MB');const b=JSON.parse(text);check(b&&b.format===FORMAT&&b.version===1&&typeof b.createdAt==='string'&&Number.isFinite(Date.parse(b.createdAt)),'ไม่ใช่ไฟล์คลังตลาดรุ่นที่รองรับ');return validate(b.records,now);}
function plan(incoming,current,now=Date.now()){
 const records=validate(incoming,now);check(Array.isArray(current)&&current.length<=SERIES,'คลังปลายทางเกินขอบเขต');const old=new Map(current.map(r=>[r.key,r]));check(old.size===current.length,'รหัสปลายทางซ้ำ');let slots=SERIES-old.size;const rows=[],writes=[];
 for(const r of records){const existing=old.get(r.key);let status='new', added=r.rows.length, conflicts=0, next=r;
  if(existing){try{const e=shape(existing,now),m=new Map(e.rows.map(c=>[c.time,c]));added=0;for(const c of r.rows){if(!m.has(c.time)){m.set(c.time,c);added++;}else if(JSON.stringify(m.get(c.time))!==JSON.stringify(c))conflicts++;}if(conflicts)status='conflict';else if(!added)status='same';else if(m.size>LIMIT)status='capacity';else{status='merge';next={schema:1,key:r.key,savedAt:Math.max(e.savedAt,r.savedAt),rows:[...m.values()].sort((a,b)=>a.time-b.time)};}}catch{status='invalid';added=0;}}
  else if(slots<=0)status='capacity';else slots--;
  if(status==='new'||status==='merge')writes.push(next);rows.push({key:r.key,status,source:r.rows.length,added:status==='new'||status==='merge'?added:0,conflicts});
 }
 return {rows,writes};
}
function open(){return new Promise((resolve,reject)=>{if(!root.indexedDB){reject(Error('IndexedDB ไม่พร้อม'));return;}let r=root.indexedDB.open(DB,1),failed=false;r.onupgradeneeded=()=>{if(!r.result.objectStoreNames.contains(STORE))r.result.createObjectStore(STORE,{keyPath:'key'});};r.onblocked=()=>{failed=true;reject(Error('คลังถูกล็อก • ปิดแท็บอื่น'));};r.onerror=()=>reject(r.error||Error('เปิดคลังไม่ได้'));r.onsuccess=()=>{if(failed){r.result.close();return;}resolve(r.result);};});}
async function transaction(incoming,expected){const db=await open();try{return await new Promise((resolve,reject)=>{let result,err;const t=db.transaction(STORE,incoming?'readwrite':'readonly'),s=t.objectStore(STORE),req=s.getAll(null,SERIES+1);req.onsuccess=()=>{try{if(!incoming){result=validate(req.result);return;}result=plan(incoming,req.result);check(JSON.stringify(result)===expected,'คลังเปลี่ยนหลังตรวจ • กรุณาตรวจใหม่');for(const r of result.writes)s.put(r);}catch(e){err=e;t.abort();}};t.oncomplete=()=>resolve(result);t.onabort=()=>reject(err||t.error||Error('ยกเลิกการเขียน • ไม่มีการนำเข้าบางส่วน'));t.onerror=()=>{};});}finally{db.close();}}
const api={create,parse,plan,validate,transaction};root.CandleMarketMemoryBackup=api;if(typeof module!=='undefined')module.exports=api;if(typeof document==='undefined')return;
const $=id=>document.getElementById(id);if(!$('mb13Panel'))return;
let incoming=null,preview=null,busy=false;const buttons=['mb13Scan','mb13Export','mb13Check','mb13Restore'];
const labels={new:'พร้อมนำเข้าชุดใหม่',merge:'พร้อมรวมแท่งที่ไม่ซ้ำ',same:'มีข้อมูลครบแล้ว',conflict:'ข้าม: ราคา/ปริมาณขัดแย้ง',capacity:'ข้าม: เกินความจุ (ไม่ตัดข้อมูลเดิม)',invalid:'ข้าม: คลังเดิมผิดรูปแบบ'};
function sync(){for(const id of buttons)$(id).disabled=busy||(id==='mb13Check'&&!incoming)||(id==='mb13Restore'&&(!preview||!preview.writes.length));$('mb13File').disabled=busy;}
function display(rows){$('mb13Rows').textContent=rows.length?rows.map(r=>`${JSON.parse(r.key).join(' / ')} | ${r.source} แท่ง | ${labels[r.status]||r.status} | เพิ่ม ${r.added??0} | ขัดแย้ง ${r.conflicts??0}`).join('\n'):'ยังไม่มีชุดตลาด';}
function status(s){$('mb13Status').textContent=s;}
async function run(fn){if(busy)return;busy=true;sync();try{await fn();}catch(e){preview=null;status('ไม่สำเร็จ: '+e.message);}finally{busy=false;sync();}}
function stopped(){const m=root.CandleMarketRefreshStatus?.();return $('alStop')?.disabled===true&&$('liveAuto')?.checked===false&&$('onStop')?.disabled===true&&$('mlTrain')?.disabled===false&&m&&m.state!=='loading';}
async function inspect(){preview=null;const local=await transaction();preview=plan(incoming,local);display(preview.rows);status(`ตรวจผ่าน • ${preview.writes.length} ชุดพร้อมนำเข้า • ต้องหยุดระบบทั้งหมดก่อนกู้คืน`);}
$('mb13Scan').onclick=()=>run(async()=>{incoming=null;preview=null;const rows=await transaction();display(rows.map(r=>({key:r.key,source:r.rows.length,status:'ในเครื่อง'})));status(`คลัง ${rows.length} ชุด / ${rows.reduce((n,r)=>n+r.rows.length,0)} แท่ง`);});
$('mb13Export').onclick=()=>run(async()=>{const b=create(await transaction()),text=JSON.stringify(b);check(new TextEncoder().encode(text).length<=MAX,'ข้อมูลเกิน 8 MB');const u=URL.createObjectURL(new Blob([text],{type:'application/json'})),a=document.createElement('a');a.href=u;a.download='CANDLE_AI_market_memory_'+new Date().toISOString().replace(/[:.]/g,'-')+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(u),1000);status(`สร้างไฟล์สำรอง ${b.records.length} ชุดแล้ว • ตรวจว่าไฟล์อยู่ใน Files`);});
$('mb13File').onchange=e=>{const f=e.target.files[0];e.target.value='';incoming=null;preview=null;display([]);sync();if(f)run(async()=>{check(f.size<=MAX,'ไฟล์เกิน 8 MB');incoming=parse(await f.text());await inspect();});};
$('mb13Check').onclick=()=>run(inspect);
$('mb13Restore').onclick=()=>run(async()=>{check(stopped(),'หยุดสะสม รีเฟรช และบันทึกก่อน แล้วรอโหลด/ฝึกให้เสร็จ');check(preview&&preview.writes.length,'ไม่มีรายการพร้อมนำเข้า');if(!root.confirm('กู้คืนเฉพาะชุดที่พร้อมจากไฟล์สำรองของตนเอง? ปิดแท็บอื่นแล้วหรือไม่'))return;const p=await transaction(incoming,JSON.stringify(preview));incoming=null;preview=null;display(p.rows);status(`กู้คืนสำเร็จ ${p.writes.length} ชุด • เปิดหน้าใหม่ด้วยตนเองก่อนเชื่อมตลาด`);});sync();
})(typeof globalThis!=='undefined'?globalThis:this);
