# Ten seconds (`launch`) and Fireworks (`fireworks`): split map for shared FX

Status: draft, waits for Tom · Bean: stimming-cqe4

Read-only split plan for [ts-shared-fx.md](ts-shared-fx.md) Track B item 1 (section 5: port, split, lift).
Based on `HEAD` of [launch/index.html](../../launch/index.html) (Ten seconds, main shelf, S tier) and [fireworks/index.html](../../fireworks/index.html) (Fireworks, main shelf, A tier).
Functions and shader constants are named without line numbers because the concurrent TypeScript ports move both inline scripts to `src/main.ts`.

## 1. FX families per toy

`ts-shared-fx.md` names 8 families: K2 sky, stars and haze; K6 sparks and the star shader; water mirror; smoke train; 2D fluid; bicubic bloom; letterbox grade; depth of field.
Reading `HEAD` confirms those 8 and corrects the list with 4 additions and scope splits:

- **`K2_NOISE`** (`k2hash`, `k2noise`, `k2fbm`) is a standalone block shared word for word by both toys.
- **`K2: orbs`** (`makeOrbs`, `placeOrbs`, `orbList`) is present in both toys and was missing from the summary.
- **Volume noise bake** (`VOL_N`, `volRT`, `bake`) is present in `launch` only and already matches [volnoise.ts](../../shared/volnoise.ts) word for word.
- **Single-toy splits:** smoke train, 2D fluid, and depth of field exist only in `launch`; lit smoke puffs (`smokeMat`), lens flares (`makeFlares`), cloud deck (`CLOUD_GLSL`), and island snowfall exist only in `fireworks`. Letterbox bars (`uBox`) and chromatic fringe exist only in `launch`'s grade.

### Ten seconds (`launch`)

| Family | Functions and shader constants | Reads (globals, tune, pointer, time) | Writes |
|---|---|---|---|
| K2 noise | `K2_NOISE` (`k2hash`, `k2noise`, `k2fbm`) | Pure GLSL; pasted into `HEAD` | Returns scalar noise/fBm |
| K2 sky, stars, haze | `SKY`, `SUN_AZ`, `R_EARTH`, `shadowH`, `dawn`, `setDawn`, `K2_SKY` (`k2stars`, `wisps`, `flameGlow`, `k2sky`), `K2_HAZE` (`k2hazeAmount`, `k2hazeColor`, `k2haze`), sky dome mesh | `opts.dawn` (bar slider), `U` (`uSun`, `uDawn`, `uAir`, `uNight`, `uWisp`, `uFlame`, `uFlameC`, `uHaze`, `uHazeH`), `cameraPosition`, `rnd()` (load wisps); no pointer | Mutates `U` (`uSun`, `uDawn`, `uAmb`, `uGlowC`, `uShadowH`, `uAir`, `uNight`), `renderer.toneMappingExposure`; draws sky dome |
| Water mirror | `mirrorCam`, `mirrorRT`, `texM`, `bias`, `renderMirror`, `ground` (`ShaderMaterial`), `MAP_GLSL` (`wet`), `CH`, `POOL` | `camera`, `scene`, `renderer`, `MIRROR` layer, `U` (`uTime`, `uAmb`, `uGlowC`, `uShore`), `HEAD` | Renders `MIRROR` layer to `mirrorRT`; writes `texM`; draws water/mud ground plane |
| K6 sparks | `CAP` (8000), `G`, `RAMPS` (3), `EMBER`, `starMat`, `writeStar`, `commitStars`, `stars` (`InstancedMesh`) | `U.uTime`, `simT`, `reduced()` (`uSteady`), `cameraPosition`, `MIRROR` layer; written by `flight` ignition/staging | Uploads `aA`, `aBs`, `aC`, `aD` instance attributes; draws streak quads into scene and `MIRROR` layer |
| Rocket & flame | Imported `makeRocket`, `makeFlame` ([rocket.js](../../shared/rocket.js)), `LIGHT`, `ROCKETS`, `FU`, `flame`, `KINDS`, `lensReach`, `rocketAt`, `launch`, `stageSep`, `separate`, `flyTo` | `opts.kind`, `PAD`, `simT`, `camera`, `U` | Updates rocket transforms, `FU`, `U.uFlame`, `U.uFlameC`, `bodyU`; toggles `ROCKETS` visibility |
| Volume noise bake | `VOL_N` (96), `volRT`, `bake` (`h3`, `worley`, `grad`, `perlin`) | `renderer`; runs once at load | Bakes 96 cubed `WebGL3DRenderTarget` (`volRT.texture`) |
| Smoke train | `PU`, `TU`, `TRAIN_N` (40), `TRAIN_GEO`, `TRAIN_VS`, `TRAIN_FS` (`dens`, `hg`), `train`, `trainR`, `trainU`, `trainSample`, `placeTrain`, `trainOff` | `volRT.texture`, `U` (`uSun`, `uAmb`, `uShadowH`, `uFlame`, `uFlameC`, `uNight`), `PU` (`uShear` from `reduced()`, `uScale`), `flight`, `simT`, `rung`, `camera` | Updates per-segment uniforms (`uA`, `uB`, `uRad`, `uAge`, `uNA`, `uNB`, `uRc`, `uU`) and visibility on 40 cylinder slabs |
| 2D fluid | `fluidScene`, `fluidCam`, `fluidQuad`, `makeFluid`, `gFluid` (512 x 160), `fMat`, `FQ_VS`, `advectMat`, `forceMat`, `divMat`, `jacobiMat`, `gradMat`, `injectMat`, `clearMat`, `fluidPass`, `fluidReset`, `fluidStep`, `makeSlab`, `groundCloud`, `updateGround` | `renderer`, `flight`, `simT`, `dt`, `PU.uScale`, `U` (`uTime`, `uAmb`, `uFlame`, `uFlameC`, `uShore`) | Steps 7 `RGBA16F` targets (`velA/B`, `denA/B`, `prsA/B`, `divT`); updates `groundCloud` (`tDen`, position, visibility) |
| K2 orbs + flare streak | `ORB_N` (4), `makeOrbs`, `placeOrbs`, `orbList`, imported `FLARE` ([flare.js](../../shared/flare.js)) | `camera`, `size`, `flight`, `rp`, `U.uFlame`, `U.uFlameC`, `reduced()` | Updates `uOP`, `uOC`, `uOS`, `uN`, `uAsp` on `orbPass`; screens orbs and `flStreak` over frame |
| Bicubic bloom | `makeBloom` (`bsw`, `bic`), `POST.bloom` | `quality()`, `rung`, `UnrealBloomPass` | Patches blur `gaussianCoefficients` and composite upsample; overrides `bloom.setSize` |
| Letterbox grade | `makeGrade`, `POST`, `setBox` | `ui.setting('letterbox')` (`uBox`), `size` (`uRes`), `drawN` (`uSeed`) | Applies chromatic fringe, split tone, vignette, moving grain, 2.39:1 letterbox bars |
| Depth of field | `makeDof` (patches `BokehShader`), `dofTaps`, `makeSceneRT`, `sceneRT`, `autofocus`, `setLens` | `camera`, `PAD`, `flight`, `rp`, `ui.setting('shape' | 'aperture' | 'focus' | 'glow')`, `quality()`, `rung`, `reduced()`, `dt` | Rebuilds MSAA `sceneRT` with `DepthTexture`; updates `focalDepth`, `uK`, `uCapPx`, `pentagon`, `RINGS`, `SAMPLES`; writes composer input |

### Fireworks (`fireworks`)

| Family | Functions and shader constants | Reads (globals, tune, pointer, time) | Writes |
|---|---|---|---|
| K2 noise | `K2_NOISE` (`k2hash`, `k2noise`, `k2fbm`) | Pure GLSL; pasted into `HEAD` | Returns scalar noise/fBm |
| K2 sky, stars, haze, clouds | `K2_SKY` (`domeAt`, `moonSky`, `k2stars`, `k2sky`), `K2_HAZE` (`k2hazeAmount`, `k2hazeColor`, `k2haze`), `LIGHTS_GLSL`, `CLOUD_GLSL` (`cloudVeil`, `cloudGlow`), `CLOUD_SIGMA`, `CLOUD_F`, `chash`, `cnoise`, `cloudD`, `cloudT`, `CU`, `SHEETS`, `WX_CLOUDY`, `applyCover`, `strike`, `boltI`, `weatherTick` | `SCENE` (`bay`/`island`/`city`), `U` (`uL`, `uLC`, `uLN`, `uCool`, `uHaze`, `uHazeH`, `uTime`, `uCloud`, `uCloudO`, `uTear`, `uTP`, `uEye`, `uDome`, `uDomeC`, `uMoon`), `FX` (`cloudCover`, `cloudBase`, `cloudDepth`, `cloudGlow`, `ambient`, `haze`, `bolt`, `boltRate`), `opts.sky`, `simT`, `reduced()` | Mutates `U` (`uCloud`, `uCloudO`, `uCool`, `uHaze`, `uTear`, `uTP`, `uEye`) and `snowAmt`; draws sky dome and 4 cloud sheets |
| Water mirror | `mirrorCam`, `mirrorRT`, `texM`, `bias`, `renderMirror`, `water` (`ShaderMaterial`) | `camera`, `scene`, `renderer`, `LIGHT` layer, `U` (`uTime`, `uL`, `uLC`, `uLN`, `uMoon`), `opts.water` (`uRipple`), `HEAD` | Renders `LIGHT` layer to `mirrorRT`; writes `texM`; draws bay/glitter water plane |
| K6 sparks & shells | `CAP` (48000), `G`, `RAMPS` (9), `EMBER`, `starMat`, `writeStar`, `commitStars`, `posAt`, `velAt`, `climb`, `SHELLS`, `SHELL_LIST`, `MIX`, `sphereDir`, `basis`, `sphere`, `figure`, `ring`, `burstPoint`, `fire`, `launch`, `startTear`, `meteors`, `buildShow`, `showTick` | `U.uTime`, `U.uCloud`, `U.uCloudO`, `simT`, `reduced()` (`uSteady`), `opts.shell`, `opts.dist`, pointer (`press.ndc`, hold duration -> `cal` / overcharge `>= 6 s`), keyboard (`Space`, arrows) | Uploads `aA`, `aB`, `aC`, `aD` attributes; appends `lights` (`addLight`) and smoke puffs; draws streak quads into scene and `LIGHT` layer |
| Lit smoke puffs | `SCAP` (640), `WIND`, `SU`, `smokeGeo`, `smokeMat`, `writePuff`, `commitSmoke`, `smokeBurst`, `smokeTrail` | `U` (`uTime`, `uCool`, `uL`, `uLC`, `uLN`, `uCloud`, `uCloudO`), `opts.smoke` (`uSmokeK`), `reduced()` (`uDrift`), `HEAD` | Uploads `sA`, `sB`, `sC` attributes; draws premultiplied billboard puffs |
| K2 orbs | `ORB_N` (24), `makeOrbs`, `placeOrbs`, `orbList` | `camera`, `size`, `live` burst lights, `FX.orbs`, `reduced()` | Updates `uOP`, `uOC`, `uN`, `uAsp` on `orbPass`; screens soft bokeh orbs |
| Lens flares | `FL_N` (3), `makeFlares`, `placeFlares` | `camera`, `size`, `live` burst lights, `FX` (`flare`, `flareLength`, `flareThin`, `flareWarmth`, `ghosts`, `ghostSpread`), `reduced()` | Updates `uFP`, `uFC`, `uN`, `uAsp`, `uSt`, `uGh` on `flarePass`; adds warm horizontal streaks and 3 ghosts before bloom |
| Bicubic bloom | `makeBloom` (`bsw`, `bic`), `POST.bloom` | `quality()`, `rung`, `FX` (`bloom`, `bloomRadius`, `bloomThreshold`, `bloomScale`), `UnrealBloomPass` | Patches blur `gaussianCoefficients` and composite upsample; overrides `bloom.setSize` |
| Grade | `makeGrade`, `POST` | `size` (`uRes`), `FX` (`vignette`, `grain`, `lift`) | Applies black lift, vignette, static integer-hash grain |

## 2. What the two toys share

| Family | Launch vs Fireworks | Details |
|---|---|---|
| K2 noise (`K2_NOISE`) | **Word for word** | 13 of 14 lines match; only the source comment differs |
| K2 bloom (`makeBloom`) | **Word for word** | 36 of 37 lines match; Fireworks adds `* FX.bloomScale` inside `bloom.setSize` |
| Water mirror setup (`renderMirror`, `mirrorCam`, `mirrorRT`, `texM`, `bias`, vertex shader) | **Word for word** | Identical camera flip, projection bias, and render target pass; layer constant name is `MIRROR` vs `LIGHT` |
| K2 haze (`K2_HAZE`) | **Near copy** | `k2hazeAmount` and `k2haze` are word for word; only `k2hazeColor` differs (low dawn sky vs burst glow + city dome) |
| K2 orbs (`makeOrbs`, `placeOrbs`) | **Near copy** | 52 of 62 lines match; Launch sets `ORB_N = 4` and adds `FLARE` `flStreak` via `uOS`; Fireworks sets `ORB_N = 24` with no inline streak |
| K6 burst particles (`starMat`, `writeStar`, `commitStars`) | **Near copy** | 124 of 177 lines match; Launch uses `CAP = 8000`, 3 ramps, no `CLOUD_GLSL` veil, no fish `wig()`; Fireworks uses `CAP = 48000`, 9 ramps, `CLOUD_GLSL` veil, fish/willow/comet/glitter kinds, and trajectory helpers (`posAt`, `velAt`, `climb`) |
| K2 grade (`makeGrade`) | **Near copy** | Base tint, `h(p)` integer hash, and vignette match; Launch adds chromatic fringe, split tone, `uSeed` moving grain, and `uBox` 2.39:1 letterbox bars |
| K2 sky (`K2_SKY`) | **Different** | Only `k2stars` is word for word; Launch adds dawn gradient, Earth shadow, `wisps`, `flameGlow`; Fireworks adds `domeAt`, `moonSky`, `uTear`, and `CLOUD_GLSL` deck |
| Water surface shader (`ground` vs `water`) | **Different** | Launch draws marsh channels/pools/mud with 9-tap vertical blur; Fireworks draws swell/chop/screen-space wave rows, 7-tap blur, and burst/moon glitter columns |
| Smoke (`TRAIN_FS` vs `smokeMat`) | **Different** | Launch raymarches 40 cylinder slabs against a 96 cubed 3D noise texture; Fireworks draws 640 instanced billboard puffs |
| Volume noise, 2D fluid, DoF | **Launch only** | Absent from Fireworks |
| Lens flares (`makeFlares`), cloud deck, snowfall | **Fireworks only** | Launch imports `FLARE` from [flare.js](../../shared/flare.js) inside `makeOrbs` and has no cloud deck or snow |

## 3. Match to existing and planned shared modules

| Family | Shared module | Status | What each toy needs before adoption |
|---|---|---|---|
| Volume noise bake (`launch`) | [volnoise.ts](../../shared/volnoise.ts) (`volTex`) | Exists | Drop-in word for word. Replace `VOL_N` / `volRT` / `bake` with `volTex(THREE, renderer, 96)`. |
| K2 noise, stars, haze (both) | [sky.js](../../shared/sky.js) (`skH`, `skN`, `skFbm`, `skStars`, `skHaze`) | Exists | Replace `K2_NOISE`, `k2stars`, `k2hazeAmount` with `SKY` calls passing `cameraPosition, P, uHaze, uHazeH`. Keep each toy's own `k2sky` body and `k2hazeColor`. Do not swap to [noise.js](../../shared/noise.js) (`0.1031` hash changes noise output). |
| Rocket & flame (`launch`) | [rocket.js](../../shared/rocket.js) (`makeRocket`, `makeFlame`) | Already adopted | Keep import; move call sites into `launch/src/rocket/flight.ts`. |
| Lens flares (`fireworks`) | [flare.js](../../shared/flare.js) (`FLARE`: `flWarm`, `flLine`, `flGhosts`) | Exists (`launch` already imports it) | Replace inline `warm()`, `line`, and 3-ghost math in `makeFlares` with `flWarm`, `flLine`, and `flGhosts(vUv, p, uAsp, 1.0, uGh.y, 0.0)`. Pass `camera`, `size`, `live`, and `FX` into `placeFlares`. |
| Grade (`fireworks`) | [grade.js](../../shared/grade.js) (`gradePass`) | Exists | Direct word-for-word match when `uSeed` stays `0` (`noise: 'int'`). Wire `FX.vignette`, `FX.grain`, `FX.lift` to `grade.uniforms`. |
| Letterbox grade (`launch`) | [grade.js](../../shared/grade.js) (`GRADE`) and [three-post.ts](../../shared/three-post.ts) (`filmGrade`) | Exists in part | Launch uses `filmGrade`'s split tone and shadow-weighted moving grain without `uCon`/`uSat`/`uBri`/matte floor, plus chromatic fringe and `uBox` letterbox. Either add optional `fringe` and `letterbox` flags to `shared/three-post.ts` or compose `gdHash`/`gdVignette` locally. |
| Bicubic bloom (both) | [three-post.ts](../../shared/three-post.ts) (`bloomPass`) + [shared-modules.md](shared-modules.md) Phase 2 | Exists in part | `three-post.ts` hardcodes `smoothWidth = 5.0`, lens dirt (`uDirtK = 1.6`), halation tints, and phone `< 640` sizing. Add optional `{ smoothWidth, dirt, halation, scale }` options to `bloomPass` so Launch and Fireworks match with 0-pixel diff. |
| Water mirror setup (both) | Planned: planar mirror helper in `shared/three-kit.ts` or `shared/mirror.ts` ([shared-modules.md](shared-modules.md) Phase 1) | Planned / new | Extract `createPlanarMirror(THREE, { layer })` taking `(renderer, scene, camera)`. Keep each toy's water surface fragment shader local ([water.js](../../shared/water.js) uses different wave/glitter optics and would change look). |
| K6 burst particles (both) | Planned: `shared/sparks.ts` ([shared-kit.md](shared-kit.md) item 3) | Planned | Parameterize `cap`, `ramps`, optional `cloudVeil` GLSL hook, optional fish `wig()`, and `layers`. Pass `uTime` and `uSteady` uniforms instead of reading globals `U` and `reduced()`. |
| K2 orbs (both) | Planned: `orbPass` in `shared/three-post.ts` or `shared/orbs.ts` | New | Parameterize `maxOrbs` (4 vs 24) and optional `streak` (`FLARE`). Pass `camera`, `size`, and orb list to `placeOrbs` instead of reading globals `camera`, `size`, `live`. |
| Smoke train (`launch`) & puffs (`fireworks`) | [smoke.js](../../shared/smoke.js) (`smPhase`) | Partial match | `TRAIN_FS` can replace `hg()` with `smPhase()` (0-pixel diff). Its two-lobe phase (`0.72`, `-0.2`) and `exp(-tl) * 0.8 + exp(-tl * 0.18) * 0.2` differ from `SM_FIRE`; keep raymarch and Fireworks puffs toy-owned unless Railgun's smoke train lifts together. |
| 2D fluid (`launch`) | Planned: `shared/fluid2d.ts` ([fluid2d.md](fluid2d.md), `createFluid2DThree`) | Planned | Decouple `forceMat` and `injectMat` hooks from globals, pass `renderer` into `fluidStep`, and add `dispose()`. Adopt after `shared/fluid2d.ts` lands and is proved on Oil slick / Flare stack. |
| Depth of field (`launch`) | [three-post.ts](../../shared/three-post.ts) (`dofPass`), [bokeh.js](../../shared/bokeh.js) | Different optics | Launch patches `BokehShader2` for near-only dioptre blur with 8 depth probes and pentagon blades. Keep local in `launch/src/post/dof.ts` unless Tom approves replacing it with `dofPass`. |
| Audio samples (both) | Planned: `shared/samples.js` ([shared-modules.md](shared-modules.md) Phase 5) | Planned | Isolate `loadThrust` (`launch`) and `loadSfx` (`fireworks`) inside `sound/` so `createSampleBank` drops in later. |

## 4. Target `src/` layout after the split

Folders follow [observatory/src](../../observatory/src) and [railgun/src](../../railgun/src) (split by part, shared mutable values on `state.ts`, `qa.ts` for test hooks, `.glsl` chunks with `glsl.d.ts`).
Every FX module takes its renderer, uniform handles, and inputs as arguments and imports no `state.ts`, `tune.ts`, or `setup.ts`.

### `launch/src/`

```text
launch/src/
  main.ts            boot and wiring
  setup.ts           stage, renderer, scene, camera, intro, storage
  state.ts           shared mutable state (flight, simT, rung, size, look, zoomed)
  loop.ts            frame, resize, draw, tick, wake, watch, sleep
  input.ts           pointer look/tap, Space key, visibility, quality, reduced
  qa.ts              window.__qa hooks (dawn, simT, draws, light, birds, flightT, jump)
  glsl.d.ts          module declaration for *.glsl
  README.md          file map
  sky/
    dawn.ts          SKY, SUN_AZ, R_EARTH, shadowH, dawn (pure inputs -> uniform values)
    sky.ts           K2_NOISE, K2_SKY, K2_HAZE, sky dome builder
  world/
    marsh.ts         CH, POOL, wet, MAP_GLSL, ground mesh
    mirror.ts        createPlanarMirror(THREE, { layer }) -> { rt, texM, render(r, s, cam), resize, dispose }
    reeds.ts         REED_GLSL, reedGeometry, plantReeds, plantFar, buildBanks
    landscape.ts     buildShore, buildMesas, placeGantry, mistMat
    birds.ts         C_SOUND front, seedBirds, flyBirds, uploadBirds
  rocket/
    trajectory.ts    KINDS, lensReach, rocketAt, altKm
    flight.ts        ROCKETS, flame, launch, stageSep, separate, flyTo, endFlight
  fx/
    volnoise.ts      96 cubed billow bake (argument: renderer; adopts shared/volnoise.ts at lift)
    train.ts         TRAIN_VS, TRAIN_FS, trainR, trainU, trainSample, placeTrain, trainOff
    fluid.ts         makeFluid, fluidStep, makeSlab, updateGround (arguments: renderer, dt, params)
    sparks.ts        createSparks(THREE, { cap, ramps, uniforms, layers }) -> { mesh, write, commit }
  post/
    bloom.ts         createBloom(THREE, UnrealBloomPass, opts) -> pass (no global rung/quality read)
    orbs.ts          createOrbs(THREE, ShaderPass, { max, streak }) -> { pass, place(list, cam, size) }
    dof.ts           createDof(THREE, ShaderPass, BokehShader, camera) + sceneRT, dofTaps, autofocus
    grade.ts         createGrade(THREE, ShaderPass, opts) (fringe, split tone, vignette, grain, uBox)
    chain.ts         composer assembly and resize
  view/
    camera.ts        easeLook, aimFollow, snapZoom
  sound/
    sound.ts         loadThrust, marsh, chirp, soundBed, wings, roar, thud, stopAll
  ui/
    bar.ts           initPage bar spec, showCue, hideCue
```

### `fireworks/src/`

```text
fireworks/src/
  main.ts            boot and wiring
  setup.ts           stage, renderer, scene, camera, intro, SCENE selection, storage
  state.ts           shared mutable state (simT, rung, size, live lights, press, tear, show)
  tune.ts            FX_ROWS, FX_DEF, FX dev knobs
  loop.ts            frame, resize, draw, tick, wake, watch, sleep
  input.ts           pointer charge/drag/overcharge, Space/arrows, visibility, quality, reduced
  qa.ts              QA hooks if added
  glsl.d.ts          module declaration for *.glsl
  README.md          file map
  sky/
    sky.ts           K2_NOISE, LIGHTS_GLSL, K2_SKY, K2_HAZE, sky dome builder
    clouds.ts        CLOUD_GLSL, cloudD, cloudT, SHEETS, cloud deck meshes
    weather.ts       WX_CLOUDY, applyCover, strike, boltI, weatherTick
    snow.ts          island snowfall particle system
  world/
    mirror.ts        createPlanarMirror(THREE, { layer }) -> { rt, texM, render(r, s, cam), resize, dispose }
    water.ts         bay/glitter water surface mesh
    land.ts          bayH, cityH, islandH, gridGeometry, landGeometry, heightTexture
    festival.ts      FIRE_GLSL, campfires, dot lights, SHIPS, crowdMat, crowdTick, brownTick
    barges.ts        BARGE_X, bargeMat, isleMat, bargeBase
  fx/
    sparks.ts        createSparks(THREE, { cap, ramps, uniforms, cloudGlsl, layers }) + posAt, velAt, climb
    smoke.ts         createSmokePuffs(THREE, { cap, uniforms }) -> { mesh, burst, trail, commit }
    lights.ts        burst lights array, addLight, updateLights
  shells/
    patterns.ts      SHELLS, SHELL_LIST, MIX, sphereDir, basis, sphere, figure, ring, COMETS
    fire.ts          burstPoint, fire, launch
    tear.ts          overcharge, startTear, meteors, tearTick
    show.ts          buildShow, showtime, showTick
    feel.ts          chargeStart, chargeTick, chargeEnd, kickTick
    bill.ts          PRICE, bill formatter
  post/
    bloom.ts         createBloom(THREE, UnrealBloomPass, opts)
    orbs.ts          createOrbs(THREE, ShaderPass, { max }) -> { pass, place(list, cam, size) }
    flares.ts        createFlares(THREE, ShaderPass, { max }) -> { pass, place(live, cam, size, fx) }
    grade.ts         createGrade(THREE, ShaderPass, opts)
    chain.ts         composer assembly, MSAA rt, resize
  sound/
    sound.ts         loadZz, zz, loadSfx, smp, bus, lift, boom, crackle, sizzle, soundShell, soundBed, tear/cake/impact
  ui/
    bar.ts           initPage bar spec, DRAW, shellIcon, devPanel, applyFX
```

## 5. Lift order and same-frame proof

Follow [ts-shared-fx.md](ts-shared-fx.md) section 5: complete each toy's TypeScript port and split commits first, then lift one family per bean after Tom's yes.

### Ordered lift queue

| Order | Family | Target in `shared/` | Adopters | Why this order |
|---|---|---|---|---|
| 0 (adopt existing) | Volume noise (`launch`), grade & flares (`fireworks`), K2 noise/stars/haze (both) | [volnoise.ts](../../shared/volnoise.ts), [grade.js](../../shared/grade.js), [flare.js](../../shared/flare.js), [sky.js](../../shared/sky.js) | `launch`, `fireworks` | Zero new `shared/` code; word-for-word math already proved in `shared/` |
| 1 (first new lift) | Bicubic bloom options | [three-post.ts](../../shared/three-post.ts) (`bloomPass`) | `launch`, `fireworks` (then 43 other `UnrealBloomPass` toys) | Word-for-word across both toys except one `bloomScale` factor; extends an existing strict TypeScript module ([shared-modules.md](shared-modules.md) Phase 2) with immediate multi-toy payoff |
| 2 | Planar water mirror | `shared/three-kit.ts` or `shared/mirror.ts` | `launch`, `fireworks` | Word-for-word `renderMirror()` in both toys; tiny helper, zero shader math risk |
| 3 | K6 burst particles | `shared/sparks.ts` ([shared-kit.md](shared-kit.md) item 3) | `fireworks`, `launch` | 124 of 177 lines shared; high line-count reduction once parameterized |
| 4 | K2 orbs | `shared/three-post.ts` (`orbPass`) or `shared/orbs.ts` | `launch`, `fireworks` | 52 of 62 lines shared; small ShaderPass wrapper |
| 5 | Letterbox & fringe grade | [three-post.ts](../../shared/three-post.ts) (`filmGrade`) or [grade.js](../../shared/grade.js) | `launch` | Optional `fringe` and `letterbox` flags without altering Observatory's defaults |
| 6 | 2D fluid | `shared/fluid2d.ts` ([fluid2d.md](fluid2d.md)) | `launch` | Waits for `shared/fluid2d.ts` to land and prove on Oil slick / Flare stack |

Keep toy-owned after the split: `launch` smoke train (`train.ts`), `fireworks` smoke puffs (`smoke.ts`), and `launch` near-only `BokehShader2` DoF (`dof.ts`).

### Same-frame proof for lift 1 (`shared/three-post.ts` bicubic bloom)

Policy: [code-health.md](../code-health.md) decision 12 (`<= 1/255` on a few pixels counts as the same frame). Run the pre-lift build against itself first to confirm 0-pixel determinism before comparing old against new.

| Toy | Fixed setup | Deterministic captures | What to compare | Pass bar |
|---|---|---|---|---|
| Ten seconds (`launch`) | `1280 x 720`, DPR `1`, `quality = standard`, `reduced = true`, `window.__qa.dawn(0.4)`, `letterbox = false`, `uGrain = 0` (or fixed `uSeed = 0`), Medium rocket | 1. Pre-launch idle frame. 2. Launch and `window.__qa.jump(8)` (peak flame, ground cloud, bloom + orb streak). 3. `window.__qa.jump(42)` (high plume, stars, bloom). 4. Repeat capture 2 at `quality = high` and `rung = 2` (verifies `bloom.setSize` scale) | RGBA8 canvas SHA-256 hash and per-pixel max channel delta (plus `volRT` slice readback hash when adopting `volTex`) | Old vs old: `0` px differ. Old vs new: `0` px differ (identical `bsw`/`bic` and `sigma = r / 2.5` weights), or `<= 1/255` on a few pixels |
| Fireworks (`fireworks`) | `1280 x 720`, DPR `1`, `quality = standard`, `reduced = true`, `?scene=bay` (and `?scene=island` for moon glow), seeded `Math.random`, `FX.grain = 0`, `opts.sky = clear` | 1. Fixed `fire(pos, t0, 'peony', 1.5, 'gold')` at `t0 + 0.35 s` (peak bloom, flares, orbs, water mirror). 2. Same burst at `t0 + 1.2 s` (trails and smoke). 3. Repeat capture 1 with `FX.bloomScale = 0.5` and `rung = 2` | RGBA8 canvas SHA-256 hash and per-pixel max channel delta | Old vs old: `0` px differ. Old vs new: `0` px differ, or `<= 1/255` on a few pixels |
