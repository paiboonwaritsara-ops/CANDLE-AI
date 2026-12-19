CANDLE AI v0.1.15a | News History & Connection Stability
Base: v0.1.15. Upload index.html, news.js, README.txt only to GitHub main. Keep all other files.
Deploy corresponding News Worker revision 15a to existing candle-news Worker. No API Key or Token.
Choose today, 24h, 3d, 7d, 30d, or latest 10 available; latest button reads existing local history. Press load to fetch.
News history stores up to 150 entries per asset, max age 30 days, browser localStorage. Empty or failed results preserve eligible history. Clear history button removes stored news, not translations. Translation cache stays unchanged (7 days).
Source timestamps are GDELT seen dates or RSS feed dates, not confirmed event times. Search ranges are requested, not guaranteed coverage; RSS archives may be shorter. No news used for price probabilities.
Tests: Chromium with inline scripts and mocked fetch/storage; Node mocked Worker requests. Live provider connection and actual Safari not verified.
Commit: fix: v0.1.15a News History & Connection Stability
