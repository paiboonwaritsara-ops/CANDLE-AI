(function(root){'use strict';
const catalog={
 doji:{name:'Doji',thai:'โดจิ',direction:'neutral',description:'ราคาเปิดและปิดใกล้กัน อาจสะท้อนความลังเล ไม่ยืนยันทิศทาง'},
 hammer:{name:'Hammer',thai:'ค้อน',direction:'up',description:'หลังราคาลดลง มีไส้ล่างยาวและตัวแท่งเล็ก อาจสะท้อนแรงซื้อกลับ'},
 shooting:{name:'Shooting Star',thai:'ดาวตก',direction:'down',description:'หลังราคาขึ้น มีไส้บนยาวและตัวแท่งเล็ก อาจสะท้อนแรงขายกลับ'},
 bullEngulf:{name:'Bullish Engulfing',thai:'กลืนกินขาขึ้น',direction:'up',description:'หลังราคาลดลง ตัวแท่งขึ้นครอบตัวแท่งลงก่อนหน้า'},
 bearEngulf:{name:'Bearish Engulfing',thai:'กลืนกินขาลง',direction:'down',description:'หลังราคาขึ้น ตัวแท่งลงครอบตัวแท่งขึ้นก่อนหน้า'},
 morning:{name:'Morning Star',thai:'ดาวรุ่ง',direction:'up',description:'แท่งลงยาว ตามด้วยแท่งเล็ก และแท่งขึ้นปิดเหนือกึ่งกลางแท่งแรก (ไม่บังคับ gap)'},
 evening:{name:'Evening Star',thai:'ดาวเย็น',direction:'down',description:'แท่งขึ้นยาว ตามด้วยแท่งเล็ก และแท่งลงปิดต่ำกว่ากึ่งกลางแท่งแรก (ไม่บังคับ gap)'},
 soldiers:{name:'Three White Soldiers',thai:'ทหารขาวสามนาย',direction:'up',description:'แท่งขึ้นสามแท่งปิดต่อเนื่องสูงขึ้น เปิดในตัวแท่งก่อนและปิดใกล้ยอด หลังแนวโน้มลง'},
 crows:{name:'Three Black Crows',thai:'อีกาดำสามตัว',direction:'down',description:'แท่งลงสามแท่งปิดต่อเนื่องต่ำลง เปิดในตัวแท่งก่อนและปิดใกล้ฐาน หลังแนวโน้มขึ้น'}
};
const shape=r=>{let range=r.high-r.low,body=Math.abs(r.close-r.open);return {r,range,body,upper:r.high-Math.max(r.open,r.close),lower:Math.min(r.open,r.close)-r.low,up:r.close>r.open,down:r.close<r.open};};
const long=s=>s.range>0&&s.body>=.55*s.range;
function trendBefore(rows,start){if(start<4)return 'unknown';let a=rows.slice(start-4,start).map(r=>r.close),up=0,down=0;for(let j=1;j<a.length;j++){if(a[j]>a[j-1])up++;if(a[j]<a[j-1])down++;}return a[3]>a[0]&&up>=2?'up':a[3]<a[0]&&down>=2?'down':'flat';}
function detectAt(rows,i){if(i<0||i>=rows.length)return [];let c=shape(rows[i]),b=i>=1?shape(rows[i-1]):null,a=i>=2?shape(rows[i-2]):null,out=[];const add=(id,n)=>out.push({id,index:i,start:i-n+1,length:n});
let t=trendBefore(rows,i);if(c.range>0){if(c.body<=.1*c.range)add('doji',1);else if(c.body<=.35*c.range){if(t==='down'&&c.lower>=2*c.body&&c.upper<=.12*c.range)add('hammer',1);if(t==='up'&&c.upper>=2*c.body&&c.lower<=.12*c.range)add('shooting',1);}}
if(b){t=trendBefore(rows,i-1);if(c.body>b.body&&b.body>0){if(t==='down'&&b.down&&c.up&&c.r.open<=b.r.close&&c.r.close>=b.r.open)add('bullEngulf',2);if(t==='up'&&b.up&&c.down&&c.r.open>=b.r.close&&c.r.close<=b.r.open)add('bearEngulf',2);}}
if(a&&b){t=trendBefore(rows,i-2);let mid=(a.r.open+a.r.close)/2,small=b.range>0&&b.body<=.35*a.body&&b.body<=.4*b.range;if(long(a)&&small&&long(c)){if(t==='down'&&a.down&&Math.max(b.r.open,b.r.close)<=mid&&c.up&&c.r.close>mid)add('morning',3);if(t==='up'&&a.up&&Math.min(b.r.open,b.r.close)>=mid&&c.down&&c.r.close<mid)add('evening',3);}
let group=[a,b,c],inside=(x,y)=>y.r.open>=Math.min(x.r.open,x.r.close)&&y.r.open<=Math.max(x.r.open,x.r.close);if(group.every(long)&&inside(a,b)&&inside(b,c)){if(t==='down'&&group.every(s=>s.up&&s.upper<=.25*s.range)&&a.r.close<b.r.close&&b.r.close<c.r.close)add('soldiers',3);if(t==='up'&&group.every(s=>s.down&&s.lower<=.25*s.range)&&a.r.close>b.r.close&&b.r.close>c.r.close)add('crows',3);}}
return out;}
function scan(rows){return rows.map((_,i)=>detectAt(rows,i));}
root.CandlePatterns={catalog,detectAt,scan,trendBefore};if(typeof module!=='undefined')module.exports=root.CandlePatterns;
})(typeof window==='undefined'?globalThis:window);
