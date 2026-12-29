---
# stimming-nrxu
title: 'TV tree: first-wave review asks'
status: in-progress
type: feature
priority: normal
tags:
    - toy:tvtree
created_at: 2026-12-13T12:27:31Z
updated_at: 2026-12-14T20:07:13Z
parent: stimming-e74b
---

Child of stimming-e74b. Tom's first-wave asks for TV tree (2026-12-13), with his answers.

Exists today (checked in src/): hover brightens the screen (uBright + s.hov); wheel and pinch zoom lean toward a point (view/camera.ts zoomTo, max 1.9); click changes channel; synced sets ghost the big picture faintly on the backdrop (uGhost, 0.045); crows; eyes and cat channels; knock, triple tap wakes watchers.

## Checklist

Fixes
- [x] Calmer drag: the tree sways slower and less, intentful (input.ts sway target, physics pull)
- [x] Zoom: a faint rim light on the hovered set (extends the hover brighten)
- [x] Zoom: the wheel over a set leans in onto that set (extends zoomTo)
- [x] Controls: diegetic remote (Tom picked it), PBR, close to the screen

Fidelity and PBR
- [x] Fable pass on tree, shrubs (read as rocks today), lantern and sets: spec first, then one model at a time
  - [x] Lantern: a PBR storm lantern with a flame in a glass globe
  - [x] Shrubs: leafy bushes with leaf texture, hollows and light through the edges
  - [x] Tree: subtle bark, long furrows along each branch's own axis
  - [x] Sets: knurled knobs with chrome caps, woven speaker cloth, dusty screen glass (case wear skipped: no UVs)

New content
- [x] Synced programmes light the background: extend the backdrop ghost into a real wash
- [x] Smarter reactions: programme syncs project the live programme; lit channels tint the night; partial matches glow
- Sounds: later; Tom sources TV on and off, TV noise, wind, hum (Tom, 2026-12-13: "the tv sounds will come later")
- [x] Until then: softer hum; TV noises at 30 percent under the hum
- [x] Twitch and glitch less: gentler channel slips, knocks, jolts and signal loss
- ~~Ominous tree 1: cornfield, American gothic~~ dropped (Tom, 2026-12-13)
- ~~Ominous tree 2: bare birch, Eastern Bloc forest~~ dropped (Tom, 2026-12-13)

Easter eggs
- ~~Owl lands on the tallest set~~ dropped (Tom, 2026-12-13: "no owl")
- [x] Egg proposals: Tom picked three of four
- [x] Sign-off: after a long calm the sets go to a test card, then snow; input brings them back
- [x] Feedback loop: the top set sometimes shows the tree from behind, its own screen inside
- [x] Moths: a lantern lit for a while draws moths; they drift to the brightest screen

- [x] docs/toys/tvtree.md current
- [x] Fix: a random programme sync returns each set to its own channel

## Final slate

After the three eggs the toy is locked (Tom, 2026-12-13): no further iterations unless user-facing controls, copy or annex. When the annex is furnished, the toy is complete and sealed.
