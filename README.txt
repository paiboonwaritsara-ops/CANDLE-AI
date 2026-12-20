CANDLE AI v0.1.21 — ECO-01–08 Economic Calendar Intelligence
ฐาน v0.1.20 ที่ผู้ใช้ตรวจรับแล้ว
อัปโหลด index.html, economic-calendar.js, README.txt ทับที่ root ของ GitHub CANDLE-AI โดยไม่ลบไฟล์อื่น
Commit: feat: v0.1.21 Economic Calendar Intelligence
ทดสอบ: https://paiboonwaritsara-ops.github.io/CANDLE-AI/?v=0.1.21
ไม่ต้องแก้ Cloudflare ไม่ใช้ API Key เพิ่ม

เพิ่มกำหนดการ 33 รายการ: CPI 12, Employment Situation/NFP 12, FOMC decision 7, FOMC strategy 1 (26–27 ต.ค. 2027 ไม่ใช่มติ), FOMC minutes 1 (30 ธ.ค. 2026 ET)
ตรวจแหล่ง 20 ธ.ค. 2026. ตารางเป็น snapshot ไม่อัปเดตอัตโนมัติ. FOMC 14:00 ET เป็นเวลาประกาศปกติที่คาดไว้. วันและเวลาอาจเปลี่ยน โปรดตรวจต้นทางก่อนใช้งาน. ไม่มีตัวเลข actual/forecast และไม่ยืนยันผลประกาศ. ไม่เปลี่ยนเปอร์เซ็นต์ ML หรือกราฟ.
แหล่ง:
https://www.federalreserve.gov/monetarypolicy/fomccalendars.htm
https://www.federalreserve.gov/newsevents/pressreleases/monetary20261112a.htm
https://www.federalreserve.gov/newsevents/2026-december.htm
https://www.federalreserve.gov/monetarypolicy/fomccalendars.htm (เวลา 14:00 ET ตามกำหนดปกติ; ดูประกาศรายครั้ง)
https://www.bls.gov/schedule/news_release/cpi.htm
https://www.bls.gov/schedule/news_release/empsit.htm

ทดสอบ: Node syntax และ 12 assertions ผ่าน. Chromium inline scripts (HTTP localhost ถูกจำกัด) ทดสอบตัวกรอง 7/30 วัน/ทั้งหมด, เปิดกลับกราฟทองคำ, แสดงกำหนดการถัดไป และความกว้าง 390/820/1440 ผ่าน; ไม่มี pageerror ในชุดทดสอบ. รูปตัวอย่างใช้เวลาอ้างอิง 20 ธ.ค. 2026 10:00 ICT. ยังไม่ได้ทดสอบ Safari/Windows จริง, การ deploy, การเชื่อมต่อภายนอก.
