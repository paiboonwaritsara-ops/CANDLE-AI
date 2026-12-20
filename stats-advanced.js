/* Local journal analytics and portable backups. No network calls. */
(function(root){'use strict';
const MAX=500,FRAMES={'1m':60000,'5m':300000,'15m':900000,'30m':1800000,'1H':3600000,'4H':14400000,'1D':86400000},D=['up','down','flat'],LABEL={up:'ขึ้น',down:'ลง',flat:'ออกข้าง'},PAIRS=['XAUUSD','XBTUSD','ETHUSD','SOLUSD'],fmt=new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Bangkok',year:'numeric',month:'2-digit',day:'2-digit'});
const finite=Number.isFinite,integer=Number.isSafeInteger,positive=v=>finite(v)&&v>0,validDate=v=>integer(v)&&v>0&&v<8640000000000000;
function group(r){return JSON.stringify([r.pair,r.provider,r.frame,r.horizon,r.threshold,r.model]);}
function key(r){return group(r)+'|'+r.closedAt;}
function clean(r,now=Date.now()){
 if(!r||!PAIRS.includes(r.pair)||r.provider!==(r.pair==='XAUUSD'?'XAUS (กราฟอ้างอิง)':'Kraken Spot')||!Object.hasOwn(FRAMES,r.frame)||r.interval!==FRAMES[r.frame]||(r.pair==='XAUUSD'&&r.interval>3600000)||![1,4,8].includes(r.horizon)||!positive(r.threshold)||r.threshold>100||r.model!=='ML-v0.1.10'||![r.savedAt,r.closedAt,r.target].every(validDate)||r.closedAt>r.savedAt||r.savedAt>=r.target||r.savedAt>now||r.target!==r.closedAt+r.horizon*r.interval||!positive(r.close)||!Array.isArray(r.prob)||r.prob.length!==3||r.prob.some(p=>!finite(p)||p<0||p>1)||Math.abs(r.prob.reduce((a,b)=>a+b,0)-1)>1e-6)throw Error('ข้อมูลสถิติไม่ถูกต้อง');
 const max=Math.max(...r.prob),pred=r.prob.filter(p=>p===max).length===1?D[r.prob.indexOf(max)]:null;
 if(r.pred!==pred||!['pending','correct','wrong','tie','unverifiable'].includes(r.status))throw Error('สถานะหรือทิศทางไม่ถูกต้อง');
 const out={pair:r.pair,provider:r.provider,frame:r.frame,interval:r.interval,horizon:r.horizon,threshold:r.threshold,model:r.model,savedAt:r.savedAt,closedAt:r.closedAt,target:r.target,close:r.close,prob:[...r.prob],pred,status:r.status};
 if(r.status!=='pending'){
  if(!validDate(r.checkedAt)||r.checkedAt<r.target||r.checkedAt>now)throw Error('เวลาตรวจผลไม่ถูกต้อง');out.checkedAt=r.checkedAt;
  if(r.status==='unverifiable'){if(typeof r.reason!=='string'||!r.reason.trim()||r.reason.length>200)throw Error('เหตุผลตรวจไม่ได้ไม่ถูกต้อง');out.reason=r.reason;}
  else{if(!positive(r.end)||!finite(r.ret))throw Error('ราคาผลจริงไม่ถูกต้อง');const ret=(r.end/r.close-1)*100,actual=ret>r.threshold?'up':ret< -r.threshold?'down':'flat';if(!finite(ret)||Math.abs(ret-r.ret)>1e-7||r.actual!==actual||r.status!==(pred?(pred===actual?'correct':'wrong'):'tie'))throw Error('ผลจริงไม่ตรงกับราคาที่บันทึก');Object.assign(out,{end:r.end,ret,actual});}
 }
 return out;
}
function backup(rs,now=Date.now()){return {format:'CANDLE_AI_ML_JOURNAL',version:1,exportedAt:new Date(now).toISOString(),records:rs.map(r=>clean(r,now))};}
function merge(existing,b,now=Date.now()){
 if(!b||b.format!=='CANDLE_AI_ML_JOURNAL'||b.version!==1||!Array.isArray(b.records)||b.records.length>MAX)throw Error('ไม่ใช่ไฟล์สำรองสถิติ CANDLE AI รุ่นที่รองรับ');
 const incoming=b.records.map(r=>clean(r,now)),seen=new Set(existing.map(key)),next=[...existing];let added=0,duplicates=0;
 for(const r of incoming){const k=key(r);if(seen.has(k)){duplicates++;continue;}seen.add(k);next.push(r);added++;}
 if(next.length>MAX)throw Error('รวมแล้วเกิน 500 รายการ • ไม่มีข้อมูลถูกเปลี่ยน');return {records:next,added,duplicates};
}
function measure(rs){let c=0,w=0,p=0,s=0;for(const r of rs){if(r.status==='correct')c++;else if(r.status==='wrong')w++;else if(r.status==='pending')p++;else s++;}return {total:rs.length,correct:c,wrong:w,pending:p,skipped:s,n:c+w,accuracy:c+w?100*c/(c+w):null};}
function day(t){const o=Object.fromEntries(fmt.formatToParts(t).map(p=>[p.type,p.value]));return `${o.year}-${o.month}-${o.day}`;}
function week(t){const d=new Date(day(t)+'T00:00:00Z');d.setUTCDate(d.getUTCDate()-(d.getUTCDay()+6)%7);return d.toISOString().slice(0,10);}
function periods(rs,kind){const m=new Map();for(const r of rs){const k=(kind==='week'?week:day)(r.target);if(!m.has(k))m.set(k,[]);m.get(k).push(r);}return [...m].sort(([a],[b])=>b.localeCompare(a)).map(([period,rows])=>({period,...measure(rows)}));}
function cumulative(rs){let c=0,n=0;return rs.filter(r=>['correct','wrong'].includes(r.status)).sort((a,b)=>a.target-b.target||a.savedAt-b.savedAt).map(r=>{n++;c+=r.status==='correct';return {n,accuracy:100*c/n,target:r.target};});}
function directions(rs){return D.map(d=>({direction:d,...measure(rs.filter(r=>r.pred===d))}));}
function comparable(rs){const m=new Map();for(const r of rs){const k=group(r);if(!m.has(k))m.set(k,[]);m.get(k).push(r);}return [...m].map(([k,rows])=>({key:k,...rows[0],...measure(rows)}));}
const api={clean,backup,merge,measure,day,week,periods,cumulative,directions,comparable};root.CandleStatsAdvanced=api;if(typeof module!=='undefined')module.exports=api;if(typeof document==='undefined')return;
const $=id=>document.getElementById(id),percent=n=>n===null?'—':n.toFixed(1)+'%',svgNS='http://www.w3.org/2000/svg';let selectedRows=[],allRows=[];
function table(id,headers,rows){const box=$(id);box.replaceChildren();if(!rows.length){box.textContent='ยังไม่มีข้อมูลในช่วงนี้';return;}const t=document.createElement('table'),head=t.createTHead().insertRow();headers.forEach(h=>{const th=document.createElement('th');th.textContent=h;head.append(th);});const body=t.createTBody();rows.forEach(row=>{const tr=body.insertRow();row.forEach(v=>{const td=tr.insertCell();td.textContent=v;});});box.append(t);}
function graph(rows){const box=$('advChart');box.replaceChildren();const pts=cumulative(rows);$('advChartNote').textContent=pts.length?`ตรวจได้ ${pts.length} ครั้ง • ล่าสุด ${percent(pts.at(-1).accuracy)} • เรียงตามเวลาเป้าหมาย${pts.length<30?' • ตัวอย่างยังน้อย':''}`:'ยังไม่มีผลถูก/ผิดที่ตรวจสอบได้ จึงยังไม่แสดงกราฟ';if(!pts.length)return;
 const svg=document.createElementNS(svgNS,'svg');svg.setAttribute('viewBox','0 0 600 220');svg.setAttribute('role','img');svg.setAttribute('aria-label','กราฟความแม่นยำสะสม '+percent(pts.at(-1).accuracy));
 const add=(tag,attr,text)=>{const e=document.createElementNS(svgNS,tag);Object.entries(attr).forEach(([k,v])=>e.setAttribute(k,v));if(text!==undefined)e.textContent=text;svg.append(e);return e;};const x=i=>52+(pts.length===1?0:i/(pts.length-1))*530,y=v=>185-v*1.55;
 for(const p of [0,25,50,75,100]){add('line',{x1:52,x2:582,y1:y(p),y2:y(p),stroke:'#334155'});add('text',{x:6,y:y(p)+4,fill:'#cbd5e1','font-size':13},p+'%');}
 add('polyline',{points:pts.map((p,i)=>`${x(i)},${y(p.accuracy)}`).join(' '),fill:'none',stroke:'#a78bfa','stroke-width':3,'stroke-linejoin':'round'});add('circle',{cx:x(pts.length-1),cy:y(pts.at(-1).accuracy),r:5,fill:'#a78bfa'});add('text',{x:52,y:210,fill:'#cbd5e1','font-size':13},'ครั้งที่ 1');if(pts.length>1)add('text',{x:582,y:210,fill:'#cbd5e1','font-size':13,'text-anchor':'end'},'ครั้งที่ '+pts.length);box.append(svg);
}
function render(rs,all){selectedRows=rs;allRows=all;const r=rs[0];$('advScope').textContent=r?`${r.pair} • ${r.frame} • ${r.provider} • ${r.horizon} แท่ง • ±${r.threshold}% • ${r.model}`:'ยังไม่ได้เลือกกลุ่มที่มีข้อมูล';graph(rs);const headers=['ช่วง (เวลาไทย)','ตรวจได้','ถูก','ผิด','รอตรวจ','ไม่นับ','แม่นยำ'];table('advPeriods',headers,periods(rs,$('advPeriod').value).slice(0,30).map(r=>[r.period,r.n,r.correct,r.wrong,r.pending,r.skipped,percent(r.accuracy)]));table('advDirection',['ทิศที่ทาย','ตรวจได้','ถูก','ผิด','แม่นยำ'],directions(rs).map(r=>[LABEL[r.direction],r.n,r.correct,r.wrong,percent(r.accuracy)]));const asset=$('advAsset').value;table('advFrames',['สินทรัพย์ / กรอบ','แหล่ง / เงื่อนไข','ตรวจได้','ถูก','ผิด','แม่นยำ'],comparable(all.filter(r=>asset==='all'||r.pair===asset)).map(r=>[r.pair+' / '+r.frame,r.provider+' • '+r.horizon+' แท่ง ±'+r.threshold+'% • '+r.model,r.n,r.correct,r.wrong,percent(r.accuracy)]));$('advBackup').disabled=!all.length;}
$('advPeriod').onchange=$('advAsset').onchange=()=>render(selectedRows,allRows);api.render=render;
})(typeof globalThis!=='undefined'?globalThis:this);
