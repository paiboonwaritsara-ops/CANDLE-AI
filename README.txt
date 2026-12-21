CANDLE AI v0.2.1a BETA - ML Training Stability Fix
Base: v0.2.1. Upload every file in this patch to the existing repository root.
Commit: fix: v0.2.1a ML training stability
No cloud/API/storage schema changes. Backup JSON before updating.
Changes: persistent ML metrics and confusion table, explicit busy/blocked/cancelled status, cooperative asynchronous main-thread fallback for ML training when Web Worker is unavailable, matching worker/cache versions. Old forecast invalidation on changed data is retained. No change to ML formula or thresholds.
Tests: Node exact deep equality of old and new synchronous/asynchronous outputs for demo datasets (1000/4, 719/1, 100/8); cancellation; Chromium inline application with Worker disabled and simulated storage/network, train/retrain, change horizon during training, zero page errors. Live Web Worker path and iPad real use not verified. Screenshot uses demo data. If page actually reloads/closes, report exact browser, asset/timeframe and whether auto-learning was running.
Next: v0.2.1b integrate archive with training after data migration acceptance. Gold real-data, IndexedDB real-device, PC and long-running tests pending.
