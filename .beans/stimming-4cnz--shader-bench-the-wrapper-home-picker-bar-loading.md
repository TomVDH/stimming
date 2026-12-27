---
# stimming-4cnz
title: 'Shader bench: the wrapper (home, picker, bar, loading)'
status: completed
type: task
priority: normal
created_at: 2026-12-26T23:20:41Z
updated_at: 2026-12-27T06:54:15Z
parent: stimming-sluc
---

Tom, 2026-12-26: "where is my shader bench ui / ux overhaul for the wrapper vs just the tabs and knobs", then "Plan the wrapper". A plan; nothing is built. Each part is visible work: Tom's yes per part, one part at a time.

## As it stands (seen in the pane, 2026-12-26)

- The bench opens on one card. No view shows the collection or how modules combine.
- Picker: 46 names in families, a dot each. No search field, no role, no backend, no picture. Systems stand last.
- Bar: name, step arrows, Tune / Toys / Wiring, More. The backend (`?gl`) and Dev (`?dev`) are address flags only.
- Facts line: role, family, backends, toy counts, as plain text.
- More: All checks, Toy desk, Glass lab. No way to the guide or the references.
- Loading: the picture is black for 20 to 30 s on an Albedo card; a small LOADING stands in the panel.

## Parts, in the proposed order

- [x] 1. Home (2026-12-26): `shaderbench/` with no `?m=` opens the collection. Systems first, each with its drivers and modules; then the families. A tile has the name, the role, the backends and the toy count.
- [x] 2. Picker: a search field, role and backend marks, Systems first, arrow keys. (2026-12-26)
- [x] 3. Loading and failure: a clear state over the picture, with a retry. (2026-12-26)
- [x] 4. Bar: a backend switch and a Dev switch in place of the address flags; the facts become links (family, systems, toys). (2026-12-26)
- [x] 5. More: the guide and the references; All checks; the other benches. (2026-12-26)
- [x] 6. Tile pictures: one still per card, on the home and in the picker.
- [x] 7. Close the finished beans of the epic.

## Open

- Whether the home is the default view, or opens from the bar.
- Tile pictures now or later.
- A map of all five systems on one page.

## Part 1, the home (2026-12-26)

- `shaderbench/home.js`: `homeHtml()` and `tileFacts()`; `systemsMap()` in `wiring.js`.
- `index.html`: a third mode, home. No `?m=` opens it; All modules on a card’s facts line and in More goes back. Home draws no frame.
- The system cards head their systems; the Systems family has no tiles of its own.
- Tests: `tests/shaderbench-home.test.mjs`.
- Seen in the pane, wide and at 375 px. Fonts: B612 700 for names, Iosevka Term Slab 500 and 800 for facts and labels; no new size.

## Part 2, the picker (2026-12-26)

- A search field: it matches a name, family, role or backend, every word. Enter opens the first match.
- Each card shows its role and backends under its name.
- Systems stand first; the bar steps in the same order.
- Arrow keys walk the cards by their boxes; Up from the first row goes to the field; a letter goes to the field.
- Code: `pickerGroups`, `pickerHtml`, `pickerMatch`, `pickerStep` in `shaderbench/home.js`. Tests in `tests/shaderbench-home.test.mjs`.
- Seen in the pane, wide and at 375 px. Fonts: B612 700 for names, Iosevka Term Slab 500 for marks; no new size.

## Part 3, loading and failure (2026-12-26)

- `frameStatus()`, `frame.status` and `frame.retry()` in `shaderbench/frame.js`; the `#state` box in `index.html`.
- Loading: the card name (and its scene) with a moving bar; a still bar under reduced motion.
- Failed: the error, and Try again. After a second failure the button reloads the page.
- No backend: the reason, no button.
- The panel does not repeat the line.
- Checked in the pane with a temporary failure switch, which is removed. A real dropped request was not caught in the act.
- Fonts: B612 700 at 20 px for the title, B612 400 at 14 px for the reason, Iosevka Term Slab 800 for the button.

## Part 4, the bar (2026-12-26)

- Switches on a card: WebGPU or WebGL2 (`gl`) and Dev (`dev`). A switch loads the page again, because a card file reads the flags at load. `flagsAfter()` in `home.js`.
- Facts line from `cardFacts()`: role, family, systems, backends, toys. Family and system open their place on the home; the toy counts open the Toys tab. A module in three or more systems shows their count.
- Every card with a front now shows role, family and systems; before, a card with no backends showed its files.
- Bar layout: one line when wide (the tabs scroll); name and More, then tabs and switches, to 960 px; the switches take their own line on a phone.
- The panel note under `?gl` no longer says that the browser has no WebGPU.
- Open: a switch resets the knobs (values are not stored). A card that has its own Backend row still shows WebGPU there while the page is on WebGL2.
- Fonts: Iosevka Term Slab 800 for the switches, as the tabs; no new size.

## Part 5, More (2026-12-26)

- Three groups: Views (All modules, All checks), Docs, Benches.
- Docs: Guide, Weather guide, Modules, Toy use, Card notes, Standard. Each opens the file on GitHub in a new tab, which draws the markdown.
- Benches: Toy desk, Glass lab, City lab, Series lab, Cursor lab.
- The list scrolls on a short screen.
- Fix: on the home, More stood in the middle of the bar after part 4; it is on the right again.
- A test checks that each linked file and bench exists.

- Part 5's push waited on two uncommitted files in the shared checkout (`docs/inventory-stack.json`, restored on Tom's word; `tools/build.mjs`, cleared by the trains chat).

## Part 6, Tile pictures (2026-12-26)

- `shaderbench/tiles/<id>.webp` (448 x 252, 45 files, 344 KB in all) and `tiles/index.json`. `tools/benchtiles.mjs <folder>` makes them from `<id>.png` stills with `cwebp`.
- The home shows a picture on each tile and on a system box that has a card. The picker shows a small picture (64 x 36) before each name. A card with no listed picture shows none.
- How the stills were made: the in-app pane's zoom on each card's picture, default knobs. The pane was hidden, so each card needed some frames pumped before it loaded. No Playwright.
- Seen in the pane: the home wide and at 375 px, the picker at 375 px; 45 pictures on each, none broken.
- Open: several cards on the Albedo day scene have nearly the same picture (Grade, Daytime, Clouds, Operator camera). A better still needs a knob set per card.
- Fonts: no type change.

## Part 7, the epic's beans (2026-12-26)

- Closed: stimming-wykk (Wiring tab), stimming-j3st (one card layout), and this bean.
- Checked against the code and left open with their items brought up to date: stimming-is1b, stimming-12le, stimming-ep8b, stimming-2yho, stimming-rh6w.
- Left as they are: stimming-g8pa (Tom decides), stimming-5kr3 and stimming-y5pp (open items), stimming-4q7u (one later item), stimming-q2u6 (another chat has edits in it), stimming-4weo, stimming-5cwj and stimming-y4rj (Tom assesses later).

## Summary of Changes

The Shader bench page has a home (systems, then cards by family, with tile pictures), a picker with search, marks and arrow keys, a loading and failure state on the picture, backend and Dev switches in the bar, a facts line with links, and More with the guide, the references and the other benches. Open from part 4: a switch resets the knobs; a card's own Backend row can differ from the page's switch.
