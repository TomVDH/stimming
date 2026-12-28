// The front of Surfaces: the knobs of surfaces.ts and surfaces-outdoor.ts, and no renderer.
import type { FxSpec } from './fx-spec.js';

const D = { relief: 1, wear: 1, cracks: 1, fade: 0, pools: 0.5, lit: 1, glint: 0.65, haze: 0.6, leafRim: 1, leafDensity: 0.55, leafCrown: 0.8 };
export const SURFACES_FX = {
  id: 'surfaces', group: 'Surfaces', defaults: D,
  role: 'part',
  takes: { wet: 'set({ pools })', key: 'leafCard({ key })' },
  example: { name: 'Leaf cards', code: `import { makeOutdoor, leafMap } from '../shared/surfaces-outdoor.js';
const S = makeOutdoor(TSL);
// 'sprigs' holds four pictures, two by two; each card's uv takes one.
const map = await leafMap(THREE, TSL, 'twig');
const key = TSL.uniform(new THREE.Vector3());
const leaf = S.leafCard({ map, key, uv: TSL.uv(),
  color: TSL.vec3(0.08, 0.19, 0.035),
  // True when the mesh's normals point out from the crown's middle.
  crown: false });
const material = new THREE.MeshStandardNodeMaterial();
material.side = THREE.DoubleSide;
material.colorNode = leaf.color;
material.normalNode = leaf.bump;
material.maskNode = leaf.mask;
material.roughnessNode = leaf.roughness;
// Update with the world-space direction to the light.
key.value.fromArray(env.now.key);
// On teardown: map.value.dispose(); material.dispose();` },
  partners: ['daytime', 'wetground', 'screenlight'],
  neutral: { relief: 0, wear: 0, cracks: 0, pools: 0, lit: 0, leafRim: 0, leafCrown: 0 },
  units: { relief: [1, '\u00d7', 2], wear: [1, '\u00d7', 2], cracks: [100, ' %', 0], fade: [100, ' %', 0], pools: [100, ' %', 0], lit: [1, '\u00d7', 1], glint: [1, '\u00d7', 2], haze: [100, ' %', 0], leafRim: [1, '×', 2], leafDensity: [100, ' %', 0], leafCrown: [100, ' %', 0] },
  rows: [
    ['relief', 'Relief', 0, 3, 0.01, D.relief, 'How deep joints, grain and stones look.'],
    ['wear', 'Wear', 0, 2, 0.01, D.wear, 'Dirt, stains, chips and faded paint.'],
    ['cracks', 'Cracks', 0, 1, 0.01, D.cracks, 'How much of the cracks in old asphalt shows.'],
    ['fade', 'Fade', 0, 1, 0.01, D.fade, 'The age of the asphalt. 0 is fresh and black, 1 is pale grey with a net of cracks.'],
    ['pools', 'Standing water', 0, 1, 0.01, D.pools, 'How far rain fills the low middle of the asphalt. 0 is dry.'],
    ['lit', 'Lit windows', 0, 12, 0.1, D.lit, 'The number of tower windows with light. 1 is early evening.'],
    ['glint', 'Light size', 0.3, 1.5, 0.01, D.glint, 'How much of a tower window its light fills. 1 is the whole pane.'],
    ['haze', 'Light blur', 0, 1, 0.01, D.haze, 'How soft the edge of each window light is.'],
    ['leafRim', 'Leaf rim', 0, 3, 0.01, D.leafRim, 'Brightens leaf edges when the light is behind them.'],
    ['leafDensity', 'Leaf density', 0, 1, 0.01, D.leafDensity, 'Keeps more of each leaf at a distance and closes small gaps.'],
    ['leafCrown', 'Crown shade', 0, 1, 0.01, D.leafCrown, 'Shades the cards of a tree as one round crown. 0 shades each card alone.'],
  ],
  sections: [['Surface', ['relief', 'wear', 'cracks', 'fade']], ['Water', ['pools']], ['Windows', ['lit', 'glint', 'haze']], ['Leaf cards', ['leafRim', 'leafDensity', 'leafCrown']]],
} as const satisfies FxSpec;
export type SurfacesValues = { -readonly [K in keyof typeof D]: number };
