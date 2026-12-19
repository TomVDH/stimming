---
# stimming-4tsa
title: 'Sonder WebGPU: the room shader in TSL (shared/megacity/near/rooms-tsl.js)'
status: in-progress
type: task
priority: normal
created_at: 2026-12-18T21:55:16Z
updated_at: 2026-12-19T12:48:51Z
parent: stimming-46nv
---


Slice B of docs/plans/sonder-webgpu.md. Opus. The hardest piece.
- [x] Spike: three's GLSL transpiler on ROOM_FS against a hand port; the choice written in the plan
- [x] Shell: walls, floor, ceiling, wings, doorways
- [x] Furniture boxes and turned shapes
- [x] Lights, TV, people, curtains
- [x] Surfaces (surfaces.js) and art
- [x] Glass sheen and the lite room
- [x] A lab page shows one room beside its WebGL twin

## Notes

- 2026-12-18: the spike's offline half is done; the method is in docs/plans/sonder-webgpu.md. The pixel check against the GLSL twin waits for the browser pane.

- 2026-12-18: the rooms match the GLSL twin in the lab, five views, on WebGPU and WebGL2. TV, people and curtains match with test pictures (`?mix`); the real figure and TV textures still need a WebGPU bake.
- `sonder/next.html?gpu` shows the rooms, for Tom's test. The page without the flag keeps plain glass.
- Open: `flush()` uploads the whole room texture on WebGPU; room light on the slabs and decor.

- 2026-12-18: `folk-tsl.js` draws the figures on WebGPU and WebGL2; the texture matches the WebGL one to 1 of 255 (`?stage=folk` in the lab). The TVs play the loops. `rooms.upload(renderer)` sends the changed rows alone: about 32 KB a frame, not 4 MB.

- 2026-12-18, compile on this PC, WebGPU: light rooms 0.35 s, full rooms 7.1 s (0.4 s of it on the main thread). No one function dominates: leaving out the kitchen saves 1.4 s, the room behind 1.2 s, the rest under 1 s each. So the page opens on the light rooms and fades the full ones in.

- 2026-12-19: the slabs and the balcony things take the rooms' light (`glow` in `rooms-tsl.js`). Against the GLSL twin (`?glow&lite&mix`, five views): at most 1.8% of pixels differ by more than 2, on WebGPU and on WebGL2. The concrete grain is slice D's. A playing TV seen up close is sharp and upright.

- 2026-12-19: the glass mirrors the city (`sonder/gpu/mirror.js`, the twin of captureCity), and the page takes the toy's teal glass. In the lab (`?city&lite&clean&hash`, five views) at most 0.21% of pixels differ by more than 2 on WebGPU and none on WebGL2; with full rooms at most 0.62%. A redraw costs about 20 ms, after a change of sky or a neighbour's move. The list of the toy's light terms, here and missing, is in `sonder/gpu/README.md`.

- 2026-12-19: the street lamps light the lower floors. The page uses `sonder/street.js` as it is. The added light matches the toy in every cell of the picture (0.100 against 0.104 in the brightest).

- 2026-12-19: the day terms: the sun, room lamps that dim, string lights that go out. `?hour=` sets the clock. Lights, bulbs and halos hold the toy's values at noon; the sun's light on the tower agrees within 5%.

- 2026-12-19: rooms and the mirror show on both backends; `?gpu` only forces WebGPU. `?lite` keeps the light rooms. On WebGL2 the first picture comes after about 15.6 s and the full rooms after 25 s, at a normal frame rate.
