---
# stimming-4u89
title: 'Cauldron: ingredient selection tray'
status: scrapped
type: task
priority: normal
tags:
    - toy:cauldron
created_at: 2026-11-27T22:56:59Z
updated_at: 2026-12-14T20:13:00Z
parent: stimming-fskg
---


Add an ingredient selection tray in the style of the other toys.

## Progress

Added the ingredient ribbon and category shortcuts. JavaScript syntax checks pass. The page returns HTTP 200 on the existing dev server. Visual and gesture QA in the in-app browser pane remains.

## Tray correction

Restored visible ingredient art by giving the tray SVG gradients unique IDs. Removed category buttons and added ribbon paging arrows and edge fades. All 41 icon definitions generate without error. Visual QA remains.

## Reasons for Scrapping

Superseded by stimming-vz5b: Cauldron now uses the shared Bar v3 ribbon tray (shared/signal-tray.js); cauldron/tray.js is gone. Tom approved, 2026-11-28.
