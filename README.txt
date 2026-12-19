CANDLE AI v0.1.19 | RT-01–08 Real-Time Trading Dashboard
ฐาน v0.1.18 ที่ตรวจรับแล้ว
อัปโหลด index.html, live-chart.js, live-widget.html, README.txt ทับ/เพิ่มใน root ของ GitHub repo เดิม ห้ามลบไฟล์อื่น
ไม่ต้องแก้ Cloudflare หรือใช้ API Key
เปิด https://paiboonwaritsara-ops.github.io/CANDLE-AI/?v=0.1.19
เมนู กราฟตลาด Live > เลือกสินทรัพย์/กรอบเวลา > โหลดกราฟตลาด
กราฟ TradingView ใช้ดูราคาเท่านั้น ไม่ดึง OHLCV จาก widget ไม่เปลี่ยนผล ML หรือข่าว
มี 12 สินทรัพย์ 7 กรอบเวลา เลือกค่าในหน้าแอปจะโหลด widget ใหม่เมื่อเปิดอยู่ ปุ่มไปกราฟวิเคราะห์ใช้ได้กับทองคำและคริปโตเท่านั้น (กรอบทองเกิน 1H ยังไม่รองรับ) ต้องกดโหลดข้อมูลตลาดจริงแยก
ปุ่มข่าวเลือกสินทรัพย์ แต่ไม่เรียกข่าวอัตโนมัติ
ปุ่มขยายเป็นพื้นที่เต็มหน้าต่างเว็บ ไม่ใช่ระบบ fullscreen OS
แหล่ง TradingView: https://www.tradingview.com/widget-docs/tutorials/iframe/build-page/widget-integration/
กราฟภายนอกอาจมีข้อมูลล่าช้า ตลาดปิด หรือถูกจำกัด เบราว์เซอร์อาจบล็อก iframe ที่แยก sandbox; ใช้ลิงก์เปิด TradingView แยกเป็นทางเลือก
ยังไม่ได้เพิ่ม WebSocket ดิบ (แผน v0.1.20) และไม่มีข้อมูล OHLCV หุ้นสำหรับ ML
