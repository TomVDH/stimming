---
# stimming-ixm3
title: 'Gas giant dive: the Scryer briefing panel and a Dev settings cleanup'
status: in-progress
type: task
priority: normal
created_at: 2026-12-23T01:10:45Z
updated_at: 2026-12-23T01:21:17Z
parent: stimming-xznd
---

Tom, 2026-12-22. A flat briefing panel at Orbit gives the premise: four pods, Scryer 1 to 4, a capital sentence, operators do not return, the search for a substance. We are Scryer 4.

- [x] Step 1: the text panel at Orbit (DOM). Hides on the first Sink, returns on Reset.
- [x] Step 2: two astronomy images of the planet through shared/probecam on WebGPU. Text only on WebGL2.
- [x] Dev rows for the images (look and band per image).
- [ ] Audit the Dev settings: list which rows still act on the WebGPU path.
- [ ] Regroup the Dev settings and remove the dead rows.
- [ ] Update docs/toys/gasgiant.md and gasgiant/src/README.md.
