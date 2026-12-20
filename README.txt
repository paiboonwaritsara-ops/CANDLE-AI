CANDLE AI v0.1.24a | Smart Market Data Bridge
Base: v0.1.24 installed. Upload index.html, app.js, market-bridge.js, README.txt to repository root. Keep all other files.
Commit: feat: v0.1.24a Smart Market Data Bridge
Test: https://paiboonwaritsara-ops.github.io/CANDLE-AI/?v=0.1.24a
No Cloudflare changes, API key or paid AI API.
Live chart: select asset and interval, then click นำข้อมูลตลาดจริงมาวิเคราะห์.
Analysis chart: select market in sidebar, then click โหลดตลาดจริง + วิเคราะห์.
Gold XAUS: 1m–1H only. Kraken BTC/ETH/SOL: 1m–1D. No automatic OHLCV for stocks. TradingView is display-only, not the source for ML. The new panel shows actual loaded dataset, source and last closed candle time.
Auto-training is optional and starts only after matching market data is received and not blocked by freshness/status checks. Training can still reject insufficient data. Auto-refresh is paused during bridge load. A failed request preserves previous data and clearly reports failure. Stale historical data may be displayed but does not trigger auto-training. Demo button explicitly switches to synthetic data.
Testing: Chromium with inline local scripts and mock API responses, 12/12 checks (including three screen sizes); JavaScript syntax checked. No live API or iPad/Windows device verification. Local HTTP blocked by environment; no deployment performed. No new stock API integrated; Twelve Data free plan requires account/key and has data license/coverage constraints.
