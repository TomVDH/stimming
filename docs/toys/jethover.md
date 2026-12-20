# Jet hover (`jethover/`)

| | |
|---|---|
| Dutch | Zweefjet /ˈzʋeːfˌdʒɛt/ (draft) |
| Motto | Staying put takes quite a bit of effort. |
| Shelf | Lab, tag "Stimming Lab" |
| Stage | None |
| Series | None |
| Accent | `oklch(0.72 0.13 285)` |
| Sound | Yes |
| Legacy build | No |
| Signed off | No |

## Idea

Idea 366, group C, a cinematic diorama: a VTOL jet hovers on its turbofans with the afterburner lit. Bean `stimming-ay6n`. Plan: [jethover.md](../plans/jethover.md).
Tom sized the full toy XXL. This build is the MVP: one shot, the hover. The plan names the later stages.

## Rules

- The craft shows again, with the exhaust under its two nozzles (Tom, 2026-11-30: "can we integrate it with the jet"). A drag still moves it across and up.

- One craft, one pad, one shot. No modes, no start-up, no landing.
- The hover craft is a Harrier model and the flight craft a Su-57 model, both by 42manako, CC BY 4.0 (Tom, 2026-12-14: "harrier becomes the vtol jet with the current jet exhausts -- su becomes reg fighter in flight"). Insignia, unit text and numbers are painted out of their textures (Tom: "Paint them out"). The toy's name stays generic (hard rule 11). Two flight-only crafts follow (Tom, 2026-12-14: "two new crafts -- tu 95 does not have yet -- just soot smoke exhaust"): a Tu-160 by KOG_THORNS and a Tu-95 by helijah, both CC BY 4.0, markings painted out the same way.
- The heat carries the shot: plumes, shock diamonds, shimmer, steam and haze answer the throttle.

## Direction

- 3D, a fixed long-lens shot as Villeneuve frames scale (Tom, 2026-11-23: "more villeneuveian the camera and positioning"). The eye stands 1.7 m up, 150 m out on the apron, with a 9 degree lens.
- The craft hovers nose on, a little off the axis, small in the middle of the frame. The two plumes stand side by side.
- Behind it stands a real range: a photo plate (Tom, 2026-11-23: "photo real backdrop here", "Photo plate"). Cadiz Wilderness by Bob Wick, BLM, public domain, shot at 200 mm at blue hour. The sky is masked out, so the drawn sky, stars and sun glow show above it. A row of far lights runs along the plain at its foot. Drawn ranges remain only outside the plate, past the frame edges.
- The long lens is where heat haze shows in real life: the hot gas bends the far ranges and the lights.
- Four times of day (Tom, 2026-11-23: "lets add ToD -- 4 times of day"). Dusk is the default: blue hour, just after sunset, the camera toward the last light, the craft warm underneath from its own exhaust. Dawn: a peach glow behind the ranges, morning mist. Day: a pale, dusty haze, the ranges faint. Night: stars, the far lights bright, the exhaust the only strong light.
- A dry concrete apron runs to 260 m. It shows only a faint, blurred sheen at grazing angles: no mirror, so it does not read as water (Tom, 2026-11-23: "it is not floating above water").
- A tall stage widens the lens to 17 degrees and backs off until 30 m of width fits.
- A tight lens (L) sits beside the wide shot, to judge the heat shimmer against the far country (Tom, 2026-11-23: "Yes, tight lens"). It stays at the same place and narrows to 10 m across at the plumes (6 m on a tall stage), aimed at the pad between them. The frame holds the two plumes, the pad blast, and the hills, mesas and far lights behind them. The wide shot stays the default: it is the Villeneuve shot Tom asked for; the tight one is a test view. The pick is stored as `stimming.jethover.lens`.

## Vehicles

Two vehicles and one flight scene, one at a time (Tom, 2026-11-30: "add new vehicle -- huge carryall with 4 filthy and big thrusters").

| Vehicle | Model | Jets | Hover | Camera |
|---|---|---|---|---|
| Jet | The Harrier (`harrier.glb`, 0.3 MB). Its four nozzles point aft in the model; the code splits each nozzle cowl off and turns it down about its own centre, so the jets leave the real nozzle mouths (Tom, 2026-12-14: "can we get the hover jets for the harrier to come from where its funnels actually are"). The swivel turns them with the lean. The gear stays down | Two hot rear nozzles (0.4 m glow), under the wing's trailing edge; the two cold front nozzles run as fan jets | 6.1 m | 150 m out |
| Carryall | A heavy carryall of my own design (Tom, 2026-12-06: "ducted jets", "dirty massive engines"; the flying crane before it was dropped): a broad flat hull with a raised back, a cab with lit windows on the nose, twin tail booms with canted fins, an oxide-red load clamped under the belly, and four massive ducted engines, 6.2 m across, on trunnions. The whole duct turns: it takes the thrust vectoring, and it turns 45 degrees aft for flight. Filthy paint | Four hot thrusters (1.3 m), 17 x 17 m apart | 17 m | 2.7 times further out |
| Bomber | A heavy swing-wing bomber of my own design (Tom, 2026-12-06: "scary strategic bomber", "multiple big engines having sooty large cone exhausts"): a needle body 55 m long, broad wing roots, wings swept far back, one tall fin with the tailplane on it, near-black paint, and two paired nacelles under the wing roots | Four hot nozzles (0.85 m), fixed, pointing aft | None: it flies only, at 34 m | 3.6 times further out; far lens 240 m across |
| Swing-wing | The Tu-160 (`tu160.glb`, 0.4 MB), gear removed. The code splits the outer wing panels off at the glove; they sweep from 20 to 65 degrees as the airspeed builds from 45 to 75 m/s (Tom, 2026-12-14: "aniamte the swing wing on the blackjack") | Four hot nozzles (0.75 m), fixed, pointing aft | None: it flies only, at 34 m | As the bomber |
| Turboprop | The Tu-95 (`tu95.glb`, 0.3 MB), gear and cockpit gauges removed. The code splits each contra-rotating prop into its front and rear disc; the two turn opposite ways, faster with power, under a faint blur disc that rises with power (Tom, 2026-12-14: "aniamte the tu 95 props correctly"). Reduced motion stops them | Four soot exhausts at the nacelle rings: no flame, no glow, no diamonds, no lamps (`flame: false`) | None: it flies only, at 34 m | As the bomber |

**Flight** flies the Su-57 (`su57.glb`, 0.6 MB; Tom, 2026-12-14: "su becomes reg fighter in flight"): its gear is removed in code, its two fixed nozzles (0.55 m) point aft, and the camera stands 1.4 times further out, as the fighter is 20 m long. Where the steps below say the jet, the flight craft is now the Su-57. **Flight** is a scene of its own on the same V key, after the carryall (Tom, 2026-12-06: "can we get the jet to fly horizontally with thrusters in line with fuselage", "Separate scene"). Step 1, an MVP: the jet flies level and side-on at 14 m, nose to the right, gear up, the lift fan shut, the two nozzles turned aft. The ground slides under it at the airspeed (`U.scroll`). The airspeed builds and bleeds slowly toward 27 m/s at cut and 78 m/s at full power, so more power reads as a surge, and the craft runs up to 4 m ahead of the eye while it gains speed (Tom, 2026-12-14: "when throttle goes up -- the accleeration will icnrease vis a vis the ground"). No pad gas runs. The exhaust box is 16 x 5 x 5 m, lies aft of the nozzles and rides at their height. The flame is short and cool at the cruise setting; a hold is the afterburner and runs it to full length (9 m by default). Soot Amount is 0.25. A drag moves the jet a little across and up; the throttle lifts nothing. Dev values persist under `dev3f.*`. `?scene=flight` (or `jet`, `carry`) picks a scene for one load and stores nothing. Open: air does not yet stream past the exhaust, the box keeps its wall fade, shock diamonds and the sound are the hover's. Step 2 (Tom, 2026-12-06: "Trail and air"): an air stream runs aft through the exhaust box (`jet.js` `stream`, `streamK`), 10 to 17 m/s with the throttle, and passes its end walls. The box is 26 x 4 x 4 m, so the trail leaves the view. In flight the L key is a far lens, not a tight one: a frame 38 m across, with the eye 8 m aft, so the jet sits right of its trail (Tom, 2026-12-06: "allow me to zoom out"). The carryall has the same scene (`carryfly`; Tom, 2026-12-06: "we weant a horizontal flight mode for tis one"): it flies at 26 m with its four ducts straight down, and the hull tilts nose down, 7 degrees at idle to 15 degrees at full throttle (`tilt`; Tom, 2026-12-14: "just angle the funnels down and have it tilt forward as it goes"); the exhaust box spans all four engines and sits 5 m lower. Step 3 (Tom, 2026-12-06: "allow me to zoom out moor so i can see the smoke or soot trail -- it needs to respond to the aircarfts changes in altitude"): the flight exhaust box is 56 m longer than the nozzle span and 9 m plus a nozzle diameter tall, at about 800,000 cells. The far lens moves the eye back and aft and keeps the 9 degree lens: 75 m across for the jet, 150 m for the carryall. On a tall stage the eye moves 0.6 as far aft, so the craft stays in the frame. Diamonds in flight (Tom, 2026-12-06: "Yes, diamonds"): the drawn first plume carries them (`fx.js` `U.dia`, from the Diamonds row, 2 at most). In flight its body and mouth run 0.6 dimmer, its beads up to 3.5 times brighter, and the beads fade slower down the jet, so they read at full throttle by day and by night. The hover's plume is unchanged. The fluid's own diamonds (`jet.js` `dia`) do not show in flight: the strip and the soot cover them. Step 4 (Tom, 2026-12-06: "can we have longer msoke trails", "allow me to mvoe the aircraft a little more"): the box length, the drag range and the air stream grow with the craft's distance from the eye (`distK`; the jet counts as 1.6 for the range). The box is 56 m times `distK` long: 56 m for the jet, 151 m for the carryall, 202 m for the bomber. The drag moves the craft 5 m times the factor across and up, 4 m times it down. The air stream runs the square root of `distK` faster. In flight the craft answers the drag as an aircraft does (`fly()` in `main.js`; Tom, 2026-12-14: "have teh flight response to my cursor be a bit more relaistic and better"). The height error asks for a climb rate, 9 m/s at most; the nose turns to that flight path at 0.6 rad/s at most, and the climb follows the nose about 0.2 s later. A pull-up adds angle of attack, 0.06 rad at most. Fore and aft, the error asks for a speed, 12 m/s at most; thrust gives 5 m/s2 forward and drag 4 back. A push forward asks the engine for up to 0.35 more throttle, so the afterburner lights. Light buffet rolls and pitches the craft with power; reduced motion stops it. `agile` in `VEHICLES` scales every rate, as 0.35 plus 0.65 times it: 1 for the fighter, 0.5 for the carryall, 0.45 for the bomber and the Tu-160, 0.4 for the Tu-95. The drag reaches 1.5 times `distK` (2.5 at least): 8 m times that fore and aft, 9 m times it up, 7 m times it down, never under 6 m (Tom, 2026-12-14: "allow us for more dragabiltiy for all crafts too"). In the hover the drag reaches 6 m fore and aft. The long boxes of the carryall and the bomber take about 1,200,000 cells. The air stream takes the box's own speed away, so the trail stays behind in the air when the craft climbs or dives.

`scene.js` `VEHICLES` holds each vehicle's model, jet slots, hover, camera and lamp gain. The gas, the apron and the lamps take four jet slots. The exhaust box spans the hot nozzles and holds about 420,000 cells, so the carryall's cells are coarser than the jet's. Each vehicle stores its own Dev values.

The Harrier's pad wash has its own reach. The Gas row sets the base distance. The pad jets multiply it by `1 + 1.3 × rpm`, so the wash still reaches the apron as the jet lifts. The hot rear pair drives a stronger sheet than the cold front pair. The visible plumes keep their own lengths.

The Harrier's nozzle shimmer uses 0.165 m cells drifting with the exhaust at the defaults. The pad wash moves and catches light without refracting the view.

The two hot Harrier outlets also use `makeNozzleBend` from `shared/jet.ts`. Streaks travel along the swivel axes at the core speed. They refract the luminous plume and the view behind it, fade downstream and stop at cut. Dev → Heat haze: Ribs controls strength, Rib width sets spacing, Rib length sets reach and Speed scales travel. The Jet exhaust card uses the same controls.

On the Harrier, drag adds power only while held. At release the engine spools to the slider setting. At the defaults, the core moves at 29 m/s in hover and 40 m/s at full lift. The plume grows from 3 m to 4.95 m. Below 6% rpm the hot jets stop feeding heat and soot, the lamps go dark and the remaining gas cools. At cut the wheels settle level on the pad.

## Controls

Bar v3, from the `bar` spec in `initPage()`.

| Slot | Holds |
|---|---|
| Time | A ribbon tray: Dawn, Day, Dusk, Night (keys 1 to 4, with no buttons; Tom, 2026-12-14: "coimbine ToD in a tray too"); stored as `stimming.jethover.time` |
| Actions | Two ribbon trays (Tom, 2026-12-14: "clean up the bar and switchers -- use stack trays for now"). Craft opens a tray with one tile per scene, grouped by craft: Jet (Hover, Flight), Carryall (Hover, Flight), Bomber (Flight), Swing-wing (Flight), Turboprop (Flight). The two Tupolev models load the first time their scene is picked. V steps to the next craft and keeps hover or flight. View opens a tray: Tight, Wide, Top, Bottom, Chase, Orbit (Tom, 2026-12-14: "add bottom biew too -- allow us to stil lsway the craft from those vies pls", "lets have a tailgate [...] view too where we can sway in all degrees with the plane", "give us an orbit cam too on the plane pls"). T steps through side, top, bottom, chase and orbit. Lens (L), Flight (F) and Top (T) stay as keys with no button. Lens: wide or tight, far in flight. Flight: the hover or level flight; the bomber has no hover, so F does nothing on it. Top (stored as `stimming.jethover.top`): the eye swings up over the craft in about a second and looks straight down, as far off as the side eye, with the nose still to the right (Tom, 2026-12-06: "can we get a top down view here too"); it works in the hover and in flight, with both lenses, and from above a drag moves the craft fore and aft and sways it across: the craft yaws and banks toward the drag and levels again on release. Bottom is the top view from under the craft, nose still to the right. Chase sits behind and above the tail, far enough back that the whole craft is in frame; there a drag only sways the craft (bank, turn and pitch) and it returns on release (Tom: "we an't quite steer it -- this is just to sway it around", "chase means it has the entire plane in motion and view"). Orbit circles the craft at the side eye's distance: a drag turns the eye; Ctrl and a drag sway the craft as in Chase (Tom: "this takes off swaing unless holding control and dragging"); Move (M, on by default, in Settings since 2026-12-14: "clean up the bar temporarily"): a drag moves the craft (Tom, 2026-12-06: "pls clean up the controls here"). The scene is stored as `stimming.jethover.vehicle`; a change swaps the craft, the exhaust box, the camera and the Dev values in place, with no reload (Tom, 2026-12-06: "not require the toy to have to reload"). The old scene runs on while the new exhaust compiles, and the two newest exhausts stay built, so a switch back is instant (Tom, 2026-12-14: "there is massive load between siwtching"). A new scene starts with 0.5 s of gas, not 2 s |
| Slider | Throttle, 0 (cut) to 1; the top is the craft's full power: full reheat on the jets, full power on the carryall and the turboprop (Tom, 2026-12-14: "have the throttle range go from cut it to full afterburn -- correspdoning to craft"). While the hand drags the craft, the slider shows what the drag asks (Tom: "ahve the throttle dynamically respond as we drag the craft around"): in flight a push forward asks up to 0.35 more, in the hover a climb asks up to 0.35 more and a sink 0.3 less. Under 0.2 the hover craft settles toward the pad. The top was full reheat before (Tom, 2026-12-06: "lets get thorttle behind the sliders rather than clickign and dragging the plane"). In the hover it also lifts the craft, up to about 2.7 m; stored as `stimming.jethover.throttle` |
| Settings | Look: Lively or Film, the shared Film (`film-tsl.js` `makeToyFilm`, toy `jethover`): 30 fps, a frame blend, shutter blur on the scene depth, and the film finish; the toy's own grain stops while it runs; reduced motion draws no Film; stored as `stimming.jethover.look` (Tom, 2026-12-14: "we want to bring full film mode in here too"). Move: on or off (key M), stored as `stimming.jethover.move`. Quality (shared), Reset (the hover setting back to 0.45, the emitter back to the centre and the hover height). Dev holds the shared Film group (`filmRows`) |
| Dev (`?dev`) | The bar's standard Dev popover, `dev: [...]` rows (Tom, 2026-12-06: "clean up this toys controsl deve menu bring in standard style"). Each scene keeps its own values under `dev3` (jet), `dev3f` (flight), `dev5c` (carryall) or `dev5cf` (carryall flight); the Tu-160 uses `dev6t`, the Tu-95 `dev6p`; the toy stores them, not the bar. Every scene starts from the jet's defaults (Tom, 2026-12-06: "get the jey defaults to the carry-all"). Every flight scene then takes Tom's Dev values for the jet in flight (2026-12-06: "the exhaust efects we have for our small jet -- brign them to the bomber and the carryall"): Length 20, Soot Amount 3.65, Darkness 0.54, Lifetime 10, Speed 1.75, Hot glow 2.05, Lamp light 10. The bomber stores its values under `dev5b` and takes the jet's flight exhaust with its own Nozzle radius, 0.85 (`VEHICLES.bomber.tune`; Tom, 2026-12-06: "can we get the same jets as the JET"). The carryall takes only its own Nozzle radius (1.3); the rest is the jet's exhaust (Tom, 2026-12-06: "carryall jet effect is fucked -- pls put the jet's there"). The first group, Frame, holds one readout: the smoothed frame time in ms and the quality rung, updated three times a second; a click resets the rung (Tom, 2026-12-06: "Yes, add readout"). Look ends with two buttons for all rows: Copy JSON (to the clipboard and the console; Tom, 2026-12-06: "alow json export from dve menu") and Reset. Rows, one group for each part of the shot (Tom, 2026-12-06: "pls group and clean up crrent dev settings"): Flame and plume shape, which acts on the fluid flame and the first plume alike (Length, Nozzle radius, Spread, Tail feather). Flame, the fluid alone (Brightness, Heat, Flow speed, Turbulence, Diamonds). First plume, the drawn strip; its height follows the throttle (Brightness, Width). Soot (Amount, Darkness, Lifetime, Speed, Lamp light, Hot glow). Gas, both gases (Brightness, Smoothing, Smoke dimming, Sunlight, Gas speed, Pad gas reach). Heat haze (Heat to shimmer, Bend strength, Bend limit, Smoothing, Speed, Flicker size, Ribs, Rib width, Rib length; Show heat paints the heat sum red over a dimmed frame). Look (Exposure, Bloom, Grain). The row names match the bench's. Values persist per vehicle under `stimming.jethover.dev3.*` and `dev3c.*`; a regroup keeps them |
| How to play | Drag, 1 2 3 4, L, T, V, F, M |

| Gesture | Does |
|---|---|
| Drag, with Move on | The craft follows the pointer, across and up, and stays where the hand leaves it. A press does not change the throttle |
| Keys | 1 to 4 pick the time of day; L the lens; T the side or top view; V the craft; F the hover or flight; M Move on or off |
| Wheel, pinch, tilt | None |

## Renderer and libraries

| | |
|---|---|
| Stack type | Compute |
| Tier | three.js 0.186.1 WebGPU (`WebGPURenderer`, TSL), WebGPU backend only (Tom, 2026-11-23: "truster will become webgpu") |
| Libraries | `three/webgpu`, `three/tsl`, `BloomNode`, `GaussianBlurNode`, `curlNoise`, `GLTFLoader` with the meshopt decoder (`models.js`); shared `jet.js`, `film-tsl.js`, `film-dev.js`; Web Audio for sound |
| Kits | K3: `shared/jet.js` (moved from `gas.js`, Tom, 2026-12-08: "can the jet hover be brought in the shared fx"), a copy of `shared/fire.js` with Jet hover's additions marked; Jet hover is its reference |
| Importmap | Differs: three 0.186.1 entries only, word for word from `galaxy/index.html` |

## Shared modules

| Module | Imports |
|---|---|
| `shared/stim.js` | `initPage`, `whenVisible`, `pageReady`, `stage`, `reduced`, `onReducedChange`, `audioKit`, `sound` |
| `shared/intro.js` | `intro` |
| `shared/detail.js` | `detail` |
| `shared/daytime.js` | `HOURS`, `dayClock` |
| `shared/jet.js` | `createJet`: K3, Fire's fluid and volume (copy of `shared/fire.js`), with jets, a solid floor, steam and sky light; `main.js` runs two: the big gas and the fine exhaust. Their heat volumes: the exhaust gives the heat sum; both give the smoke sum |

## Files

| File | Role |
|---|---|
| `index.html` | The page |
| `main.js` | Bar, renderer and passes, engine and craft motion, pointer, frame loop, life cycle |
| `scene.js` | Sky and far country, the photo plate, the apron, the craft from lofts and plates, lights, the four times of day |
| `plate.webp` | The photo plate: 3840 x 818, sky in alpha (see `CREDITS.md`) |
| `fx.js` | Plume ribbons; the post chain: heat bend, gas over the scene, bloom, the grade |
| `heat2d.js` | A 2D hot-air sim in the nozzle plane; off since 2026-11-30 (built, not stepped, its bend at zero) |
| `devpanel.js` | The benches' own Dev panel; the toy uses the bar's |
| `sound.js` | Roar, rumble, hiss, turbine whine, fan buzz and reheat crackle |

## How it works

```mermaid
flowchart LR
  H[Hand: hold, drag, Space] --> T[Throttle]
  T -->|spool lag| R[rpm]
  R --> C[Craft height and drift]
  R --> P[Plumes and diamonds]
  R --> G[Pad glow and lamps]
  R --> F[Gas sim: jets, heat, steam]
  F --> V[Volume march: lit steam, summed heat]
  R --> A[Sound]
  P --> HT[Jet-core heat]
  V --> RF[Refraction and composite]
  HT --> RF
```

- **Engine.** The rpm follows the throttle with a lag: about 0.55 s up and 1.1 s down. A press adds a small kick at once, so the gesture answers in the same frame.
- **Craft.** Extra thrust over the hover setting lifts it on a soft spring. The drift is a slower spring toward the pointer, with a roll from the side speed.
- **Thrust vectoring.** The jet's two hot nozzles turn on a pivot at the duct top (`scene.js` `nozzles`). They lean against the drift's push, 8 degrees at most, and ease in over 0.25 s; on the brake they swing the other way while the body still rolls. A slow trim moves them 1.5 degrees fore and aft; reduced motion stops it. The flame, the first plume, the exhaust gas, the pad pools and the lamps follow each nozzle's own axis. The lift fan and the carryall keep the body axis (Tom, 2026-12-06: "lets have a slight trust vectoring on the demo jet").
- **Climb power.** Power over the hover setting runs the exhaust faster and sootier: the held throttle, plus the climb (2 m/s up is full climb, easing in over 0.25 s and out over 0.9 s). At full throttle and full climb the exhaust gas runs about 1.4 times as fast and makes about twice the soot. Past 1.15 times the exhaust takes two half steps a frame, so its jets do not break into puffs; each step costs about 2.2 ms. At hover nothing changes (Tom, 2026-12-06: "some throttle sim when we go up -- that should icnrease flow speed and soot amount").
- **Plumes.** The hot plumes are the exhaust gas (see Exhaust), with the first exhaust blended over it (Tom, 2026-11-30: "can we get our very first jet exhaust effect in here too? can we blend that with what we currently have"): the drawn ribbon from the Lab build, with its hot throat, orange body and diamonds, sized to the flame's length, radius, spread and feather. Its fade, its mouth glow and its colour stops stretch with Length too (3.8 m is the drawn size); before, only its tail cut followed Length, so the strip looked the same at any length (Tom, 2026-12-06: "not all length related things are syned"). Dev: Exhaust, First plume, 0.5 by default, 0 for the fluid alone. Each strip spans 4.5 nozzle radii each side, about 7 m at the nozzle on the jet; Dev: Exhaust, First plume width scales that, 1 by default (Tom, 2026-12-06: "do we have a setting for width? why is it so wide??"). The lift fan keeps its cold ribbon.
- **Pad.** Dry concrete with slab joints and soot, light from the nozzles and a hot pool under each plume, a faint blurred sheen, then haze.
- **Gas.** Fire's fluid (`shared/fire.js`), copied into `shared/jet.js`. A 96 x 48 x 96 grid of 0.29 m cells covers 28 x 14 x 28 m over the pad (112 x 56 x 112 until 2026-12-06; the coarser grid is a perf cut, 442,000 cells for 702,000). Compute passes each step: curl, advection with buoyancy, curl-noise turbulence and vorticity confinement, divergence, 12 Jacobi sweeps, projection, dye transport. Jet hover adds: each jet drives its core down its axis; the floor is solid. The exhaust strikes the floor and smokes it, then turns flat: a thin sheet runs out radially to 4.5 m, then runs free, and its shear rolls it into billows (Tom, 2026-11-23: "the billows also come from the jet"). The hot jets heat their cores, and steam flashes off the damp floor in a ring round each landing point. The gas clock runs at 0.55 of real time, so the billows roll slowly, as Fire's smoke does (Tom, 2026-11-23: "Slower, like Fire").
- **Exhaust.** Fire's fluid makes the flame and the soot, after the bench look Tom approved on 2026-11-30 (`bench.js`, stage 5; "THE SCREENSHOT ABOVE IS WHAT WE DO WANT"). A second copy of Fire's gas, fine: about 420,000 cells of 0.12 m in a box 13 x 11 x 6 m from the pad up, which follows the two nozzles sideways (`jet.js` `origin`). The box runs wide across the view and its smoke fades in a round column (`roundFade`), so the soot spreads and no box wall shows (Tom, 2026-12-06: "also narrow smoke sim corridor"). No point emitter: each hot jet feeds heat and smoke inside its driven core, just under the nozzle (`coreHeat`, `coreSoot`, `sootWin`, `sootR`). The jets drive the gas down at 24 m/s through most of the flame's length (3.8 m), then run free. The gas cools over that length, so the flame runs pale, orange, dark red, and the smoke that came with it stays as soot. Shock diamonds stand on each hot jet's axis (`dia`). The gas steps at real time. Dev, group Exhaust, with the bench's names and ranges (Tom, 2026-11-30: "can we get the controls from the lab for the jet too"): Length, Nozzle radius, Spread, Tail feather, Brightness, Diamonds, Turbulence, Flow speed, Heat.
- **Volume.** Fire's lit volume, unchanged in method: a velocity-warped lookup, simplex detail, light from the lamps through a short self-shadow march with Beer, multi-scatter and powder terms, a Henyey-Greenstein phase. Flame light comes from heat through Fire's flame ramp, so the exhaust and the hot gas at the pad glow by the same shader. Jet hover adds a flat flame gain, a glow that fades with the gas's age, sky light on the smoke shaded by the smoke above it (two taps up, so billows get bright tops and dark bellies; the exhaust smoke takes 1.8 times the sky light), and a cap on the velocity warp of the lookup (0.3 m), since jets run far faster than a flame. The sun of the hour lights both gases (Tom, 2026-12-06: "receive lighting from the sun and tod etc"): the rim light's colour and direction, through a three-tap shadow march toward the sun and a forward-scatter phase, so smoke between the eye and the sun glows at its edges. Black soot still sends a fifth of the sunlight back. Empty air skips the taps; the sun costs about 1 ms a frame. The big sim's heat caps at 2.5, so the gas at the pad glows orange and never white; the exhaust sim's caps at 3. The exhaust lamps light the gas at 0.9 of their strength. The march stops behind the craft. It draws at half size and is blurred (Dev: Gas smoothing).
- **Heat.** The haze follows the exhaust gas (Tom, 2026-11-30: "the heat haze should follow the fluid as well"). The exhaust gas's twin volume sums heat times fine noise cells (0.25 m); the post chain blurs that sum and bends the frame along its slope. The cells ride the gas (Tom, 2026-12-06: "As it jets out, it would follow the pattern of the liquid"): two cell layers take turns, and each drifts with the local gas velocity for 0.15 s of gas time, so the shimmer streaks down the jets and runs out along the pad with the sheet. The drift caps at 25 m/s. Dev: Speed scales the drift, 1 by default; it is a new row, so an old Speed value does not carry over. The bench keeps the old cells, which fall straight down. The flow cells add about 0.5 ms to the heat pass. The flow cells and the ribs are a build-time choice of the exhaust volume (`volume({ flowHaze })`), not a shader branch: an `If` node in the heat march broke the smoke sum, and the pad gas box went black under a low hold (Tom, 2026-12-06: "smoke bug"). Each hot jet core also bends like fluted glass (Tom, 2026-12-06: "remember the fluted glass ribs in the core of the jet"): smooth ribs 0.2 m wide run down the centre core only (0.6 of the nozzle radius), lie across the view, taper to a tip and fade over 0.4 of the driven length, and waver more toward the tip. Below them the flow cells make the eddies (Tom, 2026-12-06: "the pipes do not go to the bottom -- that's where eddie and fluid heath aze happens"). They keep their own gain, so Heat to shimmer does not scale them. Dev: Ribs (0 for none), Rib width and Rib length. Smoothing stops at 0.5: under that the march's dither reached the bend and the haze turned to grain (Tom, 2026-12-06: "a very messy pixelated grainy mess"). The pad gas's heat was tried and taken out the same day: its noise cells pocked the whole frame and lost the fluid's shape. The 2D heat plane is off. Dev: Bend strength, Bend limit, Smoothing, Heat to shimmer, Speed, Flicker size, Ribs, Rib width, Rib length. The rows of the 2D plane are gone.
- **Soot.** The soot is the smoke of the exhaust gas, lit by Fire's volume shader (Tom, 2026-11-23: "I think the soot should be the fire smoke shader"). It enters with the heat and shows as the flame cools. All of it darkens what lies behind it (`occMin` 0.06, `occGain` 7). It fades in about 1.4 s. Dev, group Soot: Amount, Darkness, Lifetime, Speed, Light, Hot glow. Dev values persist under `stimming.jethover.dev3.` (`dev3c.` for the carryall). The jet's defaults are Tom's Dev values (2026-12-06: "new defautl for jet"): Length 7.5 m, Nozzle radius 0.66, Spread 0.15, Tail feather 1, Flow speed 6, First plume width 0.16; Soot Amount 1.4, Darkness 0.4, Lifetime 4.2, Speed 1.45, Hot glow 4.3; Heat haze Heat to shimmer 5.65, Bend strength 2.75, Bend limit 20, Smoothing 0.9, Flicker size 0.1, Ribs 3.2, Rib length 0.65. The other rows stay at 1, or at the bench values of 2026-11-30 (Diamonds 5, Turbulence 0.5, First plume 0.5, Sunlight 2, Pad gas reach 3). The carryall keeps the bench values with its own soot.
- **Plate.** The photo maps onto the sky dome by azimuth and elevation: 19 degrees wide, about twice the photo's own field, centred 2.6 degrees left of north-south where the lens looks; its foot sits on the horizon. Its side edges fade into the drawn ranges outside the frame. Each time of day grades it: a gain, a tint and a mix toward the horizon haze. Dusk stays near the photo; Day is pale haze; Night is a dark silhouette. The heat bends it. The first frame waits for it, 8 s at most.
- **Time of day.** Four keys in `scene.js` at the hours of `HOURS`: dawn 6.2, day 12.5, dusk 19.3, night 23. Each key sets the sky (zenith, horizon, the band and halo toward the sun, stars), the ranges, the plate's grade, the far lights, the apron's sky and sun light, the haze, the hemisphere and rim lights, the exposure, the grade's key, the sky light on the gas and the plume gain. A pick eases the hour over about 2 s with `dayClock`; between two keys every value blends.
- **Frames.** Scene; gas and heat volumes at half size; heat bend; the summed smoke, softened by five taps, dims the scene behind it (`occ` 0.6; smoke under 0.25 does not count); gas over the scene; bloom; ACES; the grade: colour pulled toward one cool key, highs to cream, a vignette, grain and lifted blacks, after Railgun's Villeneuve print.

## Frame loop

| State | Rule |
|---|---|
| Lively | The hand acts, the engine spools, the craft moves, the hour eases, or the lens zooms: full frame rate |
| Drifting | The hover: the flame flickers and the gas runs, at 30 fps |
| Asleep | 60 s after the last input, time eases to a stop over 2 s and the loop stops |
| Hidden | The loop and the sim clock stop at once |
| Reduced motion | No flicker, bob, sway, shake or grain while idle; the hover holds still and the loop stops. The throttle still answers. |

The first frame is a picture: five seconds of gas run before it, so the steam is up.
Sound follows the hand: it plays while the throttle is worked and through the spool-down, then fades and the audio context sleeps while the hover drifts on.

The gas marches step only inside their boxes (`jet.js` `BoxMarch`, 2026-12-06): three's own march steps from the camera, 150 m off, so most of its steps fell in empty air. The pad gas takes 16 steps and the exhaust 14; before, 72 and 64 gave about 12 and 3 inside the boxes. Slow frames step down: pixel ratio, then the marches to 12 and 10 steps. Only lively frames count: the 30 fps drift never steps down.

## QA (2026-11-23, WebGPU build)

Headless Edge, WebGPU on D3D12 (`--enable-unsafe-webgpu`), on Tom's PC. Captures 11 to 20: `docs/qa/jethover/`; 15 to 19 show the four times of day, 20 the jet's billows, 21 to 23 the tight lens, 24 to 26 the exhaust sim, 27 to 32 the photo plate, 33 to 36 the exhaust billows, 37 the heat bend before and after the blur, 38 the Dev sheet, 39 the smooth tight lens by day. Captures 01 to 10 show the first WebGL build.

| Check | Result |
|---|---|
| Q1 syntax | `node --check` passes on every module |
| Q2 console | Clean at 1280, 375 x 812, 812 x 375, reduced motion and with sound on |
| Q4 idle | 32 frames a second while drifting; 0 frames in 2 s at 65 s after the last input |
| Q5 hidden | 0 frames in 2 s |
| Q6 reduced motion | No frames while idle; 0 frames in 2 s once the craft settles after a gesture |
| Q8 keys | Space held runs the engine to 0.95; release spools back to the hover |
| Q9 sound | The context runs during the gesture and is suspended 9 s after release |
| Q10 frames | 7.7 ms median, 8.2 ms p90 during a hold and drag at 1280 x 800, with both gas sims, the plate and the blurs; 7.7 ms and 8.1 ms with the tight lens |

The renderer's own frame loop is stopped; the page ticks the node clock before each render.

## Open for Tom

- The shot: 9 degree lens from 150 m; the craft nose on. A closer or wider framing is one number each.
- The plate is one blue-hour photo, graded per hour; its slopes keep blue-hour light at Day and Dawn.
- Smoke billowing down: the exhaust smoke shows as dark cones and a band over the pad, shaded from above. The gas draws at half size and blurred, so the billows stay soft, not crisp clumps.
- The tight lens: 10 m across at the plumes (`TIGHT_W` in `main.js`). On reheat the steam fills the tight frame; the hover setting shows the most background.
- The four times of day are a first pass: each is one key in `scene.js`.
- The gas speed: 0.55 of real time (`GAS_K` in `main.js`). Slower or faster is one number.
- No WebGPU, no toy: the page shows one line. A WebGL Classic build could stay as `legacy.html` if Tom wants one.
- The name (working name Jet hover), the Dutch name (draft Zweefjet) and the accent.
- Sound follows the hand and fades after the spool-down; a steady hover hum while idle is possible but loud for an office.
- Icon pick: A is on the menu until Tom picks (spike `jethover-1`).
