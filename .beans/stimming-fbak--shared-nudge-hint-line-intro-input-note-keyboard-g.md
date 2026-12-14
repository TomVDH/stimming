---
# stimming-fbak
title: 'Shared nudge: hint line, intro input note, keyboard glyph'
status: in-progress
type: feature
priority: normal
created_at: 2026-12-13T21:45:57Z
updated_at: 2026-12-14T04:59:37Z
parent: stimming-e74b
---

Scoping for a shared nudge module, from the first-wave reviews (stimming-e74b). Needs Tom's yes before any edit in shared/ (hard rule 3).

## What the reviews ask
- Balloons: tell the user they can type; show it on the intro; reuse the full keyboard icon.
- Pin art: keyboard flag and keyboard icon; "an integrated and standardized tooltip / nudge message module".
- Star trails: bar controls do not make sense (Shutter equals click); add the tooltip nudge.
- Adjacent: Oscilloscope hint text placement and its loud-sound warning becomes shared; Train ride slow TV notice.

## What exists
- How to play sheet with keycaps and gesture drawings (shared/signal.ts ~635); helpQuip on 94 of 207 toys.
- Bar rows already carry native title tooltips from row.hint (shared/signal.ts 347-379).
- Intro sound note slot with an unused speaker nudge pulse (shared/intro.ts SOUND_NOTE).
- access.motor 'keys' ("Play on the keyboard", shared/access.js); only balloons sets it.
- .tx-hint type role (DESIGN.md, shared/type.css).
- Full keyboard SVG lives only in accesslab/panels/feedback-controls.js:238.
- Ad hoc hints: top (.hint fade), railgun (.release-hint), observatory sim, scope.

## Proposal
1. shared/nudge.ts: one quiet hint line. nudge(id, text, { glyph, when: 'start' | 'idle' | 'event', idleMs, once }). Shows once per visitor, aria-live polite, .tx-hint, fades, reduced motion safe, no per-frame work, one at a time.
2. Intro input note: the intro's sound-note slot also takes an input line, from access.motor 'keys' plus a toys.json word ("Type to spell").
3. Keyboard glyph: move the desk's keyboard SVG into shared/glyphs.js.
4. Later: a caution variant for loud sound (Oscilloscope) and the slow TV notice.

Not proposed: a hover tooltip component. Bar rows already have one; Star trails is fixed by removing Shutter.

First adopters: Balloons, Pin art, Star trails. Then one toy at a time: Top, Railgun, Oscilloscope.

## Checklist

- [x] Tom said yes to the API and the placement (2026-12-13)
- [x] shared/nudge.ts, shared/nudge.css; keyboardSvg() in shared/glyphs.js, used by the desk and the intro
- [x] Intro input line built, then removed (Tom, 2026-12-13: "the nudge is one that displays IN TOY not the intro -- the intro is cluttered enough as it is")
- [x] Balloons: an idle in-toy nudge 'Type to spell'; done() on a typed letter
- [x] Reduced motion (no fade; intro flash off) and polite live region, in code
- [x] npm run build; root tsc clean (generated nudge.js excluded and git-ignored)
- [x] Docs: shared/AGENTS.md, DESIGN.md (The Nudge Rule), docs/standards/code.md (inputNote optional)
- [x] Follow-ups: stimming-mw5x (Pin art), stimming-u05l (Star trails)
- [ ] Tom checks Balloons at http://localhost:8000/balloons/?dev
- [ ] Nudge Dev rows (AGENTS.md: every shared module shows its parameters in Dev)

- [x] toys.json `nudge`: up to four { input, text } lines; Signal runs them in turn (Tom, 2026-12-13)
- [x] Keycaps: the input word draws How to play keycaps and gestures; azerty draws the keyboard
- [x] Dev sheet Nudge group: Show per line (?dev)
- [x] Desk Help tab: Nudge editor; apply-inventory writes toys.json nudge
- [ ] Tom checks the Dev Show row and the desk field

- [x] Bar v3 voice and flash beats, centred higher in the stage (Tom, 2026-12-13)

- [x] Nudge lab: accesslab/nudge.html (Tom, 2026-12-13: a small lab; the bench gets a nudge view later)

- [x] Smart ink: black or white from the light behind the line; the lab has canvas stages and an ink readout (Tom, 2026-12-13)

- [x] Keycap contact sheet: accesslab/keycaps.html, five cap styles
- [x] Tom picks a keycap style: the desk's cap (Tom, 2026-12-13: "we are going for what is currently on the desk")
- [x] The desk's cap and glyphs (⌫, spacebar, arrow cluster) go into How to play and the nudge; labels stay in caps
- [x] Touch glyphs: the old shapes at one dot size; two-finger tap, three-finger drag, pinch in and out; circle redrawn
- [x] Hold glyph: Press to release, for now (Tom, 2026-12-13); touch glyphs redrawn on one ring, pinch on the diagonal

- [x] Keycap family standardized in shared/keycaps.js and keycaps.css, documented in DESIGN.md (Keycaps); labels dead centre, symbols drawn; nudge caps are outlines with no fill (Tom, 2026-12-13)

- [x] Nudge box hold option, icon nudges (info, sound, look, wait, settings, spark), long lines wrap; lab and desk support (Tom, 2026-12-13)
