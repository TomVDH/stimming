---
# stimming-uk38
title: 'Star Chart: Film''s frame blend and shutter on the default TSL path'
status: completed
type: bug
tags:
    - toy:starchart
created_at: 2026-12-15T02:02:04Z
updated_at: 2026-12-15T02:02:04Z
parent: stimming-dagk
---

Tom, 2026-12-14: 'Yes, fix it'. The TSL path ran shared Film's finish only; Look Film now also blends frames and blurs the camera move, as the WebGL2 path does.

- [x] gpu/render.ts: the final pass draws into film.frame(); film.render() blends, blurs and shows; an orthographic camera holds the flat view
- [x] main.ts: Look Film sets blend and shutter from the Dev rows
- [x] Build, type check; pane: no console errors, Film meter counts drawn frames

## Summary of Changes
Star Chart's TSL renderer now runs shared Film's shutter (makeToyFilm) under Look Film.
