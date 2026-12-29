# Build plan: make a new toy

New toys are stopped. Use this plan only when Tom names a new toy to build, in his own words, in your chat. The idea lists are not a work queue.
A new toy goes from an idea to a first playable version in the Lab. It meets the standard from its first commit, so `finish-toy.md` finds nothing later.
Model: Dépanneur (`depanneur/`) for the shape of the code. A diorama also follows `diorama.md`.

## 1. Before code

- Read Tom's words and the idea's row in `docs/toy-shortlist.md`. Never take an idea from Cut in `docs/toy-ideas.md`. Check `toys.json` for a toy that is close.
- Work out the idea with him (`superpowers:brainstorming`). The examples in a brief are not his asks.
- Pick the id and the type (`docs/standards/code.md`, Renderer and Files and names).
- List the shared modules it will use (`shared/AGENTS.md`). A missing effect is a shared effect to propose (`shader-card.md`), never code inside the toy.
- **Done when** Tom has said yes to the idea, the type and each downloaded asset.

## 2. Bean and plan

- Make a `feature` bean: `<Name>: MVP in the Lab`, with the type and the plan's path.
- Write `docs/plans/<id>.md`. First line after the title: `Status: active · Bean: <id>`. One step is one thing that Tom judges. State the file size and the load limit.
- **Done when** Tom has approved the plan and the bean holds its steps.

## 3. First commit

| File | Holds | Take it from |
|---|---|---|
| `<id>/index.html` | Head, intro, stage (`role=application`, `aria-label`, a `.fail` line), the about section, the bundle's script tag | `depanneur/index.html`, with the names changed |
| Importmap | The pinned block | `docs/standards/code.md`, Libraries. Never from another toy |
| `<id>/src/main.ts` and modules | Load, view, loop, state, `ui/bar.ts` | `depanneur/src/`; `toyLoad()` as in `starchart/src/main.ts` |
| `<id>/tsconfig.json` | Strict TypeScript | `fakecash/tsconfig.json`, as it is |
| `toys.json` | One entry, every field in order, null for unknowns; `number` and `version` null | `docs/reference/toys-json.md` |
| `docs/toys/<id>.md` | Every section, "None." where empty | `docs/toys/_template.md` |

- **Done when** `npm run check` and `npm test` pass, and the page opens on both backends with a clean console. The new toy is on no `OWED` list.

## 4. Build, one step at a time

- Follow the plan's order. Show Tom each step with a link that opens it, then wait for his word on the look.
- Commit after each step. Tick the bean.
- Hold to `docs/standards/code.md` (loading, frame loop, errors) and `docs/standards/controls.md` in every step, not at the end.
- **Done when** each step has his yes.

## 5. Check

- Steps 5 to 8 of `finish-toy.md`.
- **Done when** each "Done when" there holds.

## 6. Lab entry

- The icon and the tile are a menu change: own bean, Tom's yes. Rules: `icons/AGENTS.md` and `docs/menu.md`, Menu icons.
- Ask Tom for `series`, `slate`, `stage`, the Dutch words and the motto.
- A Lab toy is not on the public site. Give Tom a local link.
- **Done when** the toy opens from the Lab. The way to the main shelf is `finish-toy.md`.
