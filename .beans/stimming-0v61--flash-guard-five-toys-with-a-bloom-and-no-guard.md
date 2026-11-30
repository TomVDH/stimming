---
# stimming-0v61
title: 'Flash guard: five toys with a bloom and no guard'
status: todo
type: task
priority: deferred
tags:
    - triage
created_at: 2026-11-30T19:17:06Z
updated_at: 2026-11-30T19:17:06Z
parent: stimming-3s8z
---

Tech and cleanliness triage, not toy or creative work (Tom, 2026-11-30: 'this is for another time').

The stack audit lists five toys with a bloom that load no flash guard (fxlab/?m=guard, Toys tab, 'Bloom with no guard'). A hot light or a NaN can still flash them black on Windows. Background: stimming-8aw6 (the guard in 67 toys), stimming-rxbp (the FX lab card).

Per toy, read its bloom path first. A bloom over an RGBA8 target, or no float colour target, needs no guard: note it and drop the toy from the audit's skip rule instead.

- [ ] Dijkstra (raw WebGL2, own bloom)
- [ ] Fire (WebGPU, TSL bloom): a local fgSafe as in galaxy/index.html
- [ ] Harmonograph
- [ ] Soup cauldron (TypeScript, cauldron/src)
- [ ] Jet hover
- [ ] Rebuild fxlab/data.json: the skip list is empty
- [ ] Tom checks a fixed toy on the Windows PC
