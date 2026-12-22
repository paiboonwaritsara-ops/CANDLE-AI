CANDLE AI v0.2.19 BETA — Regime-Based Strategy Intelligence
Base: v0.2.18 PATCH (retain every existing project file). Upload all files in this archive except README if desired, replacing same filenames. Do not delete previous files or browser storage. No worker/API changes. No live trading.

Commit: feat: v0.2.19 Regime-Based Strategy Intelligence
Test URL: https://paiboonwaritsara-ops.github.io/CANDLE-AI/?v=0.2.19

RI-01 Capture structured regime with a new Shadow prediction, before future outcome.
RI-02 Trend: existing EMA9/21 gap >0.1% up, <-0.1% down, otherwise flat.
RI-03 Volatility: existing ATR percentile (previous up to 100 ATR values, at least 30); >=80 high, <=20 low, else normal. Unknown if unavailable.
RI-04 Compare original and experimental predictions within same stored strategy/group/period, removing overlapping target windows before bucketing, including pending rows in cohort selection.
RI-05 Compare accuracy, coverage and SQ-v2 net score (+1 correct, -1 incorrect, 0 abstain), per 100 resolved. No money-return interpretation.
RI-06 Descriptive readiness: >=30 resolved and >=15 directional predictions per formula per bucket. Unknown never ready. Thresholds are exploratory, not significance tests. Two dimensions are separate, do not add totals together.
RI-07 Old Shadow entries without regime metadata remain readable and are counted as unknown. No retroactive labels and no new storage key. Invalid regime tags are treated as unknown. Report does not change approval or strategy selection.
RI-08 JSON export; export Shadow archive separately as before to retain labels. No import or backup migration added.

Use: กราฟ & วิเคราะห์ → ประเมินสูตรแยกตามสภาวะตลาด. Select a saved strategy. Enable Shadow for new observations or manually evaluate live signal. Wait for matching target candles; no extra API requests. Old data and pending records are retained.

Actual checks in this delivery: Node.js 22/22 (synthetic fixtures incl. capture and mocked analyzer dependencies, old data compatibility, timestamp/EMA mismatch, unknown, overlap, pending, duplicate, future outcome, weights, sample limits, score, other strategy, immutability); node --check 12 JS; 8 new UI ID references and unique HTML IDs (943), script order verified; ZIP CRC. Chromium smoke launch did not finish within test timeout; full browser, real data, iPad and deployment not tested.

Next: Regime Strategy Comparison Lab (same-market, same-period comparison across saved formulas). No automatic switching. XM-01 remains separate, PC acceptance December 25.
