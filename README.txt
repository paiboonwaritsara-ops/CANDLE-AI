CANDLE AI v0.1.14 | NEWS-05 NVIDIA News Impact Engine
PATCH ONLY. Base required: v0.1.13b (including deployed candle-news Worker).
Upload index.html, news.js, nvda-news.js, README.txt to repository root; keep all other files. No Worker change, no OpenAI API, no token, no paid plan required within free service limits.
Test: https://paiboonwaritsara-ops.github.io/CANDLE-AI/?v=0.1.14
News > NVIDIA > Worker URL (existing candle-news HTTPS URL) > health test > load news. Select 24h or today (Thailand). Check the NVIDIA summary and Thai reasons; switch to gold and verify separate results. If reload cooldown appears, follow the displayed time.
Rules are conservative headline heuristics (English and limited Thai), not full article analysis, not probabilities or trading signals. Product launches alone are unclear. No live NVDA price chart yet. The gold rules, market engine, ML, calibration and Worker are unchanged.
QA: Node 24 headline cases + summary; Chromium at 1280, 820, 390 widths, mock publisher RSS, gold/NVDA switching, no page errors. No live news fetch or iPad test in this release.
