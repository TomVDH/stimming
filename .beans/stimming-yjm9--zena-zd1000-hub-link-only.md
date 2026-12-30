---
# stimming-yjm9
title: 'Zena: ZD1000 hub, link-only'
status: todo
type: feature
priority: normal
tags:
    - shelf:link
    - lane:claude
    - toy:drone
created_at: 2026-12-18T18:47:59Z
updated_at: 2026-12-18T18:48:09Z
parent: stimming-vk1p
---

Tom, 2026-12-18: the ZD1000 modes are internal and link only. They are not on the main menu, in All Toys or in the Lab. The site is public on GitHub Pages: link only means unlisted, not private.

One unlisted hub page at `drone/zd1000/` opens Showcase (stimming-goq5), Wash (stimming-5j4s) and Recon (stimming-rhm8).
Branding on these pages only (Tom, 2026-12-18): name the ZenaDrone 1000 and quote ZenaTech's published claims; the airframe stays unmarked (stimming-9iv6).

- [ ] Page with `noindex` and no `toys.json` entry
- [ ] A picker into Showcase, Wash and Recon on the shared shell (`initPage`, `intro`)
- [ ] Each mode imports `drone/airframe.js`; no copy of the airframe
- [ ] Check that `tools/inventory.mjs`, `tools/ogtags.mjs`, `tools/sharecards.mjs` and the menu builders skip the folder
- [ ] A ZD1000 section in `docs/toys/drone.md`
- [ ] Tom looks
