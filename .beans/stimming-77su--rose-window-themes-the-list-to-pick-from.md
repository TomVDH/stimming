---
# stimming-77su
title: 'Rose window: themes, the list to pick from'
status: completed
type: task
priority: normal
tags:
    - toy:rosewindow
created_at: 2026-12-24T03:37:44Z
updated_at: 2026-12-24T05:14:13Z
parent: stimming-gkdu
---

Tom asked on 2026-12-13 for "more temples and architectural contexts incl. sci-fi, all about light and faux global illumination; three camera angles per theme". He named "a Parisian café with stained glass"; "fewer than 8 is fine". This is the spec. Tom picks before any code.

## Themes

| Theme | The window | The room | Tap to light | The light |
|---|---|---|---|---|
| Cathedral (today) | A blue and ruby rose | Limestone nave, pews | Candles | Shafts in dust |
| Parisian café | A tall street front: clear panes below, flowers and leaves in coloured glass above | Marble tables, bentwood chairs, zinc bar, mirrors, tiled floor | Glass globe lamps | Patches on tables and floor; the mirrors show them again |
| Prayer hall with a wall of coloured windows | Seven tall arched windows, small panes in red, yellow, blue and green | Carved columns, tiled walls, a deep red carpet | Hanging brass lamps | Low sun lays the whole wall of colour across the carpet |
| Concrete chapel | Many small deep windows at odd places, each one colour | Rough white walls, a dark floor, a few benches | A row of small candles | Each window throws one coloured beam |
| Space station chapel | A round window with the sun outside and no air | Pale metal ribs, floor rails, seats | Light strips | Hard edges; the sun slider is one orbit, with a sharp dark side |

## Rules for each theme

- One flat window wall, so the light map, the haze and the bounced light of today work without a second sun projection.
- Three views, one kind of lamp, and its own bounced light.
- Only the open theme's shaders compile. An idle theme costs nothing.
- The Theme row stands in Settings. The cathedral is the first theme.
- The two easter eggs stay with the cathedral.

## Order of work

- [x] Tom picks the themes: "Start the café" (2026-12-23)
- [x] Split the cathedral out of the light code, with no change to its look
- [x] The café, one visual step at a time, each with Tom's look
  - [x] The room and the window
  - [x] Tom's look at the room and the window: "Looks right" (2026-12-23)
  - [x] Furniture: marble tables, bentwood chairs, the zinc bar
  - [x] Tom's look at the furniture: "Looks right" (2026-12-23)
  - [x] Glass globe lamps that a tap lights
  - [x] Tom's look at the lamps: "Looks right" (2026-12-23)
  - [x] Three views: Room, Behind the bar, At a table
  - [x] Tom's look at the views: "Looks right" (2026-12-23)
  - [x] Its own room sound: a short echo and no bell; the echo and the bell belong to the cathedral
  - [x] Tom listens to the room sound: "Sounds right" (2026-12-23)
  - [x] The help card's first line says "room" in both themes: it is the toy's line in `toys.json`
  - [x] The Theme row in Settings
  - [x] Tom's look at the Theme row: "Looks right" (2026-12-23)

## Summary of Changes

- The cathedral moved to `rosewindow/rooms/cathedral.js`, with no change to its look. The light code now reads any room file.
- The Parisian café is the second theme: `rosewindow/rooms/cafe.js`. It has its own glass, furniture, twelve globe lamps, three views and a short echo.
- The Theme row in Settings opens either theme. The pick stays for the next visit.
- Tom has not picked the prayer hall, the concrete chapel or the space station chapel. Each needs a new bean and Tom's yes.
