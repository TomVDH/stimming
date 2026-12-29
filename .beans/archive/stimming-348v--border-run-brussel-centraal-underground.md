---
# stimming-348v
title: 'Border Run: Brussel-Centraal underground'
status: completed
type: task
priority: normal
tags:
    - toy:benelux
created_at: 2026-11-30T08:21:00Z
updated_at: 2026-12-14T20:13:07Z
parent: stimming-obhy
---


Tom, 2026-11-30: filed for later. Brussel-Centraal is an underground station on the North-South junction; the ride shows it in the open.

Why: the engine draws only open-air platforms, and tunnels.py keeps each tunnel mouth 200 m from a station. OSM marks the tunnel 191.80 to 192.87 km; Centraal stands at 193.07 km.

- [x] Engine: an underground station kind (lit platform hall, no sky, tunnel walls), chosen per station in ride.json
- [x] tunnels.py: run the tunnel through a station that the bake config marks underground (config.underground)
- [x] Sound: no new sound layer; the tunnel rumble and the station clips stay (Tom, 2026-12-06)
- [x] Tom judges it live

## Plan (Tom, 2026-12-06)

The hall is true to the real one: the next island, more tracks, a train standing there on some visits. No new sound.
OSM tags one tunnel from about 191.80 to 193.73 km, through Centraal; the 200 m station rule cut it at 192.87 and dropped the south part.

- [x] Step A: the tunnel runs through (tunnels.py config.underground); the lit hall box (station/under.ts); ride.json underground
- [x] Step B: the next island, the tracks, a standing train

Step A built 2026-12-06, waiting for Tom's look: the tunnel runs 191.80 to 193.73 km; station/under.ts draws the hall; line.json and trench.json do not change.

Tom, 2026-12-06, on step A: "Yes, push it".

Step B built 2026-12-06, waiting for Tom's look: tracks 3 to 6, the second island with columns and benches, the wall 43 m out with name panels, five rows of tubes; a train stands at track 4 or 5 on 60 percent of visits (hall.ts standing(), shared with Zurich HB).

Tom, 2026-12-06, on step B: "Commit the working tree changes with a sensible message."

## Summary of Changes

- Bake: tunnels.py reads config.underground; the tunnel through Brussel-Centraal now runs 191.80 to 193.73 km. line.json and trench.json do not change.
- Engine: ride.json underground names the stations. station/under.ts draws the hall: a low ceiling with five rows of tubes, columns, six tracks, a second island, a tiled back wall with posters and name panels, end walls round the tube.
- Light: the hall is lit at any hour (stnLight, solid, litBy); the tube, terrain and props keep out of it.
- A train stands at the second island on 60 percent of visits; hall.ts standing() builds it for Zurich HB and the hall.
- Train Ride does not change.
