---
# stimming-wua3
title: 'Star Chart: an erupting prominence leaves as a CME''s core'
status: completed
type: task
priority: normal
tags:
    - toy:starchart
created_at: 2026-12-06T22:53:35Z
updated_at: 2026-12-14T20:10:51Z
parent: stimming-e35i
---


Item 3 of the star weather list in stimming-sl8z. A tapped prominence's eruption launches a slow CME 2 s into its lift; the prominence rides out as its bright, warm core.

- [x] launchCme takes a speed and a core weight; stepCmes launches one per eruption
- [x] The CME shader brightens and warms a prominence CME's core
- [x] Doc line in docs/toys/starchart.md
- [x] Tom judges it live

## Summary of Changes

A tapped prominence's eruption launches a slow CME (speed 0.6, light 1.2) 2 s into its lift. The prominence rides out as its core: brighter by 1 + core and tinted warm. launchCme takes sp and core; the core weight rides in uCme2.w. Tom: yes.
