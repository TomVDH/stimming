---
# stimming-dx20
title: 'Flare stack: MVP in the Lab'
status: in-progress
type: feature
priority: normal
tags:
    - toy:flarestack
created_at: 2026-11-30T04:44:46Z
updated_at: 2026-12-14T20:07:42Z
---


An oil rig at sea: one rig close, one far away, on the daytime clock. The hand operates the rig. Stack type: Scene (three.js 0.170, TypeScript in flarestack/src, shared GLSL bundles). Idea 239 in docs/toy-ideas.md. Plan: docs/plans/flarestack.md. Tom judges each step live.

- [x] 1 Scaffold: page, shell, bar, camera, Dev POV rows, block rigs, hour presets
- [ ] 2 Sea
- [ ] 3 Sky and cloud deck
- [ ] 4 Close rig
- [ ] 5 Far rig and air
- [ ] 6 Lamps
- [ ] 7 Flare
- [ ] 8 Operate the rig
- [ ] 9 Storm
- [ ] 10 Post
- [ ] 11 Hardening
- [ ] 12 Toy doc; Lab tile on its own bean with Tom's yes

## Rig geometry notes (consult from the Tarp wrap chat, 2026-11-29)

Advice for steps 4 and 5. Port the code to TypeScript; do not import across toys.

- `tarpwrap/models.js` `struts(keep)` and `boxes(keep)`: one InstancedMesh for a whole lattice. Set `frustumCulled = false`.
- `tarpwrap/rigs.js` `lattice(st, a, b, hw, n, rad, taper)`: derrick, flare boom, crane booms. `kit()`: `beam`, `cyl`, `hook`.
- `tarpwrap/models.js` `makeCrane(keep, { type: 'luffing' })`: its `top` group on a 3 m tube pedestal is a pedestal crane.
- Close rig: a battered jacket (4 or 8 legs, 1 in 8) with rings and X braces; three open decks about 70 by 60 m, 8 m apart, with module boxes set in; derrick 12 m to 3 m square, 50 to 60 m tall; flare boom 60 to 80 m at 30 to 45 degrees; two pedestal cranes; an octagon helideck of 22 m; a white quarters block with lifeboats; handrails and stair towers for scale.
- Lamps: small MeshBasic parts with colour times 3 to 5, for bloom.
- Budget: 3,000 to 6,000 instances is safe.
- Far rig: thicker struts, fewer fine braces, heavy haze. Distance alone reads as large, not far.
- OrbitControls trap: a 'change' handler that starts a requestAnimationFrame doubles the loop. Guard it with a busy flag.

## Sea look (Tom, 2026-11-29)

Look-first, no advanced physics. Reference: 'Heavy sea': dark, thick, tar-like water under a grey sky.
Pass 1 (water body and mirror) is in; foam, motion speed and the sky are separate passes for Tom to judge.

Pass 2: the sea clock runs at 0.6. Pass 3 (Tom: the heavy-weather shape 'looks fucking awful'): hero rollers carry the shape, the FFT drops to detail, foam is off above Weather 0.7. A baked fluid sim at the legs is a later option; it needs Blender and Tom's yes.

Pass 4: the camera bobs on the rollers (0.7 of their height). Pass 5 (Tom: the surface 'looks really fucking cheap and bad'): the surface shading is redone; the noise ripples go; a broad normal feeds the mirror, gust patches set slick and ruffled water, a wide sheen and a green crest glow come in.

Pass 6 (Tom: 'the foam looks liek shit -- we want a complet overdo of the water shader'): the fragment shader is rewritten. Foam comes from the rollers (cap on the tallest crests of a group, broken along the crest; a trail behind; a milky green veil), plus small FFT whitecaps; one soft fbm pattern erodes it with a wide ramp.

Pass 7 (Tom: foam from the fire and smoke fluid): `flarestack/src/sea/foamfluid.ts`, a 2D fluid near the rig. Breaking crests inject dye and push the flow; curl noise stirs it; a pressure solve keeps it swirling. Open: frame rate, vorticity confinement, the far sea keeps the plain trail.

## Rig geometry, first pass (side session, 2026-11-30)

Step 4 and the geometry of step 5 are built; Tom has not judged them. Files: flarestack/src/scene/rig.ts, struts.ts, lattice.ts. Close rig: 2,990 instances, 11 draw calls. Far rig: 804 instances. Details: docs/toys/flarestack.md, section Rig. Left out: textures, lamps, flame, shadows, part motion.

Pass 8 (Tom: 'the salmon run one had a good implementation of this'): the foam fluid now follows Salmon run's fine fluid: vorticity confinement, MacCormack dye, a streak dye for the foam's grain, and its lace rule. Open: the foam amount is tuned from stills in a slow background tab; Tom judges it live.

Camera (Tom, via the rig session: 'we want a more villeneuvian framing of the camera'): 620 m back on a 20 degree lens, bearing 34, eye at 6 m, look-at at 78 m: the rig sits small and centred under a wide sky, the horizon low, the far rig just left of it.

Camera cuts (Tom, via the rig session: wide angles, the far rig visible, the close rig clear and foreboding; '4 villeneuve one -- 4 coen -- a total of 10 ... incl kojima'): ten cuts in `CUTS` in `flarestack/src/view.ts`; the Cut action (key C) steps through them; a Settings stepper picks one. The far rig stands 4.5 km out (Tom: 'DISTANT -- always -- 4-5km away at least'); never move it closer.

Sky first pass (Tom, via the rig session: 'we also want clouds -- and we want the flaems to light hte clouds realsitically'): `flarestack/src/scene/sky.ts`, a dome with the hour palette and the shared cloud deck; cover follows Weather; the sea mirrors the same function; two flame slots light the cloud base at 900 m, empty until the rig session exports the flames. Step 3 stays open until Tom judges it.

Flame light (Tom: 'we want the flaems to light hte clouds realsitically'): applyDay copies each flame's place, colour and live level from `scene/flame.ts` into the sky; the cloud base glows by inverse square, and the air round the flame carries a core and a halo. `FLAME_GLOW` 0.35 in world.ts is the one gain.

Far rig distance (Tom: 'the distant one can be furhter too -- an we have three settings dor stiance'): 4.5, 7 and 10 km on one bearing, default 7 km, a Settings row; the fog now ends at 15 km. Open, not started: volumetric clouds with room for storms (mine, needs a plan and Tom's go); the far rig's explosion (own piece, the rig session proposes it).

Volumetric clouds, first pass (Tom: 'volumetric layer would be cool -- with the potential for true storms'; 'Yes, build it'): a marched slab in `scene/sky.ts`, half size, 32 steps, called from draw() in loop.ts. Open: soft detail, weak flame light inside the volume at night, faint bands at night, frame rate and shader compile time not measured; storm towers, rain shafts and lightning are later steps.

Sharper clouds (Tom: 'better cloud definition is appreciated'; 'Sharper clouds'): the cloud density now reads the baked Perlin-Worley volume (`scene/volnoise.ts`, shared with the blast), with fine Worley erosion, a recalibrated cover cut, a light-leak term for the base, 40 steps at two thirds size. Open: far lightning, extreme weather; frame rate not measured.

Far lightning (Tom: 'we also want farawy lighting and extreme extreme weather'; 'Yes, lightning'): `scene/lightning.ts`. Strikes start at Weather 0.5, every 14 s, down to every 3.5 s at the top. A flash lights the cloud volume from inside, the sea's mirror and the rigs' fill light; three in ten send a jagged bolt card to the sea. Flash rule: two strokes at most, 0.4 s apart; off with reduced motion. No thunder: sound waits for Tom's ask. Open: the extreme end of the weather itself.

## Rig side session, state at 2026-11-30 03:35

All pushed on main; last commit 3aa982e3. Built, none judged by Tom in motion: four pillar legs; scaffold and live tarp on the quarters wall; lamps as points with streaks, random floodlights, blinking top lights, glow through the tarp; the flare as a gas sim with a noise sheet mode and Dev rows; precipitation with Dev rows; one weather wind; flare blow-outs above Weather 0.8. Open: a blow-out is not confirmed by eye; the flame's last length tune is not looked at; disposeRigs() has no caller. Details: docs/toys/flarestack.md, section Rig.
