# Build plan: finish an existing toy

Takes a toy that exists to Tom's sign-off. One chat, one toy. Do the steps in order; each has a check.
Model: Dépanneur (`depanneur/`, `docs/toys/depanneur.md`), the finished toy. Two things in it are not the model: it still loads three.js 0.186.1, and its first visit on the Windows computer is far over its limit.

Only a small fix or change? Do steps 1 and 2, make the change, then steps 8 and 10.

## 1. Take stock

- Pull, find or create the bean, read `docs/toys/<id>.md` (Rules and Direction bind you), then `<id>/src/README.md` if it exists. Read only the source you need.
- See what a script can see: `grep -n "<id>" tests/toy-owed.mjs`, `node tools/helpcheck.mjs <id>`, and `node tools/stackaudit.mjs --hand <id>` for its own copies of shared code.
- **Done when** the bean lists each gap, one box each.

## 2. Agree the scope

- Show Tom the list. He says what goes in and what stays. Build nothing that he did not pick.
- A bug: find the cause before the fix (`superpowers:systematic-debugging`).
- **Done when** the bean holds his picks.

## 3. Base

- Move an inline script to strict TypeScript: `docs/standards/typescript.md`, Port checklist. A large `main.ts` splits with `docs/reference/split-tool.md`. Change no logic in that commit.
- Move the importmap to the block in `docs/standards/code.md`, Libraries. Its own commit.
- Start the renderer through `shared/backend.js`, WebGPU first with the WebGL2 fallback. A renderer swap is its own pick by Tom.
- **Copy from** `depanneur/src/view.ts`, `createView()`: `forceGL()`, then `startRenderer()`.
- **Done when** `npm run check` gives 0 errors and the frame is the same on `?gl` and `?gpu`.

## 4. Shared effects in place of own copies

- For each copy: open the module's card (`shaderbench/?m=<card>`), its Wiring tab and its line in `shared/AGENTS.md`. Swap one effect per commit.
- Two or more effects that share sun, wind or rain join a system (`docs/reference/shader-bench.md`, section 3).
- The module falls short: stop, and ask for an extension in the module.
- The toy's values go in `FX_PRESETS` (`shared/fx-presets.js`).
- **Copy from** `depanneur/src/view.ts`: `makeToyFilm()` and `makeScreenLight()`.
- **Done when** `node tools/stackaudit.mjs --hand <id>` prints `{}`, and Tom has seen each change of look.

## 5. Loading

- Load through `toyLoad()`. Name each step in plain words. Compile before the first draw. The page must not freeze.
- **Copy from** `starchart/src/main.ts`: `LOAD_STEPS`, `load.step()`, `load.ready()`, `load.fail(err)`.
- **Done when** a first visit on the Windows computer, cold cache, is under 5 s, or 20 s for a big scene (`docs/standards/code.md`, Loading), in Chrome and in Zen. Write both times in the toy doc.

## 6. Controls

- `docs/standards/controls.md`: keys, verbs, one help row per input, player rows in Settings, builder rows in Dev.
- Each shared module is one closed Dev group from its front, never a flat list.
- **Copy from** `depanneur/src/ui/bar.ts`.
- **Done when** `node tools/helpcheck.mjs <id>` shows no gap (check a help list that is built in code by hand) and the bar fits at 1280 px, 375 x 812 and 812 x 375.

## 7. Behaviour

- Sound off at first, started by a gesture. Reduced motion stops all drift; gestures still answer. A hidden tab stops frames and sound. The toy sleeps when left alone.
- A boot failure shows the `.fail` line.
- **Copy from** the table "Sign-off check" in `docs/toys/depanneur.md`: test the same rows.
- **Done when** that table stands in this toy's doc, each row with its result.

## 8. Check

- `npm run check` and `npm test`.
- In a browser (`docs/standards/process.md`, Checks): both backends, every control and gesture, the three sizes, the console from load to sleep.
- **Done when** all pass with no error and no new warning. Say what you could not check.

## 9. Papers

- The toy doc is complete (`docs/toys/_template.md`; a section with nothing says "None."). Facts come from the code, not from memory.
- Each outside source is in the doc's Attributions and in `CREDITS.md`. An unknown licence blocks sign-off.
- `toys.json`: every field set (`docs/reference/toys-json.md`). Draft the Dutch words and motto for Tom.
- A fresh still, a share card, a menu icon. A loop if a good one exists.
- Take the toy off each `OWED` list it now meets.
- **Done when** no field is empty and `npm test` passes.

## 10. Hand over

- Send Tom the link that opens the toy, and one short list: what changed, what he must judge, what is open.
- Only Tom sets `data-done` and the version.
- **Done when** he signs off. Then close the bean.
