---
# stimming-vyxa
title: 'Tornado alley: restore the sunlit funnel rim and storm contrast'
status: completed
type: bug
priority: normal
tags:
    - toy:tornado
created_at: 2026-12-27T06:24:18Z
updated_at: 2026-12-27T07:04:39Z
parent: stimming-dwwg
---

Tom: the funnel rim light looks tempered, with regressions in the look. Compare the pre-Storm base and current march with the same time, exposure and funnel. Restore separation without changing the resolution.

- [x] Isolate the regression.
- [x] Show Tom the fix in matched lighting.
- [x] Check the live look, timing and both funnel modes.
- [x] Tom approved the trial for the shared implementation.
- [x] Put the rim in Storm base on both backends and set the Tornado preset.
- [x] Compare against the trial and verify the controls.

Matched crops at 18:18 (20 degrees) and 19:45 (105 degrees) show that the new grazing term lifts the whole background behind the sunlit funnel. The old and new funnel scattering code is identical. The earlier shader swap missed the Tube-only uniforms on the old program. The corrected comparison registers each variant as the active Tube program before drawing.

Browser trial: Storm base edge light 0.24. Extra direct scatter on the sun-facing outer wall, weighted by view angle, optical depth and the existing sun phase. The core, dust and night keep their shade. Compared three F4.5s in Tube and Shells with no GL errors. Paired full-frame cost varied from -1.5 to +3.0 ms, no firm speed claim. Trial in motion in the pane. No production code changed.

NEXT: Resume full-resolution timing in stimming-wudc.

## Summary of Changes

Tom approved the right column. Storm base owns the updraft rim on WebGPU and raw WebGL2. Both funnel modes pass their local axis offset, radius fraction, optical depth and phase. Tornado uses 0.24 for Edge light and 0.82 for Updraft rim. Other hosts start with the rim off. The Clouds card shows it on the lowered wall. The guide and Wiring sample cover both settings.

The build matched the inline trial exactly on F2 at 18:18 and 19:45 (1600 x 980) and F4.5 at 19:24 (1280 x 800) in both modes. Also checked night, the rim slider, WebGPU and WebGL2 on Clouds and the toy at 375 x 812, 812 x 375 and 1280 x 800. Build, shared and Tornado types, 173 focused tests passed.
