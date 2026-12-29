---
# stimming-t76l
title: 'Gas giant dive: cabin rattles and velocity-driven rain'
status: completed
type: task
priority: normal
tags:
    - toy:gasgiant
created_at: 2026-12-21T07:37:21Z
updated_at: 2026-12-21T07:49:01Z
parent: stimming-xznd
---

Tom: match the interior rattle of ShipEffectsContinued, and respond to capsule velocity on the glass.
- [x] Layer original Web Audio rattles by capsule load.
- [x] Drive the shared pane from signed speed.
- [x] Check sound lifecycle, both renderers and motion.

## Summary of Changes

Web Audio synthesizes loose fittings, heavier knocks and hull vibration under load. ShipEffectsContinued informed the layers and spectral balance. The shared pane receives a wind vector from capsule velocity and crosswind. Glass rain exposes Vertical airflow.

Build, shared and toy TypeScript, five targeted tests and syntax checks passed. Browser: WebGPU at 1280 x 800, WebGL2 at 812 x 375, WebGPU reduced motion at 375 x 812. Checked moving drops on descent, ascent and rest. Audio sources followed load and stopped on mute; idle suspended the context.

NEXT: Tom to judge the sound mix and airflow from -20 km.
