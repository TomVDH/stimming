---
# stimming-np5s
title: 'Dépanneur: deepen and widen the wind, let it ebb and quiet the bell'
status: completed
type: task
priority: normal
tags:
    - toy:depanneur
created_at: 2026-12-22T23:44:37Z
updated_at: 2026-12-22T23:47:02Z
parent: stimming-sayr
---

Tom wants lower, bassier stereo wind that comes and goes, and a much quieter shop bell.

- [x] Tune the wind and doorbell
- [x] Verify the mix and update PR #217

## Summary of Changes

Widened the stereo wind while preserving its mono sum. Lowered the pitch, lifted the bass and filtered sub-bass rumble. Each pass fades to silence before the next. Cut the shop chime by 17 dB.

Rendered the clips through the built mix in OfflineAudioContext. Checked a full fade, silence and the next swell. Measured a 17 dB chime reduction. Build, scoped TypeScript and 61 Dépanneur tests pass.

NEXT: Tom listens to the mix on PR #217.
