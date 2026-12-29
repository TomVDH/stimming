---
# stimming-8e08
title: 'Shader bench: Fog joins the Sky and weather system'
status: completed
type: task
created_at: 2026-12-25T09:14:29Z
updated_at: 2026-12-25T09:14:29Z
parent: stimming-sluc
---

Tom, 2026-12-25: "Join it".

- [x] fog is a module of SKYWEATHER and joins as a function
- [x] Weather and Daytime name it as a partner
- [x] A test, the guide and the use map

## Summary of Changes

`fog` stands in `SKYWEATHER.modules` with its join line. A joined fog gets the key light, its colour, the sky fill, the wind and the clock each frame. No toy changed: a toy joins it in its own chat.
