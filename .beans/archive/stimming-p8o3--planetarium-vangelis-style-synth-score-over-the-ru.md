---
# stimming-p8o3
title: 'Planetarium: Vangelis-style synth score over the rumble'
status: completed
type: task
priority: normal
tags:
    - toy:planetarium
created_at: 2026-12-08T03:25:10Z
updated_at: 2026-12-14T20:06:36Z
parent: stimming-g1wh
---


Tom (2026-12-07): 'as for the choirs we had in star chart -- for planetarium -- we're going to do gentle yet striking vangelis - bladerunner / jackwall/samhulcik like synths'.

Tom (2026-12-07, second pass): 'these synths are not great -- we have existing sound lab tooling for the star chart toy for this -- bring it cheaply in here and just extend for the diferent instrumetns'. The hand-made score is gone; each world plays Star Chart's choir engine from a preset.

- [x] Engine: brass synth, string ensemble and bell waves; vibrato; Sequence melody; Rain city and Frontier songs (additive, no star uses them)
- [x] A preset, a key and a measured level per world (`planetarium/src/voices.ts`)
- [x] Keys and voices from each world's story, not its size (Tom: 'planets have stories, vibes and lgeacies -- its not just small vs giant')
- [x] Toy: the world's voice over the rumble, crossfade on a switch, zoom mix, idle cut, mute
- [x] Synth lab: `planetarium/lab.html` (first a copy of Star Chart's lab; rebuilt in the third pass)
- [x] Docs: `docs/toys/planetarium.md`, `docs/toys/starchart.md`
- [x] Third pass (Tom: 'more notes per planet if needed -- the planetarium choir toy is very messy and carries a lot of stuff from star chart still'): a lab of its own on the toy's shared chain (`mixOf`), own chords per world, motifs, the Score voicing, stories as data
- [ ] Tom tunes by ear in the lab
- [x] Commit (pushed 2026-12-08)


Superseded by stimming-jlqp (2026-12-08): the score engine replaces these voices world by world.
