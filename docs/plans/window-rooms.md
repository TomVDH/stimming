# Near kit: rooms behind the side wall's windows

Status: built; Tom, 2026-12-06: "Looks good" (design: "Approve it") · Bean: `stimming-ecpt`

Tom, 2026-12-06: "would be good to have some flickering or faux inside 3d shading on the windows (like how cities skylines 2 and spiderman on ps5 did it)". Which windows: "Side wall (Recommended)".

## Intent

The side wall's windows are flat paint. A room behind each pane gives them depth, so the wall reads as lived-in. A few screen rooms flicker like a TV.

## Goals

- Interior mapping on the glass of `sideWall` (`shared/megacity/near/wall.js`): a room box behind each window, about 4 m deep, with back wall, floor, ceiling and side walls. The view moves the room as a real room moves.
- Lit rooms: a warm ceiling lamp, falling off to the back. One furniture shape in the middle of the room, dark against the lit back wall. A blind or curtains, set apart in each room.
- Dark rooms: dim, not flat black; a little street light near the glass.
- Screen rooms (`cold`): blue TV light that flickers.
- Every `sideWall` takes it: the hero's wall and the neighbour blocks' walls. City lab shows it.

## Non-goals

- The tower (`facade.js`), the lot cabins, the far city.
- Lit windows that change by time of day.

## Anti-goals

- Blinking warm rooms, neon or bright colour (Tom, 2026-11-30: practical lamps).
- Per-frame work while the page sleeps. Flicker under reduced motion.
- A change to the window frames or the centre bar.

## Approaches

| | Approach | Trade-off |
|---|---|---|
| **Picked** | Interior mapping in the wall's shader | One pass, no new meshes or assets; parallax is exact for a box room |
| | Real room boxes behind cut-out windows | True 3D; a mesh and draw calls for each room |
| | Painted room textures (an atlas) | Rich detail; needs assets and memory |

## The shader

- A patch on the wall's `MeshStandardMaterial` (`onBeforeCompile`). The patched source is the same for every wall: fixed array sizes, counts in uniforms. Three shares one program among the walls.
- The vertex shader gives the plane's own position and the view ray in the plane's frame (`inverse(modelMatrix) * cameraPosition`).
- Glass is the canvas's glass rectangle less the 5 cm centre bar. In the glass: the room goes into the emissive, the diffuse goes dark, and the roughness drops, so the street light glints on the pane.
- Uniforms: `uRoomCol[8]` (centre, half-width, door, seed for each column), `uRoomLit[24]` (vec4s: 0 dark, 1 warm, 2 screen, for each floor and column, 12 floors at most), counts, the roof height, and `uRoomT` (the clock).

## Clock

- `sideWall` takes `opts.clock`, a uniform `{ value }`, for its time. Without it the wall keeps its own, still at 0.
- Leaky condo sets it from its clock each frame. `makeBlock` shares its `uT` with its two walls. City lab's Side wall drives it when motion is allowed.

## Left to the builder

Room colours, depths, the furniture shapes, the lamp and TV levels, the flicker rate. Tuned in the pane, then Tom judges.

## Check

- `npm run check` passes; the console is clean.
- The page sleeps when idle; reduced motion keeps the flicker still.
- Tom judges the opening shot live, on the plain URL.

## Build steps

One worker, in this session, in order. Tom looks once, at the end of step 3.

1. `wall.js`: the room uniforms from `plan()` and `openings()`; the `onBeforeCompile` patch; `opts.clock`. Check: `npm run check`.
2. `block.js`: one `uT` for the tarp and both walls. `tarpwrap/main.js`: a wall clock set in `render()`. `citylab/index.html`: the Side wall kind drives its clock. Check in the pane: console clean.
3. Tune in the pane from the opening camera and on the bench: lit, dark and screen rooms, near and at a glance. Then Tom judges live.
4. Docs: `shared/AGENTS.md` (the `wall.js` line), `docs/toys/tarpwrap.md`, `citylab/AGENTS.md` if the kind line changes. Bean lines. Commit through `tools/commit.sh`, push.
