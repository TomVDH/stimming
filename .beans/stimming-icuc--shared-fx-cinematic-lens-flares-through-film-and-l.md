---
# stimming-icuc
title: 'Shared FX: cinematic lens flares through Film and Lens on Albedo'
status: in-progress
type: feature
priority: normal
created_at: 2026-12-22T06:27:44Z
updated_at: 2026-12-22T09:12:43Z
parent: stimming-vmj5
---

Tom asks for much higher quality lens flares across Film and Lens.

- [x] Inspect the existing lens on Albedo and the chart.
- [x] Improve the shared optical response on both backends.
- [x] Set up Film and Lens to demonstrate the result.
- [x] Verify controls, rendering and tests.
- [ ] Tom reviews the look.

## Review

Film and Lens open on the same Albedo lamp at 19:12. Key light resolves a narrow diffraction core and a wider skirt. Source size spreads and dims each reflection. The barrel clips the pupil and shades lights outside the frame. Film and Lens share the gallery (stimming-dhii): 16 original styles, 28 toy looks and a separate diffraction picker. The controls carry the shot between cards.

Checked WebGPU and WebGL2 on Albedo and chart. Checked light 2 overrides and Follow All, Film and Digital, and 1280 x 800, 375 x 812, 812 x 375 layouts. Build, 162 Film/FX/flare tests and scene and shared type checks pass. Full suite: existing devwires, gobo and query-flags failures. Main reproduces all 28 root TypeScript diagnostics.

## Pull request

- [x] Prepare and push [PR #214](https://github.com/TomVDH/stimming/pull/214) for review against main. The review branch is feature/stimming-icuc-review. It includes the two Albedo prerequisites and three flare changes, without the other 18 unpublished commits.

The eight optical profiles (stimming-dner) bring glass, aperture and coating into the shared gallery. Build, shared and scene type checks and 166 targeted tests pass on the review branch. The three full-suite failures reproduce on origin/main at 3db661d14. Root TypeScript output matches that base exactly.

NEXT: Tom reviews PR #214. Open http://localhost:8000/.worktrees/stimming-icuc-pr/fxlab/?m=lens or ?m=film. Use Styles, Optical profiles on Albedo.
