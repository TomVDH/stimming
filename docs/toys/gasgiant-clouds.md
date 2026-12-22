# Gas giant dive: cloud and march index

[Flight notes](gasgiant.md) · [Flight section](../plans/gasgiant-deep-dive.svg) · [Cyclone section](../plans/gasgiant-cyclone.svg)

The layer links open sample views on the local dev server. Heights are kilometres relative to the ammonia base. Follow `LAYERS` in [world.ts](../../gasgiant/src/world.ts) for the flight boundaries. Follow `marchFS()` and `dens()` in [clouds.ts](../../gasgiant/src/clouds.ts) for the actual cloud boundaries. Neighbouring volumes overlap.

## Pick a technique

| Wanted | Start here | What to take with it |
|---|---|---|
| Rounded banks close enough to fly through | Ammonia, Brown, Water | `ammoniaBank()` moves the baked shadows with the density. `passageCell()` carves openings and reshades newly exposed edges. |
| A low ceiling with broad, quiet folds | Upper void, Nave, Ultra-cyclone | `voidRoll()` warps a flat field. Scale the horizontal coordinates separately from the drop. Use the same height for light and density. |
| Several distinct crossings | Shelves, Veil | `shelfHeight()` staggers openings. The Veil uses two moving ribbons and cuts shafts through the same openings. |
| Tall clouds with space between them | Nave | `tower()` plus the two updraft lanes in `@seg nave`. Warp the flow before choosing a cell. |
| Tornadoes at different distances | Upper void, Ultra-cyclone | March the near volume. Use `card()` with mip filtering and cloud depth for distant columns. |
| Light falling through an opening | Upper void, Nave, Ultra-cyclone | `riftLight()` for a fan, `breakAt()` with `shaftAt()` for scattered gaps, `pitSlit()` with shared `clShaftLook()` for a single shaft. |
| A spiral that becomes a wall | Ultra-cyclone | `cyclone()` shapes the bowl. `satellites()` cuts smaller eyes. `pitSpill()` carries the crown over the rim. |
| Luminous clouds with dark folds in front | Abyss, Furnace | `furnace()` integrates emission and absorption together. The cold membranes only dim the scene behind them. |

## Flight order

Function names below refer to [clouds.ts](../../gasgiant/src/clouds.ts) unless linked elsewhere. **Local** means a spatial override in the same view march. A **bake** can store a volume, a card or the distant view. Only the last one depends on the capsule holding still.

| Layer and height | Shape and sampling | Light and transition |
|---|---|---|
| [Orbital approach](http://localhost:8000/gasgiant/?dev&planet), above the lid | [orbit.ts](../../gasgiant/src/orbit.ts) `BELTS_FS` and `globeAt()` project the globe. [map.ts](../../gasgiant/src/map.ts) `MAP_FS`, `bands()` and its 2D `cyclone()` supply the local storm. | [post.ts](../../gasgiant/src/post.ts) `COMPOSITE_FS` blends toward the live tops from 9,600 to 420 km. The eye resolves first. |
| [Haze lid](http://localhost:8000/gasgiant/?dev&alt=31), 40 to 22 | `@seg ammonia`: `sheets()` at 5.5 km spacing and 0.6 km thickness, plus wind-sheared streaks above the crowns. | Thin teal cover fades with distance. Limb haze gives way to gas between 42 and 24 km. |
| [Ammonia](http://localhost:8000/gasgiant/?dev&alt=9), 22 to 0 | Map height, `SWIRL_FS`, `cloudRelief()`, `ammoniaFill()` and `thunderhead()` form continuous bands and heads. Local: [ammonia.ts](../../gasgiant/src/ammonia.ts) `BANK_FS` bakes two cells, a shelf and a wall into 144 × 144 × 112 texels. | `lightOD()` can use `topDens()` for distant shadows. `bankLight()` uses baked transmission and rim relief. The local blend spans a radius of 12 to 17 km and reaches −4 km. |
| [Upper void](http://localhost:8000/gasgiant/?dev&alt=-30), 0 to −58 | `tower()`, `voidRoll()` and `stormsIn()` with seed 3.1. `shearMist()` adds three crossing winds. [twisters.js](../../gasgiant/twisters.js) supplies fourteen separate funnels. | `breakAt()`, `riftDir()` and `riftLight()` project the openings. The default `mixed` mode marches two near volumes and shows animated cards beyond the 60 km split. `twFar()` places them over the distant cube. |
| [Brown](http://localhost:8000/gasgiant/?dev&alt=-63), −58 to −68 | Local: `passageBank()` shears the ammonia bake via `passageCell(p,false)`. Beyond it, `@seg brown` combines rolling crowns, a fine fringe and holes from `breakAt()` with seed 7.7. | `passageLight()` uses baked transmission plus a short local shadow. The procedural floor overlaps the funnel roots and folds below. |
| [Mushball fall](http://localhost:8000/gasgiant/?dev&alt=-74), −68 to −80 | The Brown passage continues locally. Outside it, `tower()`, `voidRoll()` and `stormsIn()` use seed 7.7. Stretched noise moves hail through patches 50 to 100 km across. | `fallLight()` softens the light at both boundaries. `passageBank()` blends Brown and Water by density between −75 and −83 km. |
| [Water](http://localhost:8000/gasgiant/?dev&alt=-96), −80 to −112 | `passageCell(p,true)` turns the bake along the gyre. `violetWall()` narrows the opening. The distant `@seg water` deck uses map activity, coverage and noisy relief. | `passageLight()` shifts from green to violet. A second wall tap lights exposed edges. `stormLight()` lights cloud interiors. The passage overlaps Shelves down to −115 km. |
| [Shelves](http://localhost:8000/gasgiant/?dev&alt=-126), −112 to −140 | [shelves.ts](../../gasgiant/src/shelves.ts) `SHELF_FS` bakes three staggered cuts into 160 × 160 × 96 texels. `shelfBank()` moves the middle sheet against the others. `shelfHeight()` continues the levels past the 31 to 42 km radial blend. | `passageLight()` reads the bake. An extra lilac term catches the crests. |
| [Veil](http://localhost:8000/gasgiant/?dev&alt=-149), −140 to −158 | `@seg veil` adds two thin ribbons to the existing density from −137 to −164 km. Crosswinds stretch the `roll` and `silk` fields. | `breakAt()` with seed 11.3 cuts the holes that also admit light into the Nave. |
| [Nave](http://localhost:8000/gasgiant/?dev&alt=-190), −158 to −230 | `tower()` uses 64 km cells. `@seg nave` adds two lanes of rising plumes, a downdraft, curls and spreading caps. `voidRoll()` shapes the ceiling. | `shaftAt()` traces toward the Veil slots. `stormsIn()` adds curtains without twisters. Plume feet overlap Indigo. |
| [Indigo](http://localhost:8000/gasgiant/?dev&alt=-244), −230 to −262 | `@seg indigo` starts at −221 km. Rotating lobes and fine frills surround a moving downdraft. `breakAt()` uses seed 5.9. | The deep program introduces the broad underside below −249 km. The exit and upper storm overlap instead of cutting at −262 km. |
| [Ultra-cyclone](http://localhost:8000/gasgiant/?dev&alt=-309), −262 to −470 | `voidRoll(ceiling/8.0,5.9,0.0,0.5)` omits fine skin. `cyclone()`, `satellites()` and `pitSpill()` form the wall, eyes and feeder in `cycloneTrack()` coordinates. `pitColumn()` inserts the nearest of four animated cards at its depth in the march. | `pitLift()` raises the roof up to 570 km. `roofLight()` and `pitSlit()` light both folds and card tops. [Shared cloud light](../../shared/clouds.js) integrates the shaft. `chamber()` uses half-cover depth, lightning and throat glow. Dark haze closes the 3,100 km view. [Rim](http://localhost:8000/gasgiant/?dev&alt=-346) · [Throat](http://localhost:8000/gasgiant/?dev&alt=-428) |
| [Last](http://localhost:8000/gasgiant/?dev&alt=-482), −470 to −500 | `@seg last` turns bent coordinates through two scales of billows and a fine near fringe. Crowns rise from −470 toward −452 km. The cyclone wall fades between −464 and −482 km. | Magenta crowns catch light at the lip. The last cover fades to darkness from −499 to −505 km. |
| [Abyss](http://localhost:8000/gasgiant/?dev&alt=-522), −500 to −540 | The regular march ends at −505 km. From there `furnace()` follows the final cyclone bearing and samples rising cells through absorbing gas. | `dawn` increases from −505 to −563 km. The first red glow comes from below. |
| [Furnace](http://localhost:8000/gasgiant/?dev&alt=-600), −540 to −640 | `furnace()` continues the same emissive march. Warped cells, an arch, a fin and towers lift above hot seams. Three membrane groups cross between −577 and −635 km. | `gold` rises from −538 to −613 km. `updraft` starts at −597 km. `uFall` carries the eye into the torn front after breach. |

## Which march runs?

- **Program selection:** `zoneFor()` selects `tops` above +12 km, `top` down to −20, `mid` down to −218, then `deep`. At a boundary the lower program runs. `ZONES` includes neighbouring densities for oblique views.
- **Regular march:** [dive.ts](../../gasgiant/src/dive.ts) `marchCut()` sets 96, 150 or 190 base steps. Voids add up to 30%. The cap is 400. `MARCH_SRC` jitters the start, grows the stride with distance, advances faster in gas and retraces the first cloud hit. `lightOD()` takes four growing shadow samples. Local banks carry their own light.
- **At rest:** from −248 km up to but excluding +42 km, the default far cube starts at 25 km. It stores colour and half-cover distance. Motion returns to the live march. The cyclone never uses the far cube.
- **Below −505 km, inclusive:** `furnace()` returns before the normal deck loop. It takes up to 92 jittered samples, with stride `1.45 + 0.029 × distance`, stopping past 540 km or below 0.008 transmission.
- **Compare like with like:** in Dev, set Bake past to 0 and compare at the same March scale, Steps and God rays. `HIST_FS` in [post.ts](../../gasgiant/src/post.ts) blends the low-resolution march at full size. Pane fog, glass, Film and the orbital globe are separate from cloud density. Both renderers use the same GLSL source. [compile-gpu.mjs](../../gasgiant/src/compile-gpu.mjs) generates the WebGPU shaders.
