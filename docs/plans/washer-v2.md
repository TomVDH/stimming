# Pressure washer v2: scenes, not flat textures

Status: draft, waiting on Tom. Bean: stimming-2rmd.

## What Tom asked (review, 2026-12-13)

- A big hit; it can be an iconic toy.
- Many more backgrounds: at least 15 themes, 10 rotations each.
- Each one is a place: "a frame on the wall somewhere, or a tile floor, or a fresco".
- Own photo, scanned by script for bump and edges, deterministic.
- The Bad Jesus fresco.
- Gobo light from Leaf shadows on the floor or wall.
- A suburban afternoon: birds, distant lawn mowers.
- Leaves blow away when spraying near.
- More spray heads (done).
- Small passes: moss PBR and colour (done), water and dirt mixing (done), stateful loading (done).

## What went wrong

I built eleven themes as flat textures, seen straight down, under one even light. Grime is the same noise blobs on every theme. Nothing says where you are. This is not what "a place" means.

## The refactor: one renderer change first

All themes share it. Built on Patio only, shown to Tom before anything else.

1. **View.** A camera that looks at the surface at an angle: a floor seen from standing height, a wall seen from a step back. The near edge is sharp; the far edge falls into soft focus.
2. **Depth.** Parallax occlusion on the baked height, so grout, planks and cracks have real depth. The water and grime sit in the hollows.
3. **Light.** A low afternoon sun with shadows cast from the height map. The gobo leaf shadows from `shared/gobo.js` move over the surface.
4. **Context.** The frame of the place: the wall meets the floor, a kerb, a drain, a pot plant, the lead of a window. The surface is no longer a full-screen texture.
5. **Grime.** Grime follows the place: drip lines under a sill, foot traffic in the middle of a floor, rain shadow along a wall. No more one noise pattern for all.

## Then each theme, one at a time

For each theme: reference photos first, then rebuild it on the new renderer, then Tom checks it before the next one. Order:

| # | Theme | Seen as |
|---|---|---|
| 1 | Patio | Floor |
| 2 | Boat deck | Floor |
| 3 | Church floor | Floor |
| 4 | Fresco (with the Bad Jesus egg) | Wall |
| 5 | Stained glass | Window, back-lit |
| 6 | Sidewalk | Floor, with kerb |
| 7 | Kitchen floor | Floor |
| 8 | Tropical boardwalk | Floor |
| 9 | 1950s boardwalk | Floor |
| 10 | Pool | Floor, with coping |
| 11 | Mosaic | Floor or wall |
| 12 | Carpet deep clean | Floor |
| 13 | Garage floor | Floor |
| 14 | Cobbled street | Floor |
| 15 | Graffiti wall | Wall |
| 16 | Own photo | A frame on a wall |

## Last: the afternoon

Birds and distant mowers, muted by default. Leaves that blow away from the spray.

## Rules for this plan

- One visible change at a time; Tom checks each.
- Anything in `shared/` gets its own bean and Tom's yes first.
- A 3 s first frame on every theme; each theme compiles only its own shaders.
