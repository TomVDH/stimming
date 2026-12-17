---
# stimming-0sy8
title: 'Sonder: probe with a CS2 tower from Smilies'' Vancouver Condos Pack and Sonder''s rooms'
status: in-progress
type: task
tags:
    - sonder
created_at: 2026-12-17T21:06:03Z
updated_at: 2026-12-17T21:06:03Z
parent: stimming-msj1
---

A local probe page (sonder/van-build-probe.html) shows the High001 L5 5x4 tower from Smilies' Vancouver Condos Pack (Paradox Mods 140938) with Sonder's room shader behind its 1,324 panes.

Tom says Smilies gave approval for the use.
The tower data is baked locally by sonder/bake/cs2/probe.py into sonder/bake/raw/cs2/, which git ignores. Nothing of the pack is committed.
The bake chains panes on one floor that meet edge to edge, then splits each chain into rooms: living rooms span two panes, narrow rooms are kitchens or studies, the street floor holds shops. One chain start keeps one split on every floor, so flats stack.

Before it ships: a credits row and the credits page (what, by Smilies, the permission, link), the baked data in the repo, and three from the importmap CDN, not node_modules.
Open: one corner pane shows a white strip; rooms on faceted bends use each pane's own frame.
