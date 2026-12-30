---
# stimming-w1n5
title: 'Windows loads: the new pages compile before the first draw, once; a rule and a test'
status: in-progress
type: bug
priority: high
created_at: 2026-12-29T02:30:00Z
updated_at: 2026-12-29T02:30:00Z
parent: stimming-sluc
---

Tom, 2026-12-28: "Again, everything that we pulled in takes fucking ages to load on Windows. We have documented this so many fucking times."

Cold on Sigma, WebGL2, before: East Van 130 to 145 s, Dépanneur 74 s, the car card 27 s, Transit hub 18 s.

## Cause

- The car card, East Van, Dépanneur and the car studio drew first and compiled in that draw.
- East Van and Dépanneur built materials twice: TRAA swaps the velocity's projection after the first frame, and the pre-pass draws inside the scene pass's context.
- The car studio drew once before its four spot lights were in the scene, so all its materials built twice.
- `docs/standards/code.md` held no rule about it, and no test looked.

## Work

- [x] `ready()` on `shared/screenlight-tsl.ts` compiles the passes as the frame draws them. East Van and Dépanneur await it
- [x] The car card awaits `compileAsync()`
- [x] Car studio: no draw before the lamps, then `compileAsync()`. The same two edits in the built `carstudio/index.html`, because its build needs files outside the repository
- [x] `docs/standards/code.md`, Windows loads; a row in `AGENTS.md`; `tests/compile-rule.test.mjs` with the 42 older files that do not comply yet
- [x] `shared/solidparts-tsl.ts`: opaque parts leave their colour out of the shadow pass and the normal pass. Screen light's first pass takes no lights
- [x] Transit hub (`shared/diorama/boot.ts`): it drew after 4 s, with its shaders not ready, and stood still for the rest. The cap is 60 s now, and the intro of the hub and of Dépanneur holds as long
- [x] `shared/screenlight-tsl.ts`: on WebGL2 the scene pass writes one image. The pre-pass packs velocity, normal, metal and roughness in one more
- [x] `shared/noisetable-tsl.ts`: MaterialX noise from a table, for the street's surfaces. Equal to the formula within 32 cells of the origin; beyond, another pattern of the same kind
- [x] `shared/vehicles/car.ts` and the car studio: the dirt enters the shaders with the first dirt, and its random numbers come from a table
- [x] The dirt slider: `GRIME.ready()` compiles the dirt on copies while the clean car stays in view. The five worn looks share one shader
- [x] `shared/warmdraw.ts`: three.js 0.186 compiled one shader after another (Sigma: Dépanneur 72 s, side by side 24 s). Shadows, passes and hidden parts compile before the first picture
- [x] The car studio left the repository (stimming-07ey). Its edits here go with it
- [x] Shader bench: the glass check of the page builds its ten shaders at its first use, not on every card. The asphalt runs its cell noise three times, not five
- [x] `shared/softcompile.ts`: Zen waits for a fence and not for the shader, so the page keeps moving. The four pages call it (Tom, 2026-12-28: "Can't we have graceful preload that does NOT freeze the screen in our stimming project?")
- [x] `warmDraw()` builds shader code in slices of 50 ms. `shared/breath.ts`: Transit hub and Dépanneur build their scenes in steps
- [x] East Van's lens stage compiles before the first picture
- [x] Dépanneur: `shared/sameshader.ts` gives its plain materials one shader, and fixed numbers in the print, paint and baked light shaders became uniforms. Large shaders over the whole load on WebGL2: 35 to 28. The picture is the same but for the falling snow
- [x] Zen still stopped for up to 12 s on Sigma: Firefox waits for the whole queue past about 70 parcels of work (`WebGLChild.cpp`). `room()` in `shared/softcompile.ts` sends the work in small groups. In Firefox 162 in the cloud, Dépanneur's longest stop before the picture is 0.6 s; East Van's went from 6 s to 1.9 s
- [ ] Transit hub in the same Firefox: its first draws compile shaders one by one, and the page stands still for 29 s
- [x] Zen on Windows answers a fence with no draw before it after 1.2 s. One pixel off the screen is cleared first, in a new colour each time: 8 to 59 ms
- [x] Dépanneur: `shared/panelloop-tsl.ts` lights its eight panels in one loop. They were two thirds of each lit shader's compile time: 2.7 s to 1.2 s with Microsoft's compiler in the cloud
- [x] `warmDraw()` paused after every shader (Dépanneur in Zen on Sigma: 47 s became 65 to 76 s). It now goes on while the card compiles, and waits only for a full group
- [x] Dépanneur's intro lifted about 20 s before the picture: it now waits for a real draw
- [x] East Van waited for ever on a program that three.js deleted while it compiled (Sigma): `sturdy()` counts it as done
- [x] East Van on WebGL2 built one small shader 93 times before its picture (`RTT`): it now builds once
- [x] East Van: the sedan's reflections use the picture's shaders. Large shaders 81 to 65, all shaders 246 to 184, counted in the cloud
- [ ] East Van's first picture in Zen on Sigma (70 to 72 s on 2026-12-29), with Tom's yes
- [ ] Tom's look at the four pages in Zen; then `softCompile()` for every toy, on his word
- [ ] Cold times on Sigma in Chrome and Zen
- [ ] More of fewer and lighter shaders, slowest first: Zen compiles one at a time

Large shaders in the cloud's test browser, before and after: car studio 54 to 27, Dépanneur on WebGL2 51 to 29, East Van on WebGL2 118 to 64. East Van on WebGPU went from 44 that block the page to 2.

2026-12-29: 7d9ccf55c backed out (panel loop, paced warm draw, first-frame mark, deleted-program fix). Sigma stopped with DPC_WATCHDOG_VIOLATION about a minute into Dépanneur in Zen on that commit. The cause is not proven. Do not bring it back on Sigma without Tom's yes. Other 3D pages were open on Sigma at the same time (East Van, the car studio). Tom, 2026-12-29: no graphics tests on Sigma for now.

2026-12-29: sameShader() also gives a picture in two places a twin, one normal for one-sided and two-sided parts, and a linear filter on the white pixel. Dépanneur builds 24 large shaders, not 28; in the cloud only the falling snow differs. Back from 7d9ccf55c: the intro waits for the picture, the snow bake builds once, a deleted shader counts as ready. Not run on Sigma.

2026-12-29: 1184fd247 on Sigma, hidden Zen, new graphics driver 621.47: Dépanneur 48 and 56 s to the first picture (65 and 76 s at 30320823a on the old driver, so provisional). A freeze of 2.4 to 2.7 s after the picture was left: the page drew on while the rooms' shader compiled. lateParts() now answers busy(), and Dépanneur rests its picture for that time. Counted in the cloud, not run on Sigma.

2026-12-29, Sigma, hidden Zen, driver 621.47: Dépanneur 38 to 46 s at 18509c8de against 44 s at 30320823a, so most of the earlier gain was the driver. The hold came one frame late: the rooms' shader started inside a frame, and that frame's own upload stopped the page for 2.1 s. The flat's rooms now compile with the street, before the picture; a slow file still joins later.

2026-12-29: the panel loop is back with a fixed limit, on Tom's yes. Microsoft's compiler in the cloud: 25 s for Dépanneur's 20 large shaders, 48 s without it.

2026-12-29: 4bd1305a2 on Sigma, hidden Zen, one run: first picture 29 s (43 s at f550a3323), no crash. The faster warm draw of 7d9ccf55c is back on Tom's yes: it builds the next shader's code while the card compiles, and a part that was drawn once stays out until the last draw.

2026-12-29: 807fbc4e7 on Sigma, hidden Zen, one run: first picture 27.0 s, no crash. Cause of the double builds: three.js keeps shader code per render context, the context counts the depth of the draw, and compileAsync() always takes depth 0. compileTogether() now takes `depth`, and Screen light gives 1 (2 for the pre-pass). Dépanneur: 78 shaders, not 81, and 186 code builds, not 229. East Van: 79 large shaders, not 84. sendPictures() sends the pictures before the first compile in Firefox, and the warm draw counts each first draw. Cloud Firefox: picture after about 35 s, not 57 s.

2026-12-29: Firefox's shader check refused Dépanneur's snow on WebGPU: a mix() of three plain numbers. It is now plain arithmetic with the same values; all 104 shader files pass the check in the cloud. Microsoft's newer compiler (WebGPU in Firefox) took 4.5 s for 19 large shaders, the older one (WebGL2) about 25 s, in the cloud. WebGPU in Zen on Sigma is not timed; it waits for Tom's yes.

2026-12-29, Sigma, 736ce5f40, no crash: Dépanneur in hidden Zen, WebGL2, 23.6 and 21.8 s to the first picture. `?gpu` in the hidden Zen fell back to WebGL2. Edge, one run each: WebGPU 10.4 s, WebGL2 10.0 s. WebGPU is no gain; Zen is slower because it compiles one shader at a time.

2026-12-30: six near-double shaders merged, 24 large shaders are now 18. The car paint and lamps use the ice's shader, the licence plate is a plain material, the houses at the back take the street's shaders, opaque and see-through stickers share one (`sameShader()` with `clear`), and the ground compiles first, because three.js writes the light code of its first shader in other words. The frame's alpha is set to 1 at the end. Pictures from six cameras differ only in the snow. Not timed on Sigma.

2026-12-30, Sigma, hidden Zen, af05ba7c1, no crash: first picture 19.1 and 20.5 s, 72 shaders. The snow on the cars and the snow on the blade now share one shader (`pileLook()`): 17 large ones, not 18. In the cloud the cars look the same. Not timed on Sigma.

2026-12-30, Sigma, hidden Zen, 22b73d05c, no crash: Dépanneur's first picture 19.7 and 18.6 s, 71 shaders. One run stopped for 0.85 s about 9 s after the picture, at a picture upload for a see-through part. Not traced.

2026-12-30, East Van in the cloud: three.js marks the filtered shade's shader as old for each material that reads it, so 93 materials linked it 93 times. `buildOnce()` in Screen light stops that. The Reflection probe drew the lane without the shade's words, so 16 large shaders were built again after the picture. `share()` gives it the same words with a white picture. Not timed on Sigma.

2026-12-29 evening (Vancouver), Sigma, hidden Zen, 60f06080f, no crash, driver 621.47: East Van's first picture 57.3 and 47.4 s (70 to 72 s before). No freeze after it.

2026-12-30, East Van in the cloud: 123 shaders, not 184, and 44 large ones, not 65. The pre-pass was built a second time in the first frame, because its context changed with its caller; it now has its own. Its shaders no longer hold the street lights. The pickup's seven coats, the traffic with the parked cars and the bus, and all leaves share one shader each. The sedan stands first, so the reflections no longer build the asphalt again.

The same day, compile time with Microsoft's older compiler in the cloud: asphalt and road 3.6 to 1.1 s each, the towers 3.4 to 1.5 s, the land 2.5 to 1.0 s, the film finish 3.6 to 1.4 s (every page with the film camera). Noise octaves, twinkle waves and lens ghosts run in loops with uniform ends. All large shaders together: about 21 s. The picture is the same by day, at night and in the rain. Not timed on Sigma.

2026-12-30, Sigma, hidden Zen, a2676f1f1, no crash: East Van's first picture 29.9 and 37.6 s (57.3 and 47.4 s before), with one new stop of 10 to 14 s. Dépanneur 24.7 s, one run (19.7 and 18.6 s before); Blender was open.

Cause of the stop: Firefox holds the page when more than 70 parcels wait, and each fence is a parcel. softCompile() made one per frame, and more on a fast screen. Now one fence stands at a time. three.js 0.187 also never waited for a full group; compileTogether() now does. Most parcels at one time in a real Firefox in the cloud: 141 before, 29 now.

The same day, with ANGLE and Microsoft's compiler in the cloud: East Van's large shaders take 12 s together, about 19 s at a2676f1f1; 36 of them, not 44. Plain lamps share one loop with a fixed limit (`lightloop-tsl.ts`), the surfaces read their noises in loops, the far haze is a small picture, the cross street uses the lane's shaders, and the sedan has 8 large shaders, not 16. Old and new surfaces and wear give the same numbers to 2e-5. Not timed on Sigma.

2026-12-30, Sigma, hidden Zen, a9c0e322c, no crash: East Van's first picture 27.7 and 21.6 s (29.9 and 37.6 s before), one stop of 5.1 s in each run (10 to 14 s before). Dépanneur 25.4 s, with four new stops of 0.7 to 1 s. Three Blender windows were open, idle.

Cause: with one fence at a time, a shader counted as ready while newer ones still compiled. three.js then asks for its link status, and Firefox answers that behind all other work. Now no shader is ready until all sent ones are. A real Firefox in the cloud with a model of Sigma's compile times: East Van's longest stop goes from 4.1 s to none, Dépanneur's from 2.0 s to none. Not timed on Sigma.
