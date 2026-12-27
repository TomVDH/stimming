---
# stimming-vyxa
title: 'Tornado alley: restore the sunlit funnel rim and storm contrast'
status: in-progress
type: bug
priority: normal
created_at: 2026-12-27T06:24:18Z
updated_at: 2026-12-27T06:55:16Z
parent: stimming-dwwg
---

Tom: the funnel rim light looks tempered, with regressions in the look. Compare the pre-Storm base and current march with the same time, exposure and funnel. Restore separation without changing the resolution.

- [x] Isolate the regression.
- [x] Show Tom the fix in matched lighting.
- [x] Check the live look, timing and both funnel modes.
- [x] Tom approved the trial for the shared implementation.
- [ ] Put the rim in Storm base on both backends and set the Tornado preset.
- [ ] Compare against the trial and verify the controls.

Matched crops at 18:18 (20 degrees) and 19:45 (105 degrees) show that the new grazing term lifts the whole background behind the sunlit funnel. The old and new funnel scattering code is identical. The earlier shader swap missed the Tube-only uniforms on the old program. The corrected comparison registers each variant as the active Tube program before drawing.

Browser trial: Storm base edge light 0.24. Extra direct scatter on the sun-facing outer wall, weighted by view angle, optical depth and the existing sun phase. The core, dust and night keep their shade. Compared three F4.5s in Tube and Shells with no GL errors. Paired full-frame cost varied from -1.5 to +3.0 ms, no firm speed claim. Trial in motion in the pane. No production code changed.

NEXT: Apply the approved preset in the shared Clouds part and check the result against the trial.
