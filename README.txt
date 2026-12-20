CANDLE AI v0.1.30c — Probability Lab Stability Fix
PATCH สำหรับ v0.1.30b: index.html, app.js, README.txt
Commit: fix: v0.1.30c preserve ML results during refresh
ทดสอบ: https://paiboonwaritsara-ops.github.io/CANDLE-AI/?v=0.1.30c
ไม่ต้องแก้ Cloudflare หรือ API key
- รักษาผลฝึกเมื่อข้อมูลแท่งปิดทุกค่าเหมือนเดิมและตลาดตรงกัน
- ตารางไม่ถูกซ่อนระหว่างฝึก; ผลรอบก่อนมีป้ายกำกับระหว่างฝึกหรือรีเฟรช
- ถ้าข้อมูลใหม่/เปลี่ยนกรอบ/ล่าช้า/ผิดพลาด ให้แสดงขีดหรือรอผลใหม่ ไม่ส่งผลเก่าเข้าคลัง
- ไม่เปลี่ยนสูตร ML, คลังประสบการณ์หรือการตั้งค่า Auto Learning
- ต้องตรวจรับบน iPad และตลาดจริง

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

v0.1.30a — Auto Learning Assistant (AUTO-01–05)
Prerequisite: complete v0.1.30. Replace index.html, prediction-stats.js,
ml-experience.js, auto-learning.js, README.txt. No Worker/API key changes.
Choose supported market and timeframe in the original analysis settings, then
open เรียนรู้อัตโนมัติ and press start. Off by default on every page load.
The assistant reuses the existing 60-second market refresh and 1-second foreground
status check. It uses the existing ML-v0.1.10 evaluator and captures only the
latest closed, fresh, matching market bar before its prediction target.
Both existing local stores are retained; their existing settlement checks evaluate
later closed bars. No changes to adaptive/experience-trained model weights or
main-model selection. No automatic training from accumulated experiences.
Stops on user stop, settings or source changes, storage errors or full stores.
Pauses on hidden page, unavailable or stale market data. No missed-bar backfill.
Each store holds 500 entries. If either already contains a matching record,
the assistant skips the bar to avoid mismatching existing manual records.
If the second store fails after the first saves, it stops without deleting the
first entry. Counters reset each start; stored records persist.
Use only one tab; existing local stores are not transactional across tabs.
The stop button disables auto-refresh and future automatic captures; any already
started request/training can finish. Existing manual functions and automatic
settlement remain available. Training may briefly block the UI on slower devices.
Tests: Node 20 decision/key assertions; Chromium full UI with in-memory storage
and synthetic XAUS responses: save both, duplicate skip, settlement, stop,
stale/error cases, settings/source stop, panel widths 1440/820/390, 0 page errors.
No live-market, iPad, Windows or real persistence verification in this build.
For tomorrow: XAUUSD 15m, horizon 4, threshold 0.15 as an experimental setting.
100 non-overlapping resolved examples minimum for experience training; actual
requirements may be higher after filtering and class checks.


v0.1.30b / Auto Learning Control Center (requires v0.1.30a)
Files: index.html, app.js, auto-learning.js, README.txt.
Mirrored market/timeframe/horizon/threshold controls; changes stop active session.
Gold 1m–1H only; cryptocurrency 1m–1D; no new data providers.
Market session display is the existing indicative OANDA/Kraken schedule, not live exchange status.
Countdown reads the actual scheduled refresh; timer pauses when document hidden.
Elapsed time includes waiting/hidden time and freezes on stop.
Progress uses experience-train.prepare/split and identical group criteria,
counts after overlap and late-label filtering; 100 minimum, class checks also required.
No change to existing records, model weights or APIs. No background operation.
Tests: 20 previous auto-decision assertions + 11 progress assertions; Chromium synthetic XAUS UI: mirror controls, actual ML capture, duplicate protection, settlement, stop, stale/failure, group separation, 3 panel widths, no page errors. No live API or physical device test.

v0.1.31 Learning Performance Evaluation (requires v0.1.30c)
Files: index.html, learning-eval.js, README.txt. No Worker change.
Read-only evaluation of the experience model library; no retraining or promotion.
Group by pair/provider/timeframe/interval/horizon/threshold/model/feature schema.
Use only locally settled experiences whose close and saved time are strictly after
all selected models' savedAt and testEnd; sort and discard overlapping horizons.
Minimum 20 shared examples; rank by log loss, then Brier, then accuracy. Compare
candidate, matched reference and recorded historical forecasts. Ties not correct.
Show cumulative accuracy, confidence bins, high-score errors, two chronological
halves and JSON report. Repeated evaluations are not independent fresh holdouts.
Small samples and self-selected data are not proof of live performance.
Experience store remains capped at 500; retain enough room for forward examples.
Tests: Node 17 assertions; Chromium local file scripts and synthetic fixtures,
empty/invalid/insufficient stores, two-model rendering, JSON download, immutable
storage, panel widths 1440/820/390, zero page errors. No live market/device test.
