/* NEWS-07: conservative, local headline rules, not price forecasts. */
(function(root){'use strict';
const names={aapl:'Apple(?: Inc\\.?)?|AAPL',msft:'Microsoft|MSFT',tsla:'Tesla|TSLA',amd:'Advanced Micro Devices|AMD',googl:'Alphabet(?: Inc\\.?)?|Google|GOOGL',amzn:'Amazon(?:\\.com)?|AMZN|Amazon Web Services|AWS',meta:'Meta Platforms|Meta|Facebook|META'};
const products={aapl:'iPhone|iPad|Mac|services',msft:'Azure|cloud|Copilot|software',tsla:'EV|vehicle|car|battery',amd:'chip|GPU|CPU|AI accelerator',googl:'advertising|search|cloud|AI',amzn:'cloud|AWS|retail|advertising',meta:'advertising|AI|Quest|social media'};
const uncertain=/\b(?:may|might|could|would|should|likely|unlikely|if|whether|forecast\w*|expect(?:s|ed|ing)?|predict\w*|rumou?rs?|speculat\w*|not|no|never|denies|denied|without|plans? to|consider\w*|possib\w*|hopes?|despite|but|however|although|ahead of|reportedly|sources say|report suggests|analysts? say|risks?|warns?|or)\b|[?？;]|(?:อาจ|คาด|หาก|หรือไม่|ไม่|ปฏิเสธ|ข่าวลือ|เตรียม|มีแนวโน้ม|แต่)/i;
const topics=[['ผลประกอบการ',/\b(?:earnings|revenue|profit|eps|sales|margin|guidance|results)\b|รายได้|กำไร/i],['ผลิตภัณฑ์และความต้องการ',/\b(?:launch\w*|product\w*|demand|orders?|deliveries|recall\w*|chips?|vehicles?|cloud|advertising|iphone|azure|gpu)\b|ผลิตภัณฑ์/i],['การแข่งขัน',/\b(?:competit\w*|rivals?|market share)\b|การแข่งขัน/i],['กฎหมายและข้อจำกัด',/\b(?:antitrust|regulat\w*|fines?|lawsuits?|export|restrictions?|ban\w*|court)\b|กฎหมาย/i]];
function classify(key,value){const title=String(value||'').normalize('NFC').trim(), tags=topics.filter(r=>r[1].test(title)).map(r=>r[0]);const unknown=reason=>({direction:'unclear',tags:tags.length?tags:['ต้องอ่านรายละเอียด'],reason});if(!Object.hasOwn(names,key))return unknown('ยังไม่รองรับบริษัทนี้');
// Match the company as grammatical subject at the beginning, not merely a mention of a rival.
const subject=`(?:${names[key]})\\b(?:['’]s)?\\s+`, start='^'+subject;
if(!new RegExp(start,'i').test(title))return unknown('ยังระบุไม่ได้ว่าบริษัทที่เลือกเป็นผู้ได้รับผลกระทบโดยตรงจากพาดหัว');
const safeTitle=title.replace(/\b(?:analyst|market|wall street|consensus) expectations\b/gi,'estimates');if(uncertain.test(safeTitle)||/\b(?:while|whereas|versus|vs\.?|after|as rival|and)\b/i.test(safeTitle))return unknown('พบเงื่อนไข การคาดการณ์ หรือหลายประเด็น ต้องตรวจสอบข่าวต้นฉบับ');
const metric='(?:(?:quarterly|adjusted|q[1-4]|annual)\\s+)*(?:revenue|earnings|profit|eps|sales)';
const estimate='(?:(?:analyst|market|wall street|consensus)\\s+)?(?:estimates|expectations|consensus)';
const product=`(?:${products[key]})`;
const rules=[
 ['ผลประกอบการ','support',metric+'\\s+(?:beats?|exceeds?|tops?|surpasses?|beat|exceeded|topped|surpassed)\\s+'+estimate,'ผลประกอบการสูงกว่าประมาณการ อาจหนุนมูลค่าบริษัท แต่ต้องดูแนวโน้มและราคาที่รับรู้แล้ว'],
 ['ผลประกอบการ','pressure',metric+'\\s+(?:miss(?:es|ed)?|falls short of|fell short of|falls below|fell below)\\s+'+estimate,'ผลประกอบการต่ำกว่าประมาณการ อาจกดดันมูลค่าบริษัท ต้องตรวจสาเหตุและแนวโน้ม'],
 ['แนวโน้มรายได้','support','(?:raises|raised|lifts|lifted|increases|increased)\\s+(?:its\\s+)?(?:revenue|sales|earnings|profit)\\s+guidance','การปรับเพิ่มกรอบคาดการณ์ของบริษัทอาจเป็นปัจจัยบวกหากสูงกว่าที่ตลาดรับรู้'],
 ['แนวโน้มรายได้','pressure','(?:cuts|cut|lowers|lowered|reduces|reduced)\\s+(?:its\\s+)?(?:revenue|sales|earnings|profit)\\s+guidance','การปรับลดกรอบคาดการณ์ของบริษัทอาจสะท้อนความเสี่ยงด้านการเติบโต'],
 ['ผลิตภัณฑ์และความต้องการ','support',product+'\\s+demand\\s+(?:rises|rose|surges|surged|increases|increased|grows|grew)','ความต้องการผลิตภัณฑ์หรือบริการที่เพิ่มขึ้นอาจหนุนรายได้ แต่ยังไม่ยืนยันกำไร'],
 ['ผลิตภัณฑ์และความต้องการ','pressure',product+'\\s+demand\\s+(?:falls|fell|declines|declined|drops|dropped|slows|slowed)','ความต้องการผลิตภัณฑ์หรือบริการลดลงอาจกดดันรายได้ ต้องตรวจขนาดและระยะเวลา'],
 ['การแข่งขัน','support','(?:gains|gained)\\s+(?:market share|'+product+'\\s+market share)','ส่วนแบ่งตลาดเพิ่มขึ้นอาจหนุนความสามารถแข่งขัน แต่ยังไม่ยืนยันกำไร'],
 ['การแข่งขัน','pressure','(?:loses|lost)\\s+(?:market share|'+product+'\\s+market share)','ส่วนแบ่งตลาดลดลงอาจกดดันการเติบโตและอัตรากำไร'],
 ['กฎหมายและข้อจำกัด','pressure','(?:is fined|was fined|pays|paid)\\s+(?:an?\\s+)?(?:[\\d,.]+\\s+(?:million|billion)\\s+)?(?:antitrust|regulatory)\\s+fine','ค่าปรับอาจเพิ่มต้นทุนและความเสี่ยงด้านกฎระเบียบ ต้องดูขนาดเทียบฐานะการเงิน'],
 ['กฎหมายและข้อจำกัด','pressure','(?:faces|faced)\\s+(?:new\\s+)?export\\s+restrictions','ข้อจำกัดส่งออกอาจจำกัดตลาดที่เข้าถึงได้ ต้องดูผลิตภัณฑ์และพื้นที่ที่ได้รับผล'],
 ['กฎหมายและข้อจำกัด','support','(?:wins|won)\\s+(?:an?\\s+)?antitrust\\s+(?:case|appeal)','ผลคดีที่เป็นคุณอาจลดความเสี่ยงด้านกฎหมาย แต่ต้องดูรายละเอียดและสิทธิอุทธรณ์']
];
// Entire headline must match a supported factual template, optional terminal period only.
const hits=rules.filter(r=>new RegExp(start+r[2]+'\\s*\\.?$','i').test(safeTitle));if(!hits.length)return unknown('ยังไม่มีหลักฐานในพาดหัวเพียงพอ เช่น เปิดตัวสินค้าไม่ได้ยืนยันยอดขาย หรือรายได้เพิ่มไม่ได้แปลว่าสูงกว่าคาด');if(new Set(hits.map(r=>r[1])).size>1)return unknown('พบปัจจัยทั้งสองด้าน');return {direction:hits[0][1],tags:[...new Set([...hits.map(r=>r[0]),...tags])],reason:hits.map(r=>r[3]).join(' • ')};
}
function summarize(key,rows){const counts={support:0,pressure:0,unclear:0};for(const r of rows)counts[classify(key,r.title).direction]++;const n=rows.length,known=counts.support+counts.pressure;return {counts,n,label:!n?'ยังไม่มีข่าวให้ประเมิน':known<2||known/n<.5?'หลักฐานจากพาดหัวยังไม่เพียงพอ':counts.support&&counts.pressure?'พบปัจจัยทั้งสองด้าน':counts.support?'พบปัจจัยที่อาจหนุนในชุดข่าวนี้':'พบปัจจัยที่อาจกดดันในชุดข่าวนี้'};}
const api={classify,summarize};if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.CandleCompanyNews=api;
})(typeof globalThis!=='undefined'?globalThis:this);
