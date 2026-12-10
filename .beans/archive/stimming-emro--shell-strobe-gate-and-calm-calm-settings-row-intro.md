---
# stimming-emro
title: 'Shell: strobe gate and Calm (calm(), Settings row, intro gate)'
status: completed
type: feature
created_at: 2026-11-25T20:41:40Z
updated_at: 2026-12-05T20:15:00Z
parent: stimming-0cau
---

From stimming-fibc. docs/plans/access.md section 3: calm() and onCalm() in shared/stim.js, a Calm row in Settings > Site, the Fast flashing light gate before a strobe toy (Play calm / Play as made / Always calm), the intro takes the still path under Calm. The bench (accesslab Intro tab) has the gate.

Shipped to `shared/` (awaiting Tom's browser check):
- `shared/access.js`: expanded glyphs (`g-pattern`, `g-contrast`, `g-pace`, `g-tilt`, `g-soundRisk`), `shouldGate()`, `gateItems()`, `gateHTML()`, `calm()`, `setCalm()`, `setSessionCalm()`, `onCalm()`, and session gate memory.
- `shared/stim.ts`: re-exports `calm`, `setCalm`, and `onCalm` (also typed in `shared/shell-types.ts`).
- `shared/signal.ts`: adds the `Site` group with the `Calm` (`Off / On`) row on every bar toy, synced via `onCalm()`.
- `shared/intro.ts` & `shared/intro.css`: shows the left-aligned pre-play accessibility gate when `!calm()` and `shouldGate(info.access)` with `Play calm / Play as made` and `Always calm`, and routes `access && calm()` through the still intro path.
- `shared/signal-core.ts`: ignores shortcut keys while `.intro.is-gated` is active.

## Summary of Changes

Closed in the 2026-12-05 bean audit: the work is on main (aa40e67). Any open live check moved to stimming-yg2v.
