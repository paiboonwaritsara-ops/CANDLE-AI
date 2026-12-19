CANDLE AI v0.1.13a | News Connection Recovery
Base: v0.1.13, retain all existing files. Upload index.html, news.js, README.txt to repository root.
Commit: fix: v0.1.13a News Connection Recovery & RSS Fallback
Test: https://paiboonwaritsara-ops.github.io/CANDLE-AI/?v=0.1.13a

Direct GDELT remains available with Worker URL blank. For recurring Load failed, deploy the separate candle-news Worker using the Cloudflare ZIP. Do not overwrite candle-ai-vision. Use Free plan only. No variables, API key, or token required. Copy actual Worker URL into the news panel and test connection, then load news. Refresh cooldown is 60 seconds. Worker caches successful responses for five minutes where Cache API works. Worker URL is not saved; re-enter after page reload.
Worker tries GDELT then Google News RSS when GDELT fails or returns empty articles. RSS links may redirect via Google News; timestamps are from RSS, not verified event times. Both providers may fail or change, RSS is not a guaranteed official API. Manual Google News search and existing official source links remain available. No invented news, no forecast changes, no paid AI API.
Tests: Node mock health, origin, allowlist, GDELT, RSS fallback, combined failure; Chromium mock direct success/failure, RSS headline classification, asset switching, 1280/820/390 width, no page errors in RSS test. Live external fetch, Cloudflare deployment and iPad Safari not verified. CORS origin filtering is not authentication; monitor Worker usage and keep it on Free plan.
