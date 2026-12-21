---
# stimming-cks1
title: 'Shared: native WebGPU wet pane for Gas giant dive'
status: scrapped
type: task
priority: normal
created_at: 2026-12-21T19:35:02Z
updated_at: 2026-12-21T19:58:37Z
---

Pending Tom’s approval. Reuse the existing simulated pane and shader sources on a raw GPUDevice. Remove the cross-API bridge in Gas giant dive and use a pre-baked slit mask. Keep WebGL2 fallback.

No raw GPUDevice extension needed: Gas Giant now uses the existing shared Three.js node (stimming-oto6).
