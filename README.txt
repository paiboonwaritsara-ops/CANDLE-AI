CANDLE AI v0.1.13b | Publisher RSS Recovery & Rate Limit Backoff
GitHub: upload index.html, news.js, README.txt on top of 0.1.13a.
Cloudflare: replace code of candle-news with worker.txt from separate Worker ZIP, Deploy. No secrets or paid AI. Do not modify candle-ai-vision.
Worker URL unchanged. Test connection, then load news. Existing price analysis untouched.
Publisher RSS is a fallback after GDELT and Google News. Gold: Fed monetary, BLS, CNBC; NVDA: NVIDIA Newsroom, CNBC; crypto: CoinDesk. Headlines only, not complete coverage. Time from feed, not verified event time. Respect provider terms and limits; intended for personal use. No news is not evidence of no market events.
429/503 backoff at least 5 minutes per provider per Cloudflare cache location; all-failure UI cooldown 5 minutes. Cache availability is best effort; not global.
