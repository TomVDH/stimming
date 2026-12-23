---
# stimming-abjh
title: 'Shared FX: match the Albedo weather reference and assess sky, clouds and sea together'
status: completed
type: feature
priority: normal
created_at: 2026-12-22T20:14:34Z
updated_at: 2026-12-23T00:04:02Z
parent: stimming-vqjw
---

Tom approved shared standardization and assessment, 2026-12-22.
- [x] Establish the shared Albedo reference values and weather mapping.
- [x] Connect the toy and FX lab while retaining the calm lab bay.
- [x] Verify the shared inputs and assess weather, hour, deck and ocean together.
- [x] Document results and hand off for review.


## Review

The toy and lab use shared/bay-light.ts. Compare albedo/?dev with fxlab/?m=weather, ?m=daytime and ?m=clouds in .worktrees/stimming-abjh/ on port 8000. Use Wide, Storm 0.13, Fog 0, 17:10. The Dev fog scale matches the card. The player slider ends at 0.4 on that scale.

- The opening, staged dusk (18:14), June sunset (21:17) and midnight agree on the skyline, cloud shapes and lights. At night the toy reflects the windows. The lab keeps calm ripples.
- At Storm 1 the sky stays bright at 95% cover. The toy adds diagonal rain and rougher water. Fog 0.4 hides most of the skyline and lowers sea state from 0.6 to 0.456. Breaking starts above Weather 0.5.
- The lab shades the glint with deck.shade(P). The toy reflects the deck but the ocean specular term only sees wave shade. Test that gap before changing the city.
- Build, shared and scene type checks, and the Albedo TS source check pass. The root type check has the same 28 errors as main. Gobo tree and query-flags tests also fail on main. In-app checks covered the toy, both lab backends, Road, reduced motion, 1280 wide and both phone orientations.

## Wind and water assessment

- [x] Trace the controls and compare Buoy Business. Scope the shared links for stimming-4jra and the Dev links for stimming-49gz.

Storm sets mean wind speed, cover, rain, haze and the sheltered sea. Fog sets visibility, layer height and sun share. It reduces wind and chop. Hour and sun path set the light. At Storm 1, Fog 0 to 0.4 takes wind from 14 to 9.52 m/s and sea from 0.6 to 0.456. Downpour fall stays 9.6 m/s. The rain angle from vertical goes from 56 to 45 degrees.

Rain travels along (-0.8, -0.6) in world XZ (albedo/src/rain.ts). Foam drifts along (0.939, 0.343) (shared/waterscape.ts), 163 degrees away. The deck has fixed rates per layer. The toy never supplies t for weather gusts. The sea reads a level and has fixed headings. The private surfaceAt reads a 320 m patch near the eye for spray. A hull needs valid samples at its location, including the shore cut and water level.

Proposed, pending Tom: keep Weather, Fog and Hour. In shared/weather.js derive one downwind direction, mean m/s and gusted m/s at simulation time. Keep local overrides in Dev and the lab. Use the existing sea heading for the first Albedo reference. Precip uses kind for fall and wind carry for sideways speed. Fog sets extinction, wind advects banks, cloud layers use slower changes in wind, and Daytime lights all of them. The sea takes sustained wind and open-water distance. Keep existing swell through wind changes. Keep the approved sea look as the comparison (stimming-sa63).

Buoy Business: src/view/aqua/weatherfx.js integrates drift, src/engine/seastate.js keeps the old sea, src/view/aqua/boat.js samples bow, stern, sides and centre for damped motion. Flags take wind minus boat velocity. Wake follows speed through water. Test a 90 degree wind turn under steady rain: streaks turn first, fog banks drift, new chop crosses old swell and the hull rides both. Turning the camera or changing Hour must not turn the weather.

## Existing toy references for stimming-4jra

- [x] Trace existing weather links before selecting the shared reference.

Flare stack: src/sea/sea.ts gives 4 to 38 m/s before fog, with code red above 0.75. src/scene/wind.ts adds gusts and veer for rain and flame, sampled on separate clocks. Impact spray and smoke take the mean. src/ui/bar.ts sets fall thresholds at 0.45, 0.60 and 0.85. The cloud layer has separate drift. seaHeight() reads rollers and the rogue only.

Wind farm: src/main.ts maps 0 to 30 m/s to shared Waterscape, thins and moves fog, and carries gusts down turbine rows. A dry high wind is possible. Boat camera motion is synthetic. Dépanneur: src/snow/weather.ts links shared weather and DEV_WIRES to sky, fog drift, flakes and settled snow. Whiteout keeps gust history. Tarp wrap links hand gusts to cloth and rain. Sonder feeds water, precipitation and glass. Fog horn links harbour waves, rain and the pane.

Tom: Wind farm is an old toy. Keep it as historical context. Proposal: use Flare stack as the marine reference and Albedo for the sheltered bay. Both are S-tier main-shelf toys. Consult Dépanneur for existing Dev links and BB for sea memory and hull samples. Mean and gusted wind share a bearing convention and simulation clock. Wind curves and precipitation thresholds belong in presets.

PR: https://github.com/TomVDH/stimming/pull/224. Weather wind and Albedo rain trial are complete (stimming-z8ll, stimming-357d). Past Albedo skies and the lab city fix are in the same PR (stimming-mggi). Remaining direction is stimming-mrrw (cloud and fog drift).

## Summary of Changes

Shared bay lighting is wired through `shared/bay-light.ts`. Shared Weather supplies directional wind and shared Precip field carries the rain. Albedo retains its dry opening. The FX lab city now faces wall normals toward the eye and has less flat fill and glass reflection. The local archive provides six earlier lab scenes and eight toy versions.

PR #224 is stacked on #221 and is open for review. No further edits were needed at wrap-up.
