---
# stimming-njfm
title: 'Shared FX: operator camera (handheld, snap zoom, focus hunt), from Ten seconds'
status: in-progress
type: feature
priority: normal
created_at: 2026-12-20T11:18:19Z
updated_at: 2026-12-20T12:41:24Z
parent: stimming-vmj5
---

Tom, 2026-12-20: "in ten seconds -- we had a RDM style camera feature -- that will become a fx card as well", "this may be a diff bean altogether".

RDM is Ronald D. Moore: the toy's own comment on snapZoom() says "BSG style".

## What Ten seconds has (launch/src/main.ts)

- frame(): a slow handheld wobble in yaw, pitch and roll, from summed sines
- cam = { zoom, hunt }: a click snaps the zoom in to about 0.5x, past the mark, with two corrections, and the next click snaps it out
- The focus hunts with the snap; autofocus() follows the rocket in dioptres
- aimFollow(): the operator follows the subject late, and keeps it a third down
- Reduced motion snaps at once, with no wobble

## Plan

- [x] A pure module: time and subject in, yaw, pitch, roll, zoom and focus out. No renderer, so every toy can use it
- [x] A front with Dev rows: wobble, its speed, lag, overshoot, corrections, focus hunt
- [x] The drawing file of an FX lab card on the Albedo scene, with Snap in and Snap out
- [ ] Tom's look at the card
- [ ] Ten seconds and Sonder (its own wobble) move to it, each with Tom's yes

## The snap's numbers

Zoom in: 0.42 at 0.45 s (power3.out), 0.56 at 0.8 s, 0.5 at 1.15 s (power2.inOut). Zoom out: 1.1, 0.96, 1. Focus hunt 1, 0.3, 0.6, 0 over 1.3 s; it widens the blur 2.5 times at its peak.

## State, 2026-12-20

The card runs in a test copy of the lab, on both backends: a click snaps the zoom, and the operator follows the tower, the lamp or the pipe. Its entry in cards.js waits with the Clouds card's patch for the FX front session (clouds-card-hook.py in the side-session notes).

## Key in on a point (Tom, 2026-12-20: "allow us a way to key it in on a point in the frame")

- [x] A click on the picture snaps in on that point; a click on the airplane follows it
- [x] A click on another point while in pans to it; a drag moves the frame off the subject; a double click goes back out
- [x] aimAt() in the module turns a point into angles, so a toy can do the same
- [ ] Tom's look

## Lens and shutter (Tom, 2026-12-20: "lets ensure we get the full range of fun controls for this one -- we primarily want to test it out with the range of lens / shutter settings availble to us as well")

- [x] Every knob of LENS_FX and FILM_FX stands on the card; the scene draws through shared/film-tsl.ts
- [x] The lens's aperture sets the depth of field; its blades shape the blurred highlights
- [x] The sun, the terrace lamp and the airplane's landing lights flare
- [x] A row of eight cameras, and a row of four operators
- [x] The front's roll key is bank: Film has a roll of its own
- [ ] A followed airplane stays sharp while the sky streaks: needs a motion option in film-tsl.ts
- [ ] Tom's look

## Hook-up, 2026-12-20

The card's entry stands in fxlab/cards.js (operatorcard.js builds it from the Lens and Film cards).
