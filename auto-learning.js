/* Foreground-only assistant: reuses existing market timer, ML and local stores. */
(function(root){'use strict';
const N=Number.isFinite;
function key(a){return JSON.stringify([a.pair,a.provider,a.frame,a.interval,a.horizon,a.threshold,a.closedAt]);}
function gate(a,c,now=Date.now()){
 if(!a||a.mode!=='market')return 'รอข้อมูลตลาดจริง (ไม่ใช้ CSV หรือข้อมูลจำลอง)';
 if(a.pair!==c.pair||a.frame!==c.frame||a.provider!==c.provider||a.interval!==c.interval||a.horizon!==c.horizon||a.threshold!==c.threshold)return 'รอกราฟและเงื่อนไขที่เลือก';
 if(a.blocked||a.state!=='ok'||!N(a.closedAt)||!N(a.fetchAt)||a.fetchAt>now||now-a.fetchAt>180000||a.closedAt>now||now-a.closedAt>2*a.interval)return 'พัก: ตลาดปิด ข้อมูลล่าช้า หรือกำลังเชื่อมต่อ';
 if(a.closedAt+a.horizon*a.interval<=now)return 'พัก: เวลาผลเป้าหมายผ่านไปแล้ว';
 return '';
}
function decision(a,c,stores,attempted,now=Date.now()){
 const reason=gate(a,c,now);if(reason)return {action:'wait',reason};
 if(!stores.every(s=>s.ok))return {action:'stop',reason:'คลังข้อมูลไม่พร้อมหรือถูกเปลี่ยนจากอีกแท็บ • เปิดใหม่เพื่อตรวจข้อมูล'};
 if(stores.some(s=>s.full))return {action:'stop',reason:'คลังเต็ม 500 รายการ • สำรองก่อนเริ่มใหม่'};
 if(stores.some(s=>s.exists))return {action:'skip',reason:stores.every(s=>s.exists)?'แท่งนี้บันทึกแล้ว':'พบรายการเดิมในคลังหนึ่ง • ไม่เขียนทับหรือสร้างคู่ข้อมูลที่ไม่ตรงกัน'};
 if(a.ml?.raw)return {action:'save'};
 if(attempted)return {action:'skip',reason:'ฝึกแล้วแต่ยังไม่มีผล ML ที่ใช้ได้ • รอแท่งใหม่'};
 return {action:'train'};
}
function progress(records,c,train,valid,now=Date.now()){
 const prepared=train.prepare(records,valid,now),match=r=>['pair','provider','frame','interval','horizon','threshold'].every(k=>r[k]===c[k])&&r.model==='ML-v0.1.10'&&r.featureSchema==='candle-ml-inputs-v1';
 const all=records.filter(match),g=train.group({...c,model:'ML-v0.1.10',featureSchema:'candle-ml-inputs-v1'}),eligible=prepared.groups.get(g)||[],s=train.split(eligible);
 return {total:all.length,pending:all.filter(r=>r.origin==='local'&&r.status==='pending').length,eligible:eligible.length,used:s.sizes.reduce((a,b)=>a+b,0),sizes:s.sizes,counts:s.counts,overlap:s.overlap,late:s.late,ok:s.ok};
}
root.CandleAutoLearning={gate,key,decision,progress};if(typeof module!=='undefined')module.exports=root.CandleAutoLearning;if(typeof document==='undefined')return;
const $=id=>document.getElementById(id),txt=(id,v)=>$(id).textContent=v;
const J=root.CandleJournalAuto,X=root.CandleExperienceAuto;let active=false,cfg=null,attempts=new Set(),done=new Set(),saved=0,journal=0,skipped=0,startedAt=null,elapsed=0;
function selection(){return {...root.CandleMarket.config($('marketPair').value,Number($('marketFrame').value)),horizon:Number($('horizon').value),threshold:Number($('threshold').value)};}
function choice(){try{let c=active?cfg:selection();txt('alChoice',`${c.label} • ${c.frame} • ${c.provider} • หลัง ${c.horizon} แท่ง / ±${c.threshold}%`);}catch(e){txt('alChoice',e.message);}}
function tell(s){txt('alStatus',s);}
function counters(){txt('alSaved',saved);txt('alJournal',journal);txt('alSkipped',skipped);}
let lastEvent=null,lastStop=null,sequence=0;
function diagnostic(type,source,reason=''){const e={seq:++sequence,at:Date.now(),type,source,reason:String(reason).slice(0,240)};lastEvent=e;if(type==='stop')lastStop=e;try{root.dispatchEvent(new CustomEvent('candle:auto-diagnostic',{detail:{...e}}));}catch{} }
root.CandleAutoLearningStatus=()=>({active,lastEvent:lastEvent?{...lastEvent}:null,lastStop:lastStop?{...lastStop}:null});
function stop(reason='หยุดโดยผู้ใช้',source='safety'){const wasActive=active;if(active&&startedAt!==null)elapsed=Math.max(0,Date.now()-startedAt);active=false;startedAt=null;cfg=null;$('alStart').disabled=false;$('alStop').disabled=true;if($('liveAuto').checked){$('liveAuto').checked=false;$('liveAuto').dispatchEvent(new Event('change'));}tell(reason);choice();if(wasActive||source==='start-failed')diagnostic('stop',source,reason);}
function start(){if(active)return;try{cfg=selection();if(!J||!X)throw Error('คลังข้อมูลไม่พร้อม');const a=root.CandleJournalSnapshot();if(![J.state(a),X.state(a)].every(s=>s.ok&&!s.full))throw Error('คลังเต็มหรือไม่พร้อม กรุณาตรวจคลังก่อน');active=true;startedAt=Date.now();elapsed=0;attempts=new Set();done=new Set();saved=journal=skipped=0;counters();txt('alLast','ยังไม่ได้บันทึกในรอบนี้');$('alStart').disabled=true;$('alStop').disabled=false;choice();tell('เริ่มแล้ว • รอแท่งปิดจากตลาด');diagnostic('start','alStart');if(!$('liveAuto').checked){$('liveAuto').checked=true;$('liveAuto').dispatchEvent(new Event('change'));}tick();}catch(e){stop('เริ่มไม่ได้: '+e.message,'start-failed');}}
function tick(){if(!active)return;if(document.hidden){tell('พักเมื่อหน้าเว็บไม่แสดง • ไม่ทำงานเบื้องหลัง');return;}if(!$('liveAuto').checked){stop('หยุดแล้ว • การรีเฟรชตลาดถูกปิดหรือเปลี่ยนแหล่งข้อมูล','refresh-disabled');return;}
 try{const a=root.CandleJournalSnapshot(),g=gate(a,cfg);if(g){const diag=root.CandleMarketRecoveryStatus?.();tell(g+(diag?.match&&diag.state==='ok'&&a.blocked?' • '+diag.reason:''));return;}const k=key(a);if(done.has(k)){tell('กำลังเฝ้าตลาด • รอแท่งปิดใหม่');return;}if($('mlTrain').disabled){tell('กำลังฝึก ML บนอุปกรณ์');return;}
 const d=decision(a,cfg,[J.state(a),X.state(a)],attempts.has(k));
 if(d.action==='stop'){stop(d.reason);return;}if(d.action==='wait'){tell(d.reason);return;}if(d.action==='skip'){done.add(k);skipped++;counters();txt('alLast',d.reason);tell('เฝ้าตลาด • '+d.reason);return;}
 if(d.action==='train'){const diag=root.CandleMarketRecoveryStatus?.(),ready=diag?.readiness;if(diag?.recovery&&diag.recovery.tail<21){tell('รอแท่งปิดต่อเนื่อง • '+diag.recovery.tail+'/21');return;}if(ready&&!ready.ok){tell('รอข้อมูลฝึก • '+ready.train+'/60 ฝึก • '+ready.test+'/20 ทดสอบ');return;}attempts.add(k);$('mlTrain').click();tell('กำลังฝึก ML สำหรับแท่งปิดใหม่');return;}
 // Both stores validate current data again. Save experience first; journal event sees duplicate and does not overwrite it.
 const x=X.save();if(x.added)saved++;counters();if(!x.added){stop('หยุด: เก็บประสบการณ์ไม่สำเร็จ • ตรวจกล่องคลังประสบการณ์');return;}
 const j=J.save();if(j.added)journal++;counters();if(!j.added){stop('หยุด: เก็บประสบการณ์แล้ว แต่เก็บสถิติไม่สำเร็จ • ไม่ย้อนลบข้อมูล');return;}
 done.add(k);txt('alLast','เก็บทั้งสองคลังแล้ว • แท่งปิด '+new Date(a.closedAt).toLocaleString('th-TH',{timeZone:'Asia/Bangkok'})+' (ไทย)');tell('บันทึกสำเร็จ • รอตรวจผลตลาดและแท่งถัดไป');
 }catch(e){stop('หยุดเพื่อความปลอดภัย: '+e.message);}}
$('alStart').onclick=start;$('alStop').onclick=()=>stop('หยุดโดยผู้ใช้','alStop');
for(const id of ['marketPair','marketFrame','horizon','threshold','file'])$(id).addEventListener('change',()=>{if(active)stop('หยุดเมื่อเปลี่ยนการตั้งค่าหรือข้อมูล • กดเริ่มใหม่',id);else choice();});
// A bridge request for the SAME canonical selection must not stop collection.
// Actual pair/frame changes already stop via the canonical change handlers above.
for(const id of ['demo','liveStop'])$(id).addEventListener('click',()=>{if(active)stop('หยุดเมื่อเปลี่ยนการเชื่อมต่อ • กดเริ่มใหม่',id);},true);
for(const id of ['bridgeLive','bridgeAnalysis','liveLoad'])$(id).addEventListener('click',()=>{if(active)diagnostic('refresh-request',id);},true);
$('liveAuto').addEventListener('change',()=>{if(active&&!$('liveAuto').checked)stop('หยุดการรีเฟรชโดยผู้ใช้','liveAuto');});
root.addEventListener('storage',e=>{if(active&&(e.key===null||['candle.ml.journal.v1','candle.ml.experience.v1'].includes(e.key)))stop('หยุด: คลังถูกแก้ไขจากอีกแท็บ • เปิดหน้าใหม่ก่อนเริ่ม','storage');});
document.addEventListener('visibilitychange',()=>{if(active&&document.hidden)tell('พักเมื่อหน้าเว็บไม่แสดง');});
// The controls are mirrors of the canonical chart controls. Native change handlers
// cancel outstanding requests and stop the collector; no extra market fetch here.
const mirrors={alPair:'marketPair',alFrame:'marketFrame',alHorizon:'horizon',alThreshold:'threshold'};
function syncControls(){for(const [dst,src] of Object.entries(mirrors)){const a=$(dst),b=$(src);if(!a.options.length){for(const o of b.options)a.add(new Option(o.text,o.value));}for(const o of a.options)o.disabled=Array.from(b.options).find(v=>v.value===o.value)?.disabled??false;a.value=b.value;}}
for(const [dst,src] of Object.entries(mirrors)){$(dst).addEventListener('change',()=>{const a=$(dst),b=$(src);if(!Array.from(b.options).some(o=>o.value===a.value&&!o.disabled)){syncControls();return;}if(a.value!==b.value){b.value=a.value;b.dispatchEvent(new Event('change',{bubbles:true}));}syncControls();choice();refreshPanel(true);});$(src).addEventListener('change',()=>{syncControls();refreshPanel(true);});}
const stamp=t=>new Date(t).toLocaleString('th-TH',{timeZone:'Asia/Bangkok'});
const duration=ms=>{let n=Math.max(0,Math.floor(ms/1000));return [Math.floor(n/3600),Math.floor(n/60)%60,n%60].map(v=>String(v).padStart(2,'0')).join(':');};
let sessionCache=null,progressCache=null;
function refreshPanel(force=false){try{const c=active?cfg:selection(),now=Date.now(),asset=({XAUUSD:'gold',XBTUSD:'btc',ETHUSD:'eth',SOLUSD:'sol'})[c.pair];if(force||!sessionCache||sessionCache.asset!==asset||now-sessionCache.at>=60000||now<sessionCache.at||(sessionCache.s.next&&now>=sessionCache.s.next))sessionCache={asset,at:now,s:root.CandleStream.schedule(asset,now)};const s=sessionCache.s;txt('alSession',s.open===null?'ไม่ทราบตาราง':s.open?'เปิดตามตาราง':'ปิดตามตาราง');txt('alSessionNote',(s.next?(s.open?'ปิด ':'เปิด ')+stamp(s.next)+' (ไทย) • ':'')+s.note+' • ไม่ยืนยันฟีดจริง');const m=root.CandleMarketRefreshStatus(),a=root.CandleJournalSnapshot();txt('alNext',!active?'หยุดอยู่':m.hidden?'พักหน้าเว็บ':m.state==='loading'?'กำลังโหลด':N(m.nextAt)?'อีก '+Math.max(0,Math.ceil((m.nextAt-now)/1000))+' วินาที':'รอตั้งเวลา');txt('alElapsed',duration(active?now-startedAt:elapsed));txt('alFeed',a.mode==='market'&&a.pair===c.pair&&a.frame===c.frame?(a.state==='ok'&&!a.blocked?'ข้อมูลแท่งปิดพร้อม':'ข้อมูลไม่พร้อม / '+a.state)+(N(a.fetchAt)?' • รับล่าสุด '+stamp(a.fetchAt):''):'ยังไม่โหลดตลาดที่เลือก');
 const raw=localStorage.getItem('candle.ml.experience.v1')||'[]',k=JSON.stringify([c.pair,c.provider,c.frame,c.horizon,c.threshold]);if(force||!progressCache||progressCache.raw!==raw||progressCache.k!==k){progressCache={raw,k,value:progress(JSON.parse(raw),c,root.CandleExperienceTrain,r=>root.CandleExperience.valid(r),now)};}const p=progressCache.value;txt('alProgressCount',p.used+'/100');$('alProgress').value=Math.min(100,p.used);txt('alProgressDetail',`กลุ่มนี้ ${p.total} รายการ • รอผล ${p.pending} • ตรวจผลในเครื่อง ${p.eligible} • ตัดซ้อน ${p.overlap} / ตรวจล่าช้า ${p.late} • ฝึก ${p.sizes[0]}/60 | ตรวจสอบ ${p.sizes[1]}/20 | ทดสอบ ${p.sizes[2]}/20`);txt('alProgressReady',p.ok?'พร้อมทดลองฝึกตามเกณฑ์ขั้นต่ำ • ยังไม่ยืนยันความแม่นยำ':'ยังไม่พร้อมฝึก • ชุดฝึกต้องมีขึ้น/ลง/ออกข้างอย่างละ 5 ตัวอย่างขึ้นไป ('+p.counts.join('/')+')');
 }catch(e){txt('alProgressCount','—/100');$('alProgress').value=0;txt('alProgressDetail','ตรวจความพร้อมไม่ได้: '+e.message);txt('alProgressReady','ไม่เปลี่ยนแปลงคลังข้อมูล');}}
syncControls();choice();counters();refreshPanel(true);setInterval(()=>{tick();if(!document.hidden){syncControls();refreshPanel();}},1000);
})(typeof globalThis!=='undefined'?globalThis:this);
