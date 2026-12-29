---
# stimming-36wg
title: 'Railgun: capture the scene canvas in clouds-check'
status: completed
type: bug
priority: normal
tags:
    - toy:railgun
created_at: 2026-12-20T11:08:08Z
updated_at: 2026-12-20T11:22:31Z
parent: stimming-5djl
---

The full-window ax-wave overlay displaced the stage in clouds-check. Verify stage dimensions and nonempty solo masks.

Confirmed blank ax-wave capture; targeted the stage renderer and restored golden stage dimensions in the rig only. Verified nonblank wide and phone captures at 1248x752 and 343x764 CSS pixels in the pane. Golden stats record 671 visible pixels for storm 0 against the current 2500 threshold. NEXT: Tom reruns clouds-check and shares report.

## Summary of Changes
Targeted the Railgun stage canvas and restored the reference viewport insets for the checker. Verified both sizes in the pane. The approved images and thresholds are unchanged.
