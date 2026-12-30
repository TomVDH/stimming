# Stimming

Read ADJUDANT.md first. It is generated; do not edit it.

`stimming` · type: `coding` · vault: [[stimming/brief|stimming]]

Small interactive toys for the browser: one self-contained page per toy on a shared shell, built from a shared shader collection.
The collection (`shared/` and its Shader bench cards) is the main product. The series is closing: the work is to finish toys, not to add them.
Terms: `GLOSSARY.md`. Why a rule holds: `docs/decisions.md`.

## Start here

Find the job. Read its file, then only what that file names. Do not read this repo's docs from end to end.

| Job | Read |
|---|---|
| Finish, fix or change a toy | `docs/build/finish-toy.md`, `docs/toys/<id>.md` |
| Add or change a shared effect or its card | `docs/build/shader-card.md` |
| Use a shared effect in a toy | The card's Wiring tab, `docs/reference/shader-bench.md`, the module's line in `shared/AGENTS.md` |
| Weather in a toy: clouds, rain, wind, sea | `docs/build/weather.md` |
| Make a new toy or a diorama (Tom's word only) | `docs/build/new-toy.md`, `docs/build/diorama.md` |
| A planet, a moon or rings | `docs/standards/bodies.md` (draft), `docs/build/planetarium-moon.md` |
| The card, article, rail or clock of the space toys | `docs/reference/catalog-ui.md` |
| The menu | `docs/menu.md` |
| Look, UI | `DESIGN.md`; the bar: `docs/reference/bar.md` |
| These files, skills, memory | `docs/standards/agents.md` |

The standards, for the part you touch:

| Subject | File |
|---|---|
| Renderer, libraries, loading, performance, errors | `docs/standards/code.md` |
| Keys, verbs, help, Settings, Dev menu | `docs/standards/controls.md` |
| How shared effects are named and join; what a card holds | `docs/standards/shared-fx.md` |
| Who decides, beans, git, checks, sign-off | `docs/standards/process.md` |
| TypeScript, ports | `docs/standards/typescript.md` |
| Hint lines | `docs/standards/nudges.md` |
| Work for another agent | `docs/standards/delegation.md` |

Models: Dépanneur (`depanneur/`) for a finished toy; the Lens card for a card's layout, the Film card for its groups of settings.

## Hard rules

1. Commit only through `tools/commit.sh`. Never `git add -A`, `git commit -a`, or a whole shared file such as `index.html`: pass your hunks.
2. Toy chats share this checkout. Touch only your bean's files. Never revert another toy's changes.
3. A change in `shared/`, the shell or the menu needs its own bean and Tom's yes before the edit.
4. Build only what Tom asked. One toy's look may be built and then shown to him; a new library, an asset or a shelf move needs his yes first.
5. One thing at a time: one toy, one visual change. Never roll a change across all toys. Trials of UI or shared parts go on main-shelf toys, S or A tier first.
6. Only Tom moves a toy to the main shelf, and only Tom signs a toy off (`data-done`).
7. Use only the library set, at its pinned versions. Copy the importmap word for word from `docs/standards/code.md`, never from another toy.
8. Publishing is a push to `main` (GitHub Pages). Only main-shelf toys reach the site: a version and no archive mark in `toys.json`. No Lab toy, bench or builder page goes there. Never publish to the claude.ai Artifact.
9. A change that makes a doc line false fixes it in the same commit. A standard changes only from Tom's own words.
10. Sound is off at first (exceptions: `docs/standards/code.md`, Toy page). Idle pages do no per-frame work. Respect `prefers-reduced-motion`.
11. Never use brand names for toys (exceptions: Domino Day, Strandbeest, and Zena for now).
12. Every effect is a shared module. Never write a copy in a toy. WebGPU first, WebGL2 as the fallback.
13. A first visit takes 5 s at most, 20 s for a big scene, and never freezes the page (`docs/standards/code.md`, Loading).
14. No new toys. Never start, build or propose a toy that has no folder. The idea lists are not a work queue. A diorama is planned in beans with Tom (`stimming-1j4f`) and built only on his word.

## Layout

| Path | What |
|---|---|
| `<id>/` | One toy: `index.html`, `src/` |
| `toys.json`, `series.json` | The list of toys (`docs/reference/toys-json.md`), and the series |
| `shared/` | Shell, shared effects, kits, fonts. Read `shared/AGENTS.md` first |
| `shaderbench/` | The Shader bench: one card per shared effect |
| `accesslab/`, `glasslab/`, `serieslab/`, `citylab/`, `cursorlab/`, `icons/` | Workbenches, not public. Most have an `AGENTS.md` |
| `index.html`, `menu.html` | The public list, written by `tools/rawindex.mjs`; the parked menu |
| `docs/build/`, `docs/standards/`, `docs/reference/`, `docs/toys/` | Build plans, rules, facts, one doc per toy |
| `docs/plans/`, `docs/qa/`, `docs/research/` | History. Never a source of rules |
| `docs/inventory/` | Tom's verdict per toy, saved from the desk (`accesslab/`) |
| `tools/`, `tests/` | Scripts, Node tests |

## Commands

| Task | Command |
|---|---|
| Dev server | `npm ci` once, then `npm run dev`: <http://localhost:8000/> |
| Build, type check, tests | `npm run build`, `npm run check`, `npm test` |
| Commit and push | `tools/commit.sh -m "<Area>: what (bean-id)" [--hunks <patch>] -- <paths>` |
| Work items | `beans prime` |
| Run Claude Code or Codex in a lasting session | `tools/stim.ps1 <start\|attach\|list\|stop>` (guide: `docs/reference/stim.md`) |

Site: <https://tomvdh.github.io/stimming/>. Vault: [[stimming/decisions]], [[stimming/sessions]], [[stimming/_handoff]]. Credits: `CREDITS.md`.
