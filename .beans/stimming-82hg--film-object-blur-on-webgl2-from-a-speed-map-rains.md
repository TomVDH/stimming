---
# stimming-82hg
title: 'Film: object blur on WebGL2 from a speed map; Rain''s drops first'
status: in-progress
type: task
priority: normal
created_at: 2026-12-14T08:29:30Z
updated_at: 2026-12-14T09:27:14Z
parent: stimming-dagk
---

Tom, 2026-12-14: "the droplets dont seem to be succeptible to motion blur"; "yes build it, film first".

shared/film-gl.ts blurs only by camera motion. A toy passes an optional speed map (per-pixel screen motion); Film blurs each pixel along it.

- [x] film-gl: motion.speed (texture, scale), blur along it with the shutter
- [x] Tests
- [ ] FX lab Film WebGL card: an object that moves (open)
- [x] wetglass-sim draws each drop's speed into a map
- [x] Rain passes the map; check in the pane (79 moving drops a frame, no GL errors)
- [x] Docs: shared/AGENTS.md, rain.md

Film half committed. The glass half (speed map in wetglass-sim.ts, Rain wiring) waits: wetglass-sim.ts holds another chat's uncommitted work (stimming-zf1e).

Glass half committed with the other chat's sim work (Tom, 2026-12-14: "Commit all, fix cap"). Wind cap: the top speed climbs with wind squared and each gust; strong gusts shove running drops.

Whiteout joins (Tom, 2026-12-14: "lets bring it to white out too"): the flake pass draws a half-size speed map in Film; Film smears the snow by it.
