---
# stimming-vn50
title: 'Shared waterscape: wind, fetch and two swells, after Buoy Business'
status: completed
type: feature
created_at: 2026-12-14T02:38:32Z
updated_at: 2026-12-14T02:38:32Z
---

Tom: 'we had swell, fetch distance etc (wind sim)'; 'YES TO ALL'.

## Summary of Changes

ocean-recipe.ts: SeaSpec (wind, heading, fetch, peak and crest-length gains, swells) and windSea() (JONSWAP fetch-limited growth, capped at a fully grown sea). seaAt and seaState take the spec; waterscape set({ spec }). Without a spec the sea is as before. FX lab Ocean card: a Wind and swell group with fifteen rows.
