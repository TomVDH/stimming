# Decisions

Tom's decisions about the project, one line each: the date, what holds, and why where a reason was given.
The rule itself stands in the file named in the last column; that file holds no dates.
Paraphrase: the repo is public. Add a line in the same commit as the rule it changes. A decision that replaces another says so.

## Scope and shelves

| Date | Decision | Rule |
|---|---|---|
| 2026-11-15 | Every main-shelf toy can be ported; each starts at version 1.5. | `docs/plans/ports.md` |
| 2026-11-16 | Toys move to TypeScript one at a time, when Tom picks one. The approved label is version 2.0. | `docs/standards/typescript.md` |
| 2026-11-30 | Classic builds and Bar v2 go, all of them. | `docs/reference/bar.md` |
| 2026-11-30 | Toy tiers S, A, B and C. Only Tom sets them. | `docs/tiers.md` |
| 2026-12-06 | Band work covers the main shelf and Slate; other Lab toys are left out. | `docs/standards/process.md` |
| 2026-12-13 | Trials of UI, shared effects and settings go on main-shelf toys, S or A tier first. | `AGENTS.md` |
| 2026-12-23 | The menu is parked. The public index is a plain list. | `docs/menu.md` |
| 2026-12-24 | New toys stop, project-wide: the series is closing. A new diorama needs planning with Tom and his word. | `AGENTS.md` |
| 2026-12-24 | Labs, benches and other builder pages leave the public site. | `AGENTS.md` |
| 2026-12-29 | The public site holds main-shelf toys only. This replaces every toy folder being served. | `AGENTS.md` |
| 2026-12-29 | The new-toy plan stays current beside the plan to finish a toy, though new toys stay stopped. | `docs/build/new-toy.md` |

## Renderer, libraries and loading

| Date | Decision | Rule |
|---|---|---|
| 2026-11-09 | Offer WebGPU wherever it helps performance. | Replaced 2026-12-29 |
| 2026-11-27 | Toy size: under 2.5 MB is best, 5 MB is the comfortable limit, 7.5 to 10 MB for S tier. S 4417 b may use 15 MB. This replaces the 1 MB cap. | `docs/standards/code.md` |
| 2026-11-30 | Minified output is elective and off until a full check. | `docs/standards/code.md` |
| 2026-12-07 | Every toy moves to three.js r187, one toy per commit; a small drift in look is accepted. Archive toys stay on 0.170. | `docs/standards/code.md` |
| 2026-12-24 | WebGPU is the first target for effects; WebGL2 comes second. | `docs/standards/shared-fx.md` |
| 2026-12-28 | Loads on Windows follow one written pattern; nobody investigates the same fault again. | `docs/standards/code.md` |
| 2026-12-29 | WebGPU first for every toy, flat shader toys too, each with a WebGL2 fallback. Old flat toys move when Tom picks them. | `docs/standards/code.md` |
| 2026-12-29 | First visit on the Windows computer: 5 s for a toy, 20 s for a big scene. This replaces the 3 s first frame. | `docs/standards/code.md` |
| 2026-12-29 | Big scenes are all S tier toys, Transit hub, East Van, Dépanneur and Sonder. | `docs/standards/code.md` |
| 2026-12-29 | Every toy gets a shared preload that does not freeze the page. | `docs/standards/code.md` |

## Shared effects and the Shader bench

| Date | Decision | Rule |
|---|---|---|
| 2026-11-23 | Small smoke, fog, steam and cloud use Fire's smoke shading. | `docs/standards/shared-fx.md` |
| 2026-12-06 | A new shared effect is strict TypeScript from the start (`docs/code-health.md`, decision 15). | `docs/standards/typescript.md` |
| 2026-12-13 | Effects move out of toys into one shared system. A toy may override values, never the module. | `docs/standards/shared-fx.md` |
| 2026-12-13 | Every shared module in a toy shows its settings in the Dev sheet. Per-toy values live in one table and export as JSON. | `docs/standards/shared-fx.md` |
| 2026-12-19 | Card labels are technical terms. Every settings group resets to neutral. A pick marks the settings it brings. Settings get a figure where a number does not explain them. | `docs/standards/shared-fx.md` |
| 2026-12-19 | Every Dev sheet has a total reset. | `docs/standards/shared-fx.md` |
| 2026-12-21 | Cards open on Albedo. The old harbour scene retired on 2026-12-24. | `docs/standards/shared-fx.md` |
| 2026-12-23 | Intros always play in Film. Text in an intro's picture uses one shared title effect with one set of values. | `docs/standards/shared-fx.md` |
| 2026-12-24 | The shader collection is the project's main product. FX lab becomes the Shader bench. | `AGENTS.md` |
| 2026-12-24 | All cards share one layout and one set of controls. What the bench offers also shows in each toy's Dev sheet, in the same words. | `docs/standards/shared-fx.md` |
| 2026-12-24 | Smoke, gas and fire split by purpose, WebGPU first. | `docs/standards/shared-fx.md` |
| 2026-12-26 | The bench opens on a home page. All together and the three.js post card retire. | `shaderbench/AGENTS.md` |
| 2026-12-28 | Settings of one shared card sit in one closed group in a toy's Dev menu, never as a long flat list. | `docs/standards/controls.md` |
| 2026-12-29 | Model cards: Lens for layout and figures, Film for how settings are grouped. | `docs/build/shader-card.md` |

## Controls, type and sound

| Date | Decision | Rule |
|---|---|---|
| 2026-11-17 | Signal Stim is the one control bar; it is not a switch. | `docs/reference/bar.md` |
| 2026-11-25 | Star Chart plays sound by default. Prism (2026-12-13) and Sonder (2026-12-15) do too, quietly. All others start muted. | `docs/standards/code.md` |
| 2026-11-30 | Gabarito retires; B612 and Iosevka Term Slab stay. | `docs/standards/code.md` |
| 2026-11-30 | Help opens on the toy's quip, then the controls. | `docs/standards/controls.md` |
| 2026-12-06 | One set of keys, verbs and labels for all toys. | `docs/standards/controls.md` |
| 2026-12-13 | The Access and Calm group follows the toy's support flag. | `docs/reference/toys-json.md` |
| 2026-12-14 | Bar v5 is the standard look. The gates before play are parked. Every toy gets nudges as it is worked on. | `docs/reference/bar.md`, `docs/standards/nudges.md` |
| 2026-12-23 | Iosevka Charon is installed for S 4417 b's intro only. That intro may also use three script and mono fonts and Times New Roman. | `docs/standards/code.md` |
| 2026-12-27 | Costly light has the same switches in every toy, under Advanced graphics. | `docs/standards/controls.md` |
| 2026-12-28 | Iosevka Charon is the face for names, labels and the wordmark. Iosevka Term Slab stays for fixed-width text only. This replaces both rows above and the wordmark row under Look and UI. | `docs/standards/code.md`, `DESIGN.md` |

## Look and UI

| Date | Decision | Rule |
|---|---|---|
| 2026-11-09 | Signal is the intro that ships. | `DESIGN.md`, Intro |
| 2026-11-15 | The Wave divider parts the series; no counters. | `DESIGN.md`, Series divider |
| 2026-11-16 | The bars are redone from the start: one bar, no boxes, built from the intro's flash. It leaves after 8 s with no input, never sooner. | `docs/reference/bar.md` |
| 2026-11-17 | The toy's own accent inks the bar. Copy states facts, one instruction per help row. | `DESIGN.md`, Bar |
| 2026-11-23 | Dev is a popover, not a sheet, because the full sheet hid the toy. | `docs/reference/bar.md` |
| 2026-11-25 | The wordmark is Iosevka Term Slab; headings and writing are B612. | `DESIGN.md`, Typography |
| 2026-11-28 | One shared tray, taken from Star Chart's star tray. | `docs/reference/bar.md`, Tray |
| 2026-11-29 | A slash parts the bar's groups; a double slash comes before the main controls. Lab controls take the same voice as the bar. | `docs/reference/bar.md` |
| 2026-11-29 | Phones get a notice that mobile work is under way. | `docs/menu.md`, Mobile entry notice |
| 2026-11-30 | The style is named Signal Stim. A glyph at the stage's top leads back to the menu; this replaces the monogram and the notch. All UI runs at 30 fps. | `docs/reference/bar.md` |
| 2026-11-30 | The wheel scrolls slow and heavy on every page but Credits. Pages that are not toys share one header and footer. | `DESIGN.md`, Layout |
| 2026-12-01 | One hover for every button outside the bar. Handel Gothic is for numerals only. | `DESIGN.md` |
| 2026-12-06 | Black outlines are for the bar and the main menu bar only; every other text on a stage wears the soft halo. This replaces outlines on card labels, set the same day. | `DESIGN.md`, Stage Text Edge Rule |
| 2026-12-06 | One set of text roles for all toys: labels and heads in Iosevka, reading text in B612. | `DESIGN.md`, Text roles |
| 2026-12-07 | The flash beat is the standard for every menu that opens or shuts and every pick. Tray previews keep their colours. | `docs/reference/bar.md`, Beats |
| 2026-12-13 | Every Reset shows an arrow; every control with a tray shows a chevron. | `docs/reference/bar.md` |
| 2026-12-13 | One keycap family for the whole site, from the desk. One look for on-stage handles. | `DESIGN.md`, Keycaps and Handles |
| 2026-12-13 | A nudge is black or white, sits low in the stage and never shows on the intro. | `DESIGN.md`, Nudge Rule |
| 2026-12-14 | The drawn cursor is on trial on every page. The system cursor takes over when frames run long. | `DESIGN.md`, Cursors |
| 2026-12-14 | The intro's flash is Shutter. Nine layouts turn by the day. | `DESIGN.md`, Intro |
| 2026-12-14 | One set of type for text read off the stage. | `DESIGN.md`, Reading roles |
| 2026-12-15 | The menu allows five Re-rolls a day. | `docs/menu.md` |
| 2026-12-23 | How to play and Settings never scroll sideways: two columns at most, else stacked. | `docs/reference/bar.md` |

## How we work

| Date | Decision | Rule |
|---|---|---|
| 2026-11-16 | Rule files state the rule only, with no dates or quotes. | `docs/standards/agents.md` |
| 2026-11-23 | Agents do not start their own browser. | Replaced 2026-12-29, except on the Mac |
| 2026-12-07 | Each planet and moon keeps its own shader for now. | `docs/build/planetarium-moon.md` |
| 2026-12-13 | A visual handoff opens the toy itself; Tom does not start a server or look for the page. | `docs/standards/process.md` |
| 2026-12-13 | Kimi is out of use. Gemini is the only helper agent. | `docs/standards/delegation.md` |
| 2026-12-28 | Everything Tom has to look at comes with a link that opens it. | `docs/standards/process.md` |
| 2026-12-29 | Hidden browser checks are allowed in the cloud and on the Windows computer. The ban stands on the Mac. | `docs/standards/process.md` |
| 2026-12-29 | Dates and reasons live in this file. This replaces keeping them in the vault only. | `docs/standards/agents.md` |
| 2026-12-29 | The toy check blocks new faults only. Today's faults stand on a list that only gets shorter. | `docs/standards/process.md` |
| 2026-12-29 | A visible change to one toy may be built, then shown. The shell, the menu and shared effects still need Tom's yes first. | `docs/standards/process.md` |
| 2026-12-29 | Dépanneur is the model for a finished toy. | `docs/build/finish-toy.md` |
