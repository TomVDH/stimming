# Brief: ten layout directions each (stimming-ly3t)

Tom, 2026-12-29: "a couple more spikes for diff layouts -- the dial can return, be redone, reworked -- just dont lose sight of signal stim -- get codex on it as well for an equal amount".

Tom, 2026-12-29, later: "kill A and B -- letès come up with at least 10 diretions -- have codex do 10 with the same parameters".

Claude draws ten and Codex draws ten. Codex has two: Type Specimen and Signal Reel. This round adds ten, `codex-01` to `codex-10`.
Go wide: each one is a different answer to "what is the front of this site", not a variation in spacing. Someone who sees all the thumbnails must tell yours apart at once.
These are throwaway spikes to choose a layout from. Nothing here ships.

## Files

- Write only `codex-01.js` to `codex-10.js` and `codex-01.css` to `codex-10.css` in this folder.
- Read first: `kit.js` (the data and parts; `annexParts`, `partHtml`, `nameParts` and `back` lay out an annex), `base.css` (shared type and controls), `edge.js` and `full.js` with their sheets (two finished directions), then `DESIGN.md` and `shared/menu/dial.css` for the look and the live dial.
- No new dependency, no build step, no git, no server, no browser. Claude runs and checks the pages in the cloud.

## The contract

```js
import * as kit from './kit.js';
export default {
  key: 'x01', name: 'Two or three words', by: 'Codex',
  draw({ root, page, toy, signal }) { /* fill root */ },
};
```

- `page` is `menu`, `annex` or `credits`. `toy` is `pop` (has words) or `pins` (has none).
- `root` is a fresh `<div class="ly sp-x01">`. The keys are `x01` to `x10`. Scope every CSS rule to `.sp-<key>`, and start your own class names with `<key>-`.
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

- The first round of Codex was sound but careful. Be bolder: let one idea take the whole screen, and use the pictures large.

## Taken, so choose something else

1. **Dial at the edge:** a large dial half off the left edge turns through the toys.
2. **Every toy on one dial:** a full ring of every toy, a square picture inside it.
3. **Tuner:** the dial unrolled into one straight radio scale across the screen.
4. **Belt:** lanes of toys run sideways, and the reading pages move sideways too.
5. **Spines:** a full-height slice of each toy's picture, side by side; one opens.
6. **Wall:** pictures edge to edge; the one in hand grows over its neighbours.
7. **Table of toys:** a periodic table, with the picture in its gap.
8. **Flap board:** a departures board of split flaps.
9. **Two rooms:** Toys are objects on a grid, Vistas are wide film strips.
10. **Projector:** one toy fills the screen in raster dots; scroll steps to the next.
11. **Type Specimen** (Codex) and 12. **Signal Reel** (Codex).
