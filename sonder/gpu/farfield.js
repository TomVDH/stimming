// @ts-check
// Sonder on WebGPU: the far field, the towers past the near ones, and their red beacons.
// The GLSL twin is the far field of makeField in sonder/field.js.
// field.js exports no layout, so the scatter below follows it line by line.
// The ground belongs to shore.js; farcity.js builds the horizon city.
import { vanTowerFar, baysAt, VAN_TOWERS, VAN_PAINT, FLOOR_H } from '../../shared/megacity/vancouver.js';
import { NEAR, FIELD, TIERS } from '../field.js';
import { makeFar, farGeometry } from './far.js';
import { makeFarCity } from './farcity.js';

/** The far ring is cut into this many slices, each its own mesh. */
const SLICES = 16;

function rng(seed) {
  let a = seed >>> 0;
  return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t ^= t + Math.imul(t ^ (t >>> 7), 61 | t); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
// True where a slot's texel is a real window of one of the faces.
const windowsOf = faces => (f, c) => faces.some(fc => c >= fc.col0 && c < fc.col0 + fc.cols.length && f < fc.floors && baysAt(fc, f)[c - fc.col0].kind !== 'wall');

/**
 * @param {any} THREE three/webgpu
 * @param {any} T three/tsl
 * @param {Record<string, any>} U Shared uniforms; far.js and the beacons read them.
 * @param {{ book: any, hero?: { x: number, z: number }, keep?: (o: any) => any, tier?: keyof typeof TIERS, life?: any, seed?: number, glassU?: Record<string, { value: any }>, city?: boolean }} opts
 * life: from makeLife; the far windows join it. glassU: the records of rooms.js.
 */
export function makeFarField(THREE, T, U, { book, hero = NEAR[0], keep = o => o, tier = 'high', life = null, seed = 604, glassU, city = true }) {
  const { Fn, float, vec2, vec3, vec4, select, mix, exp, sin, smoothstep, clamp, pow, max, length, attribute, positionLocal, modelViewMatrix, cameraProjectionMatrix, screenSize } = T;
  const group = new THREE.Group();
  const far = makeFar(THREE, T, U, { book, paint: { ...VAN_PAINT, span: VAN_PAINT.spandrel }, glassU });
  const r = rng(seed);

  /* ---------- where the towers stand ---------- */
  // Towers scatter in clusters with gaps, not in rows.
  const spots = [], blob = (x, z) => Math.sin(x * 0.011 + 1.7) * Math.cos(z * 0.008 - 0.4) + 0.6 * Math.sin((x + z) * 0.019);
  const gridAt = (x, z) => 0.5 * Math.sin(x * 0.0045 + 0.8) * Math.cos(z * 0.0031 + 0.3) + 0.25 * Math.sin(z * 0.006);
  for (let tries = 0; tries < 9000 && spots.length < 400; tries++) {
    // One third of a ring round the hero; two turned copies close it.
    const R = 235 + (FIELD.far - 235) * Math.pow(r(), 1.45), a = (r() * 2 - 1) * 1.03;
    const x = hero.x + Math.sin(a) * R, z = hero.z - Math.cos(a) * R;
    // Dense blocks keep towers close; thin blocks leave plazas and parks.
    const dense = blob(x, z), gap = 60 + 44 * (1 - Math.min(1, Math.max(0, dense * 0.5 + 0.5)));
    if (dense < -0.9 && r() < 0.8) continue;
    if (NEAR.some(n => Math.hypot(n.x - x, n.z - z) < 80)) continue;
    if (spots.some(o => Math.hypot(o.x - x, o.z - z) < gap)) continue;
    spots.push({ x, z, rank: r(), turn: gridAt(x, z) + Math.floor(r() * 4) * Math.PI / 2 + (r() - 0.5) * 1.1 });
  }
  // The nearest spots first, then the most the field holds.
  spots.sort((a, b) => Math.hypot(a.x, a.z) - Math.hypot(b.x, b.z));
  const keepN = Math.min(spots.length, FIELD.most);
  const kinds = Object.keys(VAN_TOWERS), byKind = new Map(kinds.map(k => [k, []]));
  for (const s of spots.slice(0, keepN)) byKind.get(kinds[Math.floor(r() * kinds.length)]).push(s);

  /* ---------- the instances ---------- */
  /** @type {{ mesh: any, towers: { slot: any, faces: any[], rank: number, at: any, height: number, box: any }[] }[]} */
  const slices = [];
  const P = new THREE.Vector3();
  const beacons = { pos: /** @type {number[]} */ ([]), beat: /** @type {number[]} */ ([]) };
  for (const [kind, list] of byKind) {
    if (!list.length) continue;
    // The far rank decides who stays on a lower tier.
    list.sort((a, b) => a.rank - b.rank);
    const model = vanTowerFar(keep, kind, 1);
    const cuts = Array.from({ length: SLICES }, () => /** @type {any[]} */ ([]));
    for (const s of list) {
      // A quarter of the towers grow; the rest drop some floors.
      const h1 = (s.rank * 7.31) % 1, h2 = (s.rank * 3.17) % 1;
      const cut = h2 < 0.25 ? -Math.round(4 + h1 * 14) : Math.floor(h1 * (model.cut + 1)), grow = Math.max(0, -cut);
      const slot = book.alloc(model.cols, model.floors + grow);
      // Each tower drops some floors and takes its own glass.
      const tint = (s.rank * 13.7) % 1, height = model.height - cut * FLOOR_H, win = windowsOf(model.faces);
      // Added floors repeat the plan of the floors under them.
      life?.add(slot, (f, c) => win(f >= 3 + grow ? f - grow : Math.min(f, 2), c));
      // The copies share the rooms, so the ring costs no book space.
      for (let k = 0; k < 3; k++) {
        const w = k * Math.PI * 2 / 3, dx = s.x - hero.x, dz = s.z - hero.z;
        P.set(hero.x + dx * Math.cos(w) + dz * Math.sin(w), 0, hero.z - dx * Math.sin(w) + dz * Math.cos(w));
        const at = P.clone(), turn = Math.atan2(at.x - hero.x, at.z - hero.z);
        cuts[Math.min(SLICES - 1, Math.floor((turn / (Math.PI * 2) + 0.5) * SLICES))].push({ x: at.x, z: at.z, turn: s.turn + w, podiumH: model.podiumH, slot, rank: s.rank, at, height, cut, tint });
        // Under half of the towers carry a light.
        if ((s.rank * 97 + k * 0.37) % 1 < 0.45) { beacons.pos.push(P.x, height + 6.5, P.z); beacons.beat.push(Math.hypot(dx, dz) * 0.0016 + s.rank * 0.5); }
      }
    }
    for (const items of cuts) {
      if (!items.length) continue;
      // Rank order inside a slice: a lower tier keeps the first of them.
      items.sort((a, b) => a.rank - b.rank);
      // The slices share the model's buffers and hold their own instance data.
      const geo = keep(farGeometry(THREE, model.geometry, items));
      const mesh = new THREE.Mesh(geo, far.material);
      const b = model.geometry.boundingBox, radius = Math.hypot(Math.max(-b.min.x, b.max.x), Math.max(-b.min.z, b.max.z));
      const towers = items.map(it => ({
        slot: it.slot, faces: model.faces, rank: it.rank, at: it.at, height: it.height,
        box: new THREE.Box3(new THREE.Vector3(it.x - radius, 0, it.z - radius), new THREE.Vector3(it.x + radius, it.height + 10, it.z + radius)),
      }));
      mesh.userData.kind = kind;
      mesh.userData.far = slices.length;
      group.add(mesh);
      slices.push({ mesh, towers });
    }
  }

  /* ---------- the beacons ---------- */
  // Red aircraft lights: a slow, deep swell with a wide halo; they never go out.
  // One quad a light, since WebGPU draws points one pixel wide.
  const quad = keep(new THREE.PlaneGeometry(2, 2));
  const bg = keep(new THREE.InstancedBufferGeometry());
  bg.index = quad.index;
  bg.setAttribute('position', quad.attributes.position);
  bg.instanceCount = beacons.beat.length;
  bg.setAttribute('aAt', new THREE.InstancedBufferAttribute(new Float32Array(beacons.pos), 3));
  bg.setAttribute('aBeat', new THREE.InstancedBufferAttribute(new Float32Array(beacons.beat), 1));
  const bm = new THREE.MeshBasicNodeMaterial();
  bm.name = 'far-beacons';
  bm.transparent = true;
  bm.depthWrite = false;
  bm.blending = THREE.AdditiveBlending;
  bm.fog = false;
  const aAt = attribute('aAt', 'vec3'), aBeat = attribute('aBeat', 'float');
  const mv = modelViewMatrix.mul(vec4(aAt, 1));
  const clip = cameraProjectionMatrix.mul(mv);
  const px = clamp(float(9000).div(mv.z.negate()), 8, 56);
  bm.vertexNode = vec4(clip.xy.add(positionLocal.xy.mul(px).div(screenSize).mul(clip.w)), clip.z, clip.w);
  bm.fragmentNode = Fn(() => {
    // The beat rolls outward, so the far city answers late.
    const b = sin(U.uRoomT.mul(0.42).sub(aBeat)).mul(0.5).add(0.5), b2 = b.mul(b);
    const k = b2.mul(b2).mul(0.9).add(0.1).mul(exp(mv.z.mul(U.uHazeD).mul(0.6)));
    const r = length(positionLocal.xy);
    const a = float(1).sub(smoothstep(0.07, 0.15, r)).mul(2.6).add(pow(max(float(1).sub(r), 0), 2.2).mul(0.9));
    return vec4(vec3(1, 0.05, 0.025).mul(a).mul(k), 1);
  })();
  const lights = new THREE.Mesh(bg, bm);
  lights.name = 'beacons';
  lights.frustumCulled = false;
  // The glow draws after the glass.
  lights.renderOrder = 2;
  group.add(lights);

  const horizon = city ? makeFarCity(THREE, T, U, { keep, hero }) : null;
  if (horizon) group.add(horizon.object);

  /**
   * Shows the towers a tier keeps.
   * @param {keyof typeof TIERS} name
   */
  function setTier(name) {
    const share = TIERS[name][1] / FIELD.most;
    for (const f of slices) {
      // The draw count is the geometry's instanceCount.
      f.mesh.geometry.instanceCount = f.towers.filter(t => t.rank < share).length;
      f.mesh.visible = f.mesh.geometry.instanceCount > 0;
    }
  }
  setTier(tier);

  return {
    object: group,
    far: slices,
    material: far.material,
    uniforms: far.uniforms,
    /** The horizon city, or null: its uniforms hold uWinK and uLampK. */
    city: horizon,
    cull(frustum) {
      horizon?.cull(frustum);
      for (const { mesh, towers } of slices) {
        const count = mesh.geometry.instanceCount;
        mesh.visible = count > 0 && (!frustum || towers.some((t, i) => i < count && frustum.intersectsBox(t.box)));
      }
    },
    setTier,
    /** Takes the room records from the page. Call before each drawn frame. @param {number} [dt] */
    update(dt) { far.update(); },
    dispose() { far.dispose(); bm.dispose(); horizon?.dispose(); },
  };
}
