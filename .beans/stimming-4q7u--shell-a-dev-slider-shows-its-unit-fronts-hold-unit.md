---
# stimming-4q7u
title: 'Shell: a Dev slider shows its unit; fronts hold units and option tips'
status: in-progress
type: task
priority: normal
created_at: 2026-12-25T02:41:01Z
updated_at: 2026-12-25T02:45:13Z
parent: stimming-sluc
---

Tom, 2026-12-24: "whatever a shader card offers or a setting offers, whatever is in the bench needs to propagate outward to the developer's settings. Also, the developer settings need to be tightly and very organizedly labeled."

Today a front gives a Dev row its label, range, tip, option names, group and section. It does not give the unit or the option tips: those live on the card.

- [x] FxSpec: units, nameTips
- [x] fxRows passes the unit; the shell's Dev slider shows it (additive, optional: a row with no unit is unchanged)
- [x] The bench reads units and option tips from the front first
- [x] Cloud deck, Cloud light and Weather fronts hold their units
- [x] Test: a module knob's unit stands in the front, not on the card
- [x] Standard and AGENTS.md
- [ ] Later: option tips in the Dev sheet; an audit of toy-own Dev groups

Checked in the pane: Albedo's Dev sheet (albedo/?dev) shows Storm 13 %, Cloud cover 25 %, Cloud base 1.40 km, Density 9.0 /km, as the cards do. 23 cards still hold module units on the card (cardUnits in tests/fx-standard.test.mjs): a plain sweep, front by front.

Unit sweep, 2026-12-24: the units of 22 cards moved from cards.js into 27 fronts. Every card shows the same unit as before (compared by script, 0 lost, 0 changed). Only Cloud light keeps two on the card. Not yet checked in a toy's Dev sheet after the sweep.
