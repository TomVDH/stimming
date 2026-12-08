---
# stimming-0xde
title: 'Toy bench: the desk lists every toy by shelf, Slate and Archive included'
status: completed
type: task
priority: normal
created_at: 2026-12-07T05:13:03Z
updated_at: 2026-12-07T05:13:56Z
parent: stimming-ls6f
---

Tom, 2026-12-06: "ensure out yoy bench has lla hte latest updates, improvmeents nad toys etc".

- [x] tools/hubdata.mjs decodes the folder path (the space broke it); hub.json and the tech tags refresh: 198 toys tagged, Solar loop and Sunbeam unlisted
- [x] Desk groups: Main, Slate, Lab, Archive, Unlisted (archived toys sat in Lab; Slate had no filter)
- [x] Pane check: All 200, Main 89, Slate 51, Lab 32, Archive 26, Unlisted 2; no console errors
- [x] Tom's look, then commit

## Summary of Changes

- accesslab/desk.config.js: groups Main, Slate, Lab, Archive, Unlisted; the picker sorts by group, the main shelf by number.
- tools/hubdata.mjs: fileURLToPath for the root, so a space in the path works.
- accesslab/hub.json and the PACK line in accesslab/access-data.js refreshed: 198 tech tags; Solar loop and Sunbeam unlisted.
- Not bench work: 30 toys lack a still, 50 lack an emblem.
