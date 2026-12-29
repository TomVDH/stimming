# Code standards

Rules for code in Stimming. Terms follow `GLOSSARY.md`. Decisions and history: [[stimming/decisions]].
When this file and the shipped code disagree on a fact, the code wins: fix this file. Code that looks wrong is a bug bean.

## Base

- Plain HTML and JS, moving to TypeScript one toy at a time (Tom, 2026-11-16). One folder per toy: `<id>/index.html`.
- A TypeScript toy keeps its source in `<id>/src/` (entry `main.ts`, strict, its own `tsconfig.json`). `tools/build.mjs` bundles it with esbuild to `<id>/dist/main.js` (git-ignored); the page loads that bundle. Bare imports stay on the importmap. Port steps and type rules: `docs/standards/typescript.md`.
- `package.json` holds dev tools only. The site loads nothing from `node_modules/`.
- A toy page loads only from its own folder, `shared/`, jsDelivr and cdnjs.

## Stack types

A new toy picks one type in its bean, before its first line of code. Use the lightest type that draws the idea.

| Type | Renderer | Pick it for | Reference toy |
|---|---|---|---|
| Sketch | DOM, SVG or Canvas 2D | Shapes, type, a few thousand objects at most | `fidget` |
| Shader | Raw WebGL2, GLSL | Per-pixel maths seen flat | `vortex` |
| Environment | Raw WebGL2 on `shared/environment.js` | A place: sky, water, weather, glass | `foghorn` |
| Scene | three.js r187, WebGL | A camera that moves through lit 3D objects | `glass` |
| Compute | three.js r187, WebGPU and TSL | Over 100k agents, a fluid or a grid sim | `galaxy` |

- Offer WebGPU wherever it helps performance. The renderer guide and costs: `docs/stack.md`.
- Raw WebGL2: a full-screen triangle, `fitCanvas`, `whenVisible`, the site quality. Use `shared/gl.js`.
- three.js: named imports only; dispose geometry, materials and renderer on leave.
- One WebGL context per toy, released on leave.

## Libraries

Tom picked one set. Add no other library, and bump no version, without Tom.

| Role | Library |
|---|---|
| Rendering | Raw WebGL2; three.js r187 (0.187.0): `WebGLRenderer` from `three`, `WebGPURenderer` from `three/webgpu`, TSL from `three/tsl`. Archive toys keep 0.170.0 (Tom, 2026-12-07: "I have decided I want all on r187 -- no matter what") |
| Colour | culori 4.0.1 |
| Sound | Tone.js 15.0.4 |
| Motion | GSAP 3.13.0 (the menu uses the cdnjs UMD build) |
| Noise | simplex-noise 4.0.3 |
| YAML | js-yaml 4.1.0, ShadyOS only, `dist/js-yaml.mjs` by full URL |
| Sound effects | ZzFX 1.3.2, Fireworks only, `zzfx@1.3.2/ZzFX.js` by full URL |

Every toy page that uses them carries this importmap, word for word:

```html
<script type="importmap">
{
  "imports": {
    "three": "https://cdn.jsdelivr.net/npm/three@0.187.0/build/three.module.min.js",
    "three/webgpu": "https://cdn.jsdelivr.net/npm/three@0.187.0/build/three.webgpu.min.js",
    "three/tsl": "https://cdn.jsdelivr.net/npm/three@0.187.0/build/three.tsl.min.js",
    "three/addons/": "https://cdn.jsdelivr.net/npm/three@0.187.0/examples/jsm/",
    "https://cdn.jsdelivr.net/npm/three@0.187.0/build/three.core.js": "https://cdn.jsdelivr.net/npm/three@0.187.0/build/three.core.min.js",
    "https://cdn.jsdelivr.net/npm/three@0.187.0/build/three.tsl.js": "https://cdn.jsdelivr.net/npm/three@0.187.0/build/three.tsl.min.js",
    "culori": "https://cdn.jsdelivr.net/npm/culori@4.0.1/+esm",
    "tone": "https://cdn.jsdelivr.net/npm/tone@15.0.4/+esm",
    "gsap": "https://cdn.jsdelivr.net/npm/gsap@3.13.0/+esm",
    "simplex-noise": "https://cdn.jsdelivr.net/npm/simplex-noise@4.0.3/+esm"
  }
}
</script>
```

- One block for every three.js toy, WebGL and WebGPU. A WebGPU toy imports `WebGPURenderer` and node materials from `three/webgpu` and TSL from `three/tsl`; there is no scope.
- Keep the two remap lines. The WebGPU build imports `./three.core.js` and `./three.tsl.js` by URL; without them TSL loads twice (spike `stimming-3gal`, `shaderbench/spikes/r187.html`).
- Both builds share one core, so an object made with `three` draws in `WebGPURenderer` too.
- The move to r187 goes one toy per commit (plan: `docs/plans/fx-one.md`). A toy not moved yet keeps its old block; `node tools/threeaudit.mjs --todo` lists them. Raw WebGL2 pages change their importmap text only when a chat next touches them. Archive toys keep the 0.170.0 block.
- A page that preloads three preloads `three.module.min.js` and `three.core.min.js`: the build is two files now.
- `shared/stim.js` imports culori by the same URL, so it loads once.
- A bump: Tom's yes, a chore bean, one library at a time. Its reference toy proves it with a same-frame check. Then every importmap changes in one commit. The r187 move is the exception: one toy per commit, and look drift is accepted (Tom, 2026-12-07).

## Shared code

- `shared/` holds the shell and the shared modules. Rules for working there: `shared/AGENTS.md`.
- The shell's API and types live in `shared/stim.ts`. Read it; this file lists no exports.
- A toy chat that needs a change in `shared/` opens its own bean and gets Tom's yes first.
- A toy adopts a shared module in that toy's own chat, never from a workbench chat.
- One module at a time. A reference toy proves it first. The audit order: `docs/code-health.md`.
- Module controls (Tom, 2026-12-06: "a root list of master controls ... wire these root controls into semantic labels such as 'train speed' ... an info label as to which root settings are used"). `DEV_ROWS` in `shared/devrows.js` lists each module's roots: its arguments, once. `DEV_WIRES` lists each toy's semantic controls: its rows, the roots it fixes, and one formula per driven root. Shader bench shows each semantic row with only the roots it moves; its formulas fold under Maths. No prose in the notes (Tom, 2026-12-06: "NO ... EXPLANATIONS IN THE INFO QUIPS"). The roots follow. Pane drops is the pilot; Glow is the second card. A call may leave a root free, with the reason. `tests/devwires.test.mjs` checks every call.
- Small-scale volumetric smoke, fog, steam or cloud uses Fire's smoke shading (`shared/fire.js`, `volume()`). Tom, 2026-11-23: "whenever we use volumetric clouds or smoke etc on smaller scale -- that shader comes in". A raw WebGL2 toy copies the lighting as a marked `K3 lighting` section; start from `cloudbottle/scene.js`. Its fluid port is `cloudbottle/fluid.js`.

## Toy page

- Controls: Signal Stim. The toy passes one `bar` spec to `initPage`; the shell builds every control. Spec: `docs/plans/bar-v3.md`.
- Never build a new page on the old bar. Never restyle the shared bar from a toy.
- A control outside the bar (a lab, a desk, an overlay) uses the real `sg-` parts from `shared/signal.css` inside `.sg-ui`: 44 px, slab caps, the hover flash, a held pick in the toy's ink. Never hand-copy a part. Rule: `DESIGN.md`, The Lab Voice Rule.
- A heavy toy reports load progress: `stage(name)` and `buildSteps(n, notes)` in `shared/stim.js`. Notes name each step in plain words; the intro shows them above the load line.
- A toy that adopts `toyLoad()` (`shared/stim.js`) uses it for the whole load and writes no `ready` promise, no cap and no fail function of its own: `step()`, `breathe()`, `ready()` after one drawn frame, `fail(err)`, `extras(fn)`, `busy(promise)`. Star Chart is the reference (`stimming-jhy7`); each toy adopts in its own bean.
- Settings persist under `stimming.<id>.<key>`.
- Never build a toy's own Quality chips. Size canvases with `fitCanvas()` or `pixelRatio()`; call `onQuality(resize)`.
- A toy may keep its own Low tier in front of Standard.
- Sound: Web Audio, muted by default (Star Chart plays by default: Tom, 2026-11-25), starts after a gesture, remembered in `stimming.<id>.sound`. Tone.js comes from `audioKit()`: `await kit.tone()`, connect to `kit.out`.
- Delayed sound runs on the audio clock (`ac.currentTime + delay`), keeps a handle per node, and cancels when the tab hides.
- Pointer: a press becomes a drag after 8 px or a hold after 260 ms; otherwise a tap. Capture on press; `pointercancel` and `lostpointercapture` end every gesture.

- Fonts: B612 and Iosevka Term Slab only (Gabarito retired, Tom, 2026-11-30). Iosevka Charon (300, 400, 500, 700) is installed too; only S 4417 b's intro uses it, and Tom decides where else (2026-12-23). The old papers in that intro use La Belle Aurore, Nothing You Could Do and Workbench from `gasgiant/fonts/`, and the device's Times New Roman (Tom, 2026-12-23: "get better fontage", "workbench for the endless data readouts", "scientific papers have times new roman"). Font swapping and regular-case trials live in Font Forge (`accesslab/type.html`); `?fontflip` wiring was removed (Tom, 2026-12-01).

## Controls

Tom's rulings, 2026-12-06 (the controls audit, epic `stimming-a5rs`). Toys move to these rules one at a time, in their own beans.

- How to play lists every input: each action key, each choice key, each key the toy binds itself. `node tools/helpcheck.mjs` reports a gap.
- Help rows: one input and one instruction per row, verb first. The key is in the keycap, so the words do not repeat it. Input words come from the shell's list (`POINTER_WORD` in `shared/stim.ts`). Write click and drag; the shell gives the touch word.
- Reserved keys:

| Key | Means on every toy |
|---|---|
| Space | The toy's main verb, a press or a hold |
| Enter | The same as Space, or picks the focused thing |
| Esc | The shell's: it closes a sheet, the tray, Dev or the gate. A toy never binds it |
| 1 to 9, 0 | Pick the bar's choice options, in order |
| ← → ↑ ↓ | Move, aim or select inside the toy |
| R | Reset: back to the start. Nothing else |
| C | Clear: empty what the player added. Nothing else |
| S | Shuffle. Nothing else |
| Shift | A modifier: more, finer or faster |
| Ctrl, Cmd, Alt | Never bound |

- Any other action takes the first free letter of its label.
- Verbs: Clear empties, Reset returns to the start, Shuffle randomizes, `+ Noun` adds. New, Restart and Rebuild become Reset or Shuffle.
- Reset is always in Settings. The bar shows a Reset action only after the player changes the scene, last among the actions (`stimming-3gjv`).
- Reset glyph: one turnaround arrow, drawn once in the shell, to the right of the word. The bar action and the Settings row use it; a toy never draws its own.
- Camera words: View picks a viewpoint. Camera is only for auto-follow or auto-cut. Lens is focal length. Zoom is a slider, and the wheel zooms too.
- V cycles the view. Home resets the view. A toy that uses V or 0 for something else moves it.
- Shared labels: "Time of day" for the time slider, "Speed" for pace, "Wind" and "Weather" as they stand.
- Costly light has the same switches in every toy that has it: Global illumination, Ambient occlusion, Ray tracing, Screen reflections, in that order, under the Settings head "Advanced graphics". Tom, 2026-12-27: "ensure that RTX / GI / SSAO are separate settings under advanced graphics (need to find a way to gracefully standardize this for every toy". Make them with `makeGraphics()` from `shared/graphics.js` and pass its rows as the bar's `graphics`; never write such a row by hand. A level of detail sets them all, with `preset()`. Transit hub is the reference.
- Film rows (Letterbox, Tilt-shift, Glow) sit in one Settings group, "Film", with fixed names and order in every toy that has them.
- A key that changes what the toy is has a bar action, a choice option or a Settings row. A small extra may stay keyboard-only; `access.motor` then lists `keys`.
- A right-click verb has a long-press form. A double-click verb has a second way in. The wheel is for zoom only.
- The intro's gate shows for `flash: "strobe"` and `gate: "on"` only, as `docs/plans/access.md` says. While it shows, it takes every key. The shell still gates `motion: "strong"` toys and lets keys through until `stimming-q5bo` and `stimming-k3yh` land.
- Toy keys go through a shell key handle that skips modifiers, repeats, text fields, open sheets and the gate. The handle comes with `stimming-k3yh`; until then a toy's own `keydown` handler does these checks itself.

## Builds

- A toy has one page: `<id>/index.html`. There are no Classic builds (Tom, 2026-11-30: "we will sunset and take off any of the classic variations -- ALL of them").
- A port replaces the old page; git keeps the history.
- A Compute toy with no `navigator.gpu` shows its still and one line.
- Minify is elective and off (Tom, 2026-11-30: a full check comes first). `tools/minify.mjs` minifies the assembled site; Pages runs it only when the repo variable `MINIFY` is `on`. `MINIFY=1 npm run build` minifies TypeScript bundles. Never commit minified source.

## `toys.json`

- The one source for each toy's name, Dutch name, IPA, motto, help quip, number, series, release stage, toy version, emblem, accent, sound, access record, access support flag, tech tags, tier and lab tag. Add a new toy here.
- One entry per toy, every field present, in this order: `name`, `nl`, `ipa`, `tag`, `tagNl`, `helpQuip`, `number`, `series`, `stage`, `version`, `emblem`, `accent`, `sound`, `access`, `a11y`, `tech`, `tier`, `sub`. Use null, not a missing key.
- `tier` is Tom's tier: `"S"`, `"A"`, `"B"`, `"C"` or null (`docs/tiers.md`). Only Tom sets it. `tech.tier` is a different thing: the renderer.
- `helpQuip` is the help's small intro quip: the `?` key shows it first, before the controls (Tom, 2026-11-30). It is not the motto. Null opens straight on the controls.
- `stage` is `"concept"`, `"alpha"`, `"beta"` or null. In the Lab, it wins over the name tag's `.alpha` or `.beta` class.
- `a11y` is the toy's support for the site's Access and Calm settings: `"full"` honours both, `"partial"` some, `"none"` neither. Absent means none (`docs/plans/access.md`, section 3).
- `"archive": true` takes a toy off both shelves; it shows only in the Archive section of All Toys. Only Tom archives a toy.
- `access` is the toy's access record (`docs/plans/access.md`, section 2); the intro shows its flags. `tech` comes from `node tools/techtags.mjs --write`; never edit it by hand.
- Main shelf first by number, then the Lab by name.
- `version` is a string. Main shelf toys start at `"1.5"`; Lab toys hold null.
- Docs carry no counts or lists of toys. `toys.json` is the list.

## Frame loop and performance

| State | Rule |
|---|---|
| Lively (input, or an event in flight) | Full frame rate |
| Drifting (ambient motion only) | 30 fps |
| Asleep | 60 s after the last input, ease to a stop over 2 s; the loop stops. Input wakes it. |
| Hidden | The loop and the sim clock stop at once (`whenVisible`) |
| Reduced motion | No ambient drift; gestures still answer, more softly |

- Budgets: 30 fps or better. First frame under 3 s on a cold load (`tools/loadtime.mjs`). Toy's own files (Tom, 2026-11-27): stay under 2.5 MB recommended, 5 MB comfortable max, and up to 7.5 to 10 MB for S-tier or statement pieces (replaces the 1 MB cap). Idle: no rAF loop and no running audio nodes.
- S 4417 b has a 15 MB allowance as a Supra S toy.
- A toy that idles on purpose uses `shared/slowtv` (calm, run-out, sleep). It never writes its own idle timer.
- Slow-frame step: after 4 s, a frame-time average above 1/38 s for 2 s steps down one rung (pixel ratio, then effect buffers, then counts). It never steps up live and never writes `stimming.quality`. A toy may remember its rung per device and lower it after sustained fast frames, for the next visit only (Tom, 2026-11-25). On High it falls back to Standard.
- Same frame: a shift of 1/255 on a few pixels. A larger change needs Tom's look.

## Windows loads

Windows compiles each shader through Direct3D, seconds apiece. A page that ignores this stands still for a minute or more. It has happened to toy after toy (Tom, 2026-12-28: "We have documented this so many fucking times").

1. **Compile before the first draw.** Set the size, camera, lights, shadows and render targets. Then `await renderer.compileAsync(scene, camera)`, then draw. A page on `shared/screenlight-tsl.ts` awaits its `ready()`. A diorama on `shared/diorama/boot.ts` has this already. `tests/compile-rule.test.mjs` fails a new page that skips it.
2. **Compile what the frame draws.** A new light, output count, render target, tone curve or projection makes another shader of every material. A draw before the scene is complete builds the whole set twice.
3. **Compile side by side, and compile hidden parts too.** three.js 0.186 compiles one shader after another: wrap the compile in `compileTogether()` from `shared/warmdraw.ts`. Then `warmDraw()` compiles shadows, passes and hidden parts, which `compileAsync()` leaves out. For a plain `compileAsync()`, turn `frustumCulled` off for the compile, and show what the first cut or click needs.
4. **Few and small shaders.** Materials that differ in numbers share one shader and take uniforms. Each heavy function has one call. An opaque part needs no colour for its shadow: call `solidParts()` of `shared/solidparts-tsl.ts`. Loops take uniform bounds. Noise is the worst cost: 36 calls of `mx_noise_float()` took 10 s, the same noise from `shared/noisetable-tsl.ts` 1 s (Sigma, 2026-12-28). An effect that is off stays out of the shader until its first use. On WebGL2 a large shader writes one image: Direct3D compiles one with three images again at its first draw, 10 s each in East Van.
5. **Keep the page moving.** Firefox and Zen stop the page at the first question about a shader: call `softCompile()` from `shared/softcompile.ts` before the first WebGL2 context. They still compile one shader at a time, so only fewer and lighter shaders shorten their wait. A scene builds in steps with `await breath()` from `shared/breath.ts` between them.
6. **Show a light shader first when the full one is still slow.** Sonder does this. The change is visible, so ask Tom.
7. **Time it on Windows with a cold cache before you call it done,** in Chrome and in Zen. A Mac or a warm cache shows nothing.

## Errors

- Wrap `step()` and `render()` in `try`/`finally`.
- Raw WebGL2 toys handle context loss with `onContextLoss` from `shared/gl.js`. three.js toys listen for `webglcontextlost`.
- Any boot failure (CDN, shader compile, device) shows the stage's `.fail` line. Never a blank stage or a stuck intro.
- The console stays clean at load and in play. A known warning carries a comment.

## Files and names

- A toy id is its folder name and its `toys.json` key: lowercase, one word.
- A new toy starts in `<id>/src/main.ts` (`docs/standards/typescript.md`, Scope). An old toy keeps its inline script until it is ported.
- Dev pages: `spike-*.html`, `probe-*.html`, `lab.html`, all `noindex`. A probe page goes when its check ends. Pages does not publish them (`stimming-80x7`).
- Handwritten `shared/*.js` files carry `// @ts-check` and JSDoc on their exports. The core shell, live menu and UI timing build from sibling TypeScript sources without bundling. A new shared FX module is TypeScript too (`docs/standards/typescript.md`, Shared FX modules). `npm run check` checks the site, strict shell and menu projects, and each TypeScript toy.
- Prettier and ESLint (`stimming-chp1` sets them up) run only on files a chat creates or owns. Never reformat a shared or old file whole.

## Comments

ASD-STE100, double density: one fact per line, twelve words or fewer, active voice, present tense. A why-comment stays; a comment that restates the next line goes. Full register: `.claude/rules/adjudant-code.md`.

## Assets, privacy, browsers

- Procedural first. A downloaded model, texture, sound or font needs Tom's yes (file, source, size, licence) and a row in `CREDITS.md`.
- No analytics, cookies or trackers. `localStorage` holds settings only.
- Scripts come from jsDelivr and cdnjs only, at pinned versions. Each page carries a Content-Security-Policy meta tag (`stimming-oqrt` rolls it out).
- Support: the latest Chrome desktop, Safari desktop, iOS Safari and Firefox.
- Never use brand names for toys. Exceptions: Domino Day, Strandbeest, and Zena for now.
