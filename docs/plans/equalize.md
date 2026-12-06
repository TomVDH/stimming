# Equalize, then finish the bench, the controls and the toy order

Status: proposed (2026-12-06) · Bean: `stimming-cw1a` (epic `stimming-51dy`)

Five band sessions run at the same time. Each one waits on Tom for something different, so it is hard to see the whole picture. This plan has four phases. Each phase ends at one clear "done" line. A phase starts only when the phase before it is done.

```mermaid
flowchart LR
  P0["0 · Equalize<br/>one sitting"] --> P1["1 · Finish the toy bench<br/>band 4"]
  P1 --> P2["2 · Finish the controls<br/>band 1"]
  P2 --> P3["3 · Toys in order<br/>Tom on the bench"]
```

Phases 1 and 2 can run at the same time when Tom wants. They do not touch the same files.

## Where we are (2026-12-06)

| | Count |
|---|---|
| Toys in `toys.json` | 172 |
| On the main shelf (with a number) | 89 |
| Signed off by Tom (`data-done`) | 14 |
| With a tier (S 20, A 15, B 9, C 12) | 56 |
| With no tier | 116 |
| Toy bench plan steps done | 4 of 15 |
| Controls epic `a5rs` children done | 50 of 55 |
| Beans in progress, all bands | about 30 |

## Phase 0 · Equalize

Goal: a clean floor. All work is committed, every in-progress bean is real, and all of Tom's open answers are on one sheet.

| # | Step | Who |
|---|---|---|
| 0.1 | **Loose changes.** A revert of the menu's two-dial curation (`stimming-1nhe`) is half staged and was never committed. Tom picks one: finish the revert, or drop it and keep the two dials. | Tom picks, Claude does it |
| 0.2 | **Stray bean files.** `g1jb` (scrapped) and `my9q` (completed) are on disk and not committed. Commit them as they are. | Claude |
| 0.3 | **Freeze.** Each band finishes the step it is on, commits it and stops. No new beans, bands or toys until phase 0 is done. | Each band |
| 0.4 | **Sort the in-progress beans.** Each band puts each of its in-progress beans in one of three bins: *finish now*, *park* (back to todo) or *scrap*. Each band ends with no more than 2 in progress. | Each band, report to Tom |
| 0.5 | **One answer sheet.** All of Tom's open questions go into one table below. Tom answers it in one sitting. | Claude collects, Tom answers |

Bands 3 (Naming) and 5 (Icons) stay closed until phase 2 is done. Bands 2 and 6 do only work that needs no ask: invisible fixes, tests and docs.

**Done when:** `git status` is clean except work in progress, each band has 2 or fewer beans in progress, and the answer sheet is answered.

### Tom's answer sheet

| # | Band | Question | Options |
|---|---|---|---|
| 1 | 0 | The half-done menu revert (`1nhe`) | Finish the revert / Keep the two dials |
| 2 | 4 | A. Which labs are the toy bench? | Desk, fxlab, introlab, glasslab, serieslab, menulab / other |
| 3 | 4 | B. introlab | Fold into the desk's Intro tab / Keep as its own lab |
| 4 | 4 | C. Retire these pages: inventorylab, annexlab, menulab's `signal.html`, serieslab's 4 rejected pages | Yes, all / Name the ones to keep |
| 5 | 4 | D. Home for the bench styles | `accesslab/desk.css` / `shared/` (needs its own bean) |
| 6 | 4 | Desk bar buttons bigger on touch (`y2i8`) | Yes / No |
| 7 | 1 | Which toys get the flash warning screen (`q5bo`)? | All 29 now / Only the 9 strobe toys |
| 8 | 1 | Move the warning screen bean (`q5bo`) from Controls to band 4 | Yes / No |
| 9 | 1 | Which toys are next for the controls pass (`lvkh`)? | Toys with an empty bar / Toys that restyle the bar |
| 10 | 2 | First FX lab test card (`ulkz`) | Fire / other |
| 11 | 6 | The shortlist of 50 toy ideas | Cut and order now / Later |
| 12 | 7 | The kitchen sink page, `accesslab/signal.html` | Looks right, go on / Change this |

## Phase 1 · Finish the toy bench (band 4)

Plan: `docs/plans/toybench.md`. Steps 1 to 4 are done. Steps 5 to 15 remain. Each one is one visible change, and Tom looks at it before the next one starts.

| Steps | What Tom sees |
|---|---|
| 5 | One corner radius on every stage frame |
| 6 | One Export all, and Undo after a delete |
| 7 | `?` opens one sheet with all the keys |
| 8 | The Intro knobs open under the header |
| 9 | More lists the other labs |
| 10 to 13 | fxlab, glasslab, introlab, serieslab and menulab get the same header and layout |
| 14 | The retired pages are gone |
| 15 | Docs only |

Band 7's kitchen sink (`accesslab/signal.html`) is part of the bench. It follows the same kit and closes with the bench.

**Done when:** all 15 steps are done, every bench lab uses the one kit, each page passes at 1280 x 800, 375 x 812 and 812 x 375, and Tom says the bench is done.

## Phase 2 · Finish the controls (band 1)

Epic `stimming-a5rs` has 50 children done and 5 open.

| Bean | What is left |
|---|---|
| `hc7k` help rows | Tom reads the new How to play rows. Salmon run's stage line promises a ripple on touch that no code makes: fix the line or the code. |
| `lvkh` next toys | Tom picks the next group (answer sheet, #9) |
| `u2in` Cauldron | Bar v3 and a redo of its controls |
| `1bwk` Train ride | Bar v3 and a redo of its controls |
| `q5bo` warning screen | Moves to band 4 if Tom says yes (answer sheet, #8) |

Then the last sweep: every toy on the 8 checks in `a5rs`, one group at a time, one commit per toy. `tools/helpcheck.mjs --strict` and the Bar v3 checks (`stimming-04og`) become the test that proves it.

**Done when:** every toy passes the 8 checks, `helpcheck --strict` exits 0, and Tom closes `a5rs`.

## Phase 3 · Get the toys in order

One toy at a time on the toy bench. Each toy climbs the same ladder:

```mermaid
flowchart LR
  L["Lab"] --> R["Reviewed<br/>verdict + tier"]
  R --> F["Fixed<br/>its beans done"]
  F --> M["Main shelf"]
  M --> D["Signed off<br/>data-done"]
  R -.->|Cut| X["Archive"]
```

| Rung | Who | What happens |
|---|---|---|
| Reviewed | Tom, on the desk | Open the toy. Give one verdict (Good, Fix small, Fix big, Cut) and a tier. Export the YAML. |
| Fixed | Claude | Each Fix in the YAML becomes a bean under `stimming-sdxy` (First true review pass). One commit per fix. |
| Main shelf | Tom | Tom moves it. The move is one commit (`docs/standards/process.md`). |
| Signed off | Tom | The toy passes QA, perf and its doc. Then Tom signs it off. |

**Rhythm:** 5 toys per sitting. Order: S tier (20), then A tier (15), then the main shelf with no tier, then the Lab.

**The Lab has 83 toys.** Before the ladder, do one fast swipe pass: *keep*, *promote* or *cut*, one word per toy. This makes the Lab smaller before the slow work starts.

**One view of the whole:** `node tools/inventory.mjs` collates the records into `docs/inventory.json`. A one-page board that shows each toy's rung is a separate bean and needs Tom's yes.

**Done when:** every main-shelf toy has a verdict and a tier, and the Lab has only toys marked *keep*.

## Expansion after this

New toys (the shortlist in `docs/toy-shortlist.md`), Naming (band 3) and Icons (band 5) start after phase 2. A new toy then goes straight onto the finished bench and the ladder.
