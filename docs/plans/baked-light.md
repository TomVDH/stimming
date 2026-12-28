# Baked light: a shared module for still parts

Status: steps 1 to 4 are on `main` (Tom, 2026-12-28: "Build steps 1 to 4", then "Merge it"). Dépanneur shows it only with `?stair`. Step 5: on Tom's iPhone 15 it "shows and runs well" (2026-12-28). Tom decides next if it becomes the normal look. Bean `stimming-c7n3`, under `stimming-sluc`.

Tom, 2026-12-28, after the trial in Dépanneur: "Write the proposal".
The trial came first (beans `stimming-93ug`, `stimming-jf03`). `depanneur/?stair` shows it there.

## What it does

Blender works out how each lamp lights a still part, with its shadows and its bounced light. The part carries that light in its file.
Each lamp group keeps its own share, so the toy still sets each group's level and colour live. A shop can close and its light goes out.

```mermaid
flowchart LR
  B[Blender: shape and lamp groups] -->|one share for each group| P[Pack: name.bin.gz]
  P --> M[Baked light]
  L[Level and colour of each group, live] --> M
  M -->|light on the surface| S[The toy's own material]
  M -->|share for the bounce| G[Screen-space GI]
```

## Use it for

| Yes | No |
|---|---|
| A still part under still lamps | A part that moves, or a lamp that moves |
| Lamps that dim, switch or change colour | A sun that crosses the sky |
| Fine shapes: rails, frames, settled snow | Falling snow and rain: World precipitation does those |

**Main limit:** a baked surface shows no live shadow. A person who walks past throws none on the shop front. The part still throws its own shadow on live surfaces.

## What the trial shows

| | Today | Blender |
|---|---|---|
| Triangles, stair and shop front | 21,648 | 183,276 |
| Extra download | none | 2.26 MB |
| Frame on the Mac, WebGPU, Street, 1129 x 1239 | 23.4 ms | 22.6 ms |

- The frame times are the same within the noise of the test.
- A lamp in Blender and in three.js gave the same light on a bare wall, to about 1 in 1,000.
- It draws on WebGPU and on the WebGL2 backend.
- Not tested: a phone.
- Dépanneur grows to about 5.5 MB with it, before the shared files. The comfortable limit is 5 MB.

## What moves, and what stays

| Into the module | Stays in the toy |
|---|---|
| The pack: its format and its loader | The shapes and the Blender model |
| The light of up to eight groups, from vertices or from an image | The groups' names, levels and colours |
| Relief: how a bump leans to or from each lamp | The surface: paint, rust, wood, snow |
| The share it gives to Screen-space GI | Gloss and reflections of the toy's own shop |

Into `tools/bakedlight/`, for Blender:
- the lamps that match three.js, in strength and in the edge of a spot
- the bake, one group at a time
- the writer of the pack

## Files

| File | Holds |
|---|---|
| `shared/bakedlight-fx.ts` | The front, `BAKEDLIGHT_FX` |
| `shared/bakedlight-tsl.ts` | The loader and the light, for `WebGPURenderer` on WebGPU and on WebGL2 |
| `tools/bakedlight/` | The Blender part |

A toy on `WebGLRenderer` needs a GLSL half. It comes with the first such toy, not before.

## How a toy calls it

The guide, `docs/guides/shader-bench.md`, has the full sample.

```js
import { BAKEDLIGHT_FX } from '../shared/bakedlight-fx.js';
import { loadBaked, makeBakedLight } from '../shared/bakedlight-tsl.js';
import { fxValues } from '../shared/fxrows.js';

const pack = await loadBaked(THREE, './shop.bin.gz');
const baked = makeBakedLight({ THREE, TSL }, { groups: { street: { from: [-11.6, 7, 5.5] }, sky: { sky: true } } });
baked.set(fxValues(BAKEDLIGHT_FX, 'mytoy'));

// The toy's own surface, under the baked light.
material.colorNode = albedo.mul(baked.light({ shares: baked.shares(pack), normal }));
material.mrtNode = baked.bounce(albedo);

// When a level changes.
baked.level('street', { colour: sodium, k: 0.8 });

// At the end: frees the pack's buffers and textures.
baked.dispose();
```

## The front

| Field | Value |
|---|---|
| `id`, group, role | `bakedlight`, Baked light, `effect` |
| `takes` | `lamps`, one master level for all the lamp groups, and `ambient` for the sky's group. Both optional. Each group's own level stays the toy's call, `level()`. |
| `partners` | `screenlight`, Screen-space GI and reflections |

| Knob | Range | Default | Tip |
|---|---|---|---|
| Intensity | 0 to 2× | 1× | Level of all the baked light. |
| Relief | 0 to 2× | 1×, as in the trial | How much bumps catch each light. 0 is flat. |
| Bounce share | 0 to 100 % | 30 % | How much the surface adds to the bounced light on screen. |

## The card

- Family: light. Backends: WebGPU, then WebGL2.
- Its own small scene, Stair corner: a few steps, a rail and a brick wall under a street lamp, a window and the sky. Albedo has no baked parts, so the effect cannot be judged there.
- One level slider for each lamp, as test scene knobs.
- Compare: baked light against live lamps.

## Beside the modules we have

| Module | Its job | Difference |
|---|---|---|
| Block light (`shared/diorama/soft.ts`) | Many lamps on a block, worked out at load in a grid of 1.5 m cells | No Blender. Better for large blocks; too coarse for a rail or a window frame. |
| Probe GI | Bounced light in a still scene of distance fields | Live lamps, 12 at most, raw WebGL2 |
| Screen-space GI | Bounced light from the frame | Works with Baked light; it adds only a share |

## Steps

Each step is one commit, and it stops if its check fails.

| Step | Work | Check |
|---|---|---|
| 1 | Front and module | Type check, `tests/fx-standard.test.mjs`, a test that reads a pack |
| 2 | Card, Wiring tab, `docs/guides/shader-bench.md` | The card draws on WebGPU and WebGL2 |
| 3 | The Dépanneur trial runs on the module | Same picture as now, within 1/255 on a few pixels at most |
| 4 | The Blender part moves to `tools/bakedlight/` | A new bake gives the same light, within its noise |
| 5 | iPhone, frame time and file size | Tom looks, then says if it goes live |

Steps 1 to 4 do not change a live toy.

## Risks

- **One user.** Only Dépanneur needs it today. The standard asks for an effect that two toys could use. Other places with fixed lamps could, but none has asked.
- **Work after a change.** A new shape or a moved lamp needs a new bake in Blender.
- **The live lamps stay.** The walk, the houses and the people still need them, so the baked parts do not make the other parts cheaper.
- **iPhone.** Safari refuses Dépanneur's lit shaders on WebGPU because they use too much private memory. A baked surface uses none of the live lamps, so it may pass. Step 5 measures it.

## Results

- **Picture.** Five views at two light levels, before and after: the stair and the bounce output are the same to the last bit. In the shop's snow, at most 0.03 % of the colour values differ by more than 1/255, and by 8/255 at most. The cause is not known.
- **Bake.** A new bake with the kit gives the first bake's light, within 0.01 % on average for each group.
- **Card.** Stair corner draws on WebGPU and on WebGL2, with the same lamps live as a side in Compare.

- **Packs.** Form 2 (Tom, 2026-12-28: "Pack them tighter"; `stimming-76x5`): bytes of one kind lie together, as differences. The five packs went from 4.47 MB to 2.49 MB, and each value is the same.

## Questions for Tom

1. **Build it?** Answered, 2026-12-28: steps 1 to 4.
2. **Where may it be used?** On 2026-12-26 you chose live light from the shared modules for the East Van alley, not light from Blender. Advice: keep that. Use Baked light in Dépanneur only, and in another toy only when you name it.
