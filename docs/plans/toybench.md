# Toy bench: one kit, shared layouts, easier to use

Status: active (Tom's yes, 2026-12-05) · Bean: `stimming-ls6f` (band 4, epic `stimming-0cau`)

Tom, 2026-12-05: "I would like the annex band to redesign and make easier to use the entire toy bench, and have shared layouts and principles between all sub labs for the toy bench -- plan needs to be set up".

Nothing here is built. Each step is one visual change, shown to Tom live, then committed.

## What the audit found

The toy desk (`accesslab/`) and nine lab folders. Read-only audit, 2026-12-05.

| Page | State | Chrome |
|---|---|---|
| `accesslab/` toy desk | Live. Tabs: Feedback, Icon, Intro, Share; Signal and YAML open from More. Feedback is a review screen: the toy, the verdict, the tier, one note, Next toy (the draft stays on this machine) and Save drafts to files (every draft at once); the rest folds under More checks. Intro has two modes: Review plays the intro as it ships, with Good / Fix; Design holds the effect, Look, Align, Knobs and Test. | Own (`desk.css`) |
| `shaderbench/` | Live. Took in modlab. | Copies the desk header; loads `desk.css` |
| `introlab/` | Retired (Tom, 2026-12-08): it redirects to the desk's Intro tab. | n/a |
| `glasslab/` | Live. A/B rain-on-glass. | Own: 300 px aside, pill buttons |
| `serieslab/` | Live. Four of its pages are rejected directions. | Own: pill switch on top |
| `menulab/` | Archived (Tom, 2026-12-08). The page redirects to the desk. | n/a |
| `inventorylab/` | Superseded by the Feedback tab. | Own: 210 px left list |
| `annexlab/` | Parked. Its link to `?tab=annex` is dead: the Annex tab was retired on 2026-12-01. | Own: edge tab and flyout |
| `lab/`, `modlab/` | Redirects. | None |

### The main faults

1. **No shared kit.** Each lab copies the token block. There are no spacing, type or radius tokens. Radii in use: 2, 3, 4, 10, 12, 14, 18 px.
2. **Five control styles.** Button heights are 24, 30, 32, 34, 36 and 40 px. Group labels come in five type styles. The desk has a `desk.words()` helper, and no panel uses it.
3. **Four ways to pick a subject:** a popover strip (desk, fxlab), a left list (inventorylab), a `<select>` (introlab), and a pill switch (serieslab).
4. **The Feedback toolbar.** It has up to 13 controls, mixed `/`, `//` and no separators, and stray `//` marks once Save moves to the header. At 375 px it wraps to four rows.
5. **Two "Export all" actions** in two places (YAML in More, JSON in the header). Two delete flows: click twice within 4 s, or Yes / No in place.
6. **Hidden keys.** ←/→, `/`, Alt+J/K, Space, N and Esc work but appear nowhere. Alt+J/K also fire inside text fields.
7. **The phone.** The tab row hides YAML with no cue. The toy block is 380 px wide down to 500 px. The Intro knobs float over the sticky header.
8. **No path between labs.** The desk's More menu links to inventorylab but not to fxlab, introlab or glasslab.

## Principles

Every bench page follows these. They extend DESIGN.md's Lab Voice Rule; they do not replace it.

1. **One header.** `‹ subject n/N ›`, then tabs or modes, then More at the right. More holds the other labs, Export all and the keys.
2. **One toolbar row** on desktop. On a phone the row scrolls sideways under an edge fade. Rare actions go to More.
3. **The picture leads.** The stage or preview comes first, with one radius (18 px) and one size rule per layout.
4. **One control vocabulary.**
   - Choices are slab caps words with `/` between them.
   - Numbers are a knob row: label, slider, value (`78px 1fr 44px`).
   - On and off is a word that lights, never a checkbox.
   - One height (Tom, 2026-12-06): 44 px everywhere, 46 on touch. It replaces the two heights of 2026-12-05 (40 and 34 px). The desk and FX lab are at 44, buttons and text fields, from the tokens in `accesslab/desk.css` (Tom, 2026-12-07).
5. **One label style.** DESIGN.md's Signal Stim rule: B612 700, 11 px, 0.14em, caps, muted (the desk's `.hd`).
6. **One verdict.** Good / Fix (small) / Fix (big) / Cut, on every tab that judges.
7. **One save flow.**
   - Drafts save themselves.
   - One Save per subject; one Export all, in More.
   - A delete asks in place and offers Undo.
8. **It opens where you left it.** `?subject=` and `?tab=` in the address, the rest in the desk's keep.
9. **Keys are shown.** `?` opens one keys sheet. The same keys work on every lab: ←/→ next subject, `/` find, Esc close. No key fires inside a text field.
10. **Labels only.** No explanation copy (existing rule).
11. **Phone works.** Every page is checked at 375 x 812 and 812 x 375.

## Three shared layouts

```mermaid
flowchart LR
  H[One header] --> D[Desk: stage on top, folds under it]
  H --> B[Bench: picture left, knob aside right]
  H --> S[Sheet: a grid of cells]
  D --> d1[Feedback, Intro, Share]
  B --> b1[fxlab, glasslab]
  S --> s1[Icon tab, serieslab]
```

| Layout | Desktop | Phone | Used by |
|---|---|---|---|
| **Desk** | Header, one toolbar row, stage, folds | Same order, stage at full width | Feedback, Intro, Share, YAML |
| **Bench** | Header; picture left; 340 px aside right with knob rows | Picture on top, aside under it | fxlab, glasslab |
| **Sheet** | Header; one toolbar row; grid of cells | Grid of two | Icon tab, serieslab |

## The kit

`accesslab/desk.css` becomes the bench kit. fxlab already loads it, so no `shared/` edit is needed.

- Tokens: colours from `shared/stim.css` (no copies), plus new spacing, type and radius scales.
- Parts: header, picker strip, toolbar row, words, knob row, label, stage frame, fold, toast, keys sheet.
- `desk.js` gives every panel `words()`, `download()`, `keep` and the inventory read. Panels stop copying them.

## Order of work

One step, one visible change, one look from Tom. Each step gets its own task bean under `stimming-ls6f`.

| # | Step | Visible |
|---|---|---|
| 1 | Kit tokens: colours from `stim.css`; spacing, type and radius scales | No (same look) |
| 2 | Header on the phone: edge fade on the tab row (done, `stimming-gm64`); Feedback's Save, Export and Clear sit in More at 500 px and less, so the header is two rows (`stimming-u8z2`; swapped in for the toy block width, Tom, 2026-12-05) | Yes |
| 3 | Feedback toolbar: one row, one separator rule (a CSS slash between groups), Collapse all and Light UI to More; the edge fade is a kit helper, `desk.edges()` and `.edgeFade` (`stimming-jmob`) | Yes |
| 4 | One label style (`stimming-j1zp`); two button sizes, bar words 40 px and form words 34 px (Tom, 2026-12-05; `stimming-tgg6`); now one size, 44 px (Tom, 2026-12-06; `stimming-6g0x`) | Yes |
| 5 | One stage radius, `--r-stage` 18 px (Share's frame was 10 px); cells `--r-cell` 14 px. (`stimming-o1yf`) | Yes |
| 5b | Toy stages at 16:9, full width, capped at 78vh: Feedback's Desktop frame, the Intro stage and the kitchen sink stages; the kitchen sink gates keep 460 px on a phone (Tom, 2026-12-06; `stimming-1vo8`) | Yes |
| 5b | Toy viewports at 16:9 (Tom, 2026-12-06), in Feedback, Intro and the kitchen sink; Share keeps 1200:630 (`stimming-1vo8`) | Yes |
| 6 | One save flow: one Export all in More; Undo on deletes (Tom, 2026-12-08; `stimming-ao7t`) | Yes |
| 7 | Keys sheet on `?`; Alt+J/K stop inside text fields (done, `stimming-ndm7`) | Yes |
| 8 | Intro knobs open under the header, not over it (done, `stimming-el5l`) | Yes |
| 8b | One page gutter and standard spacing across the desk (Tom, 2026-12-08; `stimming-xzes`) | Yes |
| 9 | More lists the other labs; the Inventory link goes (done, `stimming-m9yi`) | Yes |
| 10 | fxlab on the kit's Bench layout; the Run row pins while the knobs scroll, and `--top-h` keeps the popovers under a wrapped header (Tom's look, 2026-12-08; `stimming-1wy7`) | Yes |
| 11 | glasslab on the Bench layout: kit tokens, the header with More, the facts line, the `.bench` grid, the kit's words, labels only (`stimming-4ojs`) | Yes |
| 12 | introlab retired: the desk's Intro tab carries the tuning (effect picker, the five knob groups, a font per line, the step strip with a stop at any beat, the simulated load); the wide font catalogue, static hold, loop, Copy table and accents sheet stay in git history (Tom, 2026-12-08: question B; `stimming-q036`) | Yes |
| 13 | serieslab gets the header; its four rejected pages go. menulab is archived and redirects to the desk, its stale `signal.html` deleted (Tom, 2026-12-08: questions A and C, and "we are not doing menu probe"; `stimming-anth`) | Yes |
| 14 | Retire what Tom names (question C): inventorylab and annexlab redirect to the desk (Tom, 2026-12-06; `stimming-fywh`) | Yes |
| 15 | Docs: `TEMPLATE.md`, `accesslab/AGENTS.md`, the AGENTS.md lab list, DESIGN.md's Lab Voice Rule (it names the deleted `panels/annex.js`), `docs/plans/annex.md` status (done, `stimming-9me5`) | No |

## Questions for Tom

- **A. Scope.** Answered (Tom, 2026-12-08): the desk, fxlab, introlab, glasslab, serieslab and menulab; menulab and introlab were retired the same day, so the bench is the desk, fxlab, glasslab and serieslab.
- **B. introlab.** Answered (Tom, 2026-12-08): fold its leftovers into the desk's Intro tab and retire it. Done the same day; see step 12 in the order of work.
- **C. Retire.** inventorylab and annexlab retired (Tom, 2026-12-06: "Yes, retire both"). Done 2026-12-08: menulab archived with its stale `signal.html` deleted, and serieslab's four rejected pages (places, systems, funk, iso) deleted.
- **D. Kit home.** `accesslab/desk.css`, as above? A home in `shared/` would need its own bean and yes.

## Checks

Pane only, on Tom's server at <http://localhost:8000/>. Each step is checked at 1280 x 800, 375 x 812 and 812 x 375. The viewport returns to desktop after. Restore only the storage keys a check changed.
