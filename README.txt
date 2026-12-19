CANDLE AI v0.1.19c | Smart Snapshot Link Import
Base: v0.1.19b (must already be installed).
Upload only index.html, chart-capture.js, README.txt. No Worker updates.
TradingView: take snapshot, copy image or snapshot link, press รับภาพกราฟเพื่อวิเคราะห์. If clipboard permission fails, paste manually into the textarea; import automatically or press นำเข้าลิงก์ที่วาง.
Supports public https://www.tradingview.com/x/XXXXXXXX/ and https://s3.tradingview.com/snapshots/x/XXXXXXXX.png (known URL format, not guaranteed API). Only these allowlisted snapshot routes; no arbitrary proxy.
Remote images may be displayed without CORS permission to read pixels. Saving attempts a CORS download; if blocked, open original and import a screenshot/file. No external image sent to an AI service. Remote images are not saved as local files unless downloaded successfully.
Symbol/timeframe are selected context, not extracted from image. Image receipt time is not capture time. No new analysis from image; existing OHLCV/ML/news unchanged. Actual TradingView and iPad clipboard require acceptance.
Commit: fix: v0.1.19c Smart Snapshot Link Import
