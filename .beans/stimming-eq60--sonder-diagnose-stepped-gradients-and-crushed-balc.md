---
# stimming-eq60
title: 'Sonder: diagnose stepped gradients and crushed balcony lighting'
status: completed
type: bug
priority: normal
tags:
    - toy:sonder
created_at: 2026-12-21T18:24:48Z
updated_at: 2026-12-21T18:31:07Z
---

Tom sees stepped lighting across the slab and crushed shadows in the balcony view. Check the WebGL output path and recent detail changes.

## Summary of Changes

The bay tower shares light coordinates across adjacent slab strips and blends curved normals. Sharp corners stay hard. Column numbering restarts at the rear, so those seams stay separate. Night shadows eases the WebGL grade after dusk, with the old grade at zero.

100 tests passed, 8 TODO. Verified WebGL at 1280x800, 375x812 and 812x375.

NEXT: Tom checks the slab and shadow depth in Sonder.
