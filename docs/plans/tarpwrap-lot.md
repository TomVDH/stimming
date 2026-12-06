# Leaky condo (`tarpwrap`): the construction lot

Status: built; Tom, 2026-12-06: "Looks good" · Bean: `stimming-w7to`

Moved: the lot is now `shared/megacity/near/lot.js`, in the near kit (stimming-fhuv, 2026-12-06).

Tom, 2026-12-06, on the opening shot: "Needs changes"; "the street in front can be redone -- perhaps to the right of the main building in front is a construction lot -- need to more smartly fill up the initial scene". On the street: "Too empty". On the lot: "Low lot". On the build: "New, full fidelity".

## Intent

The opening shot is too empty. Right of the block, a gap runs straight back to the far city, and the bottom third is dark road.
A low construction lot fills the gap at ground level. The far skyline stays visible in the top right (Tom, 2026-11-30).

## Goals

- One lot, right of the block, built at the block's fidelity.
- Practical light only: a flood mast and lit cabin windows.
- The lot reads from the opening camera (eye height 1.7 m, across the road).

## Non-goals

- Street dressing (parked cars, cones, puddles). That is the next change, judged on its own.
- Moving any part to `shared/`. That comes after, on its own bean.
- A dug pit. The camera cannot see over the fence into it.

## Anti-goals

- Anything over about 8 m: it hides the skyline.
- Bench-grade models beside the block (Tom turned those down on 2026-11-30).
- Neon, beacons or flashing lamps. Motion of any kind other than the rain.

## Approaches

| | Approach | Trade-off |
|---|---|---|
| **Picked** | New `tarpwrap/lot.js`, at the block's fidelity | Meets Tom's fidelity bar; the excavator is the most work |
| | Bench models from `shared/megacity/` as they are | Fast; below the bar Tom set for the front |
| | New fence, cabins and lights; the bench excavator | Less work; the excavator may fall short close up |

## The lot

Plan view, x to the right, the road at the bottom. The block's right edge is x = 8.4.

```
 z = -22  ┌──────────────────────────┐
          │ formwork   ▲▲ bars   [M] │   M: flood mast
          │                          │
          │  [cabin ×2]   [excavator]│
 z = -0.3 └──fence──[gate]──fence────┘
          x = 10.5                 x = 34
 ═══════════════ sidewalk, road ═══════════════
```

- **Ground.** Wet mud and gravel inside the fence, just over the asphalt, so the tarp's mirror copy stops at the fence.
- **Fence.** Painted plywood hoarding, 2.4 m, on timber posts with braces behind. Water streaks and joints on a painted canvas, as `wall.js` paints its wall. A mesh vehicle gate stands half open; the lot's light spills through it and through a few gaps. No words or signs.
- **Formwork and starter bars.** At the back: a ground-floor wall in plywood forms with walers and props, and column rebar cages 3 to 4 m tall. They show over the fence.
- **Cabins.** Two site cabins, one on the other, each about 6 by 2.5 by 2.6 m. Ribbed steel walls, an outside stair with a handrail, a lamp over each door, two windows lit warm of four.
- **Excavator.** About a 20-tonne tracked machine, parked, with its bucket on the ground. Tracks with grouser plates and rollers, the house and counterweight, a glazed cab, boom, stick, bucket, the hydraulic rams and hand rails. Wet paint, a little lower roughness than dry.
- **Flood mast.** A tube mast about 8 m tall with two flood heads aimed into the lot. One spot light without shadows lights the lot.

## Light and time

- The flood and the cabin lamps use the toy's lamp palette (`WARM`, `COLD`) and follow the toy's lamp level, as the street lamps do. By day they fade with the rest.
- The solid parts take `MeshStandardMaterial`, so the time-of-day key light, the fill and the fog reach them.

## Code

- `tarpwrap/lot.js`: `makeLot(keep, opts)` returns `group` and the lights to scale. Instanced parts for posts, bars, grouser plates and rollers.
- `tarpwrap/main.js`: one import, the placement, and the lot's lights in the lamp-level loop.
- `docs/toys/tarpwrap.md`: the Files row and a Lot paragraph.
- No new per-frame work. Draw calls for the lot: about 40 or fewer.

## Left to the builder

Exact sizes inside the plan above, the paint colours within the scene's palette, and the canvas painting.

## Check

- Console clean at load; the page sleeps when idle.
- Tom judges the opening shot live in the pane, on the plain URL.

## Build steps

One worker, in this session, in order. Tom looks once, at the end of step 3.

1. `tarpwrap/lot.js`: `makeLot(keep)` returns `{ group, light, setLevel(k) }`. `group` holds every part at world place; `light` is the flood's `SpotLight` with its target already in `group`. `setLevel(k)` scales the flood, the lamp heads, the lit windows and the glow pools; `k` runs 0 to 1. Check: `node --check tarpwrap/lot.js`.
2. `tarpwrap/main.js`: import `makeLot`; build it after the street; add its group to the load step "The street"; in `render()` call `lot.setLevel(LOOK.lamps * k)` beside `street2.setLevel`. Check: console clean at load in the pane, plain URL and `?dev`.
3. Look in the pane from the opening camera. Tune the flood level against the street lamp. Then Tom judges live.
4. `docs/toys/tarpwrap.md`: the Files row for `lot.js` and a Lot paragraph under How it works. Bean lines. Commit through `tools/commit.sh`, push.
