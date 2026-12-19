# FAST A: load bench

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

Status: in work since 2026-12-19 (Tom: "Start Part A") · Bean: see `README.md`, Tracker

**Goal:** one page that loads every shelf toy with cold shaders, and one file that shows the score.

**Architecture:** `loadbench/` is a workbench page. It loads each toy in an iframe through `probe()` and keeps one row per toy. An agent copies the rows into `docs/perf/runs/`. `tools/loadreport.mjs` turns the runs into `docs/perf/SCOREBOARD.md` and fails on a regression. `tests/loadpath.test.mjs` guards the source, with no browser.

**Tech Stack:** plain ES modules, `node --test`, the Browser pane. No Playwright.

**Spec:** `docs/plans/fast/README.md`. Skill to invoke first: `threejs-performance`.

## Global Constraints

- Work in a worktree cut from `origin/main`: `git worktree add .worktrees/<bean-id> -b feature/<bean-id> origin/main`. The main checkout is behind and holds other sessions' edits.
- A worktree page opens at `http://localhost:8000/.worktrees/<bean-id>/loadbench/`. Run `npm run build` in the worktree first. Start no server.
- Never launch Playwright, Chrome or Edge.
- A bench run uses the GPU and a CPU core. Ask Tom for a slot before a run of more than three toys. Tom, 2026-12-19: "stop speed testing for a moment -- this is not a quiet pc -- we are doing dev actively rn". When he says stop, close the page at once.
- Commit with `tools/commit.sh --no-push -m "<Area>: what (bean-id)" -- <paths>`, then push the feature branch and open a PR.
- `loadbench/` is `noindex` and never in `_site`. The assembler already leaves it out, because it is no toy and not in `SITE_FOLDERS`.
- Times are whole milliseconds. Pass is 5000 or less, target is 3000 or less.
- Code comments: ASD-STE100, one fact per comment, twelve words or fewer. No em dashes.

## Review Focus

1. A toy that never marks its first frame: the row shows `ff` empty and the state `unmarked`, never a pass.
2. A toy with no page (`whip`, `pizza`): the scope leaves it out, so it is never a fail.
3. A hidden tab: the probe's timers still finish a load.
4. A run file cut short: the report names the missing toys and exits 1.
5. A page that shows its `.fail` line and still marks a first frame: the state is `failed`.
6. A busy PC: the row says `noisy`, and a noisy row is never called a regression or a pass.

---

### Task A1: The scope list

**Files:** Create `loadbench/scope.js` · Test `tests/loadscope.test.mjs`

**Interfaces:** Produces `loadScope(toys: Record<string, Toy>, hasPage: (id: string) => boolean): { id: string, shelf: 'main' | 'slate', tier: string | null, series: string | null }[]`

- [x] **Step 1: Write the failing test.** A fixture of six toys gives exactly these ids, in this order:

```js
const toys = {
  lab: { number: null, version: null, tier: 'S' },
  slatey: { number: null, slate: true, tier: null, series: 'odd' },
  plain: { number: 9, version: '1.5', tier: null, series: 'odd' },
  star: { number: 3, version: '1.5', tier: 'S', series: 'vistas' },
  gone: { number: 4, version: '1.5', tier: 'S', archive: true },
  nopage: { number: 5, version: '1.5', tier: 'A' },
};
const rows = loadScope(toys, id => id !== 'nopage');
assert.deepEqual(rows.map(r => r.id), ['star', 'plain', 'slatey']);
assert.deepEqual(rows[0], { id: 'star', shelf: 'main', tier: 'S', series: 'vistas' });
```

A second test reads the real `toys.json` with `existsSync` and asserts the count is over 100 and `sonder` is absent while it is in the Lab.

- [x] **Step 2:** Run `node --test tests/loadscope.test.mjs`. Expected: FAIL, module not found.
- [x] **Step 3: Implement `loadScope`.** In scope: not `archive`, has a page, and `number` with `version`, or `slate`. Order: series `vistas` first, then tier S, A, B, C, none, then main before slate, then id. Inside Vistas the same tier order holds.
- [x] **Step 4:** Run the test. Expected: PASS.
- [x] **Step 5:** Commit `Bench: the load scope (bean-id)`.

### Task A2: The bench page

**Files:** Create `loadbench/index.html`, `loadbench/bench.js`, `loadbench/AGENTS.md` · Move `docs/plans/fast/probe.js` to `loadbench/probe.js` (it is checked and works; keep its exports)

**Interfaces:**
- Consumes: `loadScope` (A1); `probe(id, { cold, cap, query, base, width, height })`, `COLUMNS`, `line(row)` (`probe.js`)
- Produces: `window.__bench = { state(), tsv(from = 0), missing() }`. `state()` returns `{ done, n, total, now, ms }`. `tsv(from)` returns the header comment, the column line when `from` is 0, and the rows after `from`.

- [x] **Step 1: Build the page.** Query: `?only=id,id`, `?tier=S,A`, `?shelf=main`, `?mode=cold|warm` (cold is the default), `?cap=45000`. It starts at once, one toy at a time. It shows one text line per finished toy and the toy that runs now. `<meta name="robots" content="noindex">`. No shared shell, no intro, no style work.
- [x] **Step 2: Set the base path.** `base` is the folder above `loadbench/`, from `new URL('../', location.href).pathname`. A worktree then tests its own toys.
- [x] **Step 3: Set the run header.** The first line of `tsv(0)` is one comment: `# mode=cold date=<ISO day> commit=<?commit= value> cap=45000 gpu=<WEBGL_debug_renderer_info string to the end of the line>`. The agent passes `commit` (`git rev-parse --short HEAD`) in the query.
- [x] **Step 4: Retry a dropped load once.** The dev server sometimes drops a request, and the toy's modules never run. Flare stack and Motorway did this on 2026-12-19. A row with no `ff`, no `libs` and 0 `programs` runs one more time. The second row stands.
- [x] **Step 5: Check four toys in the Browser pane.** Open `loadbench/?only=fidget,glass,lava,whip`. Read `__bench.state()` until `done`. Expected: three rows; `whip` is not in scope; `fidget` `ff` is under 1500; `lava` has `linkEnd` within 1000 of `ff`. Lava's check moved to A6 (no speed test today; the A2 check ran on fidget, glass and whip).
- [x] **Step 6: Make it honest on a busy PC.** Other sessions build and test on this PC all day. Before each toy, the page times one fixed shader: `reference(): Promise<number>` in `probe.js`. The shader is a frozen copy of Meshball's fragment shader in `loadbench/reference.glsl`, with a new comment each time. It compiled in 1574 to 1629 ms in four runs on 2026-12-19. The time goes in a new column, `ref`. A toy whose `ref` is over 1.5 times the lowest `ref` of the run goes to the back of the queue, two times at most. After that the row stays and gets `noisy` 1.
- [x] **Step 7: Write `loadbench/AGENTS.md`:** the queries, how to read `__bench`, the column meanings, what `noisy` means, and the rule on slots from Global Constraints.
- [x] **Step 8:** Commit `Bench: the load page (bean-id)`.

### Task A3: Report and regression check

**Files:** Create `tools/loadreport.mjs` · Test `tests/loadreport.test.mjs` · Writes `docs/perf/SCOREBOARD.md`

**Interfaces:** Produces
- `parseRun(text: string): { meta: Record<string, string>, rows: Map<string, Row> }`
- `stateOf(row: Row): 'target' | 'pass' | 'slow' | 'unmarked' | 'failed' | 'noisy'`
- `causeOf(row: Row): 'shader' | 'driver' | 'cpu' | 'assets' | 'network' | 'ok' | null`
- `regressions(base: Map<string, Row>, next: Map<string, Row>): { id: string, from: number, to: number | null }[]`
- CLI `node tools/loadreport.mjs <run.tsv> [--base <run.tsv>] [--write]`

- [x] **Step 1: Write the failing tests** with these rules, one assertion each:

| Input | Result |
|---|---|
| `ff` 3000 | `target` |
| `ff` 3001, `ff` 5000 | `pass` |
| `ff` 5001 | `slow` |
| `ff` empty | `unmarked` |
| `fail` 1, `ff` 900 | `failed` |
| `noisy` 1, `ff` 9000 | `noisy` |
| `noisy` 1, `ff` 2500 | `target`: noise only adds time |
| `ff` 9000, `linkStart` 500, `linkEnd` 8000 | cause `shader` (over half of `ff`) |
| `ff` 9000, `linkStart` 500, no `linkEnd`, `link` 6000 | cause `shader` (`link` alone over half) |
| `ff` 9000, `draw` + `read` 6000 | cause `driver` |
| `ff` 9000, `block` 6000, `link` + `draw` + `read` + `tex` 500 | cause `cpu` |
| `ff` 9000, `block` 6000, `tex` 5000 | not `cpu`: `block` minus driver time is 1000 |
| `ff` 9000, `assetEnd` 7000, none of the above | cause `assets` |
| base 4000, next 4900 | no regression (under 25%) |
| base 4000, next 5100 | regression |
| base 400, next 900 | no regression (under 1000 ms) |
| a scope toy with no row | exit 1, its id on stderr |
| `--write` on a run with over 5% of its rows `noisy` | exit 1, `busy PC` and the ids on stderr |

Order for `causeOf`: shader, driver, cpu, assets, network. A row in state `target` is `ok`. A row with no `ff` has no cause (null). `cpu` is `block` minus `link` + `draw` + `read` + `tex`, over half of `ff`. A regression is both over 25% and over 1000 ms, or a move from a timed row to `unmarked` or `failed`.

- [x] **Step 2:** Run `node --test tests/loadreport.test.mjs`. Expected: FAIL.
- [x] **Step 3: Implement.** `--write` writes the scoreboard: the run header, one summary table (state × main and slate counts, then percent at 5 s and percent at 3 s), then one row per toy sorted by `ff`, slowest first: toy, tier, shelf, time, state, cause, bean. The bean column reads `docs/perf/beans.json` (`{ "<toy>": "<bean-id>" }`, starts as `{}`).
- [x] **Step 4:** Run the test. Expected: PASS.
- [x] **Step 5: CPU seconds for the offline compiler.** `tools/fxc/fxc.py` prints wall time. Print `time.process_time()` beside it. CPU time stays right while other sessions work, so the shader work in `toys.md` needs no slot.
- [x] **Step 6:** Commit `Bench: the scoreboard and the regression check (bean-id)`.

### Task A4: The static guard

**Files:** Create `tests/loadpath.test.mjs`, `docs/perf/exempt.json`

**Interfaces:** Consumes `loadScope` (A1). Produces `exempt.json`: `{ "<rule>": ["<toy>", ...] }`, with the rules below as keys.

- [ ] **Step 1: Write the test.** For each toy in scope, read `<id>/index.html` and the toy's own `.js` and `.ts` files (not `dist`, `archive`, `protos`, `dev`, `stages`). Rules:

| Rule | Holds when |
|---|---|
| `mark` | The source calls `stage('first-frame')`, the alias `mark('first-frame')`, or uses `toyLoad(` |
| `importmap-head` | The importmap, if any, comes before the first `<link rel="modulepreload">` and the first module script |
| `preload-three` | A page that maps `three` has a `modulepreload` for the mapped file |
| `async-compile` | A toy that uses three calls `compileAsync`; a raw WebGL2 toy reads `COMPLETION_STATUS_KHR` or calls `linked(` |
| `fail-line` | The page has an element with class `fail` |

A toy that breaks a rule and is not in `exempt.json` fails the test. A toy that is in `exempt.json` and passes the rule also fails, with the message `remove <toy> from <rule>`. So the list only shrinks.

- [ ] **Step 2:** Run it with an empty `exempt.json`. Expected: FAIL with a list for each rule. Paste those ids into `exempt.json`.
- [ ] **Step 3:** Run it again. Expected: PASS. Then delete one id, run, see it fail, and put the id back.
- [ ] **Step 4:** Run `npm test`. Expected: PASS. Commit `Bench: the load path guard (bean-id)`.

### Task A5: First-frame marks on the unmarked toys

**Files:** Modify the toy page or `src/main.ts` of each toy on the `mark` list of `exempt.json`. Found on 2026-12-19: beer, dandelion, foil, glow, harmono, lichtenberg, marble, motorway, nvg, oilslick, plasma, snow, subway, viaduct, wafer, windfarm.

No look changes. The mark goes after the first real drawn frame, where the toy adds `canvas.on`.

- [ ] **Step 1:** For each toy, find the line that shows the canvas (`classList.add('on')`) and the `playIntro({ ready })` call.
- [ ] **Step 2:** Add `stage('libs')` as the first line after the imports, `stage('build')` before the first shader or scene work, and `stage('first-frame')` beside `classList.add('on')`. Pass `pageReady()` as `ready` when the toy passes its own cap today. Keep the cap's number.
- [ ] **Step 3:** Run the bench on the toy: `?only=<id>`. Expected: `ff` has a number. Open the toy in the pane once. Expected: the intro clears and the console is clean.
- [ ] **Step 4:** Remove the toy from the `mark` list. Run `npm test`. Expected: PASS.
- [ ] **Step 5:** Commit per toy: `<Toy>: first-frame mark (bean-id)`. One PR holds them all.

### Task A6: Baseline

**Files:** Create `docs/perf/runs/<date>-cold.tsv`, `docs/perf/runs/<date>-warm.tsv`, `docs/perf/SCOREBOARD.md`, `docs/perf/live.md`

- [ ] **Step 1:** Ask Tom for a slot of about 40 minutes: the first cold pass took near 20. Run `?mode=cold`, then `?mode=warm`. Read the rows with `__bench.tsv(n)` and write them to the two files. The page needs no calls while it runs. Keep the Browser pane visible for the whole run: a page hidden for five minutes gets slow timers. Check that `lava` has `linkEnd` within 1000 of `ff`.
- [ ] **Step 2:** Run `node tools/loadreport.mjs docs/perf/runs/<date>-cold.tsv --write`. Expected: exit 0, no missing toys.
- [ ] **Step 3: Live sample.** The bench cannot read another origin. Show the Browser pane, open these ten on `https://tomvdh.github.io/stimming/<id>/`, and read `performance.getEntriesByName('stim:first-frame')[0].startTime`: fidget, glass, galaxy, starchart, railgun, pool, fruit, frietkot, rain, fakecash. Write both numbers per toy to `docs/perf/live.md`. The difference is the network share.
- [ ] **Step 4:** Commit `Bench: the baseline run (bean-id)`. Open the PR.

**Gate A:** `npm test` passes; no noisy row in the Vistas; the scoreboard shows every scope toy with a time or a named failure; Tom has seen `docs/perf/SCOREBOARD.md`.
