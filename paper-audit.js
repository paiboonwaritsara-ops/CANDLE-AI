/* B3-10: read-only audit of the existing local paper account. */
(function(root){'use strict';
const KEY='candle.paper.v1',MAX=1000;
const num=x=>typeof x==='number'&&Number.isFinite(x),positive=x=>num(x)&&x>0;
function audit(account){
 if(!account||!Array.isArray(account.history)||account.history.length>MAX)return {ok:false,error:'รูปแบบคลังไม่รองรับ หรือเกิน 1,000 รายการ'};
 const rows=[],seen=new Set();let invalid=0,duplicates=0;
 for(const t of account.history){
  if(!t||typeof t.pair!=='string'||!t.pair.trim()||t.pair.length>40||!positive(t.entryAt)||!positive(t.exitAt)||t.exitAt<=t.entryAt||!positive(t.entry)||!positive(t.exit)||!num(t.pnl)||Math.abs(t.pnl)>1e15){invalid++;continue;}
  const k=JSON.stringify([t.pair,t.provider??null,t.frame??null,t.entryAt,t.exitAt,t.entry,t.exit,t.pnl]);if(seen.has(k)){duplicates++;continue;}seen.add(k);
  rows.push({pair:t.pair,entryAt:t.entryAt,exitAt:t.exitAt,entry:t.entry,exit:t.exit,pnl:t.pnl});
 }
 rows.sort((a,b)=>a.exitAt-b.exitAt);
 if(invalid||duplicates)return {ok:false,error:'พบรายการไม่รองรับหรือซ้ำ • ไม่สรุปคะแนนจากข้อมูลไม่ครบ',invalid,duplicates,total:account.history.length};
 const n=rows.length,groups=new Map();let wins=0,losses=0,flat=0,gain=0,loss=0,net=0,peak=0,dd=0,tied=false;
 for(let i=0;i<n;i++){const r=rows[i];if(i&&r.exitAt===rows[i-1].exitAt)tied=true;const p=r.pnl;net+=p;peak=Math.max(peak,net);dd=Math.max(dd,peak-net);if(p>0){wins++;gain+=p;}else if(p<0){losses++;loss-=p;}else flat++;
 const g=groups.get(r.pair)||{pair:r.pair,n:0,net:0,wins:0};g.n++;g.net+=p;if(p>0)g.wins++;groups.set(r.pair,g);}
 return {ok:true,n,wins,losses,flat,gain,loss,net,winRate:n?100*wins/n:null,average:n?net/n:null,profitFactor:loss>0?gain/loss:null,dd:n&&!tied?dd:null,tied,groups:[...groups.values()].sort((a,b)=>a.pair.localeCompare(b.pair)),recent:rows.slice(-10).reverse(),limited:n===MAX,open:!!account.position};
}
const api={audit,KEY,MAX};if(typeof module!=='undefined')module.exports=api;root.CandlePaperAudit=api;if(typeof document==='undefined')return;
const $=id=>document.getElementById(id);if(!$('b3pAudit'))return;
const fmt=x=>num(x)?x.toLocaleString('en-US',{maximumFractionDigits:2,minimumFractionDigits:2}):'—';
function put(k,v){$('b3p'+k).textContent=v;}
function table(id,rows){const target=$(id);target.replaceChildren();for(const row of rows){const tr=document.createElement('tr');for(const v of row){const td=document.createElement('td');td.textContent=String(v);tr.append(td);}target.append(tr);}}
function run(){for(const k of ['Count','Rate','Net','Average','Factor','DD','Gross','Position','Time'])put(k,'—');table('b3pGroups',[]);table('b3pRecent',[]);
 let raw,r;try{raw=localStorage.getItem(KEY);r=audit(raw===null?{history:[],position:null}:JSON.parse(raw));}catch{put('Status','อ่านบัญชีในเครื่องไม่ได้ • ไม่แก้ไขข้อมูลเดิม');return;}
 if(!r.ok){put('Status',r.error+(r.total!==undefined?` (${r.total} รายการ • ไม่รองรับ ${r.invalid} • ซ้ำ ${r.duplicates})`:''));return;}
 put('Status',!r.n?'ยังไม่มีประวัติปิดสถานะให้ประเมิน':`ตรวจประวัติที่มีอยู่แล้ว ${r.n} รายการ${r.limited?' • อาจมีประวัติเก่าถูกตัด':''} • ไม่ใช่ผลทดสอบกลยุทธ์ ML`);
 put('Count',`${r.n} • ชนะ ${r.wins} / แพ้ ${r.losses} / เท่าทุน ${r.flat}`);put('Rate',r.n?fmt(r.winRate)+'%':'—');put('Net',r.n?fmt(r.net)+' USD':'—');put('Average',r.n?fmt(r.average)+' USD':'—');put('Gross',r.n?fmt(r.gain)+' / '+fmt(r.loss)+' USD':'—');put('Factor',r.profitFactor!==null?fmt(r.profitFactor):r.n&&r.gain>0?'ไม่พบขาดทุน • ไม่คำนวณอัตราส่วน':'—');put('DD',r.tied?'เวลาปิดซ้ำ • ไม่สรุปลำดับ':r.dd===null?'—':fmt(r.dd)+' USD');put('Position',r.open?'มีสถานะเปิด (ไม่รวมในรายงาน)':'ไม่มีสถานะเปิด');put('Time',new Date().toLocaleString('th-TH'));
 table('b3pGroups',r.groups.map(g=>[g.pair,g.n,fmt(100*g.wins/g.n)+'%',fmt(g.net)]));table('b3pRecent',r.recent.map(t=>[t.pair,new Date(t.exitAt).toLocaleString('th-TH'),fmt(t.entry),fmt(t.exit),fmt(t.pnl)]));
}
$('b3pRun').addEventListener('click',run);
})(typeof globalThis!=='undefined'?globalThis:this);
