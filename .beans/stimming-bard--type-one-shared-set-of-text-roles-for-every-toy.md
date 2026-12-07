---
# stimming-bard
title: 'Type: one shared set of text roles for every toy'
status: completed
type: task
priority: normal
created_at: 2026-12-07T04:09:50Z
updated_at: 2026-12-07T04:20:24Z
---

Tom (2026-12-06): "we need reusable font and text components EVERYWHERE". Define one small set of named text roles (tokens plus sg- classes) in shared/, shown first in the type lab, so toys stop hand-rolling font stacks, sizes, weights, halos and strokes. B612 and Iosevka Term Slab only.

- [x] Audit: text roles in use and where each drifts
- [x] Propose the role set (family, weight, size, line height, tracking, case, edge)
- [x] Show the roles live in the type lab over a dark stage and a bright star
- [x] Tom's verdict: label form is B612 400, first letter capital (Tom, 2026-12-06: "B612, first cap"). Yes for shared/ still open.
- [x] After Tom's yes: shared tokens and classes, through tools/commit.sh (Tom, 2026-12-06: "Yes, move them"; shared/type.css)
- [x] DESIGN.md and shared/AGENTS.md lines that describe them
- [x] Note to the Star Chart session (stimming-oujn): classes to adopt

## Audit (2026-12-06)

- 89 distinct slab `font:` shorthands, 60 on B612, 44 letter-spacing values, 86 files that spell a stack by hand, 6 own `--halo` copies.
- B612 ships 400 and 700 only; 315 rules ask it for 500, 600 or 800.
- Name: Star Chart B612 700 caps halo; `shared/catalog/` slab 800 with stroke (breaks the Stage Text Edge Rule).
- Label: three forms (B612 400 first cap; B612 700 caps 0.1em; slab 700 caps 0.14em).
- Read: Star Chart slab 400 15px; catalog B612 14px+; annex B612 17px.

## Proposal

Lab draft `accesslab/type-roles.css`, live at `accesslab/roles.html`: ten `tx-` roles in a `.tx` scope (name, kind, aside, label, value, head, read, hint, key, note). Tokens `--tx-base`, `--tx-name`, `--tx-read`, `--tx-label-ink`, `--tx-halo`, `--tx-acc`. Open: the label form (B612 or slab caps).

## Summary of Changes

- `shared/type.css`: ten `tx-` roles in a `.tx` block, with `--tx-` tokens. A toy opts in. No toy uses it yet.
- `accesslab/roles.html`: the bench, with a dark sky and a bright star.
- DESIGN.md (Text roles, drift row 4, the log), shared/AGENTS.md, accesslab/AGENTS.md.
- Star Chart (stimming-oujn) has the class map and is the first user. Planetarium and Deep Field follow.

## Change (2026-12-06, later)

Tom: "follow annex but retain same font size here -- lets make labesl and headings iosevka"; heads "Slab 800 caps". tx-read is B612 400 at 15 px; tx-label is Iosevka Term Slab 400, first letter capital; tx-head is unchanged. Tom confirmed here: "Yes, apply them".
