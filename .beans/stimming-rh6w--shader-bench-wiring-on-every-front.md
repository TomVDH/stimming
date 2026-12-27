---
# stimming-rh6w
title: 'Shader bench: wiring on every front'
status: in-progress
type: task
priority: normal
created_at: 2026-12-25T02:29:07Z
updated_at: 2026-12-25T06:38:05Z
parent: stimming-sluc
---

26 cards have no role, takes or gives yet (OWED.role in tests/fx-standard.test.mjs). Each family gets them with its system: Smoke, gas and fire; Picture chain; Wet pane; Sea.

- [ ] Picture chain: lens, film, grade, glow, bokeh, post3
- [ ] Smoke, gas and fire: smoke, billows, explosion, fire, jet, fluid3d
- [ ] Water and glass: caustics, glass sim
- [ ] The rest
- [ ] OWED.role is empty

## 2026-12-24: wired (Tom: "Wire the 26 cards")

28 fronts state a role; where the module's code shows it, also what they take and what they work with. Partners come from the modules' own imports. Takes are only the ones read in the code: Billows and Explosion (key, ambient, dt), Fire and Jet exhaust (dt, wind), Gobo (sun), Operator camera (dt).
The Wiring tab now shows on these cards. Outside a system it names the driver that gives a signal; the toy hands it on.
docs/reference/shader-use.md lists role, takes and partners per card.

- [x] Role on every front but Vehicles (the Shared vehicles chat owns that front)
- [ ] Takes for the modules not yet read line by line: Fog, Smoke, Caustics, Scene GI, Fluid 3D, the picture chain
- [ ] Vehicles' role, with the Shared vehicles chat
- [x] Systems for these families (plan step 10), each on Tom's yes

## Check, 2026-12-26

- The five systems stand on `main`.
- Not done: `OWED.role` still lists `vehicles`. 18 fronts state no takes and no gives: glow, guard, clouds, smoke, noise, film, probe, burnin, probegi, screenlight, bokeh, fluid3d, glass, vehicles, cutaway, water, photon2d, crt.
