---
# stimming-58dt
title: 'Toy: Earthrise'
status: todo
type: feature
priority: normal
tags:
    - toy:planetarium
created_at: 2026-12-13T10:25:22Z
updated_at: 2026-12-14T20:13:44Z
---

Idea 210, size M. A rover crosses a crater; kicked dust falls in slow arcs.

Source: docs/toy-ideas.md. Size is a guess. Picked by Tom, 2026-12-13.
New toy: it starts in the Lab. Guide: docs/guides/new-toy.md.

- [x] Ask Tom the opening questions
- [x] Open reference photos
- [ ] Build an MVP and show it early
- [ ] Tom reviews

## Plan (2026-12-13, four choices approved by Tom)

**The one idea: you drive Earth up.** The rover climbs out of a crater. Earth rises over the far rim as it climbs, and sets when it drops into the next bowl. For an observer standing still on the Moon, Earth stays nearly fixed. So the rise must come from the rover's motion.

**Look**
- Black sky, no stars in the sunlit exposure.
- Grey-brown regolith, soft rounded ridges, small craters, scattered rocks.
- Low hard sun, long sharp shadows, no haze with distance.
- Earth is the one colour: a small blue disc with a terminator.
- Original uncrewed rover: four mesh wheels, a dish, one mast. No mission names or flags.
- Camera: low, near side-on, so dust arcs read as parabolas.

**Interaction**
- Hold (or Space) to drive. Release to coast. Arrows steer or set speed.
- Speed is the reward: longer arcs, small hops off crater lips.
- Left alone, the rover crawls. It sleeps after 60 s. Reduced motion: no self-drive.
- Sound off by default: motor and chassis knocks only (no air to carry sound).

**Technique**
- Stack type Scene: three.js 0.170, TypeScript in `earthrise/src/`.
- Dust: ballistic points in a ring buffer. The vertex shader computes p0 + vt + gt²/2, g = 1.62 m/s². No drag, no billow. Grains stop at the ground. Fire's smoke shading does not apply.
- Ground: procedural heightfield with craters (simplex-noise). Wheel tracks stay.
- Light: one sun, one shadow map near the rover, faint earthshine fill.

**Reuse**
- `shared/stim.js` shell and bar, `shared/sunmoon.js` (Earth phase = 1 minus the Moon's lit share).
- Earth: a small copy of `planetarium/maps/earth-jan.webp` in `earthrise/`, with a CREDITS row. Tom said yes.
- Not used: `shared/sky.js` (air sky; the shortlist names it), Star Chart and the catalog kit, Planetarium code.

**Budget**: under 1 MB of own files. One context. Target 60 fps lively, 30 drifting.

**Risks**
- Earth is 1.9 degrees wide: true to scale it is tiny. A long lens or a larger disc is needed.
- Grey ground can look flat or like plaster. Sun angle and opposition surge carry it.
- Dust without haze can read as confetti. Test grain size and count first.
- Shadow map shimmer at a low sun.
- Planetarium has an Earthrise cut and a planned egg. This toy shows the ground, not orbit.

**MVP order**: dust and one wheel on flat ground; crater terrain and drive; Earth over the rim; rover model.

**References looked at (Wikimedia Commons, 2026-12-13)**: Apollo 17 rover photos, Apollo 17 valley panorama, Apollo 8 Earthrise (AS8-14-2383). Not seen: rover dust footage in motion.

## Answers from Tom (2026-12-13, "Yes, all four")
1. Earth rises because the rover climbs out of a crater: yes.
2. Hold to drive (the proposed pick).
3. Uncrewed rover, seen low from the side: yes.
4. Earth about 3x real size, with a copy of the Planetarium map: yes.
