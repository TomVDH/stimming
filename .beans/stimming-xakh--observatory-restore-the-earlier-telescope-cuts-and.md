---
# stimming-xakh
title: 'Observatory: restore the earlier telescope cuts and check live playback'
status: completed
type: bug
priority: normal
tags:
    - toy:observatory
created_at: 2026-12-27T06:16:37Z
updated_at: 2026-12-27T06:31:43Z
parent: stimming-wqq9
---

Tom reports glitchy cuts and prefers the earlier version.

- [x] Restore the earlier camera work for both telescopes.
- [x] Check both sequences in motion and run Observatory checks.
- [x] Ease the slit offset across the refractor mount flip.

## Summary of Changes

Restored the pre-6y7b camera plans, lenses and glass and mirror moves. The reflector rail and ladder stay on their supports. The refractor and its slit now use the same film clock through a flip. A replay starts at its own pose.

Arcturus crossing north: the opening moved 0.10° on the crossing frame instead of snapping 15°. Added a test for both directions across north and south. Build, type check, syntax checks and 154 Observatory tests passed. Reviewed desktop and both phone orientations. In single-preview playback the middle shots ran at 30 fps. The unfocused pane still had occasional one-second frame gaps at the start and end.

NEXT: Tom reviews the restored cuts. Check any remaining pauses in a focused single tab.
