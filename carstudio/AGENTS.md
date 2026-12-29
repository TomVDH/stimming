# Car studio

The studio of the green compact sedan: three levels of detail, paint, dirt, Drive mode and engine sound. A workbench, not a toy.
Moved here on Tom's word, 2026-12-28 ("this is part of the stimmings project"; `stimming-07ey`).
Open `carstudio/` on the dev server. It is not on the public site.

| Path | What |
|---|---|
| `index.html` | The built studio, 45 MB, one file. It loads `engine-sound.js` and nothing else. Never edit it by hand. |
| `engine-sound.js` | The built engine sound. |
| `sound/` | The source of the sound. `node carstudio/sound/build.mjs` writes `engine-sound.js`. |
| `studio/src/`, `studio/page.mjs` | The source of the studio, and the script that packs it. |
| `studio/shared/` | The shared files that the studio has in an older state than `shared/`. A copy, so debt: remove it when the studio builds on `shared/`. |

## Where the model is

The Blender master, the builders, the detail levels and the reference photos are in Tom's Proton Drive, in the car's folder under `PROJECTS/3D/Assemblies`. They are not in this repository.
The studio build needs them: run `python3 Builders/build.py --viewer-only` in that folder.
Then copy its `Viewer/dist/index.html` here and put `<script src="engine-sound.js"></script>` before the last `</body>`.
The page is large, so commit a new build only when Tom accepts it.

## Sound

The sound is off until the switch in Drive mode is on. Only Tom judges it.
`sound/stock2.s16` and `sound/open2.s16` are exhaust responses made with Engine Simulator by Ange Yaghi (MIT, `sound/LICENSE-engine-sim`).
