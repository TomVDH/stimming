---
# stimming-xfne
title: 'Shader bench: the needs flag is true on cards that run both backends'
status: completed
type: task
priority: normal
created_at: 2026-12-27T07:02:47Z
updated_at: 2026-12-27T07:12:33Z
parent: stimming-sluc
---

Tom, 2026-12-26: 'Correct it'. Grade, Lens, Film, Clouds and Fluid 3D say needs WebGL2 in cards.js but run on both. Read what the frame does with the flag before the change; no look changes.

- [x] Read frame.js: what needs decides
- [x] Correct the cards (not five flags: see the summary)
- [x] A test rule: needsOf on Albedo and on the card's own scene

## Summary of Changes

- The flag decides one thing: the line that shows when the browser cannot draw a card ("<card> needs <backend>. This browser has none.").
- The fault was not five flags. What a card needs follows the scene it draws on. On Albedo the scene runs on WebGPU and falls back to WebGL2; on its own test scene the card needs WebGL2. The flag said WebGL2 for both.
- `needsOf(card, values)` in `shaderbench/frame.js` now gives the line its word: 'WebGPU or WebGL2' on Albedo, the card's flag on its own scene. This covers every card with an Albedo and own-scene pick (Grade, Lens, Film, Weather and the rest), not only the five.
- Clouds has no such pick, so its flag is a function: Cloud deck and Storm base need 'WebGPU or WebGL2', Cloud light needs WebGL2.
- Fluid 3D is unchanged. Its card draws on WebGL2 only, so its flag was true. Its WebGPU twin is in stimming-yzak.
- Not seen in the pane: the line shows only in a browser with no such backend. A test holds the rule. Grade loads with no error.
