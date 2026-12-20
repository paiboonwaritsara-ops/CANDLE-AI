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
root.CandleAutoLearning={gate,key,decision};if(typeof module!=='undefined')module.exports=root.CandleAutoLearning;if(typeof document==='undefined')return;
const $=id=>document.getElementById(id),txt=(id,v)=>$(id).textContent=v;
const J=root.CandleJournalAuto,X=root.CandleExperienceAuto;let active=false,cfg=null,attempts=new Set(),done=new Set(),saved=0,journal=0,skipped=0;
function selection(){return {...root.CandleMarket.config($('marketPair').value,Number($('marketFrame').value)),horizon:Number($('horizon').value),threshold:Number($('threshold').value)};}
function choice(){try{let c=active?cfg:selection();txt('alChoice',`${c.label} • ${c.frame} • ${c.provider} • หลัง ${c.horizon} แท่ง / ±${c.threshold}%`);}catch(e){txt('alChoice',e.message);}}
function tell(s){txt('alStatus',s);}
function counters(){txt('alSaved',saved);txt('alJournal',journal);txt('alSkipped',skipped);}
function stop(reason='หยุดโดยผู้ใช้'){active=false;cfg=null;$('alStart').disabled=false;$('alStop').disabled=true;if($('liveAuto').checked){$('liveAuto').checked=false;$('liveAuto').dispatchEvent(new Event('change'));}tell(reason);choice();}
function start(){if(active)return;try{cfg=selection();if(!J||!X)throw Error('คลังข้อมูลไม่พร้อม');const a=root.CandleJournalSnapshot();if(![J.state(a),X.state(a)].every(s=>s.ok&&!s.full))throw Error('คลังเต็มหรือไม่พร้อม กรุณาตรวจคลังก่อน');active=true;attempts=new Set();done=new Set();saved=journal=skipped=0;counters();txt('alLast','ยังไม่ได้บันทึกในรอบนี้');$('alStart').disabled=true;$('alStop').disabled=false;choice();tell('เริ่มแล้ว • รอแท่งปิดจากตลาด');if(!$('liveAuto').checked){$('liveAuto').checked=true;$('liveAuto').dispatchEvent(new Event('change'));}tick();}catch(e){stop('เริ่มไม่ได้: '+e.message);}}
function tick(){if(!active)return;if(document.hidden){tell('พักเมื่อหน้าเว็บไม่แสดง • ไม่ทำงานเบื้องหลัง');return;}if(!$('liveAuto').checked){stop('หยุดแล้ว • การรีเฟรชตลาดถูกปิดหรือเปลี่ยนแหล่งข้อมูล');return;}
 try{const a=root.CandleJournalSnapshot(),g=gate(a,cfg);if(g){tell(g);return;}const k=key(a);if(done.has(k)){tell('กำลังเฝ้าตลาด • รอแท่งปิดใหม่');return;}if($('mlTrain').disabled){tell('กำลังฝึก ML บนอุปกรณ์');return;}
 const d=decision(a,cfg,[J.state(a),X.state(a)],attempts.has(k));
 if(d.action==='stop'){stop(d.reason);return;}if(d.action==='wait'){tell(d.reason);return;}if(d.action==='skip'){done.add(k);skipped++;counters();txt('alLast',d.reason);tell('เฝ้าตลาด • '+d.reason);return;}
 if(d.action==='train'){attempts.add(k);$('mlTrain').click();tell('กำลังฝึก ML สำหรับแท่งปิดใหม่');return;}
 // Both stores validate current data again. Save experience first; journal event sees duplicate and does not overwrite it.
 const x=X.save();if(x.added)saved++;counters();if(!x.added){stop('หยุด: เก็บประสบการณ์ไม่สำเร็จ • ตรวจกล่องคลังประสบการณ์');return;}
 const j=J.save();if(j.added)journal++;counters();if(!j.added){stop('หยุด: เก็บประสบการณ์แล้ว แต่เก็บสถิติไม่สำเร็จ • ไม่ย้อนลบข้อมูล');return;}
 done.add(k);txt('alLast','เก็บทั้งสองคลังแล้ว • แท่งปิด '+new Date(a.closedAt).toLocaleString('th-TH',{timeZone:'Asia/Bangkok'})+' (ไทย)');tell('บันทึกสำเร็จ • รอตรวจผลตลาดและแท่งถัดไป');
 }catch(e){stop('หยุดเพื่อความปลอดภัย: '+e.message);}}
$('alStart').onclick=start;$('alStop').onclick=()=>stop();
for(const id of ['marketPair','marketFrame','horizon','threshold','file'])$(id).addEventListener('change',()=>{if(active)stop('หยุดเมื่อเปลี่ยนการตั้งค่าหรือข้อมูล • กดเริ่มใหม่');else choice();});
for(const id of ['demo','liveStop','bridgeLive','bridgeAnalysis'])$(id).addEventListener('click',()=>{if(active)stop('หยุดเมื่อเปลี่ยนการเชื่อมต่อ • กดเริ่มใหม่');},true);
$('liveAuto').addEventListener('change',()=>{if(active&&!$('liveAuto').checked)stop('หยุดการรีเฟรชโดยผู้ใช้');});
root.addEventListener('storage',e=>{if(active&&(e.key===null||['candle.ml.journal.v1','candle.ml.experience.v1'].includes(e.key)))stop('หยุด: คลังถูกแก้ไขจากอีกแท็บ • เปิดหน้าใหม่ก่อนเริ่ม');});
document.addEventListener('visibilitychange',()=>{if(active&&document.hidden)tell('พักเมื่อหน้าเว็บไม่แสดง');});
setInterval(tick,1000);choice();counters();
})(typeof globalThis!=='undefined'?globalThis:this);
