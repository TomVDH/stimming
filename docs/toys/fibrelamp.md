# Fibre lamp (`fibrelamp/`)

<!-- gen:identity -->
| | |
|---|---|
| Dutch | None yet |
| Motto | None yet |
| Shelf | Lab |
| Stage | alpha |
| Series | None |
| Accent | `linear-gradient(100deg, oklch(0.7 0.24 15), oklch(0.72 0.2 280))` |
| Sound | Yes, muted by default |
| Legacy build | No (Classic builds are gone, 2026-11-30) |
| Signed off | No |
<!-- /gen:identity -->

## Idea

A fibre optic spray lamp in a dark room. A finger runs through the spray; the fibres part round it and spring back. A gel wheel turns under the bundle, and each fibre you push falls out of colour step, then drifts back.

## Rules

- The fibres glow along their length (sideglow), dimmer than the tips (Tom, 2026-12-13: "Sideglow too").
- The brush is a finger that weaves through the fibres, not a smear (Tom, 2026-12-13).
- The fibres bend as smooth elastic stalks; they never crease (Tom, 2026-12-13).

## Direction

- Full fidelity (Tom, 2026-12-13: "full fidelity pass here -- absolute max").
- Reference: photos of real spray lamps: a narrow nozzle, a fountain of strands that droops, bright tip dots, a cone base.

## Controls

<!-- gen:bar -->
Bar: Signal Stim (`docs/reference/bar.md`), one `bar` spec to `initPage`.

| Group | Holds |
|---|---|
| Choice | None |
| Actions | Puff (Space) |
| Slider | None |
| How to play | The help quip, then the controls in caps |
| Settings | Quality |
| Dev (`?dev`) | None |
<!-- /gen:bar -->

| Gesture | Does |
|---|---|
| Drag | A finger runs through the spray |
| Click or tap | Nothing |
| Keys | Space: a puff on the whole spray |
| Wheel, pinch, tilt | None |

## Renderer and libraries

Raw WebGL2. No library.

## Shared modules

`glow.js` (`bloomChain`), `gl.js` (programs, targets), `stim.js` (`audioKit`, `fitCanvas`), `intro.js`.

## Files

`index.html`, `src/main.ts`, `tsconfig.json`. The build writes `dist/main.js`.

## Render pipeline

1. CPU sim, position-based: 560 fibres of 13 nodes each, packed in the ferrule on a sunflower spiral. Springs pull each node to its rest arc. Symmetric distance constraints hold the segment lengths; a span constraint gives bending stiffness. Velocity comes from each node's move, capped at 1 m/s.
2. The finger: a rod along the view ray. Each segment that it overlaps on screen is pushed out of it; fast strokes take up to 16 hops. A node more than 6 cm from rest slips off.
3. Fibres: Catmull-Rom curves on screen, 3 pieces per segment, drawn as soft ribbons. Light leaks at the root and at new bends.
4. Tips: point sprites. A tip that faces the lens is brightest. The depth of field makes near and far tips into lens discs.
5. Bloom: the shared chain, six levels.
6. Final pass: the base is raymarched (a plinth, a glitter acrylic cone, a chrome collar), on a glossy desk that reflects the spray, with a lamp-lit wall. Then ACES tone, a vignette and grain.

## Sound

A hiss of fibres: looped noise through a high-pass and a band-pass filter. Its level follows how many fibres the finger pushes. It is muted by default and starts after a gesture.

## Quality and performance

- GPU safety: `fitCanvas` starts at 0.45 MP and pixel ratio 1. After 60 clean frames it climbs to 1.2 MP, then 2.4 MP. `onQuality` resizes.
- A lost context stops the toy and shows the `.fail` line; it never retries.
- Lively (finger down, or fibres in motion): full frame rate. Drifting (the wheel and the base turn): 30 fps. 60 s after the last input the wheel eases to a stop over 2 s, then the loop stops. Hidden: stops.
- Reduced motion: the wheel and the base hold still; the finger still works.

## State and storage

`stimming.fibrelamp.sound` (the shell).

## Attributions

None.

## Tests and QA

`npm run check` passes for the toy. Seen in the in-app pane before the fidelity pass. After that, WebGL went down in the pane; Tom checked the later passes in his browser.

## Known issues

- Not checked at 1280 px, 375 x 812 or 812 x 375.
- Fibres behind the base draw over it.
- No favicon, emblem, Dutch name or motto yet.

## Legacy build

None.

## History

- 2026-12-13: MVP, then a full fidelity pass: a 3D camera, a raymarched base, a desk reflection, a finger that weaves through the fibres, smooth bends, the hiss (bean `stimming-p474`).
