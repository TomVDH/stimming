---
# stimming-kcds
title: 'APOAPSIS IV · G Moons at true size: points when small'
status: todo
type: feature
created_at: 2026-12-08T03:14:23Z
updated_at: 2026-12-08T03:14:23Z
parent: stimming-epwx
---

Tom: 'ensure that moons are corresponding to their size and their orbits -- if I am looking at europa -- io should not be a sphere from where I'm at -- if moons are far away -- we do what is realistic -- bright pip with a bit of glow'.

world/moons.ts already places at true km and scale. Note: Io from Europa at closest (~250,000 km, r 1,822 km) spans ~0.8 degrees, a true disc; farther round it is a few px.
G1 Audit: from each moon, every other body's distance, apparent radius in px at the current lens, phase; confirm placed() scales and that First light's long lens is not the cause. Table here before changes.
G2 Under ~2 px a lit point with a small glow; brightness from albedo, size, distance, phase angle; 2 to 6 px cross-fades; lens- and DoF-proof. Same rule for planets seen from moons and far stars.
G3 A point keeps its label and tap target.

- [ ] G1 table
- [ ] Tom: point rule even when truly a disc?
- [ ] G2, G3; test for size to point switch
- [ ] Tom judges from Europa, Callisto, Rhea
- [ ] Committed and pushed

Rules for the session (Sonnet-operable): read AGENTS.md, docs/standards/code.md, docs/toys/planetarium.md first. Touch only the files named. Commit only via tools/commit.sh with --hunks for shared files (other chats have uncommitted work in main.ts, articles.ts, bar.ts, the toy doc). Never start a server or Playwright: Tom's dev server is http://localhost:8001/planetarium/; QA handle window.__planetarium. No em dashes. Visible changes: Tom judges live before commit. Fix any doc line this makes false in the same commit.
