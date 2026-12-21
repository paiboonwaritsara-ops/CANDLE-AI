CANDLE AI | แท่งเทียน v0.2.1 BETA
DB-01–08 | Extended Experience Database – stage 1 (non-destructive archive)
Base: v0.2.0a BETA. Upload all four changed files to repository root; preserve other files.
Commit: feat: v0.2.1 IndexedDB Experience Archive
Test: https://paiboonwaritsara-ops.github.io/CANDLE-AI/?v=0.2.1

ก่อนอัปเดต: สำรอง JSON ทั้งระบบเดิม และหยุดเรียนรู้อัตโนมัติ หากยังไม่ได้ลง v0.2.0a ให้ลงแพตช์นั้นก่อน
คลังประสบการณ์ ML > คลังประสบการณ์ระยะยาว: กดคัดลอกผลที่ตรวจแล้ว หรือเปิดคัดลอกอัตโนมัติขณะเปิดเว็บ
IndexedDB แยกจาก LocalStorage เดิม เก็บสูงสุด 20,000 รายการตามเพดานซอฟต์แวร์ (ไม่รับรองพื้นที่อุปกรณ์) ไม่ลบหรือย้ายทับต้นฉบับ
รายการรอผลยังอยู่คลังเดิม รายการซ้ำ/ขัดแย้งไม่เขียนทับ ข้อมูลนำเข้ามีป้าย imported
สำรอง/นำเข้า JSON ของคลังระยะยาวแยกจาก complete backup (สูงสุด 32 MiB; ไม่เข้ารหัส)
การฝึก สถิติ และสะสมอัตโนมัติยังอ้างอิงคลังเดิม 500 รายการทั้งสองคลัง เมื่อเต็มจะหยุดตามเดิม ห้ามล้างเพื่อให้เดินต่อจนกว่าจะสำรองและตรวจสอบข้อมูล
ไม่มีการเปลี่ยนสูตร ML หรือเรียก API ใหม่
ตรวจสอบก่อนเปิดใช้งานต่อ: เปิดฐานข้อมูลได้ คัดลอกและกรองตลาดได้ สำรอง JSON ได้ เปิดใหม่แล้วข้อมูลอยู่ นำเข้าซ้ำไม่เพิ่ม คลังเดิมไม่เปลี่ยน
ทดสอบ: Node syntax; Chromium + API, LocalStorage และ IndexedDB adapter จำลอง: capture, insert, duplicate, conflict, filter, export/import, pending protection, UI widths 1440/820/390, no-IDB fallback. No runtime error in tested cases.
ข้อจำกัด: browser navigation ถูกบล็อก จึงยังไม่ทดสอบ IndexedDB จริง การคงข้อมูลข้าม reload, quota, transaction rollback, concurrency หรือจำนวน 20,000 รายการจริง; ต้องตรวจบน iPad/PC ก่อนเชื่อถือเป็นคลังสำรองหลัก
ขั้นถัดไป: v0.2.1a เชื่อมคลังสะสมและฝึกกับ IndexedDB ทีละส่วน พร้อมแผนย้าย journal 500 รายการ ก่อน v0.2.2 Walk-Forward Testing
รายการตรวจรับทองคำจริง 10 ข้อยังรอตรวจ ไม่สรุปความแม่นยำจากตลาดจำลอง
