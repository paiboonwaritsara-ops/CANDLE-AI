CANDLE AI v0.1.11 | CAN-12 Probability Calibration & Accuracy Validation
PATCH จาก v0.1.10: index.html, app.js, calibration.js, README.txt
อัปโหลดทับใน root ของ GitHub repository; เก็บ engine.js, indicators.js, patterns.js, levels.js, market.js, ml.js, vision.js เดิมไว้
Commit: feat: CAN-12 Probability Calibration & Accuracy Validation v0.1.11
Test: https://paiboonwaritsara-ops.github.io/CANDLE-AI/?v=0.1.11
ใช้เมนูสอบเทียบ แล้วกดเริ่มสอบเทียบและทดสอบ; ปิด auto refresh ระหว่างทดลอง
โมเดลฝึก 60% สอบเทียบ temperature 20% ทดสอบ 20%; ไม่ใช้ชุดทดสอบเลือก temperature; ไม่ใช้ช่วงผลลัพธ์ข้ามขอบเขต; ข้ามช่วงเวลาขาด; จำกัด 5000 แท่ง
เกณฑ์ฝึก 60 ตัวอย่างและแต่ละทิศ >=5, สอบเทียบ 20 และแต่ละทิศ >=3, ทดสอบ 20; ช่วง confidence ที่ n<10 มีป้ายเตือน; ECE แบบ top-label 5 bins
ผลทดสอบย้อนหลังไม่รับประกันอนาคต; ผลสอบเทียบแยกจาก CAN-11 ไม่เปลี่ยนผลหลัก; ไม่ส่งคำสั่งซื้อขาย; ไม่เรียก OpenAI API
NEWS SERIES ถัดไป v0.1.12 NEWS-01–03 หน้าข่าวรายวัน แหล่งข่าวฟรี คัดตามสินทรัพย์ (ทองคำก่อน, NVIDIA ข่าวแยก); ยังไม่ได้พัฒนาในรุ่นนี้
