'use strict';
importScripts('adaptive-ml.js?v=0.1.28','experience-train.js?v=0.2.1e');
self.onmessage=e=>{try{const result=self.CandleExperienceTrain.evaluate(e.data,self.CandleAdaptive);self.postMessage({ok:true,result});}catch(err){self.postMessage({ok:false,error:err.message});}};
