---
# stimming-2scj
title: 'Shared ocean surface: milky sea at full Weather; roller foam joins as a union'
status: completed
type: bug
created_at: 2026-12-14T03:43:07Z
updated_at: 2026-12-14T03:43:07Z
---

Tom, 2026-12-14: 'GET ME THE BEFORE BB MIGRATION SEA FIRST SO WE CAN LOOK AT MILKY SURFACE AND FIX THAT', with a screenshot at full Weather.

## Summary of Changes

Cause, measured on the FX lab Ocean card (near half of the frame, luma p10/p50/p90): with roller foam off the sea is 53/114/190; with it on, 180/202/210. In code red (top quarter of Weather) each roller's trail fades to a mean of 0.27 and the caps widen; spillAll summed four rollers, so the trails stacked to solid white. Fold whitecaps were not the cause (off: 178/201/209).
Fix: spillAll joins the rollers as a union, 1 - product(1 - s). One roller alone is unchanged; overlaps no longer pass 1.
After: Weather 1 / Wave height 1 is 92/139/205; Weather 0.85 is 50/79/173 (was 57/86/175); Weather 0.5 is 38/74/144. Flare stack shares SPILL and gets the same fix.
