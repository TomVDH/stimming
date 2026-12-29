---
# stimming-6p5u
title: 'Deep Field: short cards for the web''s zoom-out views'
status: completed
type: task
priority: normal
tags:
    - toy:deepfield
created_at: 2026-12-07T10:36:07Z
updated_at: 2026-12-14T20:12:57Z
parent: stimming-f492
---


Tom (2026-12-07): can all cosmic web end points // suggestive zoom outs also get a short info card..

Each view past the web's full view gets a short card when the zoom rests on it: the edge of the observable universe, the hall of mirrors, and each threshold. A name, a plain type line, one or two rows, facts from the idea's Wikipedia article. No article; the I hint stays off.

- [x] Hook-up and the edge card; Tom judges (Tom: 'Yes, do the rest')
- [x] Cards for the mirrors and the thirteen thresholds
- [x] Update docs/toys/deepfield.md
- [x] Commit on Tom's yes (Tom: 'Good, commit')

## Summary of Changes

- Short cards for the web's 15 zoom-out views: the edge, the mirrors and 13 thresholds (SHORT in deepfield/src/facts.ts).
- A card plays 2 s after the zoom rests on its view and fades when the zoom leaves it; I shows or fades it.
- Facts from each idea's Wikipedia article; the studio set and the desk toy are jokes with no source.
- No article for these views: the I hint is hidden (.df-short).
