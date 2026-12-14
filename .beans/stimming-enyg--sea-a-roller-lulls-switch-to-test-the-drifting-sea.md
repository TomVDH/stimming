---
# stimming-enyg
title: 'Sea: a Roller lulls switch, to test the drifting seams'
status: completed
type: task
created_at: 2026-12-14T08:43:46Z
updated_at: 2026-12-14T08:43:46Z
---

Tom, 2026-12-14: 'seams are back stronger than ever' (screenshot: dashed lines that follow the surface and drift).

## Summary of Changes

The seams drift, and the only drifting lattice in the sea is the lull noise of the rollers (rollerAlong: its q axis moves at the group speed). A uNoLulls uniform in the shared ALONG chunk returns 1 for every roller; set({ lulls }) in shared/waterscape.ts; a Roller lulls check on the FX lab Ocean card, on by default. With it off, the TypeScript rollerAlong (leg sway, crest cover) still has lulls: a known gap while this is a test. Not confirmed by eye: my captures did not show the seams. Sea v26.
