# Zena Wash, phase 3 (the jet's look and the tether) Implementation Plan

Status: active · Bean: `stimming-5j4s` · Design: `docs/plans/zena-wash.md` (Jet, Tether)

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans.

**Goal:** The jet reads as real water: a bright fan sheet that breaks into drops, ricochet spray and mist at the wall, sunlit bloom. A hose runs from a reel cart on the pavement to the drone.

**Architecture:** `jet.js` owns the sheet mesh and feeds `shared/splash.js` (drops, mist plumes; no shared change). The fluid-smoke mist (`stimming-y5dy`) waits for Tom's yes. `tether.js` owns the cart and a tube rebuilt in place each frame. Bloom: EffectComposer with the shared `bloomPass` and `OutputPass`, as Sonder.

## Review Focus
1. Splash particles show in front of the wall, not through it (depth test on).
2. Bloom does not wash the whole facade: only sun glints and spray bloom.
3. The hose never dips under the pavement.
4. Idle sleep still works: no particles emit while the jet is off.
5. Touch: half the particles.

### Task 1: Tether (`tether.js`)
- `hoseCurve(a, b, sag, sway, n) -> [x, y, z][]`: n points; ends exact; parabola sag; sway offsets the middle sideways; y never below 0.03.
- Tests: `hose ends at the cart and the drone`, `hose sags below its chord and stays above the pavement`.
- `createTether(scene)` -> `{ update(dt, drone) }`: a reel cart and a 6-sided tube, positions updated in place.

### Task 2: Jet (`jet.js`)
- `fanCorners(nozzle, hit, angle, half) -> number[12]`: the sheet quad, nozzle edge 2 cm wide.
- Test: `fan sheet spans the footprint at the wall`.
- `createJet(scene, { sunDir, sunCol, sky, fog, fogL, touch })` -> `{ update(dt, t, shot | null), resize(w, h) }`. A shot is `{ nozzle, hit, angle, half }`.
- Sheet shader: streaks running out from the nozzle, torn into drops over the last third, forward scatter of the sun.
- Splash: mist plumes at the hit (windage 2.6: they sink slowly and drift), ricochet drops off the wall, drops shed from the sheet's edges.

### Task 3: Bloom and wiring (`main.js`)
- Composer: RenderPass on a half-float target, `bloomPass` (threshold 1.0, strength 0.35, radius 0.5, dirt 0.4), OutputPass.
- Replace the placeholder jet; add the tether; feed the shot; resize the composer and the jet.
- `npm test`; commit; Tom looks.
