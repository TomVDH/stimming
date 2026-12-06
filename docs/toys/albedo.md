# Albedo (`albedo/`)

Named by Claude, kept by Tom, 2026-11-30 ("Keep Albedo"). Bean `stimming-rdgr`.

| | |
|---|---|
| Dutch | Albedo /ɑlˈbeːdoː/ |
| Motto | None |
| Shelf | Lab |
| Stage | None |
| Series | None |
| Accent | `oklch(0.92 0.04 230)` |
| Sound | No |
| Signed off | No |

## Idea

Tom, 2026-11-30: a city of white, a sweeping and dense megacity skyline.
It is close to the far-city work in Leaky condo (`tarpwrap/`).
Little interactivity: a couple of small animations. It is likely the last XXXXL toy.

## Now

A first look, a spike (Tom, 2026-12-06: plan approved). Scene type: three.js 0.170, TypeScript.

- The city is the shared Megacity (`shared/megacity/`) as it is: every district, no air props, seed 90210.
- The look is Albedo's own day material in place of the Megacity's night shader. No `shared/` edit.
- A still frame. It draws on load, resize, a quality change or a Dev row; no frame loop.
- The sky is `shared/atmosphere.js` at 17:00 on 21 June in Brussels. The sun stands behind the camera, to the left.
- Dev rows under `?dev`: Light (hour, exposure, seeing, white haze, bounce fill), Camera (height, turn, tilt, lens), Lock in (Copy view JSON), City (Giants).

| File | What |
|---|---|
| `albedo/src/main.ts` | Boot, the bar and Dev rows, draw on demand |
| `albedo/src/setup.ts` | Stage, canvas, renderer, intro, the shared uniforms `U` |
| `albedo/src/sky.ts` | The day sky in two passes (one scatter, second bounce); `light()` sets sun, sky fill, bounce, glass and haze from `atmosphereAt` |
| `albedo/src/city.ts` | `makeCity(giants)`: the Megacity, its meshes moved to the white day material, a 60 km ground slab |
| `albedo/src/view.ts` | The roof camera at the fan's root; `CAM` holds height, turn, tilt, lens |

## Open

- Tom's verdict on the spike: do the construction-site models read as Albedo in white? Giants on or off?
- Strict type check: `shared/megacity/*.js` fails strict mode, so the toy has no `tsconfig.json` yet. The fix is type shims in `shared/megacity/`, which needs its own bean and Tom's yes.
- A finished-building kind, coral accents, the small animations.
- A live menu icon (icons react to the pointer).
- A favicon: `shared/favicons/albedo.png` is missing, so the page logs one 404.
