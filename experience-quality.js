/* B3-02: active experience audit, manual, read-only. Existing trainer remains authoritative. */
(function(root){'use strict';
const KEY='candle.ml.experience.v1',LIMIT=500;
const canon=v=>Array.isArray(v)?v.map(canon):v&&typeof v==='object'?Object.fromEntries(Object.keys(v).sort().map(k=>[k,canon(v[k])])):v;
function inspect(rows,api,train,now=Date.now()){
 if(!Array.isArray(rows)||rows.length>LIMIT)throw Error('คลังไม่ใช่อาร์เรย์หรือเกิน 500 รายการ');
 if(!api||typeof api.valid!=='function'||!train||!['group','prepare','split'].every(k=>typeof train[k]==='function'))throw Error('ไม่พบระบบตรวจคลังหรือระบบฝึกเดิม');
 const out={total:rows.length,invalid:0,duplicateRows:0,duplicateGroups:0,conflictGroups:0,imported:0,pending:0,excluded:0,eligible:0,groups:[],issues:[],blocked:false};
 const issue=(kind,i)=>{if(out.issues.length<12)out.issues.push({kind,row:i+1});},by=new Map(),clean=[];
 rows.forEach((r,i)=>{let valid=false;try{valid=!!api.valid(r);}catch{}if(!valid){out.invalid++;issue('invalid',i);return;}
 const key=JSON.stringify([train.group(r),r.closedAt]);if(!by.has(key))by.set(key,[]);by.get(key).push({r,i});});
 for(const list of by.values()){if(list.length>1){out.duplicateRows+=list.length;const same=list.every(x=>JSON.stringify(canon(x.r))===JSON.stringify(canon(list[0].r)));if(same)out.duplicateGroups++;else out.conflictGroups++;list.forEach(x=>issue(same?'duplicate':'conflict',x.i));continue;}clean.push(list[0].r);}
 out.blocked=out.invalid>0||out.duplicateRows>0;
 // Actual legacy prepare on clean subset; if original is malformed this is only a preview.
 const prepared=train.prepare(clean,r=>api.valid(r),now);
 const accepted=new Set([...prepared.groups.values()].flat());
 for(const r of clean){if(accepted.has(r))out.eligible++;else if(r.origin!=='local')out.imported++;else if(r.status==='pending')out.pending++;else out.excluded++;}
 const groups=new Map();for(const r of clean){const k=train.group(r);if(!groups.has(k))groups.set(k,[]);groups.get(k).push(r);}
 for(const [k,rs] of groups){const good=prepared.groups.get(k)||[],s=train.split(good),r=rs[0];out.groups.push({key:k,label:`${r.pair} | ${r.provider} | ${r.frame} | ${r.horizon} แท่ง | ±${r.threshold}% | ${r.model} | ${r.featureSchema}`,total:rs.length,eligible:good.length,sizes:s.sizes,counts:s.counts,overlap:s.overlap,late:s.late,ok:!out.blocked&&s.ok});}
 return out;
}
function read(raw,api,train,now){return inspect(raw===null?[]:JSON.parse(raw),api,train,now);}
if(typeof module!=='undefined')module.exports={inspect,read,KEY};
if(typeof document==='undefined')return;
const $=id=>document.getElementById(id);if(!$('eqPanel'))return;
const put=(id,v)=>$(id).textContent=String(v);let report=null;
function showGroup(){const g=report?.groups.find(x=>x.key===$('eqGroup').value);put('eqGroupStats',g?`ทั้งหมด ${g.total} • ผ่านคัดเบื้องต้น ${g.eligible} • ตัดช่วงซ้อน ${g.overlap} • ตัดผลตรวจล่าช้า ${g.late}`:'—');put('eqSplit',g?`ฝึก ${g.sizes[0]}/60 • ตรวจสอบ ${g.sizes[1]}/20 • ทดสอบ ${g.sizes[2]}/20 • ขึ้น/ลง/ออกข้าง ${g.counts.join('/')} (อย่างละ ≥5)`:'—');put('eqReady',g?(report.blocked?'แสดงตัวอย่างจากส่วนที่อ่านได้เท่านั้น • คลังเดิมไม่ผ่านการตรวจ':g.ok?'ผ่านเกณฑ์ขั้นต่ำของชุดประสบการณ์ (ไม่ใช่ผลฝึกหรือความแม่นยำ)':'ยังไม่ผ่านเกณฑ์ชุดประสบการณ์'):'ยังไม่มีกลุ่มที่ตรวจได้');}
function inspectNow(){const old=$('eqGroup').value;report=null;$('eqGroup').replaceChildren();for(const id of ['eqTotal','eqInvalid','eqDuplicate','eqConflict','eqImported','eqPending','eqExcluded','eqEligible','eqIssues'])put(id,'—');showGroup();try{report=read(root.localStorage.getItem(KEY),root.CandleExperience,root.CandleExperienceTrain,Date.now());const r=report;put('eqTotal',r.total);put('eqInvalid',r.invalid);put('eqDuplicate',`${r.duplicateRows} รายการ / ${r.duplicateGroups} กลุ่มซ้ำตรงกัน`);put('eqConflict',r.conflictGroups);put('eqImported',r.imported);put('eqPending',r.pending);put('eqExcluded',r.excluded);put('eqEligible',r.eligible);put('eqIssues',r.issues.length?r.issues.map(x=>`ลำดับ ${x.row}: ${ {invalid:'ผิดรูปแบบ',duplicate:'ซ้ำตรงกัน',conflict:'ข้อมูลขัดแย้ง'}[x.kind]}`).join('\n'):'ไม่พบรายการซ้ำหรือผิดรูปแบบ');for(const g of r.groups){const opt=document.createElement('option');opt.value=g.key;opt.textContent=g.label;$('eqGroup').append(opt);}if(r.groups.some(g=>g.key===old))$('eqGroup').value=old;else if(r.groups.length)$('eqGroup').value=r.groups[0].key;put('eqStatus',r.blocked?'พบปัญหาในคลัง • ห้ามตีความตัวอย่างว่าเป็นชุดฝึกที่พร้อม • ยังไม่แก้ข้อมูลเดิม':r.total?'ตรวจคลังเดิมแล้ว • ไม่เปลี่ยนแปลงข้อมูล':'คลังเดิมยังไม่มีประสบการณ์');put('eqTime','ตรวจ ณ '+new Date().toLocaleString('th-TH'));showGroup();}catch(e){report=null;put('eqStatus','ตรวจไม่สำเร็จ: '+e.message+' • ไม่แก้ไขคลัง');put('eqTime','—');}}
$('eqInspect').addEventListener('click',inspectNow);$('eqGroup').addEventListener('change',showGroup);
})(typeof globalThis!=='undefined'?globalThis:this);
