CANDLE AI v0.1.40 | Market Intelligence Summary (SUM-01–08)
PATCH ONLY. Requires complete v0.1.39 installed.
Upload index.html, unified-dashboard.css, unified-dashboard.js, market-summary.js, README.txt to the existing CANDLE-AI repository. Do not delete the other files.
Commit: feat: v0.1.40 Market Intelligence Summary
Test: https://paiboonwaritsara-ops.github.io/CANDLE-AI/?v=0.1.40

หน้าแรก: เลือกตลาดและกรอบเวลา โหลดกราฟจริง ฝึก ML เมื่อข้อมูลพร้อม แล้วเลื่อนลงมาที่สรุปตลาดภาษาไทย (SUM-01–08)
รายงานอ่านผลแท่งปิด, EMA/RSI, สถิติย้อนหลัง, softmax ML, ข่าวรอบล่าสุด และ ATR 14 / ราคา พร้อมปฏิทินเศรษฐกิจที่มีอยู่ โดยไม่เรียก API เพิ่มและไม่เปลี่ยนโมเดลหลัก
ข่าวต้องตรงตลาด รอบโหลดไม่เกิน 15 นาที พาดหัวตามเวลาแหล่งข่าวไม่เกิน 24 ชั่วโมงและเข้ากฎความเกี่ยวข้อง ไม่ใช้ข่าวจากประวัติ. พาดหัวไม่ใช่หลักฐานยืนยันทิศทางราคา. คริปโตยังไม่มีกฎประเมินผลกระทบเฉพาะ.
กราฟต้องตรงตลาด/แหล่ง/กรอบเวลา และผ่านเงื่อนไขความสดจาก Dashboard. พักผล ML และอินดิเคเตอร์เมื่อข้อมูลไม่พร้อม. ไม่รวมเปอร์เซ็นต์หลายวิธี. ATR เป็นความผันผวน ไม่ใช่คะแนนความเสี่ยงรวม.
กดคัดลอกรายงาน หรือเปิดข้อความรายงานเพื่อคัดลอกด้วยตนเองหากเบราว์เซอร์ไม่อนุญาต. ไม่มีการแก้ไขข้อมูลต้นฉบับหรือเรียก API เพิ่ม. ใช้เพื่อการศึกษา ไม่ใช่คำแนะนำซื้อขาย.

QA: Node 17/17 cases; Chromium via inlined local files, mocked API/news/storage and clipboard. Gold/BTC, market and timeframe isolation, report copy/fallback, chart view independence, demo rejection, 1440/820/390 widths, zero page errors. Actual iPad/PC, clipboard permissions, real market/news not verified here. Existing deferred gold tests and PC/migration remain open.
