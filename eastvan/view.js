// East Van, the View: from a back lane to downtown and the North Shore.
// This is the grey blockout: masses and the frame, no look yet.
// Metres. x runs east, y up from the sea, z south; the eye stands near x 0, z 0.
import {
  BufferAttribute, BufferGeometry, Color, CylinderGeometry, BoxGeometry, DirectionalLight, Group, HemisphereLight,
  InstancedMesh, Matrix4, Mesh, MeshLambertNodeMaterial, PerspectiveCamera, Quaternion, Scene, ShapeUtils, Vector2, Vector3,
} from 'three/webgpu';
import { box, cyl, beam } from './lot.js';
import { readView } from './viewdata.js';

/** The camera at rest. lens is a full-frame focal length in mm. */
export const POV = { bearing: 322, eye: 1.6, lens: 85, pitch: 1.6, side: 0 };
/** The lane falls from its crest to the real ground over this run. */
const FALL = 150, LANE = 6;
const GREY = { land: 0x7d8488, city: 0xa9adb0, lane: 0x8a8885, near: 0x9c9893, dark: 0x55585b };
const rad = Math.PI / 180;

/** The lane's height over the real ground, d metres down it. */
export function laneY(d, crest) {
  const t = Math.min(1, Math.max(0, d / FALL));
  return crest * (1 - t) ** 1.15;
}

/** A small seeded generator, so the lane is the same on each visit. */
function seeded(a) {
  return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

function geometry(pos, nor, index) {
  const g = new BufferGeometry();
  g.setAttribute('position', new BufferAttribute(new Float32Array(pos), 3));
  if (nor) g.setAttribute('normal', new BufferAttribute(new Float32Array(nor), 3));
  g.setIndex(index);
  if (!nor) g.computeVertexNormals();
  return g;
}

/** All data buildings as one mesh: walls and roofs with flat normals. */
export function cityGeometry(solids) {
  const pos = [], nor = [], index = [];
  const put = (x, y, z, n) => { pos.push(x, y, z); nor.push(...n); return pos.length / 3 - 1; };
  for (const { ring, base, h, kind } of solids) {
    // Walls start below ground, so no gap shows on a slope.
    const foot = base - 6, top = base + h;
    ring.forEach(([ax, az], i) => {
      const [bx, bz] = ring[(i + 1) % ring.length], len = Math.hypot(bx - ax, bz - az) || 1, n = [(bz - az) / len, 0, (ax - bx) / len];
      const a = put(ax, foot, az, n), at = put(ax, top, az, n), bt = put(bx, top, bz, n), b = put(bx, foot, bz, n);
      index.push(a, at, bt, a, bt, b);
    });
    if (kind === 0) {
      // A house takes a low hip roof to its middle.
      const cx = ring.reduce((s, p) => s + p[0], 0) / ring.length, cz = ring.reduce((s, p) => s + p[1], 0) / ring.length;
      ring.forEach(([ax, az], i) => {
        const [bx, bz] = ring[(i + 1) % ring.length], n = new Vector3(bz - az, 0, ax - bx).normalize().setY(1.6).normalize().toArray();
        index.push(put(ax, top, az, n), put(cx, top + 2.2, cz, n), put(bx, top, bz, n));
      });
    } else {
      const at = ring.map(([x, z]) => put(x, top, z, [0, 1, 0]));
      for (const [a, b, c] of ShapeUtils.triangulateShape(ring.map(([x, z]) => new Vector2(x, z)), [])) index.push(at[a], at[c], at[b]);
    }
  }
  return geometry(pos, nor, index);
}

/** The ground as a fan of rings round the eye. */
export function landGeometry({ bearing, half, cols, rings, radii }, land) {
  const pos = [], index = [];
  for (let j = 0; j < rings; j++) for (let i = 0; i < cols; i++) {
    const a = (bearing - half + 2 * half * i / (cols - 1)) * rad, r = radii[j];
    pos.push(Math.sin(a) * r, land[j * cols + i], -Math.cos(a) * r);
    if (i && j) { const k = j * cols + i; index.push(k - cols - 1, k - cols, k, k - cols - 1, k, k - 1); }
  }
  return geometry(pos, null, index);
}

/**
 * The archetype lane as plain parts. x is across, -z runs down the lane.
 * Each part's height is over the lane at its own distance.
 */
export function laneParts() {
  const rnd = seeded(41), out = [], between = (a, b) => a + (b - a) * rnd();
  for (const s of [-1, 1]) {
    // Lots are 33 ft wide: a garage, or a fence with a gap for a car.
    for (let d = 3; d < 165; d += 10.06) {
      const z = -d - 5, wide = between(5.4, 6.6), deep = between(5.6, 7), h = between(2.5, 3.1);
      if (rnd() < 0.72) {
        const x = s * (LANE / 2 + 0.5 + deep / 2);
        out.push(box([x, h / 2, z], [deep, h, wide], 'garage', 0), { ...box([x, h, z], [deep + 0.5, between(1, 1.7), wide + 0.5], 'roof', 0), gable: true });
        out.push(box([s * (LANE / 2 + 0.6), 0.9, z - wide / 2 - 1.7], [0.08, 1.8, 10.06 - wide - 0.4], 'cedar', 0));
      } else out.push(box([s * (LANE / 2 + 0.6), 0.85, z], [0.08, 1.7, 9.8], 'cedar', 0));
      if (rnd() < 0.6) out.push(box([s * (LANE / 2 + 0.1), 0.55, z + between(-4.4, -3.4)], [0.7, 1.1, 0.62], 'binGreen', 0));
      // The houses stand at the front of the lot, across the yard.
      const hh = between(5.4, 7.4), hx = s * (LANE / 2 + between(23, 26));
      out.push(box([hx, hh / 2, z], [12, hh, 7.6], 'cream', 0), { ...box([hx, hh, z], [12.8, between(2, 3), 8.4], 'roof', 0), gable: true });
      // The next street's houses fill the sides.
      for (const far of [52, 78, 104]) { const y = between(5.4, 7.6); out.push(box([s * (far + between(-2, 2)), y / 2, z], [11, y, 7.6], 'cream', 0), { ...box([s * far, y, z], [12, 2.3, 8.2], 'roof', 0), gable: true }); }
    }
  }
  // Poles stand on the left. Three wires and two cables join them.
  const poles = [-9, -46, -83, -120, -157], px = -LANE / 2 - 0.15;
  poles.forEach((z, i) => {
    out.push(cyl([px, 5.5, z], 0.15, 11, 'wood', 0), box([px, 10.2, z], [2.4, 0.12, 0.12], 'wood', 0), box([px, 9.2, z], [1.7, 0.1, 0.1], 'wood', 0));
    if (i % 2) out.push(cyl([px + 0.45, 8.2, z], 0.28, 1, 'can', 0));
    // Each span runs from the pole behind; the first starts behind the eye.
    for (const [dx, y, w] of [[-1.1, 10.3, 0.03], [0.1, 10.3, 0.03], [1.1, 10.3, 0.03], [0.2, 7.6, 0.07], [0.2, 7.1, 0.05]]) out.push(beam([px + dx, y, poles[i - 1] ?? 20], [px + dx, y, z], w, 'wire', 0));
  });
  return out;
}

/** A gable of size 1: a prism with its ridge along x. */
function gableGeometry() {
  const p = [[-0.5, 0, 0.5], [0.5, 0, 0.5], [0.5, 1, 0], [-0.5, 1, 0], [0.5, 0, -0.5], [-0.5, 0, -0.5]];
  const faces = [[0, 1, 2], [0, 2, 3], [4, 5, 3], [4, 3, 2], [1, 4, 2], [5, 0, 3]], pos = faces.flat().flatMap(i => p[i]);
  return geometry(pos, null, pos.map((_, i) => i).slice(0, pos.length / 3));
}

/** One instanced mesh for each part shape. */
function laneMeshes(parts, crest, mat) {
  const up = new Vector3(0, 1, 0), along = new Vector3(0, 0, 1), m = new Matrix4(), q = new Quaternion(), P = new Vector3(), S = new Vector3();
  const y = z => laneY(-z, crest), color = new Color();
  const kinds = [
    [new BoxGeometry(1, 1, 1), parts.filter(p => p.t === 'box' && !p.gable), p => m.compose(P.set(p.p[0], p.p[1] + y(p.p[2]), p.p[2]), q.identity(), S.set(...p.s))],
    [gableGeometry(), parts.filter(p => p.gable), p => m.compose(P.set(p.p[0], p.p[1] + y(p.p[2]), p.p[2]), q.identity(), S.set(...p.s))],
    [new CylinderGeometry(1, 1, 1, 10), parts.filter(p => p.t === 'cyl'), p => m.compose(P.set(p.p[0], p.p[1] + y(p.p[2]), p.p[2]), q.identity(), S.set(p.r, p.h, p.r))],
    [new BoxGeometry(1, 1, 1), parts.filter(p => p.t === 'beam'), p => {
      const a = new Vector3(p.a[0], p.a[1] + y(p.a[2]), p.a[2]), b = new Vector3(p.b[0], p.b[1] + y(p.b[2]), p.b[2]), len = a.distanceTo(b);
      q.setFromUnitVectors(along, b.clone().sub(a).divideScalar(len || 1));
      return m.compose(P.copy(a).add(b).multiplyScalar(0.5), q, S.set(p.w, p.w, len));
    }],
  ];
  return kinds.filter(([, list]) => list.length).map(([g, list, place]) => {
    const mesh = new InstancedMesh(g, mat, list.length);
    list.forEach((p, i) => { mesh.setMatrixAt(i, place(p)); mesh.setColorAt(i, color.setHex(['roof', 'wood', 'wire', 'binGreen'].includes(p.c) ? GREY.dark : GREY.near)); });
    mesh.frustumCulled = false;
    return mesh;
  });
}

function laneGround(crest) {
  const pos = [], index = [], xs = [-125, -30, -3, 3, 30, 125], n = 60;
  for (let j = 0; j <= n; j++) xs.forEach((x, i) => {
    const z = 25 - j * (205 / n);
    pos.push(x, laneY(-z, crest), z);
    if (i && j) { const k = j * xs.length + i; index.push(k - xs.length - 1, k - xs.length, k, k - xs.length - 1, k, k - 1); }
  });
  return geometry(pos, null, index);
}

/** Loads the baked data and builds the whole blockout. */
export async function loadView(url = new URL('./data/view.bin', import.meta.url)) {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`The view data did not load: ${res.status}`);
  const { head, solids, land } = readView(await res.arrayBuffer());
  const scene = new Scene(), owned = [];
  scene.background = new Color(0xc9d2d8);
  const sun = new DirectionalLight(0xffffff, 2.2);
  sun.position.set(-0.75, 0.6, 0.55);
  scene.add(new HemisphereLight(0xdfe8ee, 0x6b6660, 1.6), sun);
  const mat = hex => { const m = new MeshLambertNodeMaterial({ color: hex }); owned.push(m); return m; };
  const add = (parent, g, m) => { const mesh = new Mesh(g, m); mesh.frustumCulled = false; parent.add(mesh); return mesh; };
  add(scene, landGeometry(head, land), mat(GREY.land));
  add(scene, cityGeometry(solids), mat(GREY.city));
  const lane = new Group();
  lane.rotation.y = -head.bearing * rad;
  lane.position.y = head.ground;
  add(lane, laneGround(head.crest), mat(GREY.lane));
  lane.add(...laneMeshes(laneParts(), head.crest, mat(0xffffff)));
  scene.add(lane);

  const cam = new PerspectiveCamera(16, 1, 0.3, 40000), aim = new Vector3();
  return {
    scene, cam, head,
    /** Puts the camera at a point of view. turn and lift are the drag, in degrees. */
    look(pov, w, h, turn = 0, lift = 0) {
      const b = (pov.bearing + turn) * rad, p = (pov.pitch + lift) * rad;
      cam.fov = 2 * Math.atan(12 / pov.lens) / rad;
      cam.aspect = w / h;
      cam.position.set(Math.cos(head.bearing * rad) * pov.side, head.ground + laneY(0, head.crest) + pov.eye, Math.sin(head.bearing * rad) * pov.side);
      cam.lookAt(aim.copy(cam.position).add({ x: Math.sin(b) * Math.cos(p), y: Math.sin(p), z: -Math.cos(b) * Math.cos(p) }));
      cam.updateProjectionMatrix();
    },
    dispose() {
      scene.traverse(o => { o.geometry?.dispose(); if (o.isInstancedMesh) o.dispose(); });
      owned.forEach(m => m.dispose());
    },
  };
}
