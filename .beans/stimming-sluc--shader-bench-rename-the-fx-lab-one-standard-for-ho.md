---
# stimming-sluc
title: 'Shader bench: rename the FX lab, one standard for how modules connect'
status: in-progress
type: epic
priority: normal
created_at: 2026-12-25T01:56:13Z
updated_at: 2026-12-25T02:05:39Z
---

Tom, 2026-12-24: 'We will be renaming the FX card shared bench ... to the shader bench. This will just be a very interconnected set of modules, shader modules that can be combined to create effects ... we still haven't quite standardized how ... several shader modules who are often known to work together, how do they click together? What is their interoperability? How to keep things optional'.

Plan approved by Tom, 2026-12-24. Sits beside stimming-vmj5 (FX ONE) and stimming-vqjw (Environment system).

Tom's answers: full rename with a redirect; Sky and weather is the first system; words are bench, card, module, system; a Wiring tab with facts only, guides in docs/guides/.

- [x] 1 Rename fxlab/ to shaderbench/ (gate: clean fxlab/ in the main checkout)
- [ ] 2 Standard text: Signals, Systems, Module shape, Wiring tab
- [ ] 3 Types and test: shared/signals.ts, FxSpec fields, FxSystem
- [ ] 4 Sky and weather fronts get role, takes, gives, partners
- [ ] 5 shared/system-skyweather.ts with systemRows() and a test
- [ ] 6 Wiring tab on the bench. Tom looks
- [ ] 7 Systems view; All together retires. Tom looks
- [ ] 8 Guides and the module reference
- [ ] 9 Tidy the bench
- [ ] 10 Next systems, one at a time, each after Tom's yes
