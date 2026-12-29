---
# stimming-12h6
title: 'Planetarium: Jupiter, with fluid cloud bands'
status: in-progress
type: feature
priority: normal
tags:
    - toy:planetarium
created_at: 2026-12-07T04:04:37Z
updated_at: 2026-12-14T20:07:17Z
parent: stimming-f492
---


Tom, 2026-12-06: 'next we want uranus and we want titan -- as well as jupiter (re: fluid smoke cloud band shader )', then 'Split Jupiter off'.

Jupiter joins the tray's Giants group next to Saturn: true radius, tilt (3.13 degrees) and day (9.925 h). Its clouds are a 2D fluid on its own jets, from Saturn's fluid (flow.ts), with its own band map: zones and belts, the Great Red Spot, white ovals, festoons, smoky filaments between bands. Saturn's look stays unchanged. Moons (Io, Europa, Ganymede, Callisto) are sub-views for later: ask Tom first.

## Checklist

- [x] Claim shared files (bodies, main, glyphs, facts, view, flow) with their sessions
- [x] Jupiter in the tray: body, glyph, frame, card facts checked against Wikipedia
- [x] Jupiter's winds and colours by latitude (jupiterbands.ts)
- [x] flow.ts takes a world's options; Saturn's look unchanged
- [x] Fluid bands on Jupiter (jupiter.ts); Tom judges live
- [x] The Great Red Spot; Tom judges live
- [x] White ovals and festoons; Tom judges live
- [x] Bands move as a fluid at every zoom stop; both backends
- [x] Tests for the wind and colour profile
- [x] Toy doc current
- [x] Galilean moons: handed to planetarium-moons (Io first)

- [x] Live eddies fixed: the fluid advances in 1800 s chunks (half-float steps rounded to zero)
- [x] Cassini 2000 map (PIA07782) as the cloud base, carried by jets and eddies; Tom picked it
- [x] Tom judges the Cassini look and the Red Spot's turn live
- [ ] Decide a faster cloud clock (Tom's call; open)

- [x] Ovals in the fluid: 18 vortices read off the Cassini map; flow.ts gets calm and swirl hooks (Saturn unchanged)
- [x] Tom judges the spinning ovals live

- [x] Fluid steps blended (flow.last); paint every frame; Tom: 'smoothing is good i think'
- [x] Jupiter row in airlooks.ts (Tom's Rayleigh and scattering ask); Tom: 'Looks right, commit'
