# Menu icons: split the inline script into modules

Status: done 2026-11-30 (Tom: one run, no slice checks) · Bean: `stimming-6sk7`

Tom, 2026-11-30: the inline icon script in `index.html` is "deadly". It is lines 4912 to 15290, about 10,400 lines in one closure. No visible change.

## What is there

| Part | Where | Size |
|---|---|---|
| Shared defs (`rim`, `lit`, `g-gray`, `grain`, some icon defs) | `<svg class="defs">`, lines 252 to 447 | 195 lines |
| Icon markup | inside 160 `<svg class="art">`; 117 carry markup, 43 are empty and drawn by script | about 2,000 lines |
| Helpers (`el`, `d`, `ring`, `polar`, `kit`, `hook`, `loop`, `$`) | top of the script | 120 lines |
| Icon code, about 130 blocks | the script body | about 10,000 lines |
| Menu wiring (Lab start and stop, brut style, `fitAll`, pointer) | end of the script | 120 lines |

- One closure means one throw stops every later icon (`stimming-ilmi`).
- Icon code finds its parts by global id (`$('ripple-rings')`). The markup lives in `index.html`. So no other page can draw an icon today.

## Target

```
shared/menu/icons/
  kit.js       helpers, the shared light, hook(), gsap from window
  defs.js      the shared defs as a string; ensureDefs()
  <id>.js      one per toy: export markup, export draw(svg, kit)
  all.js       static imports of every <id>.js, for the menu
  mount.js     mountIcon(svg, id): one live icon on any page
shared/menu/icons-menu.js   the menu boot: draw every tile, brut, fit, pointer
```

- `<id>.js` exports `markup` (the SVG inner markup and its `viewBox` and `data-box`) and `draw(svg, kit)`. `draw` returns `{ play, rest }` or `{ enter, move, leave }`.
- Ids stay as they are. Lookups go through `svg.querySelector`, not `document`.
- Shared defs used by icons move into `defs.js`. Defs used by one icon move into that icon's markup.
- `icons-menu.js` loads before `dial.js`, so the dial still finds drawn icons. Each icon draws in its own `try`: one throw stops one icon.
- GSAP stays the cdnjs UMD 3.13.0 build. `kit.js` reads `window.gsap`. `mountIcon` loads the two UMD scripts when a page has none.

### For the annex

```js
import { mountIcon } from '../shared/menu/icons/mount.js';
const icon = await mountIcon(svgEl, 'pool');  // draws, fits, wires nothing
el.addEventListener('pointerenter', e => icon.enter(icon.local(e)));
el.addEventListener('pointermove', e => icon.move(icon.local(e)));
el.addEventListener('pointerleave', () => icon.leave());
```

`mountIcon` gives every icon the full set: `enter, move, leave, play, rest, local`.

## Steps

| Step | What | Who |
|---|---|---|
| 0 | Baseline: in the pane, record each tile's SVG at rest (a hash per id) and console errors, at `?all` | Opus |
| 1 | `kit.js`, `defs.js`, `mount.js`, `all.js`, `icons-menu.js`. Move the first 9 icons (pool to cube). Proves the shape. | Opus |
| 2 to 9 | Move the rest in source order, about 16 icons a slice | Sonnet, one slice at a time |
| 10 | Delete what is left of the inline script. Update docs. | Opus |

Each slice:

1. Check `git diff index.html` for that range. Another chat's open edit there stops the slice until it lands.
2. Sonnet moves code and markup with a script, never by retyping. It removes both from `index.html`.
3. I check: the hash per id at rest matches the baseline; no console error; hover and leave on three icons of the slice look as before.
4. Commit through `tools/commit.sh --hunks` for `index.html`. Push.

## Risks

| Risk | Answer |
|---|---|
| Icon chats edit icon code in `index.html` now (`oaq6`, `2kln`, `jqgg`, `w0va`, `p7fe`, `ptdt`, `ft1l`) | Slice 1 updates `icons/AGENTS.md` and `docs/menu.md`: moved icons live in modules. A note goes to the shared notes folder. |
| Module icons draw after the parse, not during it | Modules run before `DOMContentLoaded` and before `dial.js`. The shelf at `?all` may show one empty frame. I check it in the pane; if it shows, the tiles wait for a ready flag. |
| About 135 small files on the menu | GitHub Pages serves HTTP/2. If the load time grows, `npm run build` can bundle `all.js` later. |
| Icon CSS in `index.html` (`#windmap` style) | Moves into that icon's markup. |

## Not in this work

- Wiring the annex. Its own chat calls `mountIcon`.
- Any change to how an icon looks or moves.

## Outcome

- 167 icon modules, plus `kit.js`, `defs.js`, `all.js`, `mount.js`. The inline script keeps only GSAP set-up and the title letters (79 lines).
- `index.html`: 15,291 lines to about 2,260.
- Five dead drawers with no tile are gone: slime, cube, peel, ulam, gears.
- Check: every tile's SVG at rest matches the baseline, except Postcard and Crossing, which vary per load in the old code too.
- `mountIcon` draws Bread Machine, Caustic pool, Kaleidoscope and Fidget board live on a toy page.
- The serieslab workbenches fill their borrowed tiles from the modules.
