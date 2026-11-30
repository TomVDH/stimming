---
# stimming-6iu3
title: 'Flare stack: the far rig blows up'
status: in-progress
type: feature
priority: normal
created_at: 2026-11-30T08:10:18Z
updated_at: 2026-11-30T08:22:52Z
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
