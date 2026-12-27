# S 4417 b: what ChatGPT changed in the cloud march and the frame

Status: analysis, 27 December 2026 (stimming-tav6). No code changed.

ChatGPT made the upper void cheaper with four moves: fewer rays on large screens, fewer steps and reads in empty gas, a smaller far bake, and funnel cards that ship as a file.
In its own test at -18 km, a dive frame fell from 36.8 to 20.4 ms and the frames after a stop fell from 79.4 to 25.7 ms.
It made the lower layers look better with new marched shapes, but those cost more, and the Veil is now the slowest view measured.
Claude had already built the half-size march, the history, the far bake and the cards, and Claude's review of 29 November had already named most of the savings; ChatGPT built them.
No test compares Claude's last build with today's build, so the records do not prove that the whole dive is faster now.

## Summary

| Rank | Change | Commit | Kind | Number |
|---|---|---|---|---|
| 1 | Ray cap, wall skip, longer clear steps, smaller cube, shipped cards | `8f118a23e` | Cheaper | Dive 36.8 to 20.4 ms; rebuild 79.4 to 25.7 ms |
| 2 | Empty gas skips the fine noise | `3db661d14` | Cheaper | 29.0 to 22.8 ms at -32 km |
| 3 | Clipped, smaller cards with no GL read-back | `355d775e7` | Faster start | Card setup 8.41 to 1.26 s and 36.55 to 2.05 s |
| 4 | History follows a turn of the head | `4c9c3eb8b` | Picture | None recorded |
| 5 | Baked ammonia, passage and shelves | `e3797e7ad`, `e81021eaf`, `d5d000317` | Picture, and cheap light | After only: 16.3 ms at -126 km |
| 6 | Marched Veil, Nave and Indigo | `fa6c18525` | Picture, costs more | After only: 65.4 ms at -150 km |
| 7 | Steps that shorten near the cyclone's skin | `a3c20ebbc` | Picture, costs more | None recorded |
| 8 | Half-height bake strips | `240406181` | Smoother, not cheaper | After only: 25.9 to 26.5 ms |
| - | Move to WebGPU, then to Three.js | `ffdd08145`, `a2e5fcf6e` | Base for shared modules | No speed gain |

Every number here is ChatGPT's own, from its beans. The beans do not name the machine, and short samples vary with load.

## Who wrote what

- Claude's gasgiant commits carry the trailer without a gap from 28 November. The exceptions are five site-wide commits of 30 November and two merges of 23 December.
- From 20 December 05:11 to 22 December 16:52 no gasgiant commit has it. From 22 December 18:13 every Claude commit has it again. All commits in the summary fall in that window: ChatGPT, high certainty.
- Two beans support this. `stimming-1hrt` quotes Tom: "check Claude's funnel spikes in git before working on them". `stimming-xznd` has a section "Claude handoff: start here".
- Twelve commits of 24 November lack the trailer. They hold the history, the sub-pixel shift and the far bake (`91e22142e`, `93b0df85f`, `c9084b7ca`). They are most likely Claude's: `stimming-1hrt` treats one of that group (`c81e4b54d`) as Claude's, and the style matches the commits around them.
- The seven commits of 26 December have no trailer, and four of them name Astra. They change the planet map and the eye's width. In the march they change only two width terms and one shade term (`clouds.ts:1058`, `:1122`, `:1517`). They change no step count, bake or budget.

## What Claude had already built

| Part | State before 20 December |
|---|---|
| March size | Half of the canvas; 0.35 in a dive (`8fa577069`). Bean `stimming-1cs5`, Claude, M3 Pro, WebGL2: 23.0 to 14.8 ms at -20 km |
| Steps | 150 or 190, plus 30% in a void; 96 on the lowest rung |
| Step shape | Steps grow with distance; clear gas takes 1.6 times the step; the first hit steps back and refines |
| History | 15% new each frame, 8 sub-pixel shifts, no reprojection |
| Far bake | Past 25 km, two cube pairs, 1,280 a face, 3 passes, rolling, 2 strips a frame |
| Zones | Four march programs, so each one holds only its own layers |
| Funnels | Baked walls, marched near and cards far, baked in the browser on the first approach |

`render-assessment.md` (Claude, 29 November) listed the next levers. ChatGPT's work matches them closely. The beans do not say that it read the list.

| Lever in Claude's list | Built by ChatGPT |
|---|---|
| G1 Cheap empty steps | `355d775e7`, `3db661d14`, in the upper void only |
| G2 March on a pixel budget | `8f118a23e`, as a fixed cap; it does not follow the frame time |
| G4 Skip dead passes | Map: `edc46921c`, `8f118a23e`. Defocus: `afcd4e7ac`. Bloom still runs |
| G5 Reproject a turn | `4c9c3eb8b` |
| G7 Smaller far cubes | `8f118a23e` |

## Cheaper: the changes in detail

### 1. The bundle of `8f118a23e`

Bean `stimming-cvg7`, measured by ChatGPT, WebGPU, 1,968 x 1,368 with the cabin, -18 km. The bean times the bundle, not its parts.

| ms a frame | Before | After | WebGL2, after |
|---|---|---|---|
| Dive | 36.8 | 20.4 | 13.8 |
| First 48 frames of a rebuild | 79.4 | 25.7 | 16.9 |
| Still, bake rolling | 33.5 | 18.9 | 14.8 |
| Still, no roll | 21.4 | 11.4 | 8.6 |

The parts, from my reading of the code:

- **A cap on rays.** The march was half the canvas at any size. It now holds at most 360,000 rays (`dive.ts:535`). At the tested size, if that is the canvas, half size is 673,056 rays, so the cap removes 47%. That is probably the largest part of the gain. Under 1.44 MP it saves nothing. It costs sharpness on large screens. Claude later raised it to 720,000 for High (`0d342dab5`).
- **Skip rays behind the wall.** A ray that cannot pass the port, plus 5 cm for wet glass and bloom, returns at once (`clouds.ts:1684`). The picture loses nothing if the margin holds.
- **Longer steps in clear gas.** Where the density is nil, from -8 km down to 9 km over the floor, a short step grows by up to 1.8 times, to 2.2 km (`clouds.ts:1868`). By my calculation a level clear ray to 1,600 km falls from 129 to 109 steps.
- **A smaller far cube.** 896 a face and 2 passes, not 1,280 and 3 (`dive.ts:168`, `:468`). By my calculation a cube takes 9.6 million rays, not 29.5 million, and two pairs take 92 MiB, not 188. The far view is softer.
- **One strip a frame.** 100,352 rays, not 409,600 in a first build or 204,800 in a roll. The dive-size march also stays until the first cube is ready (`dive.ts:1118`). This removes the hitch after a stop.
- **Cards as a file.** `funnels.bin` is 1.39 MiB and holds all 36 frames (`twisters.js:774`). The browser no longer bakes them. The cost is a download and a file to regenerate when the card changes.
- **A slower map.** Below -4 km the weather map renews four times a second, not 30 (`dive.ts:1121`).

### 2. Empty gas skips the fine noise (`3db661d14`)

Old: each sample read the map and four noise lookups before it knew that no cloud was near.
New: `dens()` first tests a tower with the widest rim that the noise can give. If that is empty, and no ceiling, sag or rain is near, it returns 0 (`clouds.ts:1022`):

`float bound = tower(p,h,BROWN_TOP,2.0,3.1,1.15,48.0,0.5,height);`

The shadow taps leave even earlier. The picture stays the same if the bound is right. The cost is a second copy of the shape's limits to maintain.
Bean `stimming-4i1b`, ChatGPT, WebGPU, 1,260 x 959: 29.5 to 26.3 ms at -18 km, 29.0 to 22.8 at -32, 27.8 to 23.8 at -45.
`355d775e7` did the same on a smaller scale: the ceiling sag and the break test run only where they can matter (`clouds.ts:1329`, `:1341`). No march number exists for it.

### 3. The cards bake faster (`355d775e7`)

Old: 1,024 pixels wide, up to 400 steps through empty space, four bands a frame with a blocking `readPixels`, then BC5 packing.
New: 512 wide, each ray clips to the funnel's outer cylinder (`twisters.js:627`), and nothing reads back.
Bean `stimming-fez6`, ChatGPT: 8.41 to 1.26 s, and 36.55 s plus 3.78 s of packing to 2.05 s. The order suggests WebGPU, then WebGL2. The cards hold a quarter of the pixels and take 16.1 MiB.

### 4. Smaller items

- `240406181` halves the strip in the first cavity, 56 rows not 112 (`dive.ts:1373`). The total work stays the same and the first cube takes 192 frames, not 96. Bean `stimming-zkbi` gives 20.8 ms without a strip and 25.9 to 26.5 with one, and no time from before.
- `afcd4e7ac` skips the defocus pass when the pane has no fog (`gpu.ts:217`), and stops the slow-frame watch from reading a planned 30 fps wait as load (`dive.ts:1659`). The second one fixed a false loss of detail. Its bean gives no firm timing.
- From `edc46921c`, a view of the globe alone returns before the march (`gpu.ts:177`). Orbit now takes 1.3 to 1.8 ms (bean `stimming-crma`, Claude). It took 7 to 12 ms in November, but that was a different picture.

## Better picture

- **The history follows a turn** (`4c9c3eb8b`, `post.ts:19`). Old: the same pixel of the last frame, so a turn needed almost all new samples. New: each ray finds its place in the last view, and a turn adds a tenth as much new march. This corrects rotation only, not the fall.
- **Baked banks** (`ammonia.ts:59`, `shelves.ts:76`, `clouds.ts:335`). A small volume near the capsule holds density, rim and two light terms. Moving noise frays its edge. Where the bank is full, the sample skips `dens()` and its four shadow taps (`clouds.ts:1837`, `:1884`). So it looks better and can cost less. It takes 8.86 and 9.38 MiB. Bean `stimming-kwes`: 16.3 ms at -126 km, 1,280 x 800, WebGPU. Bean `stimming-2d1f` reuses the first volume on the funnel floor with no new texture.
- **Veil, Nave and Indigo** (`fa6c18525`, `clouds.ts:1217`, `:1381`, `:1402`). Old: a thin gauze band, plain towers and a flat deck. New: torn folds, rising plumes and a turning downdraft, all in one density for view and shadow. It adds reads and gives no saving. Bean `stimming-yaul` has no timing.
- **The cyclone** (`a3c20ebbc`, `clouds.ts:1853`). Each shape reports the space to its skin, `pitClearance`. The step is `min(ds, 0.38 + 0.0013 t + 0.39 free)` plus a far term. It only shortens steps, and the least step count rose from 186 to 292 (`clouds.ts:1782`). So it costs more. Tom's check of the wobble is still open (`stimming-7ysr`).
- **Columns inside the gas** (`5b27fb070`, `clouds.ts:714`, `:1798`). Old: cards laid over the finished march. New: the ray meets the card at its true depth, so gas covers it. These are cards, not marched columns, in spite of the commit title.
- **Mist fronts** (`befab6335`, `clouds.ts:620`). Three banks drive the march, the pane and the motion together. They cost more reads in clear gas, behind early exits.

## What did not help

- **WebGPU is not the speed-up.** Bean `stimming-z5ac`: it "did not consistently beat GL". In `stimming-fez6` and `stimming-cvg7`, WebGL2 has the lower time in every pair. The two timers differ, so treat this as a sign, not proof. `8c85a6767` still makes WebGPU the default: it gives the shared Three.js modules, not a faster march.
- **The Three.js port first made it slower.** `a2e5fcf6e` copied 76 vectors into each fragment. Bean `stimming-nryp`: 24.8 ms before, 34.3 after the port, 24.7 after the fix in `c3ce44029` (`three.ts:59`). The net gain is nil.
- **`115ee4122` was reverted** by `2a2c7d706`, committed one minute later. It moved the history with the storm and changed the jitter. Its frame difference fell by 43 to 55%, but Tom found the motion worse. The number did not measure what he sees.
- **`1193c26cf` was reverted** by `218a0fee6`. It fixed the grazing haze in the wrong zone.
- **The outer cyclones** of `2bd273623` left again in `5b27fb070`. That saving only removes ChatGPT's own addition.
- **Claude's own failed try:** a baked light volume saved 10 to 15% at most and the bake took it back (`stimming-1cs5`). ChatGPT's banks work because they are small, fixed in place and baked once.

## Is the whole dive faster?

Not proven. These are different builds, sizes, renderers and loads, so do not subtract them.

| Date | Who | Near -20 km, moving | Setup |
|---|---|---|---|
| 28 November | Claude | 14.8 ms | WebGL2, 1,512 x 1,128, M3 Pro |
| 20 December | ChatGPT | 20.4 ms | WebGPU, 1,968 x 1,368 |
| 21 December | ChatGPT | 26.3 ms, after the skip | WebGPU, 1,260 x 959 |
| 23 December | Claude | 28 ms, Standard | WebGPU, 1,440 x 900 at ratio 2, busy GPU |

ChatGPT also added wind wisps, a wet pane, light through the port and probe wakes between these rows. The likely story is that it saved time and then spent it on the picture.

## 1. Methods to use again in this toy

1. Test a safe bound before any noise read. Use it next in the Veil, Nave and Indigo; today it covers only the upper void.
2. Bake a small volume where the capsule passes, with its light. The Veil is the best candidate.
3. Cap the rays by count, not by share. Then let the cap follow the frame time, as Claude's G2 asked.
4. Spread a bake over more frames before you cut its quality.
5. Ship a bake as a file when its input never changes.
6. Time each part alone. The largest commit cannot say which of its seven parts paid.
7. Let Tom judge motion. A lower frame difference is not a steadier picture.

## 2. Methods for the other marched toys

Line numbers are from the code at HEAD. A change in `shared/` needs its own bean and Tom's yes.

| Method | Tornado alley | Railgun cloud pass | Volcano | `shared/clouddeck.ts` |
|---|---|---|---|---|
| Skip empty space | Yes: steps by distance, `funnel.ts:1014`; fewer layers, `main.ts:529` | Yes: `layer.glsl:36`, `:47`; `cellmarch.glsl:60` | Yes: `clouds.js:99`, `:192` | Part: early exits at `:81`, `:87`, but no longer step |
| Cap the rays | Part: 0.35 of the canvas, `main.ts:1716` | No: half size, `pass.ts:27`, `:211` | No: half size, `clouds.js:332` | No: a share, `:260`, `:357` |
| History | Yes, 35% new, `main.ts:2059`; the camera is fixed | No, a blur only, `pass.ts:148` | No, a blur only, `clouds.js:303` | Yes, follows a turn, `:229` |
| Far bake in strips | Yes, 24 strips, `main.ts:1878` | Ranges only, not clouds | No | Sky map and shadow map only |
| Baked cloud light | No: live taps, `main.ts:588` | No: 4 taps, `layer.glsl:59` | No: 2 taps, and 1 vent test a ray, `clouds.js:206`, `:213` | No: 4 taps, `:94` |

- **Tornado alley** has most of this already. Its commits of 26 and 27 December took the strip idea from this toy (bean `stimming-wudc`). The next step is a true ray cap at High.
- **Railgun** has the marched pass off by default (`setup.ts:121`). If it comes on, a history is the largest gap.
- **Volcano** has a `setRes()` that nothing calls (`clouds.js:367`). A ray cap can use it. A history would replace the blur.
- **`clouddeck.ts`** can return the distance to its dome on an early exit, so the march can take a longer step. Its march already stops when the picture settles (`:349`).
- **`shared/clouds.js`** has no march. Its shafts call the density 48 times a ray (`clouds.js:71`). A host must skip that call when `clShaftGate()` gives 0, because `clShaftLook()` tests the strength only after the work.

## 3. What is still slow

Ranked by work a pixel, from my reading. Standard marches up to 360,000 rays still and 176,400 moving. High marches up to 720,000, with 190 steps. One lit sample calls `dens()` five times: once, and four shadow taps (`clouds.ts:1531`).

1. **The Veil, about -140 to -162 km.** Up to 150 steps, and up to about 40 texture reads a lit sample. The gas is thin and almost everywhere, so few samples are empty, rays rarely fill up, and no bound helps. Bean `stimming-1cs5`, ChatGPT, WebGPU, 2,050 x 1,818: 65.4 ms at -150, 46.6 at -140, 27.1 at -180. The bean says to isolate this cost first, before any change. Measure the steps, the taps and the three Veil reads apart.
2. **The cyclone chamber, -230 to -470 km.** At least 292 steps, four full shadow taps (`clouds.ts:1529`), nine cards a ray and the wisps in clear gas. Many rays stop early on the wall. Bean `stimming-jjon`, Claude: 15 to 21 ms.
3. **The upper void.** Two marched funnels, up to 160 steps each with 7 taps a lit sample (`twisters.js:334`), on top of the clouds.
4. **The far bake while still.** One strip a frame at 1.5 times the steps, for as long as the capsule hangs. That is 100,352 rays, or 50,176 in the first cavity. A still view never rests.
5. **The full-size passes.** History, composite, cabin, bloom and grade run at up to 2.4 MP. Bloom runs even in the dark.
6. **The Furnace.** 92 steps, about six reads each and no shadow taps (`clouds.ts:1592`). By this count it is the lightest march of the dive.
