// Crop blades with no per-instance buffers. instanceIndex picks a 1 m world cell around the focus.
import * as THREE from 'three/webgpu';
import {
  instanceIndex, float, vec2, vec3, uniform, texture, hash, floor, select, color, mix, sin, cos,
  mx_noise_float, positionGeometry, smoothstep, transformNormalToView, normalize, cameraPosition, varying,
} from 'three/tsl';
import { HALF } from '../sim/grid.ts';
import { CROP_HEIGHT } from '../geom/crops.ts';
import { PALETTE } from './palette.ts';
import { uSimTime } from './simtime.ts';
import { toyMaterial } from './materials.ts';
import { NO_AO_LAYER } from './pipeline.ts';
import { qualityFor } from '../engine/quality.ts';
import type { TierName } from '../engine/quality.ts';
import type { TerrainView } from './terrain.ts';
import type { GroundView } from './groundtex.ts';
import type { World } from '../sim/world.ts';

interface CropsOpts {
  tier?: TierName;
  terrainView: TerrainView;
  getFocus: () => [number, number];
  // Without a camera the blades always draw.
  camera?: THREE.Camera | null;
  ground?: GroundView | null;
}

// One tapered blade: two quads and a tip; y runs 0 to 1, x is half the width.
function bladeGeometry() {
  const w = 0.05;
  const pos = [-w, 0, 0, w, 0, 0, -w * 0.7, 0.5, 0, w * 0.7, 0.5, 0, 0, 1, 0];
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('normal', new THREE.Float32BufferAttribute(new Array(15).fill(0).map((_, i) => (i % 3 === 2 ? 1 : 0)), 3));
  geo.setIndex([0, 1, 3, 0, 3, 2, 2, 3, 4]);
  return geo;
}

// Blades grow in between these camera distances, in metres.
const GROW = { none: 260, full: 140 };
// The distance from a point to a box, 0 inside it.
export function boxDistance(p: THREE.Vector3Like, lo: THREE.Vector3Like, hi: THREE.Vector3Like) {
  const d = (k: 'x' | 'y' | 'z') => Math.max(lo[k] - p[k], 0, p[k] - hi[k]);
  return Math.hypot(d('x'), d('y'), d('z'));
}

export function createCropsView(scene: THREE.Object3D, world: World, { tier = 'high', terrainView, getFocus, camera = null, ground: atlas = null }: CropsOpts) {
  const count = qualityFor('toy', tier).blades;
  const W = Math.round(Math.sqrt(count));
  const uOrigin = uniform(new THREE.Vector2());
  const heightNode = texture(terrainView.heightTexture());
  const luNode = texture(terrainView.landuse);

  const i = float(instanceIndex);
  const cell = uOrigin.add(vec2(i.mod(W), floor(i.div(W))));
  // Hash the world cell, not the index, so blades stay put as the window moves.
  const seed = cell.x.mul(12.9898).add(cell.y.mul(78.233));
  const jx = hash(seed), jz = hash(seed.add(17.1)), jr = hash(seed.add(31.7)), js = hash(seed.add(5.3));
  const wp = cell.add(vec2(jx, jz));
  const uv = wp.add(HALF).div(2 * HALF);
  const ground = heightNode.sample(uv).x;
  const cls = luNode.sample(uv).x.mul(255).round();
  const h = select(cls.equal(1), float(CROP_HEIGHT[1]), select(cls.equal(2), float(CROP_HEIGHT[2]), select(cls.equal(3), float(CROP_HEIGHT[3]), select(cls.equal(4), float(CROP_HEIGHT[4]), float(0)))));
  const inSlab = smoothstep(HALF - 1, HALF - 3, wp.x.abs()).mul(smoothstep(HALF - 1, HALF - 3, wp.y.abs()));
  // Blades are sub-pixel from afar, so they grow in only near the camera.
  const near = smoothstep(GROW.none, GROW.full, vec3(wp.x, ground, wp.y).sub(cameraPosition).length());
  // Blasts flatten and burn the crop where the ground atlas says so.
  const gA = atlas ? texture(atlas.a).sample(uv) : vec3(0, 0, 0);
  const standing = float(1).sub(gA.z.mul(0.85)).mul(float(1).sub(gA.x.mul(0.95)));
  const height = standing.mul(h).mul(js.mul(0.4).add(0.8)).mul(inSlab).mul(near).mul(select(ground.greaterThan(0.2), float(1), float(0)));

  const p = positionGeometry;
  const ang = jr.mul(Math.PI * 2);
  // Wind bends the upper blade; the base stays planted.
  const gust = mx_noise_float(vec3(wp.x.mul(0.04).add(uSimTime.mul(0.35)), 0, wp.y.mul(0.04))).mul(0.45).add(0.15);
  const bend = gust.mul(p.y.mul(p.y)).mul(height);
  // A blade with no height collapses to a point.
  // A flat blade with width leaks sliver pixels through MSAA.
  const alive = select(height.greaterThan(0.01), float(1), float(0));
  const wide = p.x.mul(near).mul(2.5).mul(alive);
  const x = wide.mul(cos(ang)).add(bend);
  const z = wide.mul(sin(ang)).add(bend.mul(0.4));
  const mat = toyMaterial({ roughness: 0.8, aoAttr: false });
  mat.side = THREE.DoubleSide;
  mat.positionNode = vec3(wp.x.add(x), ground.add(p.y.mul(height)), wp.y.add(z));
  // Up-facing normals give fields a soft, even sheen.
  mat.normalNode = transformNormalToView(normalize(vec3(0.15, 1, 0.1)));
  const crop = select(cls.equal(1), color(PALETTE.wheat), select(cls.equal(2), color(PALETTE.pasture), select(cls.equal(3), color(PALETTE.rapeseed), color(PALETTE.corn))));
  mat.colorNode = mix(mix(crop.mul(0.55), crop.mul(1.08), p.y), color('#2A2420'), varying(gA.x, 'vBurnt'));

  const mesh = new THREE.Mesh(bladeGeometry(), mat);
  mesh.count = count;
  mesh.frustumCulled = false;
  mesh.castShadow = false;
  mesh.receiveShadow = true;
  mesh.name = 'crops';
  // 262k blades would double their cost in the AO prepass.
  mesh.layers.set(NO_AO_LAYER);
  scene.add(mesh);

  // The land's height range; a crater or a slide changes it.
  const lo = new THREE.Vector3(), hi = new THREE.Vector3();
  let heights: THREE.Texture | null = null;
  function landRange() {
    heights = terrainView.heightTexture();
    lo.y = Infinity;
    hi.y = -Infinity;
    for (const h of world.terrain.h) { if (h < lo.y) lo.y = h; if (h > hi.y) hi.y = h; }
  }

  return {
    mesh,
    // Crops read the live atlas and heights; nothing to clear.
    reset() {},
    sync() {
      const [fx, fz] = getFocus();
      uOrigin.value.set(Math.floor(fx) - W / 2, Math.floor(fz) - W / 2);
      heightNode.value = terrainView.heightTexture();
      if (!camera) return;
      if (heights !== heightNode.value) landRange();
      lo.x = uOrigin.value.x; hi.x = lo.x + W + 1;
      lo.z = uOrigin.value.y; hi.z = lo.z + W + 1;
      // Past this distance no blade has any height, so the draw is skipped.
      mesh.visible = boxDistance(camera.position, lo, hi) < GROW.none;
    },
    dispose() { scene.remove(mesh); mesh.geometry.dispose(); mat.dispose(); },
  };
}

export type CropsView = ReturnType<typeof createCropsView>;
