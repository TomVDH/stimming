---
# stimming-fhi3
title: 'Sea foam: straight roller trails; trails follow the simulated sea'
status: completed
type: bug
created_at: 2026-12-14T05:12:57Z
updated_at: 2026-12-14T05:12:57Z
---

Tom, 2026-12-14: 'those straight waves dont make sense -- if we want swathes have them follow the simulation -- all other effects -- WE GOT SUCH A NICE SEA CAN WE TAKE CARE OF IT PLEASE'.

## Summary of Changes

The roller trail (spill y) is a straight band behind each roller crest, and the code-red spume is straight fbm streaks down the wind; neither knew the FFT sea. Both now multiply by onSim = smoothstep(0.05, 0.45, memory + 0.6 fold): the FFT foam memory and the fold. They show only where the simulated sea has foam, and take its curves. Crest foam is unchanged. Checked in the pane at pitch 40: foam lies in the sim's patches, no straight bands. Sea v16.
