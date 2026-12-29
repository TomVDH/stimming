---
# stimming-p474
title: 'Toy: Fibre lamp'
status: in-progress
type: feature
priority: normal
tags:
    - toy:fibrelamp
created_at: 2026-12-13T10:24:27Z
updated_at: 2026-12-14T20:06:03Z
---


Idea 360, size S. Brush a spray of light fibres; the tips change colour.

Source: docs/toy-ideas.md. Size is a guess. Picked by Tom, 2026-12-13.
New toy: it starts in the Lab. Guide: docs/guides/new-toy.md.

- [x] Ask Tom the opening questions
- [x] Open reference photos
- [x] Look at real lamp photos in the pane (2026-12-13): strands rise from a narrow nozzle, arc out, droop; bright tip dots; hot nozzle; cone base
- [x] Build an MVP: `fibrelamp/` (index.html, src/main.ts, tsconfig.json); 320 fibres x 9 spring nodes, sideglow lines, tip sprites, shared bloomChain, four-pane wheel, brush shifts tip phase, Space puffs
- [x] Brush checked by Tom in his browser (the pane's WebGL went down, 2026-12-13)
- [x] Fidelity pass (Tom, 2026-12-13: "it looks weird -- full fidelity pass here -- absolute max"): true 3D camera; 560 fibres from a sunflower-packed ferrule; ribbon fibres; light leaks at new bends; tips glow by facing, with depth-of-field discs; gel wheel off-centre under the bundle; raymarched base (plinth, glitter acrylic cone, chrome collar); glossy desk with the spray's reflection; lamp-lit wall; ACES tone, vignette, grain; slow base spin
- [x] Soft hiss, muted by default (band-passed noise, follows the brush)
- [x] Brush as a solid finger (Tom, 2026-12-13: "they seem like a liquid which i locally smear"): a rod along the view ray; fibre segments collide and part round it, then spring back with less damping
- [x] No creases (Tom, 2026-12-13: "these are bendy stalks but they dont crease like straws"): bending stiffness (node k-1 to k+1 span constraint), 13 nodes, Catmull-Rom curve drawn at 3 pieces per segment
- [x] Tom looks at the fidelity pass: "Yes" (2026-12-13)
- [x] toys.json entry, docs/toys/fibrelamp.md, scaffold commit
- [x] GPU safety (Tom, 2026-12-13: "Yes, tell them"): start at 0.45 MP and pixel ratio 1, climb after 60 clean frames to 1.2 then 2.4 MP; base march 40 steps; a lost context stops the toy, no reload
- [x] Calm ruffle (Tom, 2026-12-13: "its fucking violent and weird"): recorded in the pane; the spray blew up with no input (follow-the-leader length fix plus velocity readback). Now position-based: symmetric distance and bend constraints, velocity read from the move, capped at 1 m/s; fibres slip off the finger past 6 cm; settles in about 3 s
- [ ] Checks at 1280, 375 x 812, 812 x 375; reduced motion; idle sleep
- [ ] Tom reviews

## Plan (primed 2026-12-13, not built)

Reference: real spray lamps (TTS, AOS SFL13, sensory "sideglow" sprays). A dome of 100 to 200 thin clear strands from a base; a colour wheel under the base turns slowly, so the whole spray phases colour. Only the cut tips glow bright; the strands stay dim. Sideglow kinds glow along the length.

- **Look:** dark room, one lamp on a desk. A few hundred tip dots on a soft dome, strands that glow along their length (sideglow), dimmer than the tips, a glow pool on the desk. Practical lamp, no wall-to-wall neon.
- **Time idea:** the colour wheel turns at its own slow pace. A brush pushes the strands; they spring back with lag. Where the tips swing, they slip into a different phase of the wheel, so a brushed patch carries another colour and drifts back into step over a few seconds.
- **Interaction:** click and drag brushes the spray (the main verb). Hold to stop the wheel? (ask). Space: a puff that ruffles the whole spray.
- **Technique:** Shader stack, raw WebGL2. Strands as CPU spring chains (about 300 x 6 points), drawn as line strips plus point sprites for tips. Bloom from `shared/glow.js` (`bloomChain`, `gwOrb`). TypeScript from the first commit.
- **Reuse:** `shared/gl.js`, `shared/glow.js`, the shell bar. Sequin brush (`sequin`) shares the brush-a-field verb: check its pointer code. Dandelion and Wheat storm have stalk springs to read, not copy.
- **Budget:** size S; under 0.5 MB own files. 60 fps while brushing, 30 fps drift, asleep after 60 s.
- **Risks:** overlap with Sequin brush (brush, colour change) and Plasma globe (lamp in the dark). Thin lines alias on phones. Strobe risk if the colour shifts fast: cap the rate.

## Opening questions for Tom

1. Tips only, or sideglow strands too? Tom, 2026-12-13: "Sideglow too". The strands glow along their length, dimmer than the tips.
2. Is the brushed patch going out of colour step the right idea, or should the brush just ruffle?  Tom, 2026-12-13: "ok". Read as yes: brushed tips go out of colour step.
3. Sound: a soft hiss of strands, muted by default, or none?  Tom, 2026-12-13: "ok". Read as yes: a soft hiss, muted by default.

## three.js skills (Tom, 2026-12-13: "wield the new /thre-js skills")

Fibre lamp is raw WebGL2, so the skills apply only in part. From `threejs-shaders`: keep the colours linear and encode once, at the end. The final pass already does this with an exp tone curve and gamma 2.2. No renderer change.

## Stopped here (2026-12-13, Tom: "stop all chats")

Committed locally with --no-push. Open: Tom's verdict on the calm ruffle; checks at 1280, 375 x 812, 812 x 375, reduced motion, idle sleep; favicon and static icon (Tom runs those tools).
