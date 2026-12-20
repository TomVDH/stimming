---
# stimming-fmf5
title: 'Shared FX: physical sky for WebGPU (atmosphere-tsl.ts)'
status: in-progress
type: task
priority: normal
created_at: 2026-12-20T07:28:26Z
updated_at: 2026-12-20T13:01:12Z
parent: stimming-nbht
---

Plan: docs/plans/fxlab-scenes.md. Part of stimming-iqo7. Tom picked it, 2026-12-19. Same numbers as atmosphere.js. Tom looks before it lands.

Built on this branch: the parts, and makeSkyBake() for a baked map. The map agrees with skyLight() within 1 percent on average, with the sun at 60, 11 and -3 degrees.
The Sky card does not use it yet.

## 2026-12-20

The flaw: atSecond() in atmosphere.js (and its JS twin) lights low air with sun from 20 km up, not reddened. Sunsets go pink. The Daytime card has it too.
- [x] multiTable(): many-bounce light after Hillaire 2020, in the WebGPU half
- [x] The same table in shared/atmosphere.js; toys use it, so Tom's yes first
- [ ] The Daytime card opens on a scene that shows the sky (cards.js: the FX front session)
- [x] multiTable() takes 365 ms on a haze change: make it quicker
- [x] CPU ambient and exposure from the new sky
- [x] CREDITS.md: Hillaire 2020

## 2026-12-20, the shared sky

Tom: "Yes, fix it". `ATMOSPHERE_MULTI` with `{ multi: true }` is the sky with every bounce; the table is `shared/airmulti.js` (43 ms for a haze change, was 365; none for clean air). It is an option: the Albedo toy writes light straight to the screen, so the new sky turned its day navy and its dusk nearly black. Each toy moves with Tom's yes and its levels set again. The exposure holds dusk down in the module.
The Daytime card froze on one hour in its own scene: two texture units held the pass's own target. Fixed in bench.js.

- [ ] Albedo toy on the new sky, levels set again (Tom's yes first)
- [ ] Tarp wrap on the new sky (Tom's yes first)

## 2026-12-20, papers and public skies

Tom: "can we pls consult papers on the sky".

- Read: Bruneton 2017 (arXiv 1612.04336), the code of Hillaire 2020 (MIT), Takram's three-atmosphere (MIT), webgpu-sky-atmosphere (MIT), three's SkyMesh. Not read: the PDFs of Hillaire 2020 and the Prague model 2021 (too large to fetch).
- Takram's and Hillaire's air numbers are ours, digit for digit.
- Bruneton warns against three wavelengths used as RGB. Measured against 69 wavelengths (single scatter): the red channel was off by 1.5 (RMS, share of luminance), so twilight went magenta. `FIT` in `air.js` brings it to 0.03, at no extra cost. `AIR` is unchanged for the toys.
- Ideas kept: cloud shadows and shafts from Takram's clouds (look c); a Mie phase with its own spread per colour (SkyMesh); the Prague model (Apache-2.0) as a reference for the sky after sunset.

- [x] Tom's look at the blue dusk: "sky good for now"

## 2026-12-20, red sunsets

Tom: "we get really red and long golden sunsets -- let's ensure that we can do that too". The WebGPU sky takes smoke (an optical depth; small grains take blue first), and sunAt() gives the light at a height. The Albedo scene has the June sun of Vancouver, and looks: Gold, Red, Afterglow, Smoke. Finding: the red comes from high cloud lit from below, 5 to 20 minutes after sunset. Heavy smoke makes the horizon dark, not red.

## Open when the chat closed, 2026-12-20

- [ ] The Albedo toy on the new sky. The three changes to make together are in stimming-nbht, "the shared sky for whoever holds the Albedo toy". Its levels must then be set again by eye, hour by hour. Tom's yes comes first. Not tried with the fitted air (AIR_FIT)
- [ ] Tarp wrap on the new sky: same three changes, same yes
- [ ] The Daytime card still opens on the scene it had. It must open on one that shows the sky; Albedo is the plan's pick
- [ ] The Sky card does not use atmosphere-tsl.ts
- [ ] Frame time of makeSkyBake() on a slot from Tom. Only the table was timed: 43 ms for a haze change
