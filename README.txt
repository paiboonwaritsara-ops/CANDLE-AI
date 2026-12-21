CANDLE AI v0.2.8a Beta — Chart First Layout
Requires deployed v0.2.8. Keep all existing files; stop auto-learning and back up data before updating.
Upload index.html and beta-center.js to repository root. README is documentation only. No changes to signal-intelligence.js or any market, ML, paper trading or storage logic.
Commit: fix: v0.2.8a Chart First Layout
Test URL after deployment: https://paiboonwaritsara-ops.github.io/CANDLE-AI/?v=0.2.8a
Chart & Analysis: graph, chart controls and indicators now precede capture controls, market data bridge and recovery status. Chart title and focus button remain at top for easy access. Right analysis column unchanged. All original element IDs and script references retained except beta-center version query. Existing chart focus mode still restores controls below chart.
Tests: 8 static HTML assertions; Node syntax check for beta-center.js; 6 isolated Chromium layout checks (820x1180, 1180x820, chart focus and Escape restore). No real market, full app, iPad Safari or deployment test. Branding and other existing files must be retained. No new API calls.
