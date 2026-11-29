# modlab/

Workbench for the shared modules against the toys that use them. `noindex`. Plan: `docs/plans/modulelab.md`. Bean: `stimming-eard`.

- Glow, grade and output run on one test scene. The Daytime tab draws its own street scene from `dayAt()`, with the same post chain. The Clouds tab marches a test deck at half size; its phase knobs run a lab copy of `clPhase()`, and Module defaults give the shipped maths. The Smoke tab lights a test plume with `smLight()` and `smPhase()` at half size. The Precip tab draws instanced drops with `precipfield.js`; only its Play button runs a frame loop. A tab shows one module's knobs; each module switches on and off on the picture.
- The Plain tab lists each export of `gl.js`, `detail.js` and `loadwatch.js`, read from the toys' imports.
- Each slider carries a tick per toy at the value that toy passes. Blue is the main shelf. Red runs past the slider. A click on a tick loads that toy's values.
- Own copies list the toys that keep their own code for the module, with file, line and source.
- `data.json` comes from `node tools/stackaudit.mjs --write`. Never edit it by hand.
- The lab draws on a change only, except while Precip plays. It changes no file in `shared/`.
- A toy adopts a module in its own chat, never from here.
