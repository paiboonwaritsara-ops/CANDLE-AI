/* B3-06: read-only audit of recorded prospective predictions, not a trainer. */
(function(root){'use strict';
const KEY='candle.ml.experience.v1', DIR=['up','down','flat'], names=['ขึ้น','ลง','ออกข้าง'], N=Number.isFinite;
function audit(rows,api,train,now=Date.now()){
 if(!Array.isArray(rows)||rows.length>500||!N(now)||!api||typeof api.valid!=='function'||!train||typeof train.group!=='function')throw Error('คลังหรือระบบตรวจเดิมไม่พร้อม');
 const groups=new Map(),by=new Map();let invalid=0,duplicate=0,excluded=0,pending=0,imported=0;
 for(const r of rows){let ok=false;try{ok=!!api.valid(r);}catch{}if(!ok){invalid++;continue;}
  const k=train.group(r);if(typeof k!=='string'){invalid++;continue;}const key=JSON.stringify([k,r.closedAt]);if(!by.has(key))by.set(key,[]);by.get(key).push({r,k});}
 for(const a of by.values()){if(a.length>1){duplicate+=a.length;continue;}const {r,k}=a[0];
  if(r.origin!=='local'){imported++;continue;}if(r.status==='pending'){pending++;continue;}
  const p=r.prob,y=DIR.indexOf(r.actual),x=DIR.indexOf(r.pred),times=[r.closedAt,r.savedAt,r.target,r.checkedAt];
  if(!['correct','wrong','tie'].includes(r.status)||y<0||(x<0&&r.pred!==null)||!Array.isArray(p)||p.length!==3||!p.every(v=>N(v)&&v>=0&&v<=1)||Math.abs(p.reduce((a,b)=>a+b,0)-1)>1e-5||!times.every(t=>N(t)&&t>0)||!(r.closedAt<=r.savedAt&&r.savedAt<r.target&&r.target<=r.checkedAt&&r.checkedAt<=now)|| (x>=0&&(p[x]<Math.max(...p)-1e-8||r.status!==(x===y?'correct':'wrong')))||(x<0&&r.status!=='tie')){excluded++;continue;}
  if(!groups.has(k))groups.set(k,{label:[r.pair,r.provider,r.frame,`${r.horizon} แท่ง`,`±${r.threshold}%`,r.model,r.featureSchema].join(' / '),rows:[]});groups.get(k).rows.push(r);
 }
 return {total:rows.length,invalid,duplicate,excluded,pending,imported,groups};
}
function summarize(rows){const matrix=Array.from({length:3},()=>[0,0,0,0]),bins=[{label:'ต่ำกว่า 50%',n:0,correct:0,sum:0},{label:'50–ต่ำกว่า 70%',n:0,correct:0,sum:0},{label:'70–100%',n:0,correct:0,sum:0}],errors=[];let correct=0,wrong=0,ties=0,brier=0,loss=0;
 for(const r of rows){const y=DIR.indexOf(r.actual),x=DIR.indexOf(r.pred),p=r.prob;matrix[y][x<0?3:x]++;brier+=p.reduce((s,v,i)=>s+(v-Number(i===y))**2,0);loss-=Math.log(Math.max(1e-12,p[y]));if(x<0){ties++;continue;}const c=p[x],b=bins[c<.5?0:c<.7?1:2];b.n++;b.sum+=c;if(x===y){correct++;b.correct++;}else{wrong++;errors.push({at:r.closedAt,pred:names[x],actual:names[y],confidence:c});}}
 const n=rows.length,decided=correct+wrong;errors.sort((a,b)=>b.confidence-a.confidence||b.at-a.at);return {n,correct,wrong,ties,matrix,bins,errors:errors.slice(0,12),highWrong:bins[2].n-bins[2].correct,accuracy:decided?100*correct/decided:null,brier:n?brier/n:null,loss:n?loss/n:null};}
root.CandlePredictionError={audit,summarize};if(typeof module!=='undefined')module.exports={audit,summarize};if(typeof document==='undefined')return;
const $=id=>document.getElementById(id);if(!$('peAudit'))return;let report=null;const put=(id,v)=>$(id).textContent=String(v),pct=x=>x===null?'—':x.toFixed(1)+'%',fmt=x=>x===null?'—':x.toFixed(3);
function append(id,values){const tr=document.createElement('tr');for(const v of values){const td=document.createElement('td');td.textContent=String(v);tr.append(td);}$(id).append(tr);}
function clear(){for(const id of ['peMatrix','peBins','peErrors'])$(id).replaceChildren();for(const id of ['peMetrics','peHint'])put(id,'—');}
function show(){clear();const g=report?.groups.get($('peGroup').value);if(!g){put('peHint','ยังไม่มีกลุ่มผลจริงที่ตรวจได้');return;}const r=summarize(g.rows);put('peMetrics',`ผลจริง ${r.n} • ถูก ${r.correct} • ผิด ${r.wrong} • ไม่เลือกทิศ ${r.ties} • Accuracy เฉพาะที่เลือกทิศ ${pct(r.accuracy)} • ผิดที่ความมั่นใจ ≥70% ${r.highWrong} • Brier ${fmt(r.brier)} • Log loss ${fmt(r.loss)}`);
 r.matrix.forEach((a,i)=>append('peMatrix',[names[i],...a]));for(const b of r.bins)append('peBins',[b.label,b.n,b.n?pct(100*b.sum/b.n):'—',b.n>=20?pct(100*b.correct/b.n):'ตัวอย่าง <20',b.n-b.correct]);for(const e of r.errors)append('peErrors',[new Date(e.at).toLocaleString('th-TH',{timeZone:'Asia/Bangkok'}),e.pred,e.actual,pct(e.confidence*100)]);
 put('peHint',(r.n<30?'ตัวอย่างยังน้อย (<30) • ':'')+'สถิติเชิงพรรณนาเท่านั้น • ช่วงคาดการณ์อาจทับซ้อน • ไม่ยืนยันสาเหตุหรือความแม่นยำอนาคต');}
function run(){const old=$('peGroup').value;report=null;$('peGroup').replaceChildren();clear();put('peCounts','—');put('peTime','—');try{const raw=root.localStorage.getItem(KEY);report=audit(raw===null?[]:JSON.parse(raw),root.CandleExperience,root.CandleExperienceTrain);const r=report;put('peCounts',`ทั้งหมด ${r.total} • ผิดรูปแบบ ${r.invalid} • รายการซ้ำที่ตัด ${r.duplicate} • นำเข้า ${r.imported} • รอผล ${r.pending} • ไม่ผ่านเงื่อนไข ${r.excluded} • กลุ่มที่ตรวจได้ ${r.groups.size}`);for(const [k,g] of r.groups){const o=document.createElement('option');o.value=k;o.textContent=`${g.label} (${g.rows.length})`;$('peGroup').append(o);}if(r.groups.has(old))$('peGroup').value=old;else if(r.groups.size)$('peGroup').value=r.groups.keys().next().value;put('peStatus',r.invalid||r.duplicate||r.excluded?'พบรายการที่ตัดออก • รายงานเฉพาะส่วนที่ตรวจได้ ไม่แก้คลัง':'ตรวจคลังแล้ว • ไม่เปลี่ยนข้อมูล');put('peTime','ตรวจ ณ '+new Date().toLocaleString('th-TH'));show();}catch(e){put('peStatus','ตรวจไม่ได้: '+e.message);}}
$('peRun').addEventListener('click',run);$('peGroup').addEventListener('change',show);
})(typeof globalThis!=='undefined'?globalThis:this);
