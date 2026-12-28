---
# stimming-1yhd
title: 'Dev sheets: toys that use a shared module without its standard Dev group'
status: draft
type: task
priority: normal
created_at: 2026-12-28T04:15:31Z
updated_at: 2026-12-28T04:18:02Z
parent: stimming-sluc
---

Tom, 2026-12-27: 'Check Dev sheets'. A check by script on 2026-12-27 (shaderbench/data.json against each toy's source; a toy counts as standard when it calls moduleRows, fxRows, systemRows, filmRows, flareRows, probeRows or reads DEV_ROWS).

Result: 147 toys use a shared effect file. 37 use Flash guard only, which has no knobs to show. Of the other 110, 36 take standard rows for one module or more (27 on the main shelf), and 74 take none (30 main shelf, 44 Lab).

Main shelf, no standard rows (number of shared files; 'no dev' = no Dev rows seen at all):
beer 7, lava 10, leafshadows 13, meshball 4, washer 4, rupert 4, bowl 4, steelwool 4, stirbar 4 (no dev), saltflat 3 (no dev), dichroic 3 (no dev), glowworm 3 (no dev), sorting 3 (no dev), traffic 3 (no dev), trainride 2, launch 2 (no dev), turing 2, dijkstra 2 (no dev), kintsugi 2, lichtenberg 2 (no dev), schlieren 2, vortex 2 (no dev), windtunnel 2, dewweb 1, fibrelamp 1 (no dev), balloons 1 (no dev), mirrorball 1 (no dev), fire 1 (no dev), benelux 1 (no dev), crossroads 1.

Not checked: if a toy with standard rows shows every module it uses. Most of the small ones use Glow, Colour grade and the output pass only.

Each toy moves in its own chat, one toy at a time (rules 2 and 5). No work starts from this bean without Tom's word.

## Per-module check, 2026-12-27

Tom: 'Per-module check'. For the 35 toys with standard rows, the shared files that the toy's own source names, against the Dev groups it shows. Direct use only.

Complete (11): boomerang, catapult, deepfield, neon, observatory, planetarium, rain, sonar, steelworks, walker, windfarm.

Missing groups (24 toys, 73 groups):
- tornado 10: Simulated pane, Water, World precipitation, Sky, Flare, Glow, Grade, Output, Pane drops, Weather
- gasgiant 8: Glow, Grade, Output, Clouds, World precipitation, Fog banks, Gobo, Spacecraft camera
- flarestack 6: Sky, Grade, Daytime, World precipitation, Volume noise, Sea
- whiteout 6: Flare, Glow, Grade, Output, Smoke, World precipitation
- carwash 5: World precipitation, Sky, Glow, Grade, Output
- sonder 4: Output, Daytime, Bloom grade and depth of field, Weather
- tarpwrap 4: Clouds, Smoke, World precipitation, Weather
- terrarium 4: Water, World precipitation, Sky, Weather
- rosewindow 3: Glow, Output, Daytime
- wires 3: Sky, Daytime, Clouds
- two each: jethover (Daytime, Jet exhaust), opal (Glow, Output), pool (Sky, Output), prism (Output, Bloom grade and depth of field), railgun (Flare, Clouds), transit (Water, Sky)
- one each: albedo (Sky), carpark (Fog banks), depanneur (Fog banks), glasshouse (Bloom grade and depth of field), sorter (Daytime), starchart (Glow), volcano (Volume noise), window (Pane drops)

Limits: a text search. A module that a toy reaches through a bundle (environment.js, three-post.js) is not counted. A toy may leave a group out on purpose.

Found on the way: shared/devrows.js imports every front, and some fronts import their effect file (precip-fx.ts, fog-fx.ts, crt-fx.ts, smoke-fx.ts). A toy that imports devrows.js then counts as a user of Smoke, World precipitation, Fog banks, CRT, Weather, Film and Operator camera in shaderbench/data.json, and downloads those files, though it draws none of them. Sonar is one: listed under smoke.js, and its source never names it. The Toys tab counts are too high for those cards.
