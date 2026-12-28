---
# stimming-r1e4
title: 'Explosion, nuclear desert: the cap keeps billowing upward, no flat pancake'
status: completed
type: task
priority: normal
created_at: 2026-12-25T00:43:54Z
updated_at: 2026-12-25T00:48:03Z
---

Tom, 2026-12-24: 'nuclear desert is really strong -- but it ends up becoming a very flat pancake ultimately -- we want the top of the clouds to continue billowing up'.

Tom, same day, on Nuclear, ocean: 'the nuclear [o]cean one is also really stro[n]g -- v good stem and the contrails around the shroom -- incl stem shrouds etc'. So its look stays as it is: the change here is for desert alone.

## Summary of Changes
The rise stopped hard at one height and the gas lost its heat there, so the cap could only spread. Desert now stops softly (`lid` 0.3), and two new knobs in `shared/explosion.ts` do the rest: Stabilisation strength, and Latent heat (`boil`), which warms the cap in patches so new towers push up, and thickens the cloud so it does not thin out. The top of the smoke climbs from slice 70 at 14 s to 80 at 73 s; before, it stood still. Every other kind keeps `lid` 1 and `boil` 0, so Ocean looks as Tom approved it.
