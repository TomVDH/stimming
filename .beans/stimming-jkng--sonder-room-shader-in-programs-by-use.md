---
# stimming-jkng
title: 'Sonder: room shader in programs by use'
status: completed
type: task
tags:
    - toy:sonder
created_at: 2026-12-19T12:55:21Z
updated_at: 2026-12-19T12:55:21Z
parent: stimming-yl9h
---

Tom, 2026-12-19: 'Split the shader'. The room shader takes minutes to compile from cold. Split it into programs for homes, street and offices.

- [x] One program each for living rooms, bedrooms, street rooms and offices (`near/uses.js`)
- [x] Each near tower's windows sorted by program (`sonder/field.js`)
- [x] Cold load timed, picture compared with the whole shader

## Summary of Changes

- Homes, street and offices alone did not help: homes still took 196 s in the toy. The cost grows with the number of painters in one program.
- Homes are two programs now, and they drop the shop goods that no home shows.
- Cold, D3D compiler outside the browser, all four at once: living 97 s, bedroom 84 s, street 79 s, office 18 s. The whole shader took 246 s before the shops and 389 s with their first version.
- In the toy, full rooms came in 63 s, against 174 s. Street and office came from the browser's cache in that run.
- The picture matches the whole shader on the main tower, apart from one shop's light. Its roll (`rmHash` in `rmWindow`) sits on its limit, so any new compile can flip it.
- Frame time is about the same.
- `?main=model` (`van-build-tower.js`) still compiles the whole shader.
