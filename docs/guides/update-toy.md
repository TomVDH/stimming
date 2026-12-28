# Guide: change a toy that exists

Status: draft, 2026-12-05. Tom reviews. Bean `stimming-klrn`.
Start with [README.md](README.md), Every job, every time.

A change is a fix, a feature, a tune or a look. One chat works on one toy.

## 1. Read first

1. `docs/toys/<id>.md`: Idea, Rules, Direction, Known issues. Rules and Direction bind you.
2. `docs/inventory/<id>.json` when it exists: Tom's verdict. `docs/tiers.md`: the toy's tier.
3. `docs/plans/<id>.md` when it exists: its status line and open steps.
4. `<id>/src/README.md` when the toy has one. Read only the source the change needs.
5. Find the toy's open beans: `beans list --json -S "<Name>"`.

## 2. Sort the change

| Kind | Who decides | Do |
|---|---|---|
| Invisible fix, structure, tests | You | Fix, then report |
| A bug | You | `superpowers:systematic-debugging` before a fix |
| Visible: look, motion, sound, a control | Tom | Ask first. Show one change, then wait |
| A shared module or the shell | Tom | Its own bean; `shared/AGENTS.md` |
| `toys.json` fields that move the toy or name it | Tom | `tier`, `archive`, `version`, Dutch words, motto; ask for `series`, `slate`, `stage` |
| Sign-off (`data-done`) | Tom only | Never set it |

Sources: `process.md`, Who decides; `code.md`, `toys.json`; `docs/tiers.md`.

## 3. Work

Effects come from `shared/` (AGENTS.md, Direction). Before you touch a shader, post pass, sky, water, weather, light, smoke, flare or film look, check `shared/AGENTS.md` (Files) and the Shader bench card. Use or extend the shared effect; never write a new copy in the toy. Trials of UI or shared parts go on main-shelf toys, S or A tier first (AGENTS.md, rule 13).

1. Find or create the bean: `<Name>: what`. A list of asks from Tom becomes one change at a time.
2. Keep what Tom approved. Before a swap of technique, say what it changes in the picture.
3. One visual change per pass. Removals first. Show it in the in-app pane, then the next.
4. Roll back at once when Tom says so.
5. A non-TypeScript toy: port it first only when the change is real work and Tom picked it ([port-toy.md](port-toy.md)).

## 4. Checks before each push

The checks in [new-toy.md](new-toy.md), section 5, plus:

- The parts you did not touch give the same frame: 1/255 on a few pixels at most (`GLOSSARY.md`, Same frame).
- A change in look renews the still. Tom runs `tools/stills.mjs`.
- `npm run build` and `npm run check` for a TypeScript toy.

## 5. The same commit

- The toy doc lines the change makes false (`process.md`, Docs). Add a Rules or Direction line only from Tom's words.
- `toys.json` when the change sets `sound`, `access` or `tech` (`tech` comes from `node tools/techtags.mjs --write`).
- `CREDITS.md` and the toy doc Attributions for any new outside source.
- The bean file, with its checklist current.

## 6. Report

Commits, what Tom must judge in the pane, what is open. Leave no timing holds or debug builds in the page. Restore only the `localStorage` keys a check changed.
