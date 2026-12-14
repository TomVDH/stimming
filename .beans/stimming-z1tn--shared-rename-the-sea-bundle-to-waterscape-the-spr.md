---
# stimming-z1tn
title: 'Shared: rename the sea bundle to waterscape, the spray mask to spraymask'
status: completed
type: task
priority: normal
created_at: 2026-12-14T01:27:33Z
updated_at: 2026-12-14T01:53:44Z
---

Tom, 2026-12-14: 'yes to the standard'. Focused renames per docs/standards/shared-fx.md.

- [x] shared/seascape.ts -> shared/waterscape.ts; createSeascape -> createWaterscape
- [x] shared/stormmaps.ts -> shared/spraymask.ts; stormMaps() -> sprayMask(); tex/storm-spray.jpg -> tex/spray-mask.jpg
- [x] Callers: albedo, flarestack, fxlab, tests, build, tsconfigs, .gitignore
- [x] Docs: shared/AGENTS.md, fxlab/AGENTS.md, GLOSSARY.md, shared-fx.md, toy docs, CREDITS, credits page
- [x] Type check, build, tests; Ocean card, Flare Stack and Albedo load clean

## Summary of Changes

The sea bundle is `shared/waterscape.ts` (`createWaterscape`); the spray mask loader is `shared/spraymask.ts` (`sprayMask()`, `tex/spray-mask.jpg`). The parts keep their `ocean-*` names. GLOSSARY gains Waterscape. Type check, build and the sea tests pass; the Ocean card, Flare Stack and Albedo load with no errors.
