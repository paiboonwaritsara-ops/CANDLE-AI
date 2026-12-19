CANDLE AI v0.1.6 — CAN-07 Live Market Data Integration
PATCH ONLY: ต้องมี v0.1.5 ที่ผ่านตรวจรับก่อน
อัปโหลดทับ index.html, app.js, README.txt และเพิ่ม market.js ที่ root ของ CANDLE-AI; เก็บ engine.js, patterns.js, indicators.js, levels.js เดิมไว้
Commit: feat: CAN-07 Live Market Data Integration v0.1.6
Test: https://paiboonwaritsara-ops.github.io/CANDLE-AI/?v=0.1.6
เปิดแอป > ข้อมูลตลาดจริง > เชื่อมต่อ / รีเฟรช; ต้องมีอินเทอร์เน็ต; ไม่ใช้ API Key. Kraken Spot BTC/USD (XBTUSD), 15 นาที; ตัดแท่งสุดท้ายที่ยังไม่ปิด; รับสูงสุด 720 แท่งปิด; ไม่เติมข้อมูลขาดเอง. แสดงเวลาโหลดและเวลาปิดแท่งล่าสุด. ถ้าอายุแท่งปิดล่าสุดมากกว่า 30 นาทีจะแจ้งข้อมูลล่าช้า. รีเฟรช 60 วินาทีเมื่อเปิดตัวเลือกและหน้าเว็บอยู่เบื้องหน้า; หยุดได้; เมื่อผิดพลาดเก็บข้อมูลชุดเดิมพร้อมป้ายสถานะ. ไม่มี streaming, ไม่มีการซื้อขาย, ไม่มี XAU/USD live ในรุ่นนี้. เลือกสินทรัพย์และกรอบเวลารุ่นถัดไป.
API: https://docs.kraken.com/api-reference/market-data/get-ohlc-data
QA: Node parser tests (9 scenarios), Chromium 4 viewport sizes with mocked fetch, regression demo 44.6%; ไม่ได้เชื่อม Kraken จริงเพราะ DNS ภายนอกไม่ทำงานในเครื่องทดสอบ; ยังไม่ได้ตรวจ CORS / Safari / GitHub Pages จริง. ภาพหน้าจอเป็นโหมดจำลอง ไม่ใช่ราคาจริง. เปอร์เซ็นต์เป็นความถี่ย้อนหลัง ไม่ใช่ผลคาดการณ์ที่สอบเทียบแล้ว.
