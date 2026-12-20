CANDLE AI v0.1.38 | Interactive Dashboard
PATCH for v0.1.37 (all earlier patches required).

Upload exactly these files to the root of the existing CANDLE-AI GitHub repo:
 index.html
 unified-dashboard.css
 unified-dashboard.js
 interactive-chart.js
 README.txt
Commit: feat: v0.1.38 Interactive Dashboard
Test: https://paiboonwaritsara-ops.github.io/CANDLE-AI/?v=0.1.38
No Cloudflare / API key / storage migration needed.

INT-01–08: Home chart viewport 15–180 visible closed candles (or all if fewer);
all loaded candles (max 719) accessible via panning; anchored historical viewport
on refresh; latest and reset controls; crosshair snaps to selected candle close;
OHLC in USD with candle opening timestamp in Bangkok; tap/click pins, clear unpins;
EMA9, EMA21, current support/resistance toggles; expandable in-page focus;
pointer drag, pinch, focused-wheel zoom, focused keyboard arrows/+/-/Home/End/F/Esc.
Touch gestures apply to chart surface only; scroll page outside chart.
Indicator history uses full loaded data, not just viewport. Display only; no ML,
market provider, model, journal, alert, or backup data changes. Current support/
resistance and ML always refer to latest loaded analysis, not selected historical bar.
Market/frame change resets viewport and pin. Panning cannot fetch older history.

Tests: Node viewport 15/15 + existing unified-dashboard guard tests 15/15.
Chromium in-page mock API/storage test: load gold, train ML, pan/zoom, pointer hover,
pin/clear OHLC, refresh retention, EMA toggles, mouse drag, keyboard, wheel,
focus/Esc, unchanged original analysis snapshot, CDP simulated two-finger pinch,
frame reset, no overflow at 1440/820/390px, no uncaught page errors.
Actual iPad/Windows gestures, live gold feed, long running performance not verified.
No claim of market prediction accuracy. All UI screenshots use synthetic API data.
Keep GOLD-TEST-01–10 pending until tested with real data; do not count them passed.
