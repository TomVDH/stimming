# Guide: split a TypeScript toy

Status: draft, 2026-12-07. Tom reviews. Bean `stimming-klrn`.
Start with [README.md](README.md), Every job, every time.

## 1. What a split does

A split moves declarations out of `<id>/src/main.ts`. It changes no logic, look, sound or load order.
Only `main.ts` runs code at load. Other modules hold declarations.
A module runs before every `main.ts` statement. So a computed value stays in `main.ts`.
Only literals, functions, classes, types and new empty containers or fixed maths values move.
A table row for a computed value does nothing.
A `let` that a module writes lives on the object in `state.ts`.
A value that one file reads at load from another goes to the leaf `values.ts` with its dependencies.
The rules come from `docs/standards/typescript.md`, Modules.

## 2. Write the split table

Put one fenced `split` block in `docs/plans/<id>-split.md`.
Use the section names from `node tools/splitmap.mjs <id>`.

| Row | Effect |
|---|---|
| `<section start> => <file.ts>` | Send declarations in sections that start with this text to this file. The longest match wins. |
| `types => x.ts` | Send every unplaced interface and type alias to `x.ts`. |
| `name <name> => x.ts` | Send one named declaration to `x.ts`. This wins over its section. |
| `leaf => x.ts` | Name the leaf file. Without this row, use `values.ts`. |

Example: `docs/plans/soap-split.md`.
Imports, load-time statements, lets and run-time constants need no section rows.
`splitplan` keeps load-time statements in `main.ts` and moves shared lets to `state.ts`.

## 3. Split one toy

1. Use one bean for one toy: `<Name>: split main.ts`. Get Tom's yes first.
2. Require a clean `<id>/src`. Read its plan, toy doc and `src/README.md` when present. Run `node tools/splitmap.mjs <id>` and complete the table.
3. Run `node tools/splitplan.mjs <id>`. It moves phase 1, creates state, moves phase 2, and runs `splitcmp` and `tsc` after each step.
4. Run `npm run build`, then `npm run check`. Require 0 errors in the toy. Keep the generated bundle uncommitted.
5. Report the files, state values, comparison and checks in the bean. Leave the bean open.

Claude checks the same frame, console, controls and sound in the in-app pane.
Claude reviews and commits the source, plan, guide and bean. Never commit or push in the split chat.
A failure needs no manual rewrite. Fix its stated cause, then run the tool again.

## 4. Read a failure

`splitplan` restores a real `<id>/src` after a failed step unless `--keep` is set.
A `--src` trial always keeps its files. Read the first error before the summary.

| Message | Meaning and action |
|---|---|
| `usage: ...` | Supply the shown id, command and arguments. |
| `no plan`, `no ```split block` | Create `docs/plans/<id>-split.md` with one fenced `split` block. |
| `plan line not understood` | Use one table row form and a `.ts` target. |
| `<id>/src has changes that are not committed` | Stop. Preserve those changes. Use a clean source or a scratch copy. |
| `no main.ts in ...` | Fix the id or `--src` path. |
| `These parts are read at load ... cannot go to ...` | Their dependencies are not phase 1. Write `QUESTION: ...` and wait. |
| `These sections have no file in the table` | Add their section rows or `name` rows. |
| `these parts are still in main.ts` | Add the named parts to the table. |
| `the target ... must end in .ts` | Change the target suffix. |
| `move parts out of main.ts, not into ...` | Choose a module target. Use `--state` for state values. |
| `... is listed for two files` | Give the name one target. |
| `no top-level ... in src/` | Use the exact top-level name from `splitmap`. |
| `... is declared in ... move one of them by hand` | Two different declarations share a name. Write `QUESTION: ...` and wait. |
| `... is already in ...` | Remove that move from the request. |
| `... is a let: put it on the state object first` | Move the let with `--state`, then move its readers. |
| `... shares its line with ...`, `share one line` | Move every declared name together to one target. |
| `reads ... which ... declare in different ways` | The import source is ambiguous. Write `QUESTION: ...` and wait. |
| `reads ... from main.ts: move ... in the same step` | Include that declaration in the same move phase. |
| `state.ts holds no ... object`, `state.ts has no closing` | Restore one exported state object with a closing `};`. |
| `every state name is taken` | Write `QUESTION: ...` and wait. Do not edit the tool in a toy bean. |
| `no top-level let or const ... in main.ts` | Correct the state names. Move only top-level values. |
| `... has the type ... give its declaration a type first` | Add an explicit type without `any`, then run again. |
| `two edits overlap` | Write `QUESTION: ...` with the supplied names and wait. |
| `state.ts: ... is not a plain name: value pair`, `no exported const object literal` | Keep state properties as plain name and value pairs in one exported object. |
| `the old ... already uses the name ...` | Choose a free state object name. |
| `... has a value and main also writes it; keep one` | Keep either the state initializer or the main assignment, as the old code requires. |
| `... is a state property and a declaration` | Keep the value in one place only. |
| `missing`, `changed`, `declared ... times`, `new name`, `file gone` | The split changed the declaration inventory. Restore the exact old text and count with the tools. |
| `new file ... run-time statements` | Move those statements back to `main.ts`. Only declarations live in modules. |
| `run-time order differs` | Restore the old statement order in `main.ts`. |
| `reads ... at load, but ... runs later` | Move the value and its dependencies to `values.ts`, or move the reader with it. |
| `splitcmp after ...` | Read the listed comparison problem. Fix the table or move, not the toy logic. |
| `tsc after ...` | Fix the listed strict types. Keep runtime text unchanged. |
| `Step ... failed`, `splitplan: STOP` | Read the nested error. Use its row above. |

Anything else: write `QUESTION: <one line>` and wait.

## 5. Trial on a scratch copy

Copy `<id>/src` to a scratch `src` folder outside the checkout.
Put the toy's `tsconfig.json` beside that folder.
Put the root `tsconfig.json`, `shared` and `node_modules` beside the scratch parent. Symlink `shared` and `node_modules` to this checkout.
The copied config must retain its relative paths.

| Command | Use |
|---|---|
| `node tools/splitplan.mjs <id> --src <folder> --dry` | Print phase 1 moves and state lets. Write nothing. Skip comparison and `tsc`. |
| `node tools/splitplan.mjs <id> --src <folder>` | Run the full trial. Keep trial files on failure. |
| `node tools/splitplan.mjs <id> --keep` | Run on the toy, but keep files on failure for inspection. |
| `node tools/splitcmp.mjs <id> --src <folder>` | Compare the trial with `HEAD`. |

`--dry` does not perform step 3. It prints the moves and state names only.
Remove no trial file until its comparison and type errors are understood.
