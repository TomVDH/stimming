# Out there: eggs, interactions and weather

Status: Planetarium list accepted (Tom: "ok", 2026-12-07); Deep Field and Star Chart rows still draft; the three questions open · Feature bean: `stimming-g1wh` · Epic: `stimming-f492`

Tom, 2026-12-07: "start up a bean plan with easter eggs, interactions and planetary weathers for all in the series now -- persist to repo after done -- dont write any code to build this out".

This plan covers every body in the three Out there toys: Star Chart, Planetarium and Deep Field.
Nothing here is built. Each row is a proposal for Tom to keep, change or cut.

## Words

| Word | Means |
|---|---|
| Interaction | What a tap, a hold or a drag on the body does. The answer starts where the hand is |
| Weather | The body's own events with no input: ambient drift, or events on a timer |
| Egg | A hidden moment. A still hold of 3 s finds it; some also take a date or a place. It also plays on its own, rarely |
| Cost | S: one shader term or one overlay. M: a new pass, mesh or camera move. L: a new scene |

## Today

| Toy | Interactions | Weather | Eggs |
|---|---|---|---|
| Star Chart | A tap flares every surface star; prominences erupt; 6 taps in 6 s bring a 40 s storm. Own taps on 14 bodies | Rich: beats, puffs, echoes, orbits | 9 eggs on 5 bodies (`starchart/eggs.js`, `EGG_TEXT`). 47 bodies have none |
| Planetarium | None. A tap does nothing (`view/input.ts`); MVP step 8 is open (`stimming-aenj`) | Ambient on 11 of 17 bodies: Earth's storms, lightning and aurora; the giants' flows | None |
| Deep Field | None. Step 8 is open (`stimming-jld0`) | Ambient on 8 of 9 built objects: turn, births, jet knots | One: the cosmic web's thresholds |

## Band rules

These hold in all three toys. Star Chart's model is the source.

1. **Taps:** from the full view inward, on the body only. Hover brightens it; a press swells it; the event goes on release. At most 8 events at once. Space starts one at the centre. (Decided for all three, 2026-12-06.)
2. **Storm on rapid taps:** 6 taps in 6 s turn the weather up for 40 s, as Star Chart does (Tom, 2026-12-06, for stars). My call: the same rule in Planetarium and Deep Field.
3. **Weather:** it runs on the awake loop and freezes when the toy sleeps. A slow tail (a sheared storm, fading crater rays) holds and goes on at the next wake. Reduced motion: no timed events, softer taps.
4. **Eggs:** a still hold of 3 s, the build starts at 0.6 s, a release before 3 s runs it back. Each egg plays on its own about once per 25 awake minutes, never under reduced motion. Every egg ships its `EGG_TEXT` entry (name, how, what, background) in the same commit.
5. **Names:** no film or brand name on screen. A nod to fiction lives only in the article's background line.
6. **Flashes:** a rise of 0.3 s or more, 3 starts a second at most, never a full-frame white.
7. **Sound:** none, unless Tom names the layer. Planetarium and Deep Field stay silent.
8. **Size:** no new files. Planetarium is at about 10.2 MB, over the S tier top. Every effect here is procedural; a row that needs a file says so and waits for Tom's yes per file.
9. **Work:** one body and one effect at a time. Tom judges each live, then it is committed.

### Shared part

Planetarium and Deep Field have no egg runner. The plan ports `starchart/eggs.js` (the hold timer, the rare clock, the cue) to `shared/catalog/eggs.ts`, with the `EGG_TEXT` shape in `types.ts`. This is a `shared/` change: its own task bean and Tom's yes before the edit. Star Chart moves to it last, as with the rest of the kit.

## Planetarium

One row per body in the tray, in its order. The tap families are decided (2026-12-06): lightning and aurora where there is air, a storm oval on a giant, a crater on airless rock.

| Body | Tap | Weather (add to today's) | Egg | Cost |
|---|---|---|---|---|
| Mercury | A flash, a new crater with bright rays | A faint sodium tail streams away from the Sun; it shows under the Sodium D 589 nm probe filter | **Einstein's 43 seconds.** The orbit mark draws Mercury's path as a rosette that turns, sped up so one full turn takes a minute | S, S, S |
| Venus | Soft sheet flashes deep in the cloud deck (lightning on Venus is still disputed) | The polar vortex's S-shaped eye wobbles | **The ashen light.** The night side glows a faint grey-green for a moment, then fades. The article says it is still disputed | S, M, S |
| Earth | Lightning in the nearest storm front; the aurora flares round the nearest pole (MVP step 8) | Red sprites flicker over big storms now and then; noctilucent clouds at the summer limb at twilight | **Carrington, 1859.** The aurora pours toward the equator and turns deep red, as it did when it reached the Caribbean. It pairs with Star Chart's Carrington egg | M, M, S |
| The Moon | Impact flash, crater, ray splash, short ejecta (MVP step 8) | A rare impact flash on the night side, as NASA's cameras record; earthshine on the dark limb | **Earthrise.** The eye drops to the limb and Earth rises over it. Also on 24 December, the date of Apollo 8 | M, S, M |
| Mars | A dust devil spins up and leaves a dark track | Local dust storms (open on `iuu5`); dawn fog in the canyons; rarely, a dust storm that wraps the planet, as in 2018 | **The face.** At a low Sun, the Cydonia mesa reads as a face; the light rises and it is a hill again (Viking 1976, later orbiters) | S, M, S |
| Phobos | A flash and a crater | Its shadow crosses Mars's disc | **The doomed moon.** Time runs on: Phobos spirals in and breaks into a ring round Mars | S, S, M |
| Jupiter | A white oval spins up at the tap's latitude, with lightning inside | Io's shadow crosses the disc; polar aurora under the UV filter | **Shoemaker-Levy 9.** A string of 21 fragments falls into the south; dark scars stay and spread. Also 16 to 22 July | S, S, M |
| Io | A volcanic plume rises at the tap and drops a red sulphur ring | Plumes on the limb, Pele and Prometheus (`qxgu`); the flux tube's glow toward Jupiter | **Loki overturns.** The crust on the lava lake founders in a wave round the lake, as it does about every year and a half | M, M, S |
| Saturn | A white storm oval spins up and shears into a streak (MVP step 8) | Dark spokes on the rings near equinox; rarely, a great white storm that wraps the planet, as in 2010 | **The day the Earth smiled.** The eye swings into Saturn's shadow: the Sun hides, the rings glow backlit, Earth is a dot between them. Also 19 July (2013) | S, M, M |
| Titan | A methane cloud puffs up and rains over the north lakes | Summer methane clouds; the south polar vortex | **Huygens.** A point falls through the haze to the ground, on 14 January (2005) | S, S, M |
| Uranus | A bright methane storm puffs up | The bright polar hood; rarely, a dark spot | **Georgium Sidus.** The card's name turns to Herschel's 1781 name, and the symbol to the old H-and-globe ♅, for a while | S, S, S |
| Neptune | A bright methane cloud forms beside the tap | The dark spot drifts toward the equator and fades over minutes; Triton's shadow crosses | **Found by pen.** A thin cross marks where Le Verrier's sums put the planet; it lands within a degree, as Galle found it on 23 September 1846 | S, S, S |
| Pluto | A frost flash; fresh nitrogen frost spreads from the tap | The cells of Sputnik Planitia churn, sped up | **The vote.** The card's type flickers between planet and dwarf planet, then settles. Also 24 August (2006) | S, M, S |
| KELT-9b | A burst of iron vapour streams off the day side | Today's heat grain | **Hotter than stars.** A red dwarf at the same scale stands beside it: the planet glows hotter | S, none, S |
| TrES-2b | A faint red heat glow at the tap | Today's grain and star | **Darker than coal.** Exposure rises until a lump of coal beside it shines; the planet stays black | S, none, S |
| LTT 9779b | Metal clouds glint at the tap | Today's grain and star | **The mirror.** The star's reflection slides across the planet, as on a chrome ball | S, none, S |
| WASP-12b | A clump of gas tears off toward the star | Today's outflow | **The last orbit.** Time runs on three million years; the planet spirals into its star | S, none, M |

Moons and worlds not built yet take their row with their own bean:

| Body | Bean | Tap | Egg |
|---|---|---|---|
| Enceladus | `kcpp` | A jet bursts from the nearest tiger stripe | **Through the plume.** A probe point dives through the jets, 28 October 2015 |
| Europa | | A water plume rises off the limb, as Hubble reported | **The ocean.** The ice turns clear and the dark ocean shows beneath |
| Ganymede | | Its aurora ovals flare and rock | **The rocking ovals.** The ovals sway less: the ocean under the ice holds them |
| Callisto | | A crater | **Valhalla.** Rings ripple out from the old basin |
| Triton | `ietb` | A nitrogen geyser rises 8 km and its dark streak blows downwind | **Backward.** Time runs on until Triton spirals in and breaks into rings |
| Charon | `gz0s` | A crater | **The red cap.** Gas from Pluto drifts over and stains the pole red |
| Miranda | `pp52` | A crater | **The cliff.** The eye drops to Verona Rupes, the tallest known cliff |
| Deimos, Mimas, Tethys, Dione, Rhea, Iapetus, Titania | | A crater | One each when the body is built |
| Ceres, Haumea, Makemake, Eris | | A crater | One each when the body is built |

## Deep Field

The tap families are planned (`docs/plans/deepfield.md`): a supernova with a light echo on a galaxy (SN), a time-delayed supernova behind a lens (LSN), a jellyfish galaxy falling into a cluster (JF), a sound ring on the largest scales (BAO).

| Object | Tap | Weather (add to today's) | Egg | Cost |
|---|---|---|---|---|
| Milky Way | SN | Now and then the centre flares, as Sagittarius A* does | **You are here.** A pin marks the Sun, 26,000 light years out, on the Orion Spur | S, S, S |
| Andromeda | SN | Today's | **The merger.** Time runs on: the Milky Way sweeps in and the two merge. The article says a 2025 study put it at an even chance | S, none, L |
| Pinwheel (M101) | SN | Today's | **SN 2011fe.** The 2011 supernova lights at its true spot. Also 24 August | S, none, S |
| M87 | SN | Today's jet knots | **The shadow.** The eye dives down the jet to the core's dark ring, Pōwehi, as in Star Chart | S, none, M |
| IC 1101 | SN | Today's | **The empty heart.** The core's stars thin out: a pair of black holes threw them away | S, none, M |
| Hoag's Object | SN | Today's | **A second Hoag.** A far ring galaxy shows through the gap, as in the real photos | S, none, S |
| Cartwheel | SN | The ring's wave of new stars moves outward (with `ank0`) | **The bullet.** Time runs back: the small galaxy plunges through the disc and starts the ring | S, M, M |
| Sombrero | SN | Today's | **The brim.** The eye swings face-on: a disc inside a vast halo | S, none, M |
| Cosmic web | BAO | Today's | Built: the thresholds beyond | done |

Objects not built yet:

| Object | Tap | Egg |
|---|---|---|
| Triangulum | SN | **By eye.** The view fades to a dark sky as the eye sees it: a faint smudge, the farthest thing most people can see |
| Whirlpool | SN | **Rosse's sketch.** Lord Rosse's 1845 drawing fades in over it, the first spiral ever seen. Needs the public domain drawing: Tom's yes for the file |
| Centaurus A | SN | **The lobes.** Radio lobes a million light years wide unfold |
| The Antennae, The Mice, The Tadpole | SN | **Rewind.** The collision plays from the first pass |
| Stephan's Quintet | SN | **The stranger.** One of the five fades: it is seven times nearer than the rest |
| Bullet Cluster, El Gordo, Coma, Abell 2744 | JF | **Dark matter.** The mass map shows in blue, apart from the hot gas |
| Cosmic Horseshoe, Einstein Cross, MACS J0416, Sunrise Arc | LSN | **The hidden image.** The fifth image shows for a moment |
| MoM-z14 | SN | **Old light.** The clock runs back 13.5 billion years to when the light left |
| Porphyrion | SN | **To scale.** The Milky Way shows beside the jets as a small dot |
| Boötes void | BAO | **The lonely few.** Its 60 known galaxies light up, one by one |
| Laniakea | BAO | **Flowing home.** Galaxies stream along the flows toward the Great Attractor |
| NGC 4650A, Malin 1 | SN | One each when the object is built |

## Star Chart

Star Chart has the most today. Its egg candidates are already listed per body in `docs/plans/starchart-eggs.md`; this plan takes one per body from there and does not repeat them. What it adds is an own tap and harder weather where a body has only the generic flare. Tom, 2026-12-06: "dont we have more extreme and accurate star weather".

| Family | Bodies | Own tap | Weather |
|---|---|---|---|
| Spotted dwarfs | Epsilon Eridani, XX Trianguli | A spot group darkens under the tap, then flares from its edge | The spot cycle runs (Epsilon Eridani's is three years), sped up |
| Fast spinners | Vega, Regulus, Sirius, Procyon, Przybylski's star | The squashed equator rings once, like a bell; on Sirius and Procyon the white dwarf's point glints | Regulus's bright poles and dim equator breathe with the turn |
| Debris discs | Fomalhaut | A tap on the belt sets off a collision; its dust cloud spreads and fades, as Fomalhaut b did | Comets fall in now and then |
| Pulsing giants | Polaris, Hubble V1, Mira, R Leporis, Arcturus | A kick: the star swells off the beat; on Mira and R Leporis a shock lifts a dust shell | Mira's and R Leporis's shocks lift dust each cycle |
| Supergiants | VY CMa, Stephenson 2-18, WOH G64, Rigel, Zeta Ophiuchi | Today's puff or clumps | A giant convection plume heaves the limb every few minutes |
| Brown dwarfs | Luhman 16, WISE 0855 | A storm forms in the bands at the tap | Bands change light as they turn, as the 2014 weather maps of Luhman 16B show |
| Pairs | Beta Lyrae, VFTS 352, Epsilon Aurigae, Gaia BH1, WR 140, WR 124, Eta Carinae | A clump is flung along the stream; on VFTS 352 the shared neck flares | Eta Carinae's 5.5-year shock flash, sped up |
| Dead stars | Sirius B, Crab, Ring Nebula | On the Crab, a glitch: the pulsar spins up and the wisps kick; on the Ring, the white dwarf flickers | The Crab's wisps ripple out (today) |
| Far and lensed | Earendel, Mothra, UHZ1, MoM-z14, Einstein Cross, V838 Mon, Quasi-star, Thorne-Żytkow, S5-HVS1 | A caustic shimmer: the lens brightens the image for a moment | A star in the lens crosses a caustic now and then |
| Black holes | Cygnus X-1, Sagittarius A*, Pōwehi, Gargantua, 3C 273 | Today's star drop | Today's |

Star Chart work goes to its own sessions (`stimming-sl8z`, `stimming-27rx`), one body at a time.

## Order

```mermaid
flowchart LR
  eggs["Shared egg runner (Tom's yes)"] --> pe["Planetarium eggs"]
  eggs --> de["Deep Field eggs"]
  taps["Planetarium taps (aenj step 8)"] --> pw["Planetarium weather"]
  taps --> pe
  dtaps["Deep Field taps (jld0 step 8)"] --> de
  sct["Star Chart own taps and weather"]
  sce["Star Chart eggs, one per body"]
```

1. Planetarium's taps, Earth first (MVP step 8), then one world at a time.
2. The shared egg runner, after Tom's yes.
3. One egg per body, the cheapest first: Georgium Sidus, The vote, Einstein's 43 seconds, A second Hoag.
4. Weather adds, one body at a time.
5. Star Chart and Deep Field in their own sessions, by the same rules.

## Beans

| Bean | Covers |
|---|---|
| `stimming-g1wh` | This plan (feature) |
| `stimming-ncvw` | Shared egg runner in `shared/catalog/` (task; Tom's yes first) |
| `stimming-vwtw` | Planetarium taps, a box per body |
| `stimming-dgwq` | Planetarium weather adds, a box per body |
| `stimming-r01v` | Planetarium eggs, a box per body |
| `stimming-qpij` | Deep Field taps beyond the MVP, a box per object |
| `stimming-kixb` | Deep Field eggs, a box per object |
| `stimming-rj02` | Star Chart own taps and weather, a box per family |
| `stimming-010w` | Star Chart eggs, one pick per body from its eggs plan |

## Questions for Tom

1. Should the rapid-tap storm rule come to Planetarium and Deep Field too?
2. Should eggs with a date (Earthrise, Shoemaker-Levy 9, the day the Earth smiled) also play on their own on that date?
3. Which egg goes first?
