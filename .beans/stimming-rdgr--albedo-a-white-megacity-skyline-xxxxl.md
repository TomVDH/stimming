---
# stimming-rdgr
title: 'Albedo: a white megacity skyline (XXXXL)'
status: in-progress
type: feature
priority: normal
tags:
    - toy:albedo
created_at: 2026-11-30T21:51:37Z
updated_at: 2026-12-14T20:10:34Z
---


Tom, 2026-11-30: a new epic toy, close to the Tarp wrap (Leaky condo) far-city work. A city of white in the spirit of a clean, white parkour city; a sweeping, dense megacity skyline. Little interactivity: a couple of small animations. Likely the last XXXXL toy. Name by Claude: Albedo (how much light a surface throws back). Not in toys.json yet; the Lab entry waits for Tom.

- [x] Name: Albedo (Tom, 2026-11-30: "Keep Albedo")
- [x] Icon round 1: icons/spike-albedo-1.html (A shaded skyline, D isometric tower)
- [ ] Tom's verdict on name and icon
- [x] Lab entry in toys.json and the icon sheet slot (Tom, 2026-11-30: "put on lab")
- [x] Toy doc (docs/toys/albedo.md)
- [ ] Plan and build: renderer, city, small animations
- [ ] Live menu icon and favicon

2026-11-30: in the Lab. albedo/index.html is a still SVG placeholder (pale sky, three rows of white slabs, the coral spire). The Lab tile is icon D, still. Checked in the pane: the page loads, the intro runs, the skyline shows; the tile sits in the Lab section; one 404 for the missing favicon.

## Spike: the Megacity in white daylight (Tom, 2026-12-06: plan approved)

Scene type (three.js 0.170), TypeScript from the first commit. The city is shared/megacity as it is; the look is Albedo's own material, no shared/ edit.

- [x] albedo/src: renderer, rooftop camera, makeMegacity, Albedo material, physical day sky
- [x] Still render: once, then on resize, quality and Dev rows only
- [x] Dev rows: Light (hour, exposure, seeing, white haze, bounce fill), Camera, Lock in, City (Giants)
- [x] Check in the pane: console clean but the known favicon 404; stills with and without giants; 0 frame requests in 3 s idle
- [x] Toy doc and tech tags (tech tier three)
- [ ] Strict type check: shared/megacity/*.js fails strict mode (about 600 errors, none in albedo/src). albedo/tsconfig.json waits for type shims in shared/megacity, which need their own bean and Tom's yes
- [ ] Tom's verdict: do the construction-site models read as Albedo in white?

Spike notes, 2026-12-06: the suggested exposure from atmosphereAt blows sunlit white out; Albedo runs at 0.42 of it. At 10:30 the walls that face the camera are in shade and the city reads blue-grey; at 17:00 they go white. The curtain walls were 75 percent glass and read dark blue; ribbon windows at 42 percent keep the walls white.

## Island city state (Tom, 2026-12-06: "use an island city state layout so we can have water that the city is on the other side of -- maybe singapore or taipei")

Singapore's bay is the model; Taipei is an inland basin city. Tom picked the shared land mask (stimming-yuyn).

- [x] albedo/src/island.ts: onIsland(u, v), an ellipse with capes and bays; land slabs with a sea wall for the island and our quay
- [x] The city builds only on the island; the near district is out
- [x] albedo/src/water.ts: a Reflector; seven ripple trains that fade with distance; Fresnel; the city's haze
- [x] Camera 60 m up on our quay; the island's west end in frame, open water past it
- [x] Quality change now redraws and resizes the reflection (it left a blank canvas before)
- [x] Pane: console clean but the favicon 404; 0 frame requests in 3 s idle; quality Standard and back to High
- [ ] Tom's verdict on the island and the water
- [x] Water: Flare Stack's FFT sea (Tom, 2026-12-06: "water is a little shitty -- lets try and bring stack flare water in here"), calm, held still, the city in its mirror; spectrum and FFT copied to albedo/src/sea/
- [ ] Tom's verdict on the new water\n- [x] The sea moves (Tom, 2026-12-06: "water aint animated"): 30 fps, sleeps a minute after the last input, still under reduced motion\n- [x] Weather: shared/weather.js in Albedo; Flare Stack, Albedo and Tarp wrap are its testbeds (Tom, 2026-12-06: "weather.js slider"). The bar's Weather slider sets sea state (0.6 at most) and haze; the sea lies flat under the land\n- [x] Weather: clouds from weather(k).clouds (Tom, 2026-12-06: "Yes, add clouds"): shared/sky.js skClouds over the physical sky\n- [ ] Weather: the city's light under a deck (the rain is done)
- [x] City denser and lower at the front (Tom, 2026-12-06): Edge City, stimming-g5jf
- [ ] Edge City: a futuristic, slab, monolithic city kit on the Megacity's practices, less mega (Tom, 2026-12-06); own bean
- Known gap: the custom shaders write linear colour with no tone map; renderer.toneMapping has no effect on them.

## Later (Tom, 2026-12-06)

- [ ] Airplanes, airships or carriers in the sky
- [ ] Atmospheric haze, distance, time of day (a true 24 h day: stimming-uo2p)

- [x] Dark blots in the near water (Tom, 2026-12-06: "Yes, fix them"): the mirror saw the quay slab's underside; the land is one-sided now

- [x] Our quay edge moves to 40 m, so a tall screen shows no cut in the sea (Tom, 2026-12-06: "ocean cuts off in front of camera")
- [x] Clouds a little less cakey, better colour blending (Tom, 2026-12-06)
- [x] A time-of-day slider in Settings, sunrise to sunset (Tom, 2026-12-06: "TOD sldier")
- [x] Colour accents on the buildings, a first pass: one tone in eleven, red, orange, blue, yellow (Tom, 2026-12-06: "a la mirrors edge")
- [x] Stronger accents: two tones in eleven, a warm yellow, no olive in shade or glass (Tom: "Stronger")
- [ ] Other camera angles (Tom, 2026-12-06: "villeneuvian -- lucasian -- also andersonian")
- [x] City lights and night (Tom, 2026-12-06: "city lights -- take cues fro what we did in tarp wrap"; picked warm, city lights first): the Time of day slider runs the whole day; the exposure holds past civil dusk; lit windows, sodium street pools, lamp points, a warm glow on the lower walls and in the haze
- [x] Rain on the Weather slider (Tom, 2026-12-06: "now we want weather -- precipication etc"; picked rain on Weather, after the city lights)
