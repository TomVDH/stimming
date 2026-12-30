---
# stimming-jz6d
title: 'Gas giant dive: flight instrument and escalating sensor errors'
status: completed
type: task
priority: normal
tags:
    - toy:gasgiant
created_at: 2026-12-22T22:44:21Z
updated_at: 2026-12-22T23:04:25Z
parent: stimming-xznd
---

Tom: raw functional telemetry with off-scale readings and errors before warnings.

- [x] Stage sensor and annunciator faults before shorts
- [x] Check the panel at each threshold

## Summary of Changes

Three larger instrument rows retain values beside warnings. The first two readouts overshoot and report ERR before warning. Each warning adds a tone. Checked the thresholds at 288 to 410 km below the datum.


- [x] Tom: use a realistic scientific instrument with calibrated ranges and units


The scientific face uses right-justified decimals, pressure in bar, temperature in K and depth in km. Scale saturation precedes ERR and a wider range. Verified in the cabin.


- [x] Tom: smaller instrument, minimal detail on the HUD

Final face: 54 × 107 mm. Removed scales and channel labels. Checked entry, upper void and dual warnings.
