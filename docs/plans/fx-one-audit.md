# FX ONE audit: the r187 tier of each three.js toy

Bean: `stimming-385u` · Made 2026-12-07 by a grep script (the agy Gemini lane hit its quota) · Plan: [fx-one.md](fx-one.md)

Tier: T3 patches three.js shaders (`onBeforeCompile`, `ShaderChunk`) or is S tier; T2 has PBR, environment maps or `#include` chunks; T1 is the rest.
WebGPU toys go to Claude as a group: they prove the `three/webgpu` imports. T1 and T2 go to a Kimi lane; T3 to Claude.

| Toy | Shelf | Renderer | Now | Tier | Lane | Hits | Shared three modules |
|---|---|---|---|---|---|---|---|
| Balloon letters (`balloons`) | main | webgl | 0.170 | T3 | claude | onBeforeCompile 2, PMREM or env map 2, PBR materials 3, #include chunks 14 | - |
| Soup cauldron (`cauldron`) | main | webgpu | 0.186.1 | T3 | claude | PMREM or env map 3, CapsuleGeometry 2, ambient, hemisphere or probe light 4, TSL renames 2 | - |
| Domino Day (`domino`) | main | webgl | 0.170 | T3 | claude | onBeforeCompile 1, PCFSoftShadowMap 1, RoomEnvironment 5, PMREM or env map 3, PBR materials 2, #include chunks 12 | - |
| Fake Cash (`fakecash`) | main | webgl | 0.170 | T3 | claude | setViewport or setScissor 1 | - |
| Ferrofluid (`ferro`) | main | webgl | 0.170 | T3 | claude | onBeforeCompile 4, RoomEnvironment 5, PMREM or env map 2, PBR materials 7, #include chunks 18 | - |
| Forge (`forge`) | main | webgl | 0.170 | T3 | claude | onBeforeCompile 4, PCFSoftShadowMap 1, PMREM or env map 6, PBR materials 14, EffectComposer passes 14, ambient, hemisphere or probe light 1, #include chunks 20 | fire.js, flashguard-three.js |
| Glass (`glass`) | main | webgl | 0.170 | T3 | claude | onBeforeCompile 2, RoomEnvironment 9, PMREM or env map 2, PBR materials 6, EffectComposer passes 29, #include chunks 24 | flashguard-three.js |
| Hook and loop (`hookloop`) | main | webgl | 0.170 | T3 | claude | onBeforeCompile 5, PBR materials 6, EffectComposer passes 12, ambient, hemisphere or probe light 1, #include chunks 44 | flashguard-three.js |
| Ten seconds (`launch`) | main | webgl | 0.170 | T3 | claude | EffectComposer passes 21, #include chunks 2 | flashguard-three.js, rocket.js |
| Magnet balls (`magnet`) | main | webgl | 0.170 | T3 | claude | onBeforeCompile 1, RoomEnvironment 5, PMREM or env map 2, PBR materials 2, #include chunks 16 | - |
| Pin art (`pins`) | main | webgl | 0.170 | T3 | claude | onBeforeCompile 1, RoomEnvironment 5, PMREM or env map 3, PBR materials 3, #include chunks 10 | - |
| Salmon run (`salmonrun`) | main | webgl | 0.170 | T3 | claude | onBeforeCompile 4, PBR materials 19, ambient, hemisphere or probe light 2, #include chunks 39 | - |
| Soap cutting (`soap`) | main | webgl | 0.170 | T3 | claude | onBeforeCompile 2, ShaderChunk 2, RoomEnvironment 9, PMREM or env map 3, PBR materials 6, #include chunks 24 | - |
| Train Ride (`trainride`) | main | webgl | 0.170 | T3 | claude | EffectComposer passes 12 | - |
| TV tree (`tvtree`) | main | webgl | 0.170 | T3 | claude | onBeforeCompile 1, RoomEnvironment 7, PMREM or env map 7, PBR materials 15, EffectComposer passes 19, CapsuleGeometry 13, ambient, hemisphere or probe light 4, #include chunks 8 | flashguard-three.js |
| Beach walker (`walker`) | main | webgl | 0.170 | T3 | claude | onBeforeCompile 1, PCFSoftShadowMap 1, PBR materials 2, EffectComposer passes 5, ambient, hemisphere or probe light 1, #include chunks 4 | flashguard-three.js |
| Washing line (`washline`) | main | webgl | 0.170 | T3 | claude | onBeforeCompile 8, PCFSoftShadowMap 2, PMREM or env map 3, PBR materials 93, EffectComposer passes 44, ambient, hemisphere or probe light 4, #include chunks 54 | flashguard-three.js |
| Wave machine (`wavemachine`) | main | webgl | 0.170 | T3 | claude | onBeforeCompile 1, PCFSoftShadowMap 1, RoomEnvironment 3, PMREM or env map 3, PBR materials 6, EffectComposer passes 12, ambient, hemisphere or probe light 1, #include chunks 10 | flashguard-three.js |
| Window seat (`window`) | main | webgl | 0.170 | T3 | claude | onBeforeCompile 3, PCFSoftShadowMap 1, PMREM or env map 3, PBR materials 5, setViewport or setScissor 1, ambient, hemisphere or probe light 4, #include chunks 19 | - |
| Broodautomaat (`bread`) | main | webgl | 0.170 | T2 | kimi-a | PCFSoftShadowMap 1, PBR materials 19, EffectComposer passes 14, CapsuleGeometry 1, ambient, hemisphere or probe light 1 | flashguard-three.js |
| Bubble wand (`bubbles`) | main | webgl | 0.170 | T2 | kimi-a | RoomEnvironment 7, PMREM or env map 1, PBR materials 1, CapsuleGeometry 1 | - |
| Fire (`fire`) | main | webgpu | 0.186.1 | T2 | claude | PBR materials 7 | fire.js |
| Fruit slice (`fruit`) | main | webgl | 0.170 | T2 | kimi-a | EffectComposer passes 3, #include chunks 1 | flashguard-three.js |
| Pendulum wave (`pendulum`) | main | webgl | 0.170 | T2 | kimi-a | PMREM or env map 3, PBR materials 2, #include chunks 2 | - |
| Snow globe (`snow`) | main | webgl | 0.170 | T2 | kimi-a | PCFSoftShadowMap 1, RoomEnvironment 1, PMREM or env map 3, PBR materials 11, EffectComposer passes 24, CapsuleGeometry 1, ambient, hemisphere or probe light 1, #include chunks 4 | flashguard-three.js |
| Spark wheel (`spark`) | main | webgpu | 0.186.1 | T2 | claude | RoomEnvironment 4, PMREM or env map 9, PBR materials 10, TSL renames 12 | - |
| Fireworks (`fireworks`) | main | webgl | 0.170 | T1 | kimi-a | EffectComposer passes 20 | flashguard-three.js |
| Frietkot (`frietkot`) | main | webgl | 0.170 | T1 | kimi-a | EffectComposer passes 19 | - |
| Galaxy (`galaxy`) | main | webgpu | 0.186.1 | T1 | claude | TSL renames 7 | - |
| Ink Water (`ink`) | main | webgpu | 0.186.1 | T1 | claude | - | - |
| Jellyfish tank (`jellyfish`) | main | webgl | 0.170 | T1 | kimi-a | EffectComposer passes 13 | flashguard-three.js |
| Morpher (`morpher`) | main | webgl | 0.170 | T1 | kimi-a | - | - |
| Pop field (`pop`) | main | webgl | 0.170 | T1 | kimi-a | EffectComposer passes 12 | flashguard-three.js |
| Prism (`prism`) | main | webgl | 0.170 | T1 | kimi-a | - | - |
| Steelworks (`steelworks`) | main | webgl | 0.170 | T1 | kimi-a | EffectComposer passes 14 | fire.js, flashguard-three.js |
| Tesseract (`tesseract`) | main | webgl | 0.170 | T1 | kimi-a | - | - |
| Albedo (`albedo`) | slate | webgl | 0.170 | T3 | claude | - | clouddeck.js, edgecity, megacity |
| Boomerang (`boomerang`) | slate | webgl | 0.170 | T3 | claude | onBeforeCompile 2, PBR materials 16, ambient, hemisphere or probe light 2, #include chunks 16 | - |
| Deep Field (`deepfield`) | slate | webgpu | 0.186.1 | T3 | claude | TSL renames 62 | probecam-tsl.js |
| Döner (`doner`) | slate | webgl | 0.170 | T3 | claude | onBeforeCompile 1, RoomEnvironment 3, PMREM or env map 5, PBR materials 16, ambient, hemisphere or probe light 2, #include chunks 12 | - |
| Ice tray (`ice`) | slate | webgl | 0.170 | T3 | claude | onBeforeCompile 1, ShaderChunk 1, PCFSoftShadowMap 1, RoomEnvironment 3, PMREM or env map 3, PBR materials 3, EffectComposer passes 12, #include chunks 13 | flashguard-three.js |
| Jet hover (`jethover`) | slate | webgpu | 0.186.1 | T3 | claude | PBR materials 11, CapsuleGeometry 2, ambient, hemisphere or probe light 1 | fire.js |
| Lathe (`lathe`) | slate | webgl | 0.170 | T3 | claude | onBeforeCompile 1, RoomEnvironment 3, PMREM or env map 18, PBR materials 25, ambient, hemisphere or probe light 2, #include chunks 16 | - |
| Glowing pickle (`pickle`) | slate | webgl | 0.170 | T3 | claude | onBeforeCompile 3, PCFSoftShadowMap 1, PMREM or env map 3, PBR materials 8, EffectComposer passes 15, Multiply or Subtractive blending 1, ambient, hemisphere or probe light 1, #include chunks 24 | flashguard-three.js |
| Pottery wheel (`pottery`) | slate | webgl | 0.170 | T3 | claude | onBeforeCompile 1, PCFSoftShadowMap 2, RoomEnvironment 3, PMREM or env map 4, PBR materials 18, ambient, hemisphere or probe light 2, #include chunks 9 | - |
| Scramble crossing (`scramble`) | slate | webgl | 0.170 | T3 | claude | onBeforeCompile 2, ShaderChunk 5, PCFSoftShadowMap 2, PBR materials 24, CapsuleGeometry 2, ambient, hemisphere or probe light 2, #include chunks 24 | - |
| Parcel sorter (`sorter`) | slate | webgl | 0.170 | T3 | claude | onBeforeCompile 1, RoomEnvironment 3, PMREM or env map 8, PBR materials 19, ambient, hemisphere or probe light 4, #include chunks 11 | - |
| Skipping stones (`stones`) | slate | webgl | 0.170 | T3 | claude | onBeforeCompile 2, PBR materials 11, ambient, hemisphere or probe light 2, #include chunks 18 | - |
| Tablecloth yank (`tablecloth`) | slate | webgl | 0.170 | T3 | claude | onBeforeCompile 12, PCFSoftShadowMap 1, PMREM or env map 2, PBR materials 17, EffectComposer passes 12, ambient, hemisphere or probe light 1, #include chunks 83 | fire.js, flashguard-three.js |
| Terrarium (`terrarium`) | slate | webgl | 0.170 | T3 | claude | onBeforeCompile 8, PMREM or env map 5, PBR materials 33, EffectComposer passes 9, CapsuleGeometry 1, ambient, hemisphere or probe light 3, #include chunks 64 | - |
| Wind farm (`windfarm`) | slate | webgl | 0.170 | T3 | claude | EffectComposer passes 10 | flashguard-three.js |
| Wrecking ball (`wreckingball`) | slate | webgl | 0.170 | T3 | claude | onBeforeCompile 4, PCFSoftShadowMap 1, PBR materials 6, EffectComposer passes 15, ambient, hemisphere or probe light 1, #include chunks 41 | fire.js, flashguard-three.js |
| Robot car park (`carpark`) | slate | webgl | 0.170 | T2 | kimi-b | PBR materials 5, ambient, hemisphere or probe light 2 | - |
| Lonely light (`crossroads`) | slate | webgl | 0.170 | T2 | kimi-b | PCFSoftShadowMap 2, RoomEnvironment 3, PMREM or env map 4, PBR materials 39, EffectComposer passes 15, ambient, hemisphere or probe light 3 | flashguard-three.js, three-post.js |
| Dandelion (`dandelion`) | slate | webgl | 0.170 | T2 | kimi-b | EffectComposer passes 16, #include chunks 2 | flashguard-three.js |
| Green wave (`greenwave`) | slate | webgl | 0.170 | T2 | kimi-b | PBR materials 8, EffectComposer passes 15, ambient, hemisphere or probe light 1 | flashguard-three.js |
| Paper plane (`paperplane`) | slate | webgl | 0.170 | T2 | kimi-b | PMREM or env map 4, PBR materials 14, ambient, hemisphere or probe light 2 | - |
| Hydraulic press (`press`) | slate | webgl | 0.170 | T2 | kimi-b | RoomEnvironment 3, PMREM or env map 54, PBR materials 86, CapsuleGeometry 2, ambient, hemisphere or probe light 2 | - |
| Pencil sharpener (`sharpener`) | slate | webgl | 0.170 | T2 | kimi-b | RoomEnvironment 3, PMREM or env map 4, PBR materials 36, ambient, hemisphere or probe light 2 | - |
| Tilt maze (`tiltmaze`) | slate | webgl | 0.170 | T2 | kimi-b | PMREM or env map 9, PBR materials 16, ambient, hemisphere or probe light 2 | - |
| Aquarium (`aquarium`) | slate | webgl | 0.170 | T1 | kimi-b | EffectComposer passes 12 | flashguard-three.js |
| Night catapult (`catapult`) | slate | webgpu | 0.186.1 | T1 | claude | ambient, hemisphere or probe light 1 | - |
| Night viaduct (`viaduct`) | slate | webgl | 0.170 | T1 | kimi-b | EffectComposer passes 18 | flashguard-three.js |
| Volcano (`volcano`) | slate | webgl | 0.170 | T1 | kimi-b | EffectComposer passes 12 | fire.js, flashguard-three.js |
| Ascent (`ascent`) | lab | webgl | 0.170 | T3 | claude | onBeforeCompile 2, PCFSoftShadowMap 3, PMREM or env map 6, PBR materials 21, EffectComposer passes 36, ambient, hemisphere or probe light 3, #include chunks 4 | flashguard-three.js, rocket.js |
| Beer pour (`beer`) | lab | webgpu | 0.186.1 | T3 | claude | PMREM or env map 13, ambient, hemisphere or probe light 2, TSL renames 6 | fire.js |
| Border Run (`benelux`) | lab | webgl | 0.170 | T3 | claude | EffectComposer passes 3 | - |
| Bread Machine (`broodsnijder`) | lab | webgl | 0.170 | T3 | claude | PCFSoftShadowMap 1, RoomEnvironment 3, PMREM or env map 3, PBR materials 55, CapsuleGeometry 1, ambient, hemisphere or probe light 2, #include chunks 6 | - |
| Zena (`drone`) | lab | webgl | 0.170 | T3 | claude | onBeforeCompile 1, PCFSoftShadowMap 2, PMREM or env map 4, PBR materials 14, ambient, hemisphere or probe light 2, #include chunks 14 | - |
| East Van (`eastvan`) | lab | webgl | 0.170 | T3 | claude | onBeforeCompile 5, PCFSoftShadowMap 4, PMREM or env map 3, PBR materials 9, EffectComposer passes 26, CapsuleGeometry 1, ambient, hemisphere or probe light 3, #include chunks 20 | flashguard-three.js |
| Flare stack (`flarestack`) | lab | webgl | 0.170 | T3 | claude | onBeforeCompile 2, PMREM or env map 3, PBR materials 9, ambient, hemisphere or probe light 5, #include chunks 30 | volnoise.js |
| Ice breach (`icebreach`) | lab | webgl | 0.170 | T3 | claude | onBeforeCompile 3, PCFSoftShadowMap 1, PMREM or env map 2, PBR materials 4, EffectComposer passes 13, ambient, hemisphere or probe light 1, #include chunks 36 | fire.js, flashguard-three.js |
| Night vision (`nvg`) | lab | webgl | 0.170 | T3 | claude | onBeforeCompile 3, PCFSoftShadowMap 1, CapsuleGeometry 9, ambient, hemisphere or probe light 4, #include chunks 5 | - |
| Observatory (`observatory`) | lab | webgl | 0.170 | T3 | claude | onBeforeCompile 8, ShaderChunk 5, RoomEnvironment 6, PMREM or env map 11, PBR materials 36, EffectComposer passes 12, ambient, hemisphere or probe light 9, #include chunks 36 | flashguard-three.js, three-post.js |
| Pea pod (`peapod`) | lab | webgl | 0.170 | T3 | claude | onBeforeCompile 4, PBR materials 5, EffectComposer passes 12, ambient, hemisphere or probe light 1, #include chunks 12 | flashguard-three.js |
| Phaeton (`phaeton`) | lab | webgl | 0.170 | T3 | claude | onBeforeCompile 6, PCFSoftShadowMap 2, PMREM or env map 6, PBR materials 48, EffectComposer passes 28, CapsuleGeometry 4, ambient, hemisphere or probe light 1, #include chunks 40 | flashguard-three.js |
| Planetarium (`planetarium`) | lab | webgpu | 0.186.1 | T3 | claude | PBR materials 2, ambient, hemisphere or probe light 2, TSL renames 5 | fire.js, probecam-tsl.js |
| Railgun (`railgun`) | lab | webgl | 0.170 | T3 | claude | EffectComposer passes 20 | flashguard-three.js |
| Leaky condo (`tarpwrap`) | lab | webgl | 0.170 | T3 | claude | onBeforeCompile 1, PBR materials 6, EffectComposer passes 12, ambient, hemisphere or probe light 2, #include chunks 10 | cars.js, flashguard-three.js, megacity |
| Lit motorway (`motorway`) | lab | webgl | 0.170 | T2 | kimi-b | PBR materials 12, EffectComposer passes 10, ambient, hemisphere or probe light 1 | - |
| Calaeno (`calaeno`) | lab | webgl | 0.170 | T1 | kimi-b | EffectComposer passes 12 | flashguard-three.js |
| Calving (`calving`) | lab | webgl | 0.170 | T1 | kimi-b | EffectComposer passes 12 | flashguard-three.js |
| Canal at dusk (`canal`) | lab | webgl | 0.170 | T1 | kimi-b | EffectComposer passes 12 | flashguard-three.js |
| Subway (`subway`) | lab | webgl | 0.170 | T1 | kimi-b | EffectComposer passes 12 | flashguard-three.js |

## Counts

| Shelf | T3 | T2 | T1 | WebGPU |
|---|---|---|---|---|
| main | 19 | 7 | 10 | 5 |
| slate | 16 | 8 | 4 | 3 |
| lab | 15 | 1 | 4 | 2 |

9 toys.json entries have no page yet (8 Slate, 1 Lab): they are born on r187.
