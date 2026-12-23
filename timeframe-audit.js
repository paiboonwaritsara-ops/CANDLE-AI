/* B3-04: read-only higher timeframe aggregation; never calls network, trainer or storage. */
(function(root){'use strict';
const frames=[['1m',60000],['5m',300000],['15m',900000],['30m',1800000],['1H',3600000],['4H',14400000],['1D',86400000]];
const positive=x=>Number.isFinite(x)&&x>0;
const valid=c=>c&&Number.isSafeInteger(c.time)&&c.time>0&&['open','high','low','close'].every(k=>positive(c[k]))&&c.high>=Math.max(c.open,c.close,c.low)&&c.low<=Math.min(c.open,c.close,c.high);
function aggregate(a,base,target,cutoff){
 if(!Array.isArray(a)||a.length>3000||!Number.isSafeInteger(base)||base<=0||!Number.isSafeInteger(target)||target<base||target%base||!positive(cutoff))throw Error('กรอบเวลาหรือข้อมูลไม่รองรับ');
 if(a.some((c,i)=>!valid(c)||c.time%base!==0||(i&&c.time<=a[i-1].time)||c.time+base>cutoff))throw Error('พบเวลา/ราคาแท่งผิดรูปแบบ หรือแท่งยังไม่ปิด');
 const bins=new Map(),ratio=target/base;for(const c of a){const t=Math.floor(c.time/target)*target;let b=bins.get(t);if(!b){b={time:t,open:c.open,high:c.high,low:c.low,close:c.close,count:0,first:c.time,last:c.time};bins.set(t,b);}b.high=Math.max(b.high,c.high);b.low=Math.min(b.low,c.low);b.close=c.close;b.count++;b.last=c.time;}
 const candles=[];let incomplete=0;for(const b of bins.values()){if(b.count!==ratio||b.first!==b.time||b.last!==b.time+target-base||b.time+target>cutoff){incomplete++;continue;}const {time,open,high,low,close}=b;candles.push({time,open,high,low,close});}
 let tail=0;for(let i=candles.length-1;i>=0;i--){if(i<candles.length-1&&candles[i+1].time-candles[i].time!==target)break;tail++;}
 const last=candles.at(-1),expectedEnd=Math.floor(cutoff/target)*target,latest=!!last&&last.time+target===expectedEnd;
 let trend='insufficient',fast=null,slow=null,change=null;
 if(tail>=20&&latest){const window=candles.slice(-20),avg=n=>window.slice(-n).reduce((sum,c)=>sum+c.close,0)/n;fast=avg(5);slow=avg(20);change=(last.close/window[0].close-1)*100;if(![fast,slow,change].every(Number.isFinite))throw Error('ค่าคำนวณไม่ถูกต้อง');const epsilon=Math.max(Math.abs(fast),Math.abs(slow))*Number.EPSILON*32;trend=Math.abs(fast-slow)<=epsilon?'flat':fast>slow?'up':'down';}
 return {candles,incomplete,tail,latest,closed:last?last.time+target:null,trend,fast,slow,change};
}
function inspect(s,now=Date.now()){
 if(!s||s.mode!=='market')throw Error('ต้องใช้ข้อมูลตลาดจริงในกราฟปัจจุบัน');
 const base=frames.find(([name])=>name===s.frame)?.[1];
 if(!base||s.interval!==base||!s.pair||!s.provider||!Array.isArray(s.candles)||!s.candles.length||!positive(now)||!positive(s.closedAt)||!positive(s.fetchAt))throw Error('ข้อมูลแหล่งตลาดหรือเวลาไม่ครบ');
 if(s.closedAt>now||s.fetchAt>now)throw Error('เวลารายงานอยู่ในอนาคต');
 if(s.candles.at(-1).time+base!==s.closedAt)throw Error('เวลาปิดไม่ตรงกับสมมติฐานเวลาเริ่มแท่ง • ไม่รวมกรอบ');
 const fresh=s.state==='ok'&&s.blocked===false&&now-s.closedAt<=2*base&&now-s.fetchAt<=2*base;
 const rows=frames.filter(([,ms])=>ms>=base&&ms%base===0).map(([frame,ms])=>({frame,ms,...aggregate(s.candles,base,ms,s.closedAt)}));
 const comparable=rows.filter(r=>r.trend!=='insufficient'),directions=new Set(comparable.map(r=>r.trend));
 return {fresh,rows,source:`${s.pair} / ${s.frame} / ${s.provider}`,count:s.candles.length,agreement:!fresh?'paused':comparable.length<2?'insufficient':directions.size===1?'same':'mixed',comparable:comparable.length};
}
if(typeof module!=='undefined')module.exports={aggregate,inspect,frames};
if(typeof document==='undefined')return;const $=id=>document.getElementById(id);if(!$('tfAudit'))return;
const labels={up:'SMA5 สูงกว่า SMA20',down:'SMA5 ต่ำกว่า SMA20',flat:'SMA5 เท่ากับ SMA20 (ในขอบความคลาดเคลื่อนเลขทศนิยม)',insufficient:'ข้อมูลต่อเนื่อง/ความสดของกรอบไม่พอ'};
const fmt=t=>t===null?'—':new Date(t).toISOString().replace('T',' ').slice(0,16)+' UTC';
$('tfInspect').addEventListener('click',()=>{const body=$('tfRows');body.replaceChildren();$('tfAgreement').textContent='—';$('tfSource').textContent='—';try{const r=inspect(root.CandleRiskSnapshot?.());$('tfSource').textContent=`${r.source} • ${r.count} แท่งต้นทาง • ตรวจ ${new Date().toLocaleString('th-TH')}`;for(const v of r.rows){const tr=document.createElement('tr');for(const x of [v.frame,`${v.candles.length} / ${v.tail}`,v.incomplete,fmt(v.closed),r.fresh?labels[v.trend]:'พัก: ฟีดไม่พร้อม',r.fresh&&v.change!==null?v.change.toFixed(2)+'%':'—']){const td=document.createElement('td');td.textContent=String(x);tr.append(td);}body.append(tr);}$('tfAgreement').textContent=({paused:'พักเปรียบเทียบ: ฟีดไม่พร้อมหรือล่าช้า',insufficient:'มีกรอบพร้อมเปรียบเทียบน้อยกว่า 2 กรอบ',same:'กรอบที่ตรวจได้ให้ความสัมพันธ์ SMA เหมือนกัน',mixed:'กรอบที่ตรวจได้ให้ความสัมพันธ์ SMA ต่างกัน'})[r.agreement]+` • ${r.fresh?r.comparable:0}/${r.rows.length} กรอบพร้อม`;$('tfStatus').textContent='ตรวจเสร็จ • อ่านภาพข้อมูล ณ เวลากดเท่านั้น';}catch(e){$('tfStatus').textContent='ตรวจไม่ได้: '+e.message;}});
})(typeof globalThis!=='undefined'?globalThis:this);
