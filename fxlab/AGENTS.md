# fxlab/

Workbench for the shared shader bundles (`docs/plans/shared-shaders.md`). `noindex`.

- The bar walks one module at a time (`bench.js`): Glow, Grade, Output, Flare, Flash guard, Three post, Film shutter, Probe camera, Daytime, Clouds, Gobo, Weather, Precip, Glass rain, Smoke, Fire, Volume noise and Plain. `?m=<id>` opens one.
- FX lab runs the whole stack. The bench draws in raw WebGL2 and three 0.170. Fire draws on its own WebGPU canvas with three 0.186.1 (`firebench.js`). Three post draws on its own three 0.170 canvas (`postbench.js`), on change only. The importmap maps 0.186.1 in a scope, so both load on one page.
- Glass rain's knobs are its roots (`DEV_ROWS.glass`). A toy call (Train Ride, Window seat) drives them through `DEV_WIRES`: each row names only the roots it moves (→ Strip, Trail), with the maths folded under Maths; the roots follow, read-only. No prose in the notes (Tom, 2026-12-06). Module frees the roots. The blend is Train Ride's (`bokeh.js` fog blur, tint, veil) or Window seat's; the toys' cabin light stays out. Bean `stimming-fz7i` moves the blend into `shared/glassrain.js`.
- Glow has a toy picker in place of the pips: one call per main-shelf and Slate toy (`DEV_WIRES.glow`). Its rows are the toy's own: Quality, Slow-frame step, and the like. Strength stays free: each toy mixes its own, not mapped yet. The bench chain runs six levels, as some toys do.
- No prose on the page: no tab intros, no knob notes, no help lines (Tom, 2026-12-06). Labels, numbers and errors only.
- Gobo is about the shadow (Tom, 2026-12-06). Shadow (the mask, first) or Lit wall (plaster in the toy's sun, sky and bounce). Knobs in groups: Shadow (Leaf cover, Softness, Depth, Sun size), Sun, Wind, View. Play runs the wind, Gust sends a front. A card's `groups` puts a heading over its first knob.
- The Gobo card draws the clean filter. Compare, Original filter puts `'v1'` on the left. A card's `compare` lists such entries: key, name, values, right name.
- Compare (Tune): a toy's values on the left of a split, the knobs on the right; drag the line. The toy list is the card's pickable toys.
- Precip, Glass rain and Gobo share one Play clock.
- Precip's Kind loads a `PF_KINDS` preset with its Drops and Light; Light 1 is the toys' light scale (`PF_TOY`).
- Weather draws a road to the hills through `weather(storm, { fog })`: haze and fog by `skHaze()`, cloud greys the sky, fog dims the sun.
- Film shutter (Tom, 2026-12-07: "we'll call this one film shutter") draws on its own WebGPU canvas (`filmbench.js`): a camera sweeping past pillars. Knobs: Frame rate, Frame blend, Shutter, Camera speed. Compare, Planetarium puts the toy's look on the left of the split; two Films read one frame. The readout shows frame ms, trail frames and the drawn fps.
- Probe camera draws on its own WebGPU canvas (`probebench.js`): a planet with sea, land, cloud and an ice cap, a moon, stars. Camera picks a look and loads its preset (`probeFlat`); Filter picks a band and loads its rows (`bandFlat`). The rows are `DEV_ROWS` probe, probeTone, probeFilm, probeFaults and probeBand; band rows are keyed `band.<row>` and the pick is `filter`, as the camera has a row named band. A card's `hide` drops rows: camera rows with no camera, band rows with no filter. Compare, Clean frame puts the frame without camera or filter on the left. The readout shows the camera's frame rate and lines and the drawn fps; the scene draws only when a camera frame is due.
- A WebGPU card loads on first open. Its loop runs only on Play, while its module is open.
- Each module has two tabs, three with `?dev`. Tune: its own test scene and knobs, with a tick per toy value. Toys: each toy that loads it and the values it passes (a wired toy shows its numbers per setting, as levels 5 · Low: 3; a run-time value reads "varies", with its code in the tooltip); a click on a row picks the toy on the card and opens Tune, the ↗ opens the toy. Copies, with `?dev` only (Tom, 2026-12-06): side-by-side checks (Compare) and own copies found in toys.
- More holds All together (every bundle on one window scene, each on a switch) and All checks (every check, Sky included).
- A check runs a toy's own copy (left) beside the shared module (right), raw WebGL2 or a three.js `ShaderMaterial`, with a difference readout.
- A new bundle in `shared/` gets a card in All together. `node tools/stackaudit.mjs --write` writes `data.json`. A card's module file must be in the `FX` list in `tools/stackaudit.mjs`, or its Toys tab stays empty.
- The look is the toy desk's: `../accesslab/desk.css` tokens, one bar, a facts line, the control grid, hairline rows. The page leads with the picture.
- A toy adopts a bundle in its own chat, never from here.
- Controls are the real Signal Stim `sg-` parts from `shared/signal.css`, 44 px tall, inside `.sg-ui`. Never a hand copy (`DESIGN.md`, The Lab Voice Rule).
