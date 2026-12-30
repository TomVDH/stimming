---
# stimming-iay7
title: 'Cauldron: stop ingredient tray height accumulating'
status: completed
type: bug
priority: normal
tags:
    - toy:cauldron
created_at: 2026-12-20T09:45:52Z
updated_at: 2026-12-20T09:46:31Z
---

Tray reached 1852px for 206px of content. Keep the fix local to Cauldron.

## Summary of Changes
Cauldron only: use the ingredient ribbon’s own height. Verified all four groups at 208px after reproducing 1852px.
