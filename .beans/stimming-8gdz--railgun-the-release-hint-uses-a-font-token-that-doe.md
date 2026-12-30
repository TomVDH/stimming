---
# stimming-8gdz
title: 'Railgun: the release hint uses a font token that does not exist'
status: in-progress
type: bug
created_at: 2026-12-24T10:26:30Z
updated_at: 2026-12-24T10:26:30Z
---

Tom, 2026-12-24: "bean these", on the four likely faults of the font scan (<https://claude.ai/artifact/KJ6cnB3nx5sHi1ckev1oXw>). Seen on the live site, 2026-12-24: the hint computes to `ui-monospace, monospace`.

`railgun/index.html:76` sets `.release-hint` in `var(--mono, ui-monospace, monospace)`. Nothing defines `--mono`, so the hint shows the device's monospace. The house token is `--slab`.

- [x] See the hint on screen first
- [x] Use `var(--slab)`; it ships no 600, so ask for 500 or 700
- [ ] Tom looks at the hint

## Summary of Changes

Tom, 2026-12-28, on a voice call: "Scan fonts and ISF Chiron, so fix those". The hint uses `var(--slab)` at 700.
