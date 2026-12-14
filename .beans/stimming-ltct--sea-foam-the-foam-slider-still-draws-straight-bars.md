---
# stimming-ltct
title: 'Sea foam: the Foam slider still draws straight bars'
status: completed
type: bug
created_at: 2026-12-14T05:37:25Z
updated_at: 2026-12-14T05:37:25Z
---

Tom, 2026-12-14: 'the FOAM slider is STILL THOSE STRAIGHT BARS THAT DONT MAKE FUCKING SENSE -- WHAT PART OF THE OCEAN SIM ARE YOU NOT READING?'.

## Summary of Changes

Foam scales uBreak (seaState: break = ... * foamGain), and uBreak drives the big rollers' caps (spill x): a band along each roller's straight crest. The caps now multiply by onPeak = smoothstep(0.2, 0.6, 0.5 upper + fold + memory): they break only where the FFT sea's own peaks, folds or old foam ride the crest. Checked in the pane at pitch 30: foam lies in the sim's patches, no bars. Sea v20.
