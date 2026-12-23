---
# stimming-i85o
title: 'Shared: WebGPU cloud deck and cloud light for Railgun'
status: draft
type: task
priority: high
created_at: 2026-12-20T10:02:58Z
updated_at: 2026-12-20T10:02:58Z
---

Proposed for Tom’s approval. Related: stimming-tmuk, stimming-5djl, stimming-abwj. Current FX lab Clouds runs shared/clouds.js, not shared/clouddeck.ts.\n- [ ] Port the existing deck to TSL using shared/volnoise-tsl.ts. Return cloud colour and transmittance; expose depth for composition with mountains and the moving trail.\n- [ ] Port cloud phase and shaft extinction from shared/clouds.js. Keep cloud light and deck independently usable.\n- [ ] Give the deck an FX lab comparison, module Dev rows and preset support.\n- [ ] Verify against the WebGL reference, including history resets, on WebGPU and WebGL fallback.
