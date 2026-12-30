---
# stimming-xynf
title: 'Dev sheet: a tree of system, module and section, with search, a changed filter and a reset for each module'
status: completed
type: feature
priority: normal
created_at: 2026-12-28T19:55:32Z
updated_at: 2026-12-29T23:22:15Z
parent: stimming-sluc
---

Tom, 2026-12-28: 'Plan the tree'. Before it: 'I have stacks and stacks and stacks of like kind of grouped settings. There is no real way to kind of like neatly organize or deal with them.'

The plan: docs/plans/dev-sheet-tree.md. Nothing is built. Each step needs Tom's yes.

- [x] Step 1: the tree maker, with its test (no change in look)
- [x] Step 2: the sheet draws the tree, on the trial toy only (built on feature/stimming-xynf, stimming-kz15; Tom looks)
- [x] Step 3: changed marks and the Changed filter (built on the branch; Tom looks)
- [x] Step 4: search
- [x] Step 5: Reset for each module
- [x] Step 6: on for every toy; DESIGN.md, controls.md and shared-fx.md follow

2026-12-29: joined with main (three shared files, both sides kept). Albedo's sheet, the marks, the Changed switch and set back work in a cloud browser; Fireworks and Prism keep the flat list. Draft PR open. Tom looks at steps 2 and 3 before step 4.
Seen: the open line's chevron is almost invisible on its white box.

2026-12-29: Tom: 'Looks good'. Steps 2 and 3 merged (PR 264). Step 4 built: a search field in the sheet's head, on Albedo only. Tom looks.

2026-12-29: Tom: 'go'. Step 4 merged (PR 265). Step 5 built on Albedo; for every toy, a value with its unit stays on one line and the open line's chevron shows on its white box. Tom looks.

2026-12-29: Tom: 'Go how expensive for all toyz'. Step 5 merged (PR 271). Step 6 built: the tree in every toy, `devTree` removed from the spec. A row's start is the value the toy gives, so Prism, Fireworks, Neon and Gas giant no longer read as changed. ShadyOS opens with ?dev again: its rows have no id. Tom looks.
Left for other beans: toys with many rows in no group (Carpark 35, Tarpwrap 33, Pottery 29, Sorter 26).

2026-12-29: Tom: 'GO'. Step 6 merged (PR 272). All six steps are on main.
