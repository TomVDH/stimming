# Bar v3: the Signal bar

Status: in progress. Bean: `stimming-hvtr`. Cauldron is the first toy on it; nine more are earmarked (epic `stimming-a5rs`).
Tom's rulings: `DESIGN.md`, Rulings, 2026-11-16 and 2026-11-17. Workbench: `barlab/`.

Bar v3 replaces Bar v2 (`docs/plans/bar-v2.md`) toy by toy. Bar v2 comes out when Tom has signed off Bar v3 on every toy (Tom, 2026-11-17).

## What a toy does

- The `bar` spec does not change. A toy opts in: `initPage({ id, signal: true, bar })`.
- `?bar=signal` and `?bar=v2` pick one on any Bar v2 toy, for a check.
- Bar v2 still builds, hidden. Bar v3 draws from the same spec and acts through the same handles, so keys, stored values and the toy's code stay as they are.

## The bar

| Part | Rule |
|---|---|
| Place | One bar at the foot of the stage, centred. Three groups, parted by a slash: play (choice, actions), the main slider, the system (Sound, Settings, Dev with `?dev`, How to play). A page with an annex adds two ends: see About below. On a pilot toy the bar differs: see The refined bar below. |
| Surface | No boxes. Words and icons stand on the stage; each carries a dark edge. |
| Type | Iosevka Term Slab ExtraBold, 14 px, caps. Controls are 44 px tall, 46 px on touch. |
| Colour | White is the flash: a press, or a thing that lands. The toy's accent is a state that holds: the icons, the slider fill, a held pick. Words stay white. |
| Hover | The white flash box closes in from the sides (Tom's pick). |
| Press | The white box lands oversize on pointer down for one frame, holds at size, and parts on release. A key press shows no box. |
| Focus | An ink bar at the control's foot. Never a ring. |
| Presence | The bar stays while you play. It leaves after 8 s with no input and returns on the next one. |
| Narrow stage | Under 640 px the main slider joins Settings, and a row of options folds into its list. A bar that needs two rows drops its slashes. |

## Beats

All motion is in film frames at 30 fps, as in the intro. Every sequence stops when a newer one starts. Reduced motion shows and hides at once.

- First arrival, after the intro has gone: the flash fills for 2 frames, snaps to size, holds, then parts in 3 frames.
- Return: 5 frames. Leave: 3 frames.
- A sheet lands from its own button in 5 frames and leaves in 2. Its rows do not stagger.

## Sheets

- A sheet has no box. Its rows stand on a soft glass with no edge (Tom kept the glass).
- The choice opens a list: every option as a tile; a `group` on an option puts a heading across the list.
- Settings: the main slider on a narrow stage, the toy's rows, Quality, the build link, Reset. A `group` on a row opens a labelled section.
- A choice row with more than four options, or long names, steps one name at a time.
- Dev (`?dev`) is a popover, not a sheet (Tom, 2026-11-23: the full sheet hid the toy). It docks at the right or left of the stage, below the monogram, and stops above the bar. It lays no glass: the stage stays in view and live. A stage press does not close it.
- Dev rows: label, control, value. A slider shows its value. Each `group` is one line that opens its rows, one group at a time. One group shows its rows at once.
- Dev keeps its side (`stimming.devdock`) and each toy's open group (`stimming.<id>.devgroup`). Under 640 px it is a drawer above the bar, at most half the stage. It scrolls inside itself.
- How to play, behind (i): each input as a drawing (a mouse, touch points) or a hairline keycap, then what it does. A toy may pass `help: [[input, instruction], ...]`, one instruction per row with the verb first; without it the `keys` entries and the action keys make the list. Keycaps show only here.

## Top left

The toy's icon as a monogram: a white square with the toy's emblem cut out dark, the intro's flash box at rest. On a page with no annex it always stays. On a page with an annex it moves into the bar (About, below). Pointing parts the square; then the return chevron and the Stimming logo play, one letter per film frame. A click goes to the menu. A toy with no emblem shows the wordmark's S in the square.

## Floors

- Text on a held pick reaches 4.5:1: the fill and the text colour come from the accent's stops (`setAcc` in `shared/signal.js`).
- Controls are 44 px or more. Keyboard focus always shows.
- A disabled control shows at 40% and takes no input.
- A toggle action shows its state: the toy sets `aria-pressed` on its Bar v2 chip, and the button holds the toy's ink.
- While a sheet is open a key is the sheet's; the toy's own keys wait. Escape closes the sheet and does nothing else.
- Dev takes a key only while focus is in it; otherwise the toy's keys act. Escape closes it. Dev rows are 32 px tall, 40 px under 640 px: builder tools only.
- Only the pointer, keyboard focus or an open sheet keeps the bar. A mouse click does not.
- If the module does not load or the draw fails, Bar v2 shows again.
- After a mouse or touch press on the bar, focus returns to the stage, so the toy's keys act. A sheet closed by key returns focus to its button.
- An action button follows its Bar v2 chip: hidden, disabled, `aria-pressed`, and the HTML of its label when the toy rewrites it.

## Signal is the default (Tom, 2026-11-17)

Tom: "SIGNAL IS THE NEW DEFAULT AND WILL NOT BE A SWITCH -- afer we're done we're pulling out ALL legacy bars".
A toy with a bar spec gets Bar v3; it sets no flag. `?bar=v2` is a test switch until the old bar is pulled out. The pull-out is the last stage of `docs/plans/bar-v3-rollout.md`.

## Where the bar stands: `ui.cover()`

A toy that keeps its picture clear of the bar asks the shell; it never measures bar parts by itself.

```js
const c = ui.cover();          // { top, bottom, rects: [{ x0, y0, x1, y1 }] } in stage CSS pixels
const stop = ui.onCover(fit);  // fit runs when the boxes change
```

- `top` and `bottom` are the strips at the top and the foot that hold every bar part. `rects` has each part's box.
- Under Bar v3 the parts are the monogram and the bar. Under Bar v2 they are the corner rows and the key strip. One code path in the toy serves both.
- Bar v3 mounts after a toy's first fit. The first `cover()` can be all zero; `onCover` then fires.
- The boxes are layout boxes: a bar in a beat, or a bar that has left, still counts.
- `?qa` on a toy's address puts the bar's handles on `globalThis.__stimUI`, for a test script.
- An action leaves the bar while the toy hides its Bar v2 chip, and returns with it. Railgun shows Reset only after a kill.
- A group wider than the stage wraps its own parts. Window seat on a phone has three rows.
- An action may open a tray: `tray: { title, hint, touchHint, options, onPick }`. Bar v3 draws it as a grid sheet; the action's handle gets `tray.open(on)` and `tray.isOpen`. Each option carries `data-value`, so the toy can start a drag from it. Prism's Pieces is the first.
- `tray: { ribbon: true, ... }` draws the shared ribbon tray instead. See Tray below.
- How to play has a drawing for each of: click, drag, hold, hold and drag, release, scroll, circle, move, and their touch forms. An option's colour dot keeps its colour.

## Tray

A tray shows a toy's pieces as one ribbon of tiles, group by group. Star Chart's star tray is the reference. Code: `shared/signal-tray.js` and `shared/signal-tray.css`. Tom's yes for the shared tray: 2026-11-28.

```js
actions: [{ verb: 'star', label, tray: {
  ribbon: true, title: 'Star', closeKey: 'S',
  options: [{ value, label, group, preview, about, aria, size, colour }],
  get: () => current, onPick: v => pick(v), onOpen: on => {},
} }]
// The bar's choice opens the same tray: choice: { label, ribbon: true, options, onPick, onTrayOpen, onTrayPick }.
```

| Part | Rule |
|---|---|
| Glass | The soft glass covers only a band 70 px above the ribbon. Its top 70 px fade in. The stage stays in view above it. |
| Place | Bottom `calc(var(--pad) + var(--barh) + 14px)`, as every sheet. Centred, 980 px wide at most. |
| Heading | The name of the pointed, focused or picked tile. An option's `about` adds one line under it. |
| Tile | A preview slot over the name. The slot holds an SVG glyph, a webp flipbook or a canvas swatch. `size` (0 to 1) scales it in its well. |
| Picked | The name is a full-width tab at the frame's foot: `--acc-fill`, its text `--acc-on`, as a held pick does (Tom, 2026-11-28). Never a literal colour. |
| Hover | The flash box closes in from the sides in 3 frames. |
| Focus | An ink bar at the name's foot. Never a ring, on a tile or on a page arrow. |
| Groups | `group` on an option starts a stretch of the ribbon. Its name stands over its first tile, in B612 caps. A stretch with no name keeps the row, so tiles align. A wider gap parts the groups. |
| Ends | Page arrows show only where more lies. The ribbon's ends fade there. An arrow takes no focus. |
| Motion | One critically damped spring (about 0.25 s, no overshoot) carries the wheel, a mouse drag and its throw, touch, the keys and the arrows. Every move settles on a tile. No CSS scroll snap. |
| Keys | Caught at the window while the tray is open; the toy's keys wait. Left and right step, up and down jump a group, Home and End, a letter jumps to the next name, Enter picks, Escape or `closeKey` closes. |
| Beats | Lands in 5 frames, leaves in 2. A pick holds 2 frames, then the tray leaves. Reduced motion shows and hides at once. |

- A choice with `ribbon: true` opens the tray from its button; a pick sets the choice. `onTrayPick(value, tile)` takes the pick instead, with its tile. `onTrayOpen(on)` hears it open and close, so a toy can draw its swatches then. No toy catches the `.sg-pick` click.
- The action's handle: `ui.action(verb).tray` gives `open(on)`, `toggle()`, `isOpen`, `sync()` and `order`. It comes with the Signal bar, so it is null before the bar mounts.
- The tray is built once and outlives a bar draw: its scroll and open state hold.
- A tray closed by any input returns focus to the stage.
- The toy styles only its own preview, such as Star Chart's glyph colour. It never restyles the tray.
- Star Chart, Sorting, Cauldron, Fruit, Pop field, Fireworks and Galaxy are on it.

## About: the way into the annex

Tom, 2026-11-28: on a toy that takes the scroll, drag or wheel, a scroll down into the annex is not clear, so the bar shows the way.
Tom's pick, 2026-11-29: Bookends, "for now". Bean `stimming-5yz1`. Pilot: Pin art.

- The bar shows About only while the page shows its annex: `section.about` with a display other than `none`. The toy sets no flag.
- Bookends: the monogram opens the bar, and `About` with a down chevron closes it. Each is a group, parted by a slash. On the refined bar About is the `i` keycap instead (below).
- A click scrolls the annex into view, smoothly, or at once under reduced motion. Focus moves to the annex heading.
- A toy hooks in by showing its annex. The annex page in `shared/` is not built yet (`docs/plans/annex.md`); the pilot shows its old `section.about`.
- A page with no annex keeps the monogram top left, as before.
- Open: the monogram in the bar leaves with the bar after 8 s; on the top left it always stays.

## The refined bar (pilot)

Tom's rulings, 2026-11-29. Bean `stimming-5yz1`. Pilot: Pin art. Tom, 2026-11-29: "Go for all toys -- 4 by 4". The toys on it are listed in `REFINED` in `shared/signal.js`; four join per commit, in shelf order. The rest keep the bar above until their turn.

```
monogram / toy controls // [i] [?] [settings] [sound]
```

| Part | Rule |
|---|---|
| Separators | A slash parts the groups. A double slash comes before the main controls. Nothing parts the controls inside a group. |
| Gap | Every mark has 13 px of air each side: 26 px between two marks in a group. |
| Main controls | Hairline keycaps, as in How to play, in the toy's ink. Order: About (`i`), How to play (`?`), Settings, Dev with `?dev`, Sound. |
| About | The `i` keycap. The About word and its end group leave. |
| Monogram | It keeps its size when pointed, so the bar never shifts. The square parts in three frames and a back chevron takes its place. The Stimming logo plays just above it, at 20 px. |
| How to play | The sheet is up to 860 px wide; its rows flow into columns of 250 px or more. |

## Open

- The toy's name is not on the stage. Tom says where it goes, if anywhere.
- The intro's logo does not yet cut into the monogram's corner; the monogram lands with the bar.
- Not checked: a real touch screen; keyboard-only use from end to end.
