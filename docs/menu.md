# The menu (`menu.html`)

> Parked (Tom, 2026-12-23): the menu is off the site for now. It lives, unchanged, in `menu.html`, which the Pages build does not publish.
> `index.html` is the raw index: a plain list of the main-shelf toys, written by `node tools/rawindex.mjs` from `toys.json`. The Pages build writes it again.
> To bring the menu back: move `menu.html` to `index.html` and take the raw index step out of the workflow.

What the menu is now. Rules only; the decisions and their history are in the vault, [[stimming/decisions]].
Terms follow `GLOSSARY.md`. Prose: ASD-STE100, double density.

## Page

- `menu.html` is a body fragment, and so is the raw `index.html`. The Pages build adds the doctype and the viewport.
- A script in the head sets `data-view` on the root from the address:

  | Address | `data-view` | Shows |
  |---|---|---|
  | `menu.html` | `dial` | Signal Dial: twelve main-shelf toys on a dial (a trio deal adds Planetarium and Lab Deep Field, below) over an unblurred WebGL2 CRT, with a top-centre fidget wordmark (Tom, 2026-12-14) + OKLCH mesh, top-right Re-roll `[R]`, and bottom Copyleft / AI / Attributions + stacked `onnøzelaer` chip over the convex OKLab rainbow cloud. The default. |
  | `menu.html?all` | `all` | Opens directly into the full-viewport All Toys page (floating dark blurred transparent-gradient header, `All`, a tab per open series, the dashed `More series soon` chip, `Lab`, and `×` close). |
  | `menu.html?lab` | `lab` | Opens directly into the Lab password gate (`celestible`, bare monochrome Signal flashes over crusty CRT grain). `lab/` redirects here in local dev only. |
  | `menu.html?raw` | `raw` | Leaves the fallback HTML shelf for local workbenches. |

- `toys.json` is the list of toys. The menu shows English names only.
- No JS, a failed load, an error or a script that stalls for 8 s leaves the fallback shelf.

## Signal Dial (live, v1.0)

Sources: `shared/menu/dial.css`, `shared/menu/dial.ts`; the CRT (still, loop, standby grain) is `shared/menu/crt.ts`, which series pages share. `npm run build` emits `dial.js` at its existing URL. The loader, startup state, icon orchestration, wordmark and navigation also build from sibling `.ts` sources. Legacy Clock files (`shared/menu/clock.css`, `shared/menu/clock.js`, `shared/menu/tube.js`, `shared/menu/mesh.js`) are parked and no longer linked from `index.html`.
When nothing is selected (after load, on Re-roll, after the pointer leaves the dial, or after 15 s of inactivity), the readout and picture smoothly fade to black while gentle CRT grain stays softly alive in the center of the dial.

- The deal uses 24 curated main-shelf toys: two dials with no repeated toy. Sonder is in the list too. Until 2027-01-01 the deal is even: these toys, Planetarium and Deep Field all have the same chance, with no rares, no tier odds and no trio deal (`evenDeal()`; Tom, 2026-12-15). A trio deal adds Planetarium and Deep Field (below). The selection balances simple, early and science toys with larger toys that have meaningful context or annex content.
- The Out there trio (Star Chart, Planetarium, Deep Field) shares one deal 60% of the time, each at a random slot, until 2026-12-21 local time (Tom, 2026-12-07). In a trio deal its members show no rare glow, and a real rare can still be drawn. Deep Field deals from its Lab tile; after the window, `?toy=deepfield` no longer pins it. A toy with no still shows standby grain on the CRT, and its still is asked for once. The rule is `spaceTrioDue()` in `shared/menu/controls.ts`.
- The first deal is free. Re-roll works five times per local calendar day (Tom, 2026-12-15), then its button and `R` shortcut wait until the next day. `stimming.reroll.day` stores the local date and the count.
- `?godmode` restores the All Toys button and `A` shortcut, and permits unlimited Re-rolls. Direct `?all` and `?lab` addresses still work.

- Readout: the name, the motto, then Play. The motto always holds two lines, so Play keeps one height (Tom, 2026-11-30). Play is a plain word: no line and no glow under it (Tom, 2026-11-30).
- A toy in an open series shows its mark over the title: the hex and the name in the series colour, with no box (Tom, 2026-12-06).
- "Best with sound" (`#sm-snd`) stands at the foot of the dial's middle (`.sm-acc-foot`), under Play. The access flags (`#sm-acc`) are parked: off through `FLAGS_PARKED` in `shared/access.js`, for the intro too (Tom, 2026-12-14: "we will park the access gates for now").
- The dial's middle has one small label style (`--lab`: Slab 800, 0.14em caps) for the sound note. The stage tag and the series mark stand a size up (`--tag`). Play is a plain word button: a bare label with the flash on hover. The stack's gaps come from one step, `--mid-gap` (Tom, 2026-12-14). The series name stands on the middle's axis with its hex hung to the left. A hairline ring stands round the content, and the frost spreads out from the middle over 1.6 s on each pick.
- Shell gutter: `--pad` holds on all four sides. The wordmark's capitals and the top-right menu's capitals share the top line. The footer text's baseline and the chip's foot share the bottom line. The `em` offsets in `dial.css` come from the metrics of Iosevka Term Slab; a new face needs new offsets.

### Legacy Clock notes (parked)

Files: `shared/menu/clock.css`, `shared/menu/clock.js`, `shared/menu/tube.js`, `shared/menu/mesh.js`. `menu.html` links only the first two.

### Deal
- The Clock deals twelve toys from a shuffled line. No toy comes back before every other toy had a turn.
- The last three hands are kept in `stimming.seen`, across loads. A new line puts their toys last.
- The deal follows Tom's tiers (Tom, 2026-11-30). When its turn comes, a toy is dealt by chance: A and B always, C and untiered 0.35, S 0.33. Else it sits out that line. Rares and mini-rares are dealt apart, less often: a concept or alpha toy (rare) joins about one hand in seven, a beta toy (mini-rare) about one hand in three (Tom, 2026-11-30: a little more), each drawn by tier odds and put in a random place. There is no separate rare flag.
- A rare or mini-rare toy shows a soft glow in its ink behind it for 3 s when it is dealt.
- The dial centre shows the toy's stage (concept, alpha, beta) over the title, in the intro's boxed stage style (Tom, 2026-11-30).
- Trial (Tom, 2026-11-23): `?dial=24` shows a 24-hour face. 24 toys stand at 15° steps, even hours on an outer ring (42%), odd hours on an inner ring (30%). The toys are 14% wide and the middle is smaller. The comet runs between the rings. The phone grid keeps twelve. Capture: `docs/qa/clock/01-dial24.jpg`.
- Re-roll (key R) shows after 5 s, under the clock, in the middle (Tom, 2026-11-25); the clock leaves room for it. It keeps its font and scales with the clock. It sends the old dozen back into blur in the comet's order, then runs the comet.
- The Clock has no link to `?all` or `?lab`. Both are flags.

### Middle
- It shows the name and the motto of the toy in hand. With no toy in hand it is empty: no words, no picture, no counter.
- The name's last line sits on one fixed line, a little above the centre. A longer name grows up; the hairline and the motto hang below.
- The page keeps its own words for screen readers. It shows them if the tube fails to build.

### Tube
- The tube shows the toy in hand: its still (`shared/stills/<id>.webp`) or its loop.
- `tube.js` draws in raw WebGL2 on `shared/gl.js`, in one pass, only on a change.
- Look: an oscilloscope screen (`scope/index.html`) and the railgun sight tube (`nvg/tube.js`), in colour.
  - Screen: a slight bulge, a quiet aperture grille, scan lines that widen where bright, halation from low mip levels, a faint rolling band, a power-on (dot, line, raster) when the first toy comes.
  - Sight: fine grain with no grid, new each field, uneven in slow patches; a few dead spots; a rare spark; a soft rim. Grain is never coarse or blotchy.
  - Warble: each scan line sits a hair off; a tracking band climbs the face about every 12 s. No slow sine sways.
- Words burn in: the name in Iosevka Term Slab, then the motto in B612. The core is always white. A soft band round each letter works against the picture.
- The picture is dark and deep in colour: a steep curve, more of each hue, full strength in the middle only.
- It lies behind the clock. Its plate is 124% of the face, with no hard edge; it fades out past the ring of toys. On a phone the plate is never wider than the window.
- No square shapes: every edge of the tube, its power-on and its wedge is a soft falloff.

### Selection
- The tube masks its picture away in a soft wedge from the middle to the toy in hand, so the icon stands on the clear page.
- The wedge turns the short way to the pointer and opens and closes with an ease. `aim()` in `tube.js` draws it. There is no selection element in the page.

### Intro
- On a fresh page the tube warms up to snow, holds, and switches off like a real set (raster to line to a dot that fades). Then the comet runs.
- The comet runs once round the toys' track in 1.6 s from twelve o'clock. It fades in where it starts and runs a little past twelve as it fades.
- It drops each toy off at its hour. The toy comes in out of the menu's grainy blur (`.js-reveal`), with no tilt and no wobble.
- `clock.js` draws the comet on a canvas: a white core in a soft halo, a tapering tail of shaded dots in the wordmark hues (magenta at twelve round to red). No rim, no minute marks, no blink after.
- The Clock holds a toy with `data-hold` on its `li`, not by removing `is-in`.
- The load runs in one line: the wordmark letters drop in once the fonts are in; the TV starts 0.3 s later; the wait dot at twelve becomes the comet head.
- The intro waits for the tube's shader build (0.9 s at most). The footer shader starts after the intro.
- While the comet runs, and until the tube's blink ends on a fresh page, toys take no hover and no focus (`shy`). A toy under the pointer or in focus shows when the hold ends.
- Reduced motion or a hidden tab shows the dozen at once.

### Unattended
- After 12 s with no pointer, key or touch, each hour in turn puts its toy on the tube for 3.6 s.
- It stops after two laps. Any input stops it. Reduced motion has no such show.

### Fit
- In the Clock view the wordmark, tagline, gaps and clock scale with the window height (`--pad`, `--gap`, `--title`, `--tag`, `--clk` in `clock.css`).
- The Clock row takes `1fr` (`grid-template-rows: auto auto 1fr auto`), so the dial sits vertically centred in the viewport and maximizes the free height between the header and footer: at least 200 px, at most 90% of the width and 1080 px. Below 200 px the page scrolls.
- The page fills the window: the footer and its glow stand on the bottom edge, with no band under them.
- A phone in portrait (640 px wide at most) shows the dozen as a grid of three with names, like the whole shelf: no dial, comet, tube or wait dot. A tap opens the toy. The Re-roll stands under the grid and shows at once. On load and on a Re-roll the dozen comes in out of a grainy blur, one toy after another, as the old menu did.
- Phones, portrait up to 640 px: the dial keeps 24 px clear of each edge. The page never pans sideways.
- Touch: the first tap on a toy shows it, a tap on another toy moves there, a tap away puts it down, a second tap on the same toy opens it. The check reads focus from before the tap.

### Footer
- The glow is `mesh.js` (raw WebGL2 on `shared/gl.js`, 0.4 of its CSS size): slow noise picks from six hues (magenta, violet, cyan, green, amber, red) mixed in OKLab, rising as a low horizon (340 px at most), dimmer at the foot.
- The pointer stirs and brightens it. It moves for 2.6 s after the last pointer move, then rests on one frame. Reduced motion draws one frame. Without WebGL2 the CSS glow stays.
- The credit chip sits in the middle. On hover or focus its bands light and "onnøzelaer" rises in under it, letter by letter, out of a blur, in a kept place. Under that, one row of quips in lower-case mono: "some of these are very wonky and may suffer from *ss performance", a faded dash, "made with the help of ai", a faded dash, and a "credits" link to `credits/`. A phone stacks them and drops the dash.
- The Clock shows no site version. `?all` keeps it.
- `clock.js` builds the footer from its own markup.
- Boot: the white, scan-lined wordmark appears before the icon modules load. One full staggered wave must finish; dependencies load alongside it. Each letter moves once, over 1.2 s with 140 ms between letters. Slow loads hold the resting logo. Data, bounded font readiness, controls and the first CRT frame or fallback gate entry. Videos do not. On readiness, the mark fades out, the dial deals at 110 ms a cell, and the existing chrome entrance runs once. There is no hidden skip gesture. Browser Back restores the existing hand and selection without replay. A fresh navigation waits for both the first wave and readiness. Reduced motion shows a static mark and skips entry motion; `?toy`, `?all` and `?lab` omit the mark. Failure or eight seconds without readiness restores the fallback shelf, including borrowed tiles.
- The dial footer (Tom, 2026-11-30): bottom centre, the onnøzelaer chip, a size down, with its hover text to its right; bottom left, the copyleft and Attributions line (Tom, 2026-12-14). Bottom right, "Reduced UI Motion" with a boxed 1/0 switch (Tom, 2026-12-14). The tagline stands under the wordmark on one wide line; "deny shareholder value" keeps its 24 s colour sheen and reads as plain text between sweeps (Tom, 2026-12-14). The wordmark reads Prutswerk, the Flemish name, one load in eight (`shared/footsteps.js`; `?mark=prutswerk` forces it; Tom, 2026-12-14). The same module holds the Steps foot trial, behind `?foot=steps`. All in the footer's text colour. Attributions and the other menu buttons use Signal Stim's centre-out, difference-blended hover (Tom, 2026-12-01). The AI note is on the credits page.
- The tagline's first sweep at boot covers all of it; after that the slow sheen runs only over "deny shareholder value" (Tom, 2026-11-30).
- Never clip on the root: the body then clips at its 8 px margin and boxes the glow.

## Wordmark

- The letters flash the footer's hues left to right: `mark-1` to `mark-8` in `DESIGN.md`. The menu title and `MARK` in `shared/stim.js` hold the same eight values.
- The wordmark and the name in the middle of the clock are Iosevka Term Slab (Tom, 2026-11-25); every heading, the tagline, the toy titles and the motto under the name are B612.

## Loading

Historical measurements: `docs/plans/loading.md`. The live dial waits for one full logo wave and menu readiness together. `shared/menu/loading.js` starts it; `startup.js` settles readiness or failure once.

- The wordmark, tagline and labels wait for their fonts (`data-fonts="wait"`, 1.2 s at most), then fade in once. No fallback face shows.
- Fonts load from `shared/fonts/`. No page links a font host for Gabarito or B612.
- At a click, the toy's tile shows the intro hairline under its icon (`.go`) after 0.25 s until the toy's page comes. Reduced motion gets a still line. A page from the history shows none.
- While the page loads, the comet head waits at twelve and breathes (`main::before` in `clock.css`, after 0.4 s). `clock.js` sets `data-clock="wait"` at the deal and `"on"` as the comet starts. Reduced motion gets a still dot.
- The view script and `clock.css` load in the head, so no paint shows the plain shelf before the Clock.
- `UI_FPS` in `shared/ui-motion.ts` is the shared developer value, currently 30. It controls menu GSAP, WebGL and entry frames, plus shell intro timing and tray updates. CSS animation and transition curves are sampled at this rate on menu and shell elements; this adds no idle polling loop. Browsers without CSS `linear()` support retain their native CSS timing. Toy simulations retain their own frame rates.
- `clock.js`, `tube.js` and `gl.js` preload from the head. The credit line waits for `data-clock`.
- The Clock waits for the whole page, because the icon modules draw the icons.

## Stills and loops

- Every promoted icon (Icon tab, 2026-11-25) has a static copy in `shared/tiles/<id>.svg`, for phones and other still uses (Tom). The tile itself shows the live card; until a card is ported, the static copy stands in (the swap bean).
- Every main-shelf toy has one 512 px WebP still in `shared/stills/`. `tools/stills.mjs` captures them; its header holds the command and the poke per toy. It also writes `shared/stills/index.json`, the ids with a still, so a page asks only for stills that exist.
- Renew a still when the toy's look changes. A toy that joins the main shelf needs one.
- A toy listed in `shared/loops/index.json` plays `shared/loops/<id>.mp4` in the tube, only while in hand.
- At idle after a deal, the dial loads the stills of the twelve toys, then their loops into memory. A hover then makes no request.
- A loop is 5 s, 256 px, 24 fps, H.264, no sound. Its end cross-fades into its start. `tools/loops.mjs` captures them. A toy with no good loop keeps its still.

## Menu icons

Rules for drawing icons: `icons/AGENTS.md`.

- Each icon is SVG of the toy's own object, live under the pointer.
- It reacts to the pointer (enter, move, leave). A GSAP 3.13 timeline gives its idle motion: `{ play, rest }`.
- One module per icon: `shared/menu/icons/<id>.js`. It exports `attrs`, `markup` and `draw(svg)`. `draw` returns `{ play, rest }` or `{ enter, move, leave }`.
- `kit.js` holds the helpers; `context(svg, id)` scopes `$` to the icon's own svg. `defs.js` copies the shared defs in `menu.html`; keep both the same.
- A new icon: add its module, then add it to `all.js` in menu order. The tile in `menu.html` keeps an empty `<svg class="art">` with its `viewBox`.
- `shared/menu/icons-menu.js` draws every icon into its tile, then wires the shelf. It loads before `dial.js`. One icon that throws stops only itself.
- Another page draws a live icon with `mountIcon(svg, id)` from `shared/menu/icons/mount.js`. The call loads GSAP and the defs when the page has none. The page wires its own pointer events.
- Every icon module has a static copy at rest in `shared/menu/icons/static/<id>.svg`, with the defs it paints with; `index.json` there lists the ids. A page paints it first and swaps in the live icon when it loads. `tools/iconstatic.mjs` writes the set (Tom, 2026-12-13); run it again after an icon changes. The 34 hand copies in `shared/tiles/` are older and separate.
- Wafer hunt, Beiaard and Koterij have no icon code; their markup stays in `menu.html`.

## Series

- Every toy carries `series` in `toys.json`. `series.json` defines each key (`name`, `nl`, `kind`, `icon`, `badge`, `color`); its key order is the section order.
- One series per toy. Where a place and a theme both fit, the place wins.
- Out there and Vistas (`OPEN_SERIES` in `dial.ts`) have tabs in All Toys. Each tab shows the series hex, name and count. It lists main-shelf toys by number, then Lab toys by name, without a password. Archived toys stay in the Archive. The dial shows the series hex and name above each member's title.
- At 780 px and below, the header hides More series soon to leave room for the tabs. At 520 px and below it also hides the dividers.
- The Series switch (in `?all`) groups the shelf under dividers or lays it flat. The main shelf opens flat; the Lab opens in sections. The choice is kept in `stimming.series`. No JS or a failed fetch leaves the flat shelf.
- Divider: a wavy line in the series colour, the icon and the name in its gap. No counters.
- The Lab has two more sections, in both views: Slate first, Bench last. `"slate": true` in `toys.json` puts a toy in Slate, for promotion later. `"bench": true` puts an iteration piece in Bench. An empty section does not show.
- All Toys ends with an Archive section: every toy with `"archive": true`, under one line saying they are unsupported (Tom, 2026-11-30). An archived toy is never dealt and is not in the Lab.
- Series icon: a shot in a hexagon ring, in the series colour. `shared/series/shots.js` holds every shot and `shotIcon()`.
  - A shot is a small Dutch-angle picture, its subject whole and centred, on a sky in the series hue. It draws the idea of the series, never one of its toys.
  - No gold border, sparks, depth, tilt, wobble, sheen or birds. Every series wears the same thin ring.
- The old badge and constellation code stays off (`SERIES_ON`).

## Site version

- The footer shows `0.N` in `?all`; its codename is in the tooltip.
- It steps once per signed-off toy. The codename is that toy's Dutch name from `toys.json`. Tom may set a version himself.
- Signed off: `data-done` on the toy's `.intro` div and its menu `li`. Nothing on screen shows it. Only Tom gives it.

## Workbench

`menulab/` is archived (Tom, 2026-12-08): the concepts it tried (Dozen, Clock, Dial, Drum) are in git history. A menu concept must stay usable first.

## Favicon

- The menu shows an S in a black circle; it moves one hue of twelve on each load (`shared/favicon.js`).
- A toy page shows its full-colour menu icon, from `shared/favicons/<id>.png`.
- After a menu icon changes, run `npx -y -p playwright@1.63.0 node tools/favicons.mjs <base-url> <id>` against a local server, and commit the PNG. It launches a browser: not on the Mac (`docs/standards/process.md`, Checks).

## Mobile entry notice

The menu and toys share `shared/mobile.ts`. Touch viewports with a short side below 600 px show a full-screen construction notice. Continue on mobile or Escape dismisses it for the tab session. `?phone` forces the preview, including after dismissal. The notice has no animation or frame loop.
