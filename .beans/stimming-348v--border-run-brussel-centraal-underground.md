---
# stimming-348v
title: 'Border Run: Brussel-Centraal underground'
status: in-progress
type: task
priority: normal
created_at: 2026-11-30T08:21:00Z
updated_at: 2026-12-06T21:58:39Z
parent: stimming-obhy
---

Tom, 2026-11-30: filed for later. Brussel-Centraal is an underground station on the North-South junction; the ride shows it in the open.

Why: the engine draws only open-air platforms, and tunnels.py keeps each tunnel mouth 200 m from a station. OSM marks the tunnel 191.80 to 192.87 km; Centraal stands at 193.07 km.

- [ ] Engine: an underground station kind (lit platform hall, no sky, tunnel walls), chosen per station in ride.json
- [x] tunnels.py: run the tunnel through a station that the bake config marks underground (config.underground)
- [x] Sound: no new sound layer; the tunnel rumble and the station clips stay (Tom, 2026-12-06)
- [ ] Tom judges it live

## Plan (Tom, 2026-12-06)

The hall is true to the real one: the next island, more tracks, a train standing there on some visits. No new sound.
OSM tags one tunnel from about 191.80 to 193.73 km, through Centraal; the 200 m station rule cut it at 192.87 and dropped the south part.

- [x] Step A: the tunnel runs through (tunnels.py config.underground); the lit hall box (station/under.ts); ride.json underground
- [ ] Step B: the next island, the tracks, a standing train

Step A built 2026-12-06, waiting for Tom's look: the tunnel runs 191.80 to 193.73 km; station/under.ts draws the hall; line.json and trench.json do not change.

Tom, 2026-12-06, on step A: "Yes, push it".
