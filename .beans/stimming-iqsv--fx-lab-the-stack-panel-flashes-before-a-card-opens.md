---
# stimming-iqsv
title: 'FX lab: the stack panel flashes before a card opens'
status: completed
type: bug
created_at: 2026-12-14T04:43:38Z
updated_at: 2026-12-14T04:43:38Z
---

Tom, 2026-12-14: 'i see a flash of this when init ing the lab..' (the stack's Look, Scene, Sky and GPU rows).

## Summary of Changes

#pStack showed in the HTML until setMode() ran at the end of the page script, after the modules loaded. It now starts hidden; setMode() shows the panel of the view it picks. Checked: fxlab/ reopens the kept Ocean card with the stack hidden throughout.
