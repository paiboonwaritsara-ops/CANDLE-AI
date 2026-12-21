'use strict';
importScripts('adaptive-ml.js?v=0.1.28','experience-train.js?v=0.2.2');
self.onmessage=e=>{try{const d=e.data;const result=d?.mode==='walk-forward'?self.CandleExperienceTrain.walkEvaluate(d.rows,self.CandleAdaptive,(done,total)=>self.postMessage({progress:{done,total}})):self.CandleExperienceTrain.evaluate(d,self.CandleAdaptive);self.postMessage({ok:true,result});}catch(err){self.postMessage({ok:false,error:err.message});}};
