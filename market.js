(function(root){'use strict';
const interval=900000,pair='XBTUSD',url='https://api.kraken.com/0/public/OHLC?pair='+pair+'&interval=15';
function parse(payload,now=Date.now()){
 if(!payload||!Array.isArray(payload.error)||payload.error.length||!payload.result)throw Error('API ตอบกลับผิดปกติ');
 const keys=Object.keys(payload.result).filter(k=>k!=='last');if(keys.length!==1||!['XXBTZUSD','XBTUSD'].includes(keys[0]))throw Error('คู่ราคาไม่ตรง');
 const a=payload.result[keys[0]];if(!Array.isArray(a)||a.length<41||a.length>721)throw Error('จำนวนแท่งไม่ถูกต้อง');
 const num=v=>typeof v==='number'||(typeof v==='string'&&v.trim()!=='')?Number(v):NaN;
 let prev=-Infinity;const all=a.map(v=>{if(!Array.isArray(v)||v.length<8)throw Error('ข้อมูล OHLCV ไม่ครบ');let [t,o,h,l,c,,vol]=v.map(num),time=t*1000;if(!Number.isSafeInteger(time)||time%interval!==0||time<=prev||time>now+60000||![o,h,l,c].every(x=>Number.isFinite(x)&&x>0)||h<Math.max(o,c)||l>Math.min(o,c)||!Number.isFinite(vol)||vol<0)throw Error('OHLCV หรือเวลาไม่ถูกต้อง');prev=time;return {time,open:o,high:h,low:l,close:c,volume:vol};});
 // Kraken guarantees last entry is uncommitted. Exclude it even if local clock is ahead.
 const rows=all.slice(0,-1).filter(r=>r.time+interval<=now);if(rows.length<40)throw Error('แท่งปิดไม่เพียงพอ');
 if(rows.some((r,i)=>i&&r.time-rows[i-1].time!==interval))throw Error('ข้อมูลมีช่วงเวลาขาดหาย ไม่เติมแท่งเทียนเอง');
 return rows;
}
async function fetchRows(signal){const res=await fetch(url,{signal,cache:'no-store',credentials:'omit'});if(!res.ok)throw Error('HTTP '+res.status);return parse(await res.json());}
root.CandleMarket={interval,pair,url,parse,fetchRows};if(typeof module!=='undefined')module.exports=root.CandleMarket;
})(typeof window==='undefined'?globalThis:window);
