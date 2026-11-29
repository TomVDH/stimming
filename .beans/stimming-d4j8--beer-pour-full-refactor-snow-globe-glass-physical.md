---
# stimming-d4j8
title: 'Beer pour: full refactor (Snow globe glass, physical pour model)'
status: in-progress
type: task
priority: normal
created_at: 2026-11-29T05:17:01Z
updated_at: 2026-11-29T05:30:59Z
---

Tom, 2026-11-28: "full refactor bro, investigate the physics of beer being poured in a glass, take after snow globe's sphere glass shader". Glass: the whole Snow globe recipe. Scope: rebuild render and pour; keep catalogue, bar, sound, shot. Physics: probe 1 (formula model) and probe 2 (live fluid solver) on the shared, renewed geometry; Tom compares. Real beer names stay. Shared checkout, commits on main (side-session rule).

- [x] 0. Split: shader strings, vessel maths and helpers are modules; dead state removed (pour.gain, bot.mouth, uChill, uMistAge); no look change. The scene and model code leaves index.html in the stage that rewrites it.
- [x] 1. Glass: physical transmission shell, stem and foot, studio env (Tom: "Yes, next stage")
- [x] 2. Rim shell (0.28, power 5); bloom unchanged (Tom: "Yes, next stage"). Tom asks for a before and after sheet per stage: docs/qa/beer/r15 onward.
- [ ] 3. Prints and lacing as decals
- [ ] 4. Wet glass on the new material
- [ ] 5. Probe 1: formula pour model (conserved head, bubble cloud, glugs, tilt)
- [ ] 6. Probe 2: live fluid solver behind ?model=fluid; Tom picks
- [ ] 7. Docs, QA captures, summary
