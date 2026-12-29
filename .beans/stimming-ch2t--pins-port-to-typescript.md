---
# stimming-ch2t
title: 'Pins: port to TypeScript'
status: in-progress
type: task
tags:
    - toy:pins
created_at: 2026-12-14T20:56:01Z
updated_at: 2026-12-14T20:56:01Z
---

Mechanical TS port per docs/standards/typescript.md. Pilot for the Kimi port lane. Scope (Tom, 2026-12-14): main shelf and slate toys only.

- [ ] Frame check in the in-app pane (same frame, same sound, clean console)

Ported by agy (Gemini 4 Carbon) in .worktrees/ports-agy. Strict check: 0 errors for pins. Added `!` once (DOM .fail) and `as` at event/DOM boundaries; added null guards (a few throw) where strict null needs them.
