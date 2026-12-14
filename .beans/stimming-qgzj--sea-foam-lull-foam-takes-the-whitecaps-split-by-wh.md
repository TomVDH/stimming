---
# stimming-qgzj
title: 'Sea foam: Lull foam takes the whitecaps; split by what breaks and what stays'
status: completed
type: bug
created_at: 2026-12-14T04:52:18Z
updated_at: 2026-12-14T04:52:18Z
---

Tom, 2026-12-14: 'the lull foam takes the whitecaps too ... bleu is new foam waves -- just STRAIGHT lines ... purple follows the curve of more subtle foam on actual simulated peaks of the waves .. THAT FOAM LOOKS GREAT ... the valleys in between look faded and hazy BC THERE IS A LOT OF INTERSTITIAL FOAM that rolls backwards (so it rides on the sim) and IS NOT UNDER THE CURRENT CONTROL'.

## Summary of Changes

v14 split the foam by height, so the whitecaps between the rollers (Tom's purple) fell under Lull foam. v15 splits it by kind, with no height test:
- Crest foam: roller caps, the FFT fold whitecaps, the crest heads (purple, green).
- Lull foam: roller trails (sp.y, Tom's blue straight streaks: each roller's trail behind its crest), the Field's laid foam, the FFT foam memory, code-red spume. This is the haze in the valleys.
The trail is not new: it came with Flare stack's sea (ecf670585, 2026-12-09). vLift and onCrest are gone. Card tips say what each row takes. Sea v15.
