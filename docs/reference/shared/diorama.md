# `shared/diorama/`

How this module works, in full. The index is `shared/AGENTS.md`; knobs with ranges are in `docs/reference/modules.md`.
The code wins: fix a line here in the commit that makes it false.

- Diorama kit (stimming-mgeh; Tom, 2026-12-25: "Yes, build the kit"): what a cut-open block of city is built from.
- WebGL2, three.js 0.170 to 0.187.
- Both places of Transit hub use it: the hub, and Commercial–Broadway.
- No size and no place stands in it.
- Guide, with the order of the parts: `docs/guides/diorama.md`.

## `diorama/parts.ts`

- The parts of the block.
- `makeParts({ scene, front, paint, depth })` gives `box`, `slab` (with holes), `plate`, `prism`, `escalator`, `add` for a geometry of your own and `known` for one that the field sees as boxes, each in world metres with a tone of `TONES`.
- `into(kind, build)` sends parts to a kind: a wall that opens, a wire, a pane.
- `weld()` makes one mesh a kind; `piece(build)` one that moves.
- `blocks` holds the big boxes for the field.

## `diorama/field.ts`

- The big boxes as a distance field on a grid, pure maths: `makeField(blocks, lo, size, cell)`, `thicken()`.
- A box may have a `turn` round its upright middle; `boxesIn(line, y0, y1)` fills an outline with turned boxes.

## `diorama/curb.ts`

- `makeCurbs(parts, level)` gives `curb(line, inside, { gutter, high })`: concrete pieces of 1 m and a gutter band along a pavement's edge.

## `diorama/stage.ts`, `loop.ts`, `boot.ts`

- The page of a diorama.
- `makeStage()`: canvas, renderer, intro and the loop's state.
- `makeLoop({ …, drive, still, people })`: the frame loop with Film, Slow TV and reduced motion; the toy moves its own things in `drive(dt)`, and gives false there while nothing moves, so the loop rests.
- `boot({ … })` builds the light, compiles, draws the first frame, and handles size, a hidden tab and a lost context.

## `diorama/day.ts`, `weather.ts`

- `makeDay({ …, front, pace, streets, tell })`: one hour of `daytime.js` drives the sun, the sky's light, the lamps and the exposure, and the day can run by itself.
- `makeWeather({ conditions, uWet })`: the storm comes in slowly, and the ground wets and dries as the shared conditions say (`conditions.wet`).
- Front: `day-fx.ts` (Daylight).

## `diorama/world.ts`

- `makeWorld({ low, high, mid, sun, rear, values })`: the scene, the camera, the sky's fill, the sun with a shadow box that fits the block (`aimKey(dir)`, or follows the view along a long street, `follow(x, half)`; set `LIT.uniforms.uFar` to 1 with it, so that the field casts the big shadows), and the rear light.
- Layer `DEEP` is what the puddles' mirror skips.

## `diorama/view.ts`, `focus.ts`, `input.ts`

- The camera round the block: `makeView({ renderer, stage, camera, cam, floors, ends, middle, rail })` turns, travels (with `rail`, for a long street: a drag then travels, and Shift or two fingers turn), tilts and zooms at the floor point under the pointer, eases with `step(dt)` and fits the stage with `resize()`.
- `middle` is what the farthest view looks at, for a first view of one part.
- `bindInput({ canvas, stage, view, wake })` binds the drag, the wheel, the pinch and the keys.
- `focus.ts` is its pure maths.

## `diorama/film.ts`, `grade.ts`

- `makeLook()`: the Look setting, Lively or Film, and Film in the intro.
- `makeGrade(renderer, values)`: the shared Colour grade as three.js's own tone mapping, with no extra pass.

## `diorama/cut.ts`

- The cutaway.
- `makeCut({ dark, x0, x1, back, front, ways, high, highFront, storeys, earth, under, tubes, values })`: `paint(kind, dress)` makes a part's material, `dress` does the same for `makeVehicles()`, `ground(material)` makes a plain material sink with the earth, `step(bearing, height, dt)` sinks the walls that face the camera, and `fade` is the GLSL that a toy's own shaders paste to fade past the block (`uReach`, `uDark`).
- `m.userData.cut` patches a second material of the same part.
- No storey and no height stands in it.
- Front: `cut-fx.ts`.
- Test for the kit: `tests/diorama.test.mjs`.

## `diorama/trees.ts`

- `makeTrees(parts)`: plain geometry for a block's plants.
- `tree({ x, z, foot, high, shape, wide, tint, lush })` grows a round, column, spread or cone tree, or a bush: a trunk, dark cores and sprays of leaves.
- `cover(spots, tint)` lays undergrowth.
- No wind yet.

## `diorama/skin.ts`

- The block's surfaces, one a tone: pavers, asphalt, concrete, brick, wood, metal, rails, grass, leaves, soil, lit windows (the tone `glow`), and all of them wet in the rain.
- Track ballast (`bed`) and plants drain: they have no puddles.
- In the street the `bed` is paved, and mirrors.
- `drains` names more parts with no puddles, such as a roof.
- `makeSkin({ renderer, paving, roofs, top, wet, values })` gives `dress(material)` for `cut.ts`'s `paint()`, and `tune()`.
- `paving` says where the big slabs lie; `roofGlsl()` names roofs too thin for the field, and a `cover` takes the place of both.
- It needs the field's GLSL in the same shader (`field()`), and `surfaces-gl.ts`, `water.js` and `wetground.ts`.
- Front: `skin-fx.ts`.
- The relief tiles are read `mixed` (`makeSurfacesGL(…, { mixed: true })`): soft patches take each tile from other places, so no pattern comes back over a wide face.
- `daySky(renderer, { ground, shore, clouds })` bakes the sky that metal and glass mirror.

## `diorama/cover.ts`

- `makeCover({ renderer, lo, hi, cell })`: the block from above, once, as a picture of heights.
- `covered(p)` in GLSL is true for a point with a part over it.
- Optional for `makeSkin`, `makeRain` and `makeLight`, which draws it.
- Leaves let the rain through.

## `diorama/lamps.ts`

- `makeLamps({ scene, parts, paleOver, warm, pale, ground })`: slim lamp heads (`head`), bare lights (`light`) and round bars (`tube`).
- With `ground: CUT.ground`, a lamp marked `earth` sinks with the earth.
- `build()` adds the glowing faces, `shine(k)` lights them, `flare(times)` is for the puddles' mirror, and `source` goes to `soft.ts`, which works out the light.

## `diorama/lit.ts`

- What the light's parts share: `makeLit({ renderer, camera, key, values })` gives the uniforms of every lit material, `tellSun()` and `tellPixel()`.
- Front for the whole light: `light-fx.ts` (Block light).

## `diorama/solid.ts`

- `makeSolids(blocks, { lo, size, cell }, uniforms)`: the field of `field.ts` on the graphics card, with GLSL: `field(p)` is the distance to the nearest big box, and `fieldSun()` how much sun reaches a point.

## `diorama/soft.ts`

- `makeSoft({ renderer, uniforms, low, cells, lamps })`: two grids worked out once.
- `lampAt(p, n)` is the street lamps' light, with shadows; `softAt(p, n)` is the soft light for when the probes are off.

## `diorama/probes.ts`

- `makeProbes({ renderer, lit, soft, key, fill, tones, room, horizon, rooms, values })`: bounced light by `probegi.ts` over that field.
- `build(solids)`, then `relight()` when a light moves and `tune()` after a knob.
- `rooms` is GLSL: how brightly the ceiling at `p` is lit.
- Its knobs are those of `PROBEGI_FX`.

## `diorama/puddle.ts`

- `makePuddle({ renderer, scene, camera, fill, values, picture })`: the scene as the wet street mirrors it, one more small view, in every second frame of a running scene.
- `uniforms` goes to `skin.ts`; `draw(plain, on, still)` before each frame; `ready()` builds its shaders when it first rains.
- `street` gives the street's height and slope; level at 0 without it.
- `values` holds the knobs of `WETGROUND_FX`, and `picture` those of its own front: `puddle-fx.ts` (Puddle mirror).

## `diorama/rain.ts`

- `makeRain({ renderer, scene, camera, fill, look, lo, size, roofs, top, cover, values })`: the drops of `precipfield.js` over the block and a denser crowd round the point in view, lit by the sky and the lamps, and none under a roof.
- `build(glsl, uniforms)` once the field stands, then `step(dt, rain, wind)`.
- Front: `rain-fx.ts` (Block rain).

## `diorama/fountain.ts`

- `makeFountain({ renderer, scene, key, fill, jets, drops, values })`: water jets that rise and fall back, with splashes, foam and rings where they land, lit by the sun, the sky and the lamps.
- A jet is `{ x, y, z, high, turn }`.
- Give it to `makeLight({ effects: [fountain] })`, which calls `build()`, then `step(dt, wind)` each frame.
- Front: `fountain-fx.ts` (Fountain).

## `diorama/water.ts`

- `makeWater({ renderer, scene, camera, key, fill, level, outline, colour, again, values })`: level water on the block, such as a harbour, with the waves of `water.js`, rain rings, sun glitter and a true mirror.
- `outline` is its edge in x and z.
- Give it to `makeLight({ effects })`, `beside(puddle)` to `makeRays()` as its puddle, and join it to the Sea: `makeSea().join({ blockwater })`.
- The mirror is a second view of `puddle.ts`: it draws at Medium and High, in every second frame of a running scene.
- At Low the water mirrors the sky only.
- Front: `water-fx.ts` (Block water).

## `diorama/ridge.ts`

- `makeRidge({ scene, fill, outlines, back, mid, ring, cover, values })`: far mountains behind the block as flat outlines, at their true direction and angle, on a ring round it.
- `outlines` is what a bake writes from a height map, `back` the compass heading of the block's back, and `cover()` the clouds, 0 to 1: rain clouds hide the tops.
- It follows the sky's light on its own, draws behind all else, and the puddles' mirror skips it.
- A band can have its own `from`, `step`, `gain`, `firm` and `out`, so a town's towers are one too.
- `show(on)`, and `tune()` after a knob.
- Front: `ridge-fx.ts` (Far ridge).

## `diorama/wake.ts`

- A boat's wake for `water.ts`: white water behind each hull, the V of the waves, and the smooth lane.
- `makeWater({ boat: { long, wide, hull, cell } })` makes it, and `sail(trail)` lays it: where the boat was, the newest place first (`Trace`: x, z, its way u and v, speed, age, push).
- It draws a ribbon into a map from above, only while a boat sails.
- The knobs are those of Block water.

## `diorama/flights.ts`, `routes.ts`, `crowd.ts`

- The people's world, pure maths.
- `flight()` and `holeOf()`: escalators and their holes.
- `makeRoutes({ floors, links, crossings })`: `route(a, b)` is the quickest way over all floors, round the walls.
- `makeCrowd({ count, routes, stops, gates, passers, walks })`: people come in, wait, board and get off, and look before they cross.
- Test: `tests/transit-crowd.test.mjs`.

## `diorama/people.ts`

- `makePeople({ scene, cut, folk, crowd, count, more })`: the crowd as the cards of `figures.ts`, with their shadows; `more` puts who rides in a vehicle or on a bicycle.
- Front: `folk-fx.ts` (People).

## `diorama/folk.ts`

- `makeFolk()`: the shadows of the people of `figures.ts` as rays.
- Each frame: `start(count)`, `put(...)` for each person, `done(time)`.

## `diorama/shade.ts`

- `makeShade({ renderer, camera, key, values })`: the edges of the sun's shadows on the block, traced in a small picture on `vehicles/trace.ts`.
- Front: `shade-fx.ts` (Traced shadows).

## `diorama/screen.ts`

- `makeScreen({ renderer, camera, wet, values })`: contact shade (HBAO) and reflections from the picture itself (SSR), for the block and the vehicles.
- They draw normals and depth in a small picture first.
- `rays.ts` makes it and draws it, the lit materials read it through `light.ts`, and the loop calls `keep()` after each frame.
- Front: `screen-fx.ts` (Block screen light).

## `diorama/lampshade.ts`, `lampmap.ts`

- Shadows of people and vehicles from the street lamps, by rays, in the small picture of `screen.ts` at Medium and High.
- Each point looks at the two lamps that light it most.
- `lampmap.ts` is pure: it lists who may shade each cell of the ground.
- A place asks for it with `lampshade` in `makeRays()`.
- Front: `lampshade-fx.ts` (Lamp shadows).

## `diorama/level.ts`

- `LEVEL`: the page's level of detail, `low`, `medium`, `high`, or null, and `LIGHTING`: what each level switches on.
- `lights.setLevel(level)` sets both; `lights.setLight(flags)` sets the switches of `graphics.ts` one by one, and `LEVEL.has('ao')` reads one.
- Low has the soft light and few screen rays, Medium adds contact shade and more rays, High has bounced light and traced rays.
- `view.ts` takes the pixel ratio from the level.

## `diorama/rays.ts`

- `makeRays({ … })`: the wet street's mirror, the traced shadow edges and what the vehicles mirror, drawn before each frame with `draw(still)`.
- `sun(on)` and `follow()` keep the tables with a sun that moves.
- It needs `makeVehicles({ mirror })`.

## `diorama/light.ts`

- `makeLight({ … })` joins all of the light and patches it into every lit material: `lightUp()` once, `setFull(on)` for the viewer's GI and ray tracing switch, `lowSun(k)`, `relit()` after a lost context.
- Transit hub's `src/scene/lit.ts`, `wet.ts` and `light.ts` show the wiring.
