# Signal Stim: the bar

The one control bar. Every toy page is on it. The look in short: `DESIGN.md`, Bar and Tray; this file holds the full contract.
Code: `shared/signal.ts`, `shared/signal.css` (the Bar v5 section stands over the rules above it), `shared/signal-doors.js`, `shared/signal-row2.js`.
Each decision and its date: `docs/decisions.md`. A change of look is tried on a small toy, such as Pop field.

## What a toy does

- The toy passes one `bar` spec: `initPage({ id, bar })`. It sets no flag.
- `initPage` returns the handles from the core (below). Signal Stim draws from the same spec and acts through the same handles.

## The core

`shared/signal-core.js` holds the bar's state with no markup. `initPage` builds it at once, so a toy has its handles before the bar draws; `shared/signal.js` draws later and listens to it.

| Handle | What it holds |
|---|---|
| `ui.choice` | `value`, `set(v, fire)`, `disabled`; option keys pick |
| `ui.slider` | `value`, `set(v, fire)`, `disabled`; a value snaps to min, max and step |
| `ui.action(verb)` | `set(null, true)` presses; `held`, `disabled`; `label` (HTML), `pressed` (true, false or null), `hidden`; `tray` once the bar draws |
| `ui.setting(id)` | Settings and Dev rows: `value`, `set(v, fire)`, `disabled`; stored under `stimming.<id>.<row>` |
| `ui.cover()`, `ui.onCover(fn)` | Where the bar stands (below) |
| `ui.hideControls()`, `ui.showControls()` | Only the way back shows, then all controls again |
| `ui.keys`, `ui.soundButton`, `ui.applyToy` | Kept for the old names; `soundButton.hidden` is the page's `silent` |

- A toy sets an action's label, toggle state and presence through its handle, never through the bar's buttons.

## The bar

| Part | Rule |
|---|---|
| Place | One bar at the foot of the stage, centred. Three groups: play (choice, actions), the main slider, then the system icons after a `//` (How to play, Settings, Dev with `?dev`, Sound). The way back stands at the stage's top. |
| Behind it | A feathered blur (14 px), only while the bar is in use: pointer over it, a press, keyboard focus or an open sheet. It reaches past the bar, fades out at the top and sides and ends at the stage's foot, with no darkening and no tint. It fades in over 6 steps at 30 fps and is hidden, so free, at rest. |
| Surface | No boxes. Words and icons stand on the stage. The words carry a dark edge; the icons carry none: the blur behind the bar keeps them legible. |
| Type | Iosevka Charon at weight 600 (it draws at 700), 12 px, caps, tracking 0.14em. Controls are 44 px tall, 46 px on touch, 48 px on a stage under 560 px. Sheet titles are Slab 800, 16 px; group heads Slab 600, 11 px, in `--acc-ink`; row names B612, 13 px, sentence case. |
| Colour | The toy's accent is the plate under a hovered, held or open control on the bar, the slider fill and the slashes. White is the flash: a press, a thing that lands, and every highlight inside a tray. Words at rest stay white. |
| Hover | The plate opens outward from the centre in 3 frames at 30 fps, in the toy's ink (`--acc-fill`); the label takes `--acc-on`. A button outside the bar, such as a menu footer control, takes the white flash box instead. |
| Highlight height | Everything that lights is 32 px tall, with equal air above and under. The hit area stays 44 px. |
| Reset and trays | Every Reset is the arrow, then the word. An action with a tray carries a chevron that turns over while the tray is open. |
| Order | Menus and selectors sit far left; a reset or shuffle action sits last, just left of the `//`. An action with `afterSlider: true` sits after the main slider. |
| Press | The white box lands oversize on pointer down for one frame, holds at size, and parts on release. A key press shows no box. |
| Focus | An ink bar at the control's foot. Never a ring. |
| Presence | The bar stays while you play. It leaves after 8 s with no input and returns on the next one. |
| Narrow stage | Under 640 px the main slider joins Settings, and a row of options folds into its list. A bar that needs two rows drops its slashes. Under 560 px the bar keeps one row: what does not fit stands behind a More door. |

## Beats

All motion is in film frames at 30 fps, as in the intro. Every sequence stops when a newer one starts. Reduced motion shows and hides at once.

- First arrival, after the intro has gone: the flash fills for 2 frames, snaps to size, holds, then parts in 3 frames.
- Return: 5 frames. Leave: 3 frames.
- A sheet lands from its own button in 5 frames and leaves in 2. Its rows do not stagger.
- The flash beat is the one standard for every menu that opens or shuts and every pick. Sheets, ribbon trays, a tray's children and a picked tile all use it. Open: the white `sg-box` as a 6 % sliver from the menu's own edge, the full box for 2 frames, then it parts (16 %, 34 %, open). Shut: the box fills and folds (40 %, 6 %), then hides. Pick: the full box for 3 frames, then it parts. One entry a frame at `UI_FPS`, driven from JS (`fr()`), never a CSS keyframe or an eased transition. A new menu takes this beat; it does not invent its own.

## Sheets

- A sheet has no box. Its rows stand on a soft glass with no edge (Tom kept the glass).
- The choice opens a list: every option as a tile; a `group` on an option puts a heading across the list.
- Settings: the main slider on a narrow stage, the toy's rows, Quality, and Reset at the top right. A `group` on a row opens a labelled section. Two columns of groups at most.
- A choice row with more than four options, or long names, steps one name at a time.
- Dev (`?dev`) is a popover, not a sheet (a full sheet hid the toy). It docks at the right or left of the stage, below the way back's line, and stops above the bar. It lays no glass: the stage stays in view and live. A stage press does not close it.
- Dev rows: label, control, value. A slider shows its value. Each `group` is one line that opens its rows, one group at a time. One group shows its rows at once.
- Dev keeps its side (`stimming.devdock`) and each toy's open group (`stimming.<id>.devgroup`). Under 640 px it is a drawer above the bar, at most half the stage. It scrolls inside itself.
- How to play opens and closes on one press: one page, the toy's help quip (`helpQuip` in `toys.json`) first, then the controls.
- How to play, behind the `?` keycap: each input as a drawing (a mouse, touch points) or a keycap from the shared family (`DESIGN.md`, Keycaps), then what it does. Keycap labels are in caps; instructions are in sentence case. Rows group by subject, else by device, in two columns at most, with no sideways scroll. A toy may pass `help: [[input, instruction], ...]`, one instruction per row with the verb first; without it the `keys` entries and the action keys make the list. Keycaps show only here.

## The way back: the diamond

A small line glyph floats at the stage's top, centred, cased in ink, with the bar's feathered blur while it is in use. It leaves and returns with the bar, and takes the same flash beats in a 32 px box over the glyph. It is one of twenty-three in `shared/glyphs.js`, picked at random on each load. Pointing or focus runs Signal Stim's own beats at 30 fps: the wordmark (21 px, no chevron, a dark edge) arrives under the bar's flash box, which lands and parts, while its wave starts at once and plays out in full. At 36 frames the white box lands as the bar first arrives (oversize, snap, hold), and the copy turns to two links, `< MAIN MENU | MUSINGS ↓`. They arrive as the bar does: the box holds three frames over them, then parts, and the words stand white with a dark edge. Each link then takes the bar's hover: the square-cut plate in the toy's ink. MAIN MENU goes to the menu; MUSINGS scrolls to the annex, and its accessible name says "Musings: about <toy>, below the stage". A toy with no annex shows only `< MAIN MENU`. Leaving plays the bar's exit: the box drops to a line, and the line closes. With reduced motion, pointing shows the links at once, with no box. On a touch screen, a tap plays the same beats and holds the links; a tap outside closes them. The link keeps the wordmark's width, so nothing moves. A click goes to the menu, at once with a mouse, before the links land. It always stays.

## Floors

- Text on a held pick reaches 4.5:1: the fill and the text colour come from the accent's stops (`setAcc` in `shared/signal.js`).
- Controls are 44 px or more. Keyboard focus always shows.
- A disabled control shows at 40% and takes no input.
- A toggle action shows its state: the toy sets `ui.action(verb).pressed`, and the button holds the toy's ink.
- While a sheet is open a key is the sheet's; the toy's own keys wait. Escape closes the sheet and does nothing else.
- Dev takes a key only while focus is in it; otherwise the toy's keys act. Escape closes it. Dev rows are 32 px tall, 40 px under 640 px: builder tools only.
- Only the pointer, keyboard focus or an open sheet keeps the bar. A mouse click does not.
- If the module does not load, the console says so; the toy's keys still act through the core.
- After a mouse or touch press on the bar, focus returns to the stage, so the toy's keys act. A sheet closed by key returns focus to its button.
- An action button follows its handle: `hidden`, `disabled`, `pressed`, and the HTML of its `label`.

## No switch

A toy with a bar spec gets Signal Stim; it sets no flag. `initPage` without a spec draws nothing; a page with no stage, such as a contact sheet, carries its own back link.

## Where the bar stands: `ui.cover()`

A toy that keeps its picture clear of the bar asks the shell; it never measures bar parts by itself.

```js
const c = ui.cover();          // { top, bottom, rects: [{ x0, y0, x1, y1 }] } in stage CSS pixels
const stop = ui.onCover(fit);  // fit runs when the boxes change
```

- `top` and `bottom` are the strips at the top and the foot that hold every bar part. `rects` has each part's box.
- The parts are the way back and the bar.
- Signal Stim mounts after a toy's first fit. The first `cover()` can be all zero; `onCover` then fires.
- The boxes are layout boxes: a bar in a beat, or a bar that has left, still counts.
- `?qa` on a toy's address puts the bar's handles on `globalThis.__stimUI`, for a test script.
- An action leaves the bar while the toy sets its handle's `hidden`, and returns with it. Railgun shows Reset only after a kill.
- A group wider than the stage wraps its own parts. Window seat on a phone has three rows.
- An action may open a tray: `tray: { title, hint, touchHint, options, onPick }`. Signal Stim draws it as a grid sheet; the action's handle gets `tray.open(on)` and `tray.isOpen`. Each option carries `data-value`, so the toy can start a drag from it. Prism's Pieces is the first.
- `tray: { ribbon: true, ... }` draws the shared ribbon tray instead. See Tray below.
- How to play has a drawing for each of: click, drag, hold, hold and drag, release, scroll, circle, move, and their touch forms. An option's colour dot keeps its colour.

## Tray

A tray shows a toy's pieces as one ribbon of tiles, group by group. Star Chart's star tray is the reference. Code: `shared/signal-tray.js` and `shared/signal-tray.css`.

```js
actions: [{ verb: 'star', label, tray: {
  ribbon: true, title: 'Star', closeKey: 'S',
  options: [{ value, label, group, preview, about, aria, size, colour, children }],
  get: () => current, onPick: v => pick(v), onOpen: on => {},
} }]
// The bar's choice opens the same tray: choice: { label, ribbon: true, options, onPick, onTrayOpen, onTrayPick }.
```

| Part | Rule |
|---|---|
| Glass | The soft glass covers only a band 70 px above the ribbon. Its top 70 px fade in. The stage stays in view above it. A tray made with `clear: true` (Star Chart's Optics) only dims, with no blur, so the picture it changes stays sharp. |
| Place | Bottom `calc(var(--pad) + var(--barh) + 14px)`, as every sheet. Centred, 980 px wide at most. |
| Heading | The name of the pointed, focused or picked tile. An option's `about` adds one line under it. |
| Tile | A preview slot over the name. The slot holds an SVG glyph, a webp flipbook or a canvas swatch. `size` (0 to 1) scales it in its well. |
| Children | `children` adds a separate expand button: a row of pips under the parent's name, one per child (a ring shut, filled open), at least 44 px wide, with the tiles' white flash on hover. Pressing it opens the children inline after the parent, with no frame, their names on the parent's line. The band lands as a sheet does, stepped at `UI_FPS`: a white `sg-box` sliver at the parent's edge, the full box for two frames, then it parts from the middle (16 %, 34 %, open). A pick takes the same beat on its tile (full box for three frames, then 16 %, 34 %, open) before the tray shuts. Reduced motion skips both beats. The parent tile still picks the parent. The button uses `aria-expanded` and `aria-controls`; its child tiles appear inline after it. Only one branch is expanded at a time. Syncing a selected child opens its parent. |
| Picked | The name is a full-width bar at the frame's foot, 16 px tall: white with ink text. The toy's ink stays on the bar. |
| Hover | The white flash box opens outward from the centre in 3 frames, holds 2, then lets go to a hairline border (`oklch(1 0 0 / 0.5)`) that stays while the pointer rests. It sits behind the preview and the name (`z-index: -1` in the tile's own stacking context), with no difference blend, so a colour preview never turns negative; the name takes dark ink for the flash beat. Reduced motion: the border at once. |
| Focus | An ink bar at the name's foot. Never a ring, on a tile or on a page arrow. |
| Groups | `group` on an option starts a stretch of the ribbon. Its name stands over its first tile, in B612 caps. A stretch with no name keeps the row, so tiles align. A wider gap parts the groups. |
| Ends | Page arrows show only where more lies. The ribbon's ends fade there. An arrow takes no focus. |
| Motion | One critically damped spring (about 0.25 s, no overshoot) carries the wheel, a mouse drag and its throw, touch, the keys and the arrows. Every move settles on a tile. No CSS scroll snap. |
| Keys | Caught at the window while the tray is open; the toy's keys wait. Left and right step through visible tiles and expand buttons, up and down jump a group, Home and End, a letter jumps to the next name, Enter picks a tile or toggles its focused expand button, Tab reaches each visible control, Escape or `closeKey` closes. |
| Beats | The flash beat (Beats, above): lands as a sheet in 5 frames, shuts in 2. A pick takes the beat on its tile (6 frames), then the tray shuts. `SHEET_OPEN` and `SHEET_CLOSE` in `signal-tray.ts` hold the frames. Reduced motion shows and hides at once. |

- A choice with `ribbon: true` opens the tray from its button; a pick sets the choice. `onTrayPick(value, tile)` takes the pick instead, with its tile. `onTrayOpen(on)` hears it open and close, so a toy can draw its swatches then. No toy catches the `.sg-pick` click.
- The action's handle: `ui.action(verb).tray` gives `open(on)`, `toggle()`, `isOpen`, `sync()` and `order`. It comes with Signal Stim, so it is null before the bar mounts.
- The tray is built once and outlives a bar draw: its scroll and open state hold.
- A nested child can itself have `children`; opening it keeps its parent branch open and closes another branch at that depth.
- A tray closed by any input returns focus to the stage.
- The toy styles only its own preview, such as Star Chart's glyph colour. It never restyles the tray.
- Star Chart, Sorting, Cauldron, Fruit, Pop field, Fireworks and Galaxy are on it.

## About: the way into the annex

- The way back's MUSINGS link leads to the annex on every page that has a `section.about`; the shell builds the annex there (`shared/annex.js`). The toy sets no flag.
- An About control for the bar's end, a book on a filled plate in the toy's ink, is built and off: `SHOW_ABOUT` in `shared/signal.ts`.
- A click scrolls the annex into view, smoothly, or at once under reduced motion. Focus moves to the annex heading.

## Order and separators

```
toy controls // [?] [settings] [dev] [sound]
```

| Part | Rule |
|---|---|
| Separators | A slash parts the groups. A double slash comes before the system icons. Nothing parts the controls inside a group. |
| Gap | Every mark has 13 px of air each side: 26 px between two marks in a group. |
| System icons | One drawn set, 20 px, 1.5 strokes, square ends, with no button border. The plate is a 32 px square in the toy's ink. On a stage under 560 px they stand in the top right corner. |
| How to play, Settings | 680 px wide at most; the content sets the height. |
| Name rail | `shared/signal-row2.js` names the controls left of the `//`. Sheets and trays stand 30 px higher to clear it. |

## Open

- The toy's name is not on the stage. Tom says where it goes, if anywhere.
- The intro's logo does not yet land in the way back.
- Not checked: a real touch screen; keyboard-only use from end to end.
