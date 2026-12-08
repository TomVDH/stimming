---
# stimming-epwx
title: APOAPSIS IV · Planetarium ready state
status: todo
type: epic
created_at: 2026-12-08T03:14:22Z
updated_at: 2026-12-08T03:14:22Z
---

Wave codename APOAPSIS IV (Tom, 2026-12-07: 'come up with a codename for this wave'). Brings Planetarium to a ready state. Children carry full briefs.

Order: A bugs, J performance group, H card, B first-light hand-off, G moon sizes, C far worlds, D symbols, I camera and filter, B3 per-body first light, E roster and chores, F nice-to-haves.

Decided by Tom, 2026-12-07: B1 keep the probe lens; C1 far worlds only with Dev settings / the ?dev flag; D no symbol for moons and far worlds; I3 silhouettes masked from real images with magick.
Open: H1 card markup; I1 picks; A3 moon-flight owner; I3 potrace yes/no; G point rule when a moon is truly a disc; F3 ring photo picks; F1 fps target.

Sits beside stimming-aenj (Planetarium MVP in the Lab).

Rules for the session (Sonnet-operable): read AGENTS.md, docs/standards/code.md, docs/toys/planetarium.md first. Touch only the files named. Commit only via tools/commit.sh with --hunks for shared files (other chats have uncommitted work in main.ts, articles.ts, bar.ts, the toy doc). Never start a server or Playwright: Tom's dev server is http://localhost:8001/planetarium/; QA handle window.__planetarium. No em dashes. Visible changes: Tom judges live before commit. Fix any doc line this makes false in the same commit.
