# Nudges

A nudge is one quiet line over a toy. It tells the visitor what they cannot see.
Every toy gets nudges, one toy at a time, as we work on it (Tom, 2026-12-14: "we'll have to fill the nudges as we go").
The look is the Nudge Rule in `DESIGN.md`. This page is the process.

## The parts

| Part | Where |
|---|---|
| Module | `shared/nudge.ts` (`nudge()`, `nudgeShow()`, `nudgeToy()`), `shared/nudge.css` |
| Keycaps and gestures | `shared/keycaps.js`, `inputHTML` in `shared/signal.ts` |
| Icons | `NUDGE_ICONS` in `shared/glyphs.js` |
| Data | `toys.json`, the toy's `nudge` list |
| Runner | The Signal bar: it loads the sheets and runs the list in quiet spells |
| Edit | The desk (`accesslab/`), Help tab, Nudge section |
| Trial | The nudge lab, `accesslab/nudge.html`: the toy runs live, the line shows over play |
| Check | The toy with `?dev`: the Dev sheet's Nudge group shows each line on demand |

## The data

One entry per line, at most four per toy:

```json
"nudge": [{ "input": "azerty", "text": "Type to spell" }]
```

| Field | Value |
|---|---|
| `input` | A shortcode: a key word, a gesture word or an icon name. The lab's Shortcodes table lists each with its drawing. Empty gives no glyph. |
| `text` | The line. Facts only, sentence case; the module sets the caps. |
| `box` | Optional. `flash` (default) parts the box after landing. `hold` keeps the box behind the line. `fade` fades with no box, for quiet state lines. |

## Shortcodes

| Kind | Words |
|---|---|
| Keys | `azerty` (the keyboard), `space`, `bksp`, `arrows`, `esc`, `enter`, `tab`, `shift`, `ctrl`, `alt`, `cmd`, `option`, a letter or digit, `A / D`, `1-0` |
| Gestures | `click`, `double-click`, `right-click`, `drag`, `right-drag`, `hold`, `hold + drag`, `scroll`, `move`, `circle`, `release`, `two-finger tap`, `two-finger drag`, `three-finger drag`, `pinch out`, `pinch in` |
| Modifier and gesture | `shift + drag`, `ctrl + click` and the like |
| Icons | `info`, `sound`, `look`, `wait`, `settings`, `slowtv`, `spark`, `time`, `daytime`, `shuffle`, `loop`, `auto`, `rest`, `live`, `camera`, `headphones`, `tilt`, `fullscreen`, `science`, `secret`, `egg` |

A key nudge does not show on a touch screen.
A new icon goes into `NUDGE_ICONS`, with a bean and Tom's yes (shared change).

## Fill a toy's nudges

1. Read the toy's How to play and its doc. Name what a visitor cannot see: keys, hidden gestures, sound, a slow change.
2. Write one line per fact. Four at most. The first line is the most important.
3. Trial each line in the nudge lab: pick the toy, set Input and Text, Show, play the toy under it.
4. Copy the toys.json line from the lab's Export, or enter it in the desk's Help tab and save.
5. Check the toy with `?dev`: show each line from the Dev sheet's Nudge group.
6. Commit the `toys.json` hunk with the toy's bean. `toys.json` has mixed line endings: edit it with a byte-exact script.

A toy with nothing hidden gets no nudge. Never add a line to reach four.

## Rules

- Copy states facts. No quips, no reassurance, no self-reference.
- One line at a time. A line shows once per visitor and leaves at the first input.
- The nudge shows in the toy, never on the intro.
- The line style changes only in `shared/nudge.css`, from the lab's Export, with Tom's yes.
