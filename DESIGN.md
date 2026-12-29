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
    fontFamily: "Iosevka Term Slab, ui-monospace, monospace"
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
    fontFamily: "Iosevka Term Slab, ui-monospace, monospace"
    fontSize: "14px"
    fontWeight: 800
    lineHeight: 1
    letterSpacing: "0.06em"
  toy-label:
    fontFamily: "B612, system-ui, sans-serif"
    fontSize: "13px"
    fontWeight: 500
    letterSpacing: "0.06em"
  keycap:
    fontFamily: "Iosevka Term Slab, ui-monospace, monospace"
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

This file records the visual system that the code holds on 2026-12-06. The one house UI is Signal Stim.
It records; it does not propose. Sources, in order: `PRODUCT.md`, `AGENTS.md` (Tom's dated rulings), `shared/signal.css`, `shared/stim.css`, `shared/intro.css`, `shared/intro.js`, `index.html`, `series.json`, `toys.json`, `docs/plans/bar-v3.md`.
Where the code and a ruling disagree, see "Drift and gaps" at the end.

## Overview

**Creative North Star: not named yet. Tom sets it.**

Stimming is a dark shelf of toys. The page itself stays quiet: near-black violet ground, white type, hairlines. The colour belongs to the toys, to their icons and to the nine letters of the wordmark.
Tom's taste line governs every surface: "Daring, zany and original. Never skeuomorphic or fussy." Harmonograph and Music box were "way too involved". Bare-minimal is "too minimal". A menu concept must stay usable first.

Two voices share the screen. B612 speaks for the page (titles, prose). Iosevka Term Slab in caps speaks for the machine (every bar control, keycaps). Iosevka Term Slab also sets the Stimming wordmark (Tom, 2026-11-25). B612 carries every heading: the menu headings and the toy-page headings; and the menu tagline, the toy titles and the motto under the Clock name (Tom, 2026-11-25). The Clock name is Iosevka Term Slab, as the wordmark.
One device ties the intro and the controls together: the flash box. It is a white box with dark content cut out of it. The intro lands the logo in it. A pointed control flashes into it. A held pick wears the toy's ink, not the flash.

A toy page puts play first. The stage fills the first screen. The controls sit in one bar at its foot; a small diamond at its top leads back to Stimming. Writing lives under the stage, in the annex (`shared/annex.js`, `docs/plans/annex.md`).

**Key Characteristics:**
- Dark only. Every colour is OKLCH.
- The shell has no accent colour of its own. Each toy brings one (`accent` in `toys.json`).
- One bar at the foot of the stage (Signal Stim). No boxes: words and icons stand on the stage, the words with a dark edge. White is a flash; the toy's ink is a state that holds. No hard shadows anywhere.
- The flash box: white fill, dark ink, used for the intro logo and for the hover and press beat of every control.
- Controls: Iosevka Term Slab 800, 14 px, caps, 44 px tall (46 px on coarse pointers), 13 px side padding. Every control is a real `sg-` part from `shared/signal.css`.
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

**Display Font:** B612 (with "Avenir Next", "Segoe UI", system-ui, sans-serif). Weights 400 and 700. Self-hosted in `shared/fonts/fonts.css`. Gabarito is retired (Tom, 2026-11-30).
**Body Font:** B612 (same stack, token `--sans` on `:root` in `shared/stim.css`).
**Label/Mono Font:** Iosevka Term Slab (with ui-monospace, monospace). Self-hosted in `shared/fonts/fonts.css`, weights 400, 500, 700 and 800. Token `--slab` on `:root` in `shared/stim.css`.
**Wordmark Font:** Iosevka Term Slab (Tom, 2026-11-25), the label face, at the wordmark's per-letter weights.
**On Trial:** Iosevka Charon (300, 400, 500, 700) is installed too; only S 4417 b's intro uses it, and Tom decides where else (2026-12-23). Self-hosted in `shared/fonts/fonts.css`.
**Tracking Tokens:** `--track-bar: 0.06em` (bar, controls, keycaps), `--track-label: 0.14em` (small-caps section and fact labels), `--track-display: -0.02em` (wordmark and large titles).
**Heading Font:** B612 (`--sans`) by default through body inheritance; components that use Iosevka Term Slab headings (Intro, Annex, Star Chart, Attributions) set `var(--slab)` directly with no global `!important` override.

**Character:** A round, friendly sans for the page, set tight and heavy at size. A slab monospace in caps for anything that acts like a machine label.

### Hierarchy

Stage text has one role set: Text roles, below. Other sizes are literals in their rules. These are the sizes in use.

- **Wordmark** (Iosevka Term Slab since 2026-11-25, mixed weights per letter, `clamp(48px, 9vw, 104px)`, line-height 1, -0.02em): the menu title (`index.html:44-50`, `:142`). In the Credits back link it is 22 px (`shared/stim.css:68`); in the way back's flash it follows `shared/signal.css`. Each letter rests white, tilted and lifted by its own amount.
- **Display** (B612 700, `clamp(44px, 8vw, 96px)`, 0.9, -0.04em): the toy's name above the vignette (`shared/stim.css:115`). Hidden today with its section.
- **Intro name** (Iosevka Term Slab 800, `clamp(30px, min(9cqw, 7.5cqh), 84px)`, 1.12, 0): the title in the Signal intro (`shared/intro.css:81-84`, `:178`). It scales with the shorter side of the screen.
- **Headline** (B612 800, `clamp(17px, 2.4vw, 22px)`, 1, -0.01em): the series name in a Wave divider (`index.html:190`), in the series colour.
- **Title** (B612 600, `clamp(18px, 1.8vw, 22px)`, 1.2, -0.015em): the vignette heading (`shared/stim.css:137`).
- **Body** (B612 500, 14 px, 1.35): the toy page default (`shared/stim.css:27`). The menu sets 16 px / 1.3 (`index.html:24`).
- **Prose** (B612, 15 px, 1.6, `--muted`, 58ch at most): vignette paragraphs (`shared/stim.css:138`). `em` is not italic; it turns `--fg`.
- **Label** (Iosevka Term Slab ExtraBold, 14 px, caps): all bar control text (`shared/signal.css`).
- **Toy label** (B612 500, 13 px, 0.06em, caps): the name under each menu icon (`index.html:202`). The Series switch and the Lab link use Iosevka Term Slab at 12 px and 0.12em.
- **Keycap**: the shared keycap family (see Keycaps under Components), in How to play, the nudge and the desk. The pointer and touch rows list first, then a gap, then the rows of keycaps alone. The bar's main controls are bare glyphs; pointing fills a diamond with the flash (`shared/signal.css`).

Intro copy in the Signal look: the subtitle, the Flemish name, the motto and its translation are set in B612 (`shared/intro.css:179-181`). Their size is `--copy`, `clamp(13px, min(3.6cqw, 1.9cqh), 18px)`.

### Text roles

One set of type for stage text in every toy (Tom, 2026-12-06): `shared/type.css`, benched at `accesslab/roles.html`. A toy links the sheet after `stim.css` and puts roles in a `.tx` block. Every line in the block wears `--tx-halo`, never a stroke. Sizes in `em` follow `--tx-base`, `clamp(12px, 0.5rem + 0.36vw + 0.2vh, 17px)`. A toy sets `--tx-acc` for the name and the key.

| Role | Class | Family and weight | Size / line | Tracking, case | Edge |
|---|---|---|---|---|---|
| Name | `.tx-name` | B612 700 | `--tx-name` (24 to 60 px) / 1.05 | 0.02em, caps; `--tx-acc` | halo |
| Kind | `.tx-kind` | B612 700 | 1.07em / 1.25 | first letter capital | halo |
| Aside | `.tx-aside` | B612 400 | 1em / 1.3 | as written; 72% | halo |
| Label | `.tx-label` | Iosevka Term Slab 400 | 0.95em / 1.3 | first letter capital (Tom, 2026-12-06: "lets make labesl and headings iosevka"); `--tx-label-ink` | halo |
| Value | `.tx-value` | B612 700 | 1.12em / 1.3 | tabular figures | halo |
| Head | `.tx-head` | Iosevka Term Slab 800 | 1.07em / 1.1 | 0.04em, caps | halo |
| Read | `.tx-read` | B612 400, the annex's face (Tom, 2026-12-06: "follow annex but retain same font size here") | `--tx-read` 15 px (14 px on a phone) / 1.6; 52ch | as written | none; a shade behind |
| Hint | `.tx-hint` | B612 400 | 0.9em / 1.2 | `--tx-label-ink` | halo |
| Key | `.tx-key` | Iosevka Term Slab 800 | 1em, a 1.75em hairline cap | `--tx-acc` | halo |
| Note | `.tx-note` | B612 400 | 0.64em (9 px at least) / 1.3 | 0.03em; 42% | halo |

### Reading roles

One set of type for text that is read off the stage (Tom, 2026-12-14; bean `stimming-0smy`): `shared/reading.css`. `shared/annex.js` loads it and sets `data-rd` on every annex. The credits page uses the classes. The weights follow Bar v5.

| Role | Class | Family and weight | Size / line | Tracking, case |
|---|---|---|---|---|
| Read | `.rd` | B612 400 | 17 px / 1.65 | as written |
| Head | `.rd h3` | Iosevka Term Slab 800 | 16 px / 1.2 | `--track-bar`, caps |
| Quote | `.rd blockquote` | Iosevka Term Slab 700 | 22 to 30 px / 1.25 | as written |
| Label | `.rd-label` | Iosevka Term Slab 600 | 11 px / 1.6 | `--track-label`, caps |
| Small | `.rd-small` | B612 400; names B612 700 | 13 px / 1.5 | as written |

In the annex, Head is each article heading and the Attributions heading; Label is the licence line. Slab 600 is not loaded, so the browser takes the nearest weight.

### Named Rules

**The Two Voices Rule.** B612 is for names and writing. Iosevka Term Slab in caps is for labels and controls. Bar v2 moved every control to slab caps because round B612 pills were "off-brand" (`docs/plans/bar-v2.md`, Why 2). One exception: the intro title is Iosevka Term Slab in mixed case (Tom, 2026-11-24).

**The Font Role Rule.** Font Forge (`accesslab/type.html`) tries candidates in two voices: Writing (`--sans`) and Machine (`--slab`). It offers curated pairs and ranks fonts by a measured match: x-height, then stroke darkness. Buttons take the title or label family, never the body family. Short machine labels use weight 700 or 800 and restrained tracking; variants come from size, weight and state rather than another font. Tray names follow the bar; tray titles and group names follow headings. Handel Gothic is limited to numerals and numeric punctuation, with Iosevka Term Slab for letters (Tom, 2026-12-01). Font Forge's independent Handel numbers mode can overlay those numerals on any trial pairing. A candidate reaches production only when Tom chooses it. Production self-hosts WOFF2 with only the weights in use, readable fallbacks and no runtime faux weight or width changes.

**The Askew Mark Rule.** The wordmark's letters never sit straight. Each has its own weight, tilt (-8 to 7 degrees) and lift (-0.05 to 0.04 em), from `MARK`.

**The Nudge Rule.** A toy tells the visitor what they cannot see, such as typing, with one quiet line: `nudge()` in `shared/nudge.ts` (bean `stimming-fbak`). The line takes the Bar v3 voice: Slab 800 caps with the bar's dark edge, and an optional glyph, centred in the lower stage well above the bar (Tom, 2026-12-13: "the nudge will follow bar v3 style and will flash higher bottom vertical centre aligned"). It lands and leaves in the bar's flash beats (none under reduced motion), shows once per visitor, one line at a time, and leaves at the first input. Its ink is black or white, never a colour negative: as it lands it reads the light behind the line (the toy's canvas pixels, or the page colour) and takes black with a white edge on a light backdrop (Tom, 2026-12-13: "always invert in black or white vs negative colour"). Screen readers hear it through a polite live region. The nudge shows in the toy, never on the intro (Tom, 2026-12-13: "the intro is cluttered enough as it is"). A toy carries up to four nudges in its `toys.json` entry, `nudge: [{ input, text }]`; Tom sets them in the desk's Help tab (Tom, 2026-12-13: "every toy will carry one"). The Signal bar runs them in turn: the next waits for the next quiet spell. The `input` word draws the same keycaps and gestures as How to play, in the Outline variant; `azerty` draws the keyboard (`keyboardSvg()` in `shared/glyphs.js`). A key nudge does not show on a touch screen. A nudge need not be about a control: an icon name (`info`, `sound`, `look`, `wait`, `settings`, `slowtv`, `spark`, `time`, `daytime`, `shuffle`, `loop`, `auto`, `rest`, `live`, `camera`, `headphones`, `tilt`, `fullscreen`, `science`, `secret`, `egg`; `NUDGE_ICONS` in `shared/glyphs.js`) draws that icon instead, and only the hold or any input ends it (Tom, 2026-12-13: "nudges sometimes are not about controls, and carry other icons"). `box: 'hold'` keeps the flash box shut behind the line for its whole hold; the default parts it after the flash (Tom, 2026-12-13: "optional background hold"). A line stays on one row when the stage has room; past that, or past 640 px, it wraps to balanced rows, left aligned beside the glyph (Tom, 2026-12-14: "single line if break is awkward"). `box: 'fade'` fades the line in and out with no box and no flash, for quiet state lines (Tom, 2026-12-14: "one that isn't with the stimming flash"). With `?dev`, the Dev sheet's Nudge group shows each line on demand. Balloons is the first user.

## Layout

**The menu: the Signal Dial** (`shared/menu/dial.css`, `dial.ts`; the default view `./`). Its layout and rules live in `docs/menu.md`.

**The menu: the Clock** (parked; `shared/menu/clock.css`, `clock.js`, `tube.js`; no longer linked from `index.html`)
- One centred column: wordmark, tagline, clock, footer.
- The clock is a square that takes the window height left after the wordmark, the tagline and the Re-roll: at most 660 px and 92% of the width, at least 200 px. In the Clock view the wordmark, the tagline and the gaps also scale with the window's height, so the whole clock shows with no scroll. Twelve toys stand on its hours: each tile is 19% of the square, on a ring at 40.5% from the middle. Tiles show no label; the toy in hand grows to 1.18.
- The middle holds the words of the toy in hand: its name (Iosevka Term Slab 800, 17 to 32 px), a 22 px hairline, its motto (B612, 10.5 to 12.5 px). They are the only white in the clock. With no toy in hand the middle is empty.
- The words are part of the tube: the toy's still or loop, in colour, as a CRT with the grain of an image tube (a slight bulge, quiet scan lines, halation, fine uneven grain). The words burn in white with a soft band round each letter. The tube has no hard edge; it is wider than the clock and fades out past the ring of toys. A change of toy takes 0.42 s: the new picture fades in from a little close up and settles.
- The selection is a soft wedge where the tube masks its picture away, from the middle out to the toy in hand; the icon stands on the clear page. It turns to the pointer.
- The intro: a shaded comet runs once round the toys' track (1.6 s), its tail in the wordmark's hues, and drops each toy off at its hour. The clock has no rim and no minute marks. On a fresh page the tube first blinks (snow, then off to a dot), then the comet runs. A Re-roll runs the comet alone.
- The Re-roll is a pill under the clock; it shows after 5 s.
- Left alone for 12 s, the clock runs by itself: each hour in turn shows its toy in the middle. Any input stops it.

**The menu: the whole shelf** (`?all`; `index.html:41-67`, `:123-126`, `:177-193`)
- One centred column: wordmark, tagline, Series switch, shelf, footer. The wrap is 1240 px at most, with `clamp(36px, 6vw, 72px)` between blocks.
- The shelf is a grid of square tiles, each `clamp(96px, 26vw, 150px)` wide, centred. The main shelf holds six a row at most; the Lab holds five. Gaps are `clamp(16px, 2.6vw, 28px)` by `clamp(12px, 2.4vw, 28px)`.
- A tile is an icon, then its label 10 px below. The icon SVG takes 70% of the tile and may overflow it.
- With the Series switch on, each series is its own grid under a Wave divider. Sections sit `clamp(20px, 3.4vw, 40px)` apart.
- The footer sits `clamp(48px, 9vh, 120px)` below the shelf: credit line, the onnozelaer mark (34 px high), the version on hover, the Lab link, a Clock link and a Credits link. The Clock view shows neither of the first two; it puts Credits at the end of its quips row.

**A toy page** (`shared/stim.css:51`, `:105`, `:119-124`)
- `.wrap` is a grid with `clamp(20px, 3.4vw, 40px)` gaps and 8 px above and below the first screen. Body gutters are 8 px or the safe-area inset, whichever is larger.
- The stage fills the first screen: `max(280px, calc(100svh - var(--chrome, 176px)))`. `stim.js` measures `--chrome`.
- Signal Stim lays one bar at the stage's foot and a diamond at its top (`docs/plans/bar-v3.md`). Bar v2's corners are gone (2026-11-30).
- Under the stage: `section.about`, 1160 px at most. The vignette is two equal columns that become one at 760 px (`shared/stim.css:132-144`).
- The page never scrolls sideways.
- A page that is not a toy (Attributions now, About later) takes the shared header and footer (`shared/pagechrome.js`, `shared/pagechrome.css`; Tom, 2026-11-30). The header: the Stimmings wordmark on the left gutter, a link home, and the page's name held in the white box at the right. The footer is the menu dial's own footer, its markup and `shared/menu/dial.css`, with a straight glow in place of its cloud. Header, content and footer share the dial's gutter, `clamp(18px, 3vw, 44px)`. The page names itself with `<html data-page="...">`.
- Under 560 px the shared footer stacks (Tom, 2026-12-28; `stimming-7lzf`): the mark, the Reduced UI Motion switch, then the copyleft line with Attributions, each centred on its own line. The dial's own footer keeps one row.
- The wheel scrolls slow and heavy across the whole project (Tom, 2026-11-30): `shared/heavyscroll.js` eases the page, or the panel under the pointer, to its target with GSAP over 1.2 s (`power3.out`). Keys, the scrollbar and touch keep the browser's own scroll; reduced motion turns it off. Credits runs no script and keeps the browser's scroll.

**Responsive behaviour**
- The bar measures itself; a breakpoint alone never decides. Under 640 px the main slider joins Settings, and a row of options folds into its list; a bar on two rows drops its slashes (`docs/plans/bar-v3.md`).
- Bar controls are 44 px tall, 46 px on touch.
- The intro sizes itself with container units on its own box, so it fits any screen shape (`shared/intro.css:15-23`).
- Checks: 1280 px, 375 × 812 and 812 × 375.

## Elevation & Depth

The system is a hybrid, and each layer has its own device.

- **The menu is flat.** Tiles have no card, no border and no shadow. Depth lives inside each icon as light: the shared `lit` glint and `rim` line (`index.html:203-210`).
- **No hard shadows anywhere.** Bar controls show state with the flash box and the toy's ink, never a shadow.
- **Bar words on the stage wear a dark edge**, so they stay legible on bright scenes; the blur under the bar does the rest (`docs/plans/bar-v3.md`).
- **Glass is backdrop blur plus dimming.** The intro blurs and darkens the whole page behind it.

### Shadow Vocabulary

- `--lift`, `--shadow` and `--hard` stay defined for toys that still read them. The shell uses none.
- **Halo** (`--halo: 0 0 3px oklch(0.05 0.01 275), 0 1px 2px oklch(0.05 0.01 275 / 0.9)`): a `text-shadow` some toys read for bare text.
- **Intro glass** (`blur(60px) brightness(0.3)` in Signal, over a tint of `oklch(0.1 0.02 275 / 0.45)`): `shared/intro.css:26-27`, `:176`; values from `shared/intro.js:126`.

### Named Rules

**The No Hard Shadow Rule.** No surface wears a hard offset shadow: no control, no sheet, no icon. A soft halo is fine. Light sources (the footer glow, lamps in a toy) may glow.

**The Stage Text Edge Rule (Tom, 2026-12-06: "Split by role").** Text on a stage takes one of two edges, by its role. Never both on one piece of text, never mixed inside one card.
- **Stroke:** the Signal bar and the main menu bar only (Tom, 2026-12-06: "black outlines is ONLY for the signal bar and main menu bar"). Iosevka Term Slab caps: bar words, keycaps, tray names. A dark stroke in `--ink` under the fill (`-webkit-text-stroke` with `paint-order: stroke fill`). One width at every size: `--edge`, 3.5 px.
- **Halo:** every other text on a stage. Names, labels, values, sentences, the card, the article, the tray's about text, the annex credit, the logo. The soft `--halo` only, no stroke.

## Shapes

Two shape families exist, and they do not mix.

- **No box** for the bar: words and icons stand on the stage; the main controls are bare glyphs. Sheets have no edge (`docs/plans/bar-v3.md`).
- **Soft** for containers of play: the stage has an 18 px radius; a menu tile's hit area has 16 px.
- **Pills** (999 px) remain on the menu's quiet text controls (Series switch, Lab back link).
- **The hexagon** is the series shape: a hexagon crop at 80% inside a thin hexagon outline (1.1 wide in a 100 box) in the series colour (`shared/series/shots.js:352-355`, `:386`).
- **The wave** is the series line: a wavy rule 8 px high, 24 px period, 1.6 stroke, at 65% of the series colour (`index.html:190-191`).
- **Icons** are one bold object in a 128 box, filling 110 on its long side. The body is one gradient, then the same shape with `lit`, then a `rim` line 2 wide.

## Components

### Bar (Signal Stim)

The standard since 2026-11-17. The rules live in `docs/plans/bar-v3.md`; the code is `shared/signal.js` and `shared/signal.css`.

- **Place:** one bar at the foot, centred. Groups are parted by a slash.
- **Type:** Iosevka Term Slab ExtraBold, 14 px, caps. Controls are 44 px tall, 46 px on touch.
- **Hover:** the white flash box opens outward from the centre, in three frames.
- **Held pick:** the toy's ink as fill; its text reaches 4.5:1.
- **Focus:** an ink bar at the control's foot. Never a ring.
- **One control size, across the project (Tom, 2026-11-30):** a control outside the bar, such as a footer link or toggle, has the bar's own size: 44 px tall, 13 px of padding at each side.
- **One button hover, across the project (Tom, 2026-12-01):** every button takes Signal Stim's centre-out white fill, 3 frames, 32 px height, 2 px side inset and difference-blended dark content. The main controls after `//` keep their edge-in diamond fill. Tray tiles flash, then settle to a hairline border, with no blend, so their previews keep their colour (Tom, 2026-12-07; see the tray).
- **Presence:** the bar leaves after 8 s with no input and returns on the next one.
- **Behind it:** the stage is blurred under the bar's own box, 14 px, with no darkening and no tint (Tom, 2026-11-30). It is still no box: no fill, no border.

**Bar v5 (Tom, 2026-12-14; bean `stimming-gvm4`).** The standard for every bar. Code: `shared/signal.css` (the Bar v5 section), `shared/signal-doors.js`; the layer carries `data-v5`. Where a line here and a line above differ, this one wins.

- **Type:** Iosevka Term Slab SemiBold, 12 px, caps, tracking 0.14em; glyph stroke 1.3.
- **Hover and held, left of the `//`:** the plate is the toy's ink (`--acc-fill`), not white; the label, icon and chevron take `--acc-on`. The slashes and the chip glyph take `--acc-ink`.
- **Doors:** a control that owns a tray is a door. With one tray open, the pointer on another door swaps the ribbon after 100 ms. The open door holds the ink plate, 32 px tall, as a hover does.
- **One menu at a time:** a door shuts Settings or How to play; the button of either sheet shuts the trays. Dev stays apart.
- **Open tray:** the other controls step back (0.18; other doors 0.45) and the accent turns grey. With the hand on the left group every control is at full ink. The bar does not leave while a tray is open.
- **Chevron:** a thin open chevron, 7 px, 1.5 px stroke. Up while shut, down while open. A group head: right while shut, down while open.
- **System icons (Tom, 2026-12-14):** one drawn set, 20 px, 1.5 strokes, square ends. The plate is a 32 px square in the toy's ink; it opens from its centre line in 3 steps. Hover, focus and an open sheet wear the same plate. 38 px pitch on a fine pointer.
- **Action icon (Tom, 2026-12-22):** an action left of the `//` may show an icon in place of its word (`icon` on the action). It joins the drawn set; the name rail still names it. The first is Dépanneur's camera (`CAMERA` in `shared/stim.ts`), for the next view.
- **Menu chip (Tom, 2026-12-14):** its two links wear the same square-cut plate, with `//` between them in the ink. The wordmark plays on the first hover of a page; later hovers land the links in about 0.4 s. On a narrow stage the corner icons hide while the links are open.
- **Settings and How to play:** 680 px wide at most; the content sets the height. Neither scrolls sideways. Settings puts its groups in two columns at most, in order and balanced (Tom, 2026-12-23); a group never changes column when a head opens, and with no room for two 264 px columns they stack in one. Title: Slab 800, 16 px. Group heads: Slab 600, 11 px, `--acc-ink`. Row names: B612, 13 px, sentence case. Dev group heads match: Slab 600, 11 px. Reset stands top right.
- **How to play:** one page, two columns at most, never a sideways scroll (Tom, 2026-12-23: "no horizontal scroll -- stack in two columns if needed"). The groups flow into the columns whole; a group on its own splits its rows from five up. Under 264 px a column, all stack in one. Long keycap runs wrap. Rows group by subject (`KeyEntry`'s third field, such as Piece or View), else by device. A touch or mouse toy lists no keyboard rows.
- **Narrow stages:** under 560 px the system icons stand in the top right corner at 44 px, a full tap target, and the bar's controls are 48 px; under 300 px the icons are 34 px and stand in a column. At rest the menu chip there is its glyph, 44 px wide, so it stands clear of the icons. The bar keeps one row (Tom, 2026-12-19; `stimming-7lzf`): the controls that do not fit stand in a list behind a More door, one 48 px row each. A list row that owns a tray opens the tray in place of the list, and More holds the plate. A press on the stage or Escape shuts the list. The name rail does not show on a folded bar. In a tray the group doors keep one row, 44 px tall, that scrolls sideways; the shown door stands at its centre. On touch the page arrows leave and the ribbon's end fade is 28 px. On a watch stage (under 300 px) a tray is its group doors and its ribbon: the name line leaves, the tray stands 6 px over the bar, and the chip and the corner icons hide while it is open. The catalog card there is the name, the type and the second name; the nudge line gives way to it. The stage's 280 px floor gives way on a screen shorter than that.
- **Name rail:** `shared/signal-row2.js` names the controls left of the `//`. Sheets and trays stand 30 px higher to clear it.
- **Nudges:** no nudge or live line shows while a tray or sheet is open (Dev excepted).

**How the flash is built.** The flash box (`.sg-box`, `.sg-box--sheet`) is one element with `mix-blend-mode: difference` and this background: `linear-gradient(90deg, #fff calc(50% - var(--sg-split) * 1.02), transparent 0 calc(50% + var(--sg-split) * 1.02), #fff 0)`. Script steps `--sg-split` once per 30 fps frame: 0 is a full white box, 50% is open. A sheet opens on `SHEET_OPEN` (`[0, 0.06], [0, 1], [0, 1], [16, 1], [34, 1]`, then 50; the second number is the box's `scaleY`) and shuts on `SHEET_CLOSE` (`shared/signal-tray.ts`). A new entry effect changes this gradient or these steps; it never adds a second element.

**The Lab Voice Rule.** A workbench control that sits over a stage or a preview uses Signal Stim's own parts and sheet (`shared/signal.css`). It never gets its own box or backing; it has only the bar's own blur. It stands at the top, because the toy's bar holds the foot. A held pick wears the toy's ink. It leaves so the thing under judgement is clear, and the pointer at the top edge calls it back. Control rows on a desk page are slab caps with hairlines between rows and no box round them. Lab and desk controls are 44 px tall, as in the bar (Tom, 2026-12-06). The judging bench is the toy desk's Signal tab (`accesslab/signal.html`).

### Choice: segments, stepper, tray

- **Segments** (four options or fewer, short names): one row of words; the pick wears the toy's ink.
- **Stepper** (more, or long names): `‹ Name ›`, one name at a time.
- **Tray:** Signal Stim draws one shared ribbon tray. See Tray (Signal Stim) below.

### Navigation: logo and name

- **Signal Stim:** one of twenty-three small line glyphs (`shared/glyphs.js`, picked at random) floats at the stage's top; pointing plays the wordmark's wave in the open, then lands the bar's white box with its arrival beat and turns the copy to `< MAIN MENU | MUSINGS ↓` letter by letter (`docs/plans/bar-v3.md`, The way back).
- **Brand link:** a back arrow and the mark at 22 px, on the Credits page (`shared/stim.css:54-72`). The v1 toy header is gone (2026-11-30).
- **The wave:** each letter lifts, flashes its colour and settles, one letter every 33.333 ms, in held frames (`stim-wave`, `shared/stim.css:74-103`).
- **Menu:** no nav bar. The Clock's only link is Credits, in its footer quips; the whole shelf (`?all`) holds a Lab link, a Clock link and a Credits link in its footer.

### Cursors (Signal Stim)

One cursor set for the site (Tom, 2026-12-13: "a custom signal stim cursor look incl loading, disabled, hover, text, interaction and more"). The source is `tools/cursors.mjs`; it writes `shared/cursors.css`. Do not edit that file by hand.

- **Look:** white fill, a dark ink edge (`oklch(0.05 0.01 275)` as `rgb(7,6,12)`), square ends, no shadow. It reads on a dark and on a bright stage.
- **The sign:** the white flash box. Hover adds a box to the arrow. A press fills the grab box white. An empty step is a white ring.
- **Status:** on trial (Tom, 2026-12-13: "I'd like to test them first"). Since 2026-12-14 every toy page and the menu load `shared/cursor.js`, the drawn cursor with Tom's pick from the lab pane: ST-05 Split, SH-04 Shard, LD-03 Flip, no click effect, Blend morph in 3 frames, 12 fps, size 110 percent, Split above 50 px a second (Tom: "the new trial default cursor across app"; size and Split above, Tom, 2026-12-14). Its shapes are the lab pane of 2026-12-14 (Tom: "our current pane controls are the new default"): Shard width 4, Hover Straight at Split at 26, Fit Nest with a 7 unit square, one Offset of 3.75 for the split and the square, Grey on pick and loading, Split accent White. It reads each element's own CSS `cursor` and draws the matching state; a touch screen keeps no drawn cursor. It draws in the browser's top layer, so it shows over a popover or a modal (Tom, 2026-12-27). The entry is the exit in reverse: a short line, a line, a bar, then the cursor (Tom, 2026-12-14: "the entry should be the reverse of shut"). The lab has Entry and Exit pickers (Open, Flash, Arrival, Line, Fade, Cut; Shut, Flash, Fade, Cut); a click on an option plays it. On long frames (four in a row over 24 ms) the system cursor takes over, and the drawn one returns after 90 short frames (Tom, 2026-12-14, on Prism: "very slow and annoying mouse operation"). A page starts on the system cursor; the drawn one takes over, with its entry, after the page has loaded and 20 short frames have passed (Tom, 2026-12-14: "lets ensure it smoothly loads -- and have our system cursor fall back"). No page loads `shared/cursors.css` yet. `cursorlab/` trials it in layers; Tom picks one of each. Every option has a code: the layer (ST style, SH shape, LD loading, CL click, GR ground), then its place from 01 in the order below; ST-00 is the system cursor. The rail's top line reads the current pick as codes. Styles are shaders over one shape set, not glyph sets (Tom, 2026-12-13). Style, fourteen: Flash, Ink, Diamond (a facet fill), Pixel (a third of the size, scaled up hard), Split, Mark, Hairline, Stamp, Bracket (corners lock on the control), Offset (a toy-ink misprint), Scan (scanlines), Dither (a 2 px checker), Stripe (white and toy ink), Negative (difference blend). The other set-aside looks are gone (Tom: "we are not doing those"). Shape, fourteen, kept by Tom: Wedge, Chevron, Dart, Shard, Kite, Pip; on trial: Glitch, Bolt, Comet, Spark, Gem, Swallow, Hollow, Dart hollow. Tom's rotation for now: SH-04 Shard, SH-02 Chevron, SH-05 Kite, SH-12 Swallow, SH-03 Dart, SH-14 Dart hollow (Tom, 2026-12-13). Saw and Claw are out (Tom, 2026-12-13). Loading, nine forms, each a different motion: Blocks, Tracer, Flip, Stack, then five from LD-05: Quad (the lit cell of four steps round), Part (the box parts from the middle, as the bar's flash does), Turn (a square in 45 degree steps), Beat (a square steps down in size and back), Levels (three bars, one step apart). Click, at the click point: Flash, Ring, Burst, Stamp, Blip, None, then ten more from CL-07: Cross, Corners, Lock, Echo, Diamond, Fringe, Chips, Scan, Invert, Stair. Tom prefers Flash, Invert and None, with Scan for some contexts; the others stay in the lab (Tom, 2026-12-13). Frames a second: 8 to 60, 12 by default (Tom, 2026-12-14). Every cursor motion runs on that frame clock: each authored length rounds to whole frames, two at least, so frames and length both change (Tom: "ALL animations ... should be under the FPS control"). Every flash is the bar's own beat from `shared/signal.ts`, driven from JS one entry a frame: a white box under difference blend that fits the drawn shape. Return is the bar's first entry: the full box at 1.3 for 2 frames, 0.95, 1.03, hold 3, then it parts (14 %, 32 %, open). Leave, after 3 s at rest, is the bar's exit: the box drops to a line, then the line closes. A change of state shows no flash (Tom, 2026-12-13). Every click is the bar's closing beat alone, as a flash box centred on the point the cursor points at: 0.3 high, 0.08 high, 0.4 wide, off, the same steps as the cursor's auto hide; no full square first. The box sits behind the drawing, and the drawing does not change: no white ink, no scale, the root keeps its size. It plays on the cursor (CL-01) or on the page (CL-04). Auto appear and auto hide keep their box on the drawing, and their beats do not change with the click. A click wakes a hidden cursor. The field's buttons take the bar's press (`docs/plans/bar-v3.md`): oversize at 1.25 for one frame, held, parted on release. Stamp and the Stamp click leave the same box on the page. Offset's copy takes a toy's accent from a toy picker; each style has a one-line note in the rail. The field is a Signal layer of real bar parts (segments, a pick, icons, a slider) with a full bar at its foot; key B replays the bar's entry. The six first looks are back on top as Legacy, LG-01 to LG-06; Box and Lens morph between states. Tom's pick, and the lab's default, is ST-05 Split, SH-04 Shard, LD-03 Flip, CL-01 Flash, at 12 frames a second (2026-12-13; 12 fps, Tom, 2026-12-14). Split's outline is thinner than the set's, and its channels part along the move by its speed, up to 10 px, with no lag. A Size slider in the rail (100 to 300 percent, 110 by default) scales the cursor from its hotspot, so the point stays put. Swallow's mark sits at its tail, as on the other shapes. The lab loads `shared/heavyscroll.js`, so the wheel scrolls the rail with the project's weight. A Split above slider in the rail (0 to 2000 px a second, 50 by default) sets a speed limit: a move slower than the limit stays white, and only the speed over the limit parts the channels. Flip's small square sits 2 px down and right of the mark's place, clear of the root. The rail is plain sans: each row is a small number and a name, the full code is the row's title and the readout line, and the key hints sit in one line at the foot. The rail shows Tom's shortlist and the current pick; the other options park in an Expand dropdown under their list, and nothing is removed. An option never moves when picked; only the shortlist places it. A list with no shortlist shows whole; Legacy always parks whole, and a Legacy pick clicked again returns to the last style; Keep pick, on the label line, adds the current pick (saved in the browser, marked pink). The Morph picker sets the kind and the speed (Tom, 2026-12-14: "bring back morph speed and controls"): Cut, Blend in 3 or 5 held frames, Parts in 3 or 5, at the lab's FPS. Blend in 3 is the default (Tom, 2026-12-14). Fit (FT): Beside, or Nest, a square notch in the Shard's back edge that holds the role's square, so the Shard keeps its full sides. Hover (HV): pick and hover split the Shard along a chevron from an apex on the axis out through the back edge, into a dart and a small shard whose tail stands past the edge; Split at moves the apex; the square stays loading's sign (Tom, 2026-12-14: "the square is loading"). Split accent (AT) gives that back shard the toy accent. Grey (GY): Off is grey whole; Soft greys the pick and loading root too. Blend turns each state's whole drawing into one distance field and tweens the two fields: a soft shape with round corners. Each in-between traces to one path, and the style shades it like any drawing, so it works for every style, shape, loading form and state pair. Two states with one silhouette cut. After a morph the new parts do not pop in again. The legacy looks with their own HTML (Box, Lens, Grid, Orbit) and Bracket keep their own morph. The lab: a rail of controls, a strip of every role held still, and a four by three field on one ground (Dark, Ink, Bright, Paper, White, Mist).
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

- **Defaults by role, after Tom's pick** (in `shared/stim.css`, inside `:where()`, so any toy rule wins): the page takes `--cur-default`; links, buttons, `[role="button"]`, `summary`, `select` and pickers take `--cur-pointer`; text fields take `--cur-text`; `:disabled` and `[aria-disabled="true"]` take `--cur-not-allowed`; `[aria-busy="true"]` takes `--cur-progress`. Signal Stim controls take `--cur-pointer`; tray tiles take `--cur-grab`.
- **Adoption:** a toy that sets a keyword cursor (`grab`, `crosshair`, `default`) shows the system cursor until its own chat moves it to a token. A toy with its own drawn cursor (`url(...)` or `none`) keeps it.
- **Motion:** browsers do not animate a cursor image. A CSS token is one held frame. Effects need a cursor that the page draws, as `cursorlab/` does; it can trail the system pointer by a frame.
- **The menu** does not load `shared/stim.css`. It keeps the system cursors until a menu bean adopts the tokens.

### Handles (Signal Stim)

On-stage selection handles: a ring round the picked piece, a turn knob, snap ticks, a size grip and arc sliders (Tom, 2026-12-13: "those rotation handles return in wind tunnel -- may return in other toys -- can we signal stim style them"). The code is `shared/handles.ts`; Prism is the reference.

- **Look:** the cursor set's look. White marks with a dark ink edge (`rgb(7,6,12)`), square ends, no round dots. They read on a dark and on a bright stage.
- **Ring:** a white hairline at 40%.
- **Knob:** a white square box on the ring, turned to it, inside a hairline square frame. The frame brightens while a turn runs.
- **Snap ticks:** 24, every 15 degrees, square ends; every 90 degrees is longer. They show only while a turn runs. The snapped tick goes full white and long, and the angle shows in slab caps past the knob.
- **Grip:** the same white box, with an outward chevron on each side.
- **Arc slider:** a hairline track with an end stop at each end, a 4 px fill in the toy's ink, a white box as the thumb, and a caps word outside the arc that never reads upside down.
- **Colour:** white only, except the arc fill, which takes the toy's ink.

### Keycaps

One keycap family for every key on the site: How to play, the nudge and the desk (Tom, 2026-12-13: "our chosen keycap family will be wholly standardized and documented"). The desk's cap is the pick (Tom, 2026-12-13: "we are going for what is currently on the desk"). Code: `shared/keycaps.js` (`keycapHTML`, `keysHTML`) and `shared/keycaps.css`; How to play reaches it through `inputHTML` in `shared/signal.ts`. Reference page: `accesslab/keycaps.html`.

| Part | Rule |
|---|---|
| Cap | 25 px high, at least 25 px wide, 8 px side pads, 4 px radius, 1 px line, a dark top-to-bottom fill, a 1 px top light and a 1 px drop. |
| Label | Iosevka Term Slab 500, 12 px, caps (Tom, 2026-12-02), `--track-bar` tracking. |
| Centre | Every label sits dead centre (Tom, 2026-12-13: "PERFECTLY centred"). A 0.083em top pad lifts Iosevka's cap middle to the cap's middle; the left pad adds the tracking back. |
| Symbols | ⌫, ⌘, ⌥ and the arrows are line drawings, not type, so the fallback fonts cannot move them. They centre by their geometry, at 0.9 px a unit, 1.4 line. |
| Words | `bksp` is ⌫ in a wide cap; `space` is an empty bar 58 by 18; `arrows` is an inverted T of 22 by 20 caps; `cmd` and `option` are ⌘ and ⌥; `ctrl`, `alt`, `shift` are words. A `+` between keys joins them and draws no cap. |
| Variants | Raised on a panel (How to play, the desk). Outline on a toy's stage (the nudge): no fill and no shadow, the line in the ink, with the bar's dark edge (Tom, 2026-12-13: "transparent backgrounds or no bg for the keycaps displaying in the nudge"). `sg-key-light` lightens the fill on a light page. |
| Gestures | Pointer and touch drawings stay in `signal.ts` (`GESTURE`). Hold is Press to release: a dot, then a line to the stop. Touch shows a ring for one finger and same-size dots for two or three; pinch arrows run along the line. |

### Stage

The toy's canvas: full first screen, 18 px radius, `overflow: hidden`, `--stage` ground, `touch-action: none` (`shared/stim.css:119-124`). A toy that cannot run shows one centred line in muted text (`.fail`).

### Intro: the Signal variety

The shipped intro (`DEFAULT_VARIETY = 'signal'`, `shared/intro.js:110`; Tom, 2026-11-09).

1. Dark blurred glass covers the page.
2. The flash is Shutter (Tom, 2026-12-14: "shutter for sure"): a white screen shuts from above and below to a band, then from the sides to the logo's box; an ink copy follows two frames behind. The box lands at size and holds, with the logo inverted inside it. No flash bumps the logo or a line as it settles (Tom, 2026-12-14). Each line then opens the same way: a white band shuts to the line's box.
3. Rest: the logo takes the toy's ink. The lines open below it: name, Flemish name with IPA, motto, motto translation, then "Best with sound" with a headphones glyph. One of nine layouts shows each day, in order, the same on every toy (`ROLL` and `dayLayout()`; flood is off for now; Tom, 2026-12-14). They are (`data-layout`: plate, bleed, foot, monument, crash, eave, counter, starboard, seal; Tom, 2026-12-14: "plate is a favourite", "archive the rest for now") with one background a load (none, wash or corner alike, steps one load in ten), with all the lines shown; each line lands in turn in the bar's first-arrival beat: its own white box, scale 1.3 for two frames, 0.95, 1.03, held at size for three frames, then the box parts from the centre (14 %, 32 %, open). S-tier toys play Signal and rotate too, in place of Punch. The rotation has no end date; a date in `ROLL_UNTIL` brings back the centred column, its old line reveal, and Punch for S tier. The layouts fall in three groups: highlight (band, bleed, split, seal, spine), off centre (plate, bleed, spine, frame, split) and centre (band, seal, bookends, crest, monument); a highlight layout also sits in one of the other two. `?introlayout=<name>` forces one layout; `highlight`, `off` or `centre` rolls within a group; `stack` is the centred column (Tom, 2026-12-14). More layouts exist by address only and never roll: the groups `trad` and `fabled` in `GROUPS` (`shared/intro.ts`) hold them.
   - **Trials by address:** `?introflash=pop|slam|shutter|strobe|slats|burst` picks the flash (Pop is the old one: the box blown up, then snapped to size); `?introtext=<flash>|base` picks the lines' flash; `?introbg=wash|floor|spot|corner|steps|none` puts the toy's ink behind the lines; `?introbare` hides the Flemish lines; `?introslow=<n>` plays n times slower. `BASE` in `shared/intro.ts` names what a page plays with no parameter: Shutter, no background.
   - **Test strip:** its look is named Signal Stim Lite, a dev-only style (Tom, 2026-12-14). A page with `?introlayout` holds the intro and shows a strip: toy arrows, menus for layout (a thumb of each), flash and background (`G`), each split into Shortlist and Archive (`KEEP`, `FX_SHORT`, `BG_SHORT` in `shared/intro.ts`), then Text, Bare, Grain, Film, Replay and Start. The menu opened last is the chosen control: `L` steps it, Shift+`L` steps back, `P` opens it.
4. The column wipes away and the glass fades.

- **Fixed point:** the logo's centre is `--origin: 36cqh` at every stage and never moves (`shared/intro.css:23`). The copy hangs below it.
- **Logo:** the toy's emblem as a one-colour luminance mask, `clamp(96px, min(30cqw, 19cqh), 168px)`, with padding of 16% (`shared/intro.css:17-19`, `:75-79`).
- **Beats** (30 fps; `CLASSIC` in `shared/intro.js:112` over `TIMING` at `:66-101`): lead 4 frames, pop 9 frames at scale 3.4, flash 16 frames, 400 ms per line with 5 frames between lines, reading time 1000 ms plus 15 ms per motto character up to 2200 ms, wipe 400 ms, fade 600 ms.
- **Failsafe:** the overlay clears itself after 10 s if the script never runs.
- The bar waits for the intro, then lands on the intro's own beat (`docs/plans/bar-v3.md`, Beats).

### Menu tile and icon

- **Tile:** a link with the icon over its label. No box. Each tile arrives through blur and grain as it scrolls into view, in stepped transitions (`index.html:128-136`).
- **Icon:** inline SVG, the toy's own object drawn from its real frames. It stays live under the pointer: a GSAP 3.13 timeline per toy (`toys.<id> = { play, rest }`).
- **Shared light:** `lit` is a radial white glint from the top left (0.38 to 0 opacity); `rim` is a white line that fades by the middle (0.62 to 0), 2 wide (`index.html:203-210`).
- **Planned toy:** the same art as an outline in `--sketch`, 2 px stroke.
- **Icon standard**: a toy has at most three icons: Current, Shaded object and Isometric block. The full standard is in `icons/AGENTS.md`; the reference page is `icons/sheet.html`.

### Series divider and switch

- **Wave divider** (Tom's pick, 2026-11-15): a wavy line in the series colour; the icon and the name sit in its gap. No counters (`index.html:190-193`).
- **Series icon:** a shot in a Hex ring, `clamp(46px, 7vw, 58px)`: a small Dutch-angle picture with its subject whole and centred. It draws the idea of the series, not a toy.
- **Series switch:** a small wave and the word "Series" in slab caps, muted; `--fg` when on (`index.html:185-188`).

### Vignette

The writing under a toy: a short heading, two plain paragraphs, a small figure (420 px at most) with a caption (`shared/stim.css:132-144`). A hairline sits above it. Hidden on every page today (`shared/stim.css:114`).

## Do's and Don'ts

### Do:
- **Do** keep every surface dark, and write every colour in OKLCH.
- **Do** take colour from the toy's `accent`, the series `color` or the wordmark's letters. Keep shell chrome neutral or white.
- **Do** set bar control text in Iosevka Term Slab caps (800, 14 px, 0.06em) and writing in B612.
- **Do** leave controls unboxed: words and icons stand on the stage with a dark edge. Reading text, the logo and the toy name share the stage-text halo (The Stage Text Edge Rule).
- **Do** show a held pick in the toy's ink (`--acc-fill`, `--acc-on`). The white flash box is the hover and press beat only.
- **Do** build every control from the real `sg-` parts in `shared/signal.css`, inside `.sg-ui`. Never hand-copy them.
- **Do** build a toy page on Signal Stim: one `bar` spec to `initPage`. Bar v2 is gone (2026-11-30).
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

Recorded as found. Nothing here is fixed.

| # | Finding | Where |
|---|---|---|
| 1 | Resolved: `AGENTS.md` no longer names skeleton v1. Every toy page passes a `bar` spec; the v1 header went on 2026-11-30. | `AGENTS.md` Layout; `*/index.html` |
| 2 | One control language is live: the Signal Stim bar. Bar v2's square slab chips and the v1 round B612 pills are gone (2026-11-30). | `shared/signal.css` |
| 3 | The menu does not link `stim.css`. It has its own token block with other values: `--fg` 0.95 (shell 0.94), `--muted` 0.6 (shell 0.64), body 16 px / 1.3 (shell 14 px / 1.35). It has no `--surface`, `--line` or `--stage`. | `index.html:13-28` |
| 4 | No type scale outside stage text. Stage text has Text roles (`shared/type.css`, 2026-12-06); no toy uses them yet. Other sizes are literals: 9, 9.5, 10, 11, 12, 13, 14, 15, 16 and 22 px, plus clamps. 315 rules ask B612 for 500, 600 or 800; it ships 400 and 700. | both stylesheets; `shared/type.css` |
| 5 | No spacing scale and no radius tokens. Radii in use: 2, 4, 5, 6, 10, 12, 14, 16, 18 and 999 px. | both stylesheets |
| 6 | Resolved (`stimming-knup`): removed `:focus, :focus-visible { outline: none !important; }` from `shared/stim.css` and `index.html`; `:focus-visible` now renders a 2 px `--focus` ring globally while Signal Stim controls keep their ink bar (`outline: none`). | `shared/stim.css`; `index.html`; `shared/signal.css` |
| 7 | Resolved (`stimming-knup`): global `:focus-visible` rule no longer overrides `--focus` outlines. | `index.html` |
| 8 | `--pick` and `--surface` are defined, and the shell uses neither. Only Fidget parts, lab pages and Viaduct read them. | `shared/stim.css:15`, `:20` |
| 9 | Resolved (`stimming-im51`): B612 is the heading font; the wordmark uses Iosevka Term Slab. The last Clock heading-trial override is removed; `stim.css` and `tube.js` were already clear. | `shared/menu/clock.css`; `shared/stim.css`; `shared/menu/tube.js` |
| 10 | The wordmark asks for weights 400 to 900 per letter. Iosevka Term Slab loads at 400, 500, 700 and 800, so 600 and 900 take the nearest. | `shared/stim.js:46-50` |
| 11 | Resolved on 2026-12-02 (`stimming-as4a`): all B612 and Iosevka Term Slab `@font-face` rules live in `shared/fonts/fonts.css`, `--sans` and `--slab` live on `:root` in `shared/stim.css`, and the `"Iosevka Term Slab Nerd Font"` + `local()` split is removed. | `shared/fonts/fonts.css`; `shared/stim.css`; `shared/intro.css`; `index.html` |
| 12 | Literal colours stand in for tokens: `#fff` for the flash, `--intro-bg` repeats `--bg`, each page repeats `oklch(0.16 0.012 275)` in a `<style>` tag, `.fail` repeats `--muted`, and the bar glass and the phone block backing are literals. | `shared/intro.css:11`; `shared/stim.css:128`, `:162`, `:186` |
| 13 | Some menu icon gradients are hex, not OKLCH. | `index.html:212-217` |
| 14 | `--stage` sits at hue 270; the other neutrals sit at 275. | `shared/stim.css:21` |
| 15 | The shipped Signal variety sets the subtitle lift to 0 and stacks the subtitles under the translation. The code is the rule. | `shared/intro.js:92-93`, `:126-127` |
| 16 | The content zone and the display name are styled but hidden. The zone holds fixed short sections: idea, making-of, changes, credits. | `shared/stim.css:114` |
| 17 | Resolved: the v1 (i) button went with the v1 bar on 2026-11-30. | none |
| 18 | Dormant menu CSS: the series badge and Constellation rules stay while `SERIES_ON` is off. One 560 px media rule repeats the base size. | `index.html:122`, `:149-175` |
| 19 | Proposals, not final: the toy accents (first set, 2026-11-09), eight of the twelve series shots, five Flemish series names. | `toys.json`; `shared/series/shots.js`; `series.json` |
| 20 | The contrast of small control text was not measured: 9 px tags and 9.5 px section labels at 0.75 opacity. Signal Stim asks for 4.5:1. Measured 2026-11-16 on the default stage: sheet section labels about 3.8:1 and action keycaps (0.6 opacity) about 2.8:1, both under the rule. Chip text is 5.9:1; the Lab tag is 5.4:1. | `shared/stim.css:392`, `:432`, `:453` |
| 21 | The Creative North Star has no name. The playbook asks the owner for it; Tom has not set one. Colours keep the code's token names. | this file |
| 22 | Prism and Canal at dusk still draw their own hard shadows from `--hard` and `--lift`; each moves in its own chat. The stage corner logo and name were removed with Bar v2 (`stimming-9x7u`, scrapping `stimming-jmnh`); Signal Stim's way-back (`.sg-home`) carries its own dark stroke casing. | `AGENTS.md`; `docs/plans/bar-v3.md`; `shared/signal.css` |
| 23 | The tonal ramps in `.impeccable/design.json` are made for the panel. They are not project tokens. | `.impeccable/design.json` |

### Rulings

Tom's rulings on the rows above, by date. A row with no ruling is still open.

| Date | Ruling | Rows |
|---|---|---|
| 2026-11-16 | Tom: "we're completely redoing the style and ux of the bars". | 1, 2, 6, 7, 17, 20, 22 |
| 2026-11-16 | Tom's ingredients for the bar redo, picked in a dialog: one bar (the Dock probe), no boxes (the Bare probe), built from the intro's flash beats, and controls that leave while you touch the stage and then return. Tuck and Askew are not picked. | 2, 22 |
| 2026-11-16 | Tom on Signal Stim (one bar, no boxes, the intro's flash beats, leave then return): "i like signal a lot -- needs some iterations". Signal is the base of the bar redo. | 2, 22 |
| 2026-11-16 | Tom's picks for Signal round 2, in a dialog: iterate the type and weight, the sheets, the motion beats and the toy's ink; the sheets keep the soft glass. Then: "we'll keep bare too". Bare stays beside Signal. | 2, 22 |
| 2026-11-16 | Tom on Signal round 2: the layout is "great"; the flash reveals and the transitions into sheets are "perfect"; the button and control interactions get a redo with the skills. He asks for colour variations and accents, toys with diverse menus (Cauldron, Train ride), and no automatic fade: the bar leaves only after 8 s of inactivity. | 2, 6, 20, 22 |
| 2026-11-17 | Tom's colour pick for Signal: Accent Toy, Ink Marks. The toy's own accent inks the icons, the slider fill and a held pick. Words stay white, and the flash stays white. | 2 |
| 2026-11-17 | Tom asks for real hover interactions, a contrast check, and work on the info and keycap menus; and for a bean that vets every toy's controls and standardizes them where relevant (the epic "Vet every toy's controls"). | 2, 6, 20 |
| 2026-11-17 | Tom's hover pick for Signal: the White box. The white flash box closes in from the sides when you point at a control. | 2 |
| 2026-11-17 | Tom's pick for Signal's top left, in a dialog: the toy's own mark (its emblem in its ink, then its name), which shows the way back to Stimming when you point at it. It always stays; it does not leave with the bar. | 2 |
| 2026-11-17 | Tom replaces that pick: "i want our glyph as a monogram in the top left corner instead". When you point at it, the Stimming logo plays and the return chevron shows. Built as the wordmark's S; it always stays. | 2 |
| 2026-11-17 | Tom makes it exact: "the toy icon i mean". The monogram is the toy's own emblem in its ink. And: "the key caps only show with the info thing -- and they are gentle". Signal has no key strip; keycaps show only in the How to play sheet, as hairline boxes. | 2 |
| 2026-11-17 | Tom: "white square fill monogram like intro". The monogram top left is a white square with the toy's emblem cut out dark, the intro's flash box at rest. Tom also asks for ten toys to take the new bar first, with a redo of their controls in the same pass (proposal in epic `stimming-a5rs`). | 2 |
| 2026-11-17 | Tom confirms the ten: Cauldron, Train ride, Railgun, Galaxy, Window seat, Fire, Googly eyes, Prism, Bubbles, Frietkot. He also asks for a larger icon in the monogram; it fills 90% of the square. | 2 |
| 2026-11-17 | Tom says yes to the shell port, and: "we will pull out bar v2 when we have signed off barv3 per toy". Signal is Signal Stim (`docs/plans/bar-v3.md`); a toy opts in, and Bar v2 stays until every toy is signed off. Cauldron is the first toy on it. | 1, 2 |
| 2026-11-17 | Tom asks for an STE100-inspired rewrite of all copy, with "ultimate clarity and consistency -- esp with the controls", and for a redo of the mouse and keycap icons. Cauldron is first: its labels, help and other copy are rewritten; Tom sets two labels himself: "Ingredients for T -- Throw Out for C". How to play draws each input. | 2 |
| 2026-11-17 | Tom on Train ride: "make it swiss red and white this one". Its accent is `oklch(0.52 0.21 29)`; its picks are white on red. | 19 |
| 2026-11-17 | Tom on Railgun's copy: "Yes, apply". Time of day; Aim: Auto, Manual; Shot: Single, Salvo; Medium; one instruction per help row. Reset stays on the bar: the toy shows it only after a kill, and Signal Stim now follows that. | 19 |
| 2026-11-17 | Tom on Galaxy's copy: "Yes, apply". Objects for the list; Black hole for Supermassive; Speed for Gravity; nine help rows, one instruction each. | 19 |
| 2026-11-17 | Tom on Window seat's copy: "Yes, apply". Wing light; Clouds: Clear, Broken, Overcast; Towns: Few, Some, Many; Seat in whole words; Settings in three groups (Outside, Cabin, Sights); fourteen help rows. | 19 |
| 2026-11-17 | Tom on Fire's copy: "Yes, apply". Size for Intensity; Fuel for Base; Reset moves from the bar into Settings; ten help rows; add salt, not flick. | 19 |
| 2026-11-17 | Tom on Googly eyes' copy: "Yes, apply". Shuffle, Shake and Blink stay; eleven help rows; a circle drawing for the dizzy gesture. | 19 |
| 2026-11-17 | Tom on Prism: "Yes, sheet + copy". The Pieces palette is a Signal Stim sheet: no box, the soft glass, tap or drag. Fifteen help rows. | 19 |
| 2026-11-17 | Tom on Bubble wand's copy: "Go". Pop all for Clear; five help rows; a drawing for a pointer move. | 19 |
| 2026-11-17 | Tom on Frietkot: "Yes, both". Weather goes on the bar as the toy's list (Changing, Dry, Drizzle, Rain, Fog); Neon colour; Settings in two groups (Place, Lens); two help rows. | 19 |
| 2026-11-17 | Tom: "SIGNAL IS THE NEW DEFAULT AND WILL NOT BE A SWITCH -- afer we're done we're pulling out ALL legacy bars". Signal Stim is the one bar; no toy sets a flag; Bar v2 and the Classic pages' bar go when the rollout is done. | 19 |
| 2026-11-28 | Tom says yes to one shared tray in the Signal language, lifted from Star Chart's star tray. The four toy trays move to it one at a time, each after his look. | 2 |
| 2026-11-29 | Tom on the Annex tab's full-screen controls as a Signal Stim at the top: "Keep it". Lab controls take Signal Stim's voice (the Lab Voice Rule). | |
| 2026-11-29 | Tom: the annex lab must mix transition and title. Every title works under every transition. | |
| 2026-11-29 | Tom keeps Switch off, Flash wave, Intro, again and Cut-out on the Annex tab. Monogram: "Too plain". | |
| 2026-11-29 | Tom on the way into the annex: "bookend for now 1". On a page with an annex the monogram opens the bar and About closes it; other toys keep the monogram top left. Spec: `docs/plans/bar-v3.md`, About. | 2 |
| 2026-11-29 | Tom on the bar's separators: "d · Diamond". A dot parts each toy control; a diamond in the toy's ink parts the system group; a slash parts the ends. Pilot: Pin art. Spec: `docs/plans/bar-v3.md`, Separators. | 2 |
| 2026-11-29 | Tom replaces the diamond: "/ and a // for the main controls". The main controls become hairline keycaps; About becomes an `i` keycap, in the order i, ?, Settings, Sound. How to play flows into columns. The monogram keeps its size when pointed. Pilot: Pin art. Spec: `docs/plans/bar-v3.md`, The refined bar. | 2 |
| 2026-11-29 | Tom: "Go for all toys -- 4 by 4". The refined bar reaches all 150 bar toys and becomes the bar itself. | 2 |
| 2026-11-29 | Tom picks the way back: a notch cut into the stage's top edge, with ears ("keep wit ears"). The monogram leaves the toy page. New key order: Settings, Sound, i, ?. | 2 |
| 2026-11-29 | Tom: "a project wide block for mobile screen devices on all toys -- saying that mobile optimizations are under way and are expected for Stimming 1.3". A phone (touch, short side under 600 px) gets a block from `initPage` in `shared/stim.js`; `?phone` shows it anywhere. | |
| 2026-11-30 | Tom: "strip out any old bar v2 code", "bar v3 will just integrate whatever came from bar v2 and become Signal Stim", "we will sunset and take off any of the classic variations -- ALL of them". Signal Stim keeps the state in its own core (`shared/signal-core.js`); Bar v2 and every Classic page are gone. | 2 |
| 2026-11-30 | Tom: "instead of i we'd want a book icon", laid out apart from the rest. About is a book in a keycap filled with the toy's ink, alone at the bar's end after a slash. | |
| 2026-11-30 | Tom: the notch looks out of place; "no more notch", a gentle diamond floats at the top, and pointing plays the Signal Stim flash with the Stimmings logo. All UI runs at 30 fps. Then: forty glyphs picked at random; the negative wave plays out, a flash, and the copy turns to MAIN MENU, staggered and kinetic. | |
| 2026-11-30 | Tom: Bar v3's style is renamed "Signal Stim" across the project. The rename covers names in the docs and code comments; file names (`shared/signal.*`) and `sg-` classes stay. Old reviews and plans keep the old name as history. | |
| 2026-11-30 | Tom: no outlines on the bar's buttons; "if anything, the diamond will make a return". The main controls are bare glyphs, About sits on a filled diamond, and the flash fills a diamond. The annex fleuron matches the way back's glyph. MUSINGS walks to the annex at the About key's pace. | |
| 2026-12-02 | Tom: "from now on page 2 of help is all caps (keycap labels)" and approves typography unification (`stimming-as4a`): one `shared/fonts/fonts.css` sheet for B612 and Iosevka Term Slab, canonical `--sans` and `--slab` tokens on `:root`, no global heading `!important` override, B612 weights snapped to 400 and 700, and three tracking stops (`0.06em`, `0.14em`, `-0.02em`). | 11 |
| 2026-12-06 | Tom: "Split by role" for text edges on the stage, after the Star Chart card read like a game UI ("drop shadow on the isoevka in star facts and thin black outline for the body font"). Iosevka control and label caps take the stroke; B612 reading text takes the halo (The Stage Text Edge Rule). | |
| 2026-12-06 | Tom: "no black outlines for any of this text -- black outlines is ONLY for the signal bar and main menu bar". Star Chart's card and article lose the name's stroke and wear the halo; the card and article share one type set, the name in B612 700 caps. | |
| 2026-12-06 | Tom: "we need reusable font and text components EVERYWHERE". Ten Text roles go to `shared/type.css` (`stimming-bard`). The label is B612 400 with a capital first letter (Tom: "B612, first cap"). Later that day Tom moves labels to Iosevka Term Slab and reading text to B612 at 15 px; heads stay Slab 800 caps. | 4 |
| 2026-12-13 | Tom: "reset needs to globally be called 'arrow icon RESET'", "tray menus should get chevrons indicating they're openable". The bar draws the arrow before every Reset and a chevron on every action with a tray. | |

Effect of the 2026-11-16 ruling (Claude's reading; Tom has not confirmed it):
- The redo is Signal Stim, the one bar since 2026-11-30.
- Rows 6, 17 and 20 became its requirements: a keyboard focus mark, 44 px controls (46 px on touch), 4.5:1 text.
- Signal Stim's sizes live on `.sg-ui` in `shared/signal.css`; the old chip values are not tokens.

### Tray (Signal Stim)

One ribbon of tiles, group by group, on a band of soft glass. Star Chart's star tray is the reference. Code: `shared/signal-tray.js`, `shared/signal-tray.css`. Full contract: `docs/plans/bar-v3.md`, Tray.

- **Glass:** only a band 70 px above the ribbon; its top 70 px fade in. The stage stays in view.
- **Place:** bottom `calc(var(--pad) + var(--barh) + 14px)`, centred, 980 px wide at most.
- **Tile:** a preview slot (an SVG glyph, a webp flipbook or a canvas swatch) over the name in Iosevka caps. Group names in B612 caps.
- **Slots** (Tom, 2026-12-07): two fixed sizes, main and child, every slot of a kind the same width. Three fixed steps: main 112, 96, 80 px wide (wells 96, 84, 68); child 84, 76, 64 px (wells 68, 60, 52); at over 1100 px, 641 to 1100 px, and 640 px or less. The preview keeps its relative size inside the well. The name stays on one line; a long name ends in an ellipsis, and the heading shows it whole.
- **Picked:** the name is a full-width tab at the frame's foot, on `--acc-fill`, text `--acc-on` (Tom, 2026-11-28). Never a literal colour.
- **Hover:** the white flash box opens outward from the centre in 3 frames, holds 2, then lets go to a hairline border that stays while the pointer rests. It sits behind the preview and the name, with no difference blend, so a colour preview never turns negative; the name takes dark ink for the flash beat (Tom, 2026-12-07). Reduced motion: the border at once. **Focus:** an ink bar at the name's foot, never a ring.
- **Groups, ends:** a wider gap parts the groups. Page arrows and edge fades show only where more lies.
- **Motion:** one spring for the wheel, a drag and its throw, touch, keys and arrows. Every move settles on a tile.
- **Keys:** caught at the window while open. **Beats:** the flash beat, as a sheet: the white box lands from the tray's foot in 5 frames and folds away in 2; a pick flashes its tile first (Tom, 2026-12-07). Stepped at 30 fps from JS, never a CSS keyframe. Every tray gets it from the shared tray: no toy sets it.
- **Bar v5 (Tom, 2026-12-14):** tile steps, arrow place, padding and the name line key on the stage (`@container stim`), not the window. Every highlight inside a tray is white with ink text: the picked tile's name bar (16 px, 16 px line) and the shown group door. The toy's ink stays on the bar. A tray is at least as tall as the tallest tray opened in the visit; on a stage under 720 px it has no minimum.
- **Group doors (Tom, 2026-12-14):** a tray whose ribbon overflows its band, with two or more named groups, shows a row of group doors over the ribbon; one group shows at a time. It opens on the group of the current pick. A group with no name (an Off tile) is no door: it is pinned first and always shows.
- **Neighbour wipe:** a move to a door on the right opens the flash from the left edge (`linear-gradient(90deg, transparent calc(var(--sg-split) * 2), #fff 0)`); a move left mirrors it. A change of group door runs the same box once.
- **Children:** a row of pips under the parent's name, one per child; pressing it opens the children inline, with the same flash beat.
