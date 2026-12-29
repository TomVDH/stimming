---
# stimming-1pa2
title: APOAPSIS IV · I3 Probe silhouettes masked from real images
status: completed
type: feature
priority: normal
tags:
    - toy:planetarium
created_at: 2026-12-08T03:14:24Z
updated_at: 2026-12-14T20:13:52Z
parent: stimming-epwx
---


Tom: 'silhouette icons for every probe'; 'we can search a good and clear image and do an image mask through imagick'.
Sources: public-domain NASA/JPL, prefer NASA 3D Resources renders on plain grounds, else Commons; side-on or three-quarter with dish, booms, wings, RTGs clear. Ground/Earth-orbit cameras: their satellite; Apollo: the Hasselblad. Table: camera, URL, licence, credit.
Pipeline (magick): cut out (threshold or -fuzz corner flood; busy ground: hand outline); -morphology Close, drop specks, dilate key booms so they survive tray size; trim, centre on the icon grid, 2x and 3x; one-colour alpha WebP/PNG. Script in tools/ rebuilds from the source list.
Display: CSS mask-image with background currentColor, so tray colour and hover apply.
Optional potrace to SVG paths: a new offline tool, Tom's yes.
Scratch contact sheet in .worktrees/ (gitignored): all 21 beside sources, at tray size on dark and light.

- [ ] Sources table
- [ ] Contact sheet; Tom marks
- [ ] Approved set in planetarium/icons/probes/, under 100 KB total
- [ ] CREDITS.md
- [ ] Committed and pushed

Rules for the session (Sonnet-operable): read AGENTS.md, docs/standards/code.md, docs/toys/planetarium.md first. Touch only the files named. Commit only via tools/commit.sh with --hunks for shared files (other chats have uncommitted work in main.ts, articles.ts, bar.ts, the toy doc). Never start a server or Playwright: Tom's dev server is http://localhost:8001/planetarium/; QA handle window.__planetarium. No em dashes. Visible changes: Tom judges live before commit. Fix any doc line this makes false in the same commit.
