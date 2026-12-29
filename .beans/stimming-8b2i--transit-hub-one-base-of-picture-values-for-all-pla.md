---
# stimming-8b2i
title: 'Transit hub: one base of picture values for all places'
status: in-progress
type: task
tags:
    - toy:transit
created_at: 2026-12-28T04:01:25Z
updated_at: 2026-12-28T04:01:25Z
parent: stimming-vjj3
---

Tom, 2026-12-27: "pls confirm what the state of settings parity is between our diff dioramas", then: "Go by which one has the msot complete, well wired, granular and as per our stndrds, settings".

Commercial–Broadway had the most complete values. What it shares with Classic is now the base of every place.

- [x] One base, `HUB` in `shared/fx-presets.js`. Brussels gets traced reflections, window tint and stronger mirrors on wet streets. Mechelen, Waterfront and the Drive also get the tone curve (they had none), the light film grain and three bounces
- [x] The Dev rows show what works in each place: bus springs in Commercial–Broadway, car and bus springs in Brussels, the traffic rows in Brussels and Mechelen; no dead rows on the Drive
- [x] A test that keeps the places the same
- [ ] Tom's look
- [ ] The dark night of Commercial–Broadway, tried in Classic first
- [ ] Headlamps light the road in Classic only (`V.beams()`): the other places with cars need the same call
