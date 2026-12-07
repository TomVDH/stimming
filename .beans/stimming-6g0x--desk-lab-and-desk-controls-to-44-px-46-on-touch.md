---
# stimming-6g0x
title: 'Desk: lab and desk controls to 44 px, 46 on touch'
status: completed
type: task
priority: normal
created_at: 2026-12-06T19:20:45Z
updated_at: 2026-12-07T07:41:37Z
parent: stimming-wr49
---

Tom, 2026-12-06: 44 px everywhere for lab and desk controls. Supersedes the 2026-12-05 two heights (bar words 40 px, form words 34 px; stimming-tgg6). The desk code (accesslab/desk.css, the Feedback panel, fxlab) still has 40/34.

- [x] Find every 40/34 px control height in accesslab/, fxlab/ and the other workbenches
- [x] Move them to the real sg- parts at 44 px (46 on touch), one page at a time
- [x] Tom judges each page live
- [x] Fix docs/plans/toybench.md step 4 when the code matches

Desk page done (Tom, 2026-12-07: 'Keep, commit'): every desk button at 44 px, 46 on touch. Desk text fields, dropdowns and the colour picker at 44 px, 46 on touch (Tom, 2026-12-07: 'Keep, commit'). FX lab at 44 px, 46 on touch; the tokens now live in accesslab/desk.css (Tom, 2026-12-07: 'Keep, commit'). Menulab buttons at 44 px, 46 on touch (Tom, 2026-12-07: 'Keep, commit'). Introlab at 44 px, 46 on touch (Tom, 2026-12-07: 'Keep, commit').

## Summary of Changes

One control height, 44 px and 46 on touch, on the desk (buttons, then text fields), FX lab, menulab and introlab. The desk and FX lab read it from the tokens in accesslab/desk.css. Glasslab, serieslab and citylab had no fixed control heights in that range. Tom judged each page.
