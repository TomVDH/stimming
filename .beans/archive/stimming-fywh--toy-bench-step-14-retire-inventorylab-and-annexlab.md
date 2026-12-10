---
# stimming-fywh
title: 'Toy bench step 14: retire inventorylab and annexlab'
status: completed
type: task
priority: normal
created_at: 2026-12-06T21:33:52Z
updated_at: 2026-12-06T21:34:28Z
parent: stimming-ls6f
---

Tom, 2026-12-06: "Yes, retire both" (question C, first part).

- [ ] inventorylab/ redirects to the desk's Feedback tab, keeping the toy in #id
- [ ] annexlab/ redirects to the desk; round2.html and sheet.html go
- [ ] Docs that name them say so (AGENTS.md, PRODUCT.md, accesslab/AGENTS.md, plans)
- [ ] Pane check
- [x] Commit

## Summary of Changes

- inventorylab/index.html: a redirect to accesslab/?toy=<id>&tab=feedback; #id carries the toy.
- annexlab/index.html: a redirect to the Feedback tab; round2.html and sheet.html deleted (in git history).
- Drafts keep the stimming.inventory.<id> keys.
- Doc lines fixed: AGENTS.md, PRODUCT.md, accesslab/AGENTS.md, feedback.js comment, docs/plans/annex.md, docs/inventory-stack.md, docs/plans/toybench.md.
- Still open in question C: menulab/signal.html and serieslab's four rejected pages.
