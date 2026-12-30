# Controls standard

Keys, verbs, help, Settings and the Dev menu. How the bar looks and moves, and its API: `docs/reference/bar.md`. Look: `DESIGN.md`.
Toys move to these rules one at a time, each in its own bean. Why a rule holds: `docs/decisions.md`.

## The bar

- The toy passes one `bar` spec to `initPage`. The shell builds every control. Never restyle the shared bar from a toy.
- The bar holds what play needs: one choice, a few actions, one main slider.
- A control outside the bar (a lab, an overlay) uses the real `sg-` parts from `shared/signal.css` inside `.sg-ui`, 44 px tall. Never hand-copy a part (`DESIGN.md`, The Lab Voice Rule).
- Check 1280 px, 375 x 812 and 812 x 375.

## Keys

| Key | Means on every toy |
|---|---|
| Space | The toy's main verb, a press or a hold |
| Enter | The same as Space, or picks the focused thing |
| Esc | The shell's: it closes a sheet, the tray, Dev or the gate. A toy never binds it |
| 1 to 9, 0 | Pick the bar's choice options, in order |
| ← → ↑ ↓ | Move, aim or select inside the toy |
| R | Reset: back to the start. Nothing else |
| C | Clear: empty what the player added. Nothing else |
| S | Shuffle. Nothing else |
| V, Home | Next view; back to the first view |
| Shift | A modifier: more, finer or faster |
| Ctrl, Cmd, Alt | Never bound |

- Any other action takes the first free letter of its label.
- A key that changes what the toy is also has a bar action, a choice option or a Settings row. A small extra may stay keyboard-only; `access.motor` then lists `keys`.
- A toy's own `keydown` handler skips modifiers, repeats, text fields, open sheets and the gate. A shell handle for this comes with `stimming-k3yh`.

## Pointer

- A press becomes a drag after 8 px or a hold after 260 ms; otherwise it is a tap.
- Capture on press. `pointercancel` and `lostpointercapture` end every gesture.
- A right-click verb has a long-press form. A double-click verb has a second way in. The wheel is for zoom only.

## Words

- Verbs: Clear empties, Reset returns to the start, Shuffle randomizes, `+ Noun` adds. New, Restart and Rebuild become Reset or Shuffle.
- Reset is always in Settings. The bar shows it only after the player changes the scene, last among the actions. The shell draws its arrow.
- View picks a viewpoint. Camera is only for auto-follow or auto-cut. Lens is focal length. Zoom is a slider.
- Shared labels: "Time of day" for the time slider, "Speed" for pace, "Wind" and "Weather" as they stand.

## Help

- How to play lists every input: each action key, each choice key, each key the toy binds itself. `node tools/helpcheck.mjs <id>` reports a gap.
- One input and one instruction per row, verb first. The key is in the keycap, so the words do not repeat it.
- Input words come from `POINTER_WORD` in `shared/stim.ts`. Write click and drag; the shell gives the touch word.
- `helpQuip` in `toys.json` shows before the controls.

## Settings

Settings holds what a player may want. Builder tuning goes in the Dev menu.

- "Advanced graphics" holds the costly light, in this order: Global illumination, Ambient occlusion, Ray tracing, Screen reflections. Make the rows with `makeGraphics()` from `shared/graphics.js`; never by hand. Example: Transit hub.
- "Film" holds Letterbox, Tilt-shift and Glow, with these names in this order.
- Accessibility rows follow the toy's `a11y` flag. The shell draws them.

## Dev menu

Shown with `?dev`.

- The shell sorts the rows into a tree: system, module, section, all closed at first. The toy's own groups stand first, under Scene. How it sorts: `docs/reference/shared/devtree.md`.
- One line per shared module. It holds every setting of that module. Never list a module's settings one by one beside the toy's own rows.
- The rows come from the module's front: `fxRows(FRONT, values, onChange)` of `shared/fxrows.js`, or `moduleRows()` of `shared/devrows.js` for a module with no front. Labels, tips and units are the front's. Never write such a row by hand.
- Two modules in one system share the system's root rows: `systemRows()`.
- The shell also draws the search, the Changed switch and a Reset for each module. A toy never draws its own.
- A row that the toy moves by itself gives `start` as a function. Without it the row reads as changed.
- The toy's own rows stand in groups named for the thing they move: Camera, Lamps, Scene. Name the group on its first row; the rows after it join it. No long flat list.
- `All Dev values`, Reset is the shell's. A toy never draws its own.
- Example: `depanneur/src/ui/bar.ts`.
