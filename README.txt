CANDLE AI v0.1.2 | CAN-03 Interactive Candlestick Chart
PATCH: replace index.html, app.js and README.txt over v0.1.1. Keep engine.js unchanged.
- Drag right for older candles, left for newer. Pinch on the chart to zoom. Buttons and keyboard alternatives are available.
- Tap a candle to inspect its exact OHLC and time. Clear selection or reset view.
- View limits: 10–500 candles, bounded by dataset length. Reset returns to last 60 (or fewer if unavailable).
- Scroll the page outside the chart; Ctrl/Cmd + wheel zooms on desktop.
- Forecast and indicators still refer to the latest data, not selected historical candles. No changes to engine or data format.
- Synthetic data is not a market forecast; CSV provenance is unverified. No live feed or image AI yet.
