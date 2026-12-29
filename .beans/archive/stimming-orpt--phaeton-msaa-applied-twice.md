---
# stimming-orpt
title: 'phaeton: MSAA applied twice'
status: completed
type: bug
priority: normal
tags:
    - toy:phaeton
created_at: 2026-11-15T07:10:42Z
updated_at: 2026-12-14T20:08:28Z
parent: stimming-3s8z
---


`antialias: true` on the canvas and 4 samples on the composer target: MSAA runs twice. Found by the modularization audit. Fix in this toy's own chat.

## Summary of Changes

Disabled canvas antialiasing on WebGLRenderer and retained four samples on the EffectComposer target. Verified that all frame rendering goes through composer.render(), so MSAA runs once.
