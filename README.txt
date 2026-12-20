CANDLE AI | v0.1.37 — Unified Intelligence Dashboard
Commit: feat: v0.1.37 Unified Intelligence Dashboard
Requires complete v0.1.36 (all previous files already deployed).
Upload exactly these files to the repository root: index.html, unified-dashboard.css, unified-dashboard.js, README.txt.
Test: https://paiboonwaritsara-ops.github.io/CANDLE-AI/?v=0.1.37

DASH-01–08: additive home dashboard, four supported market selectors, supported timeframes, 60 closed candles with EMA 9/21, nearest pivot levels if available, ATR, ML probabilities, auto-learning status, selected asset news and economic calendar, local experience stats, manual forward evaluation ranking. Existing screens stay in place. No clinic branding. No new API/key, no new persistent storage or model changes.

Use: choose market/timeframe and press load; then train ML when ready. If auto-learning is running, stop it before loading/training from Home. Home selection does not switch the running collector. Start/stop and change collector settings in its control center. The home chart is a summary, not the full interactive chart. Stock raw data still unavailable; use Live Chart for viewing.

Safety: mismatched/demo/CSV data excluded; old market candles may display with historical label, ML hidden if stale/blocked. Accuracy excludes ties and unverified/imported records; samples can overlap. Ranking requires >=20 non-overlapping new eligible samples after saved model dates and same group; log loss is primary. No change to production model. News fetched only by explicit action using existing news loader. Market status is schedule, not confirmation of feed.

Testing: Node 15 rule checks; Chromium inlined page with mocked storage/API, actual existing training and forward evaluation code, synthetic 21-record ranking fixture, market/timeframe switching, demo rejection, active lock, news routing and 3 viewport sizes. No actual live endpoint/iPad/Windows test. GOLD-TEST-01–10 remain pending; do not count as passed.
