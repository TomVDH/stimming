---
# stimming-uz09
title: 'Deep Field: supernova tap for galaxies'
status: in-progress
type: feature
priority: normal
tags:
    - stimming-sluc
created_at: 2026-12-13T09:58:41Z
updated_at: 2026-12-27T07:17:01Z
parent: stimming-f492
---

The plan (docs/plans/deepfield.md, The tap) gives one event per kind; none exists. The supernova covers spirals, ellipticals and odd shapes.

- [x] Tom's yes: Galaxy supernova first (2026-12-27)
- [x] Supernova at the tap with the house flare, light echo in the dust
- [ ] Photosensitive limits from the plan; reduced motion softer and slower
- [ ] Space starts it at the centre

Review: https://claude.ai/artifact/MM5T8k9MdWnXmUqCCjPL6a (2026-12-13, main at abf0c15). Re-verify against main before work.

Shader bench notice (stimming-sluc): Deep Field will drive existing Lens through lensLights and Film. The toy owns hit testing, star positions and dust geometry. No new shaders or shared edits.

WebGPU: Milky Way pointer and Space worked. All 14 Deep Field tests passed. First look uncommitted. Tom switched focus to rebuilding the objects. NEXT: finish the remaining gesture and backend checks before sign-off.
