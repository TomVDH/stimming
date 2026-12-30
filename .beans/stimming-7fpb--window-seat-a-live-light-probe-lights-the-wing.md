---
# stimming-7fpb
title: 'Window seat: a live light probe lights the wing'
status: completed
type: task
priority: normal
tags:
    - toy:window
created_at: 2026-12-23T11:18:02Z
updated_at: 2026-12-23T11:39:41Z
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
- [x] Tom's look (2026-12-23: "Looks right")

Frame rate is not measured: the test pane was hidden. Morning is the largest brightness change: High is about 10 % darker and cooler than Low on the wing top.

## Summary of Changes

A live light probe (`window/src/probe.ts`) lights the wing on Standard and High. Low and reduced motion keep the still light. High adds bounce between the wing and the winglet. The cabin is unchanged.
