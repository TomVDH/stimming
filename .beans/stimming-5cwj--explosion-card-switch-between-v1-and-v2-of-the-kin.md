---
# stimming-5cwj
title: 'Explosion card: switch between V1 and V2 of the kinds matched to the papers'
status: in-progress
type: task
priority: normal
created_at: 2026-12-26T07:49:56Z
updated_at: 2026-12-26T08:07:40Z
parent: stimming-sluc
---

Tom, 2026-12-26: 'allow me to switch between v1 and 2 of all the ones we got here'.

V1 is each kind before the match with the papers. V2 is the match. Kinds: desert, ocean, underwater, fertilizer, bomb. The module holds both, so a toy can pick one too.

- [x] The module: kindValues(kind, version), and fire() and blastAt() take a version
- [x] Underwater V1 has its old wide column on WebGPU and WebGL2
- [x] The card: a Version row, V1 and V2, on those five kinds only
- [x] Look at both versions: ocean, underwater, fertilizer and bomb as stills. Desert: the switch only
- [x] Type check and tests
- [ ] Tom looks (2026-12-26: 'We keep both and I asses later'. V1 and V2 both stay)

## Result

`EXPLOSION_V1` holds what differs in version 1. A switch sets the shot off again; the camera stays, so both versions stand at one size. A new kind opens at V2. The older camera of bomb (2.3) and fertilizer (1.35) is not part of V1.
