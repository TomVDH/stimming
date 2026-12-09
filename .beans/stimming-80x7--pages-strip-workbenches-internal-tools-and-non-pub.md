---
# stimming-80x7
title: 'Pages: strip workbenches, internal tools, and non-public routes from prod'
status: in-progress
type: feature
priority: high
created_at: 2026-11-26T22:23:50Z
updated_at: 2026-12-09T01:00:28Z
parent: stimming-51dy
---

Strip non-public routes from the GitHub Pages artifact while keeping the whole checkout available in local dev. Plan: `docs/plans/pages-prod-strip.md`. `stimming-z9je` is merged into this bean.

The locked plan supersedes the old checklist: Lab toys stay deployed, `?dev` stays in prod, and shared query-flag changes need their own bean and Tom's yes.

## Route checklist

- [x] Add a dependency-free assembler with an explicit root, toy, credits and shared allowlist
- [x] Include every `toys.json` key with a real folder, including Lab and Archive toys; report keys without folders
- [x] Allow only each toy root page and the three locked nested pages: East Van postcards, Observatory sim, TV tree channels
- [x] Exclude sources, Markdown, `src/`, `archive/`, `protos/`, `dev/`, `stages/`, `shared/fontflip.js`, and `shared/loops/sheet.html`
- [x] Preserve the menu wrapper, updates.json generation, optional minification and artifact upload
- [x] Add fixture and real-manifest tests
- [ ] Run build, assembler, manifest tests, minify dry-run and the full available checks
- [ ] Merge the feature PR

## Out of scope here

- Removing `?style=brut`: shared/menu change, own bean and Tom's yes
- Gating shell/menu flags to localhost: still pending Tom's go-ahead
- Stripping non-HTML asset folders such as `bake/`, `qa/` or `flip/`: needs a separate audit
- Individual toy QA and tuning params: unchanged
