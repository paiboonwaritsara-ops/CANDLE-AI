CANDLE AI v0.1.20 | Real-Time WebSocket Streaming & Market Clock
PATCH from v0.1.19f. Upload only index.html and market-stream.js (README.txt optional project notes). Retain all existing files. No Cloudflare changes, no paid API, no API Key.

1. Open Market Live, choose BTC/ETH/SOL and timeframe, scroll below TradingView to Streaming. Start Streaming. Kraken public wss://ws.kraken.com/v2 OHLC updates on trade events; no guarantee every second. Stop when finished. Connection retry 5–60 seconds; hidden tab stops and requires manual restart.
2. Optional: before starting, check the box to refresh the original analysis chart via existing REST loader. This explicitly changes analysis selection to matching crypto and interval. First active candle and later new intervals trigger closed-only REST refresh (not ML retraining). Current open candle is preview only. No synthetic missing candles. If source changes the automatic analysis refresh is disabled. The original REST refresh remains available.
3. Market clock: Nasdaq regular session 09:30–16:00 New York; holiday/early close calendar 2026–2027. Excludes global/extended sessions, unscheduled halts. OANDA gold regular session 18:05–16:59 New York, Fri/Sat/weekend and daily break; includes special closure Dec 24 13:44 and Dec 25 2026 only, other holiday exceptions NOT guaranteed. Check broker calendar. Thai display uses Asia/Bangkok, DST conversion uses America/New_York. Crypto 24/7 according to schedule, maintenance possible. Schedule does NOT confirm feed availability. Stock/gold streaming raw feed not added; TradingView and existing XAUS remain available.
4. Test: gold/stock schedule, weekend countdown, BTC stream, open candle preview, STOP, ETH/SOL selection, reconnect, optionally closed-only refresh. Verify existing capture/OCR/news. Actual external WebSocket and iPad/Windows not verified.

Sources:
https://docs.kraken.com/api/docs/websocket-v2/ohlc/
https://www.nasdaq.com/market-activity/stock-market-holiday-schedule
https://www.oanda.com/uk-en/trading/hours-of-operation/
https://www.oanda.com/sg-en/trading/holiday-trading-hours/

Tested: Node syntax and 16 calendar/parser cases; Chromium with inlined local scripts and mocked WebSocket and REST: BTC subscription, same-candle update isolated from closed-only chart, stop, gold/stock disabled streaming, ETH subscribe, reconnect scheduling, mobile overflow check. Actual network and page deployment unverified. No change to OCR/ML/news scripts. Educational use only.
