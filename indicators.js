(function(root){'use strict';
// EMA seeded with first close; suppress displayed MACD until 26 bars and signal until 34.
function calculate(rows){let fast,slow,signal;return rows.map((r,i)=>{fast=i?fast+(r.close-fast)*2/13:r.close;slow=i?slow+(r.close-slow)*2/27:r.close;let macd=fast-slow;if(i>=25)signal=i===25?macd:signal+(macd-signal)*2/10;return {macd:i>=25?macd:null,signal:i>=33?signal:null,hist:i>=33?macd-signal:null};});}
function parseCSV(s,E){let rows=E.parseCSV(s),lines=s.replace(/^\uFEFF/,'').trim().split(/\r?\n/).filter(x=>x.trim()),sep=lines[0].includes(';')?';':',';let split=l=>l.split(sep).map(x=>x.trim().replace(/^"|"$/g,''));let ix=split(lines.shift()).map(x=>x.toLowerCase()).indexOf('volume');if(ix<0)return rows;return rows.map((r,i)=>{let v=split(lines[i])[ix];if(v===undefined||v==='')return {...r,volume:null};let n=Number(v);if(!Number.isFinite(n)||n<0)throw Error('volume ไม่ถูกต้องที่แถว '+(i+2));return {...r,volume:n};});}
function demo(E){let seed=89173;return E.demo().map(r=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return {...r,volume:100+Math.floor(seed/4294967296*900)};});}
function csv(rows){let has=rows.some(r=>Number.isFinite(r.volume));return ['time,open,high,low,close'+(has?',volume':''),...rows.map(r=>[new Date(r.time).toISOString(),r.open,r.high,r.low,r.close,...(has?[r.volume??'']:[])].join(','))].join('\n');}
root.CandleIndicators={calculate,parseCSV,demo,csv};if(typeof module!=='undefined')module.exports=root.CandleIndicators;
})(typeof window==='undefined'?globalThis:window);
