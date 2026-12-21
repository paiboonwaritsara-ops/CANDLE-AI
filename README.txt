CANDLE AI v0.2.1e BETA | Extended Experience Training
Apply to v0.2.1d. Stop auto-learning and export local and archive backups before uploading.
New: optional combined read-only snapshot for experimental training, deduplication, exclude conflicting records and imports, last 2000 eligible records/group, unchanged temporal split and minimum. Worker for large training; fallback <=500 only. No changes to active store, model promotion, auto-collection capacity, or forward-evaluation source. Archive must already have settled local records. Refresh snapshot manually. Browser IDB/Worker and live gold need device verification.

Full backup validation now accepts experience model splits totaling up to 2000. The archive itself is exported separately. Tests: 16 core checks; 5 additional real-schema/worker VM checks, 1000 synthetic observations, browser UI with mock archive and blob worker at 1440/820/390. No live XAUS or native IndexedDB verified.
