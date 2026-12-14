---
# stimming-3hni
title: 'Sea foam: drawn foam off; only foam from the simulated sea'
status: completed
type: task
created_at: 2026-12-14T05:42:45Z
updated_at: 2026-12-14T05:42:45Z
---

Tom, 2026-12-14: 'TAKE OFF ANY NON SIM EFFECTS -- IF IT AINT A TEXTURE RESPONDING TO THE DYNAMICS OF THE OCEAN WE DONT WANT IT'.

## Summary of Changes

Of the ten foam parts, three are drawn patterns, not read from the FFT sea: roller caps (a phase band along each Gerstner roller), spume (fbm streaks down the wind) and lace holes (a noise net). FOAM_DRAWN in shared/waterscape.ts lists them; they start off in every waterscape (FX lab, Flare stack) and on the card. A host can still turn one on. The seven left read the sea: fold wash, old foam, field foam, the three head parts, and the veil from their amount. Checked: the card reads Sea v22 with those three boxes off. Sea v22.
