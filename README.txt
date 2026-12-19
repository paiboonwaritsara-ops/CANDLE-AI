CANDLE AI v0.1.15 | NEWS-TH Thai News Translation
PATCH only: index.html, news.js, news-th.js, README.txt
Base required: accepted v0.1.14. Keep all existing files. Upload these four files to GitHub root / main branch. No Cloudflare update.
Commit: feat: NEWS-TH Thai News Translation v0.1.15
Test: https://paiboonwaritsara-ops.github.io/CANDLE-AI/?v=0.1.15
News Worker: https://candle-news.paiboonwaritsara.workers.dev/

วิธีใช้: เปิดข่าวตลาดรายวัน เลือกสินทรัพย์ โหลดข่าวด้วย Worker เดิม เลื่อนลงหัวข้อแปลพาดหัวข่าวภาษาไทย ติ๊กยินยอมส่งเฉพาะพาดหัวข่าวไปยัง MyMemory แล้วกดแปลทีละข่าว หรือแปล 5 ข่าวแรกที่ยังไม่แปล เลือกไทย+ต้นฉบับ ไทย (หากไม่มีคำแปลจะแสดงต้นฉบับ) หรือต้นฉบับ
แปลอังกฤษเป็นไทยเท่านั้น: ระบบกรองอักษรเบื้องต้น ไม่รับประกันการระบุภาษาในทุกกรณี พาดหัวไทยอยู่แล้วไม่ส่งแปล
MyMemory: ฟรีแบบไม่ระบุตัวตน 5,000 ตัวอักษรต่อวันตามผู้ให้บริการ และไม่เกิน 500 ไบต์ต่อคำขอ ไม่ใช้ OpenAI API หรือ API Key ไม่ส่งเนื้อข่าวเต็มหรือข้อมูลบัญชี หากเกินโควตา/เชื่อมต่อไม่ได้ จะแสดงข้อผิดพลาดและคงต้นฉบับไว้
คำแปลแคชใน localStorage ไม่เกิน 100 พาดหัวและใช้ซ้ำได้ 7 วัน ล้างได้จากปุ่มล้างแคช ไม่ส่งคำขอแปลอัตโนมัติ ผลกระทบข่าวยังใช้ต้นฉบับ ไม่เปลี่ยนกราฟหรือ ML
คำแปลอัตโนมัติยังไม่รับรองความถูกต้อง ตรวจตัวเลข ชื่อบริษัท เงื่อนไข และข่าวต้นฉบับเสมอ ไม่มีการแปลเนื้อข่าวเต็มหรือสรุปด้วย LLM
ทดสอบ Chromium 1280,820,390 px ด้วยข่าวและคำแปลจำลอง: consent, batch, cache reuse (in-memory), toggle, quota failure, clear, asset switch, gold/NVDA counts, no horizontal overflow, no page errors. ยังไม่ทดสอบ MyMemory จริง, persistence หลังปิดหน้า, Safari/iPad จริง หรือ deployment GitHub Pages.
