CANDLE AI v0.1.28 — ML Model Comparison & Management
Prerequisite: complete v0.1.27 already uploaded.
Upload index.html, adaptive-ml.js, model-manager.js, README.txt to the repository root. Do not delete other files.
Commit: feat: v0.1.28 ML Model Comparison & Management
Test: https://paiboonwaritsara-ops.github.io/CANDLE-AI/?v=0.1.28

Open ฝึกโมเดลใหม่, train and save a model, then open คลังโมเดล ML.
The library uses the same localStorage key as v0.1.27 (max 6 entries).
Export using the existing Adaptive ML export button. Import the adaptive-v1 JSON via the new library. File max 1 MB; schema, ordered features, weights, metrics, time ranges checked. Duplicate identity ignored. Existing records preserved; importing an over-capacity or invalid file writes nothing. Imported records are not authenticated.
Group by mode, pair, provider, frame, interval, horizon and threshold. Existing scores may originate from different datasets and are not ranked.
Retest with actual market OHLC matching the selected group. All candidates and their saved reference weights are evaluated on common samples strictly after the newest previous test end, with closed bars, at least 20 samples, continuous recent 21 bars and nonoverlapping outcome windows. Ranking by ascending Log loss then Brier. Never retrains or changes the primary model or its forecast. Imported provenance cannot be verified; results are research only. Demo and unverified CSV models can be stored but not retested in this panel.
No Cloudflare, new API key or paid AI API needed.
Tests: Node 18/18 on synthetic fixtures, Chromium inline DOM / scripts with mocked storage, import & duplicate & ranking & deletion, widths 390/820/1440, zero page errors. Direct navigation blocked by environment; real iPad/Windows and market data not verified. No performance claims about real markets.
