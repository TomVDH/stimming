---
# stimming-as4a
title: 'Shell: unify typography tokens, fonts, weights, tracking, and Help page 2 caps'
status: completed
type: task
priority: normal
tags:
    - toy:starchart
created_at: 2026-12-02T16:41:04Z
updated_at: 2026-12-14T20:13:34Z
---


Unify typography across the shell and site after Tom's 2026-12-02 approval.\n\n- [x] Centralize B612 and Iosevka Term Slab @font-face rules in shared/fonts/fonts.css and expose --sans and --slab in shared/stim.css\n- [x] Remove global heading !important override in shared/stim.css and counter-overrides across annex, starchart, and credits\n- [x] Drop 'Iosevka Term Slab Nerd Font' and local() fallbacks across shell, intro, labs, and referencing toys\n- [x] Snap B612 weights to real files (400 and 700), standardize tracking stops, and set Help page 2 (.sg-how-row) to uppercase\n- [x] Update DESIGN.md, docs/plans/bar-v3.md, and shared/AGENTS.md\n- [x] Run npm run build, npm run check, and node --test, then commit and push via tools/commit.sh

## Summary of Changes\n\n- Centralized all B612 (400, 700) and Iosevka Term Slab (400, 500, 700, 800) @font-face rules into shared/fonts/fonts.css and loaded it from shared/stim.css, shared/intro.css, and index.html.\n- Exposed --sans, --slab, --track-bar (0.06em), --track-label (0.14em), and --track-display (-0.02em) on :root in shared/stim.css and index.html.\n- Removed the global heading !important override in shared/stim.css and all counter-overrides in shared/annex.css, starchart/article.css, and credits/index.html, resolving the annex .ax-attr h2 casing collision.\n- Dropped 'Iosevka Term Slab Nerd Font' and local() font-face fallbacks across shared/intro.css, shared/intro.ts (rebuilt shared/intro.js), shared/signal.css, shared/signal-tray.css, starchart, accesslab/panels/intro.js, introlab, serieslab, shadyos, benelux, trainride, and observatory.\n- Snapped B612 weights to real 400/700 files, standardized tracking stops, and set Help page 2 (.sg-how-row) to uppercase in shared/signal.css.\n- Updated DESIGN.md, docs/plans/bar-v3.md, and shared/AGENTS.md.
