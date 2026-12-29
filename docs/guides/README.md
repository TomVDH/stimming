# Guides: one job, one page

Status: draft, 2026-12-05. Tom reviews. Bean `stimming-klrn`.

Each guide walks one job from the first read to the push. A guide holds no new rule. Each step names the file that holds the rule.
When a guide and a standard disagree, the standard wins: fix the guide in the same commit.

| Job | Guide |
|---|---|
| Make a new toy | [new-toy.md](new-toy.md) |
| Change a toy that exists | [update-toy.md](update-toy.md) |
| Move a toy to a new base: TypeScript, a shared module, a renderer | [port-toy.md](port-toy.md) |
| Add a moon to Planetarium | [planetarium-moon.md](planetarium-moon.md) |
| Use a shared shader module or system, or add one | [shader-bench.md](shader-bench.md) |
| Give a toy weather: clouds, rain, wind and sea in step | [weather.md](weather.md) |
| Build a diorama from the shared kit | [diorama.md](diorama.md) |
| Split a monolithic TypeScript toy | [split-toy.md](split-toy.md) |
| Run Claude Code or Codex in a session that stays open | [stim.md](stim.md) |

## Every job, every time

1. Read `ADJUDANT.md`, then `AGENTS.md`. Both are short.
2. `git pull --ff-only`. Run `beans prime`. Find or create the bean before the first edit.
3. Touch only your bean's files. Other chats work in this same checkout.
4. Ask Tom before anything visible, a new library, an asset, a change in `shared/` or the menu, or a shelf move.
5. Never start a server, a browser or Playwright. Tom's dev server runs on port 8000; check in the in-app pane.
6. Commit only through `tools/commit.sh`, one logical change per commit, with the bean file. A shared file goes as hunks.
7. End with the bean checklist current. Report what is done, what is open, and what Tom must judge.

## What decides what

| Question | Answer lives in |
|---|---|
| A word means what? | `GLOSSARY.md` |
| May I do this without Tom? | `docs/standards/process.md`, Who decides |
| Which renderer and library? | `docs/standards/code.md`, Stack types and Libraries; costs in `docs/stack.md` |
| How does the bar work? | `docs/plans/bar-v3.md`; types in `shared/stim.ts` |
| How must a control look, in or out of the bar? | `DESIGN.md` (Signal Stim); the parts in `shared/signal.css` |
| What does this toy look like, and what is out? | `docs/toys/<id>.md`, Rules and Direction; `DESIGN.md` |
| What does Tom think of this toy? | `docs/inventory/<id>.json`; tier in `docs/tiers.md` |
| Which shared module is proved? | `docs/plans/ports.md`, Proved modules; `shared/AGENTS.md` |
| Which idea is next? | `docs/toy-shortlist.md`; never an idea in Cut (`docs/toy-ideas.md`) |

## Older docs

Plans in `docs/plans/` with `Status: done` record how a toy was built then. They may name Bar v2, Gabarito or Playwright. Follow the standards and these guides instead.
