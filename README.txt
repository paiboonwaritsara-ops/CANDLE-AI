CANDLE AI v0.1.30 — Experience-Based Machine Learning
PATCH สำหรับ v0.1.29 เท่านั้น: index.html, experience-train.js, README.txt
อัปโหลดทับ index.html และเพิ่ม experience-train.js ที่ root ของ repo; อย่าลบไฟล์เดิม
Commit: feat: v0.1.30 Experience-Based Machine Learning
ทดสอบ: https://paiboonwaritsara-ops.github.io/CANDLE-AI/?v=0.1.30
ไม่ต้องแก้ Worker หรือ API key

วิธีใช้: บันทึกประสบการณ์จากตลาดจริงตามเดิม ตรวจผลแท่งปิดหลังถึงเป้าหมาย
เปิดเมนู เรียนรู้จากประสบการณ์ เลือกกลุ่มเดียวกัน กดตรวจความพร้อม แล้วฝึกเมื่อเปิดปุ่มได้
ต้องมีตัวอย่างฝึก >=60, ตรวจสอบ >=20, ทดสอบ >=20 และแต่ละทิศในชุดฝึก >=5
แบ่งตามเวลา 60/20/20 ก่อนคัดข้อมูลที่ตรวจผลล่าช้า ตัดช่วงเป้าหมายทับซ้อนก่อนแบ่ง
ใช้เฉพาะรายการ origin=local ที่มีผลตรวจสอบแล้ว ผ่าน schema เดิม; ไม่ใช่การรับรองที่มาจากบุคคลภายนอก
ไม่ใช้ข้อมูลจำลองหรือไฟล์นำเข้าในการฝึกจริง; ไม่เติมตัวอย่างปลอมเมื่อข้อมูลไม่พอ
ทดลอง multinomial logistic regression 3 ค่า lambda และ reference lambda .025 ฝึกจากชุดเดียวกัน
เลือกจาก validation log loss เท่านั้น; ประเมิน Accuracy / multiclass Brier / Log loss บน test เดียวกัน
ผลคำทำนายเดิมที่บันทึกเป็น comparator เพิ่มเติม ไม่ใช่โมเดลที่ฝึกด้วยชุดเดียวกัน; เสมอนับว่าไม่ถูกในตารางเปรียบเทียบ
เก็บโมเดลแยก key candle.ml.experience.models.v1 สูงสุด 6 ชุด; ส่งออก JSON; ยังนำเข้ากลับไม่ได้
ไม่แตะโมเดลหลัก/สถิติ/คลังประสบการณ์เดิม ใช้แท็บเดียวและสำรองข้อมูลเป็นระยะ
การทดสอบซ้ำบน test เดิมไม่ใช่การยืนยันอิสระ; การเลือกบันทึกตัวอย่างเองอาจมี selection bias
ผลย้อนหลังไม่รับประกันทำนายตลาดจริงหรือกำไร; ยังไม่ทำ retraining อัตโนมัติ

QA: Node 18 assertions (valid schema, imported/pending exclusion, duplicate/malformed rejection, group, split, overlap, late labels, class minimum, fit, metrics, test feature/label change leaves weights unchanged, recorded baseline, no mutation).
Chromium 1440/820/390: โหลด HTML และ JS ภายในเครื่องพร้อม storage shim และ fixture 150 records; ทดสอบฝึก/ตาราง/บันทึก/กันซ้ำ/ดาวน์โหลด JSON/กล่องล้น. 0 page errors.
สภาพแวดล้อมบล็อก navigation; ไม่ได้ทดสอบตลาดจริงหรือ storage จริงบน iPad/Windows. ภาพหน้าจอใช้ข้อมูลประดิษฐ์สำหรับทดสอบเท่านั้น
