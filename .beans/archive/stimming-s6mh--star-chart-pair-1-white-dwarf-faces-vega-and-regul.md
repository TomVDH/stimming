---
# stimming-s6mh
title: 'Star Chart: pair 1, white dwarf faces; Vega and Regulus equators'
status: completed
type: task
priority: normal
tags:
    - toy:starchart
created_at: 2026-12-06T19:52:56Z
updated_at: 2026-12-14T20:07:19Z
parent: stimming-e35i
---


Pair 1 of the two-by-two fix order in stimming-4vft (Tom, 2026-12-06: "Start pair 1").

Fix #2: Sirius B and the Ring Nebula's central star. A white dwarf has no granules and no corona. Smooth face, no corona wings or spicules.
Fix #1: Vega and Regulus. On screen the equator goes near black. Target: the equator about half the pole's light at the same limb distance (Vega: pole about 10,150 K, equator about 7,950 K; the V-band surface brightness ratio is about 0.47). Less cloud mottle.

Files: starchart/sun.js only (the siriusb, ring, vega and regulus entries).

## Checklist

- [x] Claim the sun.js entries with the Star Chart graphics chats
- [x] Measure the Vega and Regulus equator-to-pole light before
- [x] Sirius B and the Ring's star: smooth face, no corona
- [x] Vega and Regulus: equator near half the pole; less mottle
- [x] Measure after; look at all four in the pane
- [x] Tom judges both live
- [x] Commit through tools/commit.sh

## First cut (2026-12-06, not yet seen)

The dev server on port 8000 was down, so the first cut is unmeasured.

- Sirius B and the Ring's star: face texture 0.3 to 0.06; corona (`disk[3]`, which also drives the full-view 3D corona) 0.4 to 0; spicules 0.1 to 0.
- Vega: `grav` 0.45 to 0.22; face texture 0.4 to 0.2.
- Regulus: `grav` 0.5 to 0.25; face texture 0.5 to 0.25.
- Why the old look was so dark: the shader already set the equator to about 0.47 of the pole in heat, but heat runs through the tone curve and the colour ramp, whose low end is grey. The on-screen ratio is far lower than 0.47. The new values get tuned by pixel readback (`__solar.snap`) once the server is up.

## Measured (2026-12-06, port 8001, house defaults)

Linear luminance, equator over pole, at 0.6 of the radius, full view (`__solar.snap`). Readings move about 0.05 with flares and texture.

| Star | grav | Equator / pole | Pole light |
|---|---|---|---|
| Vega | 0.45 (old) | 0.32 | 0.43 |
| Vega | 0.30 (new) | 0.40 to 0.47 | 0.72 to 0.86 |
| Vega | 0.22 | 0.53 to 0.63 | 0.93 to 0.98 |
| Regulus | 0.50 (old) | 0.29 | 0.42 |
| Regulus | 0.32 (new) | 0.42 to 0.43 | 0.82 |
| Regulus | 0.25 | 0.50 | 0.85 |

Targets from V-band surface brightness: Vega about 0.47 (pole 10,150 K, equator 7,950 K); Regulus about 0.40 (pole about 15,000 K, equator about 10,300 K).
Face texture: Vega 0.4 to 0.08, Regulus 0.5 to 0.1. Sirius B and the Ring's star: smooth, no wings or corona. The Ring Nebula is unchanged.

Left for other rows: dark squiggles on Vega and Regulus (the disc filaments that `prom` draws), the haze round the disc (#20), the hard limb ring (#22), the heat shimmer on Sirius B's limb.

## Summary of Changes

Tom judged pair 1 live (2026-12-06): Sirius B close up, "Face is good"; Vega and Regulus at the full view, "Good, commit pair 1".
- Sirius B and the Ring's star: smooth face (texture 0.06), no corona, no spicules.
- Vega: grav 0.3, face texture 0.08. Regulus: grav 0.32, face texture 0.1. The equator is now about half the poles' light.
Left open: faint arcs and smoke off Sirius B's limb up close.
