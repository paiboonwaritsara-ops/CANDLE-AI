CANDLE AI v0.1.39 | Advanced Chart Tools
PATCH for v0.1.38 (all previous patches required).
Upload these five files to existing repository root:
 index.html
 unified-dashboard.css
 interactive-chart.js
 chart-tools.js
 README.txt
Commit: feat: v0.1.39 Advanced Chart Tools
Test: https://paiboonwaritsara-ops.github.io/CANDLE-AI/?v=0.1.39
No Cloudflare or API changes.

TOOL-01–08: on the home chart choose trend (two taps), horizontal price,
manual support, manual resistance (one tap), or measure (two taps). Price is
read from the selected vertical position, time snaps to the selected candle.
Measure displays signed USD and percent change from first to second point.
Saving returns to navigation mode. Select a saved item, choose edit to redraw
its points, or delete to remove only that item. Cancel leaves existing data
unchanged. Toggle manual overlays independently of calculated EMA and levels.
Manual drawing does not alter market prices, features, ML, or model records.

Stored locally in candle.chart.tools.v1, up to 100 items total, grouped by
pair/provider/frame. Annotations cannot be transferred using the existing
complete-backup export in this release. Two-point drawings require both
anchor timestamps to remain in loaded history; if not, the item remains in
the list but is not rendered. Lines are clipped to the visible plot and do not
change price scale. Drawing mode suspends navigation gestures; cancel or finish
to resume. Stored coordinates are not trading signals or orders.

Tests: Node chart-tool rules 18/18, prior viewport rules 15/15; Chromium mock
API/localStorage: load gold, train ML, pan/zoom, all 5 types, edit, hide,
cancel, reject drag as tap, scope isolation, delete, unchanged analysis
snapshot, simulated tablet tap, corrupt storage preserved and recovery,
1440/820/390 layout checks, no uncaught page errors. Actual iPad and PC drawing,
real storage persistence across reload, and live market not yet verified.
Screenshots use synthetic API data. v0.1.38 iPad accepted; PC pending.
GOLD-TEST-01–10 remain pending until real-market tests.
