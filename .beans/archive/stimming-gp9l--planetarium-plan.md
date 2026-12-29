---
# stimming-gp9l
title: 'Planetarium: plan'
status: completed
type: task
priority: normal
tags:
    - toy:planetarium
created_at: 2026-12-06T21:53:50Z
updated_at: 2026-12-14T20:11:00Z
parent: stimming-f492
---


Write `docs/plans/planetarium.md` in plan mode. Tom approves it. No toy code.

- [x] Roster and groups
- [x] What a tap does
- [x] Zoom stops and the view
- [x] Renderer type, and the seeds from `gasgiant/`
- [x] MVP scope
- [x] The card's compare body (Earth), and what the toy needs from the catalog kit
- [x] Tom approves the plan

## Summary of Changes

Tom approved `docs/plans/planetarium.md` on 2026-12-06.

- Roster: the Solar System only, thirteen worlds in four groups (Rocky, Giants, Ice giants, Dwarfs). Moons are sub-views of their world, never tray entries.
- Tap: the world's own weather. Earth: lightning and aurora. Saturn: a storm oval. The Moon: an impact crater.
- View: true tilt, side sun, Star Chart's four stops. Zooming in swings the camera to the night side: the long lens is a backlit Nolan quarter crescent; Saturn's rings close to a blade.
- Stack: true 3D on three.js 0.186.1 WebGPU and TSL, WebGL2 fallback as Cauldron. Hybrid surfaces: small real guide maps, procedural on top. S tier budget.
- MVP: Earth with the Moon as its sub-view, and Saturn. No compute.
- Card: Earth at true scale; the figure slot shows the orbit. Menu icon: Limb.
- Band-plan changes are listed in the plan for the band session.
