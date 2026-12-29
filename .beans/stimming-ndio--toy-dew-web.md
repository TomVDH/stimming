---
# stimming-ndio
title: 'Toy: Dew web'
status: in-progress
type: feature
priority: normal
tags:
    - toy:dewweb
created_at: 2026-12-13T10:25:08Z
updated_at: 2026-12-13T11:04:13Z
---

Idea 336, size M. A beaded web at dawn; pluck a thread, drops fall.

Source: docs/toy-ideas.md. Size is a guess. Picked by Tom, 2026-12-13.
New toy: it starts in the Lab. Guide: docs/guides/new-toy.md.

- [x] Ask Tom the opening questions (dawn moves: yes; no spider; near-photo macro; id dewweb)
- [x] Open reference photos
- [x] Build an MVP and show it early (step 1, still web: committed 2026-12-13; step 2, pluck: committed 2026-12-13; step 3, dawn: committed 2026-12-13; step 4, sound: committed 2026-12-13)
- [ ] Tom reviews

## Plan (primed 2026-12-13, nothing built)

References (Wikimedia Commons, search "spider web dew drops", looked at, not saved):
beads sit close and fairly evenly on the spiral threads; bigger drops at knots and low points;
wet threads sag into small scallops; bare thread nearly vanishes, so the drops draw the web;
each drop holds a tiny upside-down background with one bright glint; the background is soft haze.

- Look: near-photo macro, soft background; one orb web, no spider (Tom, 2026-12-13), close up, off centre, strung between two or three stalks. Cold grey-green dawn, low warm sun behind.
- Time idea (Tom, 2026-12-13: "Yes, dawn moves"): the dawn is the clock. Beads swell, threads sag more; the sun clears the haze,
  lights the drops one patch at a time and dries them. A pluck sheds what has grown.
- Interaction: tap or drag a thread to pluck; a wave runs through the web; heavy drops let go, hit others and merge;
  the lighter web springs up. Keys: Space pluck, arrows move the finger, R reset.
- Sound: a soft synthesized string (Karplus-Strong) and small drop ticks; muted by default.
- Stack: Shader (raw WebGL2). CPU Verlet web (a few hundred nodes); threads as instanced quads; drops as instanced
  sprites that refract a background painted once. TypeScript in dewweb/src/. No library, no downloaded asset.
- Id: dewweb, name "Dew web" (Tom, 2026-12-13).
- Reuse: washline/cloth.js stepRope idea (rope solver); harp/index.html ks() voice (copy, not shared);
  shared/bokeh.js BOKEH for a one-time blur of the background and out-of-focus drops;
  shared/gl.js, shared/daytime.js (dawn light). No change in shared/.
- Budget: own files under 300 KB; 60 fps while plucked, 30 fps drifting, asleep after 60 s; about 1500 to 3000 drops.
- Risks: drops read as white dots (needs real lensing and size spread); threads alias at phone size;
  web solver jitter with drop mass; overlap with String harp's pluck (harp is archived).
- MVP steps: 1) still web with drops and dawn backdrop, shown to Tom; 2) pluck and falling drops; 3) dew grows and dries; 4) sound.
