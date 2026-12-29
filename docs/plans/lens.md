# Lens bench (`lens`) plan

Status: active · Bean: `stimming-6j55`

A 50 mm camera lens, sawn in half, side on, on a dark table. Light runs through the real design. Tom approved this design on 2026-12-19: "Build the 50 mm".

## Design

| | |
|---|---|
| Lens | Double Gauss, six elements in four groups, 50 mm, f/2. US patent 2,673,491 (Tronnier, 1954; expired 1971), at F = 50. |
| Radius R2 | The scan reads 1.59051. 1.6966 gives a focal length of 49.998, so the toy uses 1.6966. |
| Looks | Satin cut glass, raw metal where the saw went through, black elsewhere, brass threads, a dark mirror table. |
| Photo reference | Wikimedia Commons, "Nikon SLR Camera cutaway.jpg": a double Gauss sawn in half. Reference only, not shipped. |
| One truth | `optics.ts` holds the lens data. The glass, the light lines and later the picture all read it. |
| No faked optics | Snell's law and Fresnel at each surface. No three.js transmission. |

## Approaches

| Way | Trade | Verdict |
|---|---|---|
| Own ray tracer on raw WebGL2 | Exact lenses, no library; all shading is ours to write | Picked |
| three.js physical glass | Fast start; the bend is faked, so a lens does not focus | Dropped |
| WebGPU path tracer | Best light; fewer devices, and noise while it moves | Dropped |

## Files

| File | Holds |
|---|---|
| `lens/src/optics.ts` | Surfaces, glass, paraxial maths, the 2D trace, focus and stop. Pure. |
| `lens/src/barrel.ts` | The barrel's profile as polygons, baked to two distance textures. |
| `lens/src/shaders.ts` | The scene tracer, the light lines, the composite. |
| `lens/src/render.ts` | GL targets, sample gathering, the passes. |
| `lens/src/main.ts` | Bar, input, loop. |
| `tests/lens.test.mjs` | The optics checks. |

## Steps

1. The lens maths, with tests: focal length 50 within 0.05; every on-axis f/2 ray within 0.12 mm of one focus; the iris cuts rays; focus moves the group by f²/(s − f).
2. The cut lens, ray traced, with the light lines and both rings. Tom looks.
3. Hold fires the flash and the bird holds still (Tom, 2026-12-19: "Birdie first"). The slow-motion flash has no control yet.
4. The picture on the sensor, traced through the glass.
5. Take it apart: pull, slide and re-glass an element.

## Rules for this toy

- The frame is clean at every moment. Jitter is the same for all pixels of a frame, so a moving frame has no grain.
- A still frame gathers samples, then the loop stops. No work at rest.
- Start the trace cheap: the in-app pane drops WebGL after a lost context.
- Float literals only in GLSL constructors; int uniforms bound the heavy loops.
- Shared modules: `glow.js`, `grade.js`, `output.js`, with their Dev rows.
