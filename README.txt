CANDLE AI v0.2.9 BETA — Signal Performance Tracker
Base: v0.2.8a (accepted by user). Upload index.html, beta-center.js,
signal-intelligence.js, signal-tracker.js to the existing repository root.
Keep all previous files and browser storage. README is optional to upload.

วิธีใช้: กราฟ & วิเคราะห์ → โหลดตลาดจริง → ประเมินหลักฐานล่าสุด
→ ติดตามผลวิเคราะห์จริง (อยู่ถัดจากกล่องรวมหลักฐาน) → ตรวจผลจากกราฟปัจจุบัน
บันทึกครั้งแรกต่อสินทรัพย์/กรอบ/ผู้ให้บริการ/แท่งปิด/เป้าหมาย/เกณฑ์
เมื่อกดประเมินขณะที่แท่งยังไม่ถึงแท่งถัดไป; Demo/CSV ไม่ถูกบันทึก
ตรวจผลเมื่อมีแท่งปิดตรงเวลาและต่อเนื่องครบ โดยราคาเริ่มต้องตรงเดิม
งดสรุปไม่ถูกนับเป็นทายถูกหรือผิด; แสดง coverage และตัวอย่างไม่ซ้อน
ตรวจอัตโนมัติทุก 15 วินาทีขณะเปิดหน้า โดยไม่เรียก API เพิ่ม
คลัง LocalStorage แยก 2,000 รายการ; เต็มแล้วหยุดเพิ่ม ไม่ลบรายการเดิม
ส่งออก JSON แยกก่อนล้างข้อมูลเว็บ; ยังไม่รวมใน Complete Backup และยังไม่มี import
ใช้แท็บเดียวเพื่อหลีกเลี่ยงการเขียนพร้อมกัน; ไม่เปลี่ยนโมเดลหรือบัญชีจำลอง
ข้อจำกัด: ไม่มีการดึงย้อนหลังเพิ่มเพื่อเติมช่องว่าง; ขาดแท่งจะคงรอผล
ผลสถิติจากครั้งที่ผู้ใช้กดประเมิน ไม่ใช่ backtest หรือผลกำไรจริง
ทดสอบ Node 20/20, UI ID 10/10, syntax passed. Chromium navigation
blocked by environment; not verified in actual browser, iPad, live market.
Commit: feat: v0.2.9 Signal Performance Tracker
