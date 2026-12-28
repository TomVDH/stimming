# Wave mode: light as waves, a shared 2D wave solver

Status: module, card, Dev rows and Waves view built; tiers and guards open · Beans: `stimming-wl8s` (this plan, draft), `stimming-7nhw` (the spike, done), `stimming-mu4k` (Prism's pass)

Tom, 2026-12-13: "lets do a mini spike first", then "Yes, plan it".
The spike is `prism/wavespike.html`: a 2D FDTD of one prism in 9 wavelengths. It settles in 1.8 s at 640 x 400 cells.

## What the user sees

The View tray gets one more option: **Waves**.
The table shows the light as waves, not rays. While it builds, the wave front moves across the table, one colour at a time. After 2 to 4 s the picture is steady: the colour fan, fringes where beams cross, and soft light at the edges of shadows.
A drag shows the rays at once. When the drag stops, the waves build again. A steady picture does no work.

## Scale

Real light is too small to model on a table. The wavelength is 12 cells at 550 nm, so a prism is about 25 wavelengths wide.
Fringes and diffraction show at a large scale. The physics is correct in form, not in size. The annex says so in one plain sentence.
Real dispersion is too small at this scale. The solver uses Prism's widened glass table (`NIG`), as the ray view does.

## The shared module: `shared/photon2d.ts`

A new shared effect (rule 3: its own bean, Tom's yes). It follows `fluid2d.ts`: raw WebGL2 on `gl.js`, no three.js.
Chladni, Wave machine and Sonar could use it later. None is moved in this plan.

| Part | What it does |
|---|---|
| Solver | TMz Yee grid: Ez in one float texture, Hx and Hy in another. Courant 0.5. A sponge layer at each edge. |
| Medium | A material texture from the caller: glass index per cell, coverage for smooth edges, a conductor flag (mirrors), an absorber flag (pads). `n(lambda)` per glass comes from a uniform table. |
| Sources | Line sources across a beam, Gaussian in width, with a soft start. Up to 4 at a time. |
| Runs | One wavelength per run. Warm up, then average Ez squared over a few periods. Each run adds its intensity, times the wavelength's colour, to a colour texture. |
| Output | The colour texture, the live field for the build animation, and a `settled` flag. |
| API | `createPhoton2D(gl, { width, height })`, `.medium(canvas)`, `.sources([...])`, `.wavelengths([...])`, `.step(budgetMs)`, `.restart()`, `.colour`, `.field`, `.settled`, `.dispose()`. |
| Card | FX lab `shaderbench/?m=photon2d`: the spike scene, with prism, slit and double slit. |
| Dev rows | A `Photon2D` group in `shared/devrows.js`: cells per wavelength, wavelength count, steps per frame, exposure, sponge width. Per-toy values in `shared/fx-presets.js`. |

The solver runs on its own small WebGL2 canvas. Prism copies that canvas into its beam composite as a texture, only while the picture changes. Two contexts keep three.js state and raw GL state apart.

## Prism's part

1. The material canvas: draw each piece with the existing `glassPath` into a canvas at grid size. Glass writes its glass index, mirrors the conductor flag, pads the absorber flag.
2. Sources from the lamp: white light is 9 to 12 wavelengths; a laser is 1; a flame lamp is its own lines.
3. Restart on any change to a piece, the light or the glass. The ray view shows during a drag.
4. Composite: the wave colour through Prism's existing output, under the glass bodies and rims.
5. Tiers: High 0.4 MP and 12 wavelengths, Standard 0.25 MP and 9, phones 0.12 MP and 6.
6. Guards: a lost context falls back to the ray view. Reduced motion shows only the steady picture, with no build animation.

## Steps

1. Bean for `shared/photon2d.ts`; Tom's yes before the first edit (rule 3).
2. The module and its FX lab card, from the spike. Check the card in the pane.
3. Dev rows and the presets entry.
4. Prism: the Waves view, the material canvas, the sources, the composite.
5. Tiers and guards; a pane check at three sizes.
6. Docs: `shared/AGENTS.md` Files row, `docs/standards/shared-fx.md` map, `docs/toys/prism.md`.

## Open with Tom

- The yes for the shared module.
- The name of the view: "Waves".
