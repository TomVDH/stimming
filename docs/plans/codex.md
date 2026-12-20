# Codex: a small book of fun bits per toy

Status: active, parked (Tom, 2026-12-06: "park this for now"); no mock picked · Bean: `stimming-8c2z` · Icons: `stimming-e4d7`

## Ask

Tom, 2026-12-06: "these icons will serve all sorts of purposes -- some for menu, some for in ui -- but I think we want a little codex per toy here that can benefit from them -- e.g. for popular names, did you knows and all sorts of fun things -- like a glossary".

A codex is a short list of entries in the toy. Each entry is one name, fact or term, with an animated icon. Star Chart is the first toy.

## What is there now

| Part | Where | Codex use |
|---|---|---|
| Article per object | `starchart/article.js`, `articles.js` | Has `fun` (did you know) and `names` (other names) per object. Only Vega fills them today. |
| Egg text | `EGG_TEXT` in `starchart/articles.js` | Nine eggs: name, how, what, background. The codex reads it; it does not copy it. |
| Catalog kit | `shared/catalog/` (uncommitted, other sessions) | `types.ts` has `ArticleEntry`, `EggText`, `OtherName`. The codex type joins it later. |
| Icons | `icons/spike/starchart-1/*.js` | `attrs`, `markup`, `draw(svg)` with enter, move, leave. Ids are fixed per module. |
| Shared ribbon tray | `shared/signal-tray.js` | Tiles with a preview slot, groups, a heading and an `about` line. |

## Data

One file per toy. Star Chart: `starchart/codex-text.js` (plain JS). A TypeScript toy: `<id>/src/codex.ts`.

```ts
type CodexKind = 'name' | 'fact' | 'term' | 'egg';

interface CodexEntry {
  id: string;           // unique in the toy
  kind: CodexKind;      // the section it stands in
  title: string;        // the name, the term, the egg
  text: string;         // one or two short sentences
  icon?: string | null; // an icon module id, such as 'pulse'
  see?: string | null;  // an object id; a pick glides there
  wiki?: string | null; // the source, for a term
}
```

- Sections, in order: Names, Did you know, Glossary, Eggs. A section with no entries does not show.
- Eggs come from `EGG_TEXT`; did-you-knows and names also come from the article's `fun` and `names`. The codex file holds only what has no other home: glossary terms and nicknames.
- Text follows the article rules: our own words, checked against Wikipedia, ASD-STE100.
- An entry with no `icon` takes its object's icon. An object with no icon shows its tray glyph.

## Home

| Step | Where | Needs |
|---|---|---|
| 1. Star Chart builds it | `starchart/codex.js` (view), `starchart/codex-text.js` (entries) | Tom's pick of a mock |
| 2. Icons in the toy | The picked icons move from `icons/spike/` to a shared home, such as `shared/icons/starchart/`. A toy page loads only from its own folder and `shared/`. | Own bean, Tom's yes |
| 3. Mount helper | One `mountIcon`-like helper gives each mounted icon its own ids (the icon sheet's `own()`), so one icon can show twice. It loads GSAP on the first open only. | Same bean as step 2 |
| 4. Second toy | The view moves to `shared/catalog/codex.ts`; `CodexEntry` joins `types.ts`. Planetarium or Deep Field takes it. | Own bean, Tom's yes |

## Icon in an entry

- At rest the icon is still: `draw()` paints once. No frame work while the codex is shut or idle.
- Pointer over or focus on an entry runs `enter`, `move`, `leave`. On touch, the shown entry plays its icon for one cycle, then rests.
- Reduced motion: the still only.
- One icon can stand in many entries. Each mount suffixes its gradient ids.

## How it opens

A bar action, Codex, key C, after Star, Turn and Info. Escape and C close it. The toy's keys wait while it is open, as with any sheet.

### Mock A: the codex sheet

A sheet as wide as How to play (860 px). Its heading holds the four sections as segments. The entries flow into columns: the live icon at 48 px, the title in Iosevka caps, the text in B612. An entry with `see` ends in a word button, the object's name; it glides there and closes the sheet.

- Good for a glossary: many entries read at once.
- Needs a shell hook: an action that opens a sheet the toy fills (`sheet: { title, fill(el) }`). A change in `shared/`.

### Mock B: the codex ribbon

The shared ribbon tray, as the star tray. Each tile is a live icon over its title; the sections are its groups. The heading shows the entry's title, the `about` line its text. A pick on an entry with `see` glides to the object.

- The real tray, with no new part. It reads as the star tray does; the icons lead.
- Needs one tray flag: a pick that keeps the tray open (`keep: true`), so a tap on touch shows the entry and does not close it. A change in `shared/`.
- The tray's hover breathe scales the well under a live icon. Check it with Tom; a flag can turn it off.
- The `about` line is in caps today, as the bar's layer sets them. Codex text wants B612 in sentence case: one more tray flag.

Mocks: `starchart/spike-codex.html`, cut 2026-12-20; it is in git history. Real `sg-` parts and the real tray; sample entries; Star Chart's ink.

## Round 2: one icon, one term

Tom, 2026-12-06: "unsure of these -- a lot of icon repeticion -- lets explroe further".

- Each icon owns one glossary term, and no term shares it. 31 terms in five chapters: Starlight, Birth, Endings, Black holes, Near the Sun.
- Names, facts and eggs carry no icon. Each hangs off its object and wears the object's ink.
- Seven icons are not Star Chart terms: Aurora, Shield, Plume, Edge, Web, Visitor, Pillar. They suit Planetarium and Deep Field.

Mocks: `starchart/spike-codex-2.html`, cut 2026-12-20; it is in git history.

| Mock | Shape | Terms show as |
|---|---|---|
| C · Plate | No sheet: one term at a time on the stage, in the star card's language (the flash, the line wipes) | A large live icon beside the term; ‹ › and the arrow keys step |
| D · Index | A sheet: the term list down the left, grouped by chapter; the open term at the right | One live icon at a time, in the open term |
| E · Drawer | A sheet: every term's icon at once, as the tray's tiles, in chapter groups | A grid of 31 live tiles; the heading shows the pointed or picked term |

## Open for Tom

1. Which mock: A, B, C, D or E.
2. Eggs in the codex: all shown, as in the article today. A found-only list needs a record of finds in `localStorage`, which holds settings only.
3. Which icons go into in-toy UI, and their shared home.
4. The bar key: C, or none.
