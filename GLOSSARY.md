# Stimming

A directory of small interactive desk toys: one menu, and one self-contained page per toy on a shared shell.

## Shelves and menu

**Toy**:
One interactive page at `<id>/index.html` with an entry in `toys.json`.
_Avoid_: app, demo, page (for a toy)

**Main shelf**:
The toys Tom has vetted. Each has a number in `toys.json`.
_Avoid_: toy view, live shelf

**Lab**:
The shelf of toys that wait for Tom's vetting, shown at `?lab`.
_Avoid_: lab (for a workbench or a dev page)

**Workbench**:
A dev page that tunes shared parts, such as `shaderbench/`, `glasslab/`, `serieslab/` or `citylab/`. It is not a shelf. Its controls are Signal Stim parts (`DESIGN.md`, The Lab Voice Rule).
_Avoid_: lab

**Signal Dial**:
The default menu view (`./`): twelve main-shelf toys on a dial over a CRT picture (`shared/menu/dial.ts`, `docs/menu.md`).

**Clock**:
The menu view before the Signal Dial, now parked: twelve toys on a dial, with the tube in the middle.

**Tube**:
The picture in the middle of the dial: the toy in hand as a colour CRT image.
_Avoid_: tube (for the railgun sight's image tube; say "sight tube")

**Still**:
One 512 px picture of a main-shelf toy, shown in the tube and as the fallback when a toy cannot run.

**Loop**:
A 5 s clip of a toy that plays in the tube in place of its still.
_Avoid_: loop (for the frame loop or an icon's idle motion)

**Re-roll**:
A new deal of twelve toys on the dial.

**Series**:
A group of toys by place or theme. Each toy has one.

**Shot**:
The picture inside a series icon, in a hexagon ring.

**Tagline**:
The site's line under the wordmark.

## A toy page

**Stage**:
The area where the toy runs.
_Avoid_: stage (for the release stage, a load stage or an intro beat)

**Release stage**:
A toy's maturity mark in `toys.json`: alpha, beta or none.

**Signal Stim**:
The control bar style at the foot of the stage, formerly Bar v3 (renamed by Tom, 2026-11-30), built from the toy's `bar` spec (`shared/signal-core.js`, `shared/signal.js`). Bar v2, the corners shell before it, is gone (2026-11-30).
_Avoid_: Bar v3 (old name), v3 (alone), Signal (alone, in prose to visitors)

**Signal Stim Lite**:
The look of the intro's test strip and its menus: one dark row of small caps buttons with white pressed states. A dev-only style, named for dev talk (Tom, 2026-12-14). No public page uses it.

**Old bar**:
The earlier control bar under the stage. Gone since 2026-11-30: every page uses Signal Stim.
_Avoid_: v1, skeleton v1

**Sheet**:
A Signal Stim panel that opens on click: Settings, a choice list or How to play.
_Avoid_: sheet (for the icon sheet)

**Tray**:
A Signal Stim sheet that shows a toy's pieces as one ribbon of tiles, group by group (`shared/signal-tray.js`). Star Chart's star tray is the reference.
_Avoid_: picker, carousel

**Settings**:
The sheet for anyone who plays the toy: comfort, controls, performance.

**Dev**:
The tuning popover for the people who build the toy, shown only with `?dev`. In Signal Stim it is a popover at one side of the stage.

**Content zone**:
The writing under the stage: idea, making-of, changes and credits.
_Avoid_: vignette, annex, about

**Intro**:
The flash sequence that opens a toy page and shows its load progress.

**Intro beat**:
One timed step of the intro.

**Base beats**:
The shared timing that every intro look follows.
_Avoid_: Classic (for the beats)

**Flash box**:
The white box with the dark logo cut out, used in the intro and as the hover and press beat of every control. A held pick wears the toy's ink, not the flash box.

**Motto**:
A toy's short line under its name, in English and Dutch.
_Avoid_: tag

**Lab tag**:
The short label a Lab toy carries in its intro.
_Avoid_: tag, sub (in prose)

**Accent**:
A toy's own colour. In the intro it is the logo's ink.

## Builds and versions

**Fresh**:
A toy's one build at `index.html`. Classic builds (`legacy.html`) are gone (Tom, 2026-11-30).

**Port**:
A toy moves to a new base (library set, renderer or bar). The old page does not stay.

**Adopt**:
A toy takes a shared module and gives the same frame as before.
_Avoid_: port (for this)

**Same frame**:
Two builds whose pictures differ by 1/255 at most on a few pixels.

**Toy version**:
A toy's internal version string in `toys.json`. Nothing on screen shows it.
_Avoid_: version (alone)

**Site version**:
The menu's `0.N` number with its codename. It steps once per signed-off toy.
_Avoid_: version (alone)

**Signed off**:
Tom's mark on a finished toy (`data-done`). Only Tom gives it.
_Avoid_: done, approved

## Code

**Shell**:
The shared page frame every toy uses: `shared/stim.css` and `shared/stim.js`.

**Shared module**:
A JavaScript or TypeScript file in `shared/` that exports code. This names the packaging, not the code's role.
_Avoid_: module (for a Shader bench page; that is a card)

**Shader**:
GPU code that draws or computes something. It may be a reusable function, a full pass or a program with `main`.

**Part**:
A reusable shader or helper that contributes to an effect, but is not usually the complete visual behavior.

**Effect**:
A reusable visual behavior. It may be one module or a composition of shader parts and helpers. A shared effect is one that lives in `shared/`; it is the general word for any of them.

**Pass**:
One full-screen step of the frame: it reads one image and writes the next, such as `gradePass` or `flarePass`.

**Bundle**:
A shared API that groups parts designed to work together. Use a bundle when callers commonly need the complete behavior; keep useful parts independently usable. Only a composition is a bundle, such as `wetglass.js` or `waterscape.ts`.
_Avoid_: bundle (for any shared shader file; say shared effect)

**Model**:
One of two or more algorithms behind the same effect, picked by a row: the sea's Foam model (Analytic, Field or Fluid), Daytime's Sky (Scattering or Classic).

**Layer**:
An optional sub-effect that a bundle switches on, such as Spindrift or the foam fluid in `waterscape.ts`.

**Driver**:
CPU-side values or motion that coordinate one or more effects, such as `dayAt()`, `weather()` or `seaState()`.
_Avoid_: recipe (for a driver)

**System**:
A deliberate combination of effects under a shared contract. Do not call every related file a system.

**Runner**:
Infrastructure that owns a frame and wires effects into it, such as `shared/environment.js`.

**Kit**:
A set of reusable pieces that are not an effect: infrastructure (`shared/gl.js`), UI parts (the catalog kit) or model parts (Megacity's near kit).
_Avoid_: kit (for an effect, such as Flare's Lens Sim, or for the shared effects as a whole)

**Copy**:
A toy's own version of an effect that a shared module provides. Shader bench's Copies tab lists them; `tools/stackaudit.mjs` names them `handRolled`.
_Avoid_: hand-rolled, own copy (in prose)

Rules and examples: `docs/standards/shared-fx.md`.

**Stack type**:
The kind of renderer a toy uses: Sketch, Shader, Environment, Scene or Compute.
_Avoid_: tier

**Reference toy**:
The toy that proves a stack type or a shared module first.

**Waterscape**:
The shared water bundle, `shared/waterscape.ts`: FFT waves, the surface, the recipe, the sky it reflects, and its layers (foam field, foam fluid, Spindrift). Flare Stack, Albedo and the Shader bench Water card run it. Its parts keep their `ocean-*` names. Not `shared/water.js`, an older stand-alone water shader.
_Avoid_: seascape, the ocean shader

**Catalog kit**:
The shared card, article, zoom rail and turn clock for space toys (`shared/catalog/`).
_Avoid_: info panel

**Quality**:
The site-wide graphics choice, High or Standard.

**Detail**:
Quality joined with the slow-frame watch: High, Standard or Low.

## Shader bench

**FX lab**:
The Shader bench's name until 2026-12-24 (Tom: "We will be renaming the FX card shared bench ... to the shader bench"). `fxlab/` redirects to `shaderbench/`.
_Avoid_: FX lab, FX card (in new text)

**Card**:
One Shader bench page for one effect or bundle, such as Ocean, Camera or Glow.
_Avoid_: module (for a card)

**Root**:
A card knob that maps straight to a module value (`isRoot()` in `shaderbench/cards.js`).
_Avoid_: module root

**Preset**:
A named set of knob values. A toy preset is the set one toy passes, such as Train Ride's glass values.
_Avoid_: call (for values), look, pick

**Call**:
An entry function of a module, such as `flFlare`, `flBuoy` or `flLens`.

**Signal**:
A value that passes between shared modules, with one name, one unit and one form (`shared/signals.ts`): `sun`, `wind`, `cover`.
_Avoid_: a module's own uniform name (for the value between modules)

**System**:
A named set of shared modules that work together, each optional, such as Sky and weather (`shared/system-skyweather.ts`) and Smoke, gas and fire (`shared/system-smokefire.ts`). A toy joins the modules it made.
_Avoid_: stack, combo, preset (for a set of modules)

**Wiring**:
The card tab that shows what a module takes, what it gives and what it works with.

**Family**:
A group of effects that do the same visual job, for the effect catalogue: Post, Atmosphere, Weather, Volume, Surface, Light, Simulation, Pattern or Camera.
