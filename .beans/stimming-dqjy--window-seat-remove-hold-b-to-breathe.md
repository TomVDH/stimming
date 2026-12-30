---
# stimming-dqjy
title: 'Window seat: remove hold B to breathe'
status: completed
type: task
priority: normal
tags:
    - toy:window
created_at: 2026-12-23T06:45:05Z
updated_at: 2026-12-23T06:55:30Z
parent: stimming-ontp
blocked_by:
    - stimming-c7wb
---

One step from the first-wave review. Parent: `stimming-ontp`.

Tom: "take out hold b to breathe and functionality"

## Facts

From the parent bean, 2026-12-13 to 2026-12-14. Check the line numbers before use.

- Breath fog, the cue and the draw-in-the-fog drag: `window/src/main.ts:939-1000`, `2075-2084`, `2128`.
- The fog drawing needs breath fog, so it goes too.

## Checklist

- [x] Key B, the cue and the help row are gone
- [x] Breath fog and fog drawing are gone, with their texture and shader input
- [x] Drag to look, rain on the pane and the shade work as before
- [x] `docs/toys/window.md` follows the change

## Summary of Changes

- Key B, the cue line and its two help rows are gone.
- Breath fog and fog drawing are gone, with their texture, shader block and per-frame step.
- Drag, lean, rain on the pane and the shade work as before (checked in the pane).
