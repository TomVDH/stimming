# Process standards

How work moves in Stimming: who decides, beans, git, checks, sign-off. Terms follow `GLOSSARY.md`. Why a rule holds: `docs/decisions.md`.

## Who decides

| Change | Do |
|---|---|
| Code structure, an invisible fix, tests | Do it, then report |
| One toy's look, motion, sound or controls | Build only what Tom asked, then show it with a link. One visual change at a time |
| The shell, the menu, a shared effect, anything in `shared/` | Ask first. Its own bean |
| A new library, a version bump, a downloaded asset | Ask first |
| A shelf move, `version`, `tier`, `archive`, `data-done`, the Dutch words, the motto | Tom only |
| A new toy or a new diorama | Tom's word only (`AGENTS.md`, rule 14) |

- A brief's examples are not Tom's asks.
- Perfect one thing first. Never roll a change across all toys at once; Tom picks which toys get it.
- Removals first, then one design change per pass. Roll back at once when Tom says so.
- Keep what Tom approved. Before a fix, compare to the approved look and say what a swap of technique changes.
- Work on toys outside the main shelf and Slate only when Tom names the toy.

## Beans

- Run `beans prime` and follow it. Find or create a bean before work. Keep its checklist current. Commit the bean file with the code.
- In the cloud the `beans` command is missing: write the file in `.beans/` by hand, in the form of its neighbours.
- One chat, one bean. The title starts with the toy or area name: `Railgun: ...`, `Menu: ...`.
- Bigger work is an epic or a feature with child tasks.
- A bug an audit finds: one bean per toy; the fix happens in that toy's chat.

## Git

Toy chats share one checkout and one git index.

- `git pull --ff-only` first.
- Commit only through `tools/commit.sh -m "msg" [--hunks <patch>] -- <paths>`. It commits and pushes.
- Never `git add -A`, `git commit -a` or a whole-file `git add` of a shared file such as `index.html`.
- For a shared file, pass only your hunks. Build the patch from `git show HEAD:<file>` and `diff -u`. Never pass one file both as `--hunks` and after `--`.
- Exit code 3 means committed but not pushed: resolve by hand.
- `commit.sh` refuses a commit that drops lines another bean added (`--drop-ok` with a reason overrides).
- Never revert another toy's changes.
- One logical change per commit. Message: `<Area>: what changed (bean-id)`. Area is a toy name, Menu, Shell, Docs or Tools.
- Small toy work goes straight to `main`. A change to `shared/`, the menu or several toys, large work, and any feature Tom marks, gets a worktree (`.worktrees/<bean-id>`, branch `feature/<bean-id>`) and a PR.
- Push a new branch at its first commit. No commit stays on one computer only.
- When a branch merges, delete its worktree folder, the local branch and the GitHub branch in the same step.
- Keep at most five feature branches open.
- Keep raw downloads, raw bake output and check pictures out of git. Raw files go in `<id>/bake/raw/` (git-ignored). Commit only the baked files that a toy loads.
- A PR gets `/code-review` before merge.
- Edit a shared file only after you read it whole.

## Checks

| Where | Browser |
|---|---|
| Cloud, and the Windows computer | A hidden browser is allowed: a clean console, screenshots, load times. Close it when the check ends |
| The Mac | The in-app browser pane only, on the one dev server at port 8000. Never start Playwright, Chrome or Edge |

- Run before each push: `npm run check` and `npm test`.
- After a change to a toy: load it on both backends (`?gl`, `?gpu`), play each control and gesture, and read the console. No error and no new warning.
- After a visual change: 1280 px, 375 x 812 and 812 x 375. Reduced motion, a hidden tab, idle sleep, sound after a gesture.
- After a change to a renderer, a shader or a load: time the first visit on the Windows computer, cold cache, in Chrome and in Zen. Limits: `code.md`, Loading. A cloud browser has no real graphics card: its times and its look prove nothing.
- `tests/toy-standard.test.mjs` holds the toy rules a script can read. The list in `tests/toy-owed.mjs` names today's faults and only gets shorter: take a toy off in the commit that fixes it; never add one.
- `tests/docs-standard.test.mjs` holds the form of these files.
- Pure logic gets a `.test.mjs`. Looks get Tom's eye.
- Never leave timing holds or debug builds in a toy file. Restore only the `localStorage` keys a check changed.

## Show Tom

- Everything Tom must look at comes with a link that opens the thing itself: `http://localhost:8000/<id>/?dev`, or the card. Say which computer the link works on. Never a file link.
- On his computer, start the `stimming` server (`.claude/launch.json`) if port 8000 is down, then open the page in the browser pane.
- Send each screenshot he must judge as a file, the moment it exists.
- If nothing can be opened yet, say so.

## Shelves and sign-off

- A toy reaches the main shelf only after Tom vets it. The move is one commit: a number and version `"1.5"` in `toys.json`, a still, Signal Stim, a menu icon, a series.
- The path to sign-off is `docs/build/finish-toy.md`. Only Tom gives `data-done`. A sign-off steps the site version (`docs/menu.md`).

## Running and publishing

| Task | Command |
|---|---|
| Dev server | `npm run dev` (port 8000, rebuilds TypeScript). One server only, on the main checkout |
| Commit and push | `tools/commit.sh -m "<Area>: what (bean-id)" -- <paths>` |
| Load times | `node tools/loadtime.mjs` |
| Stills, loops | `npx -y -p playwright@1.63.0 node tools/stills.mjs [id ...]` (same for `tools/loops.mjs`) |

- GitHub Pages deploys every push to `main` (`.github/workflows/pages.yml`) to <https://tomvdh.github.io/stimming/>.
- Only main-shelf toys reach the public site. Never publish a Lab toy, a bench or a builder page.
- The claude.ai Artifact is retired. Never publish to it.
