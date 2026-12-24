---
# stimming-81l4
title: 'Toys: shared fronts, Dev rows and copies, one toy per chat'
status: todo
type: feature
priority: normal
created_at: 2026-12-19T11:45:32Z
updated_at: 2026-12-24T19:03:40Z
parent: stimming-vmj5
blocked_by:
    - stimming-fyw3
---

Tom, 2026-12-19: the 64 "Dev rows from shared/devrows.js" beans fold into this one list; a toy gets its turn when its own chat touches its effects. Plan: docs/plans/fx-front.md.

For each toy: `fxRows()` from `shared/fxrows.ts` per shared effect, its own values in `FX_PRESETS`, toy rows first. Same frame at defaults; Tom looks with `?dev`. Final-slate toys get Dev rows and presets only.

## Copies, in Tom's order

1. Output curve (16): chladni, fakecash, eyes, kaleido, marble, neon, plasma, wafer, wingscales; Lab: frost, flock, orbits, spectrogram, waterwheel, sand, drone
2. Sky (26): walker, pool, gasgiant, icebreach, observatory, oilslick, planetarium, washer, railgun, rupert, launch, trainride, window; Lab: ascent, bubbleice, canal, meteor, comet, eventhorizon, tide, hurricane, flock, viaduct, stones, washline, windfarm
3. Smoke, clouds, fire (11): ink, observatory, rosewindow, vortex, launch, tornado, window; Lab: calaeno, deepvent, honey, washline
4. The rest: daytime 10, precipitation 5, grade 4, glow 4, water 4, flare 1. Source: `fxlab/data.json`, field `hand`.

## Dev rows (modules as listed 2026-11-30)

- [ ] Ascent: Grade, Flare
- [ ] BZ reaction: Glow
- [ ] Beer pour: Grade, Output, Flare
- [ ] Calaeno: Grade, Flare, Sky
- [ ] Car wash: Glow, Grade, Output, Sky
- [ ] Cloud in a bottle: Glow, Grade, Smoke
- [ ] Cuttlefish skin: Grade, Output
- [ ] Desert eclipse: Glow, Output
- [ ] Desire paths: Glow
- [ ] Dichroic glass: Glow
- [ ] Dijkstra: Output
- [ ] Double slit: Glow
- [ ] East Van: Grade
- [ ] Epicycles: Glow
- [ ] Event horizon: Glow, Grade
- [ ] Firefly sync: Glow, Grade, Output
- [ ] Fog horn: Glow, Grade, Output, Flare, Daytime, Sky, Water
- [ ] Gas giant dive: Glow, Grade, Output, Clouds
- [ ] Glowing pickle: Smoke
- [ ] Glowing tide: Glow
- [ ] Glowworm cave: Glow, Output
- [ ] Honey coil: Glow, Grade, Output
- [ ] Hurricane eye: Glow, Grade, Output, Clouds, Smoke
- [ ] Interchange trails: Glow
- [ ] Jacob's ladder: Glow, Grade, Output
- [ ] Jet hover: Daytime, Sky
- [ ] Kintsugi: Output
- [ ] Lantern lake: Glow, Grade, Output, Flare, Sky, Water
- [ ] Lava coast: Glow, Output, Smoke
- [ ] Leaf shadows: Glow
- [ ] Mesh ball: Glow, Grade, Output
- [ ] Milk crown: Glow, Grade
- [ ] Moire veils: Glow, Grade
- [ ] Opal turn: Glow
- [ ] Pi walk: Glow
- [ ] Pressure washer: Glow, Grade, Output
- [ ] Purr: Glow, Grade, Output
- [ ] Railgun: Flare, Clouds
- [ ] Rose window: Glow, Daytime, Sky
- [ ] Rupert's drop: Glow, Grade, Output
- [ ] Salmon run: Water
- [ ] Schlieren candle: Output
- [ ] Ship launch: Grade, Flare, Smoke, Sky, Water
- [ ] Singing bowl: Glow, Grade, Output
- [ ] Sorting sounds: Glow
- [ ] Soup cauldron: Glow, Grade, Output
- [ ] Spectrogram: Glow
- [ ] Spillway: Glow, Grade, Output, Sky
- [ ] Star Chart: Glow, Flare
- [ ] Steel line: Glow, Smoke
- [ ] Steel wool: Glow, Grade, Output
- [ ] Stir vortex: Glow, Grade
- [ ] Superconductor track: Smoke
- [ ] Ten seconds: Flare
- [x] Terrarium: Pane drops, Glow, Grade, Output (2026-12-24). Flare, Sky and Water are off in this toy, so they get no rows.
- [ ] Tornado alley: Glow, Grade, Output, Flare, Sky, Water
- [ ] Traffic wave: Glow
- [ ] Train Ride: Water
- [ ] Washing line: Grade
- [ ] Water wheel: Glow
- [ ] Wheat storm: Glow, Output
- [ ] Whiteout: Glow, Grade, Flare, Smoke, Precip
- [ ] Wind tunnel: Output
- [ ] Worry stone: Output
