# Wing scales (`wingscales/`)

<!-- gen:identity -->
| | |
|---|---|
| Dutch | Vleugelschubben /ˈvløːɣəlˌsxʏbə(n)/ (draft, for Tom) |
| Motto | None |
| Shelf | Lab |
| Stage | concept |
| Series | None |
| Accent | `oklch(0.62 0.19 255)` |
| Sound | No |
| Legacy build | No (Classic builds are gone, 2026-11-30) |
| Signed off | No |
<!-- /gen:identity -->

## Idea

A dive into a blue Morpho, from the whole butterfly through its scales down to one ridge.
The blue is not paint: thin shelves of chitin with air gaps make it.
A drop of spirit fills the gaps; the blue turns green, then dries back (step 3, not built).

## Rules

- The colour comes from the shelf stack in `src/film.ts`; never paint the blue by hand.
- One continuous zoom on one scale; no cuts or slides between stops.

## Direction

- A true Morpho (Tom, 2026-12-13: "True Morpho").
- The drop is the time-based idea (Tom, 2026-12-13: "Yes, the drop").
- The ridge is a cut drawn in colour, not a grey micrograph (Tom, 2026-12-13: "Colour cut").

## Controls

<!-- gen:bar -->
Bar: Signal Stim (`docs/reference/bar.md`), one `bar` spec to `initPage`.

| Group | Holds |
|---|---|
| Choice | None |
| Actions | None |
| Slider | None |
| How to play | Wheel, drag, minus, equals |
| Settings | Quality |
| Dev (`?dev`) | None |
<!-- /gen:bar -->

| Gesture | Does |
|---|---|
| Click or tap | Nothing yet |
| Drag | Tilts the light: the blue slides toward violet and darkens |
| Keys | `-` and `=` zoom |
| Wheel, pinch, tilt | One zoom from the whole butterfly to one ridge's torn face |

## Renderer and libraries

<!-- gen:stack -->
| | |
|---|---|
| Stack type | Shader |
| Tier | Raw WebGL2 |
| Libraries | None |
| Importmap | Word for word |
<!-- /gen:stack -->

The whole view is per-pixel maths seen flat, so raw WebGL2 draws it with no library.

## Shared modules

<!-- gen:shared -->
| Module | Imports |
|---|---|
| `shared/stim.js` | `initPage`, `whenVisible`, `pageReady`, `stage`, `reduced`, `onReducedChange` |
| `shared/intro.js` | `intro` |
| `shared/gl.js` | `TRI_VS`, `program`, `linked`, `tri` |
| `shared/detail.js` | `detail` |
<!-- /gen:shared -->

## How it works

| Part | File | What |
|---|---|---|
| Shelf colour | `src/film.ts` | A transfer matrix over 8 shelf pairs (chitin 70 nm, 55 % filled; gap 147 nm), s and p averaged, three jitters. Dry peak near 475 nm; a gap index of 1.15 moves it near 530 nm. Baked once to a 64 x 32 half-float table: view angle by gap index. |
| Wing | `src/shader.ts` | A male Morpho didius, upper side, from a pinned specimen: two outlines in mm, mirrored; a thin black rim, wider at the fore wing tip; a brown inner fold on the hind wing; dark veins; a scalloped hind wing edge. Far out, the wing is one average colour per pixel. |
| Scales | `src/shader.ts` | Rows of overlapping scales, rows nearer the body on top. One scale lost its tip; its torn edge shows each ridge in cross-section as a fir tree of shelves, with the colour in the gaps. Detail fades by pixel footprint. |
| Loop | `src/main.ts` | Log zoom from 175 mm to 2.4 µm wide. The offset to the torn face shrinks with the width, so the face holds still on screen. Lively only while the zoom or tilt moves. Pixel ratio 1, 0.45 MP at most; a lost context stops the toy with no retry (Tom, 2026-12-13). |

## Changes

- 2026-12-13: Step 1, the scale-to-ridge zoom (bean `stimming-85n4`).
- 2026-12-13: Step 2, the wing stop: the zoom starts on the whole butterfly.

## Attributions

None. Shelf sizes come from published Morpho cross-sections; no assets are used.
