---
# stimming-vmj5
title: FX ONE · r187, the FX lab standard, three vs ours
status: todo
type: epic
priority: normal
tags:
    - strand:fx
    - strand:r187
    - strand:vs
created_at: 2026-12-08T05:05:33Z
updated_at: 2026-12-23T08:13:32Z
parent: stimming-ft0e
---


Tom, 2026-12-07: "set up a soonnet opperable plan to get theshared fx modules in this project further integrated and improved"; "standardized controls -- advaned enough standard scene, shared across all cards together with one dedicated for their needs -- the abiltiy to run comparisons between default moduel value and what toys make of it -- the ability to have these master c ontrols per fx module be able to work with other fx module controls"; "I have decided I want all on r187 -- no matter what -- webgl toys will gracefully and demurely stay light and very simple"; "add development and adoption of three js proided effects which we have devised our own solution for -- we wcan compare supplant or meld".

Plan: docs/plans/fx-one.md. Team B (tmux session teamb): Claude lead, agy Gemini 4 Neon (reads), Kimi A and Kimi B (mechanical edits). Delegation rules: docs/standards/delegation.md.

## Decisions

- Every three.js toy on Main, Slate and Lab moves to three.js r187. Archive stays on 0.170. Raw WebGL2, Canvas and DOM toys stay raw.
- Look drift from r181 to r187 is accepted; a toy is retuned only where Tom flags it.
- FX lab: 17 cards (Probe camera is one card with Camera and Filter pickers), a Standard stage and each card's Own scene, two compare pickers, master controls from shared/devrows.js, links between modules, saved mixes. All together stays; its knobs move to the roots later.
- Three vs ours: each pair gets compare, supplant or meld; Tom picks the verb in FX lab.

## Priority score (Tom's yes on the method, 2026-12-07)

Score = 3G + 2K + 2R + V + A + C, each factor 0 to 3, max 30.
G gate (what waits on it), K unknown (risk it retires), R reach (toys or cards),
V visible (lab tool 0, Lab 1, Slate 2, Main 3), A ask (Tom's words), C cheap (Claude's share only).
22+ critical (at most 3 open), 17 to 21 high, 11 to 16 normal, 6 to 10 low, 0 to 5 deferred.
Priority sets order, not scope. Hard order uses blocked-by. A shared/ bean waiting for Tom's yes stays draft.
Tags: strand:r187|fx|vs, lane:claude|gemini|kimi-a|kimi-b, shelf:main|slate|lab, tier:t1|t2|t3, score:NN.
Per-toy migration beans score on tier and shelf (T1 K0 C3, T2 K1 C2, T3 K2 C1); a delegated edit raises C to 3.

## Strands

- [ ] 1 r187 foundation
- [ ] 2 FX lab standard (groundwork, master controls, layout and compare, stage, cards, links and mixes)
- [ ] 3 Three vs ours
- [ ] 4 r187 migration (WebGPU, Main, Slate, Lab)


## Paused, 2026-12-07

Tom: "Can't do this right now -- we will focus on cheaper, HTML / web and ui / bar related things in our modular work which comserves energy". Resume order: docs/plans/fx-one.md, section Resume. Cheap HTML and UI beans carry the tag cheap:ui.

## Resumed in part, 2026-12-19

Tom, 2026-12-19: resume only the FX lab strand. r187 and three vs ours stay paused. Plan: docs/plans/fx-front.md. Order: stimming-fyw3 (frame, guard, Film), stimming-ntro, stimming-iqo7, stimming-hhw0, stimming-62n2, stimming-odns; toys: stimming-81l4.

## Resumed, 2026-12-23

Tom: "0.187, clean up and start". The r187 strand runs again: standard, shared kit, a pilot of five toys. Three vs ours stays paused.
