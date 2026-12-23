# Ice breach (`icebreach/`)

| | |
|---|---|
| Dutch | IJsdoorbraak /ˈɛizdoːrˌbraːk/ (draft) |
| Motto | Something big is coming through. |
| Shelf | Main, number 111, toy version 1.5 (Tom, 2026-12-07) |
| Stage | Alpha (Tom, 2026-12-07) |
| Series | None |
| Accent | `oklch(0.72 0.08 230)` |
| Sound | Yes |
| Legacy build | No |
| Signed off | No |

## Idea

Idea 240, batch 9. Plan: [icebreach.md](../plans/icebreach.md). Stage 1: the breach (`stimming-ri97`). Stage 2: the watch on the sail (`stimming-gbqd`).

## Rules

- One shot from a fixed eye, one sub, one floe. Metres and seconds.
- Before the breach the floe is whole: the slabs pose on a cone over the sail and the cracks open in a star. It gives once the sail top reaches the ice top: the sail lurches through and throws the slabs over it off to both sides. After the breach every slab is a rigid body: buoyancy, the hull's push, the pack's pull back home, slab on slab.
- A tap, or a click on Surface, brings her all the way up. A hold pushes slowly; let go before the breach and she sinks. Through broken ice she comes straight up.
- Six masts rise in sequence. The hatch opens. The first lookout takes a lamp forward. The second steps aft and raises binoculars. A tap recalls both crew, seals the hatch and lowers the masts before the dive. Surface cancels the recall.
- The slabs lock seven seconds after the sub stops, up or down. With the sub down, the hole freezes over in 50 s; then the floe heals whole.

## Direction

- 3D, three.js 0.170. Polar night: a low moon behind the sub and to the left, out of frame; stars; pressure ridges on the horizon in haze.
- A long lens from 115 m, the eye 7 m over the floe. The shot tilts up to keep the aerials in sight. Reduced motion holds the high framing, skips the climb and automatic lamp sweep, and puts loose chips straight onto the slabs.
- References: the ICEX surfacings on Wikimedia Commons (USS Annapolis 2009, USS Connecticut 2018, USS Hampton) and the Akula photos and side plan. Slabs lean on the sail's base and ride its top.
- The sub: the Akula from Buoy Business (`akula.glb`, 546 KB; source havoc `lab/ocean/assets`, cleared by Tom for the public repo on 2026-11-23: "Yes, it's cleared"), loaded as havoc loads it: bow to +x, 110 m long, the black core on the axis. The masts over the sail roof split off and rise once she is up. The paint is black anechoic tile, wet from the sea, with water running off as she rises.
- The floe: about 120 Voronoi slabs in a star round the sail, 1.0 m of ice under 0.24 m of snow by default. Snow tops with sastrugi and glints; blue cut faces with brine layers; algae-brown undersides. Each reset lays a new pattern. Neighbours share jagged edges. Splinters fly out from the split and stay on the moving slabs.
- Water: black open water in the hole with rings from the breach; a flood that spills over the floe from the hole (a pipe-model grid at 0.8 m cells), leaves a grey stain, and soaks in; new ice greys the hole over.
- Plume: snow powder from the break and from each knock, and sea smoke off the open water. A K3 fluid with Fire's smoke shading, ported from Ship launch's `mist.js`.

## Controls

Bar v3, from the `bar` spec in `initPage()`.

| Slot | Holds |
|---|---|
| Actions | Surface (Space): a click brings her up through the ice; held, it pushes slowly. Dive (D) |
| Slider | Ice: the ice under the snow, 0.6 to 2.6 m; stored as `stimming.icebreach.ice`. It takes effect while she is down |
| Settings | Quality (shared), Reset (fresh ice, the sub down) |

| Input | Does |
|---|---|
| Tap the stage | Surfaces her; once she is through, recalls the crew and dives |
| Hold the stage | Pushes her up slowly; let go before the breach and she goes down |
| Drag | Looks round and eases back. With the lamp out, aims it across the ice instead |
| Space, D, R | Surface or cancel recall, recall and dive, fresh ice |

## Sound

Web Audio on the shared kit, muted by default: the ballast's hiss, the floe's groan with a wandering pitch, cracks that ring in a falling chirp (sea ice is a dispersive plate), the breach's boom and volley of cracks, knocks of slabs on the hull and on each other, the rush past the hull, water in the hole, the hatch latch, two recall tones and the vents for the dive. Mute and a hidden tab stop every pending sound; the context sleeps after the last one.

## Files

| File | Holds |
|---|---|
| `index.html` | Page skeleton |
| `main.js` | Bar, camera, sub states, frame loop, gestures, plume emitters, sound cues |
| `sub.js` | The Akula load, its measures, the masts, the top heightfield for slab contacts |
| `bridge.js` | Bridge fittings, hatch, articulated crew and search lamp |
| `watch.js` | Mast, hatch and crew timing in both directions |
| `pack.js` | Pressure ridges, wind lips and loose ice |
| `akula.glb` | The model, from Buoy Business |
| `ice.js` | The Voronoi floe, slab geometry, the bulge, the rigid-body step |
| `mats.js` | Snow and ice, hull, and water materials |
| `flood.js` | The flood grid over the floe |
| `plume.js` | The K3 fluid for powder and sea smoke, its march and composite |
| `sky.js` | Sky, moon, stars, far ridges |
| `sound.js` | Web Audio |

## QA

`node --test tests/icebreach.test.mjs` checks the recall, reduced motion and matching fracture edges. At rest the page draws no frames. With reduced motion the loop stops once the pack locks.

## Open

- Tom's look at the shot, the breach and the flood.
- The icon round `icebreach-1` has no pick yet; A is on the menu.
- The flood reads as dark bands from this eye height, not as a sheet.
- Weather, Under and Pack drift are in the plan.
