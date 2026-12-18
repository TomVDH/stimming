# Zena Wash: a drone cleans an office facade

Status: active · Bean: `stimming-5j4s` · Epic: `stimming-vk1p` · Hub: `stimming-yjm9`

## Intent

Tom, 2026-12-18: a link-only ZD1000 mode. The drone cleans the side of an office building with the Pressure washer gameplay.
Tom, 2026-12-18: "we are not rewriting the powerwashing toy -- we're kind of making a new one".
Tom, 2026-12-18: "let's make it nice -- powerwash has nice water graphics etc -- dirt flushing away -- we'll innately retain those".

The page is an internal product demo for the ZenaDrone 1000. It is not on the menu, in All Toys or in the Lab. The site is public, so the page is unlisted, not private.
ZenaTech markets tethered power washing on its IQ Square drone. The demo shows the same job on the ZD1000.

## Goals

- The Pressure washer feel on a wall: one gesture leaves a crisp clean stripe; dirty water flushes down the facade; wet surfaces dry back.
- The drone reads as the hero: a steady hover at the wall, the jet's push, the hose tether, rotor sound.
- Clean glass shows offices behind it (phase 5, after the shared rooms bean).

## Non-goals

- No change to Pressure washer (`washer/`). Its code is a reference only.
- No change to the Zena toy page (`drone/index.html`, `drone/main.js`).
- No full manual flight in this mode. The Zena toy already does that.
- No score, timer or fail state in the first version (Tom decides later).

## Anti-goals

- Dirt that only fades out. The dirt must move: it runs down as muddy water and leaves streaks that dry.
- A jet that looks like a CSS line or a flat sprite.
- A drone that drifts into the wall or needs skill to hold still.
- Lettering or maker's marks on the airframe (`docs/toys/drone.md`).

## Constraints

- Plain JS on three.js 0.170 and WebGL, as Zena. Copy the importmap word for word from `docs/standards/code.md`.
- Import Zena's modules; never copy them: `drone/airframe.js` (`airframe`) and `drone/sound.js` (`createRotorSound`). No flight model: the drone does not fly dynamically in this mode (Tom, 2026-12-18).
- A change to those Zena modules is allowed only when it keeps the Zena toy the same. Check Zena after each one.
- The shared shell: `initPage`, `whenVisible`, `reduced`, `pageReady`, `pixelRatio`, `onQuality`, `audioKit` from `shared/stim.js`; `intro` from `shared/intro.js`.
- Shared effects where they exist: `shared/glow.js` (`bloomChain`), `shared/grade.js`, `shared/output.js`. Each shared module shows its rows in the `?dev` sheet (`shared/devrows.js`).
- Rooms come only from `shared/megacity/near/rooms.js` through `stimming-af4l` (Tom's yes first). No local room shader.
- `noindex`; no `toys.json` entry; no menu tile.
- Size: under 2.5 MB. Idle pages do no per-frame work. Sound muted by default. Respect `prefers-reduced-motion`.

## Approaches

1. **The Pressure washer simulation on the facade (picked by Tom, 2026-12-18).** Rebuild washer's dirt, water, stamp, rivulet and dry passes for a vertical surface in the facade's texture space; gravity runs down the wall. The jet, mist and drops become 3D particles. Closest to the washer feel; the most work.
2. Paint a dirt mask off and fake the water with decals. Fast and cheap, but the dirt does not flush away.
3. Use `shared/fluid2d.js` on the wall. Real fluid motion, but tuned for smoke; a water film is a research job.

## Decided

| Decision | Who |
|---|---|
| A new page, not a rewrite of Pressure washer | Tom |
| Approach 1: the washer simulation on the facade | Tom |
| ZenaDrone 1000 named on the hub pages; the airframe unmarked | Tom |
| No dynamic flying: the drone moves directly, with a procedural hover bob and a kick back when the jet fires | Tom, 2026-12-18 |
| Dirty water runs all the way down to the pavement | Claude's call |
| Press and drag sprays; the drone follows the pointer | Tom, 2026-12-18 |
| Laptop first: the full look on a laptop or big screen; phones get a lighter quality with less water detail | Tom, 2026-12-18 |
| Chase view only in version one; no Gimbal feed (the feed is mono and hides the dirt) | Claude's call |
| The mural is drawn in code with Canvas 2D, as the washer's fresco panels; no image file | Claude's call |
| Page at `drone/zd1000/wash/`; it works alone before the hub exists | Claude's call |
| The grime code lives in this page, not in `shared/`: only this page uses it. `stimming-f8nt` is scrapped | Claude's call |

## Design

### Files

| File | Role |
|---|---|
| `drone/zd1000/wash/index.html` | Page, importmap, styles, the Bar |
| `drone/zd1000/wash/main.js` | Renderer, scene, camera, loop, the Bar, sleep |
| `drone/zd1000/wash/facade.js` | The building: geometry, UV layout, the baked albedo and gloss maps, the facade material |
| `drone/zd1000/wash/grime.js` | The texture-space sim: dirt, water, stamp, rivulets, drying |
| `drone/zd1000/wash/jet.js` | Nozzle, fan sheet, drops, mist, the hit point |
| `drone/zd1000/wash/pilot.js` | Moves the drone: eased glide to the target, distance hold, hover bob, jet kick |
| `drone/zd1000/wash/tether.js` | Hose from the drone down into the haze |
| `drone/zd1000/wash/sound.js` | Jet hiss, splash on glass and stone; the rotors come from `drone/sound.js` |

### The building

- One flat office facade, about 30 m wide and 30 m high: curtain-wall bays of glass in aluminium mullions, concrete spandrel bands at each floor, a sill ledge under each window row, and one blank concrete end bay.
- The scene around it stays simple: an endless tower with no ground, towers across the street, a far city behind fog. The view is outside on a clear late afternoon, with the sun low across the facade for glints (Claude's call). Look: `docs/plans/zena-wash-look.md`.
- The facade has one UV layout over the whole face: 1 m of wall is the same texel count everywhere.

### Grime (`grime.js`)

The washer's passes, turned for a wall. Read `washer/index.html` (`DIRT_FS`, `WATER_FS`, `STAMP_FS`, `RIV_VS`, `RIV_FS`, `SHADE_FS`) and `docs/toys/washer.md` (Render pipeline) for how each one works.

| Pass | Does on the wall |
|---|---|
| Dirt bake | Film and crust from the place: rain-washed soot streaks under each sill, pollution film thicker near the street, green algae on the shaded concrete, bird droppings on the ledges, a tide line of splash dirt at the base |
| Stamp | The jet's footprint over the frame removes film and crust, in sub-steps so a fast drag stays a line |
| Water | Depth and mud flow down the wall; sills and mullions catch water, then spill it in drips; glass sheds faster than concrete; bare concrete drinks; wet areas dry back |
| Rivulets | Muddy heads run down from the jet and leave trails that dry as faint streaks |
| Shade | The facade material reads the maps: dirt over albedo, wet darkening, gloss on wet glass and stone, mud tint, foam at the jet line |

- Detail: one high-detail sim window (about 8 m by 8 m) follows the drone. A low-detail map holds the whole facade's dirt and its drying streaks. When the window moves, it writes back to the full map and reads the new area in.
- Water runs down the tower: ledge to ledge, off the mullion lines, and it leaves streaks in the full map as it dries. There is no ground. The builder sets the sizes within the size and frame budget.
- A frame runs only while the jet sprays, water runs, a surface dries or the drone moves.

### The picture under the dirt

The blank concrete end bay hides a faded painted mural under heavy grime. It is a large plain image with no words and no brand: a heron over water (Claude's call; Tom may change it). It is drawn in code with Canvas 2D, as the washer's `frescoPic`.

### Jet (`jet.js`)

- A nozzle on a short arm under the airframe, aimed at the wall.
- The hit point is a raycast from the nozzle to the facade. Its UV, the fan's angle and the jet's power go to the stamp pass.
- Distance sets the footprint: close gives a narrow, strong stripe; far gives a wide, weak one. The fan lies across the direction of travel, as in the washer.
- Look: a thin bright fan sheet near the nozzle, which breaks into drops, plus a mist cloud at the wall. The mist drifts with the wind and catches the sun. The washer's bloom carries over through `bloomChain`.
- Mist: the shared fluid smoke (`shared/smoke2d.ts`) as water mist in the plane of the wall (Tom, 2026-12-18; `stimming-y5dy`, Tom's yes on the module change first). Drops: check `shared/spray.ts` and `shared/splash.ts` first.
- The jet kicks the drone back a little when it starts, and the drone shakes slightly while it sprays.

### Pilot (`pilot.js`)

- No flight model. The drone moves directly: an eased glide to the target point at a capped speed, square to the wall, at a set distance (default 2.5 m, 1.2 m to 5 m).
- Life without physics: a slow hover bob, a small tilt into each move, a kick back when the jet starts, a fine shake while it sprays. Reduced motion keeps the bob and shake still.
- The rotors spin from `airframe`; their sound comes from `createRotorSound`, driven by the drone's moves.
- The target is the point on the wall under the pointer. The chase camera lags, so the point under a still finger stays put.
- Press and drag sprays (Tom, 2026-12-18): the drone glides after the pointer and the jet cuts the stripe, as in the washer. Press and hold in place sprays one spot clean.
- Move without spraying: right-drag, a two-finger drag, or WASD or arrows. Wheel, pinch, Q and E change the distance. Space sprays where the drone is.
- Gamepad: left stick moves, right trigger sprays, bumpers change the distance.

### Tether (`tether.js`)

A hose and power line from a cart on the pavement to the drone: a sagging curve that sways a little with the drone's moves. It never pulls the drone.

### Camera and views

- Chase: behind and to one side of the drone, so the jet and the wall both show. It follows the drone with lag. The only view in version one.

### The Bar (v3)

| Slot | Holds |
|---|---|
| Choice | None in version one |
| Actions | Reset (R): the facade gets dirty again, with the grime growing back over 2.4 s as in the washer |
| Slider | Wind, 0 to 8 m/s (as Zena) |
| Key strip | drag spray, right-drag move, wheel distance |
| Settings | Quality, Reset |
| Dev (`?dev`) | Exposure, Bloom, Mist, Jet power, Drying, the shared module rows; `?dev&clean` starts clean |

### Sound

Muted by default. Jet hiss with pressure; splash that changes on glass and concrete; drips; the rotors from `drone/sound.js`. Stops 1 s after the last sound.

## Phases

Each phase ends with Tom's look at `http://localhost:8000/drone/zd1000/wash/?dev`.

1. Spike: the facade, the drone's moves and the stamp only (dirt comes off, no water). Tom judges the feel.
2. Water: run-off down the wall, sills, drips, rivulets, wet and dry.
3. Jet look: fan sheet, drops, mist, bloom; the tether.
4. Grime by place, and the mural.
5. Rooms behind clean glass, after `stimming-af4l` (Tom's yes).
6. Facade realism: the wall must read as a real office building (Tom, 2026-12-18: not convincing yet). Depth in the curtain wall, reflections, the block's edges and roof, the street.
   - Water reads the surface, as in Pressure washer (Tom, 2026-12-18). Each surface gets a material map like the washer's `uB1`: R height, G porosity, B joint.
   - The water map uses it: water slides into mullion grooves and panel joints; porous concrete drinks; joints dry last.
   - The shade uses it: relief normals, parallax depth, a height-map sun shadow, and water filling the joints flat.
   - Per-surface gloss and metal: anodised mullions, glass, concrete, the spandrel panels.
7. Sound, the Bar, reduced motion, sizes 1280 x 800, 375 x 812 and 812 x 375 (phones on the lighter quality), idle sleep, the toy doc section.

## Left to the builder

- Texture sizes, the high-detail window size and the write-back between window and full map, within the budget.
- The exact grime palettes and rates.
- The ground scene props.
- The pilot's gains, speed cap and easing.
- How the fan sheet is drawn (mesh, particles or both).
