CANDLE AI v0.1.13 | NEWS-04 Gold News Impact Engine
Base: v0.1.12 (all prior files required).
Upload index.html, news.js, gold-news.js, README.txt to the existing GitHub repository root. Keep all other files.
Commit: feat: NEWS-04 Gold News Impact Engine v0.1.13
Test: https://paiboonwaritsara-ops.github.io/CANDLE-AI/?v=0.1.13
No Worker changes, token, or paid AI API.

Open daily market news, select gold, choose today (Thai time) or last 24h, load news. Check the three impact counts and reasons, open original news. Select NVIDIA: gold panel must disappear. Return to gold: cached news returns. The older chart and calibration remain unchanged.
Rules: FED rate changes, USD, US Treasury yields, geopolitics, central bank gold demand, inflation. Conditional, negated, conflicting and unrecognized headlines are unclear. Inflation is not given a directional sign. Counts are headlines, not independent events, probabilities or trading signals. GDELT seen time is not verified publication or event time. Headlines only, not full article; limited English/Thai rules may misclassify. No news score enters the price model.
Tested: 20 synthetic headline cases; Chromium 1280x900, 820x1180, 390x844 with mocked GDELT response, duplicate, asset switch and cache. No real GDELT, GitHub Pages or Safari test in this release. Screenshot uses synthetic headlines. No prediction performance evaluated.
