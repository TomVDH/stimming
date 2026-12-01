# TypeScript port complexity snapshot

Status: done · bean `stimming-fh8x`. Inventory only; no new ports authorized.

Snapshot: 2026-12-01, main `beb05397`. Toy identity comes from `toys.json`; this report is a planning snapshot, not a second registry. The three icon ports in [PR #119](https://github.com/TomVDH/stimming/pull/119) are tracked separately because they are not merged into this main snapshot.

## The proposed five icons

These are complex icons, but bounded ports. The typed kit and mounting helper from the proof remove repeated setup. Expect coordinate tuples, SVG lookups, callback signatures and state records to carry most of the work. No rendering rewrite or additional split is needed. Budget one five-icon batch with a stop before the next batch; finish each icon before starting the next. These are relative estimates, not promised elapsed times or token costs.

| Icon | Band | Source KiB | Syntax nodes | Branches | Main work |
|---|---|---:|---:|---:|---|
| Pressure washer (`washer`) | L | 12.6 | 3,338 | 19 | Projected paving, grime masks, spray particles and regeneration. |
| Ferrofluid (`ferro`) | L | 9.5 | 3,262 | 21 | Procedural spike geometry, deformation and settling state. |
| Chladni plate (`chladni`) | L | 10.5 | 3,255 | 28 | Mode functions, numeric grids, contour extraction and motion. |
| Night vision (`nvg`) | L | 10.6 | 3,146 | 16 | Projected tube geometry, hulls, pointer aim and lighting state. |
| Pop field (`pop`) | L | 10.3 | 3,041 | 21 | Rounded geometry, per-dome state and GSAP callbacks. |

Each of these ranks below the Domino and Glass proof icons by executable syntax size. Pop is at the lighter end of this batch. Complexity does not imply poor visual quality or a measured performance problem. Rupert stays unported after Tom’s feedback.

## Full-toy overview

154 toy pages still have JavaScript entry code: **10 S, 79 M, 47 L and 18 XL**. There are 16 TypeScript entries. Border Run reuses the TypeScript Train ride engine. Postcard has no page and cannot be sized. A TypeScript entry does not certify that every helper is typed or that visual QA is complete.

Full-toy bands and icon bands use different scales. Porting an icon does not port its toy. Cloud chamber is S relative to the full-toy backlog: one inline script, 661 lines including shader text. It remains JavaScript on main; the paused attempt is not a completed port. Its existing idle-loop issue is separate work.

| Band | Full-toy score | Practical scope |
|---|---:|---|
| S | Below 7,000 | Small relative port; still needs lifecycle, input and visual checks. |
| M | 7,000–15,999 | Dedicated toy pass; several state/API boundaries. |
| L | 16,000–34,999 | Substantial geometry, state or multiple modules; stage the work. |
| XL | 35,000+ | Treat as a separate project with an inventory and checkpoints. |

The largest candidates are Star Chart, Bread Machine, AnnaOS, Tablecloth yank and Window seat. Source volume and module boundaries make these much larger than the icon proof. The lighter candidates include Cloud chamber, Oil slick, Subway, Deep vent and Rubens tube; this ranking is not a priority or permission to port them.

## Method and limits

- Follow each `index.html` script into static local imports/exports, literal dynamic imports, string-constant dynamic imports and literal `new URL` references. Count only code inside that toy’s folder. Source units are inline scripts or reachable JS modules. Shared helpers, dependencies, unrelated labs, downloaded assets and generated bundles are excluded.
- Parse JavaScript with the installed TypeScript parser. Count syntax nodes and branch constructs; do not rank by file bytes alone. Long pure literal arrays/objects over 1 KiB count as one node, reducing the effect of geometry/catalogue data. SVG and shader strings contribute bytes but not their internal syntax.
- Full-toy score = nodes + 8 × branches + 250 × additional source units + 3,500 for a registry WebGPU flag + 1,500 × worker constructors + 400 × unresolved dynamic imports. Bands are planning heuristics, not measured port effort. Renderer labels come from registry metadata and may lag implementation.
- No missing traversed local JS dependency or parser error was found. Calaeno imports `window/noise3d.js`; that cross-toy dependency is flagged and excluded from its owned-code total. Border Run delegates to the Train ride bundle. Computed runtime loaders, secondary pages and dependencies outside the graph can increase scope; inspect those before an individual port.
- No speculative typecheck or manual code audit was run on all remaining toys. Strict error counts, audio fidelity, GPU correctness, idle behaviour and real-browser validation remain unknown until each port. All requested work here is inventory only.

## Full toys awaiting a port

Sorted by estimated port complexity, highest first. KiB is unminified source, including shader strings. The flags name scope to verify, not bugs.

| Toy | Shelf | Band | Units | Source KiB | Nodes | Branches | Flags |
|---|---|---|---:|---:|---:|---:|---|
| [Star Chart](../../starchart/index.html) (`starchart`) | Main | XL | 19 | 729.7 | 79,607 | 1077 | webgl2 |
| [Bread Machine](../../broodsnijder/index.html) (`broodsnijder`) | Main | XL | 9 | 309.0 | 71,194 | 1094 | three |
| [AnnaOS](../../shadyos/index.html) (`shadyos`) | Main | XL | 15 | 174.0 | 46,633 | 686 | webgl2 |
| [Tablecloth yank](../../tablecloth/index.html) (`tablecloth`) | Lab | XL | 7 | 179.5 | 46,688 | 671 | three |
| [Window seat](../../window/index.html) (`window`) | Main | XL | 8 | 336.6 | 40,795 | 509 | three; 1 worker constructor(s) |
| [Fruit slice](../../fruit/index.html) (`fruit`) | Main | XL | 28 | 220.8 | 37,170 | 479 | three |
| [Tornado alley](../../tornado/index.html) (`tornado`) | Main | XL | 16 | 421.9 | 36,574 | 446 | webgl2 |
| [East Van](../../eastvan/index.html) (`eastvan`) | Lab | XL | 14 | 145.6 | 35,906 | 382 | three |
| [Canal at dusk](../../canal/index.html) (`canal`) | Lab | XL | 1 | 172.7 | 37,034 | 522 | three |
| [Soap cutting](../../soap/index.html) (`soap`) | Main | XL | 2 | 116.9 | 33,059 | 745 | three |
| [Frietkot](../../frietkot/index.html) (`frietkot`) | Main | XL | 2 | 196.4 | 34,360 | 468 | three |
| [Steel line](../../steelline/index.html) (`steelline`) | Archive | XL | 9 | 139.1 | 31,847 | 556 | webgl2; archived; not a rollout target |
| [Jet hover](../../jethover/index.html) (`jethover`) | Lab | XL | 7 | 144.5 | 31,238 | 189 | three; WebGPU |
| [Fireworks](../../fireworks/index.html) (`fireworks`) | Main | XL | 1 | 175.4 | 33,977 | 465 | three |
| [Prism](../../prism/index.html) (`prism`) | Main | XL | 1 | 108.2 | 32,055 | 522 | three |
| [Oscilloscope](../../scope/index.html) (`scope`) | Main | XL | 2 | 164.1 | 31,573 | 537 | webgl2 |
| [TV tree](../../tvtree/index.html) (`tvtree`) | Main | XL | 3 | 289.6 | 30,439 | 456 | three; 1 worker constructor(s) |
| [Glass](../../glass/index.html) (`glass`) | Main | XL | 2 | 130.1 | 31,416 | 530 | three |
| [Night vision](../../nvg/index.html) (`nvg`) | Main | L | 7 | 136.5 | 29,586 | 236 | three |
| [Night viaduct](../../viaduct/index.html) (`viaduct`) | Lab | L | 4 | 168.8 | 29,333 | 331 | three |
| [Domino Day](../../domino/index.html) (`domino`) | Main | L | 1 | 94.3 | 28,434 | 512 | three |
| [Balloon letters](../../balloons/index.html) (`balloons`) | Main | L | 2 | 93.7 | 27,888 | 432 | three |
| [Pop field](../../pop/index.html) (`pop`) | Main | L | 1 | 103.8 | 26,473 | 452 | three |
| [Lit motorway](../../motorway/index.html) (`motorway`) | Main | L | 1 | 129.1 | 27,601 | 308 | three |
| [Galaxy](../../galaxy/index.html) (`galaxy`) | Main | L | 1 | 96.9 | 23,775 | 305 | three; WebGPU |
| [Phaeton](../../phaeton/index.html) (`phaeton`) | Lab | L | 1 | 106.7 | 26,681 | 350 | three |
| [Zena](../../drone/index.html) (`drone`) | Lab | L | 7 | 96.4 | 25,188 | 284 | three |
| [Ship launch](../../shiplaunch/index.html) (`shiplaunch`) | Archive | L | 10 | 132.7 | 23,890 | 238 | three; archived; not a rollout target |
| [Contour map](../../contour/index.html) (`contour`) | Main | L | 8 | 86.6 | 21,203 | 417 | webgl2; 1 worker constructor(s) |
| [Forge](../../forge/index.html) (`forge`) | Lab | L | 7 | 111.7 | 23,700 | 260 | three |
| [Sonar](../../sonar/index.html) (`sonar`) | Main | L | 1 | 97.4 | 23,583 | 425 | webgl2 |
| [Spark wheel](../../spark/index.html) (`spark`) | Main | L | 1 | 90.0 | 20,518 | 200 | three; WebGPU |
| [Washing line](../../washline/index.html) (`washline`) | Lab | L | 10 | 100.4 | 21,623 | 188 | three |
| [Calving](../../calving/index.html) (`calving`) | Lab | L | 5 | 87.0 | 20,666 | 229 | three |
| [Gas giant dive](../../gasgiant/index.html) (`gasgiant`) | Main | L | 12 | 190.3 | 18,653 | 238 | webgl2 |
| [Steelworks](../../steelworks/index.html) (`steelworks`) | Lab | L | 8 | 98.1 | 19,894 | 195 | three |
| [Ice breach](../../icebreach/index.html) (`icebreach`) | Lab | L | 8 | 92.2 | 19,123 | 259 | three |
| [Leaky condo](../../tarpwrap/index.html) (`tarpwrap`) | Main | L | 7 | 99.1 | 19,420 | 224 | three |
| [Wrecking ball](../../wreckingball/index.html) (`wreckingball`) | Lab | L | 5 | 76.3 | 19,406 | 264 | three |
| [Caustic pool](../../pool/index.html) (`pool`) | Main | L | 2 | 102.3 | 19,822 | 303 | webgl2 |
| [Lava lamp](../../lava/index.html) (`lava`) | Main | L | 2 | 79.4 | 18,792 | 280 | webgl2 |
| [Volcano](../../volcano/index.html) (`volcano`) | Lab | L | 8 | 101.2 | 17,872 | 174 | three |
| [Car wash](../../carwash/index.html) (`carwash`) | Main | L | 1 | 185.2 | 18,919 | 239 | webgl2 |
| [Ten seconds](../../launch/index.html) (`launch`) | Main | L | 1 | 127.0 | 19,100 | 216 | three |
| [Orbits](../../orbits/index.html) (`orbits`) | Lab | L | 2 | 70.6 | 18,102 | 302 | webgl2 |
| [Neon Hum](../../neon/index.html) (`neon`) | Main | L | 2 | 88.1 | 17,532 | 308 | webgl2 |
| [Wind map](../../windmap/index.html) (`windmap`) | Main | L | 1 | 83.4 | 18,086 | 262 | webgl2 |
| [Geoboard](../../geoboard/index.html) (`geoboard`) | Archive | L | 4 | 62.9 | 17,094 | 255 | three; archived; not a rollout target |
| [Ferrofluid](../../ferro/index.html) (`ferro`) | Main | L | 2 | 66.2 | 16,897 | 295 | three |
| [Terrarium](../../terrarium/index.html) (`terrarium`) | Lab | L | 2 | 85.0 | 17,183 | 175 | three |
| [Hump yard](../../humpyard/index.html) (`humpyard`) | Archive | L | 5 | 60.9 | 15,660 | 248 | three; archived; not a rollout target |
| [East Van Alley](../../wires/index.html) (`wires`) | Main | L | 1 | 118.6 | 17,302 | 167 | webgl2 |
| [Pea pod](../../peapod/index.html) (`peapod`) | Main | L | 4 | 59.8 | 15,693 | 238 | three |
| [Interchange trails](../../interchange/index.html) (`interchange`) | Lab | L | 6 | 60.2 | 14,924 | 210 | webgl2 |
| [Beach walker](../../walker/index.html) (`walker`) | Main | L | 2 | 102.8 | 16,176 | 166 | three |
| [Honey coil](../../honey/index.html) (`honey`) | Archive | L | 1 | 68.7 | 15,967 | 217 | webgl2; archived; not a rollout target |
| [Kaleidoscope](../../kaleido/index.html) (`kaleido`) | Main | L | 2 | 54.8 | 15,435 | 252 | webgl2 |
| [Fire](../../fire/index.html) (`fire`) | Main | L | 2 | 63.0 | 12,902 | 125 | three; WebGPU |
| [Magnet balls](../../magnet/index.html) (`magnet`) | Main | L | 2 | 56.6 | 14,508 | 301 | three |
| [Superconductor track](../../supercon/index.html) (`supercon`) | Archive | L | 5 | 64.8 | 14,571 | 181 | three; archived; not a rollout target |
| [Broodautomaat](../../bread/index.html) (`bread`) | Lab | L | 1 | 75.0 | 15,838 | 141 | three |
| [Pin art](../../pins/index.html) (`pins`) | Main | L | 1 | 59.2 | 14,782 | 272 | three |
| [Crossing button](../../crossing/index.html) (`crossing`) | Lab | L | 1 | 56.2 | 14,845 | 208 | canvas2d |
| [Snow globe](../../snow/index.html) (`snow`) | Main | L | 2 | 52.5 | 14,592 | 159 | three |
| [Jellyfish tank](../../jellyfish/index.html) (`jellyfish`) | Main | L | 4 | 65.8 | 13,871 | 174 | three |
| [Rupert's drop](../../rupert/index.html) (`rupert`) | Main | M | 1 | 87.8 | 14,247 | 210 | webgl2 |
| [Tesseract](../../tesseract/index.html) (`tesseract`) | Main | M | 2 | 50.4 | 13,373 | 262 | three |
| [Hook and loop](../../hookloop/index.html) (`hookloop`) | Lab | M | 4 | 58.7 | 13,294 | 199 | three |
| [Wafer hunt](../../wafer/index.html) (`wafer`) | Lab | M | 5 | 76.5 | 13,076 | 153 | webgl2 |
| [Pressure washer](../../washer/index.html) (`washer`) | Main | M | 1 | 79.3 | 14,219 | 105 | webgl2 |
| [Coast and meteor](../../meteor/index.html) (`meteor`) | Archive | M | 1 | 89.7 | 14,066 | 117 | three; archived; not a rollout target |
| [Sorting sounds](../../sorting/index.html) (`sorting`) | Main | M | 5 | 53.9 | 11,799 | 273 | webgl2 |
| [Aquarium](../../aquarium/index.html) (`aquarium`) | Lab | M | 4 | 63.4 | 12,796 | 170 | three |
| [Glowing pickle](../../pickle/index.html) (`pickle`) | Lab | M | 4 | 60.9 | 12,923 | 147 | three |
| [Kintsugi](../../kintsugi/index.html) (`kintsugi`) | Main | M | 1 | 69.5 | 13,238 | 201 | webgl2 |
| [Plasma globe](../../plasma/index.html) (`plasma`) | Main | M | 2 | 53.8 | 13,194 | 172 | webgl2 |
| [Jacob's ladder](../../ladder/index.html) (`ladder`) | Lab | M | 1 | 61.6 | 13,370 | 161 | webgl2 |
| [Water wheel](../../waterwheel/index.html) (`waterwheel`) | Lab | M | 5 | 50.8 | 12,395 | 145 | webgl2 |
| [Lava coast](../../lavacoast/index.html) (`lavacoast`) | Lab | M | 6 | 67.0 | 11,845 | 172 | webgl2 |
| [Coil](../../coil/index.html) (`coil`) | Archive | M | 2 | 42.5 | 12,755 | 174 | three; archived; not a rollout target |
| [Music box](../../musicbox/index.html) (`musicbox`) | Main | M | 2 | 43.3 | 12,555 | 198 | canvas2d |
| [Chemical garden](../../chemgarden/index.html) (`chemgarden`) | Archive | M | 4 | 56.9 | 12,256 | 167 | three; archived; not a rollout target |
| [Bubble wand](../../bubbles/index.html) (`bubbles`) | Main | M | 2 | 50.8 | 12,207 | 177 | three |
| [Zipper](../../zipper/index.html) (`zipper`) | Archive | M | 2 | 38.5 | 12,155 | 174 | canvas2d; archived; not a rollout target |
| [Ink Water](../../ink/index.html) (`ink`) | Main | M | 1 | 46.3 | 9,714 | 67 | three; WebGPU |
| [Stir vortex](../../stirbar/index.html) (`stirbar`) | Lab | M | 4 | 69.6 | 11,792 | 147 | webgl2 |
| [Wind farm](../../windfarm/index.html) (`windfarm`) | Lab | M | 1 | 74.1 | 12,387 | 158 | three |
| [Dandelion](../../dandelion/index.html) (`dandelion`) | Lab | M | 2 | 51.2 | 12,289 | 135 | three |
| [Steel wool](../../steelwool/index.html) (`steelwool`) | Main | M | 1 | 50.0 | 12,063 | 161 | webgl2 |
| [Chocolate tempering](../../chocolate/index.html) (`chocolate`) | Archive | M | 1 | 57.2 | 11,763 | 183 | webgl2; archived; not a rollout target |
| [Calaeno](../../calaeno/index.html) (`calaeno`) | Lab | M | 4 | 92.2 | 11,775 | 77 | three; cross-toy: `window/noise3d.js` |
| [Harmonograph](../../harmono/index.html) (`harmono`) | Main | M | 2 | 37.3 | 11,203 | 197 | canvas2d |
| [Pendulum wave](../../pendulum/index.html) (`pendulum`) | Main | M | 2 | 45.3 | 11,307 | 171 | three |
| [Glowworm cave](../../glowworm/index.html) (`glowworm`) | Main | M | 5 | 55.8 | 10,820 | 107 | webgl2 |
| [Smoke ring cannon](../../vortex/index.html) (`vortex`) | Main | M | 1 | 59.0 | 11,564 | 136 | webgl2 |
| [Cloud in a bottle](../../cloudbottle/index.html) (`cloudbottle`) | Archive | M | 5 | 66.9 | 10,748 | 112 | webgl2; archived; not a rollout target |
| [Green wave](../../greenwave/index.html) (`greenwave`) | Lab | M | 4 | 41.9 | 10,564 | 162 | three |
| [Ascent](../../ascent/index.html) (`ascent`) | Lab | M | 6 | 52.2 | 10,253 | 96 | three |
| [Spinning top](../../top/index.html) (`top`) | Archive | M | 2 | 37.4 | 10,666 | 149 | three; archived; not a rollout target |
| [Hurricane eye](../../hurricane/index.html) (`hurricane`) | Lab | M | 5 | 58.8 | 10,205 | 108 | webgl2 |
| [Chladni plate](../../chladni/index.html) (`chladni`) | Main | M | 2 | 49.0 | 10,515 | 142 | webgl2 |
| [Lichtenberg burn](../../lichtenberg/index.html) (`lichtenberg`) | Main | M | 1 | 52.5 | 10,401 | 182 | webgl2 |
| [Firefly sync](../../fireflies/index.html) (`fireflies`) | Archive | M | 1 | 51.8 | 10,666 | 129 | webgl2; archived; not a rollout target |
| [Marbling](../../marble/index.html) (`marble`) | Main | M | 2 | 52.9 | 9,957 | 186 | webgl2 |
| [Singing bowl](../../bowl/index.html) (`bowl`) | Main | M | 1 | 60.6 | 10,637 | 122 | webgl2 |
| [Bismuth crystals](../../bismuth/index.html) (`bismuth`) | Lab | M | 1 | 52.4 | 10,511 | 129 | webgl2 |
| [Ice tray](../../ice/index.html) (`ice`) | Lab | M | 1 | 51.7 | 10,258 | 155 | three |
| [Event horizon](../../eventhorizon/index.html) (`eventhorizon`) | Archive | M | 4 | 46.2 | 9,849 | 111 | webgl2; archived; not a rollout target |
| [Traffic wave](../../traffic/index.html) (`traffic`) | Main | M | 4 | 49.2 | 9,632 | 136 | webgl2 |
| [Whiteout](../../whiteout/index.html) (`whiteout`) | Main | M | 5 | 55.3 | 9,686 | 90 | webgl2 |
| [Purr](../../purr/index.html) (`purr`) | Lab | M | 1 | 54.1 | 10,448 | 117 | webgl2 |
| [Wind tunnel](../../windtunnel/index.html) (`windtunnel`) | Main | M | 1 | 51.9 | 10,419 | 106 | webgl2 |
| [Murmuration](../../flock/index.html) (`flock`) | Lab | M | 2 | 56.4 | 9,783 | 138 | webgl2 |
| [Rain stick](../../rainstick/index.html) (`rainstick`) | Lab | M | 4 | 44.5 | 9,342 | 121 | webgl2 |
| [Frost](../../frost/index.html) (`frost`) | Archive | M | 2 | 52.9 | 9,550 | 154 | webgl2; archived; not a rollout target |
| [Chromatography](../../chromatography/index.html) (`chromatography`) | Archive | M | 5 | 47.9 | 9,082 | 109 | webgl2; archived; not a rollout target |
| [String harp](../../harp/index.html) (`harp`) | Archive | M | 2 | 31.6 | 9,522 | 147 | canvas2d; archived; not a rollout target |
| [Wheat storm](../../wheat/index.html) (`wheat`) | Archive | M | 5 | 51.2 | 8,693 | 105 | webgl2; archived; not a rollout target |
| [Wave machine](../../wavemachine/index.html) (`wavemachine`) | Main | M | 4 | 37.2 | 8,764 | 125 | three |
| [Pi walk](../../piwalk/index.html) (`piwalk`) | Lab | M | 4 | 31.7 | 7,247 | 113 | webgl2; 1 worker constructor(s) |
| [Leaf shadows](../../leafshadows/index.html) (`leafshadows`) | Main | M | 5 | 41.8 | 8,458 | 94 | webgl2 |
| [Epicycles](../../epicycles/index.html) (`epicycles`) | Lab | M | 4 | 36.5 | 8,501 | 112 | webgl2 |
| [Flame test](../../flametest/index.html) (`flametest`) | Archive | M | 1 | 45.3 | 8,724 | 132 | webgl2; archived; not a rollout target |
| [Rose window](../../rosewindow/index.html) (`rosewindow`) | Main | M | 4 | 52.1 | 8,033 | 91 | webgl2 |
| [Milk crown](../../milkcrown/index.html) (`milkcrown`) | Lab | M | 4 | 45.0 | 7,959 | 90 | webgl2 |
| [Koterij](../../koterij/index.html) (`koterij`) | Archive | M | 1 | 27.3 | 8,135 | 121 | canvas2d; archived; not a rollout target |
| [Schlieren candle](../../schlieren/index.html) (`schlieren`) | Main | M | 1 | 46.1 | 8,109 | 122 | webgl2 |
| [Zen sand](../../sand/index.html) (`sand`) | Archive | M | 2 | 29.7 | 7,575 | 131 | webgl2; archived; not a rollout target |
| [Turing skin](../../turing/index.html) (`turing`) | Main | M | 1 | 44.8 | 8,005 | 108 | webgl2 |
| [Desert eclipse](../../eclipse/index.html) (`eclipse`) | Lab | M | 5 | 42.1 | 7,226 | 79 | webgl2 |
| [Spectrogram](../../spectrogram/index.html) (`spectrogram`) | Lab | M | 4 | 31.5 | 7,148 | 109 | webgl2 |
| [Mesh ball](../../meshball/index.html) (`meshball`) | Main | M | 1 | 42.9 | 7,941 | 94 | webgl2 |
| [Spillway](../../spillway/index.html) (`spillway`) | Lab | M | 3 | 49.7 | 7,404 | 96 | webgl2 |
| [Worry stone](../../stone/index.html) (`stone`) | Lab | M | 1 | 48.2 | 7,975 | 78 | webgl2 |
| [Lantern lake](../../lanterns/index.html) (`lanterns`) | Archive | M | 1 | 44.9 | 7,444 | 104 | webgl2; archived; not a rollout target |
| [Desire paths](../../desirepaths/index.html) (`desirepaths`) | Lab | M | 5 | 38.5 | 6,519 | 93 | webgl2 |
| [Opal turn](../../opal/index.html) (`opal`) | Main | M | 5 | 34.2 | 6,562 | 78 | webgl2 |
| [Glowing tide](../../tide/index.html) (`tide`) | Lab | M | 4 | 38.2 | 6,678 | 88 | webgl2 |
| [Cuttlefish skin](../../cuttle/index.html) (`cuttle`) | Lab | M | 1 | 48.6 | 7,337 | 87 | webgl2 |
| [Dichroic glass](../../dichroic/index.html) (`dichroic`) | Main | M | 5 | 36.4 | 6,377 | 71 | webgl2 |
| [Split-flap](../../flap/index.html) (`flap`) | Lab | M | 2 | 23.2 | 6,553 | 122 | canvas2d |
| [Crinkle foil](../../foil/index.html) (`foil`) | Main | M | 1 | 37.2 | 6,950 | 102 | webgl2 |
| [Double slit](../../doubleslit/index.html) (`doubleslit`) | Lab | M | 4 | 30.3 | 6,255 | 80 | webgl2 |
| [Carillon](../../beiaard/index.html) (`beiaard`) | Lab | M | 3 | 24.7 | 6,174 | 90 | canvas2d |
| [BZ reaction](../../bz/index.html) (`bz`) | Lab | S | 3 | 29.5 | 5,819 | 76 | webgl2 |
| [Glow paper](../../glow/index.html) (`glow`) | Lab | S | 1 | 28.7 | 6,168 | 92 | webgl2 |
| [Cloud chamber](../../chamber/index.html) (`chamber`) | Main | S | 1 | 29.2 | 6,250 | 81 | webgl2 |
| [Sequin brush](../../sequin/index.html) (`sequin`) | Lab | S | 1 | 27.5 | 6,003 | 103 | webgl2 |
| [Moire veils](../../moire/index.html) (`moire`) | Lab | S | 2 | 30.6 | 5,520 | 82 | webgl2 |
| [Rubens tube](../../rubens/index.html) (`rubens`) | Lab | S | 1 | 32.5 | 5,726 | 85 | webgl2 |
| [Oil slick](../../oilslick/index.html) (`oilslick`) | Main | S | 1 | 29.0 | 5,452 | 70 | webgl2 |
| [Deep vent](../../deepvent/index.html) (`deepvent`) | Lab | S | 1 | 31.3 | 5,373 | 65 | webgl2 |
| [Subway](../../subway/index.html) (`subway`) | Main | S | 1 | 50.0 | 4,824 | 42 | three |
| [Albedo](../../albedo/index.html) (`albedo`) | Lab | S | 1 | 1.7 | 446 | 3 | dom |

## Already TypeScript or delegated

| Toy | Entry status |
|---|---|
| Morpher (`morpher`) | `src/main.ts` exists; page loads `dist/main.js` |
| Fidget board (`fidget`) | `src/main.ts` exists; page loads `dist/main.js` |
| Heat putty (`putty`) | `src/main.ts` exists; page loads `dist/main.js` |
| Rain on glass (`rain`) | `src/main.ts` exists; page loads `dist/main.js` |
| Googly eyes (`eyes`) | `src/main.ts` exists; page loads `dist/main.js` |
| Star trails (`trails`) | `src/main.ts` exists; page loads `dist/main.js` |
| Dijkstra (`dijkstra`) | `src/main.ts` exists; page loads `dist/main.js` |
| Railgun (`railgun`) | `src/main.ts` exists; page loads `dist/main.js` |
| Train Ride (`trainride`) | `src/main.ts` exists; page loads `dist/main.js` |
| Soup cauldron (`cauldron`) | `src/main.ts` exists; page loads `dist/main.js` |
| East Van postcards (`postcard`) | Missing `index.html`; complexity unknown |
| Observatory (`observatory`) | `src/main.ts` exists; page loads `dist/main.js` |
| Fake Cash (`fakecash`) | `src/main.ts` exists; page loads `dist/main.js` |
| Fog horn (`foghorn`) | `src/main.ts` exists; page loads `dist/main.js` |
| Salmon run (`salmonrun`) | `src/main.ts` exists; page loads `dist/main.js` |
| Beer pour (`beer`) | `src/main.ts` exists; page loads `dist/main.js` |
| Border Run (`benelux`) | Reuses `trainride/dist/main.js`; no owned JS entry |
| Flare stack (`flarestack`) | `src/main.ts` exists; page loads `dist/main.js` |

## Icon backlog

167 registered toys have icon modules. Domino, Glass and Fruit have TypeScript proof ports in PR #119. The other 164 are still JavaScript: **94 S, 49 M, 20 L and 1 XL**. Albedo, Beiaard, Koterij, Salmon run and Wafer have no matching icon module in this snapshot. No icon is invented or scheduled here.

Icon bands use executable syntax size: S below 800 nodes, M 800–1,999, L 2,000–3,499, XL 3,500+. The shared kit/mount helpers are excluded from each icon’s size. Large SVG artwork can make a simple icon larger in bytes than a complex simulation.

| Icon | Band | Source KiB | Nodes | Branches | Status |
|---|---|---:|---:|---:|---|
| Rupert's drop (`rupert`) | XL | 19.7 | 5,250 | 50 | Deferred after Tom’s feedback |
| Domino Day (`domino`) | XL | 10.9 | 4,146 | 41 | Proof in PR #119 |
| Glass (`glass`) | XL | 10.3 | 3,890 | 37 | Proof in PR #119 |
| Fruit slice (`fruit`) | L | 13.7 | 3,455 | 11 | Proof in PR #119 |
| Pressure washer (`washer`) | L | 12.6 | 3,338 | 19 | Awaiting port |
| Ferrofluid (`ferro`) | L | 9.5 | 3,262 | 21 | Awaiting port |
| Chladni plate (`chladni`) | L | 10.5 | 3,255 | 28 | Awaiting port |
| Night vision (`nvg`) | L | 10.6 | 3,146 | 16 | Awaiting port |
| Pop field (`pop`) | L | 10.3 | 3,041 | 21 | Awaiting port |
| Tornado alley (`tornado`) | L | 12.4 | 2,995 | 18 | Awaiting port |
| Lichtenberg burn (`lichtenberg`) | L | 9.5 | 2,698 | 27 | Awaiting port |
| Crossing button (`crossing`) | L | 12.2 | 2,680 | 24 | Awaiting port |
| Wind map (`windmap`) | L | 10.6 | 2,540 | 13 | Awaiting port |
| Plasma globe (`plasma`) | L | 9.5 | 2,368 | 16 | Awaiting port |
| Marbling (`marble`) | L | 9.2 | 2,245 | 11 | Awaiting port |
| Frietkot (`frietkot`) | L | 7.4 | 2,206 | 4 | Awaiting port |
| Magnet balls (`magnet`) | L | 6.5 | 2,193 | 17 | Awaiting port |
| Pin art (`pins`) | L | 6.9 | 2,132 | 14 | Awaiting port |
| Zena (`drone`) | L | 8.9 | 2,095 | 9 | Awaiting port |
| Dijkstra (`dijkstra`) | L | 6.6 | 2,092 | 27 | Awaiting port |
| Mesh ball (`meshball`) | L | 6.9 | 2,065 | 21 | Awaiting port |
| Snow globe (`snow`) | L | 9.4 | 2,050 | 9 | Awaiting port |
| Aquarium (`aquarium`) | L | 7.6 | 2,037 | 13 | Awaiting port |
| Schlieren candle (`schlieren`) | L | 9.7 | 2,034 | 23 | Awaiting port |
| East Van postcards (`postcard`) | M | 12.7 | 1,941 | 8 | Awaiting port |
| Rain stick (`rainstick`) | M | 7.4 | 1,936 | 19 | Awaiting port |
| Spark wheel (`spark`) | M | 16.1 | 1,865 | 10 | Awaiting port |
| Fireworks (`fireworks`) | M | 8.4 | 1,835 | 5 | Awaiting port |
| Star Chart (`starchart`) | M | 8.3 | 1,801 | 5 | Awaiting port |
| Jacob's ladder (`ladder`) | M | 14.5 | 1,755 | 11 | Awaiting port |
| Googly eyes (`eyes`) | M | 5.2 | 1,703 | 8 | Awaiting port |
| Singing bowl (`bowl`) | M | 6.8 | 1,702 | 6 | Awaiting port |
| Soup cauldron (`cauldron`) | M | 13.3 | 1,684 | 6 | Awaiting port |
| Railgun (`railgun`) | M | 17.0 | 1,573 | 6 | Awaiting port |
| Rain on glass (`rain`) | M | 7.1 | 1,515 | 7 | Awaiting port |
| Washing line (`washline`) | M | 6.9 | 1,514 | 15 | Awaiting port |
| Ink Water (`ink`) | M | 6.2 | 1,485 | 10 | Awaiting port |
| Observatory (`observatory`) | M | 7.1 | 1,468 | 8 | Awaiting port |
| Morpher (`morpher`) | M | 9.6 | 1,330 | 29 | Awaiting port |
| AnnaOS (`shadyos`) | M | 4.9 | 1,321 | 7 | Awaiting port |
| Cloud chamber (`chamber`) | M | 5.8 | 1,316 | 2 | Awaiting port |
| Jet hover (`jethover`) | M | 10.3 | 1,301 | 10 | Awaiting port |
| Leaky condo (`tarpwrap`) | M | 4.8 | 1,271 | 9 | Awaiting port |
| Tablecloth yank (`tablecloth`) | M | 10.0 | 1,227 | 8 | Awaiting port |
| Train Ride (`trainride`) | M | 5.3 | 1,221 | 5 | Awaiting port |
| Moire veils (`moire`) | M | 6.4 | 1,204 | 9 | Awaiting port |
| Spillway (`spillway`) | M | 9.7 | 1,184 | 7 | Awaiting port |
| Subway (`subway`) | M | 6.5 | 1,183 | 6 | Awaiting port |
| Beer pour (`beer`) | M | 6.0 | 1,183 | 6 | Awaiting port |
| Border Run (`benelux`) | M | 5.4 | 1,181 | 4 | Awaiting port |
| Bread Machine (`broodsnijder`) | M | 5.1 | 1,167 | 12 | Awaiting port |
| Water wheel (`waterwheel`) | M | 10.3 | 1,155 | 12 | Awaiting port |
| Hook and loop (`hookloop`) | M | 9.0 | 1,121 | 5 | Awaiting port |
| Epicycles (`epicycles`) | M | 12.9 | 1,114 | 7 | Awaiting port |
| Wind tunnel (`windtunnel`) | M | 8.3 | 1,099 | 10 | Awaiting port |
| Chemical garden (`chemgarden`) | M | 15.1 | 1,087 | 15 | Awaiting port |
| Spectrogram (`spectrogram`) | M | 10.0 | 1,056 | 12 | Awaiting port |
| Steelworks (`steelworks`) | M | 11.4 | 1,044 | 6 | Awaiting port |
| Deep vent (`deepvent`) | M | 8.6 | 1,013 | 7 | Awaiting port |
| Pendulum wave (`pendulum`) | M | 3.6 | 1,010 | 1 | Awaiting port |
| Beach walker (`walker`) | M | 4.3 | 999 | 2 | Awaiting port |
| Firefly sync (`fireflies`) | M | 7.9 | 997 | 9 | Awaiting port |
| Flare stack (`flarestack`) | M | 5.8 | 994 | 5 | Awaiting port |
| Lava coast (`lavacoast`) | M | 13.0 | 992 | 4 | Awaiting port |
| Sonar (`sonar`) | M | 4.9 | 986 | 6 | Awaiting port |
| Car wash (`carwash`) | M | 5.5 | 972 | 6 | Awaiting port |
| Traffic wave (`traffic`) | M | 13.9 | 972 | 10 | Awaiting port |
| Oil slick (`oilslick`) | M | 6.8 | 966 | 5 | Awaiting port |
| Glowing pickle (`pickle`) | M | 23.3 | 942 | 7 | Awaiting port |
| Ship launch (`shiplaunch`) | M | 12.4 | 927 | 6 | Awaiting port |
| Geoboard (`geoboard`) | M | 8.6 | 895 | 10 | Awaiting port |
| Bubble wand (`bubbles`) | M | 4.3 | 825 | 2 | Awaiting port |
| Smoke ring cannon (`vortex`) | M | 6.6 | 804 | 5 | Awaiting port |
| Hurricane eye (`hurricane`) | S | 6.2 | 798 | 6 | Awaiting port |
| Wave machine (`wavemachine`) | S | 12.8 | 793 | 6 | Awaiting port |
| Lit motorway (`motorway`) | S | 7.8 | 761 | 11 | Awaiting port |
| Calving (`calving`) | S | 9.4 | 754 | 10 | Awaiting port |
| Oscilloscope (`scope`) | S | 4.2 | 740 | 5 | Awaiting port |
| Window seat (`window`) | S | 6.9 | 724 | 5 | Awaiting port |
| Desert eclipse (`eclipse`) | S | 9.0 | 709 | 4 | Awaiting port |
| Volcano (`volcano`) | S | 7.5 | 706 | 4 | Awaiting port |
| BZ reaction (`bz`) | S | 6.8 | 700 | 6 | Awaiting port |
| Galaxy (`galaxy`) | S | 4.9 | 688 | 2 | Awaiting port |
| Honey coil (`honey`) | S | 7.8 | 679 | 4 | Awaiting port |
| Neon Hum (`neon`) | S | 4.1 | 677 | 10 | Awaiting port |
| Sorting sounds (`sorting`) | S | 11.8 | 670 | 8 | Awaiting port |
| Cuttlefish skin (`cuttle`) | S | 16.4 | 646 | 6 | Awaiting port |
| Steel line (`steelline`) | S | 8.9 | 645 | 4 | Awaiting port |
| Tesseract (`tesseract`) | S | 2.4 | 636 | 2 | Awaiting port |
| Heat putty (`putty`) | S | 5.1 | 633 | 2 | Awaiting port |
| Purr (`purr`) | S | 10.8 | 624 | 3 | Awaiting port |
| Jellyfish tank (`jellyfish`) | S | 7.3 | 622 | 6 | Awaiting port |
| Gas giant dive (`gasgiant`) | S | 10.9 | 614 | 7 | Awaiting port |
| Leaf shadows (`leafshadows`) | S | 23.8 | 613 | 3 | Awaiting port |
| Double slit (`doubleslit`) | S | 9.0 | 612 | 8 | Awaiting port |
| Hump yard (`humpyard`) | S | 16.9 | 590 | 2 | Awaiting port |
| Wrecking ball (`wreckingball`) | S | 9.5 | 589 | 6 | Awaiting port |
| Superconductor track (`supercon`) | S | 20.0 | 588 | 4 | Awaiting port |
| Wheat storm (`wheat`) | S | 23.4 | 583 | 5 | Awaiting port |
| Glowing tide (`tide`) | S | 7.6 | 554 | 4 | Awaiting port |
| Glowworm cave (`glowworm`) | S | 24.3 | 547 | 0 | Awaiting port |
| Pea pod (`peapod`) | S | 6.9 | 546 | 5 | Awaiting port |
| Steel wool (`steelwool`) | S | 11.6 | 542 | 1 | Awaiting port |
| TV tree (`tvtree`) | S | 5.8 | 532 | 7 | Awaiting port |
| Pi walk (`piwalk`) | S | 8.3 | 527 | 5 | Awaiting port |
| Fog horn (`foghorn`) | S | 6.7 | 523 | 1 | Awaiting port |
| Dichroic glass (`dichroic`) | S | 5.8 | 510 | 2 | Awaiting port |
| Turing skin (`turing`) | S | 10.7 | 500 | 3 | Awaiting port |
| Event horizon (`eventhorizon`) | S | 7.3 | 496 | 4 | Awaiting port |
| Fire (`fire`) | S | 2.5 | 494 | 0 | Awaiting port |
| Opal turn (`opal`) | S | 4.8 | 479 | 3 | Awaiting port |
| Chocolate tempering (`chocolate`) | S | 3.2 | 473 | 6 | Awaiting port |
| Green wave (`greenwave`) | S | 19.4 | 466 | 4 | Awaiting port |
| Lava lamp (`lava`) | S | 7.8 | 461 | 1 | Awaiting port |
| Fake Cash (`fakecash`) | S | 6.3 | 459 | 1 | Awaiting port |
| Stir vortex (`stirbar`) | S | 9.7 | 442 | 2 | Awaiting port |
| Chromatography (`chromatography`) | S | 7.9 | 440 | 3 | Awaiting port |
| Kintsugi (`kintsugi`) | S | 5.0 | 437 | 2 | Awaiting port |
| Dandelion (`dandelion`) | S | 1.9 | 424 | 0 | Awaiting port |
| Prism (`prism`) | S | 1.7 | 416 | 1 | Awaiting port |
| Broodautomaat (`bread`) | S | 3.6 | 411 | 2 | Awaiting port |
| Coast and meteor (`meteor`) | S | 3.4 | 403 | 0 | Awaiting port |
| Ten seconds (`launch`) | S | 7.2 | 398 | 4 | Awaiting port |
| Flame test (`flametest`) | S | 2.9 | 392 | 0 | Awaiting port |
| Rose window (`rosewindow`) | S | 12.9 | 386 | 2 | Awaiting port |
| Forge (`forge`) | S | 7.2 | 383 | 2 | Awaiting port |
| Whiteout (`whiteout`) | S | 8.6 | 377 | 4 | Awaiting port |
| Crinkle foil (`foil`) | S | 7.6 | 371 | 1 | Awaiting port |
| Interchange trails (`interchange`) | S | 22.4 | 365 | 4 | Awaiting port |
| Milk crown (`milkcrown`) | S | 8.4 | 362 | 2 | Awaiting port |
| Desire paths (`desirepaths`) | S | 5.2 | 350 | 3 | Awaiting port |
| Contour map (`contour`) | S | 16.1 | 333 | 3 | Awaiting port |
| Ice breach (`icebreach`) | S | 10.3 | 320 | 2 | Awaiting port |
| Cloud in a bottle (`cloudbottle`) | S | 7.1 | 313 | 2 | Awaiting port |
| Murmuration (`flock`) | S | 1.5 | 311 | 0 | Awaiting port |
| Fidget board (`fidget`) | S | 2.2 | 296 | 5 | Awaiting port |
| String harp (`harp`) | S | 1.5 | 288 | 0 | Awaiting port |
| Terrarium (`terrarium`) | S | 4.3 | 275 | 0 | Awaiting port |
| East Van Alley (`wires`) | S | 8.5 | 274 | 0 | Awaiting port |
| Rubens tube (`rubens`) | S | 1.9 | 246 | 0 | Awaiting port |
| Night viaduct (`viaduct`) | S | 1.8 | 237 | 1 | Awaiting port |
| Phaeton (`phaeton`) | S | 2.3 | 237 | 0 | Awaiting port |
| Sequin brush (`sequin`) | S | 6.3 | 229 | 0 | Awaiting port |
| Caustic pool (`pool`) | S | 1.6 | 227 | 0 | Awaiting port |
| Soap cutting (`soap`) | S | 4.6 | 224 | 0 | Awaiting port |
| Ice tray (`ice`) | S | 2.1 | 218 | 0 | Awaiting port |
| Lantern lake (`lanterns`) | S | 3.0 | 218 | 0 | Awaiting port |
| Zen sand (`sand`) | S | 1.8 | 212 | 0 | Awaiting port |
| Balloon letters (`balloons`) | S | 4.1 | 192 | 0 | Awaiting port |
| Ascent (`ascent`) | S | 2.9 | 182 | 0 | Awaiting port |
| Kaleidoscope (`kaleido`) | S | 4.8 | 177 | 0 | Awaiting port |
| East Van (`eastvan`) | S | 2.9 | 176 | 0 | Awaiting port |
| Glow paper (`glow`) | S | 1.6 | 174 | 0 | Awaiting port |
| Split-flap (`flap`) | S | 2.5 | 171 | 0 | Awaiting port |
| Canal at dusk (`canal`) | S | 1.8 | 159 | 0 | Awaiting port |
| Wind farm (`windfarm`) | S | 1.7 | 159 | 0 | Awaiting port |
| Music box (`musicbox`) | S | 2.7 | 155 | 0 | Awaiting port |
| Frost (`frost`) | S | 1.7 | 140 | 0 | Awaiting port |
| Bismuth crystals (`bismuth`) | S | 1.8 | 137 | 0 | Awaiting port |
| Coil (`coil`) | S | 1.8 | 131 | 0 | Awaiting port |
| Zipper (`zipper`) | S | 1.3 | 125 | 0 | Awaiting port |
| Harmonograph (`harmono`) | S | 4.5 | 120 | 0 | Awaiting port |
| Orbits (`orbits`) | S | 1.2 | 120 | 0 | Awaiting port |
| Calaeno (`calaeno`) | S | 1.0 | 119 | 0 | Awaiting port |
| Star trails (`trails`) | S | 2.7 | 118 | 0 | Awaiting port |
| Spinning top (`top`) | S | 1.1 | 117 | 0 | Awaiting port |
| Worry stone (`stone`) | S | 2.0 | 112 | 0 | Awaiting port |
