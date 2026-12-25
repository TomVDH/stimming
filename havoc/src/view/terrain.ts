// Terrain mesh displaced from a 768x768 texture: height, normal x, normal z, cavity.
import * as THREE from 'three/webgpu';
import { texture, positionGeometry, positionWorld, vec2, vec3, float, varying, transformNormalToView, mix, smoothstep, color, mx_noise_float, max, sqrt, select, fwidth, hash, step, sin, cos } from 'three/tsl';
import { landuseTexture } from './landuse.ts';
import { FINE, HALF } from '../sim/grid.ts';
import { PALETTE } from './palette.ts';
import { toyMaterial } from './materials.ts';
import { uSimTime } from './simtime.ts';
import { fxLook } from './fxlook.ts';
import { qualityFor } from '../engine/quality.ts';
import type { TierName } from '../engine/quality.ts';
import type { GroundView } from './groundtex.ts';
import type { NightLight } from './nightlight.ts';
import type { F, V3 } from './tsl.ts';
import type { World } from '../sim/world.ts';

interface TerrainOpts {
  renderer: THREE.WebGPURenderer;
  tier?: TierName;
  ground?: GroundView | null;
  night?: NightLight | null;
}

const N = FINE.n;
// Newer than the ES2023 typings; the code below checks that it exists.
declare const Float16Array: (new (data: ArrayLike<number>) => { buffer: ArrayBuffer }) | undefined;

export function terrainTextureData(h: Float32Array, out = new Float32Array(N * N * 4)) {
  const c2 = 2 * FINE.cell;
  for (let iz = 0; iz < N; iz++) {
    const up = Math.max(iz - 1, 0) * N, dn = Math.min(iz + 1, N - 1) * N, row = iz * N;
    for (let ix = 0; ix < N; ix++) {
      const l = h[row + Math.max(ix - 1, 0)], r = h[row + Math.min(ix + 1, N - 1)];
      const u = h[up + ix], d = h[dn + ix], c = h[row + ix];
      const nx = -(r - l) / c2, nz = -(d - u) / c2, len = Math.sqrt(nx * nx + 1 + nz * nz);
      const i = (row + ix) * 4;
      out[i] = c;
      out[i + 1] = nx / len;
      out[i + 2] = nz / len;
      // Positive cavity marks valleys and creases for darkening.
      out[i + 3] = Math.max(-1, Math.min(1, ((l + r + u + d) / 4 - c) * 1.5));
    }
  }
  return out;
}

export function makeFieldTexture(data: Float32Array, size: number, filterable: boolean) {
  let tex: THREE.DataTexture;
  if (filterable) {
    tex = new THREE.DataTexture(data, size, size, THREE.RGBAFormat, THREE.FloatType);
  } else {
    // Half floats always filter; precision is enough for display.
    const half = typeof Float16Array !== 'undefined'
      ? new Uint16Array(new Float16Array(data).buffer)
      : Uint16Array.from(data, (v) => THREE.DataUtils.toHalfFloat(v));
    tex = new THREE.DataTexture(half, size, size, THREE.RGBAFormat, THREE.HalfFloatType);
  }
  tex.magFilter = THREE.LinearFilter;
  tex.minFilter = THREE.LinearFilter;
  tex.wrapS = tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.generateMipmaps = false;
  tex.needsUpdate = true;
  return tex;
}

// Beach sand that darkens with depth; the water volume draws the same bed.
export const seabedColour = (h: F) => mix(color(PALETTE.sand), color(PALETTE.sand).mul(0.55), smoothstep(-0.5, -20, h));

export function createTerrainView(scene: THREE.Object3D, world: World, { renderer, tier = 'high', ground = null, night = null }: TerrainOpts) {
  const segs = qualityFor('toy', tier).terrainSegs;
  const filterable = renderer.hasFeature('float32-filterable');
  const data = terrainTextureData(world.terrain.h);
  let tex = makeFieldTexture(data, N, filterable);

  const geo = new THREE.PlaneGeometry(2 * HALF, 2 * HALF, segs - 1, segs - 1);
  geo.rotateX(-Math.PI / 2);

  const mat = toyMaterial({ roughness: 0.95, aoAttr: false });
  const texNode = texture(tex);
  const p = positionGeometry;
  // Row 0 of the texture is the north edge, z = -768.
  const tuv = vec2(p.x.add(HALF).div(2 * HALF), p.z.add(HALF).div(2 * HALF));
  mat.positionNode = vec3(p.x, texNode.sample(tuv).x, p.z);

  const vUv = varying(tuv, 'vTerrainUv');
  const t = texNode.sample(vUv);
  const ny = sqrt(max(float(0), float(1).sub(t.y.mul(t.y)).sub(t.z.mul(t.z))));
  mat.normalNode = transformNormalToView(vec3(t.y, ny, t.z));

  const h = t.x;
  const grain = mx_noise_float(vec3(positionWorld.x.mul(0.02), 0, positionWorld.z.mul(0.02))).mul(0.5).add(0.5);
  let c = mix(color(PALETTE.grass), color(PALETTE.pasture), grain);
  const rocky = max(smoothstep(0.92, 0.8, ny), smoothstep(110, 150, h).mul(0.6));
  c = mix(c, color(PALETTE.rock), rocky);

  // Fields: crop colour, a per-field tint, rows that fade before they alias.
  const luTex = landuseTexture(world.layout);
  const lu = texture(luTex).sample(vUv);
  const cls = lu.x.mul(255).round();
  const pick = (k: '' | 'B') => select(cls.equal(1), color(PALETTE[`wheat${k}`]), select(cls.equal(2), color(PALETTE[`pasture${k}`]), select(cls.equal(3), color(PALETTE[`rapeseed${k}`]), select(cls.equal(4), color(PALETTE[`corn${k}`]), color(PALETTE[`plough${k}`])))));
  // Each field takes its own point in its crop range, like quilt fabric.
  const fid = lu.y.mul(255).round();
  const crop = mix(pick(''), pick('B'), hash(fid.add(0.37)));
  const tint = hash(fid).sub(0.5).mul(0.14).add(1);
  const rowA = lu.w.mul(Math.PI);
  const rowCoord = positionWorld.x.mul(cos(rowA)).add(positionWorld.z.mul(sin(rowA)));
  const rows = sin(rowCoord.mul((2 * Math.PI) / 2.4)).mul(0.08).mul(smoothstep(1.2, 0.4, fwidth(rowCoord))).mul(select(cls.equal(2), float(0), float(1)));
  const verge = smoothstep(1.5, 0.3, lu.z.mul(255 / 8));
  // Tramlines every 12 m survive at distance; noise patches vary ripeness.
  const tram = sin(rowCoord.mul((2 * Math.PI) / 12)).smoothstep(0.86, 0.99).mul(0.14).mul(select(cls.equal(2), float(0), float(1)));
  const patch = mx_noise_float(vec3(positionWorld.x.mul(0.035), lu.y.mul(255), positionWorld.z.mul(0.035))).mul(0.12);
  const field = crop.mul(tint).mul(rows.add(1)).mul(float(1).sub(tram)).mul(patch.add(1)).mul(float(1).sub(verge.mul(0.25)));
  c = mix(c, field, step(0.5, cls).mul(smoothstep(0.8, 0.9, ny)));
  c = mix(c, seabedColour(h), smoothstep(1.6, 0.6, h));
  // Embers glow under the night light.
  let burning: V3 | null = null;
  if (ground) {
    const ga = texture(ground.a).sample(vUv), gb = texture(ground.b).sample(vUv);
    // Flattened grass lies down and shows paler stems.
    c = mix(c, c.mul(1.12).add(vec3(0.05, 0.04, 0)), ga.z.mul(0.45));
    // Noise ragged-edges the scorch; ash dusts it grey.
    const ragged = mx_noise_float(positionWorld.mul(0.09)).mul(0.25);
    const burn = smoothstep(ragged.add(0.15), ragged.add(0.55), ga.x);
    c = mix(c, color('#2A2420'), burn.mul(0.93));
    c = mix(c, color('#9A948C'), gb.w.mul(0.8));
    // Wet ground darkens and turns glossy.
    c = c.mul(float(1).sub(ga.y.mul(0.4)));
    mat.roughnessNode = mix(float(0.95), float(0.15), ga.y);
    const flicker = mx_noise_float(vec3(positionWorld.x.mul(0.3), uSimTime.mul(1.2), positionWorld.z.mul(0.3))).mul(0.5).add(0.5);
    // Embers show as sparse hot spots, not an even glow.
    // Noise dips a hair below 0; pow of a negative base is NaN, and bloom spreads it.
    const spots = flicker.max(0).pow(4);
    burning = fxLook.emberColour.mul(burn.mul(ga.x).mul(ga.x)).mul(spots).mul(ground.uEmber).mul(fxLook.emberGlow);
    mat.emissiveNode = burning;
  }
  const cav = t.w;
  c = c.mul(float(1).sub(max(cav, 0).mul(0.45))).mul(float(1).add(max(cav.negate(), 0).mul(0.08)));
  mat.colorNode = c;
  // Lamps and windows light the ground at night.
  if (night) mat.emissiveNode = (burning ?? vec3(0, 0, 0)).add(night.light(c, vUv));

  const mesh = new THREE.Mesh(geo, mat);
  mesh.receiveShadow = true;
  mesh.castShadow = true;
  // LO keeps hill shadows off the shadow pass.
  mesh.userData.caster = 'terrain';
  mesh.frustumCulled = false;
  scene.add(mesh);

  return {
    mesh,
    heightTexture: () => tex,
    landuse: luTex,
    // Reset restored the heights; upload them again.
    reset() { world.terrain.dirty = { x0: 0, z0: 0, x1: N - 1, z1: N - 1 }; },
    sync() {
      const tr = world.terrain;
      if (!tr.dirty) return;
      terrainTextureData(tr.h, data);
      const fresh = makeFieldTexture(data, N, filterable);
      texNode.value = fresh;
      tex.dispose();
      tex = fresh;
      tr.dirty = null;
    },
    dispose() {
      luTex.dispose();
      scene.remove(mesh);
      geo.dispose();
      mat.dispose();
      tex.dispose();
    },
  };
}

export type TerrainView = ReturnType<typeof createTerrainView>;
