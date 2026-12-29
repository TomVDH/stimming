# `wetglass-sim.ts`

How this module works, in full. The index is `shared/AGENTS.md`; knobs with ranges are in `docs/reference/modules.md`.
The code wins: fix a line here in the commit that makes it false.

- The Wet pane effect, Simulated model (Tom, 2026-12-13: "better than what we have for the train and window seat").
- CPU drops land, merge and run; a grip map (lanes, smears, specks) pins and slows them, and wet tracks lure later drops; wind is a vector, drops fork on grippy glass; a fog grid wipes and grows back; one composite refracts the host's view.
- Each drop is a ball lens: it shows the view inverted (Halimeh and Roser 2009), with slight dispersion, a thin dark rim and a small glint.
- Fast drops form a corner, then a cusp (Podgorski 2001, Le Grand 2005), and shed pearls from the tail tip.
- `createWetGlassSim({ haze, onDrip, onWipe })`, then `init(gl)`, `finish()`, `alloc()`, `seed()`, `advance(dt, drive)` (drive takes optional `side`, 1 blowing drops right and -1 left, and `fog`, 0 to 1, a cap on the fog), `render(sharp, soft, dt)`, `wipe`, `stroke`, `sweep`, `setHaze(rgb)` (the fog's lift colour, per view), `trackSpeed(on)` and `speed` (a half-size RG16F map of each moving drop's screen motion, for Film's object blur; null without a float target).
- The host gives the view and keeps its sound.
- A three.js host shares its context: Train ride's `?pane=sim` trial feeds the glass's view of the outside, in glass space, and calls `renderer.resetState()` after.
- The Analytic model is `wetglass.js`.
- Raw WebGL2, strict TypeScript; the build writes `wetglass-sim.js`.
- Rain on glass is the reference.
- Front: `WETGLASS_FX` in `glass-fx.ts`; `wetRates()` gives what `advance()` takes.
