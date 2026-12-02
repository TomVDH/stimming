---
# stimming-kw5y
title: 'Shell: stepped hover fill for shell buttons'
status: completed
type: feature
priority: normal
created_at: 2026-12-02T04:53:15Z
updated_at: 2026-12-02T04:53:57Z
---

Apply the approved stepped white-fill hover to Feedback controls and the Stimming shell UI. Do not change in-toy Bar v3.

## Summary of Changes

No code change needed. Feedback buttons use `.inv button::before` and the desk shell uses `.w::before`; both already run the same 0.1 s, three-step white clip-path fill. Other shell controls belong to the excluded in-toy Bar v3.
