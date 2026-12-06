# Guide: make a new toy

Status: draft, 2026-12-05. Tom reviews. Bean `stimming-klrn`.
Start with [README.md](README.md), Every job, every time.

A new toy goes from an idea to an MVP in the Lab. Tom judges each step live. Only Tom moves it to the main shelf or signs it off.

## 1. Before code

1. Take the idea from `docs/toy-shortlist.md` or from Tom's words. Never take an idea from Cut in `docs/toy-ideas.md`.
2. Read the idea's row and any `docs/plans/<id>.md`. Check `toys.json` for a toy that is close.
3. Run `superpowers:brainstorming` with Tom (`docs/standards/agents.md`, Skills). The examples in a brief are not Tom's asks.
4. Pick the id: lowercase, one word, no brand name (`code.md`, Files and names; `AGENTS.md`, rule 11).
5. Pick one stack type: Sketch, Shader, Environment, Scene or Compute. Use the lightest type that draws the idea (`code.md`, Stack types).
6. List the shared modules to reuse (`shared/AGENTS.md`, Files). Small smoke, fog or steam uses Fire's smoke shading (`code.md`, Shared code).
7. Ask Tom before any downloaded model, texture, sound or font (`code.md`, Assets).

## 2. The bean and the plan

1. Create a `feature` bean: `<Name>: MVP in the Lab`. Name the stack type, the idea number and the plan path in its body.
2. Write `docs/plans/<id>.md`. Its first line after the title: `Status: active · Bean: <id>`. Number the steps; one step is one thing Tom judges.
3. Copy the steps into the bean checklist. Model: `stimming-dx20` (Flare stack) and `docs/plans/flarestack.md`.
4. A bigger toy states its size against the scale in `docs/toy-plan.md` and the file budget in `code.md` (Frame loop and performance).

## 3. The scaffold commit

One commit holds the page, the source, the entry, the toy doc and the bean. Model: commit `f4cfb214` (Flare stack scaffold).

| File | What goes in it | Rule |
|---|---|---|
| `<id>/index.html` | Head, intro div, stage with `role=application`, an `aria-label` and a `.fail` line, the about section, `<script type="module" src="./dist/main.js">` | Copy `flarestack/index.html` and change the names |
| Importmap | The block from `code.md`, word for word; a Compute toy copies `galaxy/index.html` | `AGENTS.md`, rule 7 |
| `<id>/src/main.ts` and modules | Boot, setup, loop, view, `ui/bar.ts`, `state.ts` | `typescript.md`, Layout and Modules |
| `<id>/tsconfig.json` | A copy of `fakecash/tsconfig.json` | `typescript.md`, Layout |
| `toys.json` | One entry, every field in order, null for unknowns; `number` null, `version` null; draft `nl` and `ipa` for Tom | `code.md`, `toys.json` |
| `docs/toys/<id>.md` | From `docs/toys/_template.md`; every section, "None." where empty; Attributions from the first commit | `docs/plans/toy-docs.md` |

- The bar: one `bar` spec to `initPage`. The shell builds every control. Tuning goes in `dev` rows under `?dev` (`bar-v3.md`; `shared/AGENTS.md`, Shell).
- A control outside the bar uses the real `sg-` parts (`code.md`, Toy page).
- A heavy toy reports load with `stage()` and `buildSteps(n, notes)` (`code.md`, Toy page).
- Settings persist under `stimming.<id>.<key>`.

## 4. Build, one step at a time

1. Build the steps in plan order. Show Tom each step in the in-app pane on `http://localhost:8000/<id>/`.
2. One visual change per pass. Keep what Tom approved (`process.md`, Who decides).
3. Commit after each step: `<Name>: what changed (bean-id)`. Tick the bean.
4. Hold to the page rules in `code.md`: sound muted by default and started by a gesture; the frame loop states (lively, drifting at 30 fps, asleep after 60 s, stopped when hidden); reduced motion; the pointer rules; `try`/`finally` round `step()` and `render()`; a `.fail` line on any boot failure.
5. Comments follow `.claude/rules/adjudant-code.md`.

## 5. Checks before each push

- `npm run check` gives 0 errors. `node --check` passes on any plain module.
- The console is clean at load and in play.
- In the pane: 1280 px, 375 x 812 and 812 x 375. Every control and gesture. Reduced motion. A hidden tab stops the loop. Idle sleep. Sound suspends.
- Pure logic gets a `.test.mjs` in `tests/`.
- No timing holds or debug code stay in the toy.

## 6. The Lab entry

The menu tile is a menu change: its own bean and Tom's yes (`AGENTS.md`, rule 3). Model: `stimming-w0va`.

1. The icon: one module `shared/menu/icons/<id>.js`, added to `all.js` in menu order. Rules: `icons/AGENTS.md` and `docs/menu.md`, Menu icons.
2. The tile in `index.html` keeps an empty `<svg class="art">`. Commit `index.html` as hunks.
3. The favicon (`tools/favicons.mjs`) and stills or loops launch a browser: Tom runs them.
4. Only Tom sets `tier`, the Dutch words and the motto (`code.md`; `release-ready.md`, item 9). Ask Tom for `series`, `slate` and `stage`: they change the shelf.

## 7. Done for now

- The bean checklist is current. The toy doc says what is now.
- Report: commits, what Tom must judge, what is open.
- Main shelf and sign-off are Tom's (`process.md`, Shelves and sign-off; `docs/plans/release-ready.md`).
