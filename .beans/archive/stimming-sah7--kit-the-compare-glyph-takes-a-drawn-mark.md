---
# stimming-sah7
title: 'Kit: the compare glyph takes a drawn mark'
status: completed
type: task
priority: normal
tags:
    - toy:deepfield
created_at: 2026-12-07T07:04:50Z
updated_at: 2026-12-14T20:13:21Z
parent: stimming-oz6i
---


Tom (2026-12-07): 'Yes, make it'. Compare.glyph in shared/catalog takes a drawn element as well as text, so Deep Field's size chart shows a small spiral for the Milky Way. Star Chart and Planetarium keep their text glyphs.

- [x] Kit: Compare.glyph takes a string or a function that gives an element
- [x] Deep Field: a spiral mark in the card's ink, cap height
- [x] Docs: shared/AGENTS.md, docs/toys/deepfield.md; Tom judges

## Summary of Changes

`Compare.glyph` takes a text character or a function that gives a drawn mark; the card sets a drawn mark at cap height in its ink (`.c-glyph`). Deep Field passes the Milky Way's spiral. Star Chart and Planetarium keep their text glyphs.
