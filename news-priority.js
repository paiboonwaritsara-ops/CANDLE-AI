/* NEWS-08. Reading priority, not probability or verified market impact. */
(function(root){'use strict';
const H=3600000;
const subjects={gold:/\b(gold prices?|gold futures|gold market|gold bullion|bullion|xau\/?usd|gold demand|gold supply)\b|ทองคำ/i,nvda:/\b(nvidia|nvda)\b/i,aapl:/\b(apple inc|aapl|iphone|ipad|macbook|apple (?:stock|shares|earnings|revenue|ceo|services))\b/i,msft:/\b(microsoft|msft)\b/i,tsla:/\b(tesla|tsla)\b/i,amd:/\b(advanced micro devices|amd)\b/i,googl:/\b(google|googl|alphabet inc|alphabet (?:stock|shares|earnings|revenue))\b/i,amzn:/\b(amzn|amazon\.com|amazon (?:stock|shares|earnings|revenue|web services|prime)|aws)\b/i,meta:/\b(meta platforms|meta (?:stock|shares|earnings|revenue|ai)|facebook|instagram|whatsapp)\b/i,btc:/\b(bitcoin|btcusd|btc)\b/i,eth:/\b(ethereum|ethusd|ether)\b/i,sol:/\b(solana|solusd)\b/i};
const macro=[['นโยบายดอกเบี้ย',/\b(fed|fomc|federal reserve|interest rates?|rate cuts?|rate hikes?|monetary policy)\b|เฟด|ดอกเบี้ย/i],['เงินเฟ้อและการจ้างงาน',/\b(inflation|cpi|pce|consumer price index|producer price index|payrolls?|employment situation|jobs report)\b|เงินเฟ้อ|การจ้างงาน/i],['ดอลลาร์และพันธบัตร',/\b(us dollar|u\.s\. dollar|dollar index|dxy|treasury yields?|real yields?)\b|ดอลลาร์|ผลตอบแทนพันธบัตร/i],['อุปสงค์ทองและความเสี่ยงโลก',/\b(central banks?.{0,40}gold|geopolitical tensions|geopolitical risks|middle east tensions)\b|ธนาคารกลาง.{0,20}ทอง|ความตึงเครียดระหว่างประเทศ/i]];
const event=[['ผลประกอบการ / ประมาณการ',/\b(earnings|quarterly results|revenue|profit|eps|guidance|market share)\b|ผลประกอบการ|รายได้|กำไร/i],['กฎระเบียบ / การส่งออก',/\b(antitrust|export restrictions?|sanctions?|tariffs?|regulatory fines?|lawsuits?|recall|ban|court ruling|regulation)\b|ส่งออก|กฎหมาย|ค่าปรับ/i],['อุปสงค์ / ความเสี่ยงธุรกิจ',/\b(demand|deliveries|orders|supply shortage|outage|hack|bankruptcy|security breach|etf approval|acquisition|merger)\b|ความต้องการ|ยอดส่งมอบ|ควบรวม/i]];
const uncertain=/\b(may|might|could|likely|rumou?rs?|speculat\w*|reportedly|forecast\w*|expects?|expected|if|denies|denied)\b|[?？]|อาจ|คาด|ข่าวลือ|หาก|ปฏิเสธ/i;
function assess(key,row,now=Date.now()){
 const title=String(row?.title||''); const seen=row?.seen; const valid=Number.isFinite(seen)&&seen<=now+60000&&seen>=now-30*24*H; const age=valid?Math.max(0,(now-seen)/H):Infinity;
 const direct=!!subjects[key]?.test(title), m=key==='gold'?macro.filter(x=>x[1].test(title)).map(x=>x[0]):[], ev=event.filter(x=>x[1].test(title)).map(x=>x[0]);
 const relevant=direct||m.length>0, material=key==='gold'?m.length>0||(direct&&ev.length>0):direct&&ev.length>0;
 const level=!relevant||!valid||age>72?'low':material&&age<=24?'high':'medium';
 const reasons=[direct?'พบชื่อสินทรัพย์หรือคำที่เกี่ยวข้องในพาดหัว':m.length?'พบปัจจัยเศรษฐกิจที่เกี่ยวข้องกับทองคำ':'ยังไม่พบความเกี่ยวข้องชัดเจน',...m,...(direct?ev:[]),!valid?'เวลาไม่พร้อมใช้':age<=24?'เวลาตามแหล่งไม่เกิน 24 ชม.':age<=72?'เวลาตามแหล่ง 1–3 วัน':'เวลาตามแหล่งเกิน 3 วัน'];
 if(uncertain.test(title))reasons.push('มีเงื่อนไขหรือการคาดการณ์ ต้องอ่านต้นฉบับ');
 return {level,reasons,age};
}
function rank(key,rows,now=Date.now(),order='priority',filter='all'){
 const weights={high:3,medium:2,low:1};const items=rows.map(row=>({row,...assess(key,row,now)}));const counts={high:0,medium:0,low:0};for(const x of items)counts[x.level]++;
 const visible=items.filter(x=>filter==='all'||x.level===filter).sort((a,b)=>(order==='priority'?weights[b.level]-weights[a.level]:0)||b.row.seen-a.row.seen);return {counts,visible};
}
const api={assess,rank};if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.CandleNewsPriority=api;
})(typeof globalThis!=='undefined'?globalThis:this);
