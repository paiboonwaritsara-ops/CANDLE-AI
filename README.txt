CANDLE AI v0.1.7 | CAN-08 Multi-Asset & Timeframe Selection
PATCH ONLY: ต้องมี v0.1.6 ที่ผ่านตรวจรับก่อน
อัปโหลด index.html, app.js, market.js, README.txt ทับไฟล์เดิมที่ root ของ CANDLE-AI; เก็บ engine.js, patterns.js, indicators.js, levels.js เดิมไว้
Commit: feat: CAN-08 Multi-Asset & Timeframe Selection v0.1.7
Test: https://paiboonwaritsara-ops.github.io/CANDLE-AI/?v=0.1.7
เลือก BTC/USD, ETH/USD หรือ SOL/USD และกรอบ 1m, 5m, 15m, 30m, 1H, 4H, 1D แล้วกดเชื่อมต่อ / รีเฟรช; ไม่ใช้ API Key; Kraken Spot; สูงสุด 720 รายการรวมแท่งที่ยังไม่ปิด จึงได้สูงสุด 719 แท่งปิด. ไม่เติมแท่งขาดเอง. เมื่อเปลี่ยนตัวเลือกจะหยุดรีเฟรชและยกเลิกคำขอเดิม; เก็บกราฟชุดก่อนพร้อมชื่อคู่ราคาและกรอบเวลาเดิมจนกว่าชุดใหม่โหลดสำเร็จ. ระยะคาดการณ์และอายุข้อมูลใช้กรอบเวลาของข้อมูลที่แสดงจริง. Volume แสดงหน่วยของสินทรัพย์ฐาน. เปิดรีเฟรช 60 วินาทีใหม่เมื่อต้องการ. ไม่มีการซื้อขาย. ทองคำ/Forex ยังไม่เชื่อม API; นำเข้าผ่าน CSV ได้โดยไม่รับรองแหล่งข้อมูล.
API: https://docs.kraken.com/api-reference/market-data/get-ohlc-data
แหล่งที่พิจารณาสำหรับทองคำ/Forex: https://twelvedata.com/forex และ https://twelvedata.com/commodities ต้องตรวจสิทธิ์แผนและ API Key ก่อนนำมาใช้; ไม่ฝัง key ใน GitHub Pages.
QA: Node syntax; Chromium mocked API 21 asset/timeframe combinations, HTTP 429 retention, stale response after switching, viewport reset, 4 viewport widths, demo regression 44.6% (33/74), no page errors. DNS ภายนอกใช้งานไม่ได้ จึงยังไม่ได้ทดสอบ Kraken จริง / CORS / Safari / GitHub Pages. ภาพหน้าจอใช้ข้อมูลจำลอง. ความถี่ย้อนหลังไม่ใช่ความน่าจะเป็นที่ผ่านการสอบเทียบ.
