---
# stimming-6iu3
title: 'Flare stack: the far rig blows up'
status: in-progress
type: feature
priority: normal
tags:
    - toy:flarestack
created_at: 2026-11-30T08:10:18Z
updated_at: 2026-12-14T20:08:54Z
---


Tom, 2026-11-30: 'I'd like to be able to toally blow up the distant rig in a slow, magnificent fiery explosion'; 'Yes, build it'. The cataclysm from docs/plans/flarestack.md, as its own bean. Shared checkout: commits on main with the toy.

- [x] 1 Trigger: a Blow action in the bar; a second press resets
- [x] 2 Blowout: a slow fireball and a rolling column at the far rig
- [x] 3 Light: the fireball lights the clouds, the air and the sea
- [ ] 4 Collapse: the far rig breaks and sinks (first pass: the whole rig lists and sinks)
- [ ] 5 After: a shock ring on the sea; a smoke column into the clouds
- [ ] Tom's verdict

## Notes

- First pass, 2026-11-30: `flarestack/src/scene/blast.ts`. The first fireball was a flat noise card; Tom: 'we want worley (look at railgun meteror tail shader / smoke) -- this looks not so good'. It is now a marched volume on a baked 64 cubed Perlin-Worley texture, with Railgun's billow recipe (hot knots, soot veins, curl warp). The noise GLSL is copied from `railgun/storms.js`.
- Step 4 is half done: the whole far rig lists and sinks; no parts break off yet.
- Open: the smoke reads pale in haze; motion and frame rate are not judged; no shock ring; no sound.

- Rework (Tom: 'take after the railgun meteoer explosion', 'realistic z', 'make it engulf it'): two volumes after Railgun: a fire ball that blows out and pulls in (front, limb, pockets, hot knots, soot veins) and a soot cloud that rises; one step toward the key light models the billows; the card stands 800 m in front of the far rig so the fire covers it; a bounding sphere skips rays that miss. The fire's clock runs 2.5 times slower than Railgun's.
- Next asks (Tom): the far flare's glow must end with the rig; fire on the water for a while; long smoke trails that follow the weather's wind; blast light at the right height on the cloud ceiling.

- Added (Tom: 'the flame cloud light of platform 2 persist even after destruction', 'fire on the water to go for a while', 'long sweeping trails of smoke ... follow the wind', 'should blend into the clouds'): the far flare dies in the flash; the blast light fades and comes down to the sea; oil burns on the water in Worley patches until about four minutes; the cloud leans with the weather's wind and the water fire sends a smoke trail up to 2.6 km down the wind; under the cloud ceiling the cap flattens, spreads and fades into the deck. The blast runs 270 s. Not judged in motion; the trail and the water fire were not seen in a still yet.

- Tom, 2026-11-30: 'take off explosion from user -- allow for dev mode'. The Blow action and its key are gone from the bar; the Dev sheet has a Blast button.
