/* B3-14: manual acceptance evidence, no market or storage mutation, no network. */
(function(root){'use strict';
const VERSION='0.3.14', ITEMS=Object.freeze([
 ['IP-01','iPad','เปิดกราฟตลาดจริงและรีเฟรชตามปกติ'],
 ['IP-02','iPad','ส่งออกไฟล์สำรองคลังหลักและคลังแท่งเทียนได้'],
 ['IP-03','iPad','ส่งออกคลังระยะยาวและบัญชีจำลอง (หากมีข้อมูล)'],
 ['PC-01','PC','เปิดแอปบนเบราว์เซอร์ PC และใช้งานคีย์บอร์ด/เมาส์'],
 ['PC-02','PC','ตรวจไฟล์สำรองและกู้คืนคลังหลักโดยไม่ทับข้อมูลเดิม'],
 ['PC-03','PC','กู้คืนคลังแท่งเทียน IndexedDB และเทียบจำนวน/ช่วงเวลา'],
 ['PC-04','PC','ตรวจประสบการณ์ระยะยาวและบัญชีจำลองกับต้นฉบับ'],
 ['MT-01','MT5','เชื่อมบัญชี Demo และอ่านราคาจาก MT5 ได้จริง'],
 ['MT-02','MT5','ตรวจสัญลักษณ์ เวลา และ OHLC แยกจากฟีด XAUS'],
 ['MT-03','MT5','ยืนยันสะพานเชื่อมอ่านอย่างเดียว ไม่ส่งคำสั่งซื้อขาย'],
 ['ML-01','ML','พบหลักฐานผลฝึกและทดสอบ ML จากตลาดจริงตามเกณฑ์เดิม'],
 ['ML-02','ML','บันทึกผลพยากรณ์ก่อนรู้ผลตลาดและตรวจผลเมื่อครบกำหนด'],
 ['ST-01','เสถียรภาพ','ตรวจรายงานระยะยาวรุ่นล่าสุดและการฟื้นตัวเมื่อฟีดสะดุด'],
 ['ST-02','เสถียรภาพ','ตรวจข้อผิดพลาดหลังย้ายเครื่องและรักษาข้อมูลเดิม']
].map(Object.freeze));
const STATES=['pending','pass','fail','blocked'];
const clean=x=>typeof x==='string'?x.trim().slice(0,240):'';
function evaluate(input={}){const rows=ITEMS.map(([id,group,label])=>{const r=input?.[id]||{},state=STATES.includes(r.state)?r.state:'pending',evidence=clean(r.evidence);return {id,group,label,state,evidence,accepted:state==='pass'&&!!evidence};});const counts={total:rows.length,accepted:0,pending:0,failed:0,blocked:0,missingEvidence:0};for(const r of rows){if(r.accepted)counts.accepted++;else if(r.state==='pass')counts.missingEvidence++;else if(r.state==='fail')counts.failed++;else if(r.state==='blocked')counts.blocked++;else counts.pending++;}return {rows,counts,readyForReview:counts.accepted===counts.total,closed:false};}
function snapshot(a,r,k){const n=v=>Number.isSafeInteger(v)&&v>=0?v:null,b=v=>typeof v==='boolean'?v:null,allow=(v,arr)=>arr.includes(v)?v:null,q=r?.readiness||{};return {mode:allow(a?.mode,['market','csv','demo']),pair:allow(a?.pair,['XAUUSD','XBTUSD','ETHUSD','SOLUSD']),frame:allow(a?.frame,['1m','5m','15m','30m','1H','4H','1D','60m']),feed:allow(a?.state,['ok','loading','error','stale','closed','offline','idle','stopped','demo']),train:n(q.train),test:n(q.test),ready:b(q.ok),mlObserved:a&&Object.hasOwn(a,'ml')?!!a.ml:null,memoryStored:n(k?.stored),memoryRead:allow(k?.read,['ok','empty','ahead','invalid','error','pending','idle','unavailable']),memoryWrite:allow(k?.write,['ok','skipped','error','pending','idle','unavailable'])};}
function report(input,observed,now=Date.now()){if(!Number.isFinite(now)||now<=0)throw Error('invalid time');return {format:'CANDLE_AI_PRE_CLOSURE_AUDIT',schema:1,version:VERSION,createdAt:new Date(now).toISOString(),evidenceType:'manual-user-declarations-not-independent-certification',...evaluate(input),observed:observed||null};}
const api={ITEMS,evaluate,snapshot,report};if(typeof module!=='undefined')module.exports=api;if(typeof document==='undefined')return;
const $=id=>document.getElementById(id);if(!$('pc14Panel'))return;
const inputs=Object.create(null);let observed=null;const labels={pending:'รอตรวจ',pass:'ผ่าน (ผู้ใช้ยืนยัน)',fail:'พบปัญหา',blocked:'ติดข้อจำกัด'};
function node(tag,text){const el=document.createElement(tag);if(text!==undefined)el.textContent=text;return el;}
function render(){const r=evaluate(inputs),c=r.counts;$('pc14Progress').textContent=`มีหลักฐานที่ผู้ใช้ระบุ ${c.accepted}/${c.total} • รอตรวจ ${c.pending} • พบปัญหา ${c.failed} • ติดข้อจำกัด ${c.blocked} • ผ่านแต่ไม่มีหลักฐาน ${c.missingEvidence}`;$('pc14Status').textContent=r.readyForReview?'ครบรายการที่ผู้ใช้ยืนยัน • พร้อมส่งให้ตรวจทาน ยังไม่ปิด BETA III':'ยังไม่ครบเงื่อนไขส่งตรวจปิด BETA III';}
for(const [id,group,label] of ITEMS){inputs[id]={state:'pending',evidence:''};const row=node('div');row.style.cssText='padding:10px 0;border-bottom:1px solid var(--line,#334155)';const heading=node('strong',`${id} / ${group} • ${label}`),sel=node('select'),evidence=node('input');sel.setAttribute('aria-label',id+' สถานะ');evidence.setAttribute('aria-label',id+' หลักฐาน');evidence.type='text';evidence.maxLength=240;evidence.placeholder='ชื่อไฟล์รายงาน / วันที่ / ผลตรวจ (ไม่ใส่รหัสลับ)';evidence.style.cssText='width:100%;min-width:0;box-sizing:border-box;margin-top:6px';sel.style.cssText='display:block;max-width:100%;margin-top:6px';for(const s of STATES){const o=node('option',labels[s]);o.value=s;sel.append(o);}sel.addEventListener('change',()=>{inputs[id].state=sel.value;render();});evidence.addEventListener('input',()=>{inputs[id].evidence=evidence.value;render();});row.append(heading,sel,evidence);$('pc14Rows').append(row);}
$('pc14Inspect').onclick=()=>{let a=null,r=null,k=null;try{a=root.CandleAnalysisSnapshot?.()||null;}catch{}try{r=root.CandleMarketRecoveryStatus?.()||null;}catch{}try{k=root.CandleMarketMemory?.status(a?.pair,a?.provider,a?.frame)||null;}catch{}observed={at:new Date().toISOString(),...snapshot(a,r,k)};const v=x=>x===null?'ไม่ทราบ':String(x);$('pc14Observed').textContent=`${v(observed.mode)} / ${v(observed.pair)} / ${v(observed.frame)} • ฟีด ${v(observed.feed)} • ฝึก ${v(observed.train)}/60 • ทดสอบ ${v(observed.test)}/20 • พบผล ML ${v(observed.mlObserved)} • คลัง ${v(observed.memoryStored)} แท่ง • อ่าน ${v(observed.memoryRead)} / เขียน ${v(observed.memoryWrite)}\nเป็นภาพสถานะ ณ เวลากดตรวจ ไม่ใช่ผลผ่านอัตโนมัติ`;};
$('pc14Export').onclick=()=>{try{const r=report(inputs,observed),url=URL.createObjectURL(new Blob([JSON.stringify(r,null,2)],{type:'application/json'})),a=node('a');a.href=url;a.download='CANDLE_AI_BETAIII_preclosure.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);$('pc14ExportStatus').textContent='สร้างไฟล์รายงานแล้ว • ยังไม่ได้ส่ง';}catch{$('pc14ExportStatus').textContent='ส่งออกไม่ได้ • ตรวจสิทธิ์เบราว์เซอร์';}};render();
})(typeof globalThis!=='undefined'?globalThis:this);
