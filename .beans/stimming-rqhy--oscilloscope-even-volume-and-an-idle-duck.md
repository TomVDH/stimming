---
# stimming-rqhy
title: 'Oscilloscope: even volume, and an idle duck'
status: completed
type: task
priority: normal
tags:
    - toy:scope
created_at: 2026-12-23T06:45:06Z
updated_at: 2026-12-23T21:28:58Z
parent: stimming-hwu3
blocked_by:
    - stimming-serc
---

One step from the first-wave review. Parent: `stimming-hwu3`.

Tom: "have the sound auto-lower to almost mute on 5s of inactivity (unless in hidden synth mode) - slowly fade in after activity"

## Facts

From the parent bean, 2026-12-13 to 2026-12-14. Check the line numbers before use.

- Also Tom: "let's normalize volume".
- Tom's answer: 5% after 5 s.
- Extend the leveller that exists (`LOUD_RMS`, `scope/src/main.ts:1180-1197`). Do not add a second one.
- Add no new sound.

## Checklist

- [x] Knot, Pen and songs play at one level
- [x] The master goes down to 5% after 5 s with no input, but not in a song
- [x] Input fades it back slowly
- [x] Tom listens (2026-12-23: "Sounds right")

## Notes

Measured at the output, in dB RMS, on 2026-12-23.

| Sound | Before | After |
|---|---|---|
| Knot | -10 to -11 | -27 to -28 |
| Pen shapes | -15 to -16 | -28 to -29 |
| Songs (six, mean, without Toccata) | about -28 | unchanged |

- `LOUD_RMS` in `scope/src/tape/tape.ts` sets the one level.
- `scope/src/sound/duck.ts` holds the idle duck: 5 s, 5%, about 3 s down, about 2 s up.
- Toccata stays quieter than the other songs: it has long quiet parts.

## Summary of Changes

Knots and drawings play at the songs' level. With no input for 5 s the sound sinks to 5%; input brings it back. A song never ducks.
