/* Prospective experience lab: experimental models only, no network. */
(function(root){'use strict';
const STORE='candle.ml.experience.v1', MODELS='candle.ml.experience.models.v1', VERSION='experience-train-v1', DIR=['up','down','flat'], MIN=[60,20,20], N=Number.isFinite;
const group=r=>JSON.stringify([r.pair,r.provider,r.frame,r.interval,r.horizon,r.threshold,r.model,r.featureSchema]);
const key=r=>JSON.stringify([group(r),r.closedAt]);
function exclusion(r,now){if(r.origin!=='local')return 'imported';if(!DIR.includes(r.actual)||!['correct','wrong','tie'].includes(r.status))return 'unsettled';if(r.checkedAt>now||r.target>now||r.savedAt>now)return 'future';if(r.x.some(v=>!N(v)||Math.abs(v)>1e9))return 'feature';return null;}
const blankAudit=()=>({input:0,imported:0,unsettled:0,future:0,feature:0,duplicates:0,conflictRows:0,conflicts:0,trimmed:0,eligible:0});
function auditOK(a){return a.input===a.imported+a.unsettled+a.future+a.feature+a.duplicates+a.conflictRows+a.trimmed+a.eligible;}
function auditFor(m,g){if(!m.has(g))m.set(g,blankAudit());return m.get(g);}
const canon=v=>Array.isArray(v)?v.map(canon):v&&typeof v==='object'?Object.fromEntries(Object.keys(v).sort().map(k=>[k,canon(v[k])])):v;
function prepare(records,validate,now=Date.now(),limit=500){
 if(!Array.isArray(records)||records.length>limit||!records.every(r=>validate(r)))throw Error('คลังประสบการณ์ผิดรูปแบบ');
 const groups=new Map(),seen=new Set(),audits=new Map(),audit=blankAudit();let excluded=0;
 for(const r of records){const k=key(r),g=group(r),a=auditFor(audits,g);if(seen.has(k))throw Error('พบรายการซ้ำในคลังเดิม • ไม่แก้ข้อมูลต้นทาง');seen.add(k);a.input++;audit.input++;const why=exclusion(r,now);if(why){a[why]++;audit[why]++;excluded++;continue;}if(!groups.has(g))groups.set(g,[]);groups.get(g).push(r);a.eligible++;audit.eligible++;}
 return {groups,excluded,audit,audits};
}
// Read-only combined snapshot; classify every input row exactly once.
const EXT_MAX=2000;
function combine(active,archive,validate,now=Date.now()){
 if(!Array.isArray(active)||active.length>500||!Array.isArray(archive)||archive.length>20000||![...active,...archive].every(r=>validate(r)))throw Error('คลังต้นทางไม่ผ่านการตรวจ');
 const buckets=new Map(),groups=new Map(),audits=new Map(),audit=blankAudit();
 function add(a,k,n=1){a[k]+=n;audit[k]+=n;}
 for(const r of [...active,...archive]){const g=group(r),a=auditFor(audits,g);add(a,'input');const why=exclusion(r,now);if(why){add(a,why);continue;}const k=key(r),c=JSON.stringify(canon(r)),prev=buckets.get(k);if(prev){prev.n++;if(prev.c!==c)prev.conflict=true;}else buckets.set(k,{r,c,n:1,conflict:false});}
 for(const {r,n,conflict} of buckets.values()){const g=group(r),a=audits.get(g);if(conflict){add(a,'conflicts');add(a,'conflictRows',n);continue;}add(a,'duplicates',n-1);if(!groups.has(g))groups.set(g,[]);groups.get(g).push(r);}
 for(const [g,rs] of groups){rs.sort((a,b)=>a.closedAt-b.closedAt);const a=audits.get(g),n=Math.max(0,rs.length-EXT_MAX);add(a,'trimmed',n);groups.set(g,rs.slice(-EXT_MAX));add(a,'eligible',rs.length-n);}
 if(!auditOK(audit)||![...audits.values()].every(auditOK))throw Error('ยอดตรวจสอบคลังไม่ตรงกัน');
 const excluded=audit.imported+audit.unsettled+audit.future+audit.feature;
 return {groups,audit,audits,excluded,duplicates:audit.duplicates,conflicts:audit.conflicts,trimmed:audit.trimmed,active:active.length,archive:archive.length};
}
function assertTrainingRows(records,now=Date.now()){
 if(!Array.isArray(records)||records.length>EXT_MAX)throw Error('ขนาดชุดฝึกไม่ถูกต้อง');
 if(!records.length)return;
 const g=group(records[0]),seen=new Set(),names=JSON.stringify(records[0].featureNames);
 for(const r of records){if(group(r)!==g||JSON.stringify(r.featureNames)!==names||!Array.isArray(r.x)||!Array.isArray(r.featureNames)||!r.x.length||r.x.length!==r.featureNames.length||exclusion(r,now)||![r.closedAt,r.savedAt,r.target,r.checkedAt].every(Number.isSafeInteger)||r.closedAt>r.savedAt||r.savedAt>=r.target||r.target>r.checkedAt||r.target!==r.closedAt+r.interval*r.horizon)throw Error('ชุดฝึกต่างกลุ่มหรือข้อมูลเวลา/ผลจริงผิดเงื่อนไข');const k=key(r);if(seen.has(k))throw Error('พบแท่งซ้ำก่อนฝึก');seen.add(k);}
}
function split(records){const sorted=[...records].sort((a,b)=>a.closedAt-b.closedAt);let last=-Infinity,kept=[];for(const r of sorted){if(r.closedAt>=last){kept.push(r);last=r.target;}}
 const a=Math.floor(kept.length*.6),b=Math.floor(kept.length*.8);let train=kept.slice(0,a),validation=kept.slice(a,b),test=kept.slice(b);
 // A label must have been recorded before the following phase's first forecast.
 // This excludes late settlement, not just overlapping forecast horizons.
 const vStart=validation[0]?.savedAt??Infinity,tStart=test[0]?.savedAt??Infinity;
 train=train.filter(r=>r.target<=vStart&&r.checkedAt<=vStart);validation=validation.filter(r=>r.target<=tStart&&r.checkedAt<=tStart);
 const counts=DIR.map(d=>train.filter(r=>r.actual===d).length), sizes=[train.length,validation.length,test.length];
 const ok=sizes.every((n,i)=>n>=MIN[i])&&counts.every(n=>n>=5);
 return {train,validation,test,counts,sizes,overlap:sorted.length-kept.length,late:kept.length-sizes.reduce((a,b)=>a+b,0),ok};}
function scoreRecorded(rows){let correct=0,brier=0,logloss=0,ties=0;for(const r of rows){let y=DIR.indexOf(r.actual);correct+=Number(r.pred===r.actual);ties+=Number(r.pred===null);brier+=r.prob.reduce((s,v,k)=>s+(v-Number(k===y))**2,0);logloss-=Math.log(Math.max(1e-12,r.prob[y]));}return {n:rows.length,correct,accuracy:100*correct/rows.length,brier:brier/rows.length,logloss:logloss/rows.length,ties};}
function evaluate(records,A){assertTrainingRows(records);const s=split(records);if(!s.ok)return {ok:false,...s,reason:'ต้องมีชุดฝึก ≥60 / ตรวจสอบ ≥20 / ทดสอบ ≥20 และแต่ละทิศในชุดฝึก ≥5 หลังคัดข้อมูลซ้อนและผลที่ตรวจล่าช้า'};
 const xy=rs=>rs.map(r=>({x:r.x,y:DIR.indexOf(r.actual)})),train=xy(s.train),val=xy(s.validation),test=xy(s.test),ref=A.fit(train,.025),trials=[.005,.1,.25].map(lambda=>{const model=A.fit(train,lambda);return {model,validation:A.metrics(model,val)};}).sort((a,b)=>a.validation.logloss-b.validation.logloss||a.model.lambda-b.model.lambda),candidate=trials[0].model;
 const baseline=A.metrics(ref,test),metrics=A.metrics(candidate,test),recorded=scoreRecorded(s.test),freq=s.counts.map(n=>n/train.length),majority=s.test.filter(r=>r.actual===DIR[freq.indexOf(Math.max(...freq))]).length/test.length*100;
 if(![baseline,metrics,recorded].every(m=>[m.accuracy,m.brier,m.logloss].every(N)))throw Error('ผลฝึกไม่เป็นตัวเลข');
 return {...s,ok:true,reference:ref,model:candidate,baseline,metrics,recorded,majority,trials:trials.map(t=>({lambda:t.model.lambda,logloss:t.validation.logloss})),featureNames:[...records[0].featureNames]};}
// Descriptive quality diagnostics, not a probability of future performance.
function dataQuality(rows){
 assertTrainingRows(rows);const p=walkPlan(rows),counts=DIR.map(d=>rows.filter(r=>r.actual===d).length),n=rows.length;
 const share=counts.map(v=>n?100*v/n:null),warnings=[];
 if(!n)warnings.push('ยังไม่มีข้อมูลที่ผ่านคัดกรอง');
 if(n&&counts.some(v=>v<5))warnings.push('บางทิศมีข้อมูลน้อยกว่า 5');
 if(n&&Math.max(...share)>70)warnings.push('ทิศทางเดียวเกิน 70% ของข้อมูล (เกณฑ์เตือนเบื้องต้น)');
 if(!p.ok)warnings.push('ยังไม่พร้อม Walk-Forward');
 return {n,counts,share,nonoverlap:p.nonoverlap,overlap:p.overlap,readyFolds:p.folds.length,skipped:p.skipped.length,warnings};
}
function calibration(model,A,rows){
 const bins=Array.from({length:5},(_,i)=>({lo:i/5,hi:(i+1)/5,n:0,correct:0,sumConfidence:0}));
 for(const r of rows){const p=A.predict(model,r.x);if(!Array.isArray(p)||p.length!==3||p.some(v=>!N(v)||v<0||v>1)||Math.abs(p.reduce((a,b)=>a+b,0)-1)>1e-6)throw Error('ความน่าจะเป็นผิดรูปแบบ');const c=Math.max(...p),k=p.indexOf(c),b=bins[Math.min(4,Math.floor(c*5))];b.n++;b.correct+=Number(DIR[k]===r.actual);b.sumConfidence+=c;}
 return bins;
}
function qualityReport(folds,metrics,baseline){
 const cm=Array.from({length:3},()=>[0,0,0]),bins=Array.from({length:5},(_,i)=>({lo:i/5,hi:(i+1)/5,n:0,correct:0,sumConfidence:0}));
 for(const f of folds){for(let i=0;i<3;i++)for(let j=0;j<3;j++)cm[i][j]+=f.metrics.cm[i][j];for(let i=0;i<5;i++)for(const k of ['n','correct','sumConfidence'])bins[i][k]+=f.calibration[i][k];}
 const classes=DIR.map((direction,i)=>{const actual=cm[i].reduce((a,b)=>a+b,0),predicted=cm.reduce((a,r)=>a+r[i],0),correct=cm[i][i];return {direction,actual,predicted,correct,recall:actual?100*correct/actual:null,precision:predicted?100*correct/predicted:null};});
 const n=classes.reduce((a,c)=>a+c.actual,0),correct=classes.reduce((a,c)=>a+c.correct,0);if(!n||n!==metrics.n||correct!==metrics.correct||bins.reduce((a,b)=>a+b.n,0)!==n||bins.reduce((a,b)=>a+b.correct,0)!==correct)throw Error('ยอดรายงานคุณภาพไม่ตรง');
 const recalls=classes.map(c=>c.recall),balancedAccuracy=recalls.every(N)?recalls.reduce((a,b)=>a+b,0)/3:null;
 const b=bins.map(x=>({...x,confidence:x.n?100*x.sumConfidence/x.n:null,accuracy:x.n?100*x.correct/x.n:null}));
 const ece=b.reduce((a,x)=>a+(x.n?x.n/n*Math.abs(x.confidence-x.accuracy):0),0),acc=folds.map(f=>f.metrics.accuracy),min=Math.min(...acc),max=Math.max(...acc),range=max-min;
 const delta={accuracy:metrics.accuracy-baseline.accuracy,brier:baseline.brier-metrics.brier,logloss:baseline.logloss-metrics.logloss};
 const warnings=[];if(n<100)warnings.push('ตัวอย่างทดสอบน้อยกว่า 100');if(folds.length<3)warnings.push('จำนวนรอบน้อยกว่า 3');if(classes.some(c=>c.actual<20))warnings.push('บางทิศมีตัวอย่างทดสอบน้อยกว่า 20');if(range>20)warnings.push('Accuracy ระหว่างรอบต่างกันเกิน 20 จุดเปอร์เซ็นต์');if(delta.logloss<=0)warnings.push('Log Loss ไม่ดีกว่าอ้างอิงความถี่อดีต');if(b.some(x=>x.n>0&&x.n<20))warnings.push('บางช่วงความมั่นใจมีตัวอย่างน้อยกว่า 20');
 return {n,cm,classes,balancedAccuracy,bins:b,ece,foldAccuracy:{min,max,range},delta,warnings};
}
// Market context at forecast time, never from the realized return.
const REGIME_TREND=['up','down','flat','unknown'],REGIME_VOL=['high','normal','low','unknown'];
const REGIME_RULE={emaSpreadPct:0.1,atrRatioLow:0.8,atrRatioHigh:1.2,minAtrReference:30,minEvaluation:20};
function trendRegime(r){const q=r.indicators;if(!q||!N(q.ema9)||!N(q.ema21)||q.ema9<=0||q.ema21<=0)return 'unknown';const spread=100*(q.ema9-q.ema21)/q.ema21;if(!N(spread))return 'unknown';return spread>REGIME_RULE.emaSpreadPct?'up':spread< -REGIME_RULE.emaSpreadPct?'down':'flat';}
function atrPct(r){const a=r.indicators?.atr;if(!N(a)||a<0||!N(r.close)||r.close<=0)return null;const v=100*a/r.close;return N(v)?v:null;}
function volatilityReference(train){const a=train.map(atrPct).filter(N).sort((a,b)=>a-b);const i=Math.floor(a.length/2),median=a.length%2?a[i]:a[i-1]/2+a[i]/2;return {n:a.length,median:a.length>=REGIME_RULE.minAtrReference&&N(median)&&median>0?median:null};}
function volatilityRegime(r,ref){const v=atrPct(r);if(v===null||!N(ref?.median)||ref.median<=0)return 'unknown';const ratio=v/ref.median;return ratio>REGIME_RULE.atrRatioHigh?'high':ratio<REGIME_RULE.atrRatioLow?'low':'normal';}
function regimeData(rows){const counts=Object.fromEntries(REGIME_TREND.map(k=>[k,0]));let atrKnown=0;for(const r of rows){counts[trendRegime(r)]++;atrKnown+=Number(atrPct(r)!==null);}return {n:rows.length,counts,atrKnown,atrMissing:rows.length-atrKnown};}
function regimeFold(model,A,train,test,freq){const ref=volatilityReference(train),trend=Object.fromEntries(REGIME_TREND.map(k=>[k,[]])),volatility=Object.fromEntries(REGIME_VOL.map(k=>[k,[]]));for(const r of test){const y=DIR.indexOf(r.actual),p=A.predict(model,r.x);if(!Array.isArray(p)||p.length!==3||p.some(v=>!N(v)||v<0||v>1)||Math.abs(p.reduce((a,b)=>a+b,0)-1)>1e-6)throw Error('ความน่าจะเป็นผิดรูปแบบ');const score=(q)=>({correct:Number(q.indexOf(Math.max(...q))===y),brier:q.reduce((a,v,i)=>a+(v-Number(i===y))**2,0),logloss:-Math.log(Math.max(1e-12,q[y]))});const row={model:score(p),baseline:score(freq)};trend[trendRegime(r)].push(row);volatility[volatilityRegime(r,ref)].push(row);}
 const sums=a=>a.reduce((s,r)=>{s.n++;for(const k of ['correct','brier','logloss']){s[k]+=r.model[k];s.baseline[k]+=r.baseline[k];}return s;},{n:0,correct:0,brier:0,logloss:0,baseline:{correct:0,brier:0,logloss:0}});
 return {reference:ref,trend:Object.fromEntries(REGIME_TREND.map(k=>[k,sums(trend[k])])),volatility:Object.fromEntries(REGIME_VOL.map(k=>[k,sums(volatility[k])]))};}
function regimeReport(folds,metrics,baseline){const result={rule:{...REGIME_RULE},n:metrics.n,references:folds.map(f=>({fold:f.index,...f.regime.reference}))};for(const [axis,keys] of [['trend',REGIME_TREND],['volatility',REGIME_VOL]]){result[axis]=keys.map(k=>{const parts=folds.map(f=>f.regime[axis][k]),sum=(key,base=false)=>parts.reduce((s,p)=>s+(base?p.baseline[key]:p[key]),0),n=sum('n'),correct=sum('correct'),bc=sum('correct',true);return {key:k,n,correct,accuracy:n?100*correct/n:null,brier:n?sum('brier')/n:null,logloss:n?sum('logloss')/n:null,baseline:{correct:bc,accuracy:n?100*bc/n:null,brier:n?sum('brier',true)/n:null,logloss:n?sum('logloss',true)/n:null},sparse:n<REGIME_RULE.minEvaluation};});const a=result[axis],close=(x,y)=>Math.abs(x-y)<1e-8;if(a.reduce((s,r)=>s+r.n,0)!==metrics.n||a.reduce((s,r)=>s+r.correct,0)!==metrics.correct||a.reduce((s,r)=>s+r.baseline.correct,0)!==baseline.correct||!close(a.reduce((s,r)=>s+(r.n?r.brier*r.n:0),0)/metrics.n,metrics.brier)||!close(a.reduce((s,r)=>s+(r.n?r.logloss*r.n:0),0)/metrics.n,metrics.logloss)||!close(a.reduce((s,r)=>s+(r.n?r.baseline.brier*r.n:0),0)/metrics.n,baseline.brier)||!close(a.reduce((s,r)=>s+(r.n?r.baseline.logloss*r.n:0),0)/metrics.n,baseline.logloss))throw Error('ยอดรายงานสภาวะตลาดไม่ตรง');}return result;}

// Expanding-window evaluation: fixed hyperparameter, no fitting on a fold's future.
function walkPlan(records){
 assertTrainingRows(records);
 const sorted=[...records].sort((a,b)=>a.closedAt-b.closedAt),kept=[];let last=-Infinity;
 for(const r of sorted){if(r.closedAt>=last){kept.push(r);last=r.target;}}
 const initial=Math.max(60,Math.floor(kept.length/2)),block=Math.max(20,Math.ceil((kept.length-initial)/8)),folds=[],skipped=[];let tail=0;
 for(let i=initial;i<kept.length;i+=block){const test=kept.slice(i,i+block);if(test.length<20){tail=test.length;break;}
  const cutoff=test[0].savedAt,train=kept.slice(0,i).filter(r=>r.target<cutoff&&r.checkedAt<cutoff),counts=DIR.map(d=>train.filter(r=>r.actual===d).length);
  const f={index:folds.length+skipped.length+1,train,test,cutoff,late:i-train.length,counts};
  if(train.length<60||counts.some(n=>n<5))skipped.push({index:f.index,n:test.length,train:train.length,counts,reason:'ชุดฝึกหรือจำนวนแต่ละทิศไม่พอ'});else folds.push(f);
 }
 return {input:sorted.length,nonoverlap:kept.length,overlap:sorted.length-kept.length,initial:Math.min(initial,kept.length),block,tail,folds,skipped,ok:folds.length>=2};
}
function walkEvaluate(records,A,onProgress=()=>{}){
 const p=walkPlan(records),summary={input:p.input,nonoverlap:p.nonoverlap,overlap:p.overlap,initial:p.initial,block:p.block,tail:p.tail,skipped:p.skipped,planned:p.folds.length,lambda:.025};
 if(!p.ok)return {...summary,ok:false,reason:'ต้องมีอย่างน้อย 2 รอบที่ผ่านเกณฑ์ (ฝึก ≥60, ทดสอบ ≥20 ต่อรอบ, ทุกทิศในชุดฝึก ≥5)'};
 const xy=rs=>rs.map(r=>({x:r.x,y:DIR.indexOf(r.actual)})),folds=[];
 const aggregate=()=>({n:0,correct:0,brier:0,logloss:0}),total=aggregate(),recorded=aggregate(),majority=aggregate();
 function add(a,m){a.n+=m.n;a.correct+=m.correct;a.brier+=m.brier*m.n;a.logloss+=m.logloss*m.n;}
 function finish(a){return {...a,accuracy:100*a.correct/a.n,brier:a.brier/a.n,logloss:a.logloss/a.n};}
 for(const f of p.folds){
  if(f.train.some(r=>r.target>=f.cutoff||r.checkedAt>=f.cutoff))throw Error('ตรวจพบข้อมูลอนาคต');
  const model=A.fit(xy(f.train),.025),m=A.metrics(model,xy(f.test)),old=scoreRecorded(f.test),freq=f.counts.map(n=>n/f.train.length),maj=DIR[freq.indexOf(Math.max(...freq))],base={n:f.test.length,correct:0,brier:0,logloss:0};
  for(const r of f.test){const y=DIR.indexOf(r.actual);base.correct+=Number(r.actual===maj);base.brier+=freq.reduce((s,v,j)=>s+(v-Number(j===y))**2,0);base.logloss-=Math.log(Math.max(1e-12,freq[y]));}base.brier/=base.n;base.logloss/=base.n;
  if(![m,old,base].every(q=>[q.n,q.correct,q.brier,q.logloss].every(N)))throw Error('ผลประเมินผิดรูปแบบ');
  add(total,m);add(recorded,old);add(majority,base);folds.push({index:f.index,train:f.train.length,test:f.test.length,late:f.late,cutoff:f.cutoff,lastLabel:Math.max(...f.train.map(r=>r.checkedAt)),start:f.test[0].closedAt,end:f.test.at(-1).target,metrics:m,recorded:old,majority:100*base.correct/base.n,calibration:calibration(model,A,f.test),regime:regimeFold(model,A,f.train,f.test,freq)});onProgress(folds.length,p.folds.length);
 }
 const metrics=finish(total),baseline=finish(majority);return {...summary,ok:true,folds,metrics,recorded:finish(recorded),majority:baseline,quality:qualityReport(folds,metrics,baseline),regime:regimeReport(folds,metrics,baseline)};
}

// Read-only monitoring of recorded forecasts; descriptive thresholds, not significance tests.
const HEALTH_RULE=Object.freeze({window:30,accuracyDrop:10,brierRise:.05,loglossRise:.15,ksWarning:.30,ksHigh:.50,labelShift:.25});
function ksDistance(a,b){
 if(!a.length||!b.length||![...a,...b].every(N))throw Error('ตัวแปร Drift ไม่ถูกต้อง');
 const x=[...a].sort((a,b)=>a-b),y=[...b].sort((a,b)=>a-b);let i=0,j=0,d=0;
 while(i<x.length||j<y.length){const v=Math.min(x[i]??Infinity,y[j]??Infinity);while(i<x.length&&x[i]<=v)i++;while(j<y.length&&y[j]<=v)j++;d=Math.max(d,Math.abs(i/x.length-j/y.length));}return d;
}
function healthReport(records,now=Date.now()){
 assertTrainingRows(records,now);
 const kept=[];let last=-Infinity;for(const r of [...records].sort((a,b)=>a.closedAt-b.closedAt)){if(r.closedAt>=last){kept.push(r);last=r.target;}}
 const w=HEALTH_RULE.window,recent=kept.slice(-w),cutoff=recent[0]?.savedAt??0,older=kept.slice(0,Math.max(0,kept.length-w)),available=older.filter(r=>r.target<cutoff&&r.checkedAt<cutoff),reference=available.slice(-w);
 const base={rule:{...HEALTH_RULE},input:records.length,nonoverlap:kept.length,overlap:records.length-kept.length,late:older.length-available.length,referenceAvailable:available.length,recentAvailable:recent.length};
 if(recent.length<w||reference.length<w)return {...base,ok:false,reason:'ต้องมีผลจริงไม่ซ้อนอย่างน้อย 30 + 30 รายการ และผลชุดเก่าต้องทราบก่อนเริ่มช่วงล่าสุด'};
 for(const r of [...reference,...recent])if(!Array.isArray(r.prob)||r.prob.length!==3||r.prob.some(v=>!N(v)||v<0||v>1)||Math.abs(r.prob.reduce((a,b)=>a+b,0)-1)>1e-6||!(r.pred===null||DIR.includes(r.pred)))throw Error('ข้อมูลความน่าจะเป็นเดิมผิดรูปแบบ');
 const range=rs=>({start:rs[0].closedAt,end:rs.at(-1).target,lastChecked:Math.max(...rs.map(r=>r.checkedAt))});
 const prev=scoreRecorded(reference),curr=scoreRecorded(recent),delta={accuracy:curr.accuracy-prev.accuracy,brier:curr.brier-prev.brier,logloss:curr.logloss-prev.logloss};
 const features=recent[0].featureNames.map((name,i)=>{const d=ksDistance(reference.map(r=>r.x[i]),recent.map(r=>r.x[i]));return {name,d,level:d>=HEALTH_RULE.ksHigh?'high':d>=HEALTH_RULE.ksWarning?'watch':'low'};}).sort((a,b)=>b.d-a.d);
 const freq=rs=>DIR.map(d=>rs.filter(r=>r.actual===d).length/rs.length),priorShare=freq(reference),recentShare=freq(recent),labelTV=priorShare.reduce((s,v,i)=>s+Math.abs(v-recentShare[i]),0)/2;
 const warnings=[];if(delta.accuracy<=-HEALTH_RULE.accuracyDrop)warnings.push('Accuracy ลดลงอย่างน้อย 10 จุดเปอร์เซ็นต์');if(delta.brier>=HEALTH_RULE.brierRise-1e-12)warnings.push('Brier เพิ่มอย่างน้อย 0.05');if(delta.logloss>=HEALTH_RULE.loglossRise-1e-12)warnings.push('Log Loss เพิ่มอย่างน้อย 0.15');
 const performanceWarnings=warnings.length;if(features.some(f=>f.level!=='low'))warnings.push('พบการกระจายตัวแปรเปลี่ยน (KS D ≥ 0.30)');if(labelTV>=HEALTH_RULE.labelShift)warnings.push('สัดส่วนผลจริงเปลี่ยน (TV ≥ 0.25)');
 const sparse=priorShare.some(v=>v*w<5)||recentShare.some(v=>v*w<5);
 return {...base,ok:true,reference:{...prev,...range(reference)},recent:{...curr,...range(recent)},cutoff,delta,features,priorShare,recentShare,labelTV,sparse,warnings,performanceWarnings,status:performanceWarnings?'review':warnings.length?'watch':'no-alert'};
}

const api={healthReport,ksDistance,HEALTH_RULE,trendRegime,atrPct,volatilityReference,volatilityRegime,regimeData,regimeFold,regimeReport,dataQuality,qualityReport,calibration,walkPlan,walkEvaluate,prepare,combine,split,evaluate,scoreRecorded,group,auditOK,assertTrainingRows,VERSION,EXT_MAX};root.CandleExperienceTrain=api;if(typeof module!=='undefined')module.exports=api;if(typeof document==='undefined')return;
const $=id=>document.getElementById(id),txt=(id,v)=>$(id).textContent=v,status=v=>txt('etStatus',v),date=t=>new Date(t).toLocaleString('th-TH',{timeZone:'Asia/Bangkok'}),fmt=v=>v.toFixed(3);let report=null,signature='',selected='',busy=false,snapshot=null,loading=false,epoch=0;
const extended=()=>$('etSource').value==='extended';
function read(){if(extended()){if(!snapshot)throw Error('กดตรวจความพร้อมเพื่ออ่านคลังระยะยาว');return snapshot;}const raw=localStorage.getItem(STORE)||'[]';return {raw,...prepare(JSON.parse(raw),r=>root.CandleExperience.valid(r))};}
async function refreshSource(){if(busy||loading)return;if(!extended()){snapshot=null;refresh(true);return;}loading=true;const token=++epoch;reset();clearAudit();$('etRun').disabled=true;$('wfRun').disabled=true;$('etRefresh').disabled=$('etSource').disabled=$('etGroup').disabled=true;status('กำลังอ่านคลัง IndexedDB…');try{const raw=localStorage.getItem(STORE)||'[]',a=root.CandleExperienceArchive;if(!a)throw Error('ไม่พบระบบ IndexedDB');const db=await a.open();let rows;try{rows=await a.readAll(db);}finally{db.close();}if(token!==epoch||!extended())return;const d=combine(JSON.parse(raw),rows,r=>root.CandleExperience.valid(r));snapshot={...d,raw:'archive-snapshot:'+token,activeRaw:raw,readAt:Date.now()};txt('etSourceInfo',`คลังเดิม ${d.active} • ระยะยาว ${d.archive} • ซ้ำ ${d.duplicates} • กลุ่มแท่งขัดแย้ง ${d.conflicts} (${d.audit.conflictRows} รายการ) • เกินขอบเขตล่าสุด ${d.trimmed} • ชุดอ่าน ณ ${date(Date.now())}`);refresh(true);}catch(e){if(token===epoch){snapshot=null;reset();$('etGroup').replaceChildren(new Option('เลือกกลุ่ม',''));$('etRun').disabled=true;$('wfRun').disabled=true;status('อ่านคลังไม่สำเร็จ: '+e.message+' • เลือกคลังเดิมเพื่อฝึกต่อได้');}}finally{loading=false;$('etRefresh').disabled=$('etSource').disabled=$('etGroup').disabled=false;if(snapshot&&extended()){const rs=snapshot.groups.get($('etGroup').value)||[];$('etRun').disabled=!split(rs).ok;wfReady(rs);}}}
function evaluateAsync(rs){return new Promise((resolve,reject)=>{const fallback=()=>{if(rs.length>500){reject(Error('ชุดใหญ่ต้องใช้ Web Worker • เลือกคลังเดิมหากเบราว์เซอร์ไม่รองรับ'));return;}try{resolve(evaluate(rs,root.CandleAdaptive));}catch(e){reject(e)}};let w,t;try{w=new Worker('experience-fit-worker.js?v=0.2.6');}catch(e){fallback();return;}let done=false;const finish=(fn,v)=>{if(done)return;done=true;clearTimeout(t);w.terminate();fn(v)};w.onmessage=e=>{if(e.data?.ok)finish(resolve,e.data.result);else finish(reject,Error(e.data?.error||'Worker ฝึกไม่สำเร็จ'));};w.onerror=()=>finish(fallback);t=setTimeout(()=>finish(reject,Error('ฝึกเกินเวลาที่กำหนด • ลองใหม่หรือใช้คลังเดิม')),120000);try{w.postMessage(rs);}catch(e){finish(fallback);}});}

function library(){const a=JSON.parse(localStorage.getItem(MODELS)||'[]');if(!Array.isArray(a)||a.length>6||!a.every(r=>r?.version===VERSION&&typeof r.group==='string'&&typeof r.fingerprint==='string'&&r.model&&r.metrics))throw Error('คลังโมเดลทดลองผิดรูปแบบ • ไม่เขียนทับ');return a;}
function drawLibrary(){try{const a=library();txt('etLibrary',`เก็บโมเดลจากประสบการณ์ ${a.length}/6 ชุด (แยกจากคลังเดิม)`);$('etExport').disabled=!a.length;}catch(e){txt('etLibrary',e.message);$('etExport').disabled=true;}}
function clearAudit(){mhClear();txt('mhCounts','—');for(const id of ['etAuditAll','etAuditGroup','etAuditUsed','etSnapshot','mqData','mqDataWarnings','mrData'])txt(id,'—');table('mqCounts',[]);table('mrCounts',[]);}
function reset(){wfReset();report=null;$('etResults').hidden=true;$('etSave').disabled=true;}
function refresh(force=false){try{const d=read();if(!force&&d.raw===signature)return;signature=d.raw;const f=$('etGroup'),old=f.value;f.replaceChildren(new Option('เลือกกลุ่ม',''));for(const [g,a] of d.audits){const [pair,provider,frame,interval,horizon,threshold]=JSON.parse(g);f.add(new Option(`${pair} | ${provider} | ${frame} | ${interval/1000}s | ${horizon} แท่ง | ±${threshold}% (${a.eligible})`,g));}if(d.audits.has(old))f.value=old;else if(d.audits.size===1)f.value=d.audits.keys().next().value;selected=f.value;reset();readiness(d);}catch(e){reset();clearAudit();$('etRun').disabled=true;$('wfRun').disabled=true;status(e.message);}}
function auditText(a){return `ต้นทาง ${a.input} = ผ่าน ${a.eligible} + ซ้ำ ${a.duplicates} + ขัดแย้ง ${a.conflictRows} + นำเข้า ${a.imported} + ไม่พร้อม ${a.unsettled} + เวลาอนาคต ${a.future} + ตัวแปรผิดขอบเขต ${a.feature} + เกินขอบเขต ${a.trimmed} • ${auditOK(a)?'ยอดตรง':'ยอดไม่ตรง'}`;}
function drawAudit(d,g,s){txt('etAuditAll',auditText(d.audit));const a=d.audits.get(g);txt('etAuditGroup',a?auditText(a):'เลือกกลุ่มเพื่อดูรายละเอียด');txt('etAuditUsed',a?`ผ่านคัดกรอง ${a.eligible} = ฝึก ${s.sizes[0]} + ตรวจสอบ ${s.sizes[1]} + ทดสอบ ${s.sizes[2]} + ช่วงซ้อน ${s.overlap} + ผลล่าช้า ${s.late} • ${a.eligible===s.sizes.reduce((x,y)=>x+y,0)+s.overlap+s.late?'ยอดตรง':'ยอดไม่ตรง'}`:'—');}
function snapshotNotice(){const el=$('etSnapshot');if(!extended()||!snapshot){el.textContent='';return;}try{el.textContent=(localStorage.getItem(STORE)||'[]')!==snapshot.activeRaw?'คลังเดิมเปลี่ยนหลังอ่านชุดนี้ • ผลยังเป็นชุดอ่านคงที่ กดตรวจความพร้อมเพื่ออัปเดต':'ชุดอ่านคงที่ ณ '+date(snapshot.readAt)+' • หากคลังระยะยาวเพิ่มข้อมูล ให้กดตรวจความพร้อมใหม่';}catch(e){el.textContent='ตรวจสถานะคลังเดิมไม่ได้';}}
function readiness(d=read()){ const g=$('etGroup').value,rs=d.groups.get(g)||[],s=split(rs);drawAudit(d,g,s);snapshotNotice();txt('etCounts',`ผลจริงในเครื่อง ${rs.length} • ตัดช่วงซ้อน ${s.overlap} • ตัดผลตรวจล่าช้า ${s.late} • ไม่นำเข้า/ยังไม่พร้อม ${d.excluded} รายการ (ทุกกลุ่ม)`);txt('etSplit',`ฝึก ${s.sizes[0]}/60 • ตรวจสอบ ${s.sizes[1]}/20 • ทดสอบ ${s.sizes[2]}/20 • ชุดฝึกขึ้น/ลง/ออกข้าง ${s.counts.join('/')}`);$('etRun').disabled=busy||loading||!s.ok;wfReady(rs);mqDataDraw(rs);mrDataDraw(rs);mhDraw(rs,d,g);status(s.ok?'ข้อมูลผ่านเกณฑ์ขั้นต่ำ • พร้อมทดลองฝึก':'ข้อมูลยังไม่พอ • เก็บประสบการณ์และตรวจผลจริงเพิ่ม');}
function table(id,rows){const el=$(id);el.replaceChildren();for(const row of rows){const tr=document.createElement('tr');for(const v of row){const td=document.createElement('td');td.textContent=v;tr.append(td);}el.append(tr);}}
$('etGroup').onchange=()=>{mhClear();txt('mhCounts','—');reset();selected=$('etGroup').value;try{readiness();}catch(e){status(e.message);}};
$('etRefresh').onclick=refreshSource;
$('etSource').onchange=()=>{epoch++;snapshot=null;reset();clearAudit();$('etGroup').replaceChildren(new Option('เลือกกลุ่ม',''));$('etRun').disabled=true;$('wfRun').disabled=true;txt('etSourceInfo',extended()?'กดตรวจความพร้อมเพื่ออ่านชุดข้อมูลใหม่':'ใช้คลังเดิมในเครื่อง (สูงสุด 500 รายการ)');if(!extended())refresh(true);else status('กดตรวจความพร้อมก่อนฝึก');};
$('etRun').onclick=()=>{if(busy||loading)return;try{const d=read(),g=$('etGroup').value,rs=d.groups.get(g)||[];if(!split(rs).ok){readiness(d);return;}assertTrainingRows(rs);busy=true;reset();$('etRun').disabled=true;$('wfRun').disabled=true;$('etSource').disabled=$('etGroup').disabled=$('etRefresh').disabled=true;status('กำลังฝึกโมเดลทดลองในเครื่อง…');setTimeout(async()=>{try{const r=await evaluateAsync(rs);if(read().raw!==d.raw||$('etGroup').value!==g){status('ข้อมูลเปลี่ยนระหว่างฝึก กรุณาเริ่มใหม่');return;}if(!r.ok){status(r.reason);return;}report={r,g,raw:d.raw};$('etResults').hidden=false;table('etMetrics',[['Accuracy',... [r.baseline,r.metrics,r.recorded].map(m=>m.accuracy.toFixed(1)+'%')],['Brier ↓',...[r.baseline,r.metrics,r.recorded].map(m=>fmt(m.brier))],['Log loss ↓',...[r.baseline,r.metrics,r.recorded].map(m=>fmt(m.logloss))],['ถูก / ทั้งหมด',...[r.baseline,r.metrics,r.recorded].map(m=>m.correct+'/'+m.n)]]);table('etMatrix',r.metrics.cm.map((row,i)=>[['ขึ้น','ลง','ออกข้าง'][i],...row]));txt('etDates',`ฝึกถึง ${date(r.train.at(-1).target)} • ตรวจสอบถึง ${date(r.validation.at(-1).target)} • ทดสอบ ${date(r.test[0].closedAt)} ถึง ${date(r.test.at(-1).target)}`);txt('etVerdict',`λ ที่เลือก ${r.model.lambda} • ทายทิศส่วนใหญ่ ${r.majority.toFixed(1)}% • ผลเดิมเป็นคำทำนายที่บันทึกไว้ ไม่ใช่การฝึกบนชุดเดียวกัน • ${r.test.length<100?'ตัวอย่างทดสอบน้อย • ':''}ยังไม่ใช้แทนโมเดลหลัก`);$('etSave').disabled=false;txt('etRunActual',`ใช้จริง: ฝึก ${r.train.length} • ตรวจสอบ ${r.validation.length} • ทดสอบ ${r.test.length} รายการ (ไม่ใช่จำนวนแท่งทั้งหมด)`);status('ฝึกและประเมินเสร็จแล้ว');}catch(e){status('ฝึกไม่ได้: '+e.message);}finally{busy=false;$('etSource').disabled=$('etGroup').disabled=$('etRefresh').disabled=false;try{const current=read();const rs=current.groups.get($('etGroup').value)||[];$('etRun').disabled=!split(rs).ok;wfReady(rs);}catch(e){$('etRun').disabled=true;$('wfRun').disabled=true;}}},30);}catch(e){status(e.message);}};
$('etSave').onclick=()=>{try{if(!report||read().raw!==report.raw||$('etGroup').value!==report.g)throw Error('ข้อมูลเปลี่ยน กรุณาฝึกใหม่');const {r,g}=report,a=library();const fingerprint=JSON.stringify([g,r.train.map(x=>[x.closedAt,x.x,x.actual]),r.validation.map(x=>[x.closedAt,x.x,x.actual]),r.test.map(x=>[x.closedAt,x.x,x.actual])]);if(fingerprint.length>2000000)throw Error('ข้อมูลอ้างอิงโมเดลใหญ่เกินขอบเขต • ไม่บันทึก');if(a.some(x=>x.fingerprint===fingerprint)){status('เก็บการทดลองชุดนี้แล้ว');return;}if(a.length>=6)throw Error('คลังเต็ม 6 ชุด • สำรองก่อนล้าง');const entry={version:VERSION,group:g,fingerprint,savedAt:Date.now(),featureNames:r.featureNames,model:r.model,reference:r.reference,metrics:r.metrics,baseline:r.baseline,recorded:r.recorded,sizes:r.sizes,trainEnd:r.train.at(-1).target,testEnd:r.test.at(-1).target};localStorage.setItem(MODELS,JSON.stringify([...a,entry]));drawLibrary();status('บันทึกโมเดลทดลองแล้ว • ไม่เปลี่ยนโมเดลหลัก');}catch(e){status(e.message);}};
$('etExport').onclick=()=>{try{const a=library();if(!a.length)return;const url=URL.createObjectURL(new Blob([JSON.stringify({schema:VERSION,models:a},null,2)],{type:'application/json'})),link=document.createElement('a');link.href=url;link.download='CANDLE-AI-experience-models.json';link.click();setTimeout(()=>URL.revokeObjectURL(url),1500);}catch(e){status(e.message);}};
$('etClear').onclick=()=>{if(confirm('ล้างเฉพาะโมเดลทดลองจากประสบการณ์? คลังเดิมและประสบการณ์ไม่ถูกลบ'))try{library();localStorage.removeItem(MODELS);drawLibrary();status('ล้างโมเดลทดลองแล้ว');}catch(e){status(e.message);}};

let wfReport=null,wfWorker=null,wfCancel=null;
function wfReset(){wfReport=null;$('wfResults').hidden=true;$('wfExport').disabled=true;txt('wfStatus','');$('wfRun').disabled=true;txt('wfReady','เลือกกลุ่มข้อมูลและตรวจความพร้อม');}
const mqPct=v=>N(v)?v.toFixed(1)+'%':'—',mqNum=v=>N(v)?v.toFixed(1):'—',mqSign=(v,d=1)=>(v>0?'+':'')+v.toFixed(d);
function mqDataDraw(rs){try{const q=dataQuality(rs);txt('mqData',`ผ่านคัดกรอง ${q.n} • หลังตัดช่วงซ้อน ${q.nonoverlap} • รอบพร้อม ${q.readyFolds} • รอบข้าม ${q.skipped}`);table('mqCounts',q.counts.map((n,i)=>[['ขึ้น','ลง','ออกข้าง'][i],n,mqPct(q.share[i])]));txt('mqDataWarnings',q.warnings.join(' • ')||'ไม่พบคำเตือนตามเกณฑ์เบื้องต้น • ไม่ใช่การรับรองความแม่นยำ');}catch(e){table('mqCounts',[]);txt('mqData','ตรวจข้อมูลไม่สำเร็จ');txt('mqDataWarnings',e.message);}}
function mqResultDraw(q){
 table('mqClasses',q.classes.map((c,i)=>[['ขึ้น','ลง','ออกข้าง'][i],c.actual,c.predicted,c.correct,mqPct(c.recall),mqPct(c.precision)]));
 table('mqMatrix',q.cm.map((r,i)=>[['ขึ้น','ลง','ออกข้าง'][i],...r]));
 table('mqBins',q.bins.map((b,i)=>[`${i*20}–${(i+1)*20}%${i===4?' (รวม 100%)':''}`,b.n,mqPct(b.confidence),mqPct(b.accuracy),b.n===0?'ไม่มีข้อมูล':b.n<20?'ตัวอย่างน้อย':'—']));
 txt('mqSummary',`ทดสอบ ${q.n} • Balanced accuracy ${mqPct(q.balancedAccuracy)} • Accuracy รายรอบ ${mqPct(q.foldAccuracy.min)} ถึง ${mqPct(q.foldAccuracy.max)} (ต่าง ${mqNum(q.foldAccuracy.range)} จุดเปอร์เซ็นต์) • ECE ${mqNum(q.ece)} จุดเปอร์เซ็นต์`);
 txt('mqDelta',`เทียบความถี่อดีต (บวก = ดีกว่า): Accuracy ${mqSign(q.delta.accuracy)} จุดเปอร์เซ็นต์ • Brier ${mqSign(q.delta.brier,3)} • Log Loss ${mqSign(q.delta.logloss,3)}`);
 txt('mqWarnings',q.warnings.join(' • ')||'ไม่พบคำเตือนตามเกณฑ์เบื้องต้น • ไม่รับรองผลในอนาคต');
}
const mrTrend={up:'ขาขึ้น',down:'ขาลง',flat:'ออกข้าง',unknown:'ไม่ทราบ'},mrVol={high:'สูง',normal:'ปกติ',low:'ต่ำ',unknown:'ไม่ทราบ'};
function mrDataDraw(rs){const d=regimeData(rs);txt('mrData',`ข้อมูลผ่านคัดกรอง ${d.n} • มี ATR ${d.atrKnown} • ขาด ATR ${d.atrMissing} • ยังไม่จัดระดับความผันผวนจนกว่าจะมีชุดฝึกแต่ละรอบ`);table('mrCounts',REGIME_TREND.map(k=>[mrTrend[k],d.counts[k],mqPct(d.n?100*d.counts[k]/d.n:null)]));}
function mrDraw(r){const rows=(a,labels)=>a.map(x=>[labels[x.key],x.n,`${x.correct}/${x.n}`,mqPct(x.accuracy),N(x.brier)?fmt(x.brier):'—',N(x.logloss)?fmt(x.logloss):'—',mqPct(x.baseline.accuracy),N(x.baseline.logloss)?fmt(x.baseline.logloss):'—',x.n===0?'ไม่มีข้อมูล':x.sparse?'ตัวอย่างน้อย (<20)':'ย้อนหลังเท่านั้น']);table('mrTrend',rows(r.trend,mrTrend));table('mrVol',rows(r.volatility,mrVol));table('mrRef',r.references.map(x=>[x.fold,x.n,N(x.median)?x.median.toFixed(4)+'%':'—']));txt('mrSummary',`ประเมิน ${r.n} ตัวอย่าง • ตารางแนวโน้มและความผันผวนเป็นคนละมิติ ไม่บวกยอดข้ามตาราง • รวมแต่ละตารางตรงกับผล Walk-Forward`);}
function wfReady(rs){try{const p=walkPlan(rs);txt('wfReady',`หลังตัดช่วงซ้อน ${p.nonoverlap}/${p.input} • รอบพร้อม ${p.folds.length} • รอบไม่ผ่าน ${p.skipped.length} • ต้องพร้อมอย่างน้อย 2 รอบ`);$('wfRun').disabled=busy||loading||!p.ok;}catch(e){$('wfRun').disabled=true;txt('wfReady',e.message);}}
function wfAsync(rs){return new Promise((resolve,reject)=>{let w;try{w=new Worker('experience-fit-worker.js?v=0.2.6');}catch(e){reject(Error('Walk-Forward ต้องใช้ Web Worker'));return;}wfWorker=w;let done=false;const finish=(fn,v)=>{if(done)return;done=true;clearTimeout(t);w.terminate();wfWorker=null;wfCancel=null;fn(v);};const t=setTimeout(()=>finish(reject,Error('ประมวลผลเกินเวลา')),180000);wfCancel=()=>finish(reject,Error('ยกเลิกการทดสอบแล้ว'));w.onmessage=e=>{const d=e.data;if(d?.progress){txt('wfStatus',`กำลังทดสอบรอบ ${d.progress.done}/${d.progress.total}`);return;}if(d?.ok)finish(resolve,d.result);else finish(reject,Error(d?.error||'Worker ไม่สำเร็จ'));};w.onerror=()=>finish(reject,Error('Web Worker ไม่พร้อม'));try{w.postMessage({mode:'walk-forward',rows:rs});}catch(e){finish(reject,e);}});}
function wfDraw(r){mqResultDraw(r.quality);mrDraw(r.regime);$('wfResults').hidden=false;txt('wfSummary',`ทดสอบจริง ${r.metrics.n} ตัวอย่าง • ${r.folds.length} รอบ • λ คงที่ ${r.lambda} • ช่วงซ้อน ${r.overlap} • ชุดตั้งต้น ${r.initial} • รอบที่ข้าม ${r.skipped.length} (${r.skipped.reduce((a,x)=>a+x.n,0)} ตัวอย่าง) • ท้ายชุดไม่ครบ ${r.tail}`);table('wfMetrics',[['Accuracy',...[r.metrics,r.recorded,r.majority].map(m=>m.accuracy.toFixed(1)+'%')],['Brier ↓',...[r.metrics,r.recorded,r.majority].map(m=>fmt(m.brier))],['Log loss ↓',...[r.metrics,r.recorded,r.majority].map(m=>fmt(m.logloss))],['ถูก / ทั้งหมด',...[r.metrics,r.recorded,r.majority].map(m=>m.correct+'/'+m.n)]]);table('wfFolds',r.folds.map(f=>[f.index,f.train,f.test,f.late,date(f.lastLabel),date(f.cutoff),date(f.start)+' – '+date(f.end),f.metrics.accuracy.toFixed(1)+'%',fmt(f.metrics.logloss)]));txt('wfNote',(r.metrics.n<100?'ตัวอย่างทดสอบน้อย (<100) • ':'')+'ผลย้อนหลัง ไม่ใช่ผลตลาดในอนาคต • ค่าเฉลี่ยถ่วงตามจำนวนตัวอย่าง • ไม่เปลี่ยนโมเดลหลัก');}
$('wfRun').onclick=async()=>{if(busy||loading)return;try{const d=read(),g=$('etGroup').value,rs=d.groups.get(g)||[];if(!walkPlan(rs).ok){wfReady(rs);return;}busy=true;wfReset();$('etRun').disabled=$('etSource').disabled=$('etGroup').disabled=$('etRefresh').disabled=$('etSave').disabled=true;$('wfStop').disabled=false;txt('wfStatus','กำลังเริ่ม Walk-Forward ใน Worker…');try{const r=await wfAsync(rs);if(read().raw!==d.raw||$('etGroup').value!==g)throw Error('คลังหรือกลุ่มเปลี่ยนระหว่างทดสอบ กรุณาเริ่มใหม่');if(!r.ok)throw Error(r.reason);wfReport={version:'0.2.4',group:g,source:extended()?'extended':'active',snapshotAt:d.readAt||null,evaluatedAt:Date.now(),...r};wfDraw(r);$('wfExport').disabled=false;txt('wfStatus','ทดสอบเสร็จ • ไม่บันทึกหรือเปลี่ยนโมเดลหลัก');}catch(e){txt('wfStatus',e.message);}finally{busy=false;$('wfStop').disabled=true;$('etSource').disabled=$('etGroup').disabled=$('etRefresh').disabled=false;try{const cur=read();if(cur.raw!==d.raw){refresh(true);txt('wfStatus','คลังเปลี่ยน • กรุณาทดสอบใหม่');}else{$('etRun').disabled=!split(cur.groups.get(g)||[]).ok;$('etSave').disabled=!report;wfReady(cur.groups.get(g)||[]);}}catch(e){$('etRun').disabled=$('wfRun').disabled=true;}}}catch(e){txt('wfStatus',e.message);}};
$('wfStop').onclick=()=>{if(wfCancel)wfCancel();};
$('wfExport').onclick=()=>{if(!wfReport||busy)return;const u=URL.createObjectURL(new Blob([JSON.stringify(wfReport,null,2)],{type:'application/json'})),a=document.createElement('a');a.href=u;a.download='CANDLE-AI-walk-forward-v0.2.4.json';a.click();setTimeout(()=>URL.revokeObjectURL(u),1500);};

let mhReport=null;
function mhClear(){mhReport=null;txt('mhStatus','เลือกกลุ่มและตรวจความพร้อม');$('mhResults').hidden=true;$('mhExport').disabled=true;}
function mhDraw(rs,d,g){mhClear();if(!g)return;try{const r=healthReport(rs);txt('mhCounts',`ผ่านคัดกรอง ${r.input} • หลังตัดช่วงซ้อน ${r.nonoverlap} • ผลเก่าล่าช้า ${r.late} • ชุดอ้างอิงพร้อม ${r.referenceAvailable} • ชุดล่าสุด ${r.recentAvailable}/30`);if(!r.ok){txt('mhStatus',r.reason);return;}
 mhReport={schema:'candle.ml.health.v1',version:'0.2.6',group:g,source:extended()?'extended':'active',snapshotAt:d.readAt||Date.now(),...r};
 const signed=(x,k=3)=>(x>0?'+':'')+x.toFixed(k),pct=x=>x.toFixed(1)+'%';
 txt('mhStatus',({review:'ควรตรวจสอบผลเสื่อมและทดลองฝึกใหม่ (ไม่เปลี่ยนโมเดล)',watch:'เฝ้าระวังการเปลี่ยนข้อมูล • ยังไม่ยืนยันว่าโมเดลเสื่อม','no-alert':'ยังไม่พบสัญญาณตามเกณฑ์ทดลอง • ไม่ใช่การรับรองโมเดล'})[r.status]);
 txt('mhDates',`อ้างอิง ${date(r.reference.start)} – ${date(r.reference.end)} • ล่าสุด ${date(r.recent.start)} – ${date(r.recent.end)} • ชุดอ่าน ${date(mhReport.snapshotAt)}`);
 table('mhMetrics',[['Accuracy',pct(r.reference.accuracy),pct(r.recent.accuracy),signed(r.delta.accuracy,1)+' จุด %'],['Brier ↓',fmt(r.reference.brier),fmt(r.recent.brier),signed(r.delta.brier)],['Log Loss ↓',fmt(r.reference.logloss),fmt(r.recent.logloss),signed(r.delta.logloss)],['ถูก / ทั้งหมด',`${r.reference.correct}/${r.reference.n}`,`${r.recent.correct}/${r.recent.n}`,'—']]);
 table('mhFeatures',r.features.map(f=>[f.name,f.d.toFixed(3),({high:'เปลี่ยนสูง',watch:'เฝ้าระวัง',low:'ต่ำกว่าเกณฑ์'})[f.level]]));
 table('mhLabels',DIR.map((k,i)=>[['ขึ้น','ลง','ออกข้าง'][i],pct(100*r.priorShare[i]),pct(100*r.recentShare[i])]));txt('mhLabelShift',`การเปลี่ยนสัดส่วนผลจริง TV = ${r.labelTV.toFixed(3)}`);
 txt('mhWarnings',[...r.warnings,...(r.sparse?['บางทิศมีตัวอย่างน้อยกว่า 5']:[]),'สองช่วงมีตัวอย่างเพียง 30 ต่อช่วง • ใช้เพื่อเฝ้าระวัง ไม่ใช่ผลยืนยันทางสถิติ'].join(' • '));$('mhResults').hidden=false;$('mhExport').disabled=false;
 }catch(e){txt('mhStatus','ตรวจสุขภาพไม่ได้: '+e.message);}}
$('mhExport').onclick=()=>{try{if(!mhReport||loading||busy)return;const d=read();if(d.raw!==signature||$('etGroup').value!==mhReport.group|| (extended()&&(localStorage.getItem(STORE)||'[]')!==d.activeRaw)){mhClear();txt('mhStatus','คลังเปลี่ยน กรุณาตรวจความพร้อมใหม่');return;}const u=URL.createObjectURL(new Blob([JSON.stringify(mhReport,null,2)],{type:'application/json'})),a=document.createElement('a');a.href=u;a.download='CANDLE-AI-ML-health-v0.2.6.json';a.click();setTimeout(()=>URL.revokeObjectURL(u),1500);}catch(e){txt('mhStatus',e.message);}};

refresh(true);drawLibrary();setInterval(()=>{if(!document.hidden&&!busy&&!loading){if(extended())snapshotNotice();else refresh();}},3000);
})(typeof globalThis!=='undefined'?globalThis:this);
