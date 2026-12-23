---
# stimming-357d
title: 'Shared Weather: carry Albedo rain on the bay wind'
status: completed
type: feature
priority: normal
created_at: 2026-12-22T23:22:13Z
updated_at: 2026-12-22T23:28:13Z
parent: stimming-vqjw
---

Tom agreed to connect Albedo precipitation to shared directional wind after Flare stack. One toy and one visible change. Part of stimming-4jra.
- [x] Share the smooth rain response and drift using the existing Precip field.
- [x] Drive Albedo drops and streaks from shared wind on the sea clock. Keep the dry opening and fog attenuation.
- [x] Verify turns, drift continuity, fall speed, fog, camera, hour, reduced motion and the opening.

## Summary of Changes

Albedo samples the shared gust and veer on sea time. The bay keeps its prevailing XZ heading (-0.8, -0.6) and uses the fogged mean once. Shared Precip field blends the existing drop curve, carries rain at 60% of the wind and a downpour at 80% as in Buoy Business, and integrates travel with the same velocity used for streaks. Precip Dev rows follow Storm and hold overrides through Fog.

Build, shared type check and 49 focused tests passed. Root diagnostics match the baseline (28 errors). Strict Albedo diagnostics also match the baseline, all in shared city JS. The in-app browser showed zero pixel differences at the dry opening (493,984 pixels, fixed seed, reduced motion). In a downpour, a 90 degree wind turn changed the velocity from (-8.014, -7.819) to (7.819, -8.014) m/s without shifting the field. Camera and hour kept that vector. Fog 0.4 cut it to 68%, still 23,400 drops falling at 9.6 m/s. Checked live drift, the still clock, player and Dev at 1280, 375 x 812 and 812 x 375. Restored the prior Dev values and removed QA frames.

NEXT: Let cloud and fog drift take the filtered bay wind, keeping the lighting and dry opening as references. The lab Weather card still shows the calm bay without the toy rain pass.
