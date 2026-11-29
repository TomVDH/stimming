---
# stimming-vz5b
title: 'Signal: one shared ribbon tray (Bar v3 Tray)'
status: in-progress
type: feature
priority: normal
created_at: 2026-11-29T04:51:39Z
updated_at: 2026-11-29T05:31:45Z
parent: stimming-a5rs
---

Standardize tray menus in the Signal design language. Lift Star Chart's ribbon into shared/signal-tray.js and .css, wired through the tray: spec in shared/signal.js. Tom's yes for the shared change: 2026-11-28. No worktree: the brief says share the main checkout.

## Checklist
- [x] Docs: Tray section in docs/plans/bar-v3.md, DESIGN.md (replace Bar v2 tray line), GLOSSARY.md
- [x] Code: shared/signal-tray.js and shared/signal-tray.css; tray.ribbon in signal.js; Prism grid tray keeps working
- [x] Port Star Chart, no visual change; Tom's look
- [x] Port Sorting (drop focus ring on arrows); Tom's look
- [x] Port Cauldron (honour group); Tom's look
- [x] Port Fruit (drop hardcoded picked colour, unused tray-glyphs.js); Tom's look
- [ ] Port Pop field (drop opaque box, 1px borders, hardcoded picked colour); Tom's look
- [ ] Remove the .sg-pick stopImmediatePropagation hack in all four

## Notes

- 2026-11-28: Star Chart port checked live in the pane: open by button and S, keys, Escape, a pick, the rail hides, no console errors. Prism's grid tray still opens. Waits for Tom's look before commit.
