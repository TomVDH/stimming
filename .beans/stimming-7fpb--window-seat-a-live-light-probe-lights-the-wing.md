---
# stimming-7fpb
title: 'Window seat: a live light probe lights the wing'
status: in-progress
type: task
priority: normal
created_at: 2026-12-23T11:18:02Z
updated_at: 2026-12-23T11:37:03Z
parent: stimming-ontp
---

Tom, 2026-12-23: "Build the light probe", after "any type of GI we can introduce".

The wing takes its soft light from a small all-round picture of the sky, clouds, and land, redrawn as the plane flies. It replaces the one flat bounce colour. The cabin stays as it is.

- [x] Low keeps today's light
- [x] Standard redraws the probe slowly; High faster
- [x] Clouds light the wing from below, and the light changes as they pass
- [x] Low sun: one side warm, the other blue (clear at golden hour, faint at dusk)
- [x] A lightning flash lights the wing from its real direction (its own light did this already; the probe leaves it out)
- [x] High: light bounces between the wing and the winglet
- [x] Average brightness stays near the approved wing look
- [x] Checked in the pane at each hour, in a storm and in fog; no console errors; tests pass (one failure is not from this work: `docs/query-flags.md` lacks the Gas giant `?ship` flag)
- [x] docs/toys/window.md
- [ ] Tom's look

Frame rate is not measured: the test pane was hidden. Morning is the largest brightness change: High is about 10 % darker and cooler than Low on the wing top.
