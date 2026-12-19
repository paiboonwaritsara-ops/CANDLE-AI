CANDLE AI v0.1.19d | Desktop & iPad Native Paste Fix
Base: v0.1.19c with all previous patches installed.
Upload index.html, chart-capture.js and README.txt to GitHub main. Do not delete old files. Cloudflare unchanged.
Commit: fix: v0.1.19d Native Paste & Desktop Capture Compatibility
Test: https://paiboonwaritsara-ops.github.io/CANDLE-AI/?v=0.1.19d

Windows: Open Live Chart, press Win+Shift+S, select chart, then open capture panel and press Ctrl+V. Alternatively drag a PNG/JPEG/WebP into the drop area or choose a file.
iPad: Copy image/link in TradingView if available. Open capture panel, tap and hold text area, choose Paste. If text appears, press Import link. If clipboard is unavailable, take an iPad screenshot and select the image.
The capture panel shows its own script version and clipboard MIME type (not the contents). Clipboard read is optional. No automatic file picker. Link import accepts only supported public TradingView snapshot formats. Image hosting may block requests; use screenshot as fallback. No AI calls; image only, no change to OHLCV or forecasts. Local history does not sync across devices.
Testing: Chromium loaded HTML/scripts directly due to navigation restriction; simulated native paste/drag events, mocked TradingView image, mock storage. Eight functional cases passed, responsive widths 1440/820/390/320 inspected for capture panel overflow, no page errors. Actual iPad Safari and Windows clipboard, live TradingView, deployed site not verified.
