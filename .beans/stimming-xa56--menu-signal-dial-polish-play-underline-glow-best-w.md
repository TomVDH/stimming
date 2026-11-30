---
# stimming-xa56
title: 'Menu: Signal Dial polish: play underline glow, Best with sound at the bottom, even shell edges'
status: completed
type: task
priority: normal
created_at: 2026-11-30T09:54:08Z
updated_at: 2026-11-30T10:04:07Z
---

Tom, 2026-11-30, three visual changes to the Signal Dial. One at a time: one change, a look in the pane, Tom's verdict, then the next.

- [x] 1. Play underline (result: no line and no glow; Tom: "NO underline", "No glow either"). Tom: "the coloured underline on main dial for the 'play button' does not sit well with me -- expand the radius of the blur effect and have it grow in a bit more gradually"
- [x] 2. Best with sound (Tom: "Keep it"). Tom: "move the best with sound to the bottom of the main dial for emphasis"
- [x] 3. Shell edges (Tom: "Keep it"). Tom: "ensure top edge of stimmings wordmark and top edge of right top menu is equal -- same for bottom -- ensure we have neat outer gutter for our viewport for the UI shell"
- [x] docs/menu.md is true again
- [x] Committed through tools/commit.sh (own hunks) and pushed

Files: shared/menu/dial.css, shared/menu/dial.js, index.html (own hunks only). Do not rename FOOT_MESH_FS. Keep the reduced motion toggle.

## Before (1440 x 900, getBoundingClientRect)

| Element | top | bottom | left | right |
|---|---|---|---|---|
| .sm-brand .title | 45.0 | 96.8 | 43.2 | 276.5 |
| .sm-top-actions | 28.8 | 70.8 | 1203.8 | 1407.8 |
| .sm-foot-meta | 846.2 | 880.2 | 33.2 | 559.8 |
| .sm-sig | 840.6 | 880.2 | 1211.4 | 1396.8 |

## Log

- 02:57 Change 1 built, uncommitted: the hard 2 px line under Play is gone (Tom, mid-build: "NO underline"). A soft glow in the toy's ink (blur 14 px, wider than the word) lies under Play. It grows in over 1.4 s when the readout wakes; the colour fades over 0.7 s between toys. Waits for Tom's verdict.

- 03:00 Change 1 committed: 70f5d6b6. Play is a plain word.
- 03:01 Change 2 built, uncommitted: the sound note is its own element (#sm-snd, .sm-acc-foot) at the foot of .sm-dial-mid (bottom 9%), same type and same 0.65 opacity; it fades with standby. Waits for Tom's verdict.

- 03:06 Change 2 committed. Change 3 built, uncommitted. After, 1440 x 900: wordmark capitals' top 43.2, top-right capitals' top 43.2, footer baseline 856.8, chip foot 856.8, left 43.2, right 1396.8. Boxes: title 38.9 to 90.7; actions 27.6 to 69.6; meta 835.9 to 869.9; sig 817.2 to 856.8. The dial is unchanged (72 to 828).

## Summary of Changes

1. Play on the dial is a plain word: the coloured line is gone and no glow replaces it.
2. "Best with sound" is its own element at the foot of the dial's middle.
3. The shell has one gutter (--pad) on all four sides; capitals share the top line, the footer baseline and the chip's foot share the bottom line.
Not checked: the phone layout (the local page has no viewport tag).
