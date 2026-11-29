---
# stimming-8qlb
title: 'Toy bench: speed pass'
status: in-progress
type: task
priority: normal
created_at: 2026-11-29T07:36:50Z
updated_at: 2026-11-29T07:43:18Z
parent: stimming-0cau
---

Make the toy desk (accesslab/) faster with no visible change. Plan: ~/.claude/plans/i-want-a-sensivle-glowing-hummingbird-of-1dc2cd4c-b44f-43a0-a21d-ca27f78cc2ec.md, part A.

- [x] Cache the touched flag per toy; the strip marks instead of rebuilding
- [x] Debounce refresh while typing: skipped; a keystroke costs 2 ms
- [x] Set up panels side by side (lazy setup breaks the strip marks)
- [ ] Load frames only when needed; fix the Feedback menu-frame race
- [ ] Replace polls; stop idle loops
- [ ] Fix Intro judge hiding the saved inventory record

## Baseline (in-app pane, hidden, so sync time and long tasks only)

| Tab | Sync per step | Long tasks per step | Fetched per step |
|---|---|---|---|
| Icon | 43 to 57 ms | 0 to 120 ms | 0 |
| Feedback | 26 to 28 ms | 212 to 224 ms | 1.5 MB |
| Intro | 7 to 13 ms | 0 | 0 |
| Share | 7 to 17 ms | 0 | 1 KB |
| Annex | 53 to 59 ms | 53 to 59 ms | 0 |

## Results

- Touched cache: a step on Share takes 1.2 to 1.8 ms (was 7 to 17); YAML 1.3 to 3 ms.

- Side-by-side setups: first draw 125 to 211 ms (chain: 177 to 234 ms) on localhost. Mark: `desk:first-draw`.

- Feedback steps in place: the menu frame stays; a step fetches 100 to 230 KB (was 1.5 MB). The remaining long tasks are the toy booting in its frame. The menu-frame race error is gone.

- Intro: the menu frame (1.4 MB) loads only when OG is picked; it loaded on every Intro mount before.

- Icon steps in place: the Now cell and its live menu tile stay; the 1.4 MB menu no longer reloads on each step. A step still fetches the toy's own rounds and past tiles.
