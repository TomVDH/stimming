# Fruit source

TypeScript. `tools/build.mjs` bundles `main.ts` to `../dist/main.js`; `index.html` loads that bundle.
Run `npm run dev` from the repo root, then open <http://localhost:8000/fruit/>.

## Modules

| Module | Holds |
|---|---|
| `main.ts` | The scene, controls, slicing, pieces and frame loop |
| `half.ts` | Half meshes, cut faces, materials and shared mesh helpers |
| `fruits.ts` | The fruit registry |
| `kiwi.ts` to `fig.ts` | The ten direct-choice fruit definitions |
| `harvest.ts` | Lemon, mango, avocado, papaya and coconut |
| `harvest-shapes.ts` | Continuous harvest fruit coordinates |
| `glsl.ts` | Shared shader chunks |
| `skin-surface.ts` | Procedural skin shading |
| `arils.ts` | Pomegranate arils and passion fruit sacs |
| `fuzz.ts` | Fuzz ribbons and rambutan spines |
| `gesture.ts` | Gesture limits and flick recognition |
| `piece-physics.ts` | Contact resolution for fruit pieces |
| `bits.ts` | Loose arils, pulp sacs and seeds |
| `juice.ts` | Flying juice drops |
| `puddle.ts` | Juice flow, floor shading and planar reflection |
| `post.ts` | Depth of field, bloom and the final grade |
| `sound.ts` | Fruit sound voices |
| `tray.ts` | Fruit ribbon previews and their asset URLs |
| `preview.ts` | Preview-strip baking |

## Assets and checks

- `tray.ts` resolves `../tray.css` and `../previews/` from the bundle in `dist/`.
- Strict TypeScript. Run `npm run check` from the repo root.
- Run the module tests with `node --test tests/fruit-*.test.mjs`.
