# Zena Wash: the look pass (taller floors, street cube, grime film)

Status: active · Bean: `stimming-5j4s` · Design: `docs/plans/zena-wash.md`

Tom, 2026-12-18: "gaps in building reflections -- we can just use cubemaps for now like sonder", "the building looks weird -- and so does the grime", "a bit more space between floors -- really make the pbr and look of the rest IMPRESSIVE", then "make the cubemap fainter, a bit better blended".

## Built

| Part | Where | What |
|---|---|---|
| Proportions | `layout.js` | Floor 4.4 m: a 1.4 m spandrel band, then a 3 m by 3 m pane. 8 floors in the full maps (35.2 m). Bay 3 m, blank bay from x = 24. `ROOM` holds the baked office numbers. |
| Frame | `layout.js` `frameBoxes` | Fins 0.1 m deep on every bay line. A thin transom on each floor line. A deep ledge (0.2 m) on each sill: its top is the line water holds at. |
| Street cube | `env.js` | One capture of sky, sun disc and towers into a half-float cube with mips (1024; 512 on touch). A reflected ray meets the street's front plane (`STREET.front`); the cube is read toward that point. The towers are the same at every height, so one capture serves the whole climb. |
| Glass | `facade.js` | The cube by Fresnel (F0 0.17), a soft floor on its blur, dirt blurs it more and wet glass sharpens it. A planar mirror draws layer 1 only: the drone, hose and spray. Pane tilt breaks the image pane by pane. |
| Rooms | `interior.js`, `bake-rooms.js` | Sonder offices, three bays each, with blinds on about half the panes. |
| Towers | `city.js` | Two shaders: tinted curtain-wall glass and punched stone. Each tower carries its own numbers (bay, floor, spandrel) in a vertex attribute. Two rows with narrow alleys, 600 m tall. |
| Grime | `nodes.js` `dirtAt`, `facade.js` | Dirt is a film that scatters, not a colour blend: a load per pane, haze, dark deposits, run-off lanes, spots, more at the pane's foot and edges. The spandrel dirties less. |

## Open

- Controls: 1 to 4 pick Pencil, Fan, Wide or Turbo. Shift holds the drone while the lance aims. Reset restores Fan.
- V cycles Chase, Nozzle and Survey. Home restores Chase. In Nozzle view the pointer moves only the lance during spray. Fly dry to move the drone.
- Each pane finishes at 97% clean. A sweep crosses it unless motion is reduced. With sound on, the floor sets the chime pitch.
- The upper left strip maps ten panes from left to right. A filled mark means clean. A heavy foot marks the current bay. A full floor plays a chord. Finished panes stay clean until Reset or reload.
- The full `npm test` has 3 failures outside Wash: `tests/devwires.test.mjs`, the leaf tree test and `docs/query-flags.md`.
- Wash tests: `node --test tests/zena-wash.test.mjs`, 41 pass.
- Look items for Tom's eye: how faint the street should be (`mirrorK`, `fres` F0 in `facade.js`), grime strength (`dirtAt` base and `gFilm` cap), blind share, the blank bay (flat precast).
- Not done: a neighbour tower that casts a sun shadow across the wall; bird droppings; the sun glint needs a view that looks along the sun's mirror line (move the drone right and up the wall).
- Not done: the dev sheet rows for the cube and grime values (`?dev` shows none for Wash yet).

## Second look pass (Opus, after the handoff)

- Grime on glass: a haze, run-off streaks from the ledge above, rain lanes, a few soft spots. No grain. The base load is higher, so washed glass stands out.
- Street towers: their glass mirrors a sky-only map in the cube capture. Stone towers are rarer.
- Blinds: grey and backlit, darker than the room.
- Grade: a touch more colour and a soft vignette.
- Camera: the chase sits further to the side, so the glass mirrors more and the rooms show depth.
- Aim: a faint ring on the wall shows where the jet lands while it is off.
- The street cube is fainter (`streetK` 0.45) and softer (a blur floor of 0.14), apart from the planar mirror (`mirrorK`).
- The glass runs 24 m past each side of the washable wall (`SIDE`), with its first dirt; the plain bay is gone. The camera keeps the frame's corners on that glass, so no tower edge or side building shows.
- Easter egg (`egg.js`, `egg.webp`): one random pane within two floors of the start hides a face 35 cm behind the glass. It follows the pointer, then watches the drone after 1.6 s. It blinks and squints when the jet strikes its pane unless motion is reduced. `?dev&egg` puts one in every pane.
- Warm mineral film covers up to 68% of the vision glass. The spandrel cap is 32%.
- Washed glass: broad patches vary its sheen, its rooms show a touch brighter, and a thin residue line marks where the jet stopped. The face shows only through washed glass.
- A gimballed lance under the nose swings with the jet, and with the aim while you hover.
- The jet is heavy: its aim rides a spring a little under critical (`heavyStep`, omega 5.5, zeta 0.72, 14 m/s at most). It trails the pointer, swings past a little, and the craft leans against it.
- Dirty against washed: dirty glass keeps a quarter of the street, a trace of the sky, an eighth of the drone's mirror and little sun glint, all smeared. Washed glass mirrors crisp and full.
- The shared sky at 17:27 sets the sun elevation. The glass, street cube, mist and drone share the low amber light. The offices show more light at dusk.
- Glass is a deep Vancouver teal; the rooms behind it read near black by day.
- The street reflection sharpens under the jet (roughness 0.075 on clean dry glass). The blue sky sheen separates clean glass from warm dirt.
- The drone has a clear-coated paint; the hose is coated rubber with a spiral.
- Water: fine wavelets on thin film, silt lines on depth contours, suds trail along the flow, bubble lace, a bright meniscus at rivulet edges.
- Run-off surges: speed waves down the wall bunch the water into lumps.
- Running water thins the dirt under it; muddy water thins it less.
- The jet core removes mineral rings and moss. Moss grows above the sill and lifts faster than scale. The completion check reads all three dirt channels.
- The clean edge feathers: a wide skirt thins the dirt part way, frayed by the grain.
