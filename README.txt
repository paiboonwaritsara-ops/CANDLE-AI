CANDLE AI v0.1.23 | Integrated Market Intelligence
PATCH for v0.1.22 only. Keep all other files.
Upload: index.html, app.js, daily-summary.js, integrated-market.js, README.txt
Commit: feat: v0.1.23 Integrated Market Intelligence
Test: https://paiboonwaritsara-ops.github.io/CANDLE-AI/?v=0.1.23
No Cloudflare changes, new credentials or paid API required.

INT-01–08
- New integrated dashboard with 12 asset choices; gold default.
- Read-only snapshots of closed candle data and existing ML; no changes to forecasting equations or training.
- Match source asset and frame; reject demo/CSV, non-OK connection, blocked/stale dataset or fetch age > 3 minutes.
- News: same selected asset, latest non-restored successful batch, fetch age <= 15 minutes, source timestamp within 24 hours, excludes older retained rows. GDELT timestamp is discovery time, not verified event time. News coverage can be partial.
- News classification uses existing headline rules; crypto impact remains unsupported. Calendar is a static schedule, not actual results.
- Flag conflicting directions; only mark alignment when EMA, historical leading class, ML leading class and one-sided news point in same directional class. No new fused probability or trading signal.
- Stocks have news and TradingView display only; no OHLCV model in this release.
- Buttons navigate to source panels; load data and train manually. Summary refresh reads locally every 3 seconds while visible. Automatic market refresh settings remain independent.

Acceptance: load gold market data and news (existing Worker), train ML, return to integrated panel, refresh summary; test stock selection, stale source, and original features. No external requests from integrated module itself.
Tests: Node 20 assertions; Chromium browser integration with mocked XAUS/GDELT responses and real local ML computation; 390/820/1440 px overflow check; no observed page errors. Live providers, iPad and Windows hardware not tested in this environment. Screenshots are test fixtures, not real market predictions.
