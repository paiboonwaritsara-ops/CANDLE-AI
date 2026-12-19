CANDLE AI v0.1.3 | CAN-04 Candlestick Pattern Recognition Engine
PATCH: index.html, app.js, patterns.js (new), README.txt
Requires working v0.1.2. Keep engine.js unchanged. Upload all four files to the same GitHub Pages directory.
Nine rule-based patterns, chart markers, selected candle details, visible-window list (latest 8 matches), and Thai explanations. Patterns use closed OHLC candles, previous 4 closes for trend context (except Doji), and no future candles. Morning/Evening Star do not require price gaps. Multiple patterns may share an ending candle. Markers are thinned when zoomed out. No matches is valid. Pattern detection does not alter the existing historical frequency engine.
Tested: 9 positive fixtures, zero range/wrong trend/no context negatives, prefix consistency over 1,000 synthetic candles (197 matches), Chromium inline HTML/JS: 4 viewports, pattern list/selection, marker toggle, pan/zoom buttons, CSV import, demo reload, backtest. Engine byte-identical, 33/74 (44.6%) vs baseline 44.6%. Not a validated market forecast or trading signal. Safari/iPad and GitHub deployment not tested.
Commit: feat: CAN-04 Candlestick Pattern Recognition Engine v0.1.3
