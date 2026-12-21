(function(root){'use strict';
const pairs=Object.freeze({gold:'XAUUSD',btc:'XBTUSD',eth:'ETHUSD',sol:'SOLUSD'});
function request(asset,frame){const pair=pairs[asset];if(!pair)return {ok:false,reason:'หุ้นนี้ยังไม่มีแหล่ง OHLCV อัตโนมัติ • ดู TradingView หรือใช้ CSV ที่ตรวจสอบเอง (ไม่ถือเป็นข้อมูลตลาดที่ยืนยันแล้ว)'};
 const minutes=frame==='D'?1440:Number(frame);if(![1,5,15,30,60,240,1440].includes(minutes))return {ok:false,reason:'กรอบเวลาไม่รองรับ'};
 if(pair==='XAUUSD'&&minutes>60)return {ok:false,reason:'XAUS รองรับ 1m–1H เท่านั้น • โปรดเลือกกรอบเวลาใหม่ ไม่เปลี่ยนกรอบให้อัตโนมัติ'};
 return {ok:true,pair,minutes};}
root.CandleBridge={request};if(typeof module!=='undefined')module.exports=root.CandleBridge;if(typeof document==='undefined')return;
const $=id=>document.getElementById(id);let busy=false;
const tell=t=>{for(const id of ['bridgeLiveStatus','bridgeChartStatus'])$(id).textContent=t;};
function display(){const a=root.CandleAnalysisSnapshot?.();if(!a)return;const t=Number.isFinite(a.closedAt)?new Date(a.closedAt).toLocaleString('th-TH',{timeZone:'Asia/Bangkok'}):'—';$('bridgeActive').textContent=a.mode==='market'?`กราฟที่แสดง: ${a.provider} • ${a.pair} • ${a.frame} • แท่งปิด ${t} (ไทย)${a.blocked?' • ไม่พร้อมสำหรับคาดการณ์ปัจจุบัน':''}`:a.mode==='demo'?'กราฟที่แสดง: ข้อมูลจำลอง (ไม่ใช่ตลาดจริง)':'กราฟที่แสดง: CSV • แหล่งข้อมูลยังไม่ยืนยัน';}
function setBusy(v){busy=v;for(const id of ['bridgeLive','bridgeAnalysis'])$(id).disabled=v;}
async function run(r,fromLive){if(busy)return;if(!r.ok){tell(r.reason);return;}const train=$('bridgeAutoTrain').checked;setBusy(true);tell('กำลังโหลดแท่งปิดจาก '+(r.pair==='XAUUSD'?'XAUS':'Kraken')+' • ไม่ใช้ข้อมูลจาก TradingView โดยตรง');
 try{if(fromLive){$('wsStop')?.click();$('liveAnalysisNav').click();$('chartSection').scrollIntoView({block:'start'});}const a=await root.CandleMarketBridgeLoad(r.pair,r.minutes);if(!a.ok){tell('โหลดไม่สำเร็จ: '+a.reason+' • กราฟเดิมไม่ใช่ผลการโหลดครั้งนี้');return;}
 const label=`โหลดสำเร็จ ${a.pair} ${a.frame} • ${a.count} แท่ง • ${a.provider}`;
 if(a.blocked){tell(label+' • '+(root.CandleMarketRecoveryStatus?.().reason||'ข้อมูลตลาดไม่พร้อม')+' • พักการฝึก ML อัตโนมัติ');return;}
 if(!train){tell(label+' • พร้อมตรวจข้อมูลและกดฝึก ML ด้วยตนเอง');return;}
 const snap=root.CandleAnalysisSnapshot();if(snap.mode!=='market'||snap.blocked||snap.pair!==a.pair||snap.frame!==a.frame){tell(label+' • ชุดข้อมูลเปลี่ยนแล้ว ไม่เริ่มฝึก');return;}
 const ready=root.CandleMarketRecoveryStatus?.().readiness;if(ready&&!ready.ok){tell(label+' • '+root.CandleMarketRecoveryStatus().reason);return;} $('probRun').click();tell(label+' • เริ่มฝึก ML บนเครื่องแล้ว ดูสถานะและผลในกล่องความน่าจะเป็น (ข้อมูลอาจไม่เพียงพอ)');
 }catch(e){tell('โหลดไม่สำเร็จ: '+e.message+' • ตรวจสอบกราฟที่แสดงก่อนวิเคราะห์');}finally{setBusy(false);display();}}
$('bridgeLive').onclick=()=>run(request($('liveAsset').value,$('liveFrame').value),true);
$('bridgeAnalysis').onclick=()=>{const key=Object.keys(pairs).find(k=>pairs[k]===$('marketPair').value);run(request(key,$('marketFrame').value),false);};
$('bridgeDemo').onclick=()=>{$('demo').click();tell('สลับเป็นข้อมูลจำลองแล้ว • ไม่ใช่ผลตลาดจริง');display();};
for(const id of ['liveAsset','liveFrame','marketPair','marketFrame'])$(id).addEventListener('change',()=>{if(!busy)tell('เปลี่ยนตัวเลือกแล้ว • กดนำข้อมูลตลาดจริงมาวิเคราะห์เพื่อโหลดชุดใหม่');});
$('demo').addEventListener('click',()=>{if(!busy)tell('ข้อมูลจำลอง • ไม่ใช่ตลาดจริง');display();});
setInterval(()=>{if(!document.hidden)display();},1500);display();
})(typeof globalThis!=='undefined'?globalThis:this);
