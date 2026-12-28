# Bodies: how a planet or a moon is drawn

Status: draft, waits for Tom's yes · Bean: `stimming-96qv` · Plan: Tom, 2026-12-27 ("we need documentation and standardizzation on how we render them, planets especially")

This standard says how a toy draws a planet, a moon and its rings. Stars and galaxies get their own sections later.
Planetarium is the reference: its code in `planetarium/src/world/` holds every rule below. What each toy does today, and each gap: `docs/reference/bodies.md`.

It applies to Planetarium, to the orbit view of S 4417 b (`gasgiant/`), to a ringed companion in Star Chart, and to any diorama that shows a world.

## Words

| Word | Meaning |
|---|---|
| **Body** | A planet, a dwarf, a moon or a far world. One record holds its numbers. |
| **Globe** | The body's mesh: a unit sphere with the body's shape, tilt and turn. |
| **Part** | One thing drawn on or round a globe: surface, cloud deck, air, rings, storm light, aurora, plume. |
| **Profile** | A part's numbers by latitude or by radius: wind, colour, optical depth. |
| **Flow** | The fluid that carries a cloud deck. |
| **Shell** | A sphere a little larger than the globe, ray-marched: air, aurora. |
| **Star light** | The one direction the body's star shines from. |

## The record

One record per body, with these fields. Reference: `World` in `planetarium/src/world/bodies.ts`.

| Field | Unit | Rule |
|---|---|---|
| `rKm` | km | The equatorial radius, as measured |
| `flat` | ratio | Polar radius over equatorial radius |
| `tilt` | degrees | The axis to the orbit; a backward day is a negative `dayH` |
| `dayH` | hours | The sidereal day. A locked moon's day is its orbit |
| `au` | AU | The mean distance from its star |
| `parent` | id | A moon names its world |

- Each number names its source in a comment above it.
- An invented body (S 4417 b) uses the same fields with its own numbers. Its doc says that it is invented.

## Units and frames

- Numbers are km, true seconds, degrees and kelvin. A shader may scale them; the scale stands in one named constant.
- The globe is a unit sphere at the equatorial radius. Its y axis is the spin axis. `flat` scales y.
- The axis stays fixed in space. The globe turns about it.
- Latitudes are planetographic, in degrees, north positive.
- A map is equirectangular, 2 to 1. Its file comment gives the longitude at its left edge.
- A locked moon keeps longitude 0 toward its world.
- The turn runs at the true rate times the Turn step: real time, ×5, ×10, ×25, ×100.
- A shell works in the globe's own space, so it takes the body's flattening.

## Light

- A scene has one star light: a unit vector. Every part takes it. No part holds its own copy.
- In a system the star light is the `sun` signal (`shared/signals.ts`).
- The star stands in the scene at its true angular size. The body hides it by depth.
- The night side is black. Only the body's own light shows there: city lights, lava, heat, lightning, aurora.
- Each body's file names its surface law in its first comment.

| Surface | Law | Bodies today |
|---|---|---|
| Airless dust | Lommel-Seeliger: colour times 2 / (μ0 + μ) | The Moon, Mercury, Phobos |
| Thin air over dust | Half Lommel-Seeliger | Mars, Pluto |
| Thick haze, sulphur ground | Minnaert | Titan, Io |
| Land, sea and cloud | Physical material, with the air's light on it | Earth |
| Cloud deck of a giant | Standard material, rough, with the band map | Jupiter, Saturn, Uranus, Neptune, Venus |
| Own heat | Emission by temperature, from a Planck ramp | The far worlds |

- A transparent part with premultiplied blending multiplies its alpha in after the tone map and the colour space step.

## Parts

| Part | Rule | Reference |
|---|---|---|
| Globe | 160 by 80 segments. A grey globe with a 30 degree grid stands in until the surface is ready | `globe.ts` |
| Surface map | A real map where a free one exists. Tom says yes to each download (file, source, size, licence); it gets a `CREDITS.md` row | `earth.ts`, `mars.ts`, `moon.ts` |
| Cloud deck | A profile by latitude: wind in km/s and colour, 2048 texels pole to pole. The winds and colours name their papers. A map only where a real one exists (Jupiter) | `bands.ts`, `jupiterbands.ts`, `icegiant.ts` |
| Flow | One fluid for all giants and Earth: a longitude by latitude grid, 512 by 256, half float. Steps of 1800 true seconds or more. The paint maps are 2048 by 1024. The fluid has no reset | `flow.ts`, `saturn.ts`, `jupiter.ts`, `earthflow.ts` |
| Air | A shell, one scatter, Rayleigh and Mie, 24 samples a ray. The body's shadow cuts the light, so a backlit rim lights past the limb. A row of numbers per body sets the look. The shell fades out where the depth buffer cannot part it from the clouds | `airshell.ts`, `airlooks.ts` |
| Air, Earth | Hillaire's tables: transmittance 256 by 64, multiple scatter 32 by 32 | `air.ts`, `airtables.ts` |
| Rings | An annulus in the equator plane. Optical depth, colour and dust by radius come from a data file. The body shades the rings and the rings shade the clouds: both, always. Premultiplied, no depth write, drawn after the body | `rings.ts`, `ringdata.ts` |
| Storm light | Flashes stand in the night side's clouds and move with them, in short bursts | `storms.ts` |
| Aurora | A shell from 95 to 330 km, additive, on the ovals round the magnetic poles | `aurora.ts` |
| Plume, outflow | Ray-marched, in the globe's space | `io.ts`, `outflow.ts` |
| Moons as points | Lit dots at their true places, on the pull back only | `satellites.ts`, `ui/points.ts` |

A part is optional. A body takes only the parts it has in nature.

## Camera

These rules are Tom's words for the catalog toys.

- The full view's lens is 27 degrees: 50 mm on a 35 mm frame (2026-12-07: "keep focal length at 50mm").
- A visit lands with the whole disc in view, the disc 0.9 of the open stage (2026-12-07: "stay at whole disc -- that is our standard from now on").
- A switch to another body fades to black over 0.4 s; the body swaps at black (2026-12-07: "just like with star chart -- there is a fade to black").
- Big things move slowly. Reduced motion jumps.
- A scene toy shows its camera as Dev rows under `?dev`.

## Maps and loading

- Planets: 4096 by 2048 WebP. Moons: 2048 by 1024.
- A world's maps load on its first visit, with its moons' maps. A failed load tries again on the next visit.
- The size budget is hard rule 12 of `AGENTS.md`.

## Backends and cost

- WebGPU first, in TSL. Three's WebGL2 backend draws the same picture: check `?gl` and `?gpu`.
- Targets are half float, so they filter on both backends.
- `detail()` sets the pixel ratio. A part that costs a pass runs only while its body shows.
- An idle page does no per-frame work. Under reduced motion the globe stands still.

## What a toy sets, and what it does not

| A toy may | A toy may not |
|---|---|
| Give a body its record, its profiles and its air row | Keep its own copy of a part |
| Pick the parts a body takes | Change a part's shader in the toy |
| Set the camera, the cuts and the Dev values | Hold a second star light |
| Ask for an extension of a part, in the module, with a bean and Tom's yes | Draw a ring with one shadow only |

## Shared modules

The parts move to `shared/`, each with a front and a Shader bench card (`AGENTS.md`, Paramount). Until a module stands, Planetarium's file is the reference and no toy copies it.

| Module | From | State |
|---|---|---|
| Planet air | `airshell.ts`, `airlooks.ts`, `airtables.ts` | Bean `stimming-mybi`, not built |
| Planet globe | `globe.ts`, `bodies.ts`, the surface laws | Not built |
| Planet bands | `flow.ts`, the band profiles, the paint passes | Not built |
| Planet rings | `rings.ts`, `ringdata.ts`, `ringglint.ts` | Not built |
| Planet system | The star light, both ring shadows, the air | Not built |

## Open for Tom

These rules stand in one toy today. Each becomes general only on Tom's word.

1. No more than three flash starts a second (S 4417 b's rule), for every body's storm light.
2. The stepped storm strobe Tom approved in S 4417 b, as the storm light's cadence for every body.
3. The soft edge of a ring shadow: S 4417 b takes three samples across its star. One rule for every ring.
