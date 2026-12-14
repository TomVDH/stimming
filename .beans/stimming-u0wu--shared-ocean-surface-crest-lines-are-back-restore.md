---
# stimming-u0wu
title: 'Shared ocean surface: crest lines are back; restore the roller lulls'
status: completed
type: bug
created_at: 2026-12-14T03:50:21Z
updated_at: 2026-12-14T03:50:21Z
---

Tom, 2026-12-14: 'AND THE FUCKING LINES ARE BACK', with a screenshot of long, evenly spaced foam crest lines.

## Summary of Changes

The revert to the approved sea (6dd02cc53, stimming-sa63) also took out the roller lulls of 9b43987c1 (stimming-78kv, Tom: 'we need lulls in between'). Without them each roller's crest height follows one sine along its length, so the crests run as long straight lines at a fixed spacing.
Restored 9b43987c1 as it was: noise along each crest, drifting with the group, so lulls fall at no fixed spacing; legSway and the tests follow it.
Fixed its shader error: rollerAlong lived in HERO only, but SPILL also calls it and the foam-fluid shader includes SPILL without HERO. The noise now sits in one GLSL chunk (ALONG) with an include guard, used by HERO and SPILL.
Tests: oceansurface and ocean pass 19/19; the FX lab Ocean card loads with no new console errors.
