CANDLE AI v0.1.33 | ML Readiness & Notification Center
Base: complete v0.1.32. Upload index.html, ml-alerts.js, README.txt to repository root.
Adds local foreground status and transition history, readiness using existing training/selection rules, capacity at 90%/100%, market feed status, enable/disable and clear history. No additional API, no production model changes. Existing stores are read-only; new key candle.ml.alerts.v1. History max 80. Re-enabling logs currently active conditions. No push or background operation. Model-pass alert is per group, not proof of performance. Market warning includes scheduled closure. Check single tab.
Commit: feat: v0.1.33 ML Readiness & Notification Center
Test: https://paiboonwaritsara-ops.github.io/CANDLE-AI/?v=0.1.33
Gold real-market acceptance remains pending (GOLD-TEST-01–10).
