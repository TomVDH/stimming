---
# stimming-ff8l
title: 'Diorama kit: lamps that sink with the earth'
status: completed
type: task
priority: normal
created_at: 2026-12-28T01:20:36Z
updated_at: 2026-12-28T01:31:19Z
parent: stimming-1j4f
---

Tom, 2026-12-27: "Lamps on the road". He was told that this needs a small change in the shared diorama kit, and that his pick is his yes for it. The other places must look the same.

- [x] shared/diorama/cut.ts: ground() makes a plain material sink with the earth
- [x] shared/diorama/lamps.ts: a lamp can stand on the earth, and its face sinks with it
- [x] The other places draw the same faces as before
- [x] Commercial–Broadway: the city's own lamp posts on the road north of the trench

## Summary of Changes

makeCut() gives ground(material). makeLamps() takes it as an option, and head() and light() take earth. A lamp on the earth has its face in a second set, which sinks. Without the option the output is the same, number for number.

Commercial–Broadway has 16 lamps on the posts of the city behind the trench. A post far from its kerb moved to it.
