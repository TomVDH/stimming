---
# stimming-0onk
title: 'S 4417 b: Claude handoff, open beans and retained eye'
status: completed
type: task
priority: normal
tags:
    - toy:gasgiant
created_at: 2026-12-27T07:09:02Z
updated_at: 2026-12-27T07:09:39Z
parent: stimming-xznd
---

Tom, 27 December: Gas giant dive only. Claude will soon take over. Record the current cut and planet state and sort the remaining beans by what they need.

## Where to resume

Read `docs/toys/gasgiant.md`, then `beans show stimming-yb9s stimming-9ffv`. Tom wants to judge one change at a time. Keep Claude's cuts, editor, saved orders and review decisions intact.

- [All 45 pairs at X](http://localhost:8000/gasgiant/dev/astra/?remaster=x&order=All%20cuts&cut=X&take=astra). 1 Claude, 2 Astra, Enter chooses. Remaster X lives in `gasgiant/dev/astra/ring.mjs`. The choices live in browser storage. Get Tom's exported review before assembling the final mixed film. The film is still undecided.
- [Storm study at Y](http://localhost:8000/gasgiant/dev/astra/?remaster=x&order=Storm%20study&cut=Y&take=astra&at=2.8). Keep the dark, turbulent wide eye, slight blue shift, outer arms and closure. `99d126bb3` restored this version after Tom rejected the bright spiral in `57e7e68a1`. The rollback passed the build and 38 tests.
- [Planet comparison](http://localhost:8000/gasgiant/dev/astra/planet.html). **Current** is the retained wide eye. **Before** is the older small eye. The paintings at the top are historical references. Remaster X and [gameplay](http://localhost:8000/gasgiant/) share the live planet. Claude's comparison takes use the archived planet.

## Open inventory on 27 December

30 open including the epic: 24 in progress, 2 todo, 4 drafts. The epic has 27 direct children. `n8td` and `gd4q` belong to other parents. Prefix each short ID below with `stimming-`.

### Seven in progress with open questions or work

- `xznd` Epic. Review the low pass from −262 km at 1×. Keep the low glide. Check older proposals for the pit, shear, final descent, light, glyphs and life with Tom first.
- `yb9s` Film. D: Tom's copy. I: placement. J: flashes. K: words. L: date reveal. Q: fit and favourite. X: compare with the earliest version. Get native readers for the six languages. X guides the camera: hold the long lens and let foreground crossings motivate small corrections. Tom found many Astra differences too slight. Keep the existing photographs, papers and optics.
- `wphv` Reconcile the briefing timeline, star's motion, ship, pods and signal with the current cuts. The checklist spans several drafts. Confirm the story with Tom.
- `34ba` Review B's slower ship. The optional six-pod shot is already checked in `yb9s` and exists as AO (Release). Check it before duplicating work.
- `f8xk` Review the star and corona. A shared star change needs separate approval.
- `ixm3` Audit the remaining Dev rows at their relevant depths and review the briefing.
- `1cs5` Measure the Veil around −150 km first. Check detail levels and Film's slow-frame behaviour.

### Seventeen in progress with only Tom's review left on their checklists

- Intro and presentation: `imed` splash, `nc9g` buttons and shading, `tf99` name, `43sr` briefing and ship.
- Cut editor: `qyam` order-specific words and years, `qw2i` lengths, `9w2s` implications of keeping or dropping, `b9wm` favourites.
- Flight: `kqn4` detail recovery, `rfi8` continuous zoom, `7ysr` low-pass wobble, `jjon` deep cyclone throat, `dgvv` melting glass and frame. The deep cyclone is a different view from the upper storm eye in Y.
- Sound: `6mq4` metal repetition, `kyaq` intro timing, `p4ly` tap and melody, `n8td` rumble.

### Two todo and four drafts

- `au07` Obtain licensed hull and glass WAVs when signed in. Compare with the existing MP3s.
- `gd4q` Three.js r187 migration. Blocked by `stimming-3d02`. The live toy still imports 0.186.1.
- Drafts awaiting direction: `amq2` pod lamps, `yh9x` first pod burn-up, `iwa0` carrier and drop bay, `r1lp` second pod and funnel. Check current ship and pod work before acting.

## Summary of Changes

Recorded this handoff only. All 30 existing beans retain their statuses. No toy or review data changed.

NEXT: Resume with Tom at X and `stimming-yb9s`. Keep the restored planet fixed.
