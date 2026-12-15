# Sonder: tower fidelity and interior variety

Status: proposed, waits on Tom's yes (2026-12-14). Beans: `stimming-1d7i` (glass, light), `stimming-rtvx` (interiors), `stimming-j6y6` (structure), `stimming-jl5z` (balconies).

Tom, 2026-12-14: "we must set up a plan to pbr the buildings -- add details the way we have them in the big mecacity ones -- and also get window shaders -- and much more varience in interior decor -- lights inside -- maybe a plant rack -- diff coloured lights -- light fixtures etc -- at least 15 of each -- we can do this efficiently".

## Cost rule

Variety comes from data, never from more draws.

| Budget | Now | After |
|---|---|---|
| Draw calls per near tower | 18 to 30 (one per face, plus parts) | one more at most (the detail mesh) |
| Textures | room book | room book, one 1024² decor atlas, one 512² surface atlas, one small env map |
| Room shader | one box, one card | one box, two cards, one fixture light; the low tier keeps one card |
| Triangles per near tower | 55k to 98k | 30k more at most; the far field does not change |

Every module change stays in `shared/megacity/` (rule 3: Tom's yes on this plan covers it). Every new knob is a Dev row.

## 1. Window glass (`rooms.js`, bean `1d7i`)

A glass layer over every room, in the same pass:

- Fresnel reflection of a small night env map. The env map comes from `shared/sky.js` and the far field, baked once with PMREM.
- A tint per tower style: clear, low-e green, low-e blue, bronze.
- A slight bend per pane from a hash, so reflections break at each mullion.
- A dark room shows mostly reflection; a lit room shows mostly the room. The ratio follows the light behind the glass, as real glass does.
- Faint dirt and a double-pane ghost at a grazing angle.

## 2. Interior catalog (`rooms.js`, bean `rtvx`)

The room book keeps one texel per room. A room's seed picks each entry from a table, so there is no new per-room data.

| Table | Entries (15 or more each) |
|---|---|
| Furniture and decor | sofa, sectional, bed, bunk bed, desk with screen, dining table and chairs, kitchen island, bookshelf, plant rack, grow-light shelf, upright piano, TV console, wardrobe, exercise bike, aquarium, easel, drum kit, crib |
| Light fixtures | globe pendant, drum pendant, cluster pendant, chandelier, track spots, downlights, flush ceiling light, arc floor lamp, tripod lamp, table lamp, cove LED strip, under-cabinet strip, fairy lights, desk lamp, grow light, aquarium light, neon sign (no brand) |
| Light colours | 2200 K, 2700 K, 3000 K, 3500 K, 4000 K, 5000 K, 6500 K, teal, magenta, purple, red, green, amber, grow magenta, TV blue, neon pink |
| Wall paints | 15 tones |
| Floors | oak, walnut, herringbone, tile, carpet, polished concrete |

How it draws:

- Furniture silhouettes are drawn once at boot onto a 1024² canvas atlas, 32 cells. One texture fetch per card.
- Two cards per room: one mid-room, one by the back wall. Each card's shading uses the fixture's light.
- Each fixture is one light with its own spread: a cone, a cove line, a point or a glow. The fixture itself draws as a bright shape on the ceiling or the floor.
- Tower style weights the tables: the slim tower gets more studios, the corner tower more family rooms (Tom: "procedural, same for tower styles").

## 3. PBR surfaces (`vancouver.js`, bean `j6y6`)

- One 512² surface atlas, generated at boot: concrete, painted metal, stone, spandrel glass. Each cell has colour, normal and roughness.
- `boxes()` writes box UVs, so every part samples its own cell without seams.
- An `aTone` vertex value gives each slab and panel slight colour and roughness variation, plus rain streaks under the slab edges.
- The same env map as the glass lights the metal and the wet concrete.

## 4. Megacity detail (`vancouver.js`, bean `j6y6`)

From `parts.js`, `models.js` and `protos.js`, as the big Megacity towers have them:

- On the roof: a window-cleaning rig, vents, cooling units, antennas, a lit stair core.
- On the face: slab-edge nosing, drip edges, downpipes, AC units on a few balconies, soffit downlights.
- At the podium: shopfronts with lit signs (no brands), a loading door, street trees.
- `lodOf()` from `protos.js` drops the small parts on the farther near towers.

## 5. Global illumination (later; Tom, 2026-12-14: "lets try and get GI in here later too")

Sonder runs on WebGLRenderer. The shared Screen light module (`screenlight-tsl.ts`: SSGI, GTAO, SSR) runs on WebGPURenderer only. Two ways:

| Way | Cost | What it gives |
|---|---|---|
| Port Sonder to WebGPURenderer and use Screen light | Large: the room shader moves from `onBeforeCompile` to TSL | True screen-space bounce and contact shade, the shared path |
| Keep WebGL: bake bounce per room in the room shader (now), and add GTAO from three's addons to `three-post` | Small; the `three-post` change needs its own bean and Tom's yes | Contact shade at slab and balcony edges; no colour bleed between parts |

Recommended: the WebGPU port, once the look settles, so Sonder joins the shared Screen light path.

## Order

Each step ends with a screenshot for Tom before the next one starts.

1. Window glass and the env map.
2. Interior catalog and fixtures.
3. PBR surfaces.
4. Megacity detail.
5. Global illumination.
