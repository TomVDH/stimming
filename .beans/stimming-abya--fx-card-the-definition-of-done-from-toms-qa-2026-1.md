---
# stimming-abya
title: 'FX card: the definition of done, from Tom''s Q&A (2026-12-10)'
status: todo
type: task
priority: normal
created_at: 2026-12-10T22:13:39Z
updated_at: 2026-12-19T11:46:26Z
parent: stimming-cqs5
---


The wrap-up Q&A on the thinking behind the FX card. Answers Tom gave, and the proposals still open for his amendment.

## Tom's answers

- Purpose: all three — a QA bench for shared modules, a gallery of what they do, and the r187/WebGPU porting workbench.
- Definition of done: every card has Standard/Own, and fxHash gates refactors. DEV_ROWS-everywhere is NOT part of done (separate epic, stimming-iyb9).
- Awkward cards: a mix of minimal Standards and out of scope (his split to confirm; the proposal below).
- Visual direction: more realism AND more variety.
- Render path: WebGPU first, WebGL2 as the fallback.
- Roles: heavy FX-lab integration goes to the other agents; this chat does the variety of small tasks (beans, docs, tools, small cards).

## Proposals he has not explicitly confirmed yet

- Gallery stays private (noindex); a public show-page would be a separate bean.
- Awkward-card split: Weather, Fire, Film get a minimal Standard (stage as backdrop); Volume noise and Gobo are out of scope for the stage; Probe camera stays with the other agent (stimming-4gkf).
- Realism stays within existing assets (lighting, materials, composition), no scans or new asset pipeline; variety means presets (hour, weather, per-card cameras) on this one street, not a second street. A second street or scanned realism needs his explicit go.
- WebGPU target stays 0.186.1 until r187; the three-path spike page remains the proof.

## State when parked

Ten cards on the stage: Daytime, Clouds, Grade, Output, Glow, Flash guard, Flare, Smoke, Precip, Glass rain. Each Standard/Own with fxHash deterministic and Own bit-for-bit unchanged. Stage: street, distance, props, dayAt lighting, PBR materials, wider camera, per-asset close-ups.

- [ ] Tom confirms or amends the open proposals above
- [ ] Write the confirmed definition into docs/plans/fx-one.md

## Tom, 2026-12-19

Every card: module knobs split from lab knobs, Compare on the picture, a filled Toys tab. Dockyard by default, own scene only when needed. A card shows only what toys can use. Tom, 2026-12-19: the FX lab strand resumes as docs/plans/fx-front.md, bean stimming-fyw3.
