CANDLE AI v0.1.19a | Direct Chart Compatibility Fix
Base: v0.1.19 required. Upload index.html, live-chart.js, README.txt to repository root. Keep all other files. No Cloudflare changes or API key.
Change: direct cross-origin legacy TradingView widgetembed iframe; no nested local wrapper. This endpoint is a compatibility path, not a documented stable API contract. No access to iframe data and no price feed verification by iframe load. External TradingView link remains.
Test Gold, MSFT, NVDA, BTC; change interval; reload; expand; news; return to analysis. If blank, test external link. Provider may restrict embeds or delay market data. No OHLCV for stock predictions.
