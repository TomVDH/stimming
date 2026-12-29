---
# stimming-h5j8
title: 'Border Run: track height trial at Antwerpen-Luchtbal'
status: completed
type: feature
priority: normal
tags:
    - toy:benelux
created_at: 2026-11-30T19:20:00Z
updated_at: 2026-12-14T20:10:51Z
parent: stimming-obhy
---


Tom, 2026-11-30: "how can we trial building this for that stretch and have a dev mode toggle to start there to see it", then "Yes, build it".

- [x] Bake: in a trial window (config track_profile), the rail follows the measured track: 1 m terrain on embankments, the surface model on OSM bridge spans; a train's grade
- [x] Rebake the maps; the rest of the line unchanged
- [x] Engine: ?from=<km> starts the ride there, moving; a Start at row in ?dev
- [x] Check Luchtbal in the scene; fix any bed or span that floats or sinks
- [x] Tom judges it live

Built 2026-11-30. trainride/bake/trackz.py samples DHMV 1 m squares along the track (500 m, cached in raw/dem/dhmv-dtm-1m and dhmv-dsm-1m): the surface model on OSM bridge spans, the terrain elsewhere, nothing in tunnels. route.py lifts the rail to it (a 50 m median, 2.5% grade); near.py drops its trackbed nudge where lifted. Window 143.8 to 146.0 km: the rail rises up to 8.3 m over 2.1 km, peaking near 145.2 km, and eases down to the tunnel mouth by 146.0 km. route.png changes only 143.8 to 145.9 km, near.png 143.1 to 146.6 km. Checked: the 9 m bridge at 145.12 km looks down on the motorway; on the high embankment at 145.37 km the land falls away. ?dev&from=143.9 starts there at speed; the Start at row lists every station (600 m before each) and takes a km. No floating bed or span seen; no console errors.

Tom, 2026-11-30, on the raised track at Luchtbal: "Keep it".

## Summary of Changes

The track height trial works and stays: trackz.py, the route.py lift and near.py's nudge rule, the 143.8 to 146 km window in benelux/bake/config.json, ?from= and the Start at row. The whole line can take the same step later (epic stimming-obhy).
