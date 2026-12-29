---
# stimming-vfte
title: 'Planetarium: rebuilt crater heights for the Cassini moons'
status: todo
type: task
priority: normal
tags:
    - toy:planetarium
created_at: 2026-12-08T07:17:25Z
updated_at: 2026-12-14T20:10:42Z
parent: stimming-f492
---


Mimas's heights are rebuilt from its shading (Fourier shape-from-shading, sun from one side; recipe in .worktrees/_maps/mimas/Cassini_DLR/sfs.sh, notes in docs/toys/planetarium.md). It gave real crater depth under the scene's sun and cut the map from 1.4 MB to 280 KB. Try it on Dione, Rhea and Enceladus's untopped areas, and any other moon whose map has its sun baked in. One moon per bean; Tom judges each.
