# Stimming

Read ADJUDANT.md first. It is generated; do not edit it.

`stimming` · type: `coding` · vault: [[stimming/brief|stimming]]

Small interactive desk toys for the office: one menu, and one self-contained page per toy on a shared shell.
Plain HTML and JS; toys move to TypeScript one at a time (Tom, 2026-11-16). A TypeScript toy builds from `<id>/src/`; Railgun is the first. The core shell and live menu build from sibling `.ts` sources; edit those, not generated `.js`. Terms: `GLOSSARY.md`.

## Paramount: the shader collection

Tom, 2026-12-24: "this needs to be an immensely clean and reusable collection of shaders for the creation of these type of dioramas ... We need to make this at the project level paramount."
The shared modules in `shared/` and their Shader bench cards are the project's main product. Toys and dioramas are built from them.
- Every shader, post pass, sky, water, weather, light, smoke, fire or film look is a shared module with a front, a card, its wiring and a code sample. No exception for "only this toy".
- Modules connect through signals and systems only (`docs/standards/shared-fx.md`, How modules connect). Each module stays optional.
- WebGPU first, then the WebGL2 backend.
- Every card has one layout and one set of controls (`docs/standards/shared-fx.md`, Shader bench cards and Controls). Labels and tips are short, plain and true.
- A knob's label, unit, tip and group stand in the module's front. The card and every toy's Dev sheet read them from there, so they match (Tom, 2026-12-24: "whatever is in the bench needs to propagate outward to the developer's settings").
- How to use it, with code: `docs/guides/shader-bench.md`. Each card's Wiring tab holds the code for that module.
- Shader work in a toy chat is reported to the Shader bench chat (epic `stimming-sluc`) before it starts.

## Direction: one shared effects system

Effects move out of single toys into one shared system in `shared/`, each with a Shader bench card (`shaderbench/?m=<card>`) (Tom, 2026-12-13).
- Before you build or change a shader, post pass, sky, water, weather, light, smoke, flare, grain or film look in a toy, read `docs/standards/shared-fx.md` and the Files table in `shared/AGENTS.md`, and open the matching Shader bench card.
- Use the shared effect when it exists. Extend it when it falls short, with its own bean and Tom's yes (rule 3).
- A toy's own version of a shared effect is a copy: debt to remove, never a pattern to repeat. Never write a new copy.
- A new effect that two toys could use is proposed as a shared effect, with a card, not built inside one toy.
- A toy that uses a shared module may use everything the module offers. Per-toy overrides (settings, presets, toggles) are fine when they do not fundamentally alter the module (Tom, 2026-12-13).
- An extension is built in the module, at module level, for that toy: never by the toy. The toy only calls it.
- Every shared module a toy uses shows its parameters in the toy's Dev sheet (`?dev`), one group per module from `shared/devrows.js` (Tom, 2026-12-13: "ALL SHARED MODULES THAT COME INTO A TOY WILL HAVE THEIR PARAMETERS EXPOSED IN THE DEV MODE"). Tom tunes per-toy values there and copies or exports them as JSON; they persist in one central per-toy presets table that the module reads. Film (`stimming-dagk`) builds the pattern first.

## Hard rules

1. Commit only through `tools/commit.sh`. Never `git add -A`, `git commit -a`, or a whole shared file such as `index.html`: pass your hunks.
2. Toy chats share this checkout. Touch only your bean's files. Never revert another toy's changes.
3. A change in `shared/` or the menu needs its own bean and Tom's yes before the edit.
4. Ask Tom before anything visible, a new library or a shelf move. Build only what he asked.
5. One thing at a time: one toy, one visual change. Never roll a change across all toys.
6. New toys start in the Lab. Only Tom moves a toy to the main shelf, and only Tom signs a toy off (`data-done`).
7. Use only the library set, at its pinned versions. Copy the importmap word for word from `docs/standards/code.md`.
8. Publishing is a push to `main` (GitHub Pages; the workflow runs `npm run build` first). The claude.ai Artifact is retired: never publish to it.
9. A change that makes a doc line false fixes it in the same commit. A standard changes only from Tom's own words.
10. Sound is muted by default (Star Chart plays by default: Tom, 2026-11-25; Prism plays by default, very quietly: Tom, 2026-12-13; Sonder plays by default, quietly, from the intro on: Tom, 2026-12-15). Idle pages do no per-frame work. Respect `prefers-reduced-motion`.
11. Never use brand names for toys (exceptions: Domino Day, Strandbeest, and Zena for now).
12. Toy size budget (Tom, 2026-11-27): stay under 2.5 MB recommended, 5 MB comfortable max, and up to 7.5 to 10 MB for S-tier or statement pieces.
13. Trials of UI, controls, shared effects and settings go on main-shelf toys only (`version` set, not archived), S or A tier first (Tom, 2026-12-13). Never pick a Lab, concept or archived toy as the test toy unless Tom names it.
14. No new toys (Tom, 2026-12-24: "I want to put a COMPLETE stop to new toy generation ... Project wide. Stimmings is coming to a close."). Never start, build or propose a build of a toy that has no folder, the unbuilt Slate toys included. The idea lists stay as they are; they are not a work queue. A diorama or spectacle vista is planned in beans only (`stimming-1j4f`) and is built only after extensive planning and deliberation with Tom, on his word.

## Read before work

| Work on | Read |
|---|---|
| Any code | `docs/standards/code.md` |
| Any page with a renderer or a shader | `docs/standards/code.md`, Windows loads: compile before the first draw, never build a shader twice |
| Any effect, shader or post pass | `docs/standards/shared-fx.md`, `docs/guides/shader-bench.md`, `shared/AGENTS.md` (Files) and its `shaderbench/` card |
| Make, change or port a toy, step by step | `docs/guides/` (draft) |
| Weather in a toy: clouds, rain, wind, sea | `docs/guides/weather.md` |
| A planet, a moon or rings in a toy | `docs/standards/bodies.md` (draft), `docs/reference/bodies.md` |
| The card, article, rail, clock, tray or bar of Star Chart, Planetarium or Deep Field | `docs/reference/catalog-ui.md` |
| A TypeScript port or toy | `docs/standards/typescript.md` |
| Beans, git, QA, sign-off | `docs/standards/process.md` |
| Instruction files, skills, memory | `docs/standards/agents.md` |
| Handing work to Kimi or Gemini | `docs/standards/delegation.md` |
| A toy's nudges (`toys.json` `nudge`) | `docs/standards/nudges.md` |
| A toy | `docs/toys/<id>.md` (when it exists) |
| The menu (`menu.html`, `shared/menu/`) and the raw index | `docs/menu.md` |
| `shared/`, `icons/`, a workbench | The `AGENTS.md` in that folder |
| Look, controls, any UI (Signal Stim) | `DESIGN.md`; the parts in `shared/signal.css` |
| Users, purpose, taste | `PRODUCT.md` |
| Toy tiers (S, A) | `docs/tiers.md` |
| Renderer choice and costs | `docs/stack.md` |
| Code-health decisions and ports | `docs/code-health.md` |
| Plans (each has a status line) | `docs/plans/` |

## Layout

| Path | What |
|---|---|
| `index.html` | The raw index: a plain list of the main-shelf toys, written by `tools/rawindex.mjs` (Tom, 2026-12-23). Never edit it by hand. |
| `menu.html` | The menu, parked and not published: a body fragment; views `menu.html` (the Signal Dial), `?all`, `?lab` |
| `<id>/index.html` | One toy. There are no Classic builds (Tom, 2026-11-30). |
| `toys.json`, `series.json` | The one list of toys, and the series |
| `shared/` | Shell (`stim.js`, `stim.css`), intro, WebGL2 kit, shared effects, menu code, fonts, stills, loops |
| `shared/daytime.js` | Time of day: hour presets, sun and moon, key light, lamps, an eased clock. Plan: `docs/plans/daytime.md` |
| `shared/catalog/` | The catalog kit for the space band: card, article, size and constellation charts, zoom rail, turn clock, object switch. Star Chart is the reference for the card and article; Planetarium for the rail and clock. |
| `icons/` | Icon rounds, picks and the icon archive; the sheet page is retired to the desk's Icon tab |
| `shaderbench/`, `glasslab/`, `serieslab/`, `citylab/`, `cursorlab/` | Workbenches (`noindex`). `cursorlab/` trials the Signal Stim cursor: one shape set, styles as shaders. |
| `carstudio/` | The green sedan's studio: paint, dirt, Drive mode and engine sound. A workbench for the local server only. The Blender master is in Tom's Proton Drive. |
| `introlab/` | Retired (Tom, 2026-12-08); it redirects to the desk's Intro tab |
| `menulab/` | Archived (Tom, 2026-12-08); it redirects to the desk |
| `docs/inventory/` | Toy inventory: Tom's verdict per toy, one JSON record each, saved from the desk's Feedback tab. Format: `docs/inventory/schema.md` |
| `accesslab/` | The toy desk: one toy at a time, its Feedback, Icon, Intro and Share tabs (Signal and YAML open from More); the access kit and type trials. A template: `accesslab/TEMPLATE.md` |
| `inventorylab/`, `annexlab/` | Retired (Tom, 2026-12-06); each redirects to the desk |
| `tools/` | `commit.sh`, capture scripts, checks |
| `tests/` | Node tests |
| `docs/` | Standards, menu, toy docs, plans, QA notes |

## Commands

| Task | Command |
|---|---|
| Dev server | `npm ci` once, then `npm run dev` (serves on port 8000, rebuilds TypeScript toys, shell and menu), then <http://localhost:8000/>. `python3 -m http.server 8000` works after `npm run build`. |
| Build TypeScript sources | `npm run build` |
| Minify the assembled site (elective, off) | `node tools/minify.mjs _site [--dry]` |
| Type check | `npm run check` |
| Commit and push | `tools/commit.sh -m "<Area>: what (bean-id)" [--hunks <patch>] -- <paths>` |
| Write the raw index | `npm run rawindex` (writes `index.html` from `toys.json`; the Pages build runs it too) |
| Collate the toy inventory | `node tools/inventory.mjs` (writes `docs/inventory.json`) |
| Share cards (og:image) | `npx -y -p playwright@1.63.0 node tools/sharecards.mjs [id ...]` with the dev server up (writes `shared/cards/<id>.jpg`). Tom runs it: agents never launch Playwright. |
| Static menu icons | `npx -y -p playwright@1.63.0 node tools/iconstatic.mjs` with the dev server up (writes `shared/menu/icons/static/<id>.svg` and `index.json`). Run it again after an icon module changes. |
| Share tags on toy pages | `node tools/ogtags.mjs [id ...]` after the cards (writes the og:* and twitter:card block after each toy's `<title>`) |
| Work items | `beans prime` |
| Delegate a plain task | `tools/delegate.sh <kimi\|gemini> <read\|write> <brief.md>` |

## Where things live

| | |
|---|---|
| Remote | `git@github.com:TomVDH/stimming.git` (public), branch `main` |
| Site | <https://tomvdh.github.io/stimming/> |
| Brief | [[stimming/brief]] |
| Decisions | [[stimming/decisions]] |
| Sessions | [[stimming/sessions]] |
| Handoff | [[stimming/_handoff]] |
| Credits | `CREDITS.md` |

## Claude-specific overrides

Live in `CLAUDE.md` next to this file. CLAUDE.md `@`-imports this file.
