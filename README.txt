CANDLE AI v0.2.1b BETA — ML readiness / UI stability
Base: v0.2.1a. Upload index.html, app.js, ml.js, beta-center.js and README.txt.
Preflight counts training/test labels before dispatching ML; preserves thresholds (60/20, >=5/class), no change to model math. Avoid redundant probability/calibration renders. No data storage changes.
Insufficient data is not a training failure; wait for fresh additional candles or deliberately choose another horizon as a separate experiment.
No live market/iPad verification; check on device.
