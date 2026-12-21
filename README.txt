CANDLE AI v0.2.6a BETA — Paper Trading Chart Overlay
ฐาน: v0.2.6 (ติดตั้งครบก่อน)
อัปโหลดไฟล์ index.html, interactive-chart.js, beta-center.js, paper-overlay.js และ README.txt ทับ/เพิ่มใน root เดิม ห้ามลบไฟล์อื่น ห้ามล้าง storage
Commit: feat: v0.2.6a Paper Trading Chart Overlay
https://paiboonwaritsara-ops.github.io/CANDLE-AI/?v=0.2.6a

ใช้งาน: เปิดตลาด > Paper Trading > เปิด Long จำลอง แล้วแตะ ดูจุดซื้อขายบนกราฟ เพื่อไปกราฟหน้าแรก (Dashboard) โหลดตลาด/กรอบเวลา/แหล่งราคาเดียวกันก่อนดู หากไม่เห็นแท่งเดิม ให้ย้อนกราฟ/ซูมออกเท่าที่ข้อมูลมี
BUY/EXIT ใช้เวลาเปิดแท่ง = เวลาปิดที่บัญชีบันทึก - interval; ไม่ย้ายไปแท่งใกล้ที่สุด; ราคาใช้ราคาเดิมของบัญชี ไม่ใช่ราคาใหม่จากแท่งที่อาจแก้ย้อนหลัง
ENTRY, SL, TP แสดงเฉพาะสถานะเปิดในกลุ่มตรงกัน; SL ต่ำกว่าราคาเข้า และ TP สูงกว่าราคาเข้า ตั้งเองหรือเว้นว่าง; ไม่มีคำสั่งอัตโนมัติ ไม่มีเงินจริง เส้นนอกสเกลจะระบุในข้อความ ไม่ขยายสเกลกราฟโดยอัตโนมัติ
จุดประวัติแสดงตามแท่งที่ยังมีในข้อมูล และกรอบเวลาที่เข้าซื้อจริง; บัญชีเดิม candle.paper.v1 ไม่เปลี่ยน schema; เส้นเป้าหมายเก็บแยก candle.paper.overlay.v1 เฉพาะสถานะที่ตรงกัน ไม่รวมใน JSON บัญชีเดิม ไม่มีการเรียก API เพิ่ม
ทดสอบ Node.js 23/23: offset, scope, viewport, history, target identity, pnl, validation, non-mutation. ตรวจ syntax 3 JS และ DOM IDs 20 references ไม่พบขาด. ยังไม่ยืนยันการแสดงผลเบราว์เซอร์จริง/iPad/ตลาดจริงหรือเผยแพร่ GitHub. ML Health Monitor ข้อที่รอข้อมูลยังคงรอตรวจรับ
