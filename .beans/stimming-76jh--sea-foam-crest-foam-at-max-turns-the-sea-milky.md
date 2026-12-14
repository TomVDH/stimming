---
# stimming-76jh
title: 'Sea foam: Crest foam at max turns the sea milky'
status: completed
type: bug
created_at: 2026-12-14T05:46:46Z
updated_at: 2026-12-14T05:46:46Z
---

Tom, 2026-12-14: 'crest foam seems to control two different textures -- if I turn it max -- the waves and dynamics crests do foam up -- and the sea looks like milk'.

## Summary of Changes

Crest foam above 1 multiplied the crest heads' soft parts (faint network and old foam) and the far mesh's fold wash, so the faint foam round every crest turned into a pale sheet. Now Crest foam moves the crowding and crest-top thresholds (0.15 per step), so more crests cap white; the heads' and the far fold wash's gain stops at 1. Below 1 the slider still dims them. Checked at Crest foam 2: crisp patches on the crests, dark water between, no shader errors. Sea v23.
