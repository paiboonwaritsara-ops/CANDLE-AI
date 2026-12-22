CANDLE AI v0.2.20a BETA — Market Bridge Stability Fix
Install over v0.2.20; replace only the files in this ZIP, leave all other project files untouched.
Commit: fix: v0.2.20a Market Bridge Stability
1. Keep existing local data; do not clear browser storage.
2. Load market + analysis from chart. The button keeps its position through layout changes while loading unless the user interacts. Repeated taps are ignored while loading.
3. Refreshing the same market no longer calls leaveMarket, disables auto refresh, or stops the learning collector via the analysis button. Changing pair/frame still cancels old requests through the existing handlers. Existing model result is reused when valid; insufficient data remains insufficient.
4. Signal evidence survives unchanged data refresh; changed prices/time/model or unavailable data invalidates evidence. During refresh previous evidence is labeled and export disabled. This does not create new signals automatically.
5. No data stores, signal formulas, strategy rules, or order behavior changed.
Actual checks: 13/13 Node VM mock tests; 5 JavaScript syntax checks; unique HTML IDs; ZIP CRC. Chromium navigation blocked by administrator; iPad, live API and deployment not tested. Root cause of iPad jump not confirmed. The test assembly lacks original branding.js/css; retain these deployed files.
Next: retest button on iPad before v0.2.21. If browser actually exits/reloads, report which behavior occurs.
