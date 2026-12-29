---
# stimming-8kbm
title: 'Planetarium: Saturn''s eddies stall in half floats at x10'
status: completed
type: bug
priority: normal
tags:
    - toy:planetarium
created_at: 2026-12-07T04:38:16Z
updated_at: 2026-12-14T20:12:25Z
parent: stimming-aenj
---


At x10 each live update adds about 3.5e-6 rad of eddy displacement. The half-float maps round it away once the map holds about 0.008 rad, so the eddies stall at about 0.45 degrees of a phase's 1.7. The Jupiter session found it (stimming-12h6).

## Checklist

- [x] saturn.ts update: advance the fluid only when 1800 true seconds have built up; paint every 50 ms as now
- [x] Blend flow.last into flow.maps between chunks, as jupiter.ts does (bc651427), so the steps never show
- [x] Check live at x10 (steps and blend cycle; clean console); Saturn's look otherwise the same
- [x] Tom's yes (after Uranus), then commit and push

## Summary of Changes

saturn.ts advances the fluid in whole steps of 1800 true seconds, so half floats keep each step. The paint shows the eddies one step behind, blended from flow.last to flow.maps, so the steps never show. The bands still move every repaint.
