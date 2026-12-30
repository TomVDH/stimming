---
name: Stimming
description: "Small interactive desk toys: one menu, one page per toy on a shared shell."
colors:
  bg: "oklch(0.16 0.012 275)"
  surface: "oklch(0.195 0.014 275)"
  line: "oklch(0.29 0.016 275)"
  fg: "oklch(0.94 0.008 275)"
  muted: "oklch(0.64 0.02 275)"
  stage: "oklch(0.2 0.012 270)"
  glass: "oklch(0.13 0.012 275 / 0.86)"
  sheet: "oklch(0.12 0.012 275 / 0.97)"
  shadow-ink: "oklch(0.05 0.01 275)"
  flash: "#fff"
  sketch: "oklch(0.52 0.025 275)"
  focus: "oklch(0.84 0.13 205)"
  pick: "oklch(0.7 0.18 320 / 0.35)"
  mark-1: "oklch(0.72 0.22 328)"
  mark-2: "oklch(0.68 0.2 300)"
  mark-3: "oklch(0.74 0.16 250)"
  mark-4: "oklch(0.82 0.13 205)"
  mark-5: "oklch(0.84 0.16 150)"
  mark-6: "oklch(0.88 0.16 110)"
  mark-7: "oklch(0.86 0.16 84)"
  mark-8: "oklch(0.74 0.2 28)"
  series-vistas: "oklch(0.93 0.025 90)"
  series-eastvan: "oklch(0.8 0.12 165)"
  series-belgian: "oklch(0.8 0.15 72)"
  series-poke: "oklch(0.76 0.16 28)"
  series-light: "oklch(0.88 0.1 200)"
  series-goo: "oklch(0.82 0.19 135)"
  series-science: "oklch(0.74 0.14 250)"
  series-maths: "oklch(0.74 0.18 345)"
  series-dark: "oklch(0.74 0.14 295)"
  series-wild: "oklch(0.84 0.13 112)"
  series-odd: "oklch(0.76 0.19 322)"
typography:
  wordmark:
    fontFamily: "Iosevka Charon, ui-monospace, monospace"
    fontSize: "clamp(48px, 9vw, 104px)"
    lineHeight: 1
    letterSpacing: "-0.02em"
  display:
    fontFamily: "B612, Avenir Next, Segoe UI, system-ui, sans-serif"
    fontSize: "clamp(44px, 8vw, 96px)"
    fontWeight: 700
    lineHeight: 0.9
    letterSpacing: "-0.04em"
  intro-name:
    fontFamily: "B612, system-ui, sans-serif"
    fontSize: "clamp(30px, min(9cqw, 7.5cqh), 84px)"
    fontWeight: 800
    lineHeight: 1.12
    letterSpacing: "-0.035em"
  headline:
    fontFamily: "B612, Avenir Next, Segoe UI, system-ui, sans-serif"
    fontSize: "clamp(17px, 2.4vw, 22px)"
    fontWeight: 800
    lineHeight: 1
    letterSpacing: "-0.01em"
  title:
    fontFamily: "B612, Avenir Next, Segoe UI, system-ui, sans-serif"
    fontSize: "clamp(18px, 1.8vw, 22px)"
    fontWeight: 600
    lineHeight: 1.2
    letterSpacing: "-0.015em"
  body:
    fontFamily: "B612, Avenir Next, Segoe UI, system-ui, sans-serif"
    fontSize: "14px"
    fontWeight: 500
    lineHeight: 1.35
  prose:
    fontFamily: "B612, Avenir Next, Segoe UI, system-ui, sans-serif"
    fontSize: "15px"
    fontWeight: 500
    lineHeight: 1.6
  label:
    fontFamily: "Iosevka Charon, ui-monospace, monospace"
    fontSize: "12px"
    fontWeight: 600
    lineHeight: 1
    letterSpacing: "0.14em"
  toy-label:
    fontFamily: "B612, system-ui, sans-serif"
    fontSize: "13px"
    fontWeight: 500
    letterSpacing: "0.06em"
  keycap:
    fontFamily: "Iosevka Charon, ui-monospace, monospace"
    fontSize: "12px"
    fontWeight: 500
    lineHeight: 1
    letterSpacing: "0.06em"
rounded:
  slab: "2px"
  keycap: "4px"
  tile: "16px"
  stage: "18px"
  pill: "999px"
spacing:
  control-gap: "6px"
  pad: "12px"
  sheet-pad: "12px"
  gutter: "8px"
  control: "44px"
  control-touch: "46px"
components:
  button:
    textColor: "{colors.fg}"
    typography: "{typography.label}"
    rounded: "0"
    padding: "0 13px"
    height: "44px"
  button-hover:
    backgroundColor: "{colors.flash}"
    textColor: "{colors.bg}"
  button-held:
    backgroundColor: "toy ink (--acc-fill)"
    textColor: "toy ink (--acc-on)"
  slider:
    textColor: "{colors.fg}"
    typography: "{typography.label}"
    rounded: "0"
    padding: "0 13px"
    height: "44px"
  sheet:
    textColor: "{colors.fg}"
    typography: "{typography.label}"
    width: "min(620px, 100% - 24px)"
  sheet-rows:
    width: "min(420px, 100% - 24px)"
  keycap:
    textColor: "{colors.fg}"
    typography: "{typography.keycap}"
    rounded: "{rounded.keycap}"
    padding: "0 8px"
    height: "25px"
  flash-box:
    backgroundColor: "{colors.flash}"
    textColor: "{colors.bg}"
  stage:
    backgroundColor: "{colors.stage}"
    rounded: "{rounded.stage}"
  toy-tile:
    textColor: "{colors.fg}"
    typography: "{typography.toy-label}"
    rounded: "{rounded.tile}"
---

# Design System: Stimming

This file records the visual system that the code holds. The one house UI is Signal Stim.
It records; it does not propose. Sources, in order: `PRODUCT.md`, `AGENTS.md`, `docs/decisions.md` (each decision, with its date), `shared/signal.css`, `shared/stim.css`, `shared/intro.css`, `shared/intro.js`, `index.html`, `series.json`, `toys.json`, `docs/reference/bar.md`.
Where the code and a ruling disagree, see "Drift and gaps" at the end.

## Overview

**Creative North Star: not named yet. Tom sets it.**

Stimming is a dark shelf of toys. The page itself stays quiet: near-black violet ground, white type, hairlines. The colour belongs to the toys, to their icons and to the nine letters of the wordmark.
One taste line governs every surface: daring, zany and original, never skeuomorphic or fussy. Harmonograph and Music box went too far that way. Bare-minimal goes too far the other way. A menu concept must stay usable first.

Two voices share the screen. B612 speaks for the page (titles, prose). Iosevka Charon in caps speaks for the machine (every bar control, keycaps). Iosevka Charon also sets the Stimming wordmark. B612 carries every heading: the menu headings and the toy-page headings; and the menu tagline, the toy titles and the motto under the Clock name. The Clock name is Iosevka Charon, as the wordmark.
One device ties the intro and the controls together: the flash box. It is a white box with dark content cut out of it. The intro lands the logo in it. A pointed control flashes into it. A held pick wears the toy's ink, not the flash.

A toy page puts play first. The stage fills the first screen. The controls sit in one bar at its foot; a small diamond at its top leads back to Stimming. Writing lives under the stage, in the annex (`shared/annex.js`, `docs/plans/annex.md`).

**Key Characteristics:**
- Dark only. Every colour is OKLCH.
- The shell has no accent colour of its own. Each toy brings one (`accent` in `toys.json`).
- One bar at the foot of the stage (Signal Stim). No boxes: words and icons stand on the stage, the words with a dark edge. White is a flash; the toy's ink is a state that holds. No hard shadows anywhere.
- The flash box: white fill, dark ink, used for the intro logo and for the hover and press beat of every control.
- Controls: Iosevka Charon 600, 12 px, caps, 0.14em, 44 px tall (46 px on coarse pointers), 13 px side padding. Every control is a real `sg-` part from `shared/signal.css`.
- Motion in the shell runs in steps at 30 fps, not in smooth curves.
- No tap flash and no selection. Keyboard focus shows a ring in `--focus` on `:focus-visible` only (bean `stimming-knup`).

## Colors

The neutrals are one hue family: lightness changes, chroma stays at 0.008 to 0.02, hue stays at 275. Colour comes from data, not from the shell.

### Primary

The system has no brand accent. Its strongest signal is inversion.

- **Flash** (`#fff`): the intro's flash box (`shared/intro.css:56-60`), the wiped text lines (`:99`) and the bar's hover and press (`shared/signal.css`). At rest in the Signal intro the logo trades white for the toy's ink (`--ink`, `shared/intro.css:176-177`).
- **Picked**: a held pick wears the toy's ink as fill, its text at 4.5:1 (`--acc-fill`, `--acc-on`; `setAcc` in `shared/signal.js`).

### Secondary

The wordmark's eight letter colours. They show only while the mark waves (hover, focus or tap); the letters rest white.
Source: `MARK` in `shared/stim.js:46-50` and the menu title in `index.html:394`. Both hold the same values.

| Letter | Token here | Value |
|---|---|---|
| S | `mark-1` | `oklch(0.72 0.22 328)` |
| t | `mark-2` | `oklch(0.68 0.2 300)` |
| i | `mark-3` | `oklch(0.74 0.16 250)` |
| m | `mark-4` | `oklch(0.82 0.13 205)` |
| m | `mark-5` | `oklch(0.84 0.16 150)` |
| i | `mark-6` | `oklch(0.88 0.16 110)` |
| n | `mark-7` | `oklch(0.86 0.16 84)` |
| g | `mark-8` | `oklch(0.74 0.2 28)` |

### Tertiary

Colour that data files own.

- **Series colours** (`series.json`): one per series, eleven in all. The Wave divider and the Hex ring take the colour.

  | Series | Value | Series | Value |
  |---|---|---|---|
  | Vistas | `oklch(0.93 0.025 90)` | Science fair | `oklch(0.74 0.14 250)` |
  | East Van | `oklch(0.8 0.12 165)` | Maths class | `oklch(0.74 0.18 345)` |
  | Belgium | `oklch(0.8 0.15 72)` | After dark | `oklch(0.74 0.14 295)` |
  | Poke & pop | `oklch(0.76 0.16 28)` | Wild | `oklch(0.84 0.13 112)` |
  | Light & glass | `oklch(0.88 0.1 200)` | Odd one out | `oklch(0.76 0.19 322)` |
  | Goo | `oklch(0.82 0.19 135)` | | |

- **Toy accents** (`toys.json`, field `accent`): one per toy. A value is one OKLCH colour or a `linear-gradient(...)` of OKLCH stops, most at 100deg. Examples: Morpher `linear-gradient(100deg, oklch(0.84 0.17 340), oklch(0.84 0.14 250))`, Pop field `oklch(0.9 0.2 128)`. The Signal intro inks the logo with it (`shared/intro.js:344-345`). The frontmatter does not list them; `toys.json` is the source.
- **Footer glow** (`index.html:114-121`): three radial glows under the menu's footer: `oklch(0.6 0.22 320 / 0.5)`, `oklch(0.74 0.14 200 / 0.42)`, `oklch(0.82 0.15 80 / 0.38)`.
  In the Clock view the glow is `shared/menu/mesh.js`: slow noise picks from six hues (magenta, violet, cyan, green, amber, red) mixed in OKLab, as a low horizon 340 px at most. The pointer stirs and brightens it. Rules: `docs/menu.md`.

### Neutral

Tokens on `:root` in `shared/stim.css:13-24`. Signal Stim's control tokens (`--h`, `--pad`, `--ink`) sit on `.sg-ui` in `shared/signal.css`. The older bar page tokens (`--glass`, `--halo`, `--chip`) still sit on `.stim-bar` in `shared/stim.css`; no Signal Stim part reads `--chip`.

| Token | Value | Use |
|---|---|---|
| `--bg` | `oklch(0.16 0.012 275)` | Page ground. Also the dark ink inside a flash box. |
| `--surface` | `oklch(0.195 0.014 275)` | Defined. The shell does not use it. |
| `--line` | `oklch(0.29 0.016 275)` | Hairlines: control borders, dividers, the vignette rule. |
| `--fg` | `oklch(0.94 0.008 275)` | Text, the lit state, the slider fill. |
| `--muted` | `oklch(0.64 0.02 275)` | Quiet text: controls at rest, links, prose. |
| `--stage` | `oklch(0.2 0.012 270)` | Stage ground. A toy may set its own (Pop field: `var(--bg)`; Galaxy: `#000`). |
| `--glass` | `oklch(0.13 0.012 275 / 0.86)` | A dark backing some toys read for their own panels. The bar has no backing. |
| shadow ink (literal) | `oklch(0.05 0.01 275)` | The halo and the dark edge on stage text. No hard shadows. |
| `--sketch` | `oklch(0.52 0.025 275)` | Menu only: outline icons of planned toys (`index.html:17`, `:196-198`). |
| `--focus` | `oklch(0.84 0.13 205)` | Defined. No visible use (see Drift and gaps). |
| `--pick` | `oklch(0.7 0.18 320 / 0.35)` | Defined. The shell does not use it. |

### Named Rules

**The Dark Only Rule.** There is one theme. `color-scheme: dark` is set on `:root` and in each page's meta tag. No light variant exists.

**The Borrowed Colour Rule.** The shell owns no accent. Colour comes from the toy (`accent`), the series (`color`) or the wordmark's letters. Shell chrome stays in the neutral family and in white.

**The White Title Rule.** In the Signal intro the logo takes the toy's ink. The title stays white.

## Typography

**Display Font:** B612 (with "Avenir Next", "Segoe UI", system-ui, sans-serif). Weights 400 and 700. Self-hosted in `shared/fonts/fonts.css`. Gabarito is retired.
**Body Font:** B612 (same stack, token `--sans` on `:root` in `shared/stim.css`).
**Label/Mono Font:** Iosevka Charon (with ui-monospace, monospace). Self-hosted in `shared/fonts/fonts.css`, weights 300, 400, 500 and 700. A rule that asks for 600 or 800 gets 700. Its figures are monospaced; its letters are not. The token is `--slab` on `:root` in `shared/stim.css`.
**Wordmark Font:** Iosevka Charon, the label face, at the wordmark's per-letter weights.
**Fixed Width:** Iosevka Term Slab (400, 500, 700, 800) is only for text that needs a fixed width: ShadyOS's screens and Oscilloscope's character art. It also lends Charon its left and right arrows (`Iosevka Arrows` in `shared/fonts/fonts.css`).
**Tracking Tokens:** `--track-bar: 0.06em` (bar, controls, keycaps), `--track-label: 0.14em` (small-caps section and fact labels), `--track-display: -0.02em` (wordmark and large titles).
**Heading Font:** B612 (`--sans`) by default through body inheritance; components that use Iosevka Charon headings (Intro, Annex, Star Chart, Attributions) set `var(--slab)` directly with no global `!important` override.

**Character:** A round, friendly sans for the page, set tight and heavy at size. A slab monospace in caps for anything that acts like a machine label.

### Hierarchy

Stage text has one role set: Text roles, below. Other sizes are literals in their rules. These are the sizes in use.

- **Wordmark** (Iosevka Charon, mixed weights per letter, `clamp(48px, 9vw, 104px)`, line-height 1, -0.02em): the menu title (`index.html:44-50`, `:142`). In the Credits back link it is 22 px (`shared/stim.css:68`); in the way back's flash it follows `shared/signal.css`. Each letter rests white, tilted and lifted by its own amount.
- **Display** (B612 700, `clamp(44px, 8vw, 96px)`, 0.9, -0.04em): the toy's name above the vignette (`shared/stim.css:115`). Hidden today with its section.
- **Intro name** (Iosevka Charon 800, `clamp(30px, min(9cqw, 7.5cqh), 84px)`, 1.12, 0): the title in the Signal intro (`shared/intro.css:81-84`, `:178`). It scales with the shorter side of the screen.
- **Headline** (B612 800, `clamp(17px, 2.4vw, 22px)`, 1, -0.01em): the series name in a Wave divider (`index.html:190`), in the series colour.
- **Title** (B612 600, `clamp(18px, 1.8vw, 22px)`, 1.2, -0.015em): the vignette heading (`shared/stim.css:137`).
- **Body** (B612 500, 14 px, 1.35): the toy page default (`shared/stim.css:27`). The menu sets 16 px / 1.3 (`index.html:24`).
- **Prose** (B612, 15 px, 1.6, `--muted`, 58ch at most): vignette paragraphs (`shared/stim.css:138`). `em` is not italic; it turns `--fg`.
- **Label** (Iosevka Charon 600, 12 px, caps, 0.14em): all bar control text (`shared/signal.css`).
- **Toy label** (B612 500, 13 px, 0.06em, caps): the name under each menu icon (`index.html:202`). The Series switch and the Lab link use Iosevka Charon at 12 px and 0.12em.
- **Keycap**: the shared keycap family (see Keycaps under Components), in How to play, the nudge and the desk. The pointer and touch rows list first, then a gap, then the rows of keycaps alone. The bar's main controls are bare glyphs; pointing fills a diamond with the flash (`shared/signal.css`).

Intro copy in the Signal look: the subtitle, the Flemish name, the motto and its translation are set in B612 (`shared/intro.css:179-181`). Their size is `--copy`, `clamp(13px, min(3.6cqw, 1.9cqh), 18px)`.

### Text roles

One set of type for stage text in every toy: `shared/type.css`, benched at `accesslab/roles.html`. A toy links the sheet after `stim.css` and puts roles in a `.tx` block. Every line in the block wears `--tx-halo`, never a stroke. Sizes in `em` follow `--tx-base`, `clamp(12px, 0.5rem + 0.36vw + 0.2vh, 17px)`. A toy sets `--tx-acc` for the name and the key.

| Role | Class | Family and weight | Size / line | Tracking, case | Edge |
|---|---|---|---|---|---|
| Name | `.tx-name` | B612 700 | `--tx-name` (24 to 60 px) / 1.05 | 0.02em, caps; `--tx-acc` | halo |
| Kind | `.tx-kind` | B612 700 | 1.07em / 1.25 | first letter capital | halo |
| Aside | `.tx-aside` | B612 400 | 1em / 1.3 | as written; 72% | halo |
| Label | `.tx-label` | Iosevka Charon 400 | 0.95em / 1.3 | first letter capital; `--tx-label-ink` | halo |
| Value | `.tx-value` | B612 700 | 1.12em / 1.3 | tabular figures | halo |
| Head | `.tx-head` | Iosevka Charon 800 | 1.07em / 1.1 | 0.04em, caps | halo |
| Read | `.tx-read` | B612 400, the annex's face | `--tx-read` 15 px (14 px on a phone) / 1.6; 52ch | as written | none; a shade behind |
| Hint | `.tx-hint` | B612 400 | 0.9em / 1.2 | `--tx-label-ink` | halo |
| Key | `.tx-key` | Iosevka Charon 800 | 1em, a 1.75em hairline cap | `--tx-acc` | halo |
| Note | `.tx-note` | B612 400 | 0.64em (9 px at least) / 1.3 | 0.03em; 42% | halo |

### Reading roles

One set of type for text that is read off the stage: `shared/reading.css`. `shared/annex.js` loads it and sets `data-rd` on every annex. The credits page uses the classes. The weights follow Bar v5.

| Role | Class | Family and weight | Size / line | Tracking, case |
|---|---|---|---|---|
| Read | `.rd` | B612 400 | 17 px / 1.65 | as written |
| Head | `.rd h3` | Iosevka Charon 800 | 16 px / 1.2 | `--track-bar`, caps |
| Quote | `.rd blockquote` | Iosevka Charon 700 | 22 to 30 px / 1.25 | as written |
| Label | `.rd-label` | Iosevka Charon 600 | 11 px / 1.6 | `--track-label`, caps |
| Small | `.rd-small` | B612 400; names B612 700 | 13 px / 1.5 | as written |

In the annex, Head is each article heading and the Attributions heading; Label is the licence line. Slab 600 is not loaded, so the browser takes the nearest weight.

### Named Rules

**The Two Voices Rule.** B612 is for names and writing. Iosevka Charon in caps is for labels and controls. Bar v2 moved every control to slab caps because round B612 pills did not fit the brand. One exception: the intro title is Iosevka Charon in mixed case.

**The Font Role Rule.** Font Forge (`accesslab/type.html`) tries candidates in two voices: Writing (`--sans`) and Machine (`--slab`). It offers curated pairs and ranks fonts by a measured match: x-height, then stroke darkness. Buttons take the title or label family, never the body family. Short machine labels use weight 700 or 800 and restrained tracking; variants come from size, weight and state rather than another font. Tray names follow the bar; tray titles and group names follow headings. Handel Gothic is limited to numerals and numeric punctuation, with Iosevka Charon for letters. Font Forge's independent Handel numbers mode can overlay those numerals on any trial pairing. A candidate reaches production only when Tom chooses it. Production self-hosts WOFF2 with only the weights in use, readable fallbacks and no runtime faux weight or width changes.

**The Askew Mark Rule.** The wordmark's letters never sit straight. Each has its own weight, tilt (-8 to 7 degrees) and lift (-0.05 to 0.04 em), from `MARK`.

**The Nudge Rule.** One quiet line tells the visitor what they cannot see, such as typing. It takes the bar's voice: Slab 800 caps with the bar's dark edge, and an optional glyph, centred low in the stage, above the bar. It lands and leaves in the bar's flash beats. Its ink is black or white, read from the light behind it, never a colour negative. It stays on one row where the stage has room, and wraps to balanced rows past 640 px. It shows in the toy, never on the intro. Process and data: `docs/standards/nudges.md`; the module: `shared/nudge.ts`.

## Layout

**The menu: the Signal Dial** (`shared/menu/dial.css`, `dial.ts`; the default view `./`). Its layout and rules live in `docs/menu.md`.

**The menu: the Clock** (parked; `shared/menu/clock.css`, `clock.js`, `tube.js`; no longer linked from `index.html`)
- Its rules live in `docs/menu.md`, Legacy Clock notes.

**The menu: the whole shelf** (`?all`; `index.html:41-67`, `:123-126`, `:177-193`)
- One centred column: wordmark, tagline, Series switch, shelf, footer. The wrap is 1240 px at most, with `clamp(36px, 6vw, 72px)` between blocks.
- The shelf is a grid of square tiles, each `clamp(96px, 26vw, 150px)` wide, centred. The main shelf holds six a row at most; the Lab holds five. Gaps are `clamp(16px, 2.6vw, 28px)` by `clamp(12px, 2.4vw, 28px)`.
- A tile is an icon, then its label 10 px below. The icon SVG takes 70% of the tile and may overflow it.
- With the Series switch on, each series is its own grid under a Wave divider. Sections sit `clamp(20px, 3.4vw, 40px)` apart.
- The footer sits `clamp(48px, 9vh, 120px)` below the shelf: credit line, the onnozelaer mark (34 px high), the version on hover, the Lab link, a Clock link and a Credits link. The Clock view shows neither of the first two; it puts Credits at the end of its quips row.

**A toy page** (`shared/stim.css:51`, `:105`, `:119-124`)
- `.wrap` is a grid with `clamp(20px, 3.4vw, 40px)` gaps and 8 px above and below the first screen. Body gutters are 8 px or the safe-area inset, whichever is larger.
- The stage fills the first screen: `max(280px, calc(100svh - var(--chrome, 176px)))`. `stim.js` measures `--chrome`.
- Signal Stim lays one bar at the stage's foot and a diamond at its top (`docs/reference/bar.md`).
- Under the stage: `section.about`, 1160 px at most. The vignette is two equal columns that become one at 760 px (`shared/stim.css:132-144`).
- The page never scrolls sideways.
- A page that is not a toy (Attributions now, About later) takes the shared header and footer (`shared/pagechrome.js`, `shared/pagechrome.css`). The header: the Stimmings wordmark on the left gutter, a link home, and the page's name held in the white box at the right. The footer is the menu dial's own footer, its markup and `shared/menu/dial.css`, with a straight glow in place of its cloud. Header, content and footer share the dial's gutter, `clamp(18px, 3vw, 44px)`. The page names itself with `<html data-page="...">`.
- Under 560 px the shared footer stacks: the mark, the Reduced UI Motion switch, then the copyleft line with Attributions, each centred on its own line. The dial's own footer keeps one row.
- The wheel scrolls slow and heavy across the whole project: `shared/heavyscroll.js` eases the page, or the panel under the pointer, to its target with GSAP over 1.2 s (`power3.out`). Keys, the scrollbar and touch keep the browser's own scroll; reduced motion turns it off. Credits runs no script and keeps the browser's scroll.

**Responsive behaviour**
- The bar measures itself; a breakpoint alone never decides. Under 640 px the main slider joins Settings, and a row of options folds into its list; a bar on two rows drops its slashes (`docs/reference/bar.md`).
- Bar controls are 44 px tall, 46 px on touch.
- The intro sizes itself with container units on its own box, so it fits any screen shape (`shared/intro.css:15-23`).
- Checks: 1280 px, 375 × 812 and 812 × 375.

## Elevation & Depth

The system is a hybrid, and each layer has its own device.

- **The menu is flat.** Tiles have no card, no border and no shadow. Depth lives inside each icon as light: the shared `lit` glint and `rim` line (`index.html:203-210`).
- **No hard shadows anywhere.** Bar controls show state with the flash box and the toy's ink, never a shadow.
- **Bar words on the stage wear a dark edge**, so they stay legible on bright scenes; the blur under the bar does the rest (`docs/reference/bar.md`).
- **Glass is backdrop blur plus dimming.** The intro blurs and darkens the whole page behind it.

### Shadow Vocabulary

- `--lift`, `--shadow` and `--hard` stay defined for toys that still read them. The shell uses none.
- **Halo** (`--halo: 0 0 3px oklch(0.05 0.01 275), 0 1px 2px oklch(0.05 0.01 275 / 0.9)`): a `text-shadow` some toys read for bare text.
- **Intro glass** (`blur(60px) brightness(0.3)` in Signal, over a tint of `oklch(0.1 0.02 275 / 0.45)`): `shared/intro.css:26-27`, `:176`; values from `shared/intro.js:126`.

### Named Rules

**The No Hard Shadow Rule.** No surface wears a hard offset shadow: no control, no sheet, no icon. A soft halo is fine. Light sources (the footer glow, lamps in a toy) may glow.

**The Stage Text Edge Rule.** Text on a stage takes one of two edges, by its role. Never both on one piece of text, never mixed inside one card.
- **Stroke:** the Signal bar and the main menu bar only. Iosevka Charon caps: bar words, keycaps, tray names. A dark stroke in `--ink` under the fill (`-webkit-text-stroke` with `paint-order: stroke fill`). One width at every size: `--edge`, 3.5 px.
- **Halo:** every other text on a stage. Names, labels, values, sentences, the card, the article, the tray's about text, the annex credit, the logo. The soft `--halo` only, no stroke.

## Shapes

Two shape families exist, and they do not mix.

- **No box** for the bar: words and icons stand on the stage; the main controls are bare glyphs. Sheets have no edge (`docs/reference/bar.md`).
- **Soft** for containers of play: the stage has an 18 px radius; a menu tile's hit area has 16 px.
- **Pills** (999 px) remain on the menu's quiet text controls (Series switch, Lab back link).
- **The hexagon** is the series shape: a hexagon crop at 80% inside a thin hexagon outline (1.1 wide in a 100 box) in the series colour (`shared/series/shots.js:352-355`, `:386`).
- **The wave** is the series line: a wavy rule 8 px high, 24 px period, 1.6 stroke, at 65% of the series colour (`index.html:190-191`).
- **Icons** are one bold object in a 128 box, filling 110 on its long side. The body is one gradient, then the same shape with `lit`, then a `rim` line 2 wide.

## Components

### Bar (Signal Stim)

The rules live in `docs/reference/bar.md`; the code is `shared/signal.ts`, `shared/signal.css` and `shared/signal-doors.js`. The layer carries `data-v5`.

- **Place:** one bar at the foot, centred. Groups are parted by a slash; a `//` comes before the system icons.
- **Type:** Iosevka Charon SemiBold, 12 px, caps, tracking 0.14em; glyph stroke 1.3. Controls are 44 px tall, 46 px on touch.
- **Hover and held, left of the `//`:** the plate is the toy's ink (`--acc-fill`), 32 px tall; the label, icon and chevron take `--acc-on`, at 4.5:1. The slashes and the chip glyph take `--acc-ink`.
- **Focus:** an ink bar at the control's foot. Never a ring.
- **Presence:** the bar leaves after 8 s with no input and returns on the next one.
- **Behind it:** the stage is blurred under the bar's own box, 14 px, with no darkening and no tint. It is still no box: no fill, no border.
- **Outside the bar:** a footer link or toggle has the bar's own size, 44 px tall with 13 px of padding at each side. A button there takes the centre-out white fill: 3 frames, 32 px tall, 2 px side inset, difference-blended dark content. Tray tiles flash, then settle to a hairline border, with no blend (Tray, below).
- **Doors:** a control that owns a tray is a door. With one tray open, the pointer on another door swaps the ribbon after 100 ms. The open door holds the ink plate, 32 px tall, as a hover does.
- **One menu at a time:** a door shuts Settings or How to play; the button of either sheet shuts the trays. Dev stays apart.
- **Open tray:** the other controls step back (0.18; other doors 0.45) and the accent turns grey. With the hand on the left group every control is at full ink. The bar does not leave while a tray is open.
- **Chevron:** a thin open chevron, 7 px, 1.5 px stroke. Up while shut, down while open. A group head: right while shut, down while open.
- **System icons:** one drawn set, 20 px, 1.5 strokes, square ends. The plate is a 32 px square in the toy's ink; it opens from its centre line in 3 steps. Hover, focus and an open sheet wear the same plate. 38 px pitch on a fine pointer.
- **Action icon:** an action left of the `//` may show an icon in place of its word (`icon` on the action). It joins the drawn set; the name rail still names it. The first is Dépanneur's camera (`CAMERA` in `shared/stim.ts`), for the next view.
- **Menu chip:** its two links wear the same square-cut plate, with `//` between them in the ink. The wordmark plays on the first hover of a page; later hovers land the links in about 0.4 s. On a narrow stage the corner icons hide while the links are open.
- **Settings and How to play:** 680 px wide at most; the content sets the height. Neither scrolls sideways. Settings puts its groups in two columns at most, in order and balanced; a group never changes column when a head opens, and with no room for two 264 px columns they stack in one. Title: Slab 800, 16 px. Group heads: Slab 600, 11 px, `--acc-ink`. Row names: B612, 13 px, sentence case. Dev group heads match: Slab 600, 11 px. Reset stands top right.
- **Dev sheet:** a tree of three levels at most: system, module, section. Each level steps in 8 px; one line is open at each level, and only the deepest open line wears the white box. The head holds the search, then Changed with its count. A changed row has a 5 px square at its left edge, and its name and value take the toy's ink. An unused Reset stands at 0.4. A sheet with one line only shows its name as a plain head.
- **How to play:** one page, two columns at most, never a sideways scroll. The groups flow into the columns whole; a group on its own splits its rows from five up. Under 264 px a column, all stack in one. Long keycap runs wrap. Rows group by subject (`KeyEntry`'s third field, such as Piece or View), else by device. A touch or mouse toy lists no keyboard rows.
- **Narrow stages:** under 560 px the system icons stand in the top right corner at 44 px, a full tap target, and the bar's controls are 48 px; under 300 px the icons are 34 px and stand in a column. At rest the menu chip there is its glyph, 44 px wide, so it stands clear of the icons. The bar keeps one row: the controls that do not fit stand in a list behind a More door, one 48 px row each. A list row that owns a tray opens the tray in place of the list, and More holds the plate. A press on the stage or Escape shuts the list. The name rail does not show on a folded bar. In a tray the group doors keep one row, 44 px tall, that scrolls sideways; the shown door stands at its centre. On touch the page arrows leave and the ribbon's end fade is 28 px. On a watch stage (under 300 px) a tray is its group doors and its ribbon: the name line leaves, the tray stands 6 px over the bar, and the chip and the corner icons hide while it is open. The catalog card there is the name, the type and the second name; the nudge line gives way to it. The stage's 280 px floor gives way on a screen shorter than that.
- **Name rail:** `shared/signal-row2.js` names the controls left of the `//`. Sheets and trays stand 30 px higher to clear it.
- **Nudges:** no nudge or live line shows while a tray or sheet is open (Dev excepted).

**How the flash is built.** The flash box (`.sg-box`, `.sg-box--sheet`) is one element with `mix-blend-mode: difference` and this background: `linear-gradient(90deg, #fff calc(50% - var(--sg-split) * 1.02), transparent 0 calc(50% + var(--sg-split) * 1.02), #fff 0)`. Script steps `--sg-split` once per 30 fps frame: 0 is a full white box, 50% is open. A sheet opens on `SHEET_OPEN` (`[0, 0.06], [0, 1], [0, 1], [16, 1], [34, 1]`, then 50; the second number is the box's `scaleY`) and shuts on `SHEET_CLOSE` (`shared/signal-tray.ts`). A new entry effect changes this gradient or these steps; it never adds a second element.

**The Lab Voice Rule.** A workbench control that sits over a stage or a preview uses Signal Stim's own parts and sheet (`shared/signal.css`). It never gets its own box or backing; it has only the bar's own blur. It stands at the top, because the toy's bar holds the foot. A held pick wears the toy's ink. It leaves so the thing under judgement is clear, and the pointer at the top edge calls it back. Control rows on a desk page are slab caps with hairlines between rows and no box round them. Lab and desk controls are 44 px tall, as in the bar. The judging bench is the toy desk's Signal tab (`accesslab/signal.html`).

### Choice: segments, stepper, tray

- **Segments** (four options or fewer, short names): one row of words; the pick wears the toy's ink.
- **Stepper** (more, or long names): `‹ Name ›`, one name at a time.
- **Tray:** Signal Stim draws one shared ribbon tray. See Tray (Signal Stim) below.

### Tray (Signal Stim)

One ribbon of tiles, group by group, on a band of soft glass. Star Chart's star tray is the reference. Code: `shared/signal-tray.js`, `shared/signal-tray.css`. Full contract: `docs/reference/bar.md`, Tray.

- **Glass:** only a band 70 px above the ribbon; its top 70 px fade in. The stage stays in view.
- **Place:** bottom `calc(var(--pad) + var(--barh) + 14px)`, centred, 980 px wide at most.
- **Tile:** a preview slot (an SVG glyph, a webp flipbook or a canvas swatch) over the name in Iosevka caps. Group names in B612 caps.
- **Slots**: two fixed sizes, main and child, every slot of a kind the same width. Three fixed steps: main 112, 96, 80 px wide (wells 96, 84, 68); child 84, 76, 64 px (wells 68, 60, 52); at over 1100 px, 641 to 1100 px, and 640 px or less. The preview keeps its relative size inside the well. The name stays on one line; a long name ends in an ellipsis, and the heading shows it whole.
- **Picked:** the name is a full-width bar at the frame's foot, 16 px tall, white with ink text, as every highlight inside a tray is. The toy's ink stays on the bar.
- **Hover:** the white flash box opens outward from the centre in 3 frames, holds 2, then lets go to a hairline border that stays while the pointer rests. It sits behind the preview and the name, with no difference blend, so a colour preview never turns negative; the name takes dark ink for the flash beat. Reduced motion: the border at once. **Focus:** an ink bar at the name's foot, never a ring.
- **Groups, ends:** a wider gap parts the groups. Page arrows and edge fades show only where more lies.
- **Motion:** one spring for the wheel, a drag and its throw, touch, keys and arrows. Every move settles on a tile.
- **Keys:** caught at the window while open. **Beats:** the flash beat, as a sheet: the white box lands from the tray's foot in 5 frames and folds away in 2; a pick flashes its tile first. Stepped at 30 fps from JS, never a CSS keyframe. Every tray gets it from the shared tray: no toy sets it.
- **Sizes:** tile steps, arrow place, padding and the name line key on the stage (`@container stim`), not the window. The shown group door is white with ink text. A tray is at least as tall as the tallest tray opened in the visit; on a stage under 720 px it has no minimum.
- **Group doors:** a tray whose ribbon overflows its band, with two or more named groups, shows a row of group doors over the ribbon; one group shows at a time. It opens on the group of the current pick. A group with no name (an Off tile) is no door: it is pinned first and always shows.
- **Neighbour wipe:** a move to a door on the right opens the flash from the left edge (`linear-gradient(90deg, transparent calc(var(--sg-split) * 2), #fff 0)`); a move left mirrors it. A change of group door runs the same box once.
- **Children:** a row of pips under the parent's name, one per child; pressing it opens the children inline, with the same flash beat.

### Navigation: logo and name

- **Signal Stim:** one of twenty-three small line glyphs (`shared/glyphs.js`, picked at random) floats at the stage's top; pointing plays the wordmark's wave in the open, then lands the bar's white box with its arrival beat and turns the copy to `< MAIN MENU | MUSINGS ↓` letter by letter (`docs/reference/bar.md`, The way back).
- **Brand link:** a back arrow and the mark at 22 px, on the Credits page (`shared/stim.css:54-72`).
- **The wave:** each letter lifts, flashes its colour and settles, one letter every 33.333 ms, in held frames (`stim-wave`, `shared/stim.css:74-103`).
- **Menu:** no nav bar. The Clock's only link is Credits, in its footer quips; the whole shelf (`?all`) holds a Lab link, a Clock link and a Credits link in its footer.

### Cursors (Signal Stim)

One cursor set for the site. The source is `tools/cursors.mjs`; it writes `shared/cursors.css`. Do not edit that file by hand.

- **Look:** white fill, a dark ink edge (`oklch(0.05 0.01 275)` as `rgb(7,6,12)`), square ends, no shadow. It reads on a dark and on a bright stage.
- **The sign:** the white flash box. Hover adds a box to the arrow. A press fills the grab box white. An empty step is a white ring.
- **Status:** on trial. Every toy page and the menu load `shared/cursor.js`, the drawn cursor: Split style, Shard shape, Flip loading, no click effect, Blend morph in 3 frames, 12 frames a second, size 110 percent. It reads each element's own CSS `cursor`. A touch screen keeps no drawn cursor. On long frames the system cursor takes over. No page loads `shared/cursors.css` yet. The lab's options and settings: `docs/reference/cursor-lab.md`.
- **Tokens:** each `--cur-*` on `:root` is a full cursor value: an SVG at 32 px, its hotspot, a keyword fallback. A toy writes `cursor: var(--cur-grab)`.

| Token | Use | Hotspot |
|---|---|---|
| `--cur-default` | The page at rest: a wedge with no tail | tip |
| `--cur-pointer` | Hover on a link or a control: the wedge and a flash box | tip |
| `--cur-progress` | Busy, still usable: the wedge and three steps, the last a ring | tip |
| `--cur-wait` | Busy, not usable: three steps alone | centre |
| `--cur-not-allowed` | Disabled: a muted wedge and a struck ring | tip |
| `--cur-help` | More to read: the wedge and a slab question mark | tip |
| `--cur-text` | A text field: a slab I-beam | centre |
| `--cur-crosshair` | Aim, paint, poke: four ticks and a dot | centre |
| `--cur-grab`, `--cur-grabbing` | Drag: open corners; held, the filled flash box | centre |
| `--cur-move`, `--cur-ew-resize`, `--cur-ns-resize`, `--cur-nwse-resize`, `--cur-nesw-resize` | Move and resize: bars with solid heads | centre |
| `--cur-zoom-in`, `--cur-zoom-out` | Zoom: corners with a plus or a minus | centre |

- **Defaults by role** (in `shared/stim.css`, inside `:where()`, so any toy rule wins): the page takes `--cur-default`; links, buttons, `[role="button"]`, `summary`, `select` and pickers take `--cur-pointer`; text fields take `--cur-text`; `:disabled` and `[aria-disabled="true"]` take `--cur-not-allowed`; `[aria-busy="true"]` takes `--cur-progress`. Signal Stim controls take `--cur-pointer`; tray tiles take `--cur-grab`.
- **Adoption:** a toy that sets a keyword cursor (`grab`, `crosshair`, `default`) shows the system cursor until its own chat moves it to a token. A toy with its own drawn cursor (`url(...)` or `none`) keeps it.
- **Motion:** browsers do not animate a cursor image. A CSS token is one held frame. Effects need a cursor that the page draws, as `cursorlab/` does; it can trail the system pointer by a frame.
- **The menu** does not load `shared/stim.css`. It keeps the system cursors until a menu bean adopts the tokens.

### Handles (Signal Stim)

On-stage selection handles: a ring round the picked piece, a turn knob, snap ticks, a size grip and arc sliders. The code is `shared/handles.ts`; Prism is the reference.

- **Look:** the cursor set's look. White marks with a dark ink edge (`rgb(7,6,12)`), square ends, no round dots. They read on a dark and on a bright stage.
- **Ring:** a white hairline at 40%.
- **Knob:** a white square box on the ring, turned to it, inside a hairline square frame. The frame brightens while a turn runs.
- **Snap ticks:** 24, every 15 degrees, square ends; every 90 degrees is longer. They show only while a turn runs. The snapped tick goes full white and long, and the angle shows in slab caps past the knob.
- **Grip:** the same white box, with an outward chevron on each side.
- **Arc slider:** a hairline track with an end stop at each end, a 4 px fill in the toy's ink, a white box as the thumb, and a caps word outside the arc that never reads upside down.
- **Colour:** white only, except the arc fill, which takes the toy's ink.

### Keycaps

One keycap family for every key on the site: How to play, the nudge and the desk. The desk's cap is the pick. Code: `shared/keycaps.js` (`keycapHTML`, `keysHTML`) and `shared/keycaps.css`; How to play reaches it through `inputHTML` in `shared/signal.ts`. Reference page: `accesslab/keycaps.html`.

| Part | Rule |
|---|---|
| Cap | 25 px high, at least 25 px wide, 8 px side pads, 4 px radius, 1 px line, a dark top-to-bottom fill, a 1 px top light and a 1 px drop. |
| Label | Iosevka Charon 500, 12 px, caps, `--track-bar` tracking. |
| Centre | Every label sits dead centre. A 0.083em top pad lifts Iosevka's cap middle to the cap's middle; the left pad adds the tracking back. |
| Symbols | ⌫, ⌘, ⌥ and the arrows are line drawings, not type, so the fallback fonts cannot move them. They centre by their geometry, at 0.9 px a unit, 1.4 line. |
| Words | `bksp` is ⌫ in a wide cap; `space` is an empty bar 58 by 18; `arrows` is an inverted T of 22 by 20 caps; `cmd` and `option` are ⌘ and ⌥; `ctrl`, `alt`, `shift` are words. A `+` between keys joins them and draws no cap. |
| Variants | Raised on a panel (How to play, the desk). Outline on a toy's stage (the nudge): no fill and no shadow, the line in the ink, with the bar's dark edge. `sg-key-light` lightens the fill on a light page. |
| Gestures | Pointer and touch drawings stay in `signal.ts` (`GESTURE`). Hold is Press to release: a dot, then a line to the stop. Touch shows a ring for one finger and same-size dots for two or three; pinch arrows run along the line. |

### Stage

The toy's canvas: full first screen, 18 px radius, `overflow: hidden`, `--stage` ground, `touch-action: none` (`shared/stim.css:119-124`). A toy that cannot run shows one centred line in muted text (`.fail`).

### Intro: the Signal variety

The shipped intro (`DEFAULT_VARIETY = 'signal'`, `shared/intro.js:110`).

1. Dark blurred glass covers the page.
2. The flash is Shutter: a white screen shuts from above and below to a band, then from the sides to the logo's box; an ink copy follows two frames behind. The box lands at size and holds, with the logo inverted inside it. No flash bumps the logo or a line as it settles. Each line then opens the same way: a white band shuts to the line's box.
3. Rest: the logo takes the toy's ink. The lines open below it: name, Flemish name with IPA, motto, motto translation, then "Best with sound" with a headphones glyph. One of nine layouts shows each day, in order, the same on every toy (`ROLL` and `dayLayout()`; flood is off for now). They are (`data-layout`: plate, bleed, foot, monument, crash, eave, counter, starboard, seal) with one background a load (none, wash or corner alike, steps one load in ten), with all the lines shown; each line lands in turn in the bar's first-arrival beat: its own white box, scale 1.3 for two frames, 0.95, 1.03, held at size for three frames, then the box parts from the centre (14 %, 32 %, open). S-tier toys play Signal and rotate too, in place of Punch. The rotation has no end date; a date in `ROLL_UNTIL` brings back the centred column, its old line reveal, and Punch for S tier. The layouts fall in three groups: highlight (band, bleed, split, seal, spine), off centre (plate, bleed, spine, frame, split) and centre (band, seal, bookends, crest, monument); a highlight layout also sits in one of the other two. `?introlayout=<name>` forces one layout; `highlight`, `off` or `centre` rolls within a group; `stack` is the centred column. More layouts exist by address only and never roll: the groups `trad` and `fabled` in `GROUPS` (`shared/intro.ts`) hold them.
   - **Trials by address:** `?introflash=pop|slam|shutter|strobe|slats|burst` picks the flash (Pop is the old one: the box blown up, then snapped to size); `?introtext=<flash>|base` picks the lines' flash; `?introbg=wash|floor|spot|corner|steps|none` puts the toy's ink behind the lines; `?introbare` hides the Flemish lines; `?introslow=<n>` plays n times slower. `BASE` in `shared/intro.ts` names what a page plays with no parameter: Shutter, no background.
   - **Test strip:** its look is named Signal Stim Lite, a dev-only style. A page with `?introlayout` holds the intro and shows a strip: toy arrows, menus for layout (a thumb of each), flash and background (`G`), each split into Shortlist and Archive (`KEEP`, `FX_SHORT`, `BG_SHORT` in `shared/intro.ts`), then Text, Bare, Grain, Film, Replay and Start. The menu opened last is the chosen control: `L` steps it, Shift+`L` steps back, `P` opens it.
4. The column wipes away and the glass fades.

- **Fixed point:** the logo's centre is `--origin: 36cqh` at every stage and never moves (`shared/intro.css:23`). The copy hangs below it.
- **Logo:** the toy's emblem as a one-colour luminance mask, `clamp(96px, min(30cqw, 19cqh), 168px)`, with padding of 16% (`shared/intro.css:17-19`, `:75-79`).
- **Beats** (30 fps; `CLASSIC` in `shared/intro.js:112` over `TIMING` at `:66-101`): lead 4 frames, pop 9 frames at scale 3.4, flash 16 frames, 400 ms per line with 5 frames between lines, reading time 1000 ms plus 15 ms per motto character up to 2200 ms, wipe 400 ms, fade 600 ms.
- **Failsafe:** the overlay clears itself after 10 s if the script never runs.
- The bar waits for the intro, then lands on the intro's own beat (`docs/reference/bar.md`, Beats).

### Menu tile and icon

- **Tile:** a link with the icon over its label. No box. Each tile arrives through blur and grain as it scrolls into view, in stepped transitions (`index.html:128-136`).
- **Icon:** inline SVG, the toy's own object drawn from its real frames. It stays live under the pointer: a GSAP 3.13 timeline per toy (`toys.<id> = { play, rest }`).
- **Shared light:** `lit` is a radial white glint from the top left (0.38 to 0 opacity); `rim` is a white line that fades by the middle (0.62 to 0), 2 wide (`index.html:203-210`).
- **Planned toy:** the same art as an outline in `--sketch`, 2 px stroke.
- **Icon standard**: a toy has at most three icons: Current, Shaded object and Isometric block. The full standard is in `icons/AGENTS.md`; the reference page is `icons/sheet.html`.

### Series divider and switch

- **Wave divider**: a wavy line in the series colour; the icon and the name sit in its gap. No counters (`index.html:190-193`).
- **Series icon:** a shot in a Hex ring, `clamp(46px, 7vw, 58px)`: a small Dutch-angle picture with its subject whole and centred. It draws the idea of the series, not a toy.
- **Series switch:** a small wave and the word "Series" in slab caps, muted; `--fg` when on (`index.html:185-188`).

### Vignette

The writing under a toy: a short heading, two plain paragraphs, a small figure (420 px at most) with a caption (`shared/stim.css:132-144`). A hairline sits above it. Hidden on every page today (`shared/stim.css:114`).

## Do's and Don'ts

### Do:
- **Do** keep every surface dark, and write every colour in OKLCH.
- **Do** take colour from the toy's `accent`, the series `color` or the wordmark's letters. Keep shell chrome neutral or white.
- **Do** set bar control text in Iosevka Charon caps (600, 12 px, 0.14em) and writing in B612.
- **Do** leave controls unboxed: words and icons stand on the stage with a dark edge. Reading text, the logo and the toy name share the stage-text halo (The Stage Text Edge Rule).
- **Do** show a held pick in the toy's ink (`--acc-fill`, `--acc-on`). The white flash box is the hover and press beat only.
- **Do** build every control from the real `sg-` parts in `shared/signal.css`, inside `.sg-ui`. Never hand-copy them.
- **Do** build a toy page on Signal Stim: one `bar` spec to `initPage`. 
- **Do** keep the intro logo's centre on `--origin`. Nothing moves it.
- **Do** draw a menu icon as one bold object: one gradient body, `lit`, then a `rim` line 2 wide.
- **Do** give every series the same thin ring in its own colour.
- **Do** honour `prefers-reduced-motion`: the shell stops every transition and the entrance.
- **Do** keep controls 44 px tall, and 46 px on coarse pointers.
- **Do** let the shell measure collisions. Check 1280 px, 375 × 812 and 812 × 375.

### Don't:
- **Don't** add a light theme.
- **Don't** put a hard offset shadow on anything: no dark copy and no slab offset behind a shape.
- **Don't** draw an icon as a small model of the toy, or with dark outlines, thin lines, tiny parts or sparkle clutter. Draw no Stencil, Single-weight line or Abstract mark style.
- **Don't** give a series icon a gold border, sparks, depth, tilt, wobble or sheen. No birds on the East Van and Belgium icons.
- **Don't** put blurbs or taglines on the stage. Writing lives under it.
- **Don't** colour the intro title. Only the logo takes the toy's ink.
- **Don't** swap a live icon for a still copy.
- **Don't** use a brand name for a toy (Tom's exceptions: Domino Day, Strandbeest, and Zena for now).
- **Don't** make it skeuomorphic or fussy, and don't make it bare-minimal.
- **Don't** add a font or a library without Tom.
- **Don't** light a scene wall to wall in neon. Use practical lamps, real materials and haze; bloom only on lamps.
- **Don't** speed up big things. A ship, a train or a crane moves at real speed or slower; start nearer instead.
- **Don't** put design-explanation copy on lab or gallery pages. Labels only.
- **Don't** restyle the shared bar from a toy.

## Drift and gaps

Open faults between this file and the code, recorded as found. Nothing here is fixed. Tom decides each one.

| # | Finding | Where |
|---|---|---|
| 1 | The menu does not link `stim.css`. It has its own token block with other values: `--fg` 0.95 (shell 0.94), `--muted` 0.6 (shell 0.64), body 16 px / 1.3 (shell 14 px / 1.35). It has no `--surface`, `--line` or `--stage`. | `index.html:13-28` |
| 2 | No type scale outside stage text. Stage text has Text roles (`shared/type.css`); no toy uses them yet. Other sizes are literals: 9, 9.5, 10, 11, 12, 13, 14, 15, 16 and 22 px, plus clamps. 315 rules ask B612 for 500, 600 or 800; it ships 400 and 700. | both stylesheets; `shared/type.css` |
| 3 | No spacing scale and no radius tokens. Radii in use: 2, 4, 5, 6, 10, 12, 14, 16, 18 and 999 px. | both stylesheets |
| 4 | `--pick` and `--surface` are defined, and the shell uses neither. Only Fidget parts, lab pages and Viaduct read them. | `shared/stim.css:15`, `:20` |
| 5 | The wordmark asks for weights 400 to 900 per letter. Iosevka Charon loads at 300, 400, 500 and 700, so 600, 800 and 900 draw at 700. | `shared/stim.js:46-50` |
| 6 | Literal colours stand in for tokens: `#fff` for the flash, `--intro-bg` repeats `--bg`, each page repeats `oklch(0.16 0.012 275)` in a `<style>` tag, `.fail` repeats `--muted`, and the bar glass and the phone block backing are literals. | `shared/intro.css:11`; `shared/stim.css:128`, `:162`, `:186` |
| 7 | Some menu icon gradients are hex, not OKLCH. | `index.html:212-217` |
| 8 | `--stage` sits at hue 270; the other neutrals sit at 275. | `shared/stim.css:21` |
| 9 | The shipped Signal variety sets the subtitle lift to 0 and stacks the subtitles under the translation. The code is the rule. | `shared/intro.js:92-93`, `:126-127` |
| 10 | The content zone and the display name are styled but hidden. The zone holds fixed short sections: idea, making-of, changes, credits. | `shared/stim.css:114` |
| 11 | Dormant menu CSS: the series badge and Constellation rules stay while `SERIES_ON` is off. One 560 px media rule repeats the base size. | `index.html:122`, `:149-175` |
| 12 | Proposals, not final: the toy accents (first set), eight of the twelve series shots, five Flemish series names. | `toys.json`; `shared/series/shots.js`; `series.json` |
| 13 | The contrast of small control text was not measured: 9 px tags and 9.5 px section labels at 0.75 opacity. Signal Stim asks for 4.5:1. Measured on the default stage: sheet section labels about 3.8:1 and action keycaps (0.6 opacity) about 2.8:1, both under the rule. Chip text is 5.9:1; the Lab tag is 5.4:1. | `shared/stim.css:392`, `:432`, `:453` |
| 14 | The Creative North Star has no name. The playbook asks the owner for it; Tom has not set one. Colours keep the code's token names. | this file |
| 15 | Prism and Canal at dusk still draw their own hard shadows from `--hard` and `--lift`; each moves in its own chat. The stage corner logo and name were removed with Bar v2 (`stimming-9x7u`, scrapping `stimming-jmnh`); Signal Stim's way-back (`.sg-home`) carries its own dark stroke casing. | `AGENTS.md`; `docs/reference/bar.md`; `shared/signal.css` |
| 16 | The tonal ramps in `.impeccable/design.json` are made for the panel. They are not project tokens. | `.impeccable/design.json` |
| 17 | The panel file still draws the bar's text at the older 800, 14 px, 0.06em. The bar is 600, 12 px, 0.14em. | `.impeccable/design.json` |
