---
# stimming-66as
title: 'Intro emblems: a written standard and a redraw of weak ones'
status: in-progress
type: feature
priority: normal
created_at: 2026-12-15T02:33:25Z
updated_at: 2026-12-15T03:31:26Z
---

Tom, 2026-12-14: the intro emblem (luminosity mask) is weak for washer and many other toys; no process is standardized.

The intro masks with shared/emblems/<id>.svg, so grey levels set how each part shows. icons/AGENTS.md only says each round has an emblem file; no rule on tones, contrast, solid area or detail.

Needs Tom's yes (rule 3: shared/ and icons standard).

- [x] Audit every shared/emblems/*.svg in the intro; list the weak ones with a screenshot sheet
- [x] Draft the rule: grey levels per part, minimum solid share, detail floor at intro size
- [x] Tom approves the rule; add it to icons/AGENTS.md
- [x] Redraw weak emblems, one toy at a time, Tom checks each batch

## Audit (2026-12-14)

Sheets: `docs/qa/stimming-66as/` (`all-1..4.jpg`, `weak-main.jpg`, `weak-other.jpg`).
Method: each file masked by luminance, as `.intro-emblem` does, in the toy's accent on the dark ground, at 150 px and 56 px. Canvas replica in the Browser pane on :8000; the real intro was spot-checked on two toys.

137 files. `sand.svg` is in no `toys.json` entry.

Weak by eye, main shelf (24): deepfield, planetarium, railgun, washer, galaxy, frietkot, neon, traffic, leafshadows, vortex, motorway, dijkstra, windmap, oilslick, domino, lava, bubbles, walker, pins, postcard, opal, schlieren, shadyos, spark.
Weak by eye, off the main shelf (7): windfarm, launch, desirepaths, musicbox, humpyard, eclipse, supercon.

Washer's five-grey redraw is still dim: 23% of its lit area is solid.
Trainride's accent (oklch 0.52) is dark on the glass; that is the accent, not the emblem.

## Rule (Tom: 'Approve rule', 2026-12-14; in `icons/AGENTS.md`)

An intro emblem is a luminance mask: white shows the toy's accent, grey shows it faded, black is a hole. On the white flash the same file shows dark, inverted.

1. Tones: black cuts and at most three greys. `#fff` subject, `#a8a8a8` second face, `#6e6e6e` base or shadow. No gradient, opacity or glow. No more than 10% of the lit area darker than `#606060`.
2. Solid: at least 50% of the lit area is `#fff`. The subject is white; the base is grey.
3. Size: the long side fills 80 to 95% of the box. The lit area covers 18 to 60% of the box.
4. Detail floor (128 box): strokes 5 units or more, gaps 4 or more, dots 8 across or more, at most about 12 repeated parts. Under 8% of the lit area is thinner than 3 px at 96 px.
5. One subject that reads as a silhouette. Check it in accent on dark at 150 and 56 px, and inverted on white.

By numbers, 64 of 137 files fail at least one of: solid under 50%, over 8% thin, over 10% faint, cover outside 18 to 62%, long side under 75%.


Redraws: Washer done 2026-12-14 (`docs/qa/stimming-66as/washer-redraw.png`): solid 51%, faint 5%, cover 33%. Awaiting Tom.

S tier done 2026-12-14 (`docs/qa/stimming-66as/stier-redraw.png`): deepfield (now a spiral, was edge-on), planetarium, railgun, windfarm, launch. All five meet the rule by numbers. Awaiting Tom.

Tom rejected the S tier redraws: "omg they are so much worse". The five old emblems are restored. Tom asked why the emblems are not masks of the live icons.

Deep Field redone from the live icon's own shapes, lane darkened on the negative (`docs/qa/stimming-66as/deepfield-from-icon.png`). Tom: "Yes, commit it". The rule in `icons/AGENTS.md` does not fit this emblem (gradients, small dots); not yet changed.

Washer redraw dropped, the earlier emblem restored. Tom: "Yes, restore it".

Pushed to main at 1b8e05390. Tom asked the cost of doing all emblems from the icons; 18-toy automatic trial in `docs/qa/stimming-66as/auto-from-icon-sample.png`. Not yet applied.

Tom: "Yes, run all". Every emblem regenerated from its live icon into the working tree (not committed). Kept the old one for: deepfield, drone, forge, harmono, icebreach, launch, lavacoast, motorway, railgun, rupert, schlieren, sonar, steelworks, trainride, volcano, vortex, walker, wavemachine, windfarm, windtunnel. Sheets: `docs/qa/stimming-66as/all-from-icon-1..4.jpg`.

Tom: "I like the flatter ones without the glow that gets translated -- or without too many gradients -- lets' keep both varieties". Working tree, not committed: `shared/emblems/<toy>.svg` is the flat set (95 from the live icon, flattened; 42 keep the old hand emblem where flattening lost detail), `shared/emblems/glow/<toy>.svg` is the glow and gradient set. Sheets: `docs/qa/stimming-66as/three-varieties-1..4.jpg` (old, from icon, flat).

Tom: "the old ones were so much ncier in a lot of ways ---- after you're done gimme a small config sheet where I select the icons per toy and it outputs json -- we'll then reconcile". This replaces the note above: the live emblems are the old ones again (no change against HEAD). Variants, not committed: `shared/emblems/glow/`, `shared/emblems/flat/`. Pick sheet: `docs/qa/stimming-66as/pick.html` (old, glow, flat per toy; JSON out).

Tom picked each toy's emblem on the sheet and pasted the JSON (`docs/qa/stimming-66as/emblem-picks.json`). Applied: the live emblem is the picked set; all three sets stay in `shared/emblems/{old,glow,flat}/`. Open: the rule in `icons/AGENTS.md` still bans gradients and glow, which some picks use. An edit to that file was blocked by the permission check, so it is unchanged.
