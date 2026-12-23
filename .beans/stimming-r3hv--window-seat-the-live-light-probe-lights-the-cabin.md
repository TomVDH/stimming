---
# stimming-r3hv
title: 'Window seat: the live light probe lights the cabin'
status: in-progress
type: task
priority: normal
created_at: 2026-12-23T11:45:48Z
updated_at: 2026-12-23T11:55:44Z
parent: stimming-ontp
---

Tom, 2026-12-23: "Add the cabin light", after the light probe on the wing (stimming-7fpb).

The wall and the window frame take their soft daylight from the same probe, so the cabin changes as clouds pass and the plane turns.

- [x] Low and reduced motion keep today's light
- [x] Standard and High: the wall and frame follow the light outside
- [x] The shade still shuts the light out
- [x] Average brightness stays near the approved cabin look
- [x] Checked in the pane at each hour, in a storm and in fog; no console errors; tests pass (one failure is not from this work: `docs/query-flags.md` lacks the Gas giant `?ship` flag)
- [x] docs/toys/window.md
- [ ] Tom's look

Measured on High: small passing clouds move the wall by about 3 %, which the eye does not see. A storm that rolls in darkens the wall light by up to 43 %, then it recovers over about a minute. The sill is darker than on Low by day. Frame rate is not measured: the test pane was hidden.
