---
# stimming-z8ll
title: 'Shared Weather: extract directional wind from Flare stack for Albedo'
status: completed
type: feature
priority: normal
created_at: 2026-12-22T22:50:19Z
updated_at: 2026-12-22T23:04:01Z
parent: stimming-vqjw
---

First part of stimming-4jra. Tom agreed to the shared weather direction. Flare stack is the marine reference. Preserve its existing response.
- [x] Define and check mean and live wind in world coordinates.
- [x] Use shared Weather in Flare stack and verify against its previous outputs.
- [x] Document handoff for the sheltered bay.

## Summary of Changes

Shared Weather owns the offshore speed curve, code red, the default heading and `windAt(mean, { direction, t, gain })`. Direction points downwind in world XZ. Omit `t` for mean velocity. Supply simulation seconds for gusts and veer. The scalar `weather()` API keeps its original gust. Do not apply both gusts.

Flare stack uses the mean for blast smoke and rogue impact spray. The flame and precipitation retain their separate clocks. The sea recipe uses the same code red curve. Waterscape keeps its original foam drift and spray response. Its spray speed still uses the offshore curve without the toy's fog multiplier. Dev Storm and Fog follow the player controls and export through Copy FX.

Build, 59 focused tests and both shared and Flare stack type checks passed. The root check has the same 28 errors as the baseline. All 363,600 sampled wind vectors matched the old bundle exactly. Old and new daytime renders at 928 x 688 matched pixel for pixel at opening, rain, code red, fog and calm with reduced motion, a fixed seed and matching frame counts. Checked Dev restore, normal player isolation and controls at 1280 x 800, 375 x 812 and 812 x 375. Cleared QA storage and removed the comparison frames.

## Sheltered bay handoff

NEXT: In Albedo, feed `bayWeather(storm, fog).wind` to `windAt` as the mean. It already includes shelter's weather curve and fog. Keep the 0.13 opening and existing precipitation thresholds. Start with the bay's current rain heading (-0.8, -0.6). Sample one simulation clock and integrate horizontal velocity over each step so a turn cannot teleport the drops. Each kind keeps its fall speed and wind carry. Test a 90 degree turn under steady rain with camera and hour independent.

Later: use filtered wind for fog and cloud drift. Keep visibility and light tied to fog, cover and Daytime. Drive local chop and spray with the new heading and fetch, keep old swell through the turn, and sample both wave systems at the hull as in Buoy Business. These links are pending in stimming-4jra.
