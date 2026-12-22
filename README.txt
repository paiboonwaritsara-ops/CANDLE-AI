CANDLE AI v0.2.20 BETA — Regime Strategy Comparison Lab
Base: v0.2.19 PATCH. Retain all previous project files. Extract ZIP and upload all JS and index.html to their existing locations. README optional. Do not clear storage. Back up existing Shadow and strategies separately as in earlier versions. No worker/API changes; no live trading.
Commit: feat: v0.2.20 Regime Strategy Comparison Lab
Test URL: https://paiboonwaritsara-ops.github.io/CANDLE-AI/?v=0.2.20

RC-01 Select group (asset/frame/provider/interval/horizon/threshold) and at least two saved strategies. All selected by default; select cohort before inspecting outcomes to reduce selection bias.
RC-02 Use only common Shadow IDs across selected formulas, with matching timestamp, original signal, price, evidence, warnings and classified regime. Conflicting outcomes or records block ranking. Reject inconsistent frozen weights, candidate or dates.
RC-03 Remove overlapping prediction windows chronologically before grouping, including pending windows. Score only windows resolved for every selected formula.
RC-04 Report trend and volatility separately, including unknown metadata; do not add their counts. Unknown is not ranked.
RC-05 Show accuracy, coverage, net score per 100 resolved (+1 correct/-1 incorrect/0 abstain) and delta against original signal. Rank net score; ties share rank.
RC-06 Exploratory readiness: >=30 common resolved observations and >=15 directional calls for each formula and baseline in each bucket. No rank until all meet these limits. The existing AW-v1 formula abstains when EMA is flat; flat regime cannot pass the directional call gate under that rule. Do not weaken gate or fabricate predictions.
RC-07 Flag leading formula only if score exceeds baseline; ties shown together. Descriptive only. No automatic strategy changes, approval, order execution or financial-return estimate. Selecting many subsets can create chance findings.
RC-08 Export JSON report (not a backup or import). No new persistent storage; prior formula/Shadow archive remains unchanged.

Use: กราฟ & วิเคราะห์ → เปรียบเทียบหลายสูตรตามสภาวะตลาด. Select group and formulas, then refresh. New Shadow entries need regime labels from v0.2.19 onward; keep collecting with Shadow. No extra API requests. Old records without labels remain unknown.

Actual checks: Node.js 23/23 synthetic tests: selection, grouping, intersection, readiness, rank ties, two dimensions, pending, unknown, flat abstention, overlap, conflicts, weights, future timestamps, duplicate IDs, three formulas, immutability, unequal net score and leader. node --check 13 JS; 9 UI ID references, 953 unique HTML IDs, final script order, ZIP CRC. Browser, iPad, market data and deployment not tested this delivery. Previous formulas unchanged except version tags; old regime labels still start at v0.2.19.
Next proposed: v0.2.21 Regime Strategy Candidate Advisor — show candidate based on current pre-outcome market regime, with abstention on missing/ambiguous data; no automatic promotion. Revisit flat-market AW rule in a separate prospective experiment before attempting to rank that regime. XM-01 PC acceptance December 25 remains separate.
