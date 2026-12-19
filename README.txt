CANDLE AI v0.1.1 | Research prototype
Upload index.html, engine.js, app.js to the root of a new GitHub repository (e.g. Candle-AI). Enable Settings > Pages > Deploy from a branch > main / (root). Open the Pages URL shown by GitHub. No API or credentials needed.
Demo is synthetic, NOT live market data. CSV: time,open,high,low,close; ascending timestamp, positive OHLC, completed regularly spaced candles only. Minimum 40 rows; at least 30 matching historical outcomes required to show percentages. No real-market accuracy claimed. Past frequencies are not calibrated future probabilities. No actual orders, no investment signals. No cloud upload. CSV parsing supports basic comma/semicolon-separated fields (not arbitrary quoted delimiters). Data resets on reload.
Commit: feat: initialize CANDLE AI v0.1.1 with candle chart and historical direction analysis

CAN-02 Professional Trading Dashboard UI. PATCH: replace index.html, app.js, README.txt; keep engine.js from v0.1.0 unchanged. Dashboard uses responsive columns, historical frequency summary, functional section navigation. No new forecasting method. CAN-03 touch zoom/pan is not implemented.
Commit: feat: CAN-02 professional trading dashboard v0.1.1
