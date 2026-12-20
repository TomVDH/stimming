---
# stimming-nbht
title: 'FX lab: a professional test scene that shows each effect clearly (Q and A first)'
status: in-progress
type: feature
priority: normal
created_at: 2026-12-19T20:32:22Z
updated_at: 2026-12-20T13:01:15Z
parent: stimming-vmj5
---


Tom, 2026-12-19: "can we construct a more -- professional toolbox / scene that can moreo clearly illustrate our effects -- this may be an iterative Q and A later -- bean it"

The dockyard shows an effect in a nice picture. It does not show it clearly: few hard edges in the corners, few small bright lights, no neutral greys, no skin tones.

## Start with questions to Tom
This is a Q and A first. Build nothing before his answers.

## To bring to that talk
What each effect needs to be judged by, as test rigs use it:
- Lens: straight lines to the corners, small lights on black from middle to corner, a light just out of frame.
- Film and sensor: a grey step wedge, colour patches, skin tones, deep shadow detail, a light that clips.
- Shutter: a fast wheel, a slow pan over fine vertical lines.
- Bokeh: points of light at several distances, a near object in front.
- Glow, flare, fog, screen light: one bright source, one dark room, one long view.

## Made already
The Film card's test chart (`fxlab/testchart.js`): grid, 24 colour patches, grey scale, Siemens stars, point lights, a rotor. It is a first part, not the answer to the Q and A.

## Checklist
- [x] Q and A with Tom: one scene or a kit of small rigs, the look, which cards get it first
- [x] A plan from his answers: docs/plans/fxlab-scenes.md (Tom's yes, 2026-12-19)
- [x] 1. The contract and the proof: stimming-sfka
- [ ] 2. Albedo: stimming-hdu6. Looks a and c built, look b not
- [ ] 3. Film and Lens open on Albedo: stimming-hdu6
- [ ] 4. East Van alley: stimming-k58q, with Wet surface stimming-xmcd. Not started
- [ ] 5. Still life: stimming-9e7d, with Surface materials stimming-qmbl. Not started
- [ ] 6. Gallery: stimming-zq0r. Not started
- [ ] 7. Planet: stimming-8xp2, with Planet air stimming-mybi. Not started
- [ ] 8. Polder road: stimming-uecr. Not started
- [ ] 9. Close: the last cards move, then the dockyard and the quay go together, after Tom's yes

## 2026-12-20, the shared sky for whoever holds the Albedo toy

Commits `e7b5d1bd1` and `a51750032` on `claude/fxlab-scenes-e0f88d`, local, not pushed. Merging them changes nothing in the toy: the default `AIR`, `ATMOSPHERE` and `atmosphereFor(sun, moon)` give the same numbers.

To take the new sky on purpose, change all three together:
1. Paste `AIR_FIT` (`shared/air.js`) in place of `AIR`.
2. Paste `ATMOSPHERE_MULTI` in place of `ATMOSPHERE`.
3. Call `atmosphereFor(sun, moon, { multi: true })`.

What changes in the picture: a gold sunset in place of pink, a blue dusk in place of purple, a day sky about half as bright, low sunlight less red.
The toy writes light straight to the screen with no film curve. A trial with an earlier version of this sky made its day navy and its dusk nearly black, so its levels must be set again. Not tried with the fitted air. Tom's yes comes first.

## Open when the chat closed, 2026-12-20

Work is on claude/fxlab-scenes-e0f88d. The FX front session merges efe166325 into main. One scene at a time: show it running, wait for Tom's yes, then the next.

- How to start a scene: the contract is fxlab/scenes/types.ts; index.ts lists the scenes; spike.html?scene=<id> shows one alone; card.ts makes a scene a card
- Step 9 deletes stages.js, diorama.js, diorama/, stage.js, stagesky.js, spike-stage.html, spike-diorama.html and tools/diorama-export.py, and updates fxlab/AGENTS.md, docs/standards/shared-fx.md and docs/plans/fx-front.md. The test chart and the test room stay
- [ ] Question for Tom: build the studio light (stimming-7jz6) before the still life, and leave the gobo (stimming-xf1h) to another chat?
- [ ] `npm run build` in full: not run on this branch. The type check passes for shared and fxlab/scenes; the root tsconfig.json fails on 23 errors in files this branch did not change (shared/megacity, photon2d.js, flare-tsl.js)
