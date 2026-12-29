# Salt flat (`saltflat/`)

<!-- gen:identity -->
| | |
|---|---|
| Dutch | None yet |
| Motto | None yet |
| Shelf | Lab |
| Stage | alpha |
| Series | None |
| Accent | `linear-gradient(100deg, oklch(0.86 0.06 250), oklch(0.84 0.07 20))` |
| Sound | No |
| Legacy build | No (Classic builds are gone, 2026-11-30) |
| Signed off | No |
<!-- /gen:identity -->

## Idea

A thin sheet of water on a salt flat mirrors the sky. A drag breaks the mirror into ripples; it heals to glass. Left alone, the day turns slowly into a night of stars above and below.

## Rules

- Keep the hour automatic: no hour picker (Tom, 2026-12-13).
- Keep the flat empty: a thin far range and salt ridges only; no figure or object (Tom, 2026-12-13).

## Direction

- Eye level, a level horizon a little under the middle (Tom, 2026-12-13).
- Reference: flooded Salar de Uyuni photos on Wikimedia Commons.

## Controls

<!-- gen:bar -->
Bar: Signal Stim (`docs/reference/bar.md`), one `bar` spec to `initPage`.

| Group | Holds |
|---|---|
| Choice | None |
| Actions | None |
| Slider | None |
| How to play | The help quip, then the controls in caps |
| Settings | Quality and Reset |
| Dev (`?dev`) | None |
<!-- /gen:bar -->

| Gesture | Does |
|---|---|
| Click or tap | Drops one ring |
| Drag | Draws a wake of ripples |
| Keys | None |
| Wheel, pinch, tilt | None |

## Renderer and libraries

Raw WebGL2. No library.

## Shared modules

`sky.js` (day sky, clouds, the night gradient), `daytime.js` (`dayAt`), `water.js` (`wtFoot`, `wtFresnel`), `gl.js` (programs, targets), `stim.js`, `intro.js`.

## Files

`index.html`, `src/main.ts`, `tsconfig.json`. The build writes `dist/main.js`.

## Render pipeline

1. Sim pass: a 384 x 384 wave-equation height field over a 32 m square, two steps a frame.
2. Scene pass: a lens-shifted eye ray hits the water plane, the sim slope bends the normal, the reflection reads the sky.
3. Night: the toy's own sky: three star layers, a dusty Milky Way with rifts, a near-black ground. The salt goes dark so the mirror holds the stars.
4. Under the water: white salt with Voronoi crust ridges, faded where a pixel spans a cell.

## Sound

None.

## Quality and performance

- GPU safety (Tom, 2026-12-13): the first frames run at 0.45 MP and pixel ratio 1; after 2 s with no lost context, 1.4 MP. `onQuality` resizes.
- A lost context stops the toy and shows the fail line. It never retries by itself.
- Lively (touch, or under 7 s after it): full frame rate. Still water: a frame every 250 ms for the turning sky. Hidden: stops.
- Reduced motion: the hour holds still, so still water does no frame work.

## State and storage

None stored. `?hour=N` starts the clock at hour N, for checks.

## Attributions

None.

## Tests and QA

Checked in the in-app pane at the pane size: noon, golden hour, 23 h, drag and click ripples.

## Known issues

- The 250 ms tick runs past the 60 s sleep rule, so the day can turn. Tom to rule.
- Not checked at 1280 px, 375 x 812 or 812 x 375.
- No favicon, emblem, Dutch name or motto yet.

## Legacy build

None.

## History

- 2026-12-13: MVP: mirror, ripples, turning day (bean `stimming-wua4`).
