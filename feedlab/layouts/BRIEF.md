# Brief: two layout directions, E and F (stimming-ly3t)

Tom, 2026-12-29: "a couple more spikes for diff layouts -- the dial can return, be redone, reworked -- just dont lose sight of signal stim -- get codex on it as well for an equal amount".

Claude draws A to D. Codex draws E and F: two directions of its own, each different from the other and from A to D.
These are throwaway spikes to choose a layout from. Nothing here ships.

## Files

- Write only `codex-e.js`, `codex-e.css`, `codex-f.js` and `codex-f.css` in this folder.
- Read first: `kit.js` (the data and parts), `base.css` (shared type and controls), `picture.js` and `picture.css` (A and B, a worked example), then `DESIGN.md` and `shared/menu/dial.css` for the look and the live dial.
- No new dependency, no build step, no git, no server, no browser. Claude runs and checks the pages in the cloud.

## The contract

```js
import * as kit from './kit.js';
export default {
  key: 'e', name: 'Two or three words', by: 'Codex',
  draw({ root, page, toy, signal }) { /* fill root */ },
};
```

- `page` is `menu`, `annex` or `credits`. `toy` is `pop` (has words) or `pins` (has none).
- `root` is a fresh `<div class="ly sp-e">`. Scope every CSS rule to `.sp-e` or `.sp-f`, and start your own class names with `e-` or `f-`.
- Pass `signal` to every listener and to `kit.play`, so that nothing runs after a switch.
- Get every asset path from `kit` (`stillOf`, `iconOf`, `wideOf`, `page`). The single-file copy depends on it.
- The viewer's bar covers the bottom `--rv` (46 px). `--H` is the free height.

## What each page holds

1. **Menu.** The wordmark (`kit.mark()`), Toys / Vistas, the series (`kit.seriesOf`), every toy of the side (`kit.rollIds`), and a large picture (`kit.stillOf`) and name for the toy in hand. A click on a toy opens it (`kit.page`).
2. **Annex.** Back to toy, the name, the Flemish name and IPA, the motto, and for `pop` the words (`kit.words.pop.idea` and `.how`), the song, its sources and Also try. For `pins`: the name parts, the one line `kit.NO_WORDS`, and the footer. Nothing else.
3. **Attributions** (`credits`). The statement first (`kit.statement`, a placeholder that Tom writes), then the source list, small, in columns, like a bibliography. `kit.pointAtSources` tells you which toys a source lights.

One direction is one idea carried over all three pages.

## Signal Stim, and Tom's rulings

- A white box means flash, hover or press, or the name of the thing in hand. No other boxes, cards, outlines, pills, glass or shadows.
- Motion runs in steps at 30 fps (`kit.play`, or CSS `steps()`). An idle page draws nothing. Reduced motion shows the end state.
- Upright and square: no tilts, waves or bounces. The wordmark stands top left.
- The preview is never a round picture. The stills are 512 px squares.
- Series must not take much room: hexes, not a row of tabs.
- The old dial held 12 random toys and dealt again on a press. Tom: the deal "hampers exploration". A dial may return if you can reach every toy on it, in order.
- "Be a little bolder." No generic landing page look, no counts, no "N toys" labels, no made-up copy, no eyebrow labels.
- The annex reads wide: one left gutter that everything lines up on, and a name that is large but not page-filling.
- Type: `--slab` for names and labels, `--sans` for writing. No other font.
- It works at 1440x900, 1920x1080 and 390x844 (touch, no sideways scroll), by mouse, keyboard and touch.
- Comments: one fact each, 12 words or fewer. No em dashes.

## Taken, so choose something else

- **A** a full-height picture at the right. **B** a wide picture on top.
- **C** a large dial half off the left edge. It turns through the toys, and on the other pages through the parts of the page.
- **D** one full dial in the centre that holds every toy at once, with a square picture inside it and words at both sides.
