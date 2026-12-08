---
# stimming-3xti
title: APOAPSIS IV · A2 Orbit graph correct for every body
status: todo
type: bug
created_at: 2026-12-08T03:14:22Z
updated_at: 2026-12-08T03:14:22Z
parent: stimming-epwx
---

Tom: 'the orbit graph doesn't always seem to make sense or be correct -- check this for the mainline planets -- when the object is a moon of a parent -- the centre of the graph is the parent'.

Files: ui/orbit.ts, ui/farorbit.ts, ui/info.ts (orbitOf), world/moons.ts (orbitsOf), world/satellites.ts.
Known: Pluto is not in PLANET_AU, so worldOrbit lights Mercury (lit falls back to 0) and 39.5 AU is off the scale. indexOf(au) needs an exact match with bodies.ts.
Steps: audit every mainline world and moon (lit orbit, centre, label) against source; Pluto as a dashed dwarf orbit; match by id, not AU; each moon centred on its parent with the parent's major moons, not only built ones; optional: each body at its true angle (mean longitude, as syncPhases) instead of a fixed -36 degrees (Tom's yes, visible).

- [x] Audit table (Kimi B report): all bodies correct but Pluto, which lit Mercury
- [x] Fixes: Pluto dashed dwarf orbit on the scale; match by id; nearest AU fallback
- [x] tests/planetarium-orbit.test.mjs: 27 pass
- [ ] Tom checks three cards live
- [ ] Committed and pushed

Rules for the session (Sonnet-operable): read AGENTS.md, docs/standards/code.md, docs/toys/planetarium.md first. Touch only the files named. Commit only via tools/commit.sh with --hunks for shared files (other chats have uncommitted work in main.ts, articles.ts, bar.ts, the toy doc). Never start a server or Playwright: Tom's dev server is http://localhost:8001/planetarium/; QA handle window.__planetarium. No em dashes. Visible changes: Tom judges live before commit. Fix any doc line this makes false in the same commit.
