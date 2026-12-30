# Code standards

How a toy is built: renderer, libraries, loading, performance, errors.
Terms follow `GLOSSARY.md`. Controls: `controls.md`. Shared effects: `shared-fx.md`. Why a rule holds: `docs/decisions.md`.
When this file and the shipped code disagree on a fact, the code wins: fix this file. Code that looks wrong is a bug bean.

## Base

- Plain HTML, CSS and TypeScript. One folder per toy, one page: `<id>/index.html`.
- The source is `<id>/src/main.ts`, strict. `tools/build.mjs` bundles it to `<id>/dist/main.js` (git-ignored). Rules and port steps: `typescript.md`.
- An old toy may still hold an inline script. It moves when Tom picks it.
- A toy page loads only from its own folder, `shared/`, jsDelivr and cdnjs. The site loads nothing from `node_modules/`.

## Renderer

WebGPU first, for every toy that draws with a shader. The same code runs on three.js's WebGL2 backend as the fallback.

| Type | Draw with | Pick it for |
|---|---|---|
| Sketch | DOM, SVG or Canvas 2D | Shapes, type, a few thousand objects at most. No shader |
| Shader | `WebGPURenderer`, TSL, one full-screen quad | Per-pixel maths seen flat |
| Environment | `WebGPURenderer`, TSL, the shared sky and weather | A place: sky, water, weather, glass |
| Scene | `WebGPURenderer`, node materials | A camera that moves through lit 3D objects |
| Compute | `WebGPURenderer`, TSL compute | Over 100k agents, a fluid or a grid sim |

- Name the type in the toy's bean. Use the lightest type that draws the idea.
- Start the renderer through `shared/backend.js`: `forceGL()` picks WebGL2 for Firefox, Zen and `?gl`; `startRenderer()` starts either one. Example: `depanneur/src/view.ts`.
- Both backends show the same scene and the same controls. Check `?gl` and `?gpu`.
- A Compute toy that cannot run on WebGL2 shows its still and one line.
- An existing raw WebGL2 or `WebGLRenderer` toy stays as it is until Tom picks it. Work on such a toy does not swap its renderer unasked. A raw toy uses `shared/gl.js`.
- One GPU context per toy. Dispose geometry, materials and renderer on leave.
- Costs of each renderer: `docs/stack.md`.

## Libraries

Tom picked one set. Add no other library, and bump no version, without Tom.

| Role | Library |
|---|---|
| Rendering | three.js r187 (0.187.0): `three/webgpu` and `three/tsl`. Archive toys keep 0.170.0 |
| Colour | culori 4.0.1 |
| Sound | Tone.js 15.0.4 |
| Motion | GSAP 3.13.0 (the menu uses the cdnjs UMD build) |
| Noise | simplex-noise 4.0.3 |
| YAML | js-yaml 4.1.0, ShadyOS only, `dist/js-yaml.mjs` by full URL |
| Sound effects | ZzFX 1.3.2, Fireworks only, `zzfx@1.3.2/ZzFX.js` by full URL |

Every toy page that uses them carries this importmap, word for word. Copy it from here, never from another toy:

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

- One block serves WebGL and WebGPU. Named imports only.
- Keep the two remap lines: without them TSL loads twice.
- The move to r187 goes one toy per commit. `node tools/threeaudit.mjs --todo` lists the toys still on an old version. A raw WebGL2 page changes its importmap when a chat next touches it.
- A page that preloads three preloads `three.module.min.js` and `three.core.min.js`.
- A bump needs Tom's yes and a chore bean, one library at a time. A reference toy proves it with a same-frame check.

## Loading

First visit, cold cache, on the Windows computer, from the click to the first picture:

| Toy | Limit |
|---|---|
| Any toy | 5 s |
| A big scene: every S tier toy, Transit hub, East Van, Dépanneur, Sonder | 20 s |

- The page never freezes while it loads. The intro keeps moving and the tab answers.
- Every toy loads through `toyLoad()` of `shared/stim.js`: `step()`, `breathe()`, `ready()` after one drawn frame, `fail(err)`, `extras(fn)`, `busy(promise)`. The toy writes no `ready` promise, cap or fail function of its own. Example: `starchart/src/main.ts`.
- Name each step in plain words. The intro shows it above the load line.
- Compile every shader before the first draw: set size, camera, lights, shadows and targets, then `await renderer.compileAsync(scene, camera)`, then draw.
- Few and small shaders: materials that differ in numbers share one shader and take uniforms.
- An effect that is off stays out of the shader until its first use.
- Bake what does not change. Fetch in parallel. Load what the first picture does not need in `extras()`.

Toy files: under 2.5 MB is best, 5 MB is the comfortable limit, 7.5 to 10 MB is for S tier. S 4417 b may use 15 MB.

## Frame loop and performance

| State | Rule |
|---|---|
| Lively (input, or an event in flight) | Full frame rate |
| Drifting (ambient motion only) | 30 fps |
| Asleep | 60 s after the last input, ease to a stop over 2 s; the loop stops. Input wakes it. |
| Hidden | The loop and the sim clock stop at once (`whenVisible`) |
| Reduced motion | No ambient drift; gestures still answer, more softly |

- 30 fps or better. Asleep: no frame loop and no running audio nodes.
- A toy that idles on purpose uses `shared/slowtv` (calm, run-out, sleep). It never writes its own idle timer.
- Size canvases with `fitCanvas()` or `pixelRatio()`; call `onQuality(resize)`. Never build a toy's own Quality chips. A toy may keep its own Low tier in front of Standard.
- Slow-frame step: after 4 s, a frame-time average above 1/38 s for 2 s steps down one rung (pixel ratio, then effect buffers, then counts). It never steps up live and never writes `stimming.quality`. A toy may remember its rung per device and lower it after sustained fast frames, for the next visit only. On High it falls back to Standard.
- Same frame: a shift of 1/255 on a few pixels. A larger change needs Tom's look.

## Windows loads

Windows compiles each shader through Direct3D, seconds apiece. A page that ignores this stands still for a minute or more. It has happened to toy after toy.

1. **Compile before the first draw.** Set the size, camera, lights, shadows and render targets. Then `await renderer.compileAsync(scene, camera)`, then draw. A page on `shared/screenlight-tsl.ts` awaits its `ready()`. A diorama on `shared/diorama/boot.ts` has this already. `tests/compile-rule.test.mjs` fails a new page that skips it.
2. **Compile what the frame draws.** A new light, output count, render target, tone curve or projection makes another shader of every material. A draw before the scene is complete builds the whole set twice.
3. **Compile side by side, and compile hidden parts too.** three.js 0.186 compiles one shader after another: wrap the compile in `compileTogether()` from `shared/warmdraw.ts`. Then `warmDraw()` compiles shadows, passes and hidden parts, which `compileAsync()` leaves out. For a plain `compileAsync()`, turn `frustumCulled` off for the compile, and show what the first cut or click needs.
4. **Few and small shaders.** Materials that differ in numbers share one shader and take uniforms. Each heavy function has one call. An opaque part needs no colour for its shadow: call `solidParts()` of `shared/solidparts-tsl.ts`. Loops take uniform bounds. Noise is the worst cost: 36 calls of `mx_noise_float()` took 10 s, the same noise from `shared/noisetable-tsl.ts` 1 s. An effect that is off stays out of the shader until its first use. On WebGL2 a large shader writes one image: Direct3D compiles one with three images again at its first draw, 10 s each in East Van.
5. **Keep the page moving.** Firefox and Zen stop the page at the first question about a shader: call `softCompile()` from `shared/softcompile.ts` before the first WebGL2 context. They still compile one shader at a time, so only fewer and lighter shaders shorten their wait. A scene builds in steps with `await breath()` from `shared/breath.ts` between them.
6. **Show a light shader first when the full one is still slow.** Sonder does this. The change is visible, so ask Tom.
7. **Time it on Windows with a cold cache before you call it done,** in Chrome and in Zen. A Mac or a warm cache shows nothing.

## Errors

- Wrap `step()` and `render()` in `try`/`finally`.
- Handle a lost context: `onContextLoss` from `shared/gl.js` on raw WebGL2, the renderer's device or context event on three.js.
- Any boot failure (CDN, shader compile, device) shows the stage's `.fail` line. Never a blank stage or a stuck intro.
- The console stays clean at load and in play. A known warning carries a comment.

## Shared code

- `shared/AGENTS.md` lists every shared module, one line each. The shell's API stands in `shared/stim.ts`.
- A change in `shared/` needs its own bean and Tom's yes first.
- A toy adopts a shared module in that toy's own chat, one module at a time.

## Toy page

- Settings persist under `stimming.<id>.<key>`.
- Sound is Web Audio through `audioKit()`: muted by default, starts after a gesture, remembered in `stimming.<id>.sound`. Tone.js comes from `await kit.tone()`; connect to `kit.out`. Star Chart, Prism and Sonder play by default, Prism and Sonder quietly.
- Delayed sound runs on the audio clock (`ac.currentTime + delay`), keeps a handle per node, and cancels when the tab hides.
- Fonts: B612 for writing, Iosevka Charon for names and labels. Iosevka Term Slab only where text needs a fixed width. S 4417 b's intro also has its own fonts in `gasgiant/fonts/`.
- `toys.json` is the one list of toys. Its fields: `docs/reference/toys-json.md`. Docs carry no counts or lists of toys.

## Files and names

- A toy id is its folder name and its `toys.json` key: lowercase, one word. No brand names; exceptions: Domino Day, Strandbeest, and Zena for now.
- Dev pages: `spike-*.html`, `probe-*.html`, `lab.html`, all `noindex`. The public site leaves them out. A probe page goes when its check ends.
- Handwritten `shared/*.js` files carry `// @ts-check` and JSDoc on their exports. New shared modules are TypeScript.
- Prettier and ESLint run only on files a chat creates or owns. Never reformat a shared or old file whole.
- Never commit minified source or a bundle. Minify is elective and off (`tools/minify.mjs`; repo variable `MINIFY`).
- Comments: `.claude/rules/adjudant-code.md`.

## Assets, privacy, browsers

- Procedural first. A downloaded model, texture, sound or font needs Tom's yes (file, source, size, licence) and a row in `CREDITS.md`.
- No analytics, cookies or trackers. `localStorage` holds settings only.
- Each page carries a Content-Security-Policy meta tag (`stimming-oqrt` rolls it out).
- Support: the latest Chrome desktop, Safari desktop, iOS Safari, Firefox and Zen.
