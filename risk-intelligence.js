/* B3-09: standalone USD long-only paper risk calculator. No orders, network or storage. */
(function(root){'use strict';
const VERSION='0.3.9';
function calculate(input){
 const fail=(error)=>({ok:false,error});
 if(!input||typeof input!=='object')return fail('กรุณากรอกข้อมูล');
 const {capital,riskPct,entry,stop,target,step,feePct,slip,gap}=input;
 const required=[capital,riskPct,entry,stop,step,feePct,slip,gap];
 if(!required.every(Number.isFinite)|| (target!==null&&!Number.isFinite(target)))return fail('กรอกตัวเลขให้ครบและถูกต้อง');
 if(capital<=0||capital>1e12||riskPct<=0||riskPct>100||entry<=0||entry>1e12||stop<=0||stop>=entry||step<1e-8||step>1e12||feePct<0||feePct>=100||slip<0||gap<0||stop-slip-gap<=0)return fail('ค่าต้องอยู่ในช่วงที่รองรับ: เงินทุนและราคาเป็นบวก, SL ต่ำกว่าราคาเข้า, ต้นทุนไม่ติดลบ, step ≥ 0.00000001 และราคาขายกรณี stress ต้องเป็นบวก');
 if(target!==null&&(target<=entry||target>1e12))return fail('เป้าหมาย Long ต้องสูงกว่าราคาเข้า');
 const fee=feePct/100, buy=entry+slip, sell=stop-slip, stressSell=sell-gap;
 const cost=buy*(1+fee), loss=cost-sell*(1-fee), stressLoss=cost-stressSell*(1-fee), budget=capital*riskPct/100;
 if(![cost,loss,stressLoss,budget].every(Number.isFinite)||loss<=0||cost<=0||budget<=0)return fail('ไม่สามารถคำนวณในช่วงตัวเลขนี้');
 const maxQty=Math.min(capital/cost,budget/loss), rawSteps=maxQty/step;
 if(!Number.isFinite(rawSteps)||rawSteps>Number.MAX_SAFE_INTEGER)return fail('จำนวนขั้นละเอียดเกินช่วงคำนวณที่ปลอดภัย');
 let n=Math.floor(rawSteps); // deliberately conservative; no upward rounding
 let qty=n*step;
 if(qty*cost>capital||qty*loss>budget){n=Math.max(0,n-1);qty=n*step;}
 const used=qty*cost, stopLoss=qty*loss, adverseLoss=qty*stressLoss;
 if(used>capital||stopLoss>budget)return fail('ไม่สามารถยืนยันขนาดตามข้อจำกัด');
 const rewardPer=target===null?null:(target-slip)*(1-fee)-cost;
 const reward=rewardPer===null?null:qty*rewardPer, rr=qty>0&&rewardPer!==null?rewardPer/loss:null;
 return {ok:true,budget,qty,used,unused:capital-used,lossPer:loss,stopLoss,adverseLoss,stopPct:stopLoss/capital*100,stressPct:adverseLoss/capital*100,reward,rr,buy,sell,stressSell,limiter:capital/cost<budget/loss?'capital':capital/cost>budget/loss?'risk':'both'};
}
const api={VERSION,calculate};if(typeof module!=='undefined')module.exports=api;root.CandleRiskIntelligence=api;if(typeof document==='undefined')return;
const $=id=>document.getElementById(id);if(!$('b3RiskLab'))return;
const ids=['Capital','RiskPct','Entry','Stop','Target','Step','Fee','Slip','Gap'];
const fmt=(n,d=2)=>Number.isFinite(n)?n.toLocaleString('en-US',{maximumFractionDigits:d,minimumFractionDigits:0}):'—';
function clear(){for(const k of ['Budget','Qty','Used','Loss','Stress','Reward','RR','Fills','Limit'])$('b3r'+k).textContent='—';}
function run(){clear();const values=ids.map(k=>{const t=$('b3r'+k).value.trim();return t===''?(k==='Target'?null:NaN):Number(t);});const [capital,riskPct,entry,stop,target,step,feePct,slip,gap]=values;
 const r=calculate({capital,riskPct,entry,stop,target,step,feePct,slip,gap});
 if(!r.ok){$('b3rStatus').textContent=r.error;return;}
 $('b3rStatus').textContent=r.qty===0?'ขนาดสถานะเป็น 0: เงินทุนหรือวงเงินเสี่ยงไม่พอสำหรับ 1 ขั้น':'คำนวณสถานการณ์จำลองแล้ว • ไม่ใช่คำแนะนำหรือคำสั่งซื้อขาย';
 $('b3rBudget').textContent=fmt(r.budget)+' USD';$('b3rQty').textContent=fmt(r.qty,8)+' หน่วย';$('b3rUsed').textContent=fmt(r.used)+' USD (เหลือ '+fmt(r.unused)+' USD)';
 $('b3rLoss').textContent=fmt(r.stopLoss)+' USD ('+fmt(r.stopPct,4)+'%)';$('b3rStress').textContent=fmt(r.adverseLoss)+' USD ('+fmt(r.stressPct,4)+'%)';
 $('b3rReward').textContent=r.reward===null?'ไม่ได้ตั้งเป้าหมาย':fmt(r.reward)+' USD';$('b3rRR').textContent=r.rr===null?'—':r.rr<=0?'ผลตอบแทนสุทธิไม่เป็นบวก ('+fmt(r.rr,3)+')':'1 : '+fmt(r.rr,3);
 $('b3rFills').textContent=fmt(r.buy,8)+' / '+fmt(r.sell,8)+' / '+fmt(r.stressSell,8);$('b3rLimit').textContent=({capital:'เงินทุน (ไม่ใช้ leverage)',risk:'วงเงินเสี่ยง',both:'ทั้งสองเงื่อนไข'})[r.limiter];
}
for(const k of ids)$('b3r'+k).addEventListener('input',()=>{clear();$('b3rStatus').textContent='ข้อมูลเปลี่ยนแล้ว • กดคำนวณใหม่';});
$('b3rCalc').addEventListener('click',run);
$('b3rExample').addEventListener('click',()=>{const v=[10000,1,3600,3580,3640,0.01,0.1,0.2,10];ids.forEach((k,i)=>{$('b3r'+k).value=v[i];});clear();$('b3rStatus').textContent='กรอกตัวอย่างสมมติแล้ว • กดคำนวณเพื่อดูผล (ไม่ใช่ราคาตลาด)';});
})(typeof globalThis!=='undefined'?globalThis:this);
