# loadbench/

The load bench: one page that loads each toy with cold shaders and keeps one row per toy.
It is a workbench (`noindex`), never in `_site`.
Plan: `docs/plans/fast/bench.md`.

## Files

| File | What |
|---|---|
| `index.html`, `bench.js` | The page. It starts at once and runs one toy at a time. |
| `net.js` | Fetch rules: only a 404 means no page. Retries a dropped request. No DOM. |
| `scope.js` | `loadScope`: which toys, in what order. |
| `queue.js` | Run order, one retry of a dropped load, noisy rows. No DOM. |
| `probe.js` | `probe()` loads one toy in an iframe. `reference()` times one fixed shader. |
| `reference.glsl` | Frozen copy of Meshball's fragment shader (`BALL_FS`). |

## Queries

Open `http://localhost:8000/loadbench/`. A worktree opens at `/.worktrees/<bean-id>/loadbench/` and tests its own toys.

| Query | Meaning |
|---|---|
| `only=id,id` | These toys only. An empty `only=` gives no toys. |
| `tier=S,A` | These tiers only. |
| `shelf=main` | One shelf: `main` or `slate`. |
| `mode=cold\|warm` | Cold is the default. Cold adds a new comment to each shader. |
| `cap=45000` | Longest wait for a first frame, in ms. |
| `commit=<sha>` | Goes in the run header. Pass `git rev-parse --short HEAD`. |

## Read the run

`window.__bench` has three calls. The page needs no calls while it runs.

| Call | Gives |
|---|---|
| `state()` | `{ done, error, n, total, now, ms }`. `n` counts toys with a row. `error` is null, or the text of a crash. |
| `tsv(from = 0)` | The header comment, the column line when `from` is 0, then the rows after `from`. |
| `missing()` | Toys in scope with no row yet. |

Read `state()` until `done` or `error`. An `error` means the run is not valid: do not use its rows. The first line of `tsv(0)` is `# mode=... date=... commit=... cap=... gpu=...`.

The log only grows. A toy that runs again gets a new line. Its last line stands.

## Columns

| Column | Meaning |
|---|---|
| `id`, `cold` | The toy, and 1 for a cold run. |
| `ff` | First frame, ms. Empty means the toy never marked one. |
| `libs`, `build` | The toy's `stim:libs` and `stim:build` marks, ms. |
| `linkStart`, `linkEnd` | First shader link began, and the last link finished, ms. |
| `link`, `draw`, `read`, `tex` | Time in driver calls of that kind before `ff`, ms. |
| `programs`, `srcMax`, `srcKB` | Programs linked, largest source and total source, KB. |
| `block`, `blockMax` | Main thread blocked in total, and the longest block, ms. |
| `assetEnd`, `kb`, `n`, `remote` | Last asset end, own bytes, request count, remote requests. |
| `fail` | 1 when the page shows its `.fail` line. |
| `ref` | Time of the fixed shader just before this toy, ms. Empty when WebGL2 or the link fails. |
| `noisy` | 1 when the PC was busy. See below. |

## Noisy rows

Before each toy, `reference()` compiles the same shader. On a quiet PC it takes about 1600 ms.
When the queue is empty, each standing row is checked against the lowest `ref` of the whole run.
A row over 1.5 times that goes back in the queue, two times at most.
After that its row is logged once more with `noisy` 1.
Noise only adds time. A noisy row at 3000 ms or less is still `target`.
A slower noisy row stays `noisy`: never `pass`, `slow` or a regression.
An empty `ref` never makes a row noisy.

A dropped load (no `ff`, no `libs`, 0 `programs`) runs once more. Only the second row is logged.

## Report

| Command | Does |
|---|---|
| `node tools/loadreport.mjs <run.tsv>` | Prints the scoreboard. Exits 1 for a missing toy. |
| `... --base <older.tsv>` | Also checks for regressions. Exits 1 on one, or on another `mode`. |
| `... --write` | Writes `docs/perf/SCOREBOARD.md`. Exits 1 on a busy PC (over 5% of rows noisy). |

Save a run as `docs/perf/runs/<date>-cold.tsv`. Bean ids per toy go in `docs/perf/beans.json`.
Cause, first match, for a toy over 3000 ms and not failed (a part counts over half of `ff`):
`shader` is `linkEnd - linkStart`, or `link` alone. `driver` is `draw + read`.
`cpu` is `block - (link + draw + read + tex)`. `assets` is `assetEnd`. Else `network`.
A cell that is not a number, or an empty `noisy`, cuts the row: the toy counts as missing.
A regression is over 25% and over 1000 ms, or a move from a timed row to `unmarked` or `failed`.
A noisy row in the new run is never a regression. Exit 2 means bad arguments.
With an exit 1, `--write` writes nothing.

## Rule on slots

A bench run uses the GPU and a CPU core, and other sessions work on this PC.
Ask Tom for a slot before a run of more than three toys.
When he says stop, close the page at once.

## Limit

A cold run adds a new comment to each shader.
That misses the browser's cache but not the graphics driver's own.
On Meshball's shader the driver's share was about 170 ms on top of 1600 ms (2026-12-19).
