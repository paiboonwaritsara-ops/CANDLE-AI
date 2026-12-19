(function(root){'use strict';
const assets=Object.freeze({XBTUSD:Object.freeze({label:'BTC/USD',unit:'BTC',keys:['XXBTZUSD','XBTUSD','BTCUSD']}),ETHUSD:Object.freeze({label:'ETH/USD',unit:'ETH',keys:['XETHZUSD','ETHUSD']}),SOLUSD:Object.freeze({label:'SOL/USD',unit:'SOL',keys:['SOLUSD']})});
const frames=Object.freeze({1:'1m',5:'5m',15:'15m',30:'30m',60:'1H',240:'4H',1440:'1D'});
function config(pair='XBTUSD',minutes=15){if(!Object.hasOwn(assets,pair)||!Number.isInteger(minutes)||!Object.hasOwn(frames,minutes))throw Error('สินทรัพย์หรือกรอบเวลาไม่รองรับ');return Object.freeze({pair,minutes,interval:minutes*60000,label:assets[pair].label,unit:assets[pair].unit,frame:frames[minutes],url:'https://api.kraken.com/0/public/OHLC?pair='+pair+'&interval='+minutes});}
function parse(payload,now=Date.now(),pair="XBTUSD",minutes=15){
 const {interval}=config(pair,minutes);
 if(!payload||!Array.isArray(payload.error)||payload.error.length||!payload.result)throw Error('API ตอบกลับผิดปกติ');
 const keys=Object.keys(payload.result).filter(k=>k!=='last');if(keys.length!==1||!assets[pair].keys.includes(keys[0]))throw Error('คู่ราคาไม่ตรง');
 const a=payload.result[keys[0]];if(!Array.isArray(a)||a.length<41||a.length>720)throw Error('จำนวนแท่งไม่ถูกต้อง');
 const num=v=>typeof v==='number'||(typeof v==='string'&&v.trim()!=='')?Number(v):NaN;
 let prev=-Infinity;const all=a.map(v=>{if(!Array.isArray(v)||v.length<8)throw Error('ข้อมูล OHLCV ไม่ครบ');let [t,o,h,l,c,,vol]=v.map(num),time=t*1000;if(!Number.isSafeInteger(time)||time%interval!==0||time<=prev||time>now+60000||![o,h,l,c].every(x=>Number.isFinite(x)&&x>0)||h<Math.max(o,c)||l>Math.min(o,c)||!Number.isFinite(vol)||vol<0)throw Error('OHLCV หรือเวลาไม่ถูกต้อง');prev=time;return {time,open:o,high:h,low:l,close:c,volume:vol};});
 // Kraken guarantees last entry is uncommitted. Exclude it even if local clock is ahead.
 const rows=all.slice(0,-1).filter(r=>r.time+interval<=now);if(rows.length<40)throw Error('แท่งปิดไม่เพียงพอ');
 if(rows.some((r,i)=>i&&r.time-rows[i-1].time!==interval))throw Error('ข้อมูลมีช่วงเวลาขาดหาย ไม่เติมแท่งเทียนเอง');
 return rows;
}
async function fetchRows(signal,pair="XBTUSD",minutes=15){const {url}=config(pair,minutes);const res=await fetch(url,{signal,cache:'no-store',credentials:'omit'});if(!res.ok)throw Error('HTTP '+res.status);return parse(await res.json(),Date.now(),pair,minutes);}
root.CandleMarket={assets,frames,config,parse,fetchRows};if(typeof module!=='undefined')module.exports=root.CandleMarket;
})(typeof window==='undefined'?globalThis:window);
