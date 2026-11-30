---
# stimming-9x7u
title: 'Bar v3: take in Bar v2''s working parts; remove Bar v2'
status: in-progress
type: task
created_at: 2026-11-30T19:16:32Z
updated_at: 2026-11-30T19:16:32Z
---

Tom, 2026-11-30: "strip out any old bar v2 code", "bar v3 will just integrate whatever came from bar v2 and become Bar v3". Ruling of 2026-11-17: pull out all legacy bars once the rollout is done.

Facts (2026-11-30): Bar v3 (shared/signal.js) is a skin over Bar v2's build (buildBar in shared/stim.js, about 830 lines): it reads the handles that buildBar returns (choice, slider, action, setting, cover, onCover, keys, soundButton, applyToy, hideControls). Toys call that API about 450 times. The v2 layer (.stim-ui) is built and hidden by CSS. 44 toy pages name v2 classes (s2-*, stim-ui, stim2). 11 Classic pages (legacy.html) use initPage too. ?bar=v2 shows the old bar.

- [x] 1. A headless core in Bar v3 with the same handle API, no v2 markup
- [x] 2. mountSignal builds on the core; initPage returns the core's handles
- [x] 3. Remove buildBar's markup, the .stim-ui CSS and ?bar=v2
- [ ] 4. Clear v2 class names from the 44 toy pages, where they are only for v2
- [ ] 5. Check a spread of toys in the pane after each step: a choice toy, a slider toy, a settings-heavy toy, one using ui.cover, a Classic page
- [ ] 7. Remove every Classic page (legacy.html), the legacy flag and its links (Tom, 2026-11-30: sunset ALL classic variations)
- [x] 8. Toys that set Bar v2 chips (label, aria-pressed, hidden) use the action handle's label, pressed, hidden
- [ ] 6. docs/plans/bar-v3.md, DESIGN.md (the Bar v2 components), AGENTS.md lines that turn false
