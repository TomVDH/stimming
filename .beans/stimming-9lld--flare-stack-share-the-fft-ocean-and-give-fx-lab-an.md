---
# stimming-9lld
title: 'Flare stack: share the FFT ocean and give FX lab an ocean card'
status: in-progress
type: feature
created_at: 2026-12-09T22:39:11Z
updated_at: 2026-12-09T22:39:11Z
---

Extract the reusable GPU FFT ocean engine from flarestack/src/sea, preserve both Flare Stack sea and spike-water callers, and give FX lab a real FFT-ocean card instead of confusing it with the analytic shared/water.js surface. Keep sea spectrum, hero rollers, rogue wave and rig-leg foam local to Flare Stack. New shared TypeScript module plus one reference FX card; worktree and PR. Tom asked to start with water on 2026-12-09, after clarifying item 3 is the FFT ocean and item 4 is post-processing, not Railgun.
