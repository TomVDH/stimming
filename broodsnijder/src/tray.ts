// The crumb tray: the drawer under the deck, and what a long day leaves in it.
// The grains take the look of the Chladni plate's sand (chladni/index.html):
// tiny round lit points, a few tones, one bright facet each.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

const VERT = /* glsl */`
attribute vec3 aCol;
attribute vec3 aRnd;
uniform float uSize, uScale;
uniform vec3 uSun, uKey, uFill, uAmb;
varying vec3 vCol;
void main() {
  vec4 world = modelMatrix * vec4(position, 1.0);
  vec4 mv = viewMatrix * world;
  gl_Position = projectionMatrix * mv;
  gl_PointSize = max(1.0, uSize * (0.6 + 0.9 * aRnd.x) * uScale / -mv.z);
  // Each grain lies its own way on the pile.
  vec3 n = normalize(vec3(aRnd.y - 0.5, 1.1, aRnd.z - 0.5));
  vec3 col = aCol * (0.82 + 0.36 * aRnd.z) * (uAmb + uKey * max(dot(n, uSun), 0.0) + uFill * (0.5 + 0.5 * n.y));
  // One facet of each grain can catch the lamp.
  vec3 fn = normalize(n + 1.1 * (aRnd - 0.5));
  float g = pow(max(dot(fn, normalize(uSun + normalize(cameraPosition - world.xyz))), 0.0), 48.0);
  // A grain with a tone above 1 glows by itself: an ember.
  vCol = col + uKey * g * 1.2 + max(aCol - 1.0, 0.0) * 2.0;
}`;
const FRAG = /* glsl */`
varying vec3 vCol;
void main() {
  vec2 q = gl_PointCoord * 2.0 - 1.0;
  float d = dot(q, q);
  if (d > 1.0) discard;
  gl_FragColor = vec4(vCol * (1.0 - 0.35 * d), 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;

/**
 * @param {object} o
 * @param {(L: number, C: number, h: number) => THREE.Color} o.col OKLCH to a linear colour.
 * @param {number} o.y The height of the drawer centre.
 * @param {THREE.Material} o.steel
 * @param {THREE.Material} o.bright
 */
export interface TrayOpts {
  col: (L: number, C: number, h: number) => THREE.Color;
  y: number;
  steel: THREE.Material;
  bright: THREE.Material;
}
export function makeTray({ col, y, steel, bright }: TrayOpts) {
  // All sorts of crumbs: every bread leaves its own.
  const TONES: [number, THREE.Color][] = [
    [0.26, col(0.92, 0.05, 88)], [0.2, col(0.74, 0.12, 74)], [0.14, col(0.52, 0.125, 56)], [0.1, col(0.3, 0.06, 50)],
    [0.06, col(0.86, 0.06, 86)], [0.06, col(0.82, 0.11, 2)], [0.05, col(0.16, 0.02, 35)], [0.03, new THREE.Color(1.9, 1.25, 1.02)],
  ];
  const tone = (r: number, out: THREE.Color) => {
    let acc = 0;
    for (const [share, c] of TONES) { acc += share; if (r < acc) return out.copy(c); }
    // The rest are sprinkles: any bright colour.
    return out.setHSL(r * 37.0 % 1, 0.85, 0.55);
  };
  const uniforms = {
    uSize: { value: 0.0052 }, uScale: { value: 600 },
    uSun: { value: new THREE.Vector3(1.9, 3.6, 2.9).normalize() },
    uKey: { value: col(0.93, 0.07, 75).multiplyScalar(1.5) }, uFill: { value: col(0.8, 0.06, 240).multiplyScalar(0.3) }, uAmb: { value: col(0.6, 0.06, 60).multiplyScalar(0.4) },
  };
  const material = new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: FRAG, uniforms });
  const cloud = (count: number, place: (pos: Float32Array, i: number) => void) => {
    const pos = new Float32Array(count * 3), colr = new Float32Array(count * 3), rnd = new Float32Array(count * 3), c = new THREE.Color();
    for (let i = 0; i < count; i++) {
      place(pos, i);
      tone(Math.random(), c);
      colr.set([c.r, c.g, c.b], i * 3);
      rnd.set([Math.random(), Math.random(), Math.random()], i * 3);
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    geo.setAttribute('aCol', new THREE.BufferAttribute(colr, 3));
    geo.setAttribute('aRnd', new THREE.BufferAttribute(rnd, 3));
    const pts = new THREE.Points(geo, material);
    pts.frustumCulled = false;
    return pts;
  };

  /* ---------- the drawer ---------- */
  // Its origin is the back of the face; the tray runs back from there, into the cabinet.
  const group = new THREE.Group();
  group.position.set(-0.14, y, 0.503);
  const add = (geo: THREE.BufferGeometry, mat: THREE.Material, x: number, yy: number, z: number) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, yy, z); m.castShadow = m.receiveShadow = true; group.add(m); return m; };
  const face = add(new RoundedBoxGeometry(0.54, 0.1, 0.014, 2, 0.005), steel, 0, 0, 0);
  const bar = add(new THREE.CylinderGeometry(0.008, 0.008, 0.2, 12), bright, 0, 0, 0.029);
  bar.rotation.z = Math.PI / 2;
  for (const sx of [-1, 1]) add(new THREE.CylinderGeometry(0.006, 0.006, 0.026, 10), bright, sx * 0.09, 0, 0.017).rotation.x = Math.PI / 2;
  const DEEP = 0.4, FLOOR = -0.044;
  add(new THREE.BoxGeometry(0.52, 0.006, DEEP), steel, 0, FLOOR - 0.003, -DEEP / 2);
  for (const sx of [-1, 1]) add(new THREE.BoxGeometry(0.006, 0.07, DEEP), steel, sx * 0.257, FLOOR + 0.032, -DEEP / 2);
  add(new THREE.BoxGeometry(0.52, 0.07, 0.006), steel, 0, FLOOR + 0.032, -DEEP);
  // The bed: a lumpy pile of grains, thick at the top where it shows.
  const pile = (x: number, z: number) => 0.022 + 0.012 * Math.sin(x * 17 + 1) * Math.cos(z * 21) + 0.01 * Math.sin(x * 41 + z * 33);
  const bed = cloud(9000, (pos, i) => {
    const x = (Math.random() - 0.5) * 0.5, z = -0.012 - Math.random() * (DEEP - 0.02);
    pos.set([x, FLOOR + pile(x, z) * Math.sqrt(Math.random()), z], i * 3);
  });
  group.add(bed);
  // The bed as it was laid, for a reset.
  const bp = bed.geometry.attributes.position as THREE.BufferAttribute, bed0 = (bp.array as Float32Array).slice();
  // A wide unseen slab makes the drawer easy to tap, shut or open.
  const unseen = new THREE.MeshBasicMaterial({ visible: false });
  const hit = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.14, 0.07), unseen);
  hit.position.z = 0.02;
  // A second slab covers the tray behind the face; it counts only when the drawer is out.
  const hitBed = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.1, 0.4), unseen);
  hitBed.position.z = -0.2;
  group.add(hit, hitBed);

  /* ---------- the spill ---------- */
  // Grains that leave the tray: they live in the world, not in the drawer.
  const N = 2600;
  const spill = cloud(N, (pos, i) => pos.set([0, -9, 0], i * 3));
  const vel = new Float32Array(N * 3), on = new Uint8Array(N);
  const p = spill.geometry.attributes.position as THREE.BufferAttribute;
  let head = 0, air = 0;
  /** Throws count grains out over the front of the open tray. */
  function burst(count: number) {
    for (let k = 0; k < count; k++) {
      const i = head;
      head = (head + 1) % N;
      if (on[i] === 1) air--;
      on[i] = 1; air++;
      (p.array as Float32Array).set([group.position.x + (Math.random() - 0.5) * 0.48, y - 0.02 + Math.random() * 0.03, group.position.z - 0.02 - Math.random() * 0.2], i * 3);
      vel.set([(Math.random() - 0.5) * 0.9, 0.5 + Math.random() * 1.5, 0.25 + Math.random() * 1.3], i * 3);
    }
    p.needsUpdate = true;
  }
  /** Moves the grains in the air. They come to rest on the counter. */
  function step(dt: number) {
    if (!air) return;
    const a = p.array as Float32Array;
    for (let i = 0; i < N; i++) {
      if (on[i] !== 1) continue;
      const j = i * 3;
      vel[j + 1] -= 6.5 * dt;
      a[j] += vel[j] * dt; a[j + 1] += vel[j + 1] * dt; a[j + 2] += vel[j + 2] * dt;
      if (a[j + 1] <= 0.004) {
        a[j + 1] = 0.004;
        // One short hop, then it stays.
        if (vel[j + 1] < -1.2) { vel[j + 1] *= -0.25; vel[j] *= 0.4; vel[j + 2] *= 0.4; } else { on[i] = 2; air--; }
      }
    }
    p.needsUpdate = true;
  }
  function clear() {
    for (let i = 0; i < N; i++) { (p.array as Float32Array)[i * 3 + 1] = -9; on[i] = 0; }
    air = 0; p.needsUpdate = true;
    (bp.array as Float32Array).set(bed0); bp.needsUpdate = true;
  }
  // The reach of a finger in the grains, and the walls that hold them.
  const REACH = 0.06, WALL_X = 0.25, WALL_Z0 = -(DEEP - 0.012), WALL_Z1 = -0.012;
  const world = new THREE.Vector3();
  /**
   * A finger drags through the grains: (x, z) is where it is, (dx, dz) how far it moved, in the tray's own metres.
   * The grains plough aside and leave a furrow; a fast stroke throws some out over the front.
   */
  function stir(x: number, z: number, dx: number, dz: number) {
    const a = bp.array as Float32Array, d = Math.hypot(dx, dz);
    if (d < 0.0005) return;
    const fast = d > 0.012;
    group.getWorldPosition(world);
    let out = fast ? Math.min(26, Math.floor(d * 900)) : 0;
    for (let i = 0; i < a.length; i += 3) {
      if (a[i + 1] < -1) continue;
      const rx = a[i] - x, rz = a[i + 2] - z, r = Math.hypot(rx, rz);
      if (r > REACH) continue;
      const f = 1 - r / REACH;
      if (out > 0 && f > 0.5 && Math.random() < 0.12) {
        // This grain leaves the tray: it flies on along the stroke, and up.
        out--;
        const j = head;
        head = (head + 1) % N;
        if (on[j] === 1) air--;
        on[j] = 1; air++;
        (p.array as Float32Array).set([world.x + a[i], world.y + a[i + 1] + 0.02, world.z + a[i + 2]], j * 3);
        vel.set([dx / d * (0.4 + Math.random() * 0.9) + (Math.random() - 0.5) * 0.5, 0.9 + Math.random() * 1.3, dz / d * (0.4 + Math.random() * 0.9) + 0.5 + Math.random() * 0.6], j * 3);
        a[i + 1] = -9;
        continue;
      }
      // It rides along with the finger, and is shoved out to the side of the furrow.
      const side = r > 0.0001 ? 0.6 * d * f / r : 0;
      a[i] = Math.min(WALL_X, Math.max(-WALL_X, a[i] + dx * f * 0.9 + rx * side));
      a[i + 2] = Math.min(WALL_Z1, Math.max(WALL_Z0, a[i + 2] + dz * f * 0.9 + rz * side));
      // The furrow is low in the middle; its rims heap up.
      const h = a[i + 1] - FLOOR;
      a[i + 1] = FLOOR + Math.min(0.058, Math.max(0.002, h * (1 - 0.5 * f * f) + (f < 0.45 ? d * 0.5 * f : 0)));
    }
    bp.needsUpdate = true;
    if (fast) p.needsUpdate = true;
  }
  // The height of the grains, for the plane a finger moves on.
  const bedY = FLOOR + 0.022;
  return { group, face, hit, hitBed, spill, burst, stir, bedY, step, clear, live: () => air, uniforms };
}
