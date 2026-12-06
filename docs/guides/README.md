# Guides: one job, one page

Status: draft, 2026-12-05. Tom reviews. Bean `stimming-klrn`.

Each guide walks one job from the first read to the push. A guide holds no new rule. Each step names the file that holds the rule.
When a guide and a standard disagree, the standard wins: fix the guide in the same commit.

| Job | Guide |
|---|---|
| Make a new toy | [new-toy.md](new-toy.md) |
| Change a toy that exists | [update-toy.md](update-toy.md) |
| Move a toy to a new base: TypeScript, a shared module, a renderer | [port-toy.md](port-toy.md) |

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
| What does this toy look like, and what is out? | `docs/toys/<id>.md`, Rules and Direction; `DESIGN.md` |
| What does Tom think of this toy? | `docs/inventory/<id>.json`; tier in `docs/tiers.md` |
| Which shared module is proved? | `docs/plans/ports.md`, Proved modules; `shared/AGENTS.md` |
| Which idea is next? | `docs/toy-shortlist.md`; never an idea in Cut (`docs/toy-ideas.md`) |

## Stale lines to step around

These lines in older docs are false today. Follow the column on the right. Each one needs a fix in its own commit.

| File | Says | Holds today |
|---|---|---|
| `docs/toy-dev-plan.md`, Ground rules | Gabarito; bar chips and `#setBtn`; a GSAP hook in `index.html`; Playwright QA; `python3 -m http.server` | B612 and Iosevka only; a `bar` spec to `initPage`; icon modules in `shared/menu/icons/`; in-app pane only; Tom's `npm run dev` |
| `docs/plans/README.md`, Start a build | Read the Ground rules in `docs/toy-dev-plan.md` | Read [new-toy.md](new-toy.md) |
| `docs/plans/release-ready.md`, items 7 and 14, New toys 3 | Bar v2, `tests/bar-v2.html` | Signal Stim (`bar-v3.md`); Bar v2 and its test are gone |
| `docs/plans/ports.md`, Rules | Check in headless Playwright | Check in the in-app pane (`process.md`, QA) |
| `docs/standards/code.md`, Files and names | Script under 800 lines stays inline | A new toy starts in `<id>/src/main.ts` (`typescript.md`, Scope) |
| `docs/standards/process.md`, Shelves; QA | `tools/new-toy.mjs`; `npm test` | Neither exists yet (`stimming-wrxq`, `stimming-04og`) |
