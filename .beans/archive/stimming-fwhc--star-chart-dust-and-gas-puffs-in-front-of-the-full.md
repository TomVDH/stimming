---
# stimming-fwhc
title: 'Star Chart: dust and gas puffs in front of the full view on dusty stars'
status: completed
type: task
priority: normal
tags:
    - toy:starchart
created_at: 2026-12-06T23:20:44Z
updated_at: 2026-12-14T20:07:29Z
parent: stimming-e35i
---


Tom (2026-12-06): "for the stars where it is realistically accurate -- we want depth of slight cloud and dust puffs rotating around in front of the camera in full pov -- so that it sometimes becomes occluded -- volumetric".

Soft volumetric puffs in a shell round the star, turning slowly, so they sometimes hide part of the disk. Full view only; they fade out as the view pulls back. Only stars that truly sit in dust or gas.

## Checklist

- [x] Read docs, taste notes, haze volume, uNeb, volnoise
- [x] Check each star pick against its real setting and the audit (stimming-4vft)
- [x] Plan to Tom; his yes on stars, look and cost
- [x] Step 1: the puff field on VY CMa, judged live by Tom ("Good, commit")
- [x] Betelgeuse (0.4), judged live by Tom ("Good, commit")
- [x] Mira (0.35), judged live by Tom ("Good, commit")
- [x] T Tauri (0.45), judged live by Tom ("they look great")
- [x] R Leporis (0.5), judged live by Tom ("Good, commit")
- [x] Step 2: WR 124 (thin pink gas), judged live by Tom ("Good, commit")
- [x] Puffs gather in over about 5 s, never pop (Tom: "the spawn is sudden")
- [x] Wind knots swell out of the surface over their first second
- [x] Dev rows Puffs and Puff speed
- [x] Reduced motion and Calm checked in code (the hidden pane runs no frames, so no live read): reduced motion stops the scene clock, so the puffs hold still and show at once; Calm turns them at 0.4 speed
- [x] Doc lines in docs/toys/starchart.md (VY CMa)
- [x] Each step committed through tools/commit.sh

## Picks (Tom, 2026-12-06: yes)

Yes: VY CMa, Betelgeuse, Mira, T Tauri, R Leporis. Thin pink gas only: WR 124. No: Zeta Ophiuchi (its wind swept the space round it clear), Eta Carinae (its Homunculus already dusts the view, 18 times back), the Sun and clean stars. Later, maybe: Stephenson 2-18, WOH G64.

## Summary of Changes

Soft volumetric dust puffs turn in front of the full star view on six stars that truly sit in dust or gas: VY CMa, R Leporis, T Tauri, Betelgeuse, Mira, and WR 124 (thin pink hydrogen gas on the cool ramp). They are a second density in the baked haze march (shared billow noise baked once at 64³), two layers turning about the upright axis, lit by the star with forward scatter, and they dim the disk through the volume's blue channel. They gather in over about five seconds and fade out by x4. T Tauri's disk is now a baked 3D dust volume with the quasar band's billows (stimming-a0xp). A tap's wind knots now swell out of the surface over their first second. Commits: 365b742b, 9deb296e, 83ab176f, f66a2465.
