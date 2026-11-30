// Load order: world/land runs first.
import './land.ts';
import * as THREE from 'three';
import { f8 } from './base.ts';
import { OUTU } from './land.ts';

/* Land tiles: the land's colour and normal, baked into textures that scroll with the train. */
// Five tiles, each four times coarser and wider than the last: [texel in metres, columns, rows].
// A tile spans columns * texel along the line, centred on the eye, and rows * texel out from the line.
// Columns wrap: as the train moves, only the columns that come into reach are baked.
export const CAS = [[0.125, 2048, 512], [0.5, 2048, 512], [2, 2048, 512], [8, 2048, 512], [32, 2048, 576]];
export const tiles = CAS.map(([s, W, H]) => {
  const mk = (type: THREE.TextureDataType) => new THREE.WebGLRenderTarget(W, H, { type, depthBuffer: false, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, wrapS: THREE.RepeatWrapping, anisotropy: 8 });
  // a: colour as its square root, and the back-light glow. b: normal x and z, sky cover, shore distance.
  return { s, W, H, lo: 0, hi: 0, a: mk(THREE.UnsignedByteType), b: mk(THREE.HalfFloatType) };
});
tiles.forEach((t, k) => { (OUTU as Record<string, THREE.IUniform>)['tA' + k] = { value: t.a.texture }; (OUTU as Record<string, THREE.IUniform>)['tB' + k] = { value: t.b.texture }; });
// The land shader's lookup: the finest tile that holds the point, eased into the next one at its rim.
const tileTap = (k: number, v: string) => { const [s, W, H] = CAS[k], sc = `vec2(${f8(1 / (W * s))}, ${f8(1 / (H * s))})`; return `a${v} = textureGrad(tA${k}, p * ${sc}, gxa * ${sc}, gya * ${sc}); b${v} = textureGrad(tB${k}, p * ${sc}, gx * ${sc}, gy * ${sc});`; };
export const LANDTILE = /* glsl */`
${CAS.map((c, k) => `uniform sampler2D tA${k}, tB${k};`).join('\n')}
// blur widens the colour's filter; the normal keeps its own.
void landTile(vec2 xz, float blur, out vec4 a, out vec4 b) {
  // p runs along the line and out from it; its screen gradients set the filter for every tile.
  vec2 p = vec2(xz.x, -xz.y), gx = dFdx(p), gy = dFdy(p), gxa = gx * blur, gya = gy * blur;
  float ax = abs(xz.x - uCamX), t = -xz.y;
  vec4 a2, b2;
  ${CAS.slice(0, -1).map(([s, W, H], k) => { const X = W * s / 2, Z = H * s; return `if (ax < ${f8(X * 0.94)} && t < ${f8(Z * 0.94)}) {
    ${tileTap(k, '')}
    float w = max(smoothstep(${f8(X * 0.8)}, ${f8(X * 0.94)}, ax), smoothstep(${f8(Z * 0.8)}, ${f8(Z * 0.94)}, t));
    if (w > 0.0) { ${tileTap(k + 1, '2')} a = mix(a, a2, w); b = mix(b, b2, w); }
    return;
  }`; }).join('\n  ')}
  ${tileTap(CAS.length - 1, '')}
}`;
