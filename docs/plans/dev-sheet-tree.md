# Dev sheet: a tree of system, module and section

Status: built. Steps 1 to 5 are on main; step 6 puts the tree in every toy. How it works now: `docs/reference/shared/devtree.md`. Bean `stimming-xynf`, under `stimming-sluc`.

Tom, 2026-12-28: "I have stacks and stacks and stacks of like kind of grouped settings. There's no real way to kind of like neatly organize or deal with them." Then: "Plan the tree".

## Today

The shell draws the Dev sheet (`shared/signal.ts`, from line 600). A toy gives it one flat list of rows; each row can name one `group`.

- One line for each group, in the order of its first row. One group is open at a time. The open group is stored for each toy.
- No level above the group. A toy with eight modules shows eight or more lines, mixed with the toy's own groups.
- No search. No mark on a value that differs from its default. One Reset, for all values at once.

A rough count from source, 99 main-shelf toys: 13 have more than 8 groups, 6 have more than 15.

The data for a tree is there already; the sheet does not use it:

| Level | Where it stands today |
|---|---|
| System | `modules` of each `FxSystem` (`shared/system-*.ts`) |
| Module | The row's id, `<module>.<key>`; the name is the front's `group` |
| Section | `sections` in the front (`shared/fx-spec.ts`) |

## The tree

```
Dev                                   [search]  [Changed 7]
  Scene                               the toy's own groups, as today
    Camera            4
    Story             6
  Sky and weather     3 changed       a system the toy uses
    Hour, Storm, Fog                  its root rows, no fold
    Cloud deck        12 · 2 changed
      Shape                           a section of the front
      Light
    Sea               9
    Fog               7 · 1 changed
  Picture chain
    Film              14
    Colour grade      8  · 4 changed
  More effects                        modules that are in no system
    CRT               6
  FX values           Copy FX · Save
  All Dev values      Reset
```

Rules:

1. **Three levels at most:** system, module, section. A module with no sections has two.
2. **A module has one home.** It is the first system that lists it, as a module or as a pass of its chain, in the bench's order (Sky and weather, Smoke, gas and fire, Picture chain, Wet pane, Sea). Daytime and Weather are drivers: their rows are the root rows of the first system the toy shows.
3. **A system line shows only when the toy has rows of two or more of its modules.** With one module, the module line stands at the top level. A small toy keeps a short sheet.
4. **The toy's own groups come first**, under Scene, in the toy's order. A toy with own groups only looks as it does today.
5. **One line open at each level**, stored for each toy, as today.
6. **Counts on each line:** rows, and the number of changed rows when it is not 0.

## What is new on the sheet

| Part | What it does |
|---|---|
| Search | A field in the sheet's head. It shows the rows whose label, module or section holds the text, each under its module's name. Escape clears it; Escape again closes the sheet. With Changed on, it searches the changed rows only. |
| Changed | A switch in the sheet's head. It shows only rows whose value differs from the toy's start value (the module default, then `FX_PRESETS`). Its count stands on the switch. The shown rows stay until the switch goes off. |
| Changed mark | A changed row has a small square at its left edge, and its label and value read in the toy's ink. A tap on the label sets the row back. |
| Reset, for each module | In the open module, a last row: Reset, then Press again, as the total Reset does. The page does not reload. The root rows of a system have one Reset too. |

Copy FX, Save, the total Reset and Exit stay as they are.

## How it is built

- **No toy changes.** The sheet reads the module from the row's id and finds the system and the section in a small table. Row makers (`fxRows`, `moduleRows`, `systemRows`) stay as they are.
- `shared/devtree.ts`, new: `devTree(rows)` gives the tree from a flat list. Plain data, no DOM. It imports fronts and system lists only, never a backend file, and it loads only with `?dev`.
- `shared/signal.ts`: the Dev sheet draws the tree that `devTree` gives. `shared/signal.css`: the indent, the search field, the changed ink.
- A row needs its start value to know "changed": the row's `start`. `fxRows` gives it (the toy's own `start` option, then what `fxValues()` kept, then the front's default); a toy's own row gives it as its first value. A toy that drives a row gives `start` as a function.

Type: no new family and no new weight. Lines of all levels keep B612 700 caps, as the group lines have today. Values keep their present face. The search field takes the sheet's row face.

## Steps

One visible change at a time. Each step is one commit and stops for Tom's look.

| Step | Work | Check |
|---|---|---|
| 1 | `devTree()` and its Node test. No change in look. | Tests; the tree of three real toys, printed |
| 2 | The sheet draws the tree, on the trial toy only (a switch in the toy's spec). | Tom looks at the trial toy; another toy's sheet is the same as before |
| 3 | Changed marks, counts and the Changed switch | Tom looks |
| 4 | Search | Tom looks; keyboard only works |
| 5 | Reset for each module | Tom looks |
| 6 | On for every toy. `DESIGN.md` and `docs/standards/shared-fx.md` follow, from Tom's words. | The sheets of five toys: a small one, a system one, three large ones |

The bean is a feature: it is built on `feature/stimming-xynf` in its own worktree and merges by PR.

## Not in this plan

- Moving toys to the standard rows (`stimming-1yhd`). The tree tidies what a toy gives; it adds no rows.
- A single scene call that makes the wiring and the Dev sheet from one list. It is the next plan, after this one.
- A change to the bench's own Tune tab.

## Risks

- **Toys with hand-made rows gain little.** About 30 main-shelf toys have only own groups. They get search and Changed, but no tree, until they move to the standard rows.
- **A row id with a dot that is not a module.** The table decides: an unknown prefix stays a plain toy group.
- **Phones.** Three levels on a narrow sheet: the indent is small (8 px a level) and a line never wraps.

## Questions for Tom

1. **The trial toy.** Advice: Albedo (S tier; it takes the rows of about eight modules from their fronts).
2. **One open line at each level, or many?** Advice: one, as today. Search and Changed cover the case of rows that are far apart.
3. **The name of the last branch.** Advice: "More effects".
