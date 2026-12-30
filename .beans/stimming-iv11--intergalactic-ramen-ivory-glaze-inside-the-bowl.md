---
# stimming-iv11
title: 'Intergalactic Ramen: ivory glaze inside the bowl'
status: completed
type: task
priority: normal
tags:
    - toy:ramen
created_at: 2026-12-28T01:11:15Z
updated_at: 2026-12-28T01:37:14Z
parent: stimming-sluc
---

Shader bench report (stimming-sluc), before work on stimming-talj: Tom approved an ivory inner glaze. The existing broth reflection still uses iron. Use the bowl material for that colour. No soup or glaze card exists. No new shader, shared edit or change to cauldron.

- [x] Keep the indigo rim and exterior. Use ivory inside, including the reflection.
- [x] Check the filled bowl and clear broth in the pane. Show Tom.

- [x] Confirm the ivory bowl on WebGL2 at /ramen/?dev&gl.

## Checks

WebGPU: filled and clear broth, 1280 × 800, 375 × 812 and 812 × 375. The isolated build matches the served bundle. Ramen passes TypeScript. The site check fails in shared, Shader bench scenes and Transit. WebGL2 renders the four ingredients and the ivory glaze. The favicon is missing.

NEXT: Tom judges the ivory glaze at the waterline. No sign-off.

## Summary of Changes

3c45b69ad keeps the indigo lip and exterior. The inner wall and its reflection use ivory. The meniscus is narrower.
