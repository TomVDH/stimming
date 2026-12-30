# Build plan: a shared effect and its card

Makes or extends one shared effect in `shared/`, with its card on the Shader bench.
Rules: `docs/standards/shared-fx.md`. Code for each way to use a module: `docs/reference/shader-bench.md`.
Models: the Lens card for layout and figures, the Film card for how settings are grouped.

## 1. Look first

- Search `shared/AGENTS.md`, the cards (`shaderbench/`) and `docs/reference/shader-use.md` (toys that use it, and own copies).
- An effect that exists gets an extension, not a second module.
- Make the bean, under epic `stimming-sluc`. Say what the picture gains and which toy takes it first.
- **Done when** Tom has said yes.

## 2. The front

The front is data: knobs, defaults, role and wiring. It loads no renderer.

```ts
// shared/haze-fx.ts
import type { FxSpec } from './fx-spec.js';

const D = { amount: 0.4, height: 600 };

export const HAZE_FX = {
  id: 'haze', group: 'Haze', defaults: D,
  role: 'effect',
  // Signal: the module's own call that takes it.
  takes: { haze: 'set({ amount })', key: 'light(dir)' },
  partners: ['weather', 'daytime'],
  neutral: { amount: 0 },
  rows: [
    // key, label, low, high, step, default, tip
    ['amount', 'Strength', 0, 1, 0.01, D.amount, 'Light lost per km, as a share of full haze.'],
    ['height', 'Height', 50, 3000, 10, D.height, 'Haze thins to nothing above this height.'],
  ],
  backends: { webgpu: 'haze-tsl.js', webgl2: 'haze.js' },
} as const satisfies FxSpec;
```

- Labels, units and tips: `docs/standards/shared-fx.md`, Controls. `sections` groups the knobs.
- **Copy from** `shared/lens-fx.ts`.
- **Done when** every knob has a label, a range, a default, a neutral value and a tip.

## 3. The effect

- WebGPU in TSL first, then the WebGL2 half from the same front. Both draw the same picture.
- Shape: `({ THREE, TSL, renderer }, options)` in, `{ set, take(now, dt), step?, draw?, dispose }` out. With `take()` it joins a system with no adapter.
- A signal that does not exist yet goes in `shared/signals.ts`, with a driver that gives it.
- Few and small shaders. A knob at neutral costs nothing (`docs/standards/code.md`, Loading).
- **Copy from** `shared/flare-tsl.ts` and its WebGL2 half `shared/flare.js`.
- **Done when** both backends draw it and it compiles before its first frame.

## 4. Register it

- A `.ts` file goes in four places: `tools/build.mjs`, `shared/tsconfig.json`, the root `tsconfig.json`, `.gitignore`.
- One line in `shared/AGENTS.md`. Longer notes go in `docs/reference/shared/<module>.md`.
- **Done when** `npm run build` and `npm run check` pass.

## 5. The card

- Its data in `BENCH` in `shaderbench/cards.js`; its picture in `shaderbench/<name>bench.js` with `make(canvas, ctx)`; its module in `FX` in `tools/stackaudit.mjs`. Rules: `shaderbench/AGENTS.md`.
- It opens on Albedo. An effect that cannot be judged there has its own scene.
- Every knob comes from the front. The card writes words only for its test scene.
- **Copy from** the `lens` entry in `shaderbench/cards.js`.
- **Done when** the card shows the picture, Compare, Tune, Wiring and Toys.

## 6. Groups and figures

- Groups follow the way light travels or the effect grows. Each has a Reset to neutral. Test scene comes last.
- A pick that brings its own settings shows them in one marked block under it.
- A setting that a number does not explain gets a figure, drawn from the module's own maths.
- **Copy from** the `film` entry in `shaderbench/cards.js` for groups, `shaderbench/figs.js` for figures.
- **Done when** a group at Reset leaves the picture alone.

## 7. Check

- Write the references again: `node tools/stackaudit.mjs --write`, `node tools/benchuse.mjs`, `node tools/benchdocs.mjs`.
- `node --test tests/fx-standard.test.mjs tests/shaderbench-wiring.test.mjs tests/benchdocs.test.mjs`, then `npm test`. Add nothing to an `OWED` list.
- Open the card in a browser on both backends: clean console, each knob moves the picture.
- **Done when** all pass.

## 8. Hand over

- Send Tom the link: `http://localhost:8000/shaderbench/?m=<card>`. He judges the look.
- Then one toy adopts it, in that toy's chat (`finish-toy.md`, step 4). No toy keeps its old copy.
- **Done when** that toy uses it and Tom has seen both.
