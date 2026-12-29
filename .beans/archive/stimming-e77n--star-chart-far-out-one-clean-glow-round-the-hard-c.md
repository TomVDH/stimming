---
# stimming-e77n
title: 'Star Chart: far out, one clean glow round the hard core (G4)'
status: completed
type: task
priority: normal
tags:
    - toy:starchart
created_at: 2026-12-06T20:11:22Z
updated_at: 2026-12-14T20:12:20Z
parent: stimming-e35i
---


Item G4 of bean stimming-sl8z. Far out, five soft glows stack on the far star: the bloom, the globular glow, the Real light glare (two widths), the lens orb and halation. Tom (2026-12-06): "the glow is fierce".

Fix: fade out the wide glare term while the far glow is on; trim the orb in the far call. Keep the streak, the ghosts, the hard core, and G1 to G3.

## Checklist

- [x] Claim render.js with the Star Chart chat
- [x] Look far out (z 3 to 6) on the Sun, Rigel, Betelgeuse before the change
- [x] Make the change in starchart/render.js
- [x] Look after; check Cygnus X-1 and Sagittarius A* far out
- [x] Tom judges it live
- [x] Commit through tools/commit.sh; fix the doc line
- [x] Tick G4 in stimming-sl8z

## Summary of Changes

- `starchart/render.js`, FINAL: the Real light glare's wide term fades out as the far glow comes in (`1 - smoothstep(0, 0.5, uCam.w)`), gone by about x5.7.
- `lensFlare()` takes an orb share `ob`. The saturated cores pass 1.0; the far star passes 0.5.
- The core, streak, ghosts and G1 to G3 stay.
- Seen at z 4.5: the halo 32 CSS px out fell from 154 to 103 (Sun) and 133 to 89 (Betelgeuse), of 255. Cygnus X-1 and Sagittarius A* still read far out.
- `docs/toys/starchart.md`: the far orb is faint; the wide glare gives way to the far glow.
- Tom signed it off live (2026-12-06).
