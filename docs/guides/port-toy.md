# Guide: move a toy to a new base

Status: draft, 2026-12-05. Tom reviews. Bean `stimming-klrn`.
Start with [README.md](README.md), Every job, every time.

A port moves a toy to a new base. The old page does not stay. A port changes no look, no sound and no behaviour (`GLOSSARY.md`, Port and Adopt).

## 1. Which port

| Port | Holds | Full steps |
|---|---|---|
| TypeScript | The module script moves to `<id>/src/main.ts`, strict | `docs/standards/typescript.md`, Port checklist |
| Adopt a module | A local copy goes; the toy imports the proved shared module | `docs/plans/ports.md`, Proved modules; `shared/AGENTS.md` |
| Stack type | The renderer changes: for example Scene to Shader | `docs/plans/ports.md`, The list, Type column; `docs/stack.md` |

One port per bean and per commit. A TypeScript port adopts no module in the same commit.

## 2. Before

1. Port only a toy Tom picked (`ports.md`, Rules). Never port as a sweep.
2. Read the toy's row in `docs/plans/ports.md` and its `docs/toys/<id>.md`.
3. Create the bean: `<Name>: port to TypeScript` or `<Name>: adopt <module>`.
4. Adopt only a module on the Proved list. A row marked "waits" needs Tom first.

## 3. Stop and ask Tom when

- a type error needs a change in logic or behaviour;
- the port needs a change in `shared/`, the menu, `toys.json` or the importmap;
- the toy holds guarded code (Railgun's clouds, any file `tools/commit.sh` guards);
- the frame, the sound or the console changes.

Source: `typescript.md`, For the agent that does the port.

## 4. Proof

1. `npm run build`, then `npm run check`: 0 errors in every project.
2. Same frame in the in-app pane: 1/255 on a few pixels at most. More needs Tom's look.
3. Same sound. A clean console.
4. No frame check possible: commit, and leave the bean in progress with `- [ ] Frame check in the in-app pane`.

## 5. The same commit

- The toy's row in `docs/plans/ports.md` and its toy doc.
- A toy with a checked `<id>/main.js`: delete it and drop its folder from the root `tsconfig.json` `include`.
- Message: `<Name>: port to TypeScript (<bean-id>)`.
- Tom sets the toy version after a port. Nothing raises it on its own.

## 6. Report

Bean id, commit, file count in `src/`, strict errors fixed, each `as` or `!` added and why, and what is open.
Ports are mechanical work: Kimi may take them (`typescript.md`).
