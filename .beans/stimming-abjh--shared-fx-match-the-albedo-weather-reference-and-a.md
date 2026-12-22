---
# stimming-abjh
title: 'Shared FX: match the Albedo weather reference and assess sky, clouds and sea together'
status: in-progress
type: feature
priority: normal
created_at: 2026-12-22T20:14:34Z
updated_at: 2026-12-22T20:33:12Z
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

NEXT: Tom reviews the comparison and decides on cloud shadow for the shared ocean. Open a scoped PR once origin/main includes the local FX lab dependencies (010fdcd9a, 71030e9dd). Review before merge.
