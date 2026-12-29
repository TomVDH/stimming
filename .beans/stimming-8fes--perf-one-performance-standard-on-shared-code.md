---
# stimming-8fes
title: PERF · One performance standard on shared code
status: todo
type: epic
priority: normal
tags:
    - toy:fire
created_at: 2026-12-08T04:20:12Z
updated_at: 2026-12-14T20:13:30Z
---


Tom, 2026-12-07: 'the standardization of performance and them using shared code'; 'The Motion Setting will be rebranded as Look'.

Audit (198 toys): A 71 on shared/detail.js; B 96 with their own pixelRatio/lowDpr code; C 8 with custom rows (planetarium, starchart, fire, ink, deepfield, railgun, flarestack, motorway); D 20 with none; E 3 canvas2d.
Conflicts: Quality standard/high vs Detail low/std/high vs fire/ink low/medium/standard/high; Motion means Lively/Film/Slow, Lively/Calm, or flame physics; placement differs (Performance, Picture, flat, Dev).
Target: Settings > Performance holds Detail (low/standard/high) or the site Quality, and Look (lively/film/slow, renamed from Motion); every 3D toy runs shared/detail.js; one static test guards it.

Tom decides first (Q1 to Q5 in the plan, plus):
- [x] Q1 Tom: 'heavy toys show three steps' (Low/Standard/High); light toys keep the 2-way Quality
- [x] Q2 Tom: 'set per toy' (stimming.<id>.look)
- [x] Q3 Tom: 'keep it as fire motion' (Fire's flame row stays, named Fire motion, out of the Look standard); medium mapping still open
- [x] Q4 Tom, 2026-12-13: Performance is the redo of the Quality row, so every toy with Quality gets the Performance group ("this is a continuating / redo of the Quality row")
- [x] Battery saver, Tom 2026-12-13: caps at 30 fps and drops Detail one rung; not automatic
- [x] Q5 Tom: in Settings > Performance as 'Capped', 'Smooth', and an infinity sign (uncapped)
- [x] Look options: Tom, 'we can deprecate slow if we can perhaps turn that into battery saver mode / laptop / mobile mode or sth': Look = Lively/Film; Slow becomes a battery-saver mode under Performance (design open)

Plan and per-toy table: docs/plans/performance-standard.md (re-verify each row first; it is an audit, not truth). Rules: read AGENTS.md, docs/standards/code.md, docs/standards/process.md. Rule 5: one toy per session, Tom judges visible changes. Rule 3: shared/ edits need Tom's yes. Commit via tools/commit.sh with --hunks where others have uncommitted work. Stored choices must survive (section 6 of the plan). No em dashes. Never start a server or Playwright.

## Q&A, 2026-12-13

| Question | Tom |
|---|---|
| Which toys get Performance | Every toy with Quality: Performance replaces the Quality row |
| Frame rate row (30, 60, infinity) | Every toy |
| Battery saver | 30 fps cap and Detail one rung down |
| Dev FPS (24, 30, 75) in Railgun and Flare stack | Folds into Settings Frame rate |
| Look (Lively, Film) | In Performance, per toy; Tom sets each toy's default in code, and Film may be the default |
| Dev rows | Every shared module a toy uses shows its rows in Dev, with per-toy values |

Next: Batch 0 (stimming-kvkh) needs Tom's yes for the shared edits.
