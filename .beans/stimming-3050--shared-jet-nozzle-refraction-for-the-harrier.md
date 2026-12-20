---
# stimming-3050
title: 'Shared: Jet nozzle refraction for the Harrier'
status: completed
type: task
priority: normal
created_at: 2026-12-20T11:14:01Z
updated_at: 2026-12-20T11:20:52Z
parent: stimming-4axw
---

Tom approved a dedicated high-speed optical effect moving down the nozzle, opt-in for Harrier. Include the Jet card and controls.

## Summary of Changes
Added makeNozzleBend, travelling distortion in jet coordinates with depth guards at both ends of the refraction. Jet card uses it and loads the Harrier with the matching three.js loader. Build, card tests and browser rendering checked.

NEXT: Review Harrier tuning with Tom.
