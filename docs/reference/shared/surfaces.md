# `surfaces.ts`, `surfaces-outdoor.ts`

How this module works, in full. The index is `shared/AGENTS.md`; knobs with ranges are in `docs/reference/modules.md`.
The code wins: fix a line here in the commit that makes it false.

- Surfaces: what things are made of, in TSL for WebGPURenderer (stimming-qmbl, stimming-tcaj).
- `makeSurfaces(THREE, TSL, renderer)` bakes two relief tiles and gives painted concrete, pavers, painted metal and satin steel.
- `makeOutdoor(TSL)` bakes nothing and gives the street: `wornPaint`, `siding`, `shakes`, `brick`, `planks`, `poleWood`, `poleTimber` (a pole or a crossarm close up, on a uv), `zinc`, `enamel` (transformer paint), `shingles` (asphalt roof tabs from a baked tile: load it with `shingleMaps()`, `tex/shingle-tone.jpg` and `tex/shingle-form.jpg`, own work, made by `eastvan/blender/roof.py`), `asphalt`, `gravel`, `turf`, `leaves`, `towerWall`, `ribbedMetal`; `makeSurfaces()` holds these too.
- `noises(p, rows)` gives up to 16 noises of one place from one loop: each row is scale, offset and octaves. `asphalt` and `turf` use it. With 27 octaves in the code, asphalt took Windows' compiler 3.6 s; now it takes 1.1 s. The other surfaces of the street use the same loop. A host that adds noises to `turf` puts the rows of `TURF` first.
- `towerWall` draws rooms with lamps and blinds near, and points of light far away, after Sonder's far towers (stimming-9p7d).
- Each takes places in metres and gives nodes for a material.
- `set()` takes the knobs of `SURFACES_FX` (`surfaces-fx.ts`).
