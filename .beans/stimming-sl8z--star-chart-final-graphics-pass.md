---
# stimming-sl8z
title: 'Star Chart: final graphics pass'
status: in-progress
type: task
priority: normal
tags:
    - toy:starchart
created_at: 2026-12-06T19:29:24Z
updated_at: 2026-12-14T20:12:02Z
parent: stimming-e35i
---


Tom (2026-12-06): a final graphics pass over Star Chart. Report first; build nothing until Tom picks. Then one visual change at a time, judged live before each commit.

Out of scope: the black hole tap (hit flash, hole rays, TDE in `tde.js`), per-object fixes (bean `stimming-4vft`), the swirl and the cloud blend (signed off).

## First: bloom and glow (Tom, 2026-12-06: "the glow is fierce and the bloom etc is a little too unrefined")

| # | What is weak | Fix | Cost |
|---|---|---|---|
| G1 | The bloom chain adds every level at full weight. The widest, softest levels carry most of the light, so the glow is a broad fog, not a tight glow | Toy only: 4 levels, not 5, and a lower mix. Better: weight the levels, tight ones strong, wide ones faint (needs its own `shared/glow.js` bean, other toys keep their look) | Tiny (toy) or small (shared) |
| G2 | The bloom enters before the exposure. Far out, Real light lifts the exposure up to 4.6 times, so the bloom grows 4.6 times too | Hold the bloom's share steady as the exposure lifts | Tiny, toy only |
| G3 | The threshold is a hard knee at 0.9: light just over it blooms at once, so bright granules pop in and out of the glow | A soft knee | Small; `gwBright` is shared, so its own bean |
| G4 | Far out, five soft glows stack on one light: the bloom, the globular glow (two widths), the glare (two widths), the lens orb, and halation from the same bloom | Drop the wide glare term while the far glow is on; trim the orb | Small, toy only |
## Ranked list (seen 2026-12-06 in the in-app pane, 1024 x 768, hidden pane)

| # | Area | What is weak | Fix | Cost |
|---|---|---|---|---|
| 1 | Star field | Far out the stars do not show. The brightest reach about 8 percent grey, under the grain. The sky reads empty | Fewer, brighter stars on a magnitude curve; a few bright ones catch the bloom | Small, `starfield()` in FINAL |
| 2 | Far view | The far star's core stays orange (255, 215, 94 at x4). The doc says a hard white core | Push the core and inner glare to the white top of the ramp | Small, FINAL |
| 3 | Switch | The dip dims the finished picture. Mid-fade the star turns murky grey | Fade the exposure before the tone curve: the core lights first, the edge follows | Small, one uniform; `main.js` and `render.js` |
| 4 | Long lens | The Sun's disk sits at the top of the ramp: soft cream, granules blur to clouds | Lower the long-lens exposure a step, or add local contrast on the disk | Small to try |
| 5 | Long lens, haze | Off the limb a flat sepia haze fills the frame to the corners. Space never goes black | Haze falls off faster with height; keep the dust lanes at the limb | Medium, volume pass |
| 6 | Hot stars, full view | Zeta Ophiuchi reads deep violet, like a blacklight poster; the frame takes the tint | Let hot disks reach the white end of their ramp; tint the haze less | Small; separate from 4vft's surface row |
| 7 | Switch | First visit: the frame holds black about 0.9 s at the dark point (compile), then hitches as light returns | Compile the next star early: tray hover, `[` and `]` neighbours | Medium, `main.js` |
| 8 | Halation | It reads the wide bloom, so it is a broad red wash, not a tight red edge | Feed it a tight blur of the bright edges only | Small; the bloom chain is shared, so use the toy's own blur |
| 9 | Roll-off | Bright areas mix toward warm white after the tone curve, so colour greys | Roll off per channel in the curve; hue holds | Small code, large look change |
| 10 | Grain | One strength over black too (Tom, 2026-11-24). Over space it reads as sensor noise and hides faint stars | Less grain in deep black and pure white, most in the mids | Tiny; reverses an earlier call, so Tom's word |
| 11 | Light rays | The march has no per-pixel offset; 40 even steps (22 on the low rung) can ring round a bright core | Interleaved gradient noise offset per pixel | Tiny; from the code, not seen |
| 12 | Lens dirt | Generic noise blobs: a smudge, not dust | Bake specks and a few faint wipe arcs into the same 512 texture | Small, bake only |

Seen by the audit, left to `stimming-4vft`: the bow-tie haze wings on every star, the hard limb ring, cloud blotches on hot stars, the Sun's brown corona.

## Checklist

- [x] Read the standards and the toy doc
- [x] Look at the toy live; restore the keys the check flipped
- [x] Write the ranked list
- [x] Tom picks the first item: bloom and glow (G1 to G4 done: 7017144b, 469fe895, b0755900, f4b93557; rays offset 33d7e986)
- [x] Cinematic motion blur taps (stimming-y48n)
- [x] Item 1, far stars (stimming-dttr)
- [ ] Next: the ranked list, one item at a time as Tom picks

## Progress

- 2026-12-06: Band 2 landed the shared options (`898ca8c3`, bean `stimming-dkhz`): `bloom.render(..., { falloff, knee })`, both 0 by default, same frame for other toys. A knee lets in light under the threshold, so raise the threshold or lower the mix with it.
- G2 runs in session sc-glow-g2. The G1 and G3 wiring in Star Chart starts after Tom signs off G2, so only one session edits `render.js` at a time.

- Light rays offset (item 11, Tom's ghosting report): bean `stimming-4plk`.

- [x] G4 (bean `stimming-e77n`, Tom signed off 2026-12-06): far out, the wide glare fades out and the far orb is at half strength.

- 2026-12-06: Star weather (Tom: "dont we have more extreme and accurate star weather"). Item 2, a real CME: stimming-4did. Next: item 1, the flare's two parallel ribbon lines on the surface.

- Item 1, the flare ribbons: stimming-getp (Tom: good enough).

- Item 4, first type: Proxima's superflare, stimming-2j84. Next types: magnetar tap, supergiant dust puff, wind clumps, young star burst.

- Item 4, second type: the supergiant dust puff, stimming-u2w8. Left: magnetar tap, wind clumps, young star burst.

- Item 4, third type: the magnetar tap, stimming-apm3. Left: wind clumps, young star burst.

- Item 4, fourth type: wind clumps, stimming-mro1. Left: young star burst.
