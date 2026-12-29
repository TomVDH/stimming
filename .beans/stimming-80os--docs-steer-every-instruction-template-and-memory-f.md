---
# stimming-80os
title: 'Docs: steer every instruction, template and memory file to Signal Stim'
status: in-progress
type: task
priority: normal
tags:
    - toy:flarestack
created_at: 2026-12-06T19:05:45Z
updated_at: 2026-12-14T20:13:41Z
parent: stimming-wr49
---


Tom, 2026-12-06: clean up the LLM context, dev docs and templates so all future work adheres to Signal Stim. Source: read-only audit of 2026-12-06 (all root docs, standards, guides, templates, folder AGENTS.md, .claude rules, .impeccable, memory). No scaffold script exists; flarestack/index.html is the clean model.

Plain fixes (rulings exist):
- [x] DESIGN.md: frontmatter tokens and components to Signal Stim; pick is the toy's ink, not the flash box; 46 px touch; no box; stale refs (stim-bar, wordmark font, Clock as default, annex.js, icon standard path); close the Drift rows the redo settled
- [x] .impeccable/design.json: drop chip refs, v1-frost, toy-label font
- [x] docs/toys/_template.md: Controls section to the bar-v3 groups; drop Key strip, v1/v2 (Legacy build stays: toy-docs.md section 13)
- [x] Pointers: AGENTS.md Read-before-work row, docs/guides/README.md, code.md controls outside the bar, agents.md (DESIGN.md beats generic design skills), guides new-toy and update-toy
- [x] GLOSSARY.md: botched Signal Stim rename, Old bar, Flash box, workbench list
- [x] PRODUCT.md 46 px touch; AGENTS.md and README views (Dial), accesslab tabs, sharecards caveat
- [x] Folder AGENTS.md: shared (signal.* rows, sg- parts need .sg-ui), accesslab, fxlab, menulab, introlab, glasslab, serieslab: Lab Voice pointer
- [x] .claude/hookify.font-host: drop Gabarito
- [x] Mark docs/standards/_audit.md and _interview.md as history, out of the standards folder
- [x] Memory: drop duplicate server and Playwright files; fix stale entries

Needs Tom's ruling first:
- [ ] Focus: ink bar everywhere, or a --focus ring off the bar? (Tom, 2026-12-06: skip for now, an accessibility pass later)
- [x] Lab control heights (Tom, 2026-12-06: 44 px everywhere): toybench 40/34 px vs One Control Size 44 px; desk.css copies vs sg- parts
- [ ] Optional: a hookify drift rule for .stim-bar, --chip, hard offset shadows, playwright

Lab heights code change: `stimming-6g0x`. The hookify file is git-ignored; edited in place.

- [x] Stage text edge (Tom, 2026-12-06: "Split by role"): DESIGN.md, The Stage Text Edge Rule. Iosevka caps take the stroke, B612 reading text the halo. The 0.25em width is Claude's reading of the bar's 3.5 px at 14 px. Code that does not match yet: tray strokes 2 and 4 px and the about text's own shadow (shared/signal-tray.css:27, 34, 57).

## Progress (2026-12-09)

The design metadata now drops all chip references and the retired v1-frost shadow. Menu toy labels are B612 in the type role, tile component and narrative. JSON parsing and stale-vocabulary checks pass. Focus and the optional hookify rule stay open for Tom.
