---
# stimming-9k9u
title: 'Menu: Planetarium icon reacts to the pointer in the Lab'
status: completed
type: bug
priority: normal
tags:
    - toy:planetarium
created_at: 2026-12-07T03:05:28Z
updated_at: 2026-12-14T20:07:44Z
parent: stimming-f492
---


Tom, 2026-12-06: "planerarim icon is not interactive".

The Lab calls an icon's play and rest on hover, never enter or move. The Limb icon has only enter, move and leave, so the Lab tile stays still.

- [x] `shared/menu/icons/planetarium.js`: play and rest, and the tile's own pointer listeners (Deep vent's pattern)
- [x] Check in the Lab: hover raises the sun, the dawn follows the pointer, leave settles
- [x] Commit and push

## Summary of Changes

The Limb icon now has play and rest for the Lab, and the tile feeds it the pointer while it plays (as Deep vent does). Checked on a hidden copy, driven as the Lab drives it: the sun rises where the pointer enters, follows it along the upper limb, and settles on leave.
