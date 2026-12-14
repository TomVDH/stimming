---
# stimming-n26w
title: 'Shared waterscape: crest spray follows Storm Passage''s breakers'
status: completed
type: bug
created_at: 2026-12-14T02:12:28Z
updated_at: 2026-12-14T02:12:28Z
---

Crest sprites use the demo's test: whitecap from the squeeze (0.324, x3.6, 1.75 s fade), 0.47 m crest, peak test, demo plume and drop numbers. Tom: 'we are not following the implementation we had in the storm demo'.

## Summary of Changes

The waterscape cell readback carries the squeeze per cell; a world-locked whitecap memory fades it as the demo does. seasplash crests() uses that whitecap and the absolute 0.47 m height, with the demo's breeze frame turned onto our wind.
