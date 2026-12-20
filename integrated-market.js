/* INT-01–08: compare evidence without combining probabilities or requesting data. */
(function(root){'use strict';
const pairs={gold:'XAUUSD',btc:'XBTUSD',eth:'ETHUSD',sol:'SOLUSD'}, dirs={up:'ขาขึ้น',down:'ขาลง',flat:'ออกข้าง'}, DAY=86400000;
function leader(v){if(!Array.isArray(v)||v.length!==3||v.some(x=>!Number.isFinite(x)||x<0))return null;const m=Math.max(...v);return v.filter(x=>x===m).length===1?['up','down','flat'][v.indexOf(m)]:null}
function assess(key,a,n,now=Date.now(),summarize){
 const pair=pairs[key], same=!!pair&&a?.mode==='market'&&a.pair===pair, fresh=same&&!a.blocked&&a.state==='ok'&&Number.isFinite(a.closedAt)&&a.closedAt<=now&&Number.isFinite(a.fetchAt)&&a.fetchAt<=now&&now-a.fetchAt<=180000;
 const history=fresh&&a.total>=30&&a.pct?leader([a.counts.up,a.counts.down,a.counts.flat]):null;
 const ml=fresh&&a.ml?leader(a.ml.raw):null;
 const entry=n?.entry, matching=n?.key===key, recent=matching&&entry&&!entry.restored&&Number.isFinite(entry.at)&&entry.at<=now&&now-entry.at<=900000&&!/ไม่สำเร็จ|กำลังค้นหา|ยกเลิก/.test(n.status||'');
 const items=recent?n.rows.filter(x=>x.retrieved===entry.at&&Number.isFinite(x.seen)&&x.seen<=now&&now-x.seen<=DAY):[];
 const news=items.length&&summarize?summarize(key,items,now):null;
 const counts=news?.counts||null, newsDirection=counts?(counts.support&&counts.pressure?'mixed':counts.support?'up':counts.pressure?'down':null):null;
 let verdict='หลักฐานยังไม่เพียงพอ', detail='ต้องมีกราฟตลาดของสินทรัพย์เดียวกันและข้อมูลที่ยังไม่ล่าช้า';
 if(fresh){detail='กราฟ: '+(dirs[a.trend]||'ไม่ชัดเจน')+' • สถิติย้อนหลัง: '+(dirs[history]||'ไม่ชัดเจน')+' • ML: '+(dirs[ml]||'ยังไม่พร้อม');
 const signals=[a.trend,history,ml,newsDirection].filter(x=>x==='up'||x==='down');
 if(newsDirection==='mixed'||(signals.includes('up')&&signals.includes('down'))){verdict='พบปัจจัยขัดแย้งกัน';detail+=' • ไม่สรุปทิศทางรวม';}
 else if(newsDirection&&newsDirection===a.trend&&history===a.trend&&ml===a.trend){verdict='หลักฐานมีทิศทางสอดคล้องกัน';detail+=' • ไม่ใช่หลักฐานยืนยันราคาจะเคลื่อนไหวทิศนี้';}
 else {verdict='ยังสรุปความสอดคล้องครบทุกด้านไม่ได้';detail+=' • ข่าวล่าสุด: '+(dirs[newsDirection]||'ไม่ชัดเจน / ไม่พร้อม');}}
 return {same,fresh,history,ml,matching,recent,items,counts,newsDirection,verdict,detail};
}
root.CandleIntegrated={assess,leader};if(typeof module!=='undefined')module.exports=root.CandleIntegrated;if(typeof document==='undefined')return;
const $=id=>document.getElementById(id), text=(id,v)=>{$(id).textContent=v}, stamp=t=>Number.isFinite(t)?new Intl.DateTimeFormat('th-TH',{timeZone:'Asia/Bangkok',dateStyle:'medium',timeStyle:'short'}).format(t):'—';
function draw(){const key=$('intAsset').value, now=Date.now(), a=root.CandleAnalysisSnapshot?.(),n=root.CandleDailySummary?.snapshot?.(),r=assess(key,a,n,now,root.CandleDailySummary?.summarize);text('intChart',pairs[key]?'ไปโหลดกราฟวิเคราะห์':'ไปดูกราฟตลาด (ดูราคาเท่านั้น)');text('intVerdict',r.verdict);text('intExplain',r.detail);text('intAsOf','ตรวจข้อมูลที่มีในเครื่อง ณ '+stamp(now)+' (ไทย) • ไม่ได้เรียกข้อมูลใหม่');
 text('intTech',r.fresh?`EMA: ${dirs[a.trend]} • RSI ${a.rsi.toFixed(1)}`:!pairs[key]?'หุ้นนี้ยังไม่มีข้อมูล OHLCV สำหรับวิเคราะห์':!r.same?'ยังไม่ได้โหลดกราฟตลาดจริงของสินทรัพย์นี้':'พักผลกราฟ: ข้อมูลเก่า / การเชื่อมต่อหรือกรอบเวลาไม่ตรง');
 text('intHistory',r.fresh?(a.pct?`ความถี่ในอดีต ขึ้น ${a.pct.up}% / ลง ${a.pct.down}% / ออกข้าง ${a.pct.flat}% • ${a.total} ตัวอย่าง`:'จำนวนเหตุการณ์ย้อนหลังไม่พอแสดงเปอร์เซ็นต์')+' • หลัง '+a.horizon+' แท่ง / เกณฑ์ ±'+a.threshold+'%':'ไม่ใช้ข้อมูลจำลอง CSV หรือกราฟต่างสินทรัพย์ในภาพรวม');
 text('intData',r.same?`${a.provider} • ${a.frame} • แท่งปิด ${stamp(a.closedAt)} • รับข้อมูล ${stamp(a.fetchAt)}`:'แหล่งข้อมูล: XAUS หรือ Kraken (เมื่อโหลดข้อมูลจริง)');
 text('intML',r.fresh&&a.ml?`ผลทดลอง ขึ้น ${a.ml.pct[0]}% / ลง ${a.ml.pct[1]}% / ออกข้าง ${a.ml.pct[2]}%`:r.fresh?'ยังไม่มีผล ML ที่ใช้ได้สำหรับชุดนี้':'พักผล ML จนข้อมูลกราฟพร้อม');
 text('intMLQuality',r.fresh&&a.ml?`ความแม่นยำย้อนหลัง ${a.ml.accuracy.toFixed(1)}% (${a.ml.test} ตัวอย่าง) • ยังไม่ยืนยันความแม่นยำอนาคต`+(a.ml.paired<60?' • ตัวอย่างเปรียบเทียบน้อย':a.ml.pairedML<=a.ml.pairedOld||a.ml.pairedMLBrier>=a.ml.pairedOldBrier?' • ยังไม่ชนะสถิติเดิมทั้งสองเกณฑ์':''):'ไม่ฝึกโมเดลอัตโนมัติ');$('intTrain').disabled=!r.fresh;
 text('intNewsResult',!r.matching?'ข่าวที่เปิดอยู่เป็นสินทรัพย์อื่น':!r.recent?'ยังไม่มีชุดข่าวล่าสุดที่ใช้เปรียบเทียบได้':!r.counts?'ไม่พบพาดหัวใน 24 ชม. ตามเวลาแหล่งข่าว จากรอบที่โหลด':`อาจหนุน ${r.counts.support} • อาจกดดัน ${r.counts.pressure} • ไม่ชัดเจน ${r.counts.unclear} พาดหัว`);
 text('intNewsDetail',r.counts?(r.newsDirection==='mixed'?'พบปัจจัยทั้งสองด้าน':r.newsDirection?'มีปัจจัยที่อาจ'+(r.newsDirection==='up'?'หนุน':'กดดัน'):'หลักฐานจากพาดหัวยังไม่ชัดเจน')+' • ไม่ใช่เปอร์เซ็นต์โอกาสขึ้นลง':'ข่าวย้อนหลังและประวัติยังอ่านได้ในหน้าข่าว แต่ไม่นำมาสรุปร่วมกับกราฟปัจจุบัน');
 text('intNewsScope',r.matching&&n.entry?`โหลด ${stamp(n.entry.at)} • ${n.entry.source} • ไม่ครอบคลุมทุกสำนัก`+(n.entry.notes?' • บางแหล่งขัดข้อง':''):'ใช้ข่าวที่โหลดเอง ไม่เรียก API เพิ่ม');
 const e=root.CandleEconomic?.next(now);text('intEco',e?`${e.title} • ${root.CandleEconomic.thai(Date.parse(e.at))} น.`:'ไม่มีเหตุการณ์ถัดไปในตาราง');text('intEcoDetail',e?`${root.CandleEconomic.impact(e)} • ปฏิทินบันทึกไว้ ไม่ใช่ผลประกาศจริง`:'ตรวจสอบกำหนดการจากต้นทาง');}
function jump(id){$(id)?.scrollIntoView({block:'start'});}
$('intChart').onclick=()=>{const k=$('intAsset').value;if(pairs[k]){if($('marketPair').value!==pairs[k]){$('marketPair').value=pairs[k];$('marketPair').dispatchEvent(new Event('change',{bubbles:true}));}jump('data')}else{$('liveAsset').value=k;$('liveAsset').dispatchEvent(new Event('change',{bubbles:true}));$('liveNav').click()}};
$('intNews').onclick=()=>{if($('newsAsset').value!==$('intAsset').value){$('newsAsset').value=$('intAsset').value;$('newsAsset').dispatchEvent(new Event('change',{bubbles:true}));}jump('newsSection')};$('intTrain').onclick=()=>jump('mlSection');$('intCalendar').onclick=()=>$('ecoNav').click();$('intRefresh').onclick=draw;$('intAsset').onchange=draw;document.addEventListener('visibilitychange',()=>{if(!document.hidden)draw()});root.CandlePerformance.watch('integratedSection',draw,3000);draw();
})(typeof globalThis!=='undefined'?globalThis:this);
