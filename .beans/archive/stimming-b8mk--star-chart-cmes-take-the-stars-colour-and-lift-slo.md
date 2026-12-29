---
# stimming-b8mk
title: 'Star Chart: CMEs take the star''s colour and lift slower'
status: completed
type: task
priority: normal
tags:
    - toy:starchart
created_at: 2026-12-07T04:17:32Z
updated_at: 2026-12-14T20:12:31Z
---


Tom, 2026-12-06: 'the star CMEs kind of look shitt with the white rigns protuding otuward way too quick and not blended with the colorus of the stars'.

- [x] The CME's front, shock and cavity take the star's own hue (the graded colour, normalised, clear of the exposure's white burn)
- [x] The front coasts at 0.2 R a second, not 0.42, after a slower lift (2.4 s, not 1.6 s)
- [x] Checked live on the Sun and Proxima: warm on the Sun, red-orange on Proxima
- [x] Tom judges live: 'Good, commit'
- [x] Doc line in docs/toys/starchart.md; commit

## Summary of Changes

`cme()` in render.js tints the front, shock and cavity with the star's graded colour, normalised to full strength. `cmeFront` in main.js lifts over 2.4 s and coasts at 0.2 R a second, so a CME fades about 6 radii out, not past 10.
