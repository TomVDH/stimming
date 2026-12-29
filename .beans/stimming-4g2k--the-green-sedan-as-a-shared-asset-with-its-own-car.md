---
# stimming-4g2k
title: The green sedan as a shared asset with its own card
status: todo
type: epic
priority: high
created_at: 2026-12-28T22:29:58Z
updated_at: 2026-12-28T22:29:58Z
---

Tom, 2026-12-28: "Hmm can this vehcile itself become a shared asset/card etc -- make ultrabean for it".

Yes, it can. Most of the car is in `shared/vehicles/` already, but as one kind among 30 and in pieces. This bean holds the whole job. No step below starts without Tom's word.

## What done looks like

- One call gives the finished car to any scene, on WebGPU and on WebGL2: body, lamps, glass, cabin, wheels, plate, springs and wear.
- One front holds all its knobs, so the card and each toy's Dev sheet show the same rows.
- One Shader bench card, Compact sedan, with its own stage, looks, wiring and toys list.
- One path from Blender to the toys, with one command and one model date.
- A toy picks a detail level by distance, inside a stated budget.

## What we have, 2026-12-28

| Part | State |
|---|---|
| Model | A private Blender project outside this repository. Level 1 goes to the toys through `tools/compact-sedan/build/step6_module.mjs` |
| Newest model in a toy | East Van's View, on `feature/stimming-fyt4`: 214,874 triangles, one wheel 11,800, 2.6 MB gzip. `main` still has the model of 26 December |
| Paint, glass, lamps on WebGPU | `vehicles/looks-tsl.ts`, on `feature/stimming-fyt4` only |
| Wear below the car and in the cabin | WebGPU has patches of colour and roughness. The studio's finer grain is not in the repository |
| Reflections | Reflection probe (on the branch); traced rays on WebGPU (`stimming-ps2z`, on `main`) |
| Springs, lamps, indicators, stop lamps | In the module |
| Card | None of its own. It is entry 12 of the Vehicles card |
| Dirt and mud | In the car's studio only, in GLSL |

## Steps

One visual change at a time. Tom looks after each.

### 1. One home
- [ ] Bring `feature/stimming-fyt4` to `main`, on Tom's word: new model, looks, probe
- [x] Bring `main` into `feature/stimming-fyt4` (2026-12-28), so the way back is short
- [ ] Join the traced paint and `looks-tsl.ts`, as the Transit hub chat asked
- [x] A front `COMPACT_FX`: paint, coat, glass, wear, lamps
- [ ] The front's cabin, plate and springs
- [x] One call on WebGPURenderer and its WebGL2 backend: `makeCompact()` in `vehicles/compact-tsl.ts`. East Van uses it
- [ ] The same call for WebGLRenderer. Until then those toys call `makeCar({ kind: 'compact' })`
- [ ] Take Tom's picked shine and metal values from the trial sliders in East Van's Dev sheet. Then remove the sliders

### 2. The card
- [x] Card Compact sedan in the Shader bench, WebGPU first (Tom, 2026-12-28: "Card first")
- [ ] Tom's look at the card
- [x] Stage: a lane between garages, by day, in the evening and at night
- [x] Views: three quarters, front, back, side, above, wheel, headlamp, tail lamp, driver's seat
- [x] Knobs in groups: Paint, Glass, Wear, Lamps, and the colour of the paint
- [x] Actions: lamps, brake, indicators, reversing lamps
- [ ] Windows down, plate, springs
- [ ] A picture for the card's tile
- [x] Wiring tab with the code to copy, and the list of toys

### 3. The looks that are missing
- [ ] Dirt and mud from the studio, with one slider. The car model chat says its GLSL half is on `feature/stimming-iok9` (364f33c9a), to join after `feature/stimming-fyt4`, on Tom's word. The WebGPU half is its own bean
- [ ] The fine grain of leather, plastic, carpet and castings
- [ ] Tyre tread on WebGPU
- [ ] Other paints: gloss, pearl, matt, rust (`stimming-3pov`)

### 4. Size and speed
- [ ] Levels: 0 for a viewer, 1 near, 2 middle, the miniature far (12,863 triangles)
- [ ] A switch by distance that does not show
- [ ] Fewer materials. The new model adds six draws on the Vehicles card (31, was 25). On 26 December Transit hub drew 241 of its 250 with the older car
- [ ] The dial sheet is 495 kB of the file. Make it smaller
- [ ] Time on a quiet Mac and on a phone

### 5. One path from Blender
- [x] The newest builders are in place in the car's own project (the car model chat, 2026-12-28)
- [ ] One command from its export to `level1.js`, with the export's date in the file
- [ ] Move the old parts in `tag.json` into the Blender file, so step 6 needs no outside file
- [ ] Remove the first body (`compact.ts` and its parts) when the level file is trusted

## Beans that belong here

- `stimming-dn97`: a viewer page of its own. The card may take its place; Tom decides
- `stimming-tr5e`: the car's own diorama. Plan only
- `stimming-sykg`: engine sound. Parked until Tom's word
- `stimming-3pov`, `stimming-9qdv`, `stimming-hpkz`: paints, the first body, lamps
- `stimming-779c`, `stimming-ps2z`: reflections

## Rules

- Shape changes go through the car's Blender builders only.
- The source model, the reference photos and Tom's real number plate stay out of this repository.
- No maker's name in a toy or a label. The card is Compact sedan.
- It is a shared asset and a card, not a new toy (AGENTS.md rule 14).

## Open, for Tom

1. The viewer page (`stimming-dn97`): keep it as a page of its own, or let the card replace it?
2. Which goes first: the card, or the dirt?
3. The cabin: should a toy be able to sit in the driver's seat?
