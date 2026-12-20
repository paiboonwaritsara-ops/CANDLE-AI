CANDLE AI v0.1.22 — Daily Thai Market Intelligence
PATCH for v0.1.21 only. Upload index.html, news.js, daily-summary.js, README.txt to repository root; preserve all existing files.
Commit: feat: v0.1.22 Daily Thai Market Intelligence
Test URL: https://paiboonwaritsara-ops.github.io/CANDLE-AI/?v=0.1.22
Existing Worker: https://candle-news.paiboonwaritsara.workers.dev/
No Worker changes, paid APIs, credentials or extra news requests required.

วิธีทดสอบ: เปิดข่าวตลาดรายวัน เลือกสินทรัพย์และช่วงเวลา โหลดข่าว / รีเฟรช เลื่อนถึงสรุปข่าวตลาดภาษาไทย ตรวจจำนวนและเหตุผลของปัจจัยหนุน/กดดัน/ไม่ชัดเจน ทดลองเปลี่ยนสินทรัพย์และตัวกรองข่าว เปิดลิงก์ต้นฉบับและปฏิทินเศรษฐกิจ
สรุปใช้กฎจำแนกพาดหัวเดิม ไม่ใช่การอ่านข่าวฉบับเต็ม ไม่แปลพาดหัวอัตโนมัติ (ใช้เมนูแปลเดิมได้) ไม่ทำนายราคาหรือปรับผล ML
สรุปใช้ข้อมูลทั้งหมดในช่วงที่เลือก ไม่เปลี่ยนตามตัวกรองระดับความสำคัญ แสดงสูงสุด 3 ข่าวต่อกลุ่มและ 3 ข่าวสำคัญสูง/ปานกลาง หากเลือกย้อนหลังจะระบุช่วงชัดเจน ประวัติหรือข่าวเก่ามีคำเตือน คริปโตยังไม่มีตัวจำแนกทิศทางเฉพาะจึงแสดงไม่ชัดเจน
ปฏิทินอ้างอิงตารางเดิม v0.1.21 ไม่อัปเดตอัตโนมัติ
QA: Node syntax, Chromium inline local scripts + mock storage and headlines; switching assets, filters, empty state, clear history, economic calendar, 390/820/1440 px. Real news providers, deployment, iPad and Windows not verified here.
Rollback: restore index.html and news.js from v0.1.21; daily-summary.js then unused.
