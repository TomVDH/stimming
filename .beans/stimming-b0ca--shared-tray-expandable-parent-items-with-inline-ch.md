---
# stimming-b0ca
title: 'Shared tray: expandable parent items with inline children'
status: in-progress
type: feature
priority: normal
created_at: 2026-12-08T02:24:19Z
updated_at: 2026-12-08T04:05:59Z
---

Add optional nested children to Signal Stim ribbon tray items. Parent selection stays a separate tile action from its keyboard-accessible expand control. Expanding one parent reveals its children inline and collapses another expanded parent. Planetarium adopts it for moons in its own bar bean.

## Checklist

- [x] Add optional recursive children to tray items
- [x] Keep parent selection separate from an accessible expand and collapse button
- [x] Reveal one parent branch inline and collapse sibling branches
- [x] Expand the selected item's parent when the tray syncs
- [x] Wire Planetarium's moon arrays as World tray children
- [x] Update tray and Planetarium documentation
- [x] TypeScript check: shared tsconfig, exit 0
- [x] TypeScript check: Planetarium tsconfig, exit 0
- [x] npm build, exit 0
- [ ] Tom reviews the expanded World tray live


## Tom review, 2026-12-07

Tom: the expand is unwieldy and off the design. The 44 px floating chevron is now a 22 px tab on the parent tile, as tall as the tile: the child count in tray-name caps over a small arrow, the tiles' white flash, the ink bar on focus. The children lose their hairline; the tab parts them.

- [x] Restyle the expand as a slim tab in the tile voice
- [ ] Tom reviews the new tab live


- [x] Children stand on the parent baseline; no hairline on the tab (screenshot check, port 8001)


- [x] Tom: pips for the moon count, pressing them opens the expander. Done: one pip per child, ring shut, filled open.


- [x] Tom: pips level with the planet picture, a soft lighter band behind the moons, the Signal flash on open


- [x] Tom (Opus turn): pips as a row under the parent name; the band lands with the Signal sg-box beat, stepped at UI_FPS (checked: 33 ms steps); CSS keyframes removed


- [x] Tom: a thin frame round the moons in place of the lighter band


- [x] Tom: no frame round the children
- [x] Tom: a pick flashes its tile (sg-box, 6 frames at UI_FPS) before the tray shuts
- [x] Tom: the tray opens and shuts on the Signal sheet beat (SHEET_OPEN, SHEET_CLOSE); CSS keyframes gone
- [x] Standard written: docs/plans/bar-v3.md Beats, DESIGN.md Tray (Tom, 2026-12-07)
- [x] Checked Planetarium and Star Chart on 8001: 33 ms steps, no console errors
- [ ] Commit as a shell change: worktree, PR, /code-review (shared/AGENTS.md)


- [x] Tom: two fixed slot sizes (main, child) in three steps (>1100, 641-1100, <=640); names on one line with an ellipsis. DESIGN.md Tray, Slots.
- [ ] Tom checks the slots at 375 x 812 and 812 x 375


- [x] Committed 4d22beef. It went to main, not a PR (the worktree branch tracked origin/main); Tom, 2026-12-07: "its ok".
