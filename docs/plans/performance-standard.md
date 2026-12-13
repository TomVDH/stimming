# Performance settings: one standard on shared code

Status: draft · Epic: `stimming-8fes` (beans titled "PERF ·") · Data: a Gemini audit, 2026-12-07, checked in part by Claude; re-verify each row before you change a toy.

Tom, 2026-12-07: "the standardization of performance and them using shared code"; "The Motion Setting will be rebranded as Look".

### 1. Full 198-Toy Audit Table (`toys.json`)

Summary counts across 198 toys: Class A = 71, Class B = 96, Class C = 8, Class D = 20, Class E = 3.

| id | shelf | renderer | TS/JS | done | current quality wiring | own perf rows | idle | class | effort | risk notes |
|---|---|---|---|---|---|---|---|---|---|---|
| `morpher` | main | webgl/three | TS | yes | quality:true (morpher/src/main.ts:114); manual (morpher/src/main.ts:777, lowDpr) | none | stops/sleeps | B | M | Replace custom lowDpr/slow counter with detail.js |
| `pop` | main | webgl/three | JS | yes | quality:true (pop/index.html:121); manual (pop/index.html:839) | none | continuous | B | S | Swap manual pixelRatio/fitCanvas to detail.js |
| `fidget` | main | dom | TS | no | no quality:true | none | continuous | D | S | None needed (lightweight) |
| `domino` | main | webgl/three | JS | no | quality:true (domino/index.html:115); manual (domino/index.html:1800, lowDpr) | none | stops/sleeps | B | M | Replace custom lowDpr/slow counter with detail.js |
| `pins` | main | webgl/three | JS | no | quality:true (pins/index.html:88); manual (pins/index.html:829, lowDpr) | none | stops/sleeps | B | M | Replace custom lowDpr/slow counter with detail.js |
| `galaxy` | main | webgpu/three | JS | no | quality:true (galaxy/index.html:123); manual (galaxy/index.html:1204, lowDpr) | none | continuous | B | M | Replace custom lowDpr/slow counter with detail.js |
| `prism` | main | webgl/three | TS | no | quality:true (prism/src/main.ts:109); manual (prism/src/main.ts:2584, lowDpr) | none | continuous | B | M | Replace custom lowDpr/slow counter with detail.js |
| `kaleido` | main | webgl2 | TS | no | quality:true (kaleido/src/main.ts:24); manual (kaleido/src/main.ts:1020, lowDpr) | none | stops/sleeps | B | M | Replace custom lowDpr/slow counter with detail.js |
| `ferro` | main | webgl/three | JS | no | quality:true (ferro/index.html:84); manual (ferro/index.html:980, lowDpr) | none | stops/sleeps | B | M | Replace custom lowDpr/slow counter with detail.js |
| `neon` | main | webgl2 | JS | yes | quality:true (neon/index.html:153); manual (neon/index.html:1875, lowDpr) | none | stops/sleeps | B | M | Replace custom lowDpr/slow counter with detail.js |
| `magnet` | main | webgl/three | JS | no | quality:true (magnet/index.html:75); manual (magnet/index.html:1025, lowDpr) | none | stops/sleeps | B | M | Replace custom lowDpr/slow counter with detail.js |
| `soap` | main | webgl/three | TS | no | quality:true (soap/src/main.ts:134); manual (soap/src/main.ts:2231, lowDpr) | none | stops/sleeps | B | M | Replace custom lowDpr/slow counter with detail.js |
| `glass` | main | webgl/three | TS | no | quality:true (glass/src/main.ts:77); manual (glass/src/main.ts:1641, lowDpr) | none | stops/sleeps | B | M | Replace custom lowDpr/slow counter with detail.js |
| `chladni` | main | webgl2 | TS | no | quality:true (chladni/src/main.ts:9); manual (chladni/src/main.ts:935, lowDpr) | none | stops/sleeps | B | M | Replace custom lowDpr/slow counter with detail.js |
| `pendulum` | main | webgl/three | TS | no | quality:true (pendulum/src/main.ts:28); manual (pendulum/src/main.ts:672, lowDpr) | none | stops/sleeps | B | M | Replace custom lowDpr/slow counter with detail.js |
| `pool` | main | webgl2 | TS | no | quality:true (pool/src/main.ts:43); manual (pool/src/main.ts:2341, lowDpr) | none | stops/sleeps | B | M | Replace custom lowDpr/slow counter with detail.js |
| `putty` | main | webgl2 | TS | no | quality:true (putty/src/main.ts:41); manual (putty/src/main.ts:360) | none | stops/sleeps | B | S | Swap manual pixelRatio/fitCanvas to detail.js |
| `scope` | main | webgl2 | TS | no | quality:true (scope/src/main.ts:87); manual (scope/src/main.ts:2419, lowDpr) | none | stops/sleeps | B | M | Replace custom lowDpr/slow counter with detail.js |
| `walker` | main | webgl/three | JS | yes | quality:true (walker/index.html:1955); manual (walker/index.html:403) | none | stops/sleeps | B | S | Swap manual pixelRatio/fitCanvas to detail.js |
| `fire` | main | webgpu/three | TS | no | no quality:true; manual (fire/src/main.ts:201) | settings: quality (low/medium/standard/high, stimming.fire.quality + stimming.quality), motion (steady/..., stimming.fire.motion) | stops/sleeps | C | L | Stored-key migration + UI/Settings move |
| `rain` | main | webgl2 | TS | no | quality:true (rain/src/main.ts:42); manual (rain/src/main.ts:1068, lowDpr) | none | stops/sleeps | B | M | Replace custom lowDpr/slow counter with detail.js |
| `tvtree` | main | webgl/three | TS | no | quality:true (tvtree/src/setup.ts:21); manual (tvtree/src/view/render.ts:84, lowDpr) | none | stops/sleeps | B | M | Replace custom lowDpr/slow counter with detail.js |
| `balloons` | main | webgl/three | JS | no | quality:true (balloons/index.html:92); manual (balloons/index.html:1654, lowDpr) | none | stops/sleeps | B | M | Replace custom lowDpr/slow counter with detail.js |
| `bubbles` | main | webgl/three | TS | no | quality:true (bubbles/src/main.ts:10); manual (bubbles/src/main.ts:924, lowDpr) | none | stops/sleeps | B | M | Replace custom lowDpr/slow counter with detail.js |
| `lava` | main | webgl2 | JS | no | quality:true (lava/index.html:100); manual (lava/index.html:1559, lowDpr) | none | stops/sleeps | B | M | Replace custom lowDpr/slow counter with detail.js |
| `eyes` | main | webgl2 | TS | no | quality:true (eyes/src/main.ts:14); manual (eyes/src/main.ts:1047, lowDpr) | none | stops/sleeps | B | M | Replace custom lowDpr/slow counter with detail.js |
| `sonar` | main | webgl2 | JS | no | quality:true (sonar/index.html:95); manual (sonar/index.html:1914, lowDpr) | none | stops/sleeps | B | M | Replace custom lowDpr/slow counter with detail.js |
| `trails` | main | webgl2 | TS | yes | quality:true (trails/src/main.ts:58); manual (trails/src/main.ts:726) | none | stops/sleeps | B | S | Swap manual pixelRatio/fitCanvas to detail.js |
| `shadyos` | main | webgl2 | JS | no | quality:true (shadyos/main.js:58); manual (shadyos/main.js:597, lowDpr) | none | stops/sleeps | B | M | Replace custom lowDpr/slow counter with detail.js |
| `chamber` | main | webgl2 | TS | no | quality:true (chamber/src/main.ts:44); manual (chamber/src/main.ts:600) | none | stops/sleeps | B | S | Swap manual pixelRatio/fitCanvas to detail.js |
| `ink` | main | webgpu/three | TS | yes | no quality:true; manual (ink/src/main.ts:816, lowDpr) | settings: quality (low/medium/standard/high, stimming.ink.quality) | stops/sleeps | C | L | Stored-key migration + UI/Settings move |
| `window` | main | webgl/three | TS | yes | quality:true (window/src/main.ts:2086); manual (window/src/main.ts:1907, lowDpr) | none | stops/sleeps | B | M | Replace custom lowDpr/slow counter with detail.js |
| `windmap` | main | webgl2 | JS | no | quality:true (windmap/index.html:131); manual (windmap/index.html:1644, lowDpr) | none | stops/sleeps | B | M | Replace custom lowDpr/slow counter with detail.js |
| `vortex` | main | webgl2 | TS | no | quality:true (vortex/src/main.ts:54); manual (vortex/src/main.ts:907) | none | stops/sleeps | B | S | Swap manual pixelRatio/fitCanvas to detail.js |
| `dijkstra` | main | webgl2 | TS | no | quality:true (dijkstra/src/main.ts:54); manual (dijkstra/src/main.ts:1659, lowDpr) | none | stops/sleeps | B | M | Replace custom lowDpr/slow counter with detail.js |
| `fireworks` | main | webgl/three | TS | yes | quality:true (fireworks/src/main.ts:3187); manual (fireworks/src/main.ts:2918, lowDpr) | none | stops/sleeps | B | M | Replace custom lowDpr/slow counter with detail.js |
| `frietkot` | main | webgl/three | TS | no | quality:true (frietkot/src/main.ts:108); manual (frietkot/src/main.ts:3284, lowDpr) | none | stops/sleeps | B | M | Replace custom lowDpr/slow counter with detail.js |
| `railgun` | main | webgl/three | TS | no | quality:true (railgun/src/setup.ts:212); manual (railgun/src/loop.ts:125, lowDpr) | dev(Graphics): res (0.5..1), detail (low/mid/...); dev(Lens): bloom; dev(Performance): fps (24/30/75), fxaa (auto/on/off) | stops/sleeps | C | M | Stored-key migration + UI/Settings move |
| `trainride` | main | webgl/three | TS | yes | quality:true (trainride/src/bar.ts:37); manual (trainride/src/bar.ts:46, lowDpr) | none | stops/sleeps | B | M | Replace custom lowDpr/slow counter with detail.js |
| `cauldron` | main | webgpu/three | TS | yes | quality:true (cauldron/src/ui/bar.ts:36); detail.js (cauldron/src/view.ts:6) | none | stops/sleeps | A | S | Low; already on detail.js |
| `meshball` | main | webgl2 | TS | no | quality:true (meshball/src/main.ts:66); detail.js (meshball/src/main.ts:3) | none | stops/sleeps | A | S | Low; already on detail.js |
| `washer` | main | webgl2 | JS | no | quality:true (washer/index.html:134); detail.js (washer/index.html:98) | settings: bloom (0..1.5, stimming.washer.bloom) | stops/sleeps | A | S | Low; already on detail.js |
| `spark` | main | webgpu/three | TS | no | quality:true (spark/src/main.ts:73); manual (spark/src/main.ts:1549, lowDpr) | none | stops/sleeps | B | M | Replace custom lowDpr/slow counter with detail.js |
| `oilslick` | main | webgl2 | TS | no | quality:true (oilslick/src/main.ts:63); manual (oilslick/src/main.ts:691, lowDpr) | none | stops/sleeps | B | M | Replace custom lowDpr/slow counter with detail.js |
| `ladder` | main | webgl2 | JS | no | quality:true (ladder/index.html:136); detail.js (ladder/index.html:110) | settings: bloom (0..3) | stops/sleeps | A | S | Low; already on detail.js |
| `windtunnel` | main | webgl2 | TS | no | quality:true (windtunnel/src/main.ts:56); detail.js (windtunnel/src/main.ts:3) | none | stops/sleeps | A | S | Low; already on detail.js |
| `schlieren` | main | webgl2 | TS | no | quality:true (schlieren/src/main.ts:52); detail.js (schlieren/src/main.ts:2) | none | stops/sleeps | A | S | Low; already on detail.js |
| `lichtenberg` | main | webgl2 | TS | no | quality:true (lichtenberg/src/main.ts:41); manual (lichtenberg/src/main.ts:776) | none | stops/sleeps | B | S | Swap manual pixelRatio/fitCanvas to detail.js |
| `steelwool` | main | webgl2 | TS | no | quality:true (steelwool/src/main.ts:42); detail.js (steelwool/src/main.ts:4) | settings: bloom (0..2.5) | stops/sleeps | A | S | Low; already on detail.js |
| `postcard` | main | webgl/three | JS | no | no quality:true | none | event-driven | D | M | Add quality:true + detail.js; test resize/DPR |
| `motorway` | main | webgl/three | TS | no | quality:true (motorway/src/main.ts:68); manual (motorway/src/main.ts:2088, lowDpr) | settings(Look): detail (half/full Bloom detail, stimming.motorway.detail) | stops/sleeps | C | M | Stored-key migration + UI/Settings move |
| `foil` | main | webgl2 | TS | no | quality:true (foil/src/main.ts:61); manual (foil/src/main.ts:787) | none | stops/sleeps | B | S | Swap manual pixelRatio/fitCanvas to detail.js |
| `kintsugi` | main | webgl2 | JS | no | quality:true (kintsugi/index.html:139); detail.js (kintsugi/index.html:87) | none | stops/sleeps | A | S | Low; already on detail.js |
| `marble` | main | webgl2 | TS | no | no quality:true | none | stops/sleeps | D | M | Add quality:true + detail.js; test resize/DPR |
| `rupert` | main | webgl2 | TS | no | quality:true (rupert/src/main.ts:48); detail.js (rupert/src/main.ts:3) | settings: bloom (0..1, stimming.rupert.bloom) | stops/sleeps | A | S | Low; already on detail.js |
| `bowl` | main | webgl2 | JS | no | quality:true (bowl/index.html:164); detail.js (bowl/index.html:88) | none | stops/sleeps | A | S | Low; already on detail.js |
| `observatory` | main | webgl/three | TS | no | no quality:true; manual (observatory/src/main.ts:15, lowDpr) | none | stops/sleeps | B | M | Replace custom lowDpr/slow counter with detail.js |
| `nvg` | main | webgl/three | TS | no | quality:true (nvg/src/main.ts:56); manual (nvg/src/main.ts:142, lowDpr) | none | stops/sleeps | B | M | Replace custom lowDpr/slow counter with detail.js |
| `plasma` | main | webgl2 | TS | no | no quality:true | none | stops/sleeps | D | M | Add quality:true + detail.js; test resize/DPR |
| `snow` | main | webgl/three | TS | no | quality:true (snow/src/main.ts:11); manual (snow/src/main.ts:1001, lowDpr) | none | stops/sleeps | B | M | Replace custom lowDpr/slow counter with detail.js |
| `tornado` | main | webgl2 | TS | no | quality:true (tornado/src/main.ts:171); detail.js (tornado/index.html:51) | none | stops/sleeps | A | S | Low; already on detail.js |
| `subway` | main | webgl/three | TS | no | quality:true (subway/src/main.ts:41); detail.js (subway/src/main.ts:10); manual (subway/src/main.ts:1058) | none | stops/sleeps | A | S | Low; already on detail.js |
| `carwash` | main | webgl2 | TS | no | quality:true (carwash/src/bar.ts:68); detail.js (carwash/src/view/size.ts:3) | settings(Look): bloom (0..1.5, stimming.carwash.bloom) | stops/sleeps | A | S | Low; already on detail.js |
| `harmono` | main | canvas2d | TS | no | no quality:true | none | stops/sleeps | D | S | None needed (lightweight) |
| `wires` | main | webgl2 | JS | no | quality:true (wires/main.js:59); detail.js (wires/main.js:6) | settings(Film): film (0..1, stimming.wires.film) | stops/sleeps | A | S | Low; already on detail.js |
| `contour` | main | webgl2 | JS | no | quality:true (contour/main.js:64); detail.js (contour/index.html:46) | none | stops/sleeps | A | S | Low; already on detail.js |
| `sorting` | main | webgl2 | JS | no | quality:true (sorting/main.js:68); detail.js (sorting/index.html:43) | none | stops/sleeps | A | S | Low; already on detail.js |
| `starchart` | main | webgl2 | TS | no | no quality:true; detail.js (starchart/src/main.ts:9); manual (starchart/src/main.ts:1143, lowDpr) | settings(Picture): motion (lively/film/slow, stimming.starchart.motion), detail (low/std/high, stimming.starchart.detail); dev(Frames): fpsCap, frameBlend, motionBlur; quality:false | stops/sleeps | C | L | Stored-key migration + UI/Settings move |
| `fakecash` | main | webgl/three | TS | no | quality:true (fakecash/src/main.ts:234); manual (fakecash/src/main.ts:6) | none | stops/sleeps | B | S | Swap manual pixelRatio/fitCanvas to detail.js |
| `dichroic` | main | webgl2 | TS | no | quality:true (dichroic/src/main.ts:50); detail.js (dichroic/src/main.ts:6) | none | stops/sleeps | A | S | Low; already on detail.js |
| `fruit` | main | webgl/three | TS | no | quality:true (fruit/src/main.ts:129); detail.js (fruit/src/main.ts:6) | none | stops/sleeps | A | S | Low; already on detail.js |
| `opal` | main | webgl2 | TS | no | quality:true (opal/src/main.ts:44); detail.js (opal/src/main.ts:6) | none | stops/sleeps | A | S | Low; already on detail.js |
| `albedo` | main | webgl/three | TS | no | quality:true (albedo/src/main.ts:107); manual (albedo/src/main.ts:148, lowDpr) | none | stops/sleeps | B | M | Replace custom lowDpr/slow counter with detail.js |
| `aquarium` | main | webgl/three | JS | no | quality:true (aquarium/main.js:38); detail.js (aquarium/main.js:12) | none | stops/sleeps | A | S | Low; already on detail.js |
| `ascent` | main | webgl/three | JS | no | quality:true (ascent/archive/looks.html:78); detail.js (ascent/index.html:59); manual (ascent/archive/looks.html:983) | none | stops/sleeps | A | S | Low; already on detail.js |
| `beiaard` | main | canvas2d | JS | no | quality:true (beiaard/main.js:16); manual (beiaard/main.js:462) | none | stops/sleeps | E | S | Canvas2D: keep fitCanvas or opt-in detail.js |
| `bismuth` | main | webgl2 | TS | no | quality:true (bismuth/src/main.ts:44); manual (bismuth/src/main.ts:588) | none | stops/sleeps | B | S | Swap manual pixelRatio/fitCanvas to detail.js |
| `bread` | main | webgl/three | JS | no | quality:true (bread/index.html:90); manual (bread/index.html:1288, lowDpr) | none | stops/sleeps | B | M | Replace custom lowDpr/slow counter with detail.js |
| `calaeno` | main | webgl/three | JS | no | quality:true (calaeno/index.html:139); detail.js (calaeno/index.html:63) | settings(Light): bloom (0..3) | stops/sleeps | A | S | Low; already on detail.js |
| `calving` | main | webgl/three | JS | no | quality:true (calving/main.js:38); detail.js (calving/main.js:12) | none | stops/sleeps | A | S | Low; already on detail.js |
| `canal` | main | webgl/three | JS | no | quality:true (canal/index.html:116); manual (canal/index.html:2880, lowDpr) | none | stops/sleeps | B | M | Replace custom lowDpr/slow counter with detail.js |
| `chemgarden` | main | webgl/three | JS | no | quality:true (chemgarden/main.js:45); manual (chemgarden/main.js:253, lowDpr) | none | stops/sleeps | B | M | Replace custom lowDpr/slow counter with detail.js |
| `chocolate` | main | webgl2 | JS | no | quality:true (chocolate/index.html:97); manual (chocolate/index.html:937, lowDpr) | none | stops/sleeps | B | M | Replace custom lowDpr/slow counter with detail.js |
| `chromatography` | main | webgl2 | JS | no | quality:true (chromatography/main.js:81); detail.js (chromatography/index.html:31) | none | stops/sleeps | A | S | Low; already on detail.js |
| `meteor` | main | webgl/three | JS | no | quality:true (meteor/index.html:88); manual (meteor/index.html:1769, lowDpr) | none | stops/sleeps | B | M | Replace custom lowDpr/slow counter with detail.js |
| `coil` | main | webgl/three | JS | no | quality:true (coil/index.html:51); manual (coil/index.html:733, lowDpr) | none | stops/sleeps | B | M | Replace custom lowDpr/slow counter with detail.js |
| `crossing` | main | canvas2d | JS | no | quality:true (crossing/index.html:126); detail.js (crossing/index.html:84) | none | stops/sleeps | A | S | Low; already on detail.js |
| `cuttle` | main | webgl2 | JS | no | quality:true (cuttle/index.html:109); detail.js (cuttle/index.html:73) | none | stops/sleeps | A | S | Low; already on detail.js |
| `dandelion` | main | webgl/three | TS | no | quality:true (dandelion/src/main.ts:8); manual (dandelion/src/main.ts:876, lowDpr) | none | stops/sleeps | B | M | Replace custom lowDpr/slow counter with detail.js |
| `deepvent` | main | webgl2 | TS | no | quality:true (deepvent/src/main.ts:471); manual (deepvent/src/main.ts:644) | none | stops/sleeps | B | S | Swap manual pixelRatio/fitCanvas to detail.js |
| `eclipse` | main | webgl2 | JS | no | quality:true (eclipse/main.js:45); detail.js (eclipse/main.js:6) | none | stops/sleeps | A | S | Low; already on detail.js |
| `desirepaths` | main | webgl2 | JS | no | quality:true (desirepaths/main.js:43); detail.js (desirepaths/main.js:7) | none | stops/sleeps | A | S | Low; already on detail.js |
| `doubleslit` | main | webgl2 | TS | no | quality:true (doubleslit/src/main.ts:62); detail.js (doubleslit/src/main.ts:6) | none | stops/sleeps | A | S | Low; already on detail.js |
| `hookloop` | main | webgl/three | JS | no | quality:true (hookloop/main.js:31); manual (hookloop/main.js:187) | none | stops/sleeps | B | S | Swap manual pixelRatio/fitCanvas to detail.js |
| `epicycles` | main | webgl2 | TS | no | quality:true (epicycles/src/main.ts:54); detail.js (epicycles/index.html:31) | none | stops/sleeps | A | S | Low; already on detail.js |
| `eventhorizon` | main | webgl2 | JS | no | quality:true (eventhorizon/main.js:47); detail.js (eventhorizon/main.js:7) | none | stops/sleeps | A | S | Low; already on detail.js |
| `eastvan` | main | webgl/three | JS | no | no quality:true; manual (eastvan/index.html:271, lowDpr) | none | stops/sleeps | B | M | Replace custom lowDpr/slow counter with detail.js |
| `fireflies` | main | webgl2 | JS | no | quality:true (fireflies/index.html:119); detail.js (fireflies/index.html:79) | settings(Look): bloom (0..2, stimming.fireflies.bloom) | stops/sleeps | A | S | Low; already on detail.js |
| `flametest` | main | webgl2 | JS | no | quality:true (flametest/index.html:128); manual (flametest/index.html:559) | none | stops/sleeps | B | S | Swap manual pixelRatio/fitCanvas to detail.js |
| `foghorn` | main | webgl2 | TS | no | quality:true (foghorn/src/main.ts:38); detail.js (foghorn/index.html:40) | none | stops/sleeps | A | S | Low; already on detail.js |
| `forge` | main | webgl/three | JS | no | quality:true (forge/main.js:68); detail.js (forge/main.js:12) | none | stops/sleeps | A | S | Low; already on detail.js |
| `frost` | main | webgl2 | JS | no | no quality:true | none | stops/sleeps | D | M | Add quality:true + detail.js; test resize/DPR |
| `geoboard` | main | webgl/three | JS | no | quality:true (geoboard/main.js:31); manual (geoboard/main.js:193, lowDpr) | none | stops/sleeps | B | M | Replace custom lowDpr/slow counter with detail.js |
| `glow` | main | webgl2 | TS | no | quality:true (glow/src/main.ts:45); manual (glow/src/main.ts:481) | none | stops/sleeps | B | S | Swap manual pixelRatio/fitCanvas to detail.js |
| `tide` | main | webgl2 | TS | no | quality:true (tide/src/main.ts:50); detail.js (tide/src/main.ts:6) | none | stops/sleeps | A | S | Low; already on detail.js |
| `glowworm` | main | webgl2 | JS | no | quality:true (glowworm/main.js:57); detail.js (glowworm/index.html:34) | none | stops/sleeps | A | S | Low; already on detail.js |
| `greenwave` | main | webgl/three | TS | no | quality:true (greenwave/next/main.js:45); detail.js (greenwave/next/main.js:13) | none | stops/sleeps | A | S | Low; already on detail.js |
| `cloudbottle` | main | webgl2 | JS | no | quality:true (cloudbottle/main.js:61); detail.js (cloudbottle/main.js:7) | none | stops/sleeps | A | S | Low; already on detail.js |
| `honey` | main | webgl2 | JS | no | quality:true (honey/index.html:137); detail.js (honey/index.html:88); manual (honey/index.html:1787) | none | stops/sleeps | A | S | Low; already on detail.js |
| `humpyard` | main | webgl/three | JS | no | quality:true (humpyard/main.js:55); detail.js (humpyard/main.js:13) | none | stops/sleeps | A | S | Low; already on detail.js |
| `hurricane` | main | webgl2 | JS | no | quality:true (hurricane/main.js:62); detail.js (hurricane/main.js:7) | none | stops/sleeps | A | S | Low; already on detail.js |
| `icebreach` | main | webgl/three | JS | no | quality:true (icebreach/main.js:46); detail.js (icebreach/main.js:12) | none | stops/sleeps | A | S | Low; already on detail.js |
| `ice` | main | webgl/three | TS | no | quality:true (ice/src/main.ts:51); manual (ice/src/main.ts:814, lowDpr) | none | stops/sleeps | B | M | Replace custom lowDpr/slow counter with detail.js |
| `interchange` | main | webgl2 | JS | no | quality:true (interchange/main.js:66); detail.js (interchange/index.html:33) | none | stops/sleeps | A | S | Low; already on detail.js |
| `jellyfish` | main | webgl/three | JS | no | quality:true (jellyfish/main.js:29); manual (jellyfish/main.js:116, lowDpr) | none | stops/sleeps | B | M | Replace custom lowDpr/slow counter with detail.js |
| `jethover` | main | webgpu/three | JS | no | quality:true (jethover/main.js:214); detail.js (jethover/main.js:8) | none | stops/sleeps | A | S | Low; already on detail.js |
| `koterij` | main | canvas2d | JS | no | quality:true (koterij/index.html:88); detail.js (koterij/index.html:55) | none | stops/sleeps | A | S | Low; already on detail.js |
| `lanterns` | main | webgl2 | JS | no | quality:true (lanterns/main.js:56); detail.js (lanterns/index.html:39); manual (lanterns/main.js:723) | none | stops/sleeps | A | S | Low; already on detail.js |
| `lavacoast` | main | webgl2 | JS | no | quality:true (lavacoast/main.js:54); detail.js (lavacoast/main.js:6) | none | stops/sleeps | A | S | Low; already on detail.js |
| `leafshadows` | main | webgl2 | TS | no | quality:true (leafshadows/src/main.ts:68); detail.js (leafshadows/src/main.ts:6) | none | stops/sleeps | A | S | Low; already on detail.js |
| `milkcrown` | main | webgl2 | JS | no | quality:true (milkcrown/main.js:98); detail.js (milkcrown/main.js:7) | none | stops/sleeps | A | S | Low; already on detail.js |
| `flock` | main | webgl2 | JS | no | no quality:true | none | stops/sleeps | D | M | Add quality:true + detail.js; test resize/DPR |
| `musicbox` | main | canvas2d | JS | no | no quality:true | none | stops/sleeps | D | S | None needed (lightweight) |
| `catapult` | main | webgpu/three | TS | no | quality:true (catapult/src/main.ts:62); detail.js (catapult/src/main.ts:8) | none | stops/sleeps | A | S | Low; already on detail.js |
| `viaduct` | main | webgl/three | TS | no | quality:true (viaduct/src/main.ts:68); manual (viaduct/src/main.ts:224, lowDpr) | none | stops/sleeps | B | M | Replace custom lowDpr/slow counter with detail.js |
| `orbits` | main | webgl2 | JS | no | no quality:true | none | stops/sleeps | D | M | Add quality:true + detail.js; test resize/DPR |
| `peapod` | main | webgl/three | JS | no | quality:true (peapod/main.js:27); manual (peapod/main.js:141, lowDpr) | none | stops/sleeps | B | M | Replace custom lowDpr/slow counter with detail.js |
| `phaeton` | main | webgl/three | JS | no | quality:true (phaeton/index.html:114); detail.js (phaeton/looks.html:53); manual (phaeton/index.html:2179, lowDpr) | none | stops/sleeps | A | S | Low; already on detail.js |
| `pickle` | main | webgl/three | JS | no | quality:true (pickle/main.js:31); manual (pickle/main.js:119, lowDpr) | none | stops/sleeps | B | M | Replace custom lowDpr/slow counter with detail.js |
| `piwalk` | main | webgl2 | JS | no | quality:true (piwalk/main.js:54); detail.js (piwalk/index.html:31) | none | stops/sleeps | A | S | Low; already on detail.js |
| `planetarium` | main | webgpu/three | TS | no | no quality:true; detail.js (planetarium/src/view/view.ts:5); manual (planetarium/src/view/view.ts:74, lowDpr) | performance: motion (lively/film/slow, stimming.planetarium.motion), detail (low/std/high, stimming.planetarium.detail); quality:false | stops/sleeps | C | L | Stored-key migration + UI/Settings move |
| `deepfield` | main | webgpu/three | TS | no | quality:true (deepfield/src/ui/bar.ts:63); detail.js (deepfield/src/view/view.ts:6) | settings: motion (lively/calm, stimming.deepfield.motion) | stops/sleeps | C | M | Stored-key migration + UI/Settings move |
| `purr` | main | webgl2 | TS | no | quality:true (purr/src/main.ts:84); detail.js (purr/src/main.ts:3) | none | stops/sleeps | A | S | Low; already on detail.js |
| `rainstick` | main | webgl2 | JS | no | quality:true (rainstick/main.js:48); manual (rainstick/main.js:241, lowDpr) | none | stops/sleeps | B | M | Replace custom lowDpr/slow counter with detail.js |
| `rubens` | main | webgl2 | JS | no | quality:true (rubens/index.html:88); manual (rubens/index.html:438) | none | stops/sleeps | B | S | Swap manual pixelRatio/fitCanvas to detail.js |
| `salmonrun` | main | webgl/three | TS | no | no quality:true; manual (salmonrun/src/main.ts:17, lowDpr) | none | stops/sleeps | B | M | Replace custom lowDpr/slow counter with detail.js |
| `sequin` | main | webgl2 | JS | no | quality:true (sequin/index.html:92); manual (sequin/index.html:531) | none | stops/sleeps | B | S | Swap manual pixelRatio/fitCanvas to detail.js |
| `shiplaunch` | main | webgl/three | JS | no | quality:true (shiplaunch/main.js:50); detail.js (shiplaunch/main.js:12) | none | stops/sleeps | A | S | Low; already on detail.js |
| `spillway` | main | webgl2 | JS | no | quality:true (spillway/main.js:68); detail.js (spillway/main.js:7) | none | stops/sleeps | A | S | Low; already on detail.js |
| `top` | main | webgl/three | JS | no | quality:true (top/index.html:55); manual (top/index.html:556, lowDpr) | none | stops/sleeps | B | M | Replace custom lowDpr/slow counter with detail.js |
| `flap` | main | canvas2d | JS | no | no quality:true | none | continuous | D | S | None needed (lightweight) |
| `steelline` | main | webgl2 | JS | no | quality:true (steelline/main.js:46); detail.js (steelline/main.js:7) | none | stops/sleeps | A | S | Low; already on detail.js |
| `steelworks` | main | webgl/three | JS | no | quality:true (steelworks/main.js:46); detail.js (steelworks/main.js:12) | none | stops/sleeps | A | S | Low; already on detail.js |
| `stirbar` | main | webgl2 | JS | no | quality:true (stirbar/main.js:67); detail.js (stirbar/main.js:7) | none | stops/sleeps | A | S | Low; already on detail.js |
| `harp` | main | canvas2d | JS | no | no quality:true; manual (harp/index.html:864, lowDpr) | none | continuous | E | S | Canvas2D: keep fitCanvas or opt-in detail.js |
| `moire` | main | webgl2 | TS | no | quality:true (moire/src/main.ts:69); manual (moire/src/main.ts:460) | none | stops/sleeps | B | S | Swap manual pixelRatio/fitCanvas to detail.js |
| `tablecloth` | main | webgl/three | TS | no | quality:true (tablecloth/src/main.ts:35); manual (tablecloth/src/main.ts:150, lowDpr) | none | stops/sleeps | B | M | Replace custom lowDpr/slow counter with detail.js |
| `gasgiant` | main | webgl2 | TS | no | quality:true (gasgiant/src/main.ts:199); detail.js (gasgiant/src/main.ts:6) | none | stops/sleeps | A | S | Low; already on detail.js |
| `launch` | main | webgl/three | TS | yes | quality:true (launch/src/main.ts:87); manual (launch/src/main.ts:2433, lowDpr) | none | stops/sleeps | B | M | Replace custom lowDpr/slow counter with detail.js |
| `terrarium` | main | webgl/three | JS | no | quality:true (terrarium/main.js:30); detail.js (terrarium/index.html:39) | none | stops/sleeps | A | S | Low; already on detail.js |
| `tesseract` | main | webgl/three | TS | yes | quality:true (tesseract/src/main.ts:24); manual (tesseract/src/main.ts:533, lowDpr) | none | stops/sleeps | B | M | Replace custom lowDpr/slow counter with detail.js |
| `traffic` | main | webgl2 | JS | no | quality:true (traffic/main.js:63); detail.js (traffic/index.html:43) | none | stops/sleeps | A | S | Low; already on detail.js |
| `turing` | main | webgl2 | TS | no | quality:true (turing/src/main.ts:70); detail.js (turing/src/main.ts:2) | none | stops/sleeps | A | S | Low; already on detail.js |
| `volcano` | main | webgl/three | JS | no | quality:true (volcano/main.js:47); detail.js (volcano/main.js:12) | none | stops/sleeps | A | S | Low; already on detail.js |
| `washline` | main | webgl/three | JS | no | quality:true (washline/archive/diorama.html:109); detail.js (washline/index.html:77); manual (washline/archive/diorama.html:2395, lowDpr) | none | stops/sleeps | A | S | Low; already on detail.js |
| `waterwheel` | main | webgl2 | JS | no | quality:true (waterwheel/main.js:36); detail.js (waterwheel/main.js:6) | none | stops/sleeps | A | S | Low; already on detail.js |
| `wavemachine` | main | webgl/three | TS | no | quality:true (wavemachine/src/main.ts:35); manual (wavemachine/src/main.ts:148) | none | stops/sleeps | B | S | Swap manual pixelRatio/fitCanvas to detail.js |
| `beer` | main | webgpu/three | TS | no | quality:true (beer/src/main.ts:134); manual (beer/src/main.ts:361, lowDpr) | none | stops/sleeps | B | M | Replace custom lowDpr/slow counter with detail.js |
| `benelux` | main | webgl/three | JS | no | no quality:true | none | event-driven | D | M | Add quality:true + detail.js; test resize/DPR |
| `broodsnijder` | main | webgl/three | TS | no | quality:true (broodsnijder/src/main.ts:507); manual (broodsnijder/src/main.ts:1588, lowDpr) | none | stops/sleeps | B | M | Replace custom lowDpr/slow counter with detail.js |
| `rosewindow` | main | webgl2 | JS | no | quality:true (rosewindow/main.js:89); detail.js (rosewindow/main.js:6) | none | stops/sleeps | A | S | Low; already on detail.js |
| `tarpwrap` | main | webgl/three | JS | no | quality:true (tarpwrap/main.js:205); manual (tarpwrap/main.js:857, lowDpr) | none | stops/sleeps | B | M | Replace custom lowDpr/slow counter with detail.js |
| `flarestack` | main | webgl/three | TS | no | quality:true (flarestack/src/ui/bar.ts:73); manual (flarestack/src/view.ts:63, lowDpr) | dev(Performance): fps (24/30/75, stimming.flarestack.fps) | stops/sleeps | C | M | Stored-key migration + UI/Settings move |
| `spectrogram` | main | webgl2 | JS | no | quality:true (spectrogram/main.js:45); detail.js (spectrogram/main.js:6) | none | stops/sleeps | A | S | Low; already on detail.js |
| `bz` | main | webgl2 | JS | no | quality:true (bz/main.js:47); detail.js (bz/main.js:6) | none | stops/sleeps | A | S | Low; already on detail.js |
| `wheat` | main | webgl2 | JS | no | quality:true (wheat/main.js:42); detail.js (wheat/main.js:6) | none | stops/sleeps | A | S | Low; already on detail.js |
| `whiteout` | main | webgl2 | JS | no | quality:true (whiteout/main.js:83); detail.js (whiteout/index.html:49) | none | stops/sleeps | A | S | Low; already on detail.js |
| `windfarm` | main | webgl/three | TS | no | quality:true (windfarm/src/main.ts:58); manual (windfarm/src/main.ts:1012) | none | stops/sleeps | B | S | Swap manual pixelRatio/fitCanvas to detail.js |
| `stone` | main | webgl2 | JS | no | quality:true (stone/index.html:83); manual (stone/index.html:998, lowDpr) | none | stops/sleeps | B | M | Replace custom lowDpr/slow counter with detail.js |
| `supercon` | main | webgl/three | JS | no | quality:true (supercon/main.js:36); manual (supercon/main.js:163, lowDpr) | none | stops/sleeps | B | M | Replace custom lowDpr/slow counter with detail.js |
| `wreckingball` | main | webgl/three | TS | no | quality:true (wreckingball/src/main.ts:34); manual (wreckingball/src/main.ts:136, lowDpr) | none | stops/sleeps | B | M | Replace custom lowDpr/slow counter with detail.js |
| `sand` | main | webgl2 | JS | no | no quality:true | none | stops/sleeps | D | M | Add quality:true + detail.js; test resize/DPR |
| `drone` | main | webgl/three | JS | no | quality:true (drone/main.js:69); manual (drone/main.js:757) | none | stops/sleeps | B | S | Swap manual pixelRatio/fitCanvas to detail.js |
| `wafer` | main | webgl2 | JS | no | quality:true (wafer/main.js:83); manual (wafer/main.js:430, lowDpr) | none | stops/sleeps | B | M | Replace custom lowDpr/slow counter with detail.js |
| `zipper` | main | canvas2d | JS | no | no quality:true; manual (zipper/index.html:994, lowDpr) | none | continuous | E | S | Canvas2D: keep fitCanvas or opt-in detail.js |
| `lathe` | main | webgl/three | TS | no | quality:true (lathe/src/ui/bar.ts:93); manual (lathe/src/view.ts:50, lowDpr) | none | stops/sleeps | B | M | Replace custom lowDpr/slow counter with detail.js |
| `scramble` | main | webgl/three | TS | no | quality:true (scramble/src/ui/bar.ts:66); manual (scramble/src/view.ts:61) | none | stops/sleeps | B | S | Swap manual pixelRatio/fitCanvas to detail.js |
| `stones` | main | webgl/three | TS | no | quality:true (stones/src/ui/bar.ts:32); manual (stones/src/view.ts:25) | none | stops/sleeps | B | S | Swap manual pixelRatio/fitCanvas to detail.js |
| `boomerang` | main | webgl/three | TS | no | quality:true (boomerang/src/ui/bar.ts:41); detail.js (boomerang/src/view.ts:2); manual (boomerang/src/main.ts:36, lowDpr) | none | stops/sleeps | A | S | Low; already on detail.js |
| `paperplane` | main | webgl/three | TS | no | quality:true (paperplane/src/ui/bar.ts:42); manual (paperplane/src/view.ts:47, lowDpr) | none | stops/sleeps | B | M | Replace custom lowDpr/slow counter with detail.js |
| `yoyo` | main | webgl/three | TS | no | quality:true (yoyo/src/ui/bar.ts:47); manual (yoyo/src/view.ts:24, lowDpr) | none | stops/sleeps | B | M | Replace custom lowDpr/slow counter with detail.js |
| `juggler` | main | webgl/three | TS | no | quality:true (juggler/src/ui/bar.ts:24); manual (juggler/src/view.ts:30) | none | stops/sleeps | B | S | Swap manual pixelRatio/fitCanvas to detail.js |
| `whip` | main | webgl/three | JS | no | no quality:true | none | event-driven | D | M | Add quality:true + detail.js; test resize/DPR |
| `tiltmaze` | main | webgl/three | TS | no | quality:true (tiltmaze/src/ui/bar.ts:51); manual (tiltmaze/src/main.ts:23, lowDpr) | none | stops/sleeps | B | M | Replace custom lowDpr/slow counter with detail.js |
| `sharpener` | main | webgl/three | TS | no | quality:true (sharpener/src/ui/bar.ts:44); manual (sharpener/src/view.ts:50, lowDpr) | none | stops/sleeps | B | M | Replace custom lowDpr/slow counter with detail.js |
| `tapemeasure` | main | webgl/three | JS | no | no quality:true | none | event-driven | D | M | Add quality:true + detail.js; test resize/DPR |
| `riffle` | main | webgl/three | JS | no | no quality:true | none | event-driven | D | M | Add quality:true + detail.js; test resize/DPR |
| `typewriter` | main | webgl/three | JS | no | no quality:true | none | event-driven | D | M | Add quality:true + detail.js; test resize/DPR |
| `sorter` | main | webgl/three | TS | no | quality:true (sorter/src/hall/run.ts:173); manual (sorter/src/hall/run.ts:27, lowDpr) | none | stops/sleeps | B | M | Replace custom lowDpr/slow counter with detail.js |
| `marblerun` | main | webgl/three | JS | no | no quality:true | none | event-driven | D | M | Add quality:true + detail.js; test resize/DPR |
| `pizza` | main | webgl/three | JS | no | no quality:true | none | event-driven | D | M | Add quality:true + detail.js; test resize/DPR |
| `papertear` | main | webgl/three | JS | no | no quality:true | none | event-driven | D | M | Add quality:true + detail.js; test resize/DPR |
| `pottery` | main | webgl/three | TS | no | quality:true (pottery/src/ui/bar.ts:29); manual (pottery/src/view.ts:45) | none | stops/sleeps | B | S | Swap manual pixelRatio/fitCanvas to detail.js |
| `press` | main | webgl/three | TS | no | quality:true (press/src/ui/bar.ts:59); manual (press/src/view.ts:29, lowDpr) | none | stops/sleeps | B | M | Replace custom lowDpr/slow counter with detail.js |
| `crossroads` | main | webgl/three | TS | no | quality:true (crossroads/src/ui/bar.ts:74); manual (crossroads/src/view.ts:65, lowDpr) | none | stops/sleeps | B | M | Replace custom lowDpr/slow counter with detail.js |
| `carpark` | main | webgl/three | TS | no | quality:true (carpark/src/ui/bar.ts:42); manual (carpark/src/view.ts:29) | none | stops/sleeps | B | S | Swap manual pixelRatio/fitCanvas to detail.js |
| `doner` | main | webgl/three | TS | no | quality:true (doner/src/ui/bar.ts:50); manual (doner/src/view.ts:40, lowDpr) | none | stops/sleeps | B | M | Replace custom lowDpr/slow counter with detail.js |
| `contraption` | main | webgl/three | JS | no | no quality:true | none | event-driven | D | M | Add quality:true + detail.js; test resize/DPR |

### 2. Exact Shared API Changes Needed

1. **`shared/detail.js` (`detail(options)`)**:
   - Extend `detail()` to read both `stimming.quality` and an optional toy-level `detail` setting (`low` / `standard` / `high`), so 3-rung toys (`planetarium`, `starchart`, `fire`, `ink`) do not roll their own `level` logic:
   ```ts
   export type DetailLevel = "low" | "standard" | "high";
   export interface DetailOptions {
     maxDpr?: number;
     budget?: number;
     steps?: number;
     fps?: number;
     settle?: number;
     detail?: () => DetailLevel;
     onChange?: (level: number, rung: number) => void;
   }
   export function detail(options?: DetailOptions): {
     readonly level: number;
     readonly rung: number;
     readonly frameTime: number;
     dpr(w: number, h: number): number;
     frame(dt: number): void;
     drop(): void;
     reset(): void;
   };
   ```
   - When `detail()` returns `"low"`, `D.level` starts at `0` and `D.dpr(w, h)` forces `dpr = 1`.

2. **`shared/stim.ts` (`BarSpec` & `perfRows` helper)**:
   - `BarSpec.performance?: SettingRow[]` already exists (`shared/signal.ts:531-543`), rendering a collapsible `Performance` head with `spec.quality` appended inside it when both are set.
   - Add shared `perfDetailRow` and `perfMotionRow` helpers in `shared/stim.ts` so toys opt in with one call:
   ```ts
   export type MotionMode = "lively" | "film" | "slow";
   export function perfDetailRow(o: {
     id?: string;
     value: DetailLevel;
     onPick: (v: DetailLevel) => void;
   }): ChoiceRow;
   export function perfMotionRow(o: {
     id?: string;
     value: MotionMode;
     onPick: (v: MotionMode) => void;
   }): ChoiceRow;
   ```
   - Add a shared **Look / Motion** preference key (`stimming.look` or `stimming.motion`, default `"lively"`, values `"lively" | "film" | "slow"`) and helpers `motionMode()` / `setMotionMode(m)` / `onMotionMode(fn)` mirroring `quality()` / `setQuality()` / `onQuality()` in `shared/stim.ts:403-423`.
   - Add `normalizeDetail(raw: string | null): DetailLevel` to map legacy `"std"` -> `"standard"` and `"medium"` -> `"low"` or `"standard"`.

3. **`shared/signal.ts`**:
   - When `spec.performance` includes a `detail` row, suppress the duplicate 2-way `qualityRow()` (`standard` / `high`) inside `Performance` (`signal.ts:537-538`) so the user never sees both `Detail` and `Quality` in the same drawer.

---

### 3. Per-Class Migration Recipes

- **Class A (71 toys, already on `detail.js`)**:
  1. Verify `quality: true` is in `initPage({ bar: { ... } })`.
  2. Move any performance-related rows (`fps`, `bloom`, `res`) from `settings`/`dev` into `bar.performance` where appropriate.
  3. Confirm `onChange` calls `resize()` and `D.frame(dt)` runs in the active loop (skipped when idle).
- **Class B (96 toys, manual `pixelRatio` / `fitCanvas` / `lowDpr`)**:
  1. Import `{ detail } from "../shared/detail.js"` (or `../../shared/detail.js` for TS toys).
  2. Replace manual `lowDpr` / `slowN` / `drops` counters and `onQuality` listeners with `const D = detail({ maxDpr, budget, onChange: () => resize() })`.
  3. Replace `pixelRatio(w, h, ...)` with `D.dpr(w, h)` and call `D.frame(dt)` each active frame.
  4. Verify `whenVisible` / idle sleep still pauses the loop.
- **Class C (8 toys with custom rows: `planetarium`, `starchart`, `fire`, `ink`, `deepfield`, `railgun`, `flarestack`, `motorway`)**:
  1. Run stored-key migration on boot (Section 6) before reading initial `detail` / `motion`.
  2. Replace custom `detail` / `quality` / `motion` row specs with `perfDetailRow` / `perfMotionRow` inside `bar.performance`.
  3. Set `quality: false` when using 3-rung `perfDetailRow` (`planetarium`, `starchart`, `fire`, `ink`) so `signal.ts` does not show two quality controls.
  4. Keep toy-specific Dev `Performance` rows (`fps`, `fxaa` in `railgun`, `flarestack`) under `dev` `group: "Performance"`.
- **Class D (20 toys with no quality wiring)**:
  1. For lightweight `dom` / `canvas2d` toys (`fidget`, `harmono`, `musicbox`, `flap`): mark explicitly as exempt (no `quality: true` needed).
  2. For the 16 `webgl2` / `webgl/three` toys (`postcard`, `marble`, `plasma`, `frost`, `flock`, `orbits`, `benelux`, `sand`, `whip`, `tapemeasure`, `riffle`, `typewriter`, `marblerun`, `pizza`, `papertear`, `contraption`): add `quality: true` + `detail({ maxDpr: 2, budget: 1.4e6, onChange: resize })`.
- **Class E (3 `canvas2d` toys: `beiaard`, `harp`, `zipper`)**:
  1. Keep `fitCanvas` (or `pixelRatio`) with `quality: true` unless frame-rate drops justify `detail.js`; verify `onQuality(resize)` is wired.

---

### 4. Static Node Test Plan (`tests/perf-settings.test.mjs`)

Add a static Node test (`node --test tests/*.test.mjs`) that walks every toy in `toys.json` and asserts:
1. Every `webgl`, `webgl2`, `webgl/three`, and `webgpu/three` toy either sets `quality: true` or defines a `perfDetailRow` / `detail` row in `bar.performance`.
2. No toy shows both `quality: true` (generating `Quality`) and a custom `id: "detail"` / `id: "quality"` row in `settings`/`performance` simultaneously.
3. All `detail` / `quality` choice options use canonical values (`"low"`, `"standard"`, `"high"`), never `"std"` or `"medium"`.
4. All `motion` choice options use canonical values (`"lively"`, `"film"`, `"slow"`) unless exempted (e.g. `fire` flame-physics `motion` renamed to `flameMotion`).
5. Every toy importing `shared/detail.js` calls `.frame(` inside its animation loop and `.dpr(` on resize.
6. Every `dev` row with `group: "Performance"` uses canonical `id: "fps"` (`24`/`30`/`75`) or `id: "fxaa"` (`auto`/`on`/`off`).

---

### 5. Execution Ordering (Main Shelf First, Batches of 5 to 10)

1. **Batch 0 (Shared API & Test Scaffold)**: Update `shared/detail.js`, `shared/stim.ts`, `shared/signal.ts`, and add `tests/perf-settings.test.mjs`.
2. **Batch 1 (Class C, High-Profile Main Shelf, 8 toys)**: `planetarium`, `starchart`, `fire`, `ink`, `deepfield`, `railgun`, `flarestack`, `motorway`.
3. **Batch 2 (Class D WebGL/Three Main Shelf, 8 toys)**: `postcard`, `marble`, `plasma`, `frost`, `flock`, `orbits`, `benelux`, `sand`.
4. **Batch 3 (Class D WebGL/Three Main Shelf cont., 8 toys)**: `whip`, `tapemeasure`, `riffle`, `typewriter`, `marblerun`, `pizza`, `papertear`, `contraption`.
5. **Batches 4 to 13 (Class B Main Shelf, ~10 toys per batch)**: Prioritize toys with custom `lowDpr`/`slow` counters first (`morpher`, `pins`, `galaxy`, `prism`, `kaleido`, `ferro`, `neon`, `magnet`, `soap`, `glass`, `chladni`, `pendulum`, `pool`), then remaining Main-shelf Class B toys, then Lab Class B toys.
6. **Batches 14 to 20 (Class A Verification & Class E, ~10 toys per batch)**: Verify `detail.js` wiring and `bar.performance` placement on all 71 Class A toys and 3 Class E toys.

---

### 6. Stored-Key Migrations

Run a small idempotent migration helper in `shared/stim.ts` (or per-toy boot) so no user loses a saved preference:
- `stimming.planetarium.detail`: `"std"` -> `"standard"`
- `stimming.starchart.detail` (plus legacy `volDetail` / `holeRes`): `"std"` -> `"standard"`
- `stimming.fire.quality`: `"medium"` -> `"low"` (or `"standard"`), `"site"` -> clear to inherit `stimming.quality`; move `stimming.fire.quality` -> `stimming.fire.detail`
- `stimming.ink.quality`: `"medium"` -> `"low"` (or `"standard"`), move `stimming.ink.quality` -> `stimming.ink.detail`
- `stimming.deepfield.motion`: `"calm"` -> `"slow"`
- If `stimming.look` / `stimming.motion` becomes site-wide, seed it once from `stimming.planetarium.motion` or `stimming.starchart.motion` if unset.

---

### 7. Open Questions for Tom

1. **2-way `Quality` (`Standard/High`) vs 3-way `Detail` (`Low/Standard/High`)**: Should every toy keep 2-way `Quality` in `Performance` and let `detail.js` drop to `Low` automatically, or should all heavy WebGPU/3D toys expose 3-way `Low / Standard / High`?
2. **Site-wide `Motion` (`Lively / Film / Slow`)**: Should `Motion` stay per-toy (`planetarium`, `starchart`, `deepfield`) or become a shared site-wide setting under `Settings > Performance`?
3. **`fire`'s `Motion` row & `medium` rung**: Should `fire`'s flame-physics `Motion` row be renamed (e.g. `Flame` or `Turbulence`) to avoid colliding with `Lively / Film / Slow`, and should `fire`/`ink` map legacy `medium` to `low` or `standard`?
4. **Class D 3D/Shader toys (16 toys)**: Confirm whether all 16 (`postcard`, `marble`, `plasma`, `frost`, `flock`, `orbits`, `benelux`, `sand`, `whip`, `tapemeasure`, `riffle`, `typewriter`, `marblerun`, `pizza`, `papertear`, `contraption`) should receive `quality: true` + `detail.js`, or if simple ones stay exempt.
5. **Dev `FPS` cap (`24 / 30 / 75`)**: Should `fps` stay in `Dev > Performance` (`railgun`, `flarestack`), or also be exposed in `Settings > Performance`?

#### Answers (Tom, 2026-12-07 and 2026-12-13)

1. Heavy toys show Low, Standard, High; light toys keep the 2-way Quality.
2. Look is per toy. Tom sets each toy's default in code; Film may be the default. Look is Lively or Film; Slow became Battery saver.
3. Fire's row stays, named Fire motion, outside the Look standard.
4. Performance is the redo of the Quality row: every toy with Quality gets the Performance group, with the Frame rate row (30, 60, infinity).
5. The Dev FPS rows fold into Settings Frame rate. Battery saver caps at 30 fps and drops Detail one rung.
