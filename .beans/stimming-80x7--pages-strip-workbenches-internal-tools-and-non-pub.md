---
# stimming-80x7
title: 'Pages: strip workbenches, internal tools, and non-public routes from prod'
status: completed
type: feature
priority: high
created_at: 2026-11-26T22:23:50Z
updated_at: 2026-12-09T01:33:35Z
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
- [x] Run build, assembler, manifest tests, minify dry-run and the full available checks
- [x] Merge the feature PR

## Out of scope here

- Removing `?style=brut`: shared/menu change, own bean and Tom's yes
- Gating shell/menu flags to localhost: still pending Tom's go-ahead
- Stripping non-HTML asset folders such as `bake/`, `qa/` or `flip/`: needs a separate audit
- Individual toy QA and tuning params: unchanged


## Summary of Changes

Added `tools/assemble-site.mjs`: a dependency-free public-route assembler driven by `toys.json`. It ships every real main-shelf, Lab and Archive toy root, the three locked nested pages, credits and shared assets. It excludes workbenches, unlisted drafts, non-allowlisted toy HTML, sources, dev directories, fontflip and the internal loop sheet. Local dev is unchanged.

Pages now calls the assembler after the TypeScript build. The menu wrapper, updates.json generation, optional minification and artifact upload are preserved. `_site/` is git-ignored.

Verification: build passed; manifest tests 2 of 2; real assembly produced 2,660 public files and reported nine folderless toy keys; minifier dry-run passed; type check passed 98 projects with 0 errors; full Node suite passed 843 of 845, with only `stimming-2e6m` and `stimming-56vl` failing.

Shared query-flag behavior is unchanged. `?style=brut` removal and localhost gating remain separate shared-file work requiring Tom's approval. PR #139 merged.
