---
# stimming-xqya
title: 'Shader bench: Oil tank at high fidelity'
status: completed
type: task
priority: normal
created_at: 2026-12-28T04:55:17Z
updated_at: 2026-12-28T05:11:12Z
parent: stimming-sluc
---

Tom: “HIGH fidelity -- one by one -- full attention”. Oil tank first. Keep the other three drafts out of this review.

- [x] Use the shared WebGPU director for oil.
- [x] Refine the oil fire, rolling smoke and refinery.
- [x] Check editable settings, original shots and tests.

## Summary of Changes

Oil tank only, at shaderbench/spikes/spike-explosion.html?kind=oil. The shared Explosion director feeds the fire at the tank rim. Wind carries the plume over the refinery. Tune stores settings separately from the desert. Appearance changes draw in place. Motion changes replay the gas.

Checked ignition, roll, plume and drift in WebGPU. Checked playback, hidden tab, controls, persistence, reset, layout at three sizes and both earlier shots. All 61 focused tests pass. Late seeks take time at this resolution.

NEXT: Tom reviews Oil tank before another kind.
