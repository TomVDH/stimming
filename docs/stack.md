# Stack: renderers and libraries

The ways a toy can draw, what each costs, and an audit of the shelf.
The rule and the library set stand in `docs/standards/code.md`: WebGPU first, with three.js's WebGL2 backend as the fallback. This file gives the background. The per-toy lists below are from November and are not kept up.

## Four ways to draw

Pick the lightest one that does the job. Move up a tier only for a feature the lower tier lacks.

| Tier | Use it for | Cost | Examples |
|---|---|---|---|
| 1. DOM, SVG, CSS | Few objects, crisp vector art, text, layout | No library, no GPU context | Fidget board, the menu |
| 2. Canvas 2D | Lines, particles, plots, up to a few thousand shapes | No library; CPU-bound past that | Harmonograph, Split-flap, Gear train |
| 3. Raw WebGL2 + GLSL (existing toys) | Full-screen shaders, fields, fluids, simulations on textures (ping-pong), anything per-pixel | No library; one small helper; fastest start | Rain on glass, Kaleidoscope, Caustic pool, Neon Hum, Lichtenberg, Dijkstra |
| 4. three.js | Real 3D scenes: cameras, meshes, lights, shadows, loaded models, many objects | 170 KB plus scene setup | Frietkot, Night viaduct, Pin art, Beach walker, Balloon letters |

### Decision guide

1. A handful of crisp objects or text: **DOM or SVG**.
2. A few hundred moving shapes with no shading: **Canvas 2D**.
3. Anything with a shader, flat or 3D: **three.js `WebGPURenderer` and TSL**. It runs on WebGL2 where the browser has no WebGPU.
4. Raw WebGL2 and `WebGLRenderer` are for toys that already use them, until Tom picks the toy for a move.

### Why it matters

- **Start-up.** three.js adds a 170 KB download and about 50 to 150 ms of parse and shader compile on a laptop, more on a phone. A raw WebGL2 toy starts drawing in its first frame.
- **Frame cost.** three.js walks a scene graph, sorts objects and updates matrices every frame. A single-quad toy pays that for nothing.
- **Memory.** Each WebGL context holds its own buffers. One context per toy, released on leave.
- **Simplicity.** A shader toy in raw WebGL2 is one file to read. The same toy in three.js hides the shader inside a material.

## Audit, 2026-11-14

Counted from real imports and `getContext` calls, not the importmap. The full per-toy inventory, the mismatches and the five default stack types (Sketch, Shader, Environment, Scene, Compute) live in `docs/plans/stack-types.md`.

| | three.js | three.js WebGPU | Raw WebGL2 | Canvas 2D | DOM / SVG |
|---|---|---|---|---|---|
| Main shelf (41) | 20 | 3 | 17 | 0 | 1 |
| Lab (47) | 22 | 0 | 19 | 6 | 0 |

The first audit (2026-11-09, 34 main and 44 Lab toys) counted 15, 3, 15, 0, 1 and 20, 0, 18, 6, 0.

### Refactor candidates: three.js with no 3D scene

These draw one orthographic quad with a custom shader. Raw WebGL2 does the same with no library.

| Toy | Shelf | What three.js does there | Suggestion |
|---|---|---|---|
| Morpher | Main | One orthographic quad, one SDF shader | Port to raw WebGL2 |
| Pop field | Main | One orthographic quad, one shader | Port to raw WebGL2 |
| Ulam spiral | Lab | Orthographic quad plus one overlay | Port to raw WebGL2 |

Two more to check before a port (2026-11-14): Prism (beams on a bare `THREE.Camera`) and Bubble wand (orthographic, with `RoomEnvironment` reflections). See `docs/plans/stack-types.md`.

### Worth a look

Light 3D use; three.js may still earn its place. Check each before porting.

| Toy | Shelf | Use | Note |
|---|---|---|---|
| Bubble wand | Main | Orthographic, six objects, shaders | Likely a 2D shader job; check the bubble meshes |
| Prism | Main | Three objects, no camera class found | Check how it builds its view |
| Window seat | Main | One mesh; the sky is one big shader | Keep raw WebGL2 for the sky |
| Infinity cube, Coil, Spinning top, Snow globe | Lab | One to four meshes, perspective | Real 3D, small scenes; keep unless start-up hurts |

### Stays on three.js

Real scenes with cameras, many meshes, lights or loaded geometry: Frietkot, Broodautomaat, Canal at dusk, Night viaduct, Lit motorway, Train ride, Marsh launch, Fireworks, Coast and meteor, Wind farm, Subway, Beer pour, Washing line, Tesseract, Dandelion, Pin art, Domino Day, Soap cutting, Ferrofluid, Magnet balls, Glass, Pendulum wave, Balloon letters, TV tree, Beach walker.

## WebGPU short list (epic `stimming-2s6y`, not started)

| Toy | Why WebGPU |
|---|---|
| Murmuration | Boids on compute: tens of thousands of birds |
| Slime | Agents and a trail map, a classic compute job |
| Marbling, Ink Water | One fluid solver on compute, shared |
| Zen sand | Falling-sand cells on compute |
| Fireworks, Coast and meteor | Particle bursts and trails on compute |
| Cloud chamber | Thousands of short-lived tracks |
| Frietkot, Night viaduct, Lit motorway, Train ride, Broodautomaat | Renderer swap with the WebGL2 fallback; keep where frame time drops |
| Bubble wand, Lava lamp | Test compute fields against the fragment shaders |
