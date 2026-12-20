(function(root){'use strict';
const PAIRS={gold:'XAUUSD',btc:'XBTUSD',eth:'ETHUSD',sol:'SOLUSD'}, H=3600000, N=14;
function valid(r){return r&&Number.isFinite(r.time)&&[r.open,r.high,r.low,r.close].every(x=>Number.isFinite(x)&&x>0)&&r.high>=Math.max(r.open,r.close)&&r.low<=Math.min(r.open,r.close);}
function volatility(rows,interval){
 if(!Array.isArray(rows)||!Number.isFinite(interval)||interval<=0||!rows.length)return {ok:false,n:0};
 let start=rows.length-1;if(!valid(rows[start]))return {ok:false,n:0};while(start>0&&valid(rows[start-1])&&rows[start].time-rows[start-1].time===interval)start--;
 const r=rows.slice(start);if(r.length<N+1)return {ok:false,n:r.length};
 let atr=0,series=[],lastTR=0,prevATR=null;for(let i=1;i<r.length;i++){let tr=Math.max(r[i].high-r[i].low,Math.abs(r[i].high-r[i-1].close),Math.abs(r[i].low-r[i-1].close));lastTR=tr;if(i<=N){atr+=tr;if(i===N)atr/=N;}else{prevATR=atr;atr=(atr*(N-1)+tr)/N;}if(i>=N)series.push(100*atr/r[i].close);}
 const pct=series.at(-1),ref=series.slice(0,-1).slice(-100),rank=ref.length>=30?100*ref.filter(x=>x<pct).length/ref.length:null;
 // Equal values count as mid-rank to avoid classifying constant volatility as low.
 const percentile=rank===null?null:rank+50*ref.filter(x=>x===pct).length/ref.length;
 const level=percentile===null?'unknown':percentile>=80?'high':percentile<=20?'low':'normal';
 const ratio=prevATR>0?lastTR/prevATR:null, unusual=ratio!==null&&ratio>=3;
 return {ok:true,n:r.length,atr,pct,percentile,level,refN:ref.length,lastTR,ratio,unusual,change:100*(r.at(-1).close/r.at(-2).close-1)};
}
function assess(key,a,n,events,now=Date.now(),integrate,summarize){
 const pair=PAIRS[key],same=!!pair&&a?.mode==='market'&&a.pair===pair;
 const fresh=same&&!a.blocked&&a.state==='ok'&&Number.isFinite(a.interval)&&a.interval>0&&Number.isFinite(a.fetchAt)&&a.fetchAt<=now&&now-a.fetchAt<=180000&&Number.isFinite(a.closedAt)&&a.closedAt<=now&&now-a.closedAt<=2*a.interval&&a.candles?.at(-1)?.time+a.interval===a.closedAt;
 const v=fresh?volatility(a.candles,a.interval):{ok:false,n:0};
 const evidence=integrate?integrate(key,a,n,now,summarize):null;
 const conflict=!!(fresh&&evidence?.verdict==='พบปัจจัยขัดแย้งกัน');
 const relevant=(Array.isArray(events)?events:[]).filter(e=>e.kind!=='strategy'&&Number.isFinite(Date.parse(e.at))).map(e=>({...e,delta:Date.parse(e.at)-now})).filter(e=>e.delta>=-H&&e.delta<=24*H).sort((x,y)=>Math.abs(x.delta)-Math.abs(y.delta));
 const near=relevant.filter(e=>e.delta<=2*H),alerts=[];
 if(!fresh)alerts.push(!pair?'ยังไม่มี OHLCV หุ้นสำหรับวัดความผันผวน':!same?'ยังไม่ได้โหลดกราฟตลาดจริงของสินทรัพย์นี้':'ข้อมูลกราฟไม่สดหรือการเชื่อมต่อไม่พร้อม');
 else if(!v.ok)alerts.push('แท่งปิดต่อเนื่องไม่พอสำหรับ ATR (ต้องมีอย่างน้อย 15 แท่ง)');
 else {if(v.level==='unknown')alerts.push('ข้อมูลอ้างอิง ATR ยังไม่พอจัดระดับ (ต้องมี 30 ค่าก่อนหน้า)');if(v.level==='high')alerts.push('ATR% อยู่ในกลุ่มสูงเมื่อเทียบกับประวัติกรอบเวลาเดียวกัน');if(v.unusual)alerts.push('ช่วงราคาแท่งล่าสุดกว้างอย่างน้อย 3 เท่าของ ATR ก่อนหน้า');}
 if(conflict)alerts.push('กราฟ สถิติ ML หรือข่าวมีหลักฐานขัดแย้งกัน');
 if(near.length)alerts.push('เหตุการณ์เศรษฐกิจใกล้ถึงกำหนดหรือเพิ่งพ้นกำหนดตามตาราง');else if(relevant.length)alerts.push('มีเหตุการณ์เศรษฐกิจใน 24 ชั่วโมงข้างหน้า');
 if(!evidence?.recent)alerts.push('ข่าวล่าสุดยังไม่พร้อมสำหรับการประเมินร่วม');
 return {same,fresh,v,evidence,conflict,relevant,near,alerts};
}
root.CandleRisk={volatility,assess};if(typeof module!=='undefined')module.exports=root.CandleRisk;if(typeof document==='undefined')return;
const $=id=>document.getElementById(id);if(!$('riskSection'))return;
const text=(id,s)=>{$(id).textContent=s},fmt=n=>Number.isFinite(n)?n.toLocaleString('en-US',{maximumFractionDigits:6}):'—',stamp=t=>Number.isFinite(t)?new Intl.DateTimeFormat('th-TH',{timeZone:'Asia/Bangkok',dateStyle:'medium',timeStyle:'short'}).format(t):'—';
function draw(){const key=$('intAsset').value,a=root.CandleRiskSnapshot?.(),now=Date.now(),r=assess(key,a,root.CandleDailySummary?.snapshot?.(),root.CandleEconomic?.events,now,root.CandleIntegrated?.assess,root.CandleDailySummary?.summarize),v=r.v;
 text('riskAsset',$('intAsset').selectedOptions[0].textContent+' • '+(r.same?a.frame:'ยังไม่มีกรอบเวลาตลาดที่ตรงกัน'));
 text('riskATR',v.ok?fmt(v.atr):'—');text('riskPct',v.ok?fmt(v.pct)+'%':'—');text('riskLevel',v.ok?({high:'สูง',normal:'ปานกลาง',low:'ต่ำ',unknown:'ข้อมูลอ้างอิงไม่พอ'})[v.level]:'ยังประเมินไม่ได้');text('riskRank',v.ok?`แท่งต่อเนื่อง ${v.n} • ATR% อ้างอิง ${v.refN} ค่า • เปอร์เซ็นไทล์ ${v.percentile===null?'—':v.percentile.toFixed(1)}`:'ใช้แท่งปิดจากตลาดจริงเท่านั้น');
 text('riskMove',v.ok?`แท่งล่าสุด ${v.change.toFixed(3)}% • True Range / ATR ก่อนหน้า ${v.ratio===null?'—':v.ratio.toFixed(2)+'×'}${v.unusual?' • ช่วงราคากว้างผิดปกติตามเกณฑ์':''}`:'ยังไม่มีข้อมูลที่ใช้ได้');
 text('riskData',r.fresh?`${a.provider} • แท่งปิด ${stamp(a.closedAt)} • รับข้อมูล ${stamp(a.fetchAt)}`:r.same?'พักผลเนื่องจากข้อมูลไม่พร้อม • '+stamp(a.closedAt):'ไม่ใช้กราฟจำลอง ภาพ OCR หรือ TradingView Widget เป็นข้อมูลราคา');
 text('riskConflict',r.conflict?'พบหลักฐานขัดแย้งกัน':r.fresh?r.evidence?.verdict||'ยังประเมินไม่ได้':'ยังตรวจความสอดคล้องไม่ได้');
 text('riskEco',r.relevant.length?r.relevant.map(e=>`${e.title} • ${stamp(Date.parse(e.at))} น. (${e.delta<0?'พ้นกำหนดตามตาราง':e.delta<=2*H?'ภายใน 2 ชม.':'ภายใน 24 ชม.'})`).join(' | '):'ไม่มีเหตุการณ์ในช่วง −1 ถึง +24 ชม. จากตารางที่มี');
 $('riskAlerts').replaceChildren(...r.alerts.map(s=>{const li=document.createElement('li');li.textContent=s;return li;}));if(!r.alerts.length){let li=document.createElement('li');li.textContent='ไม่พบคำเตือนตามเกณฑ์ที่ตรวจได้ ไม่ได้หมายถึงไม่มีความเสี่ยง';$('riskAlerts').append(li);}
 text('riskTime','ตรวจ ณ '+stamp(now)+' • ไม่เรียก API เพิ่ม');}
 $('riskRefresh').onclick=draw;$('riskChart').onclick=()=> $('intChart').click();$('riskCalendar').onclick=()=> $('ecoNav').click();$('intAsset').addEventListener('change',draw);document.addEventListener('visibilitychange',()=>{if(!document.hidden)draw()});root.CandlePerformance.watch('riskSection',draw,3000);draw();
})(typeof globalThis!=='undefined'?globalThis:this);
