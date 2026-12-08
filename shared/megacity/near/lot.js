// @ts-check
// Megacity near kit: the construction lot right of the block.
// Tom, 2026-12-06: "Low lot", "New, full fidelity".
// It holds a fence, formwork, rebar, cabins, an excavator, a flood tower.
// Nothing moves.
// The lamps follow the toy's lamp level.
import {
  Group, Mesh, Object3D, BoxGeometry, CylinderGeometry, PlaneGeometry, ExtrudeGeometry, Shape, CanvasTexture,
  MeshStandardMaterial, MeshBasicMaterial, SpotLight, Sprite, SpriteMaterial, Matrix4, Quaternion, Vector3, Color,
  AdditiveBlending, RepeatWrapping, SRGBColorSpace,
} from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

// The lot's corners; z runs back from the buildings' line.
const X0 = 10.5, X1 = 34, Z0 = -0.3, Z1 = -22;
const FENCE_H = 2.44, PANEL = 1.22;
// One fence canvas covers eight panels.
const TEX_LEN = PANEL * 8;
// The gate gap, and two loose joints that let light out.
const GATE = [19.6, 26.4], GAPS = [15.38, 31.24];
// The cabins' front face, and the floor of the upper one.
const CAB_X = 12.4, CAB_Z = -4, CAB_L = 6.06, CAB_H = 2.59, CAB_D = 2.44, SLEEPER = 0.12;
const UPPER = SLEEPER + CAB_H;
// The excavator's swing centre, and two headings: tracks and house.
const DIG = [24.5, -12.5], DIG_TRACKS = -0.5, DIG_HOUSE = -0.95;
// The flood tower, and where its spot aims.
const TOWER = [31.6, -19.4], TOWER_YAW = -2.366, AIM = [21, 0, -9.5];
// The flood's peak in candela.
// Its light ends 21 m out, short of the fence.
const FLOOD = 1400, FLOOD_REACH = 21;

// A small seeded generator keeps the lot the same on each load.
function rng(seed) {
  let a = seed >>> 0;
  return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t ^= t + Math.imul(t ^ (t >>> 7), 61 | t); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
const canvas = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };

/* ---------- the merge kit ---------- */
// Each material keeps one list of parts.
// Each list becomes one mesh.
// A frame places a whole machine; its parts use its own axes.
const M = new Matrix4(), L = new Matrix4(), Q = new Quaternion(), P = new Vector3(), S = new Vector3();
const A = new Vector3(), B = new Vector3(), D = new Vector3(), UP = new Vector3(0, 1, 0);
function kit() {
  const lists = new Map(), dummy = new Object3D(), unit = new BoxGeometry(1, 1, 1), cyls = {};
  const cylGeo = seg => cyls[seg] || (cyls[seg] = new CylinderGeometry(1, 1, 1, seg));
  let frame = new Matrix4();
  const put = (mat, geo, m) => {
    const g = geo.clone().applyMatrix4(L.multiplyMatrices(frame, m));
    let list = lists.get(mat);
    if (!list) lists.set(mat, list = []);
    if (g.index) { list.push(g.toNonIndexed()); g.dispose(); } else list.push(g);
  };
  const place = (x, y, z, rx, ry, rz, sx, sy, sz) => {
    dummy.position.set(x, y, z); dummy.rotation.set(rx, ry, rz); dummy.scale.set(sx, sy, sz);
    dummy.updateMatrix();
    return dummy.matrix;
  };
  return {
    /** Sets the frame for the parts that follow; no argument puts it back to the world. */
    at(m) { frame = m ? m.clone() : new Matrix4(); },
    box(mat, w, h, d, x, y, z, rx = 0, ry = 0, rz = 0) { put(mat, unit, place(x, y, z, rx, ry, rz, w, h, d)); },
    cyl(mat, r, h, x, y, z, rx = 0, ry = 0, rz = 0, seg = 12) { put(mat, cylGeo(seg), place(x, y, z, rx, ry, rz, r, h, r)); },
    /** A round bar from a to b. */
    rod(mat, r, a, b, seg = 8) {
      A.fromArray(a); B.fromArray(b);
      const len = A.distanceTo(B);
      Q.setFromUnitVectors(UP, D.subVectors(B, A).normalize());
      put(mat, cylGeo(seg), M.compose(P.addVectors(A, B).multiplyScalar(0.5), Q, S.set(r, len, r)));
    },
    /** A box from a to b in the frame's x-y plane: h across, w along z. */
    beam(mat, a, b, h, w) {
      const dx = b[0] - a[0], dy = b[1] - a[1];
      put(mat, unit, place((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, a[2] ?? 0, 0, 0, Math.atan2(dy, dx), Math.hypot(dx, dy), h, w));
    },
    geo(mat, g, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) { put(mat, g, place(x, y, z, rx, ry, rz, 1, 1, 1)); },
    build(group, keep) {
      for (const [mat, list] of lists) {
        group.add(new Mesh(keep(mergeGeometries(list)), mat));
        list.forEach(g => g.dispose());
      }
      unit.dispose();
      Object.values(cyls).forEach(g => g.dispose());
    },
  };
}
// A frame on the ground at (x, z), turned about y.
const frameAt = (x, z, yaw, y = 0) => new Matrix4().makeRotationY(yaw).setPosition(x, y, z);

/* ---------- painted canvases ---------- */
// The hoarding: dark green paint over plywood, eight panels wide.
function fenceCanvas() {
  const W = 1024, H = 256, cv = canvas(W, H), g = cv.getContext('2d'), r = rng(311), ppm = W / TEX_LEN;
  g.fillStyle = '#56625b';
  g.fillRect(0, 0, W, H);
  // Uneven coats: soft patches a shade lighter or darker.
  for (let i = 0; i < 36; i++) {
    const x = r() * W, y = r() * H, rad = 30 + r() * 120, k = g.createRadialGradient(x, y, 0, x, y, rad);
    k.addColorStop(0, r() < 0.55 ? 'rgba(8,12,10,0.16)' : 'rgba(90,104,96,0.08)');
    k.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = k;
    g.fillRect(x - rad, y - rad, rad * 2, rad * 2);
  }
  // Painted-over patches: flat roller blocks in a near colour.
  for (let i = 0; i < 7; i++) {
    g.fillStyle = r() < 0.5 ? 'rgba(98,112,104,0.6)' : 'rgba(64,74,68,0.65)';
    g.fillRect(r() * W, 30 + r() * 140, 40 + r() * 110, 24 + r() * 70);
  }
  // Panel joints: a dark gap with a lit edge.
  for (let k = 0; k <= 8; k++) {
    const x = Math.round(k * PANEL * ppm);
    g.fillStyle = 'rgba(0,0,0,0.6)'; g.fillRect(x - 1, 0, 2, H);
    g.fillStyle = 'rgba(140,150,140,0.14)'; g.fillRect(x + 1, 0, 1, H);
  }
  // Screw heads where the panels meet the rails and the posts.
  g.fillStyle = 'rgba(150,150,140,0.35)';
  for (let k = 0; k <= 8; k++) for (let y = 12; y < H; y += 24) g.fillRect(k * PANEL * ppm + 4, y, 2, 2);
  for (const y of [H - 0.45 * ppm, H - 2.1 * ppm]) for (let x = 6; x < W; x += 22) g.fillRect(x, y, 2, 2);
  // Water runs down from the top edge.
  for (let i = 0; i < 80; i++) {
    const x = r() * W, len = 30 + r() * 190, k = g.createLinearGradient(0, 0, 0, len);
    k.addColorStop(0, r() < 0.7 ? 'rgba(0,0,0,0.3)' : 'rgba(120,130,118,0.14)');
    k.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = k;
    g.fillRect(x, 0, 1 + r() * 3, len);
  }
  // Mud splashes up from the sidewalk.
  const mud = g.createLinearGradient(0, H, 0, H - 48);
  mud.addColorStop(0, 'rgba(62,48,34,0.75)'); mud.addColorStop(1, 'rgba(62,48,34,0)');
  g.fillStyle = mud;
  g.fillRect(0, H - 48, W, 48);
  for (let i = 0; i < 900; i++) {
    const y = H - Math.pow(r(), 2.2) * 60;
    g.fillStyle = `rgba(${70 + r() * 30},${52 + r() * 20},${36 + r() * 14},${0.25 + r() * 0.4})`;
    g.fillRect(r() * W, y, 1 + r() * 2, 1 + r() * 2);
  }
  // Chips at the joints show the bare ply.
  for (let i = 0; i < 26; i++) {
    const k = Math.floor(r() * 9), x = k * PANEL * ppm + (r() - 0.5) * 8, y = r() * H;
    g.fillStyle = 'rgba(150,120,84,0.5)';
    g.fillRect(x, y, 2 + r() * 5, 2 + r() * 9);
  }
  return cv;
}

// A site cabin's wall: ribbed steel, painted pale grey, with grime.
function cabinCanvas() {
  const W = 512, H = 256, cv = canvas(W, H), g = cv.getContext('2d'), r = rng(57), rib = W / 24;
  g.fillStyle = '#9d9e97';
  g.fillRect(0, 0, W, H);
  // Each rib: a lit face, then a shaded face.
  for (let i = 0; i < 24; i++) {
    const x = i * rib;
    g.fillStyle = 'rgba(255,255,250,0.10)'; g.fillRect(x, 0, rib * 0.3, H);
    g.fillStyle = 'rgba(0,0,0,0.20)'; g.fillRect(x + rib * 0.62, 0, rib * 0.18, H);
  }
  // Streaks down from the roof edge, rust at a few.
  for (let i = 0; i < 40; i++) {
    const x = r() * W, len = 20 + r() * 160, k = g.createLinearGradient(0, 0, 0, len), rust = r() < 0.3;
    k.addColorStop(0, rust ? 'rgba(110,62,30,0.4)' : 'rgba(30,30,26,0.3)');
    k.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = k;
    g.fillRect(x, 0, 2 + r() * 4, len);
  }
  const foot = g.createLinearGradient(0, H, 0, H - 40);
  foot.addColorStop(0, 'rgba(50,42,32,0.6)'); foot.addColorStop(1, 'rgba(50,42,32,0)');
  g.fillStyle = foot;
  g.fillRect(0, H - 40, W, 40);
  return cv;
}

// The ground: wet mud, gravel, tyre tracks from the gate, puddles.
// The second canvas is its roughness; the puddles are near mirror.
function groundCanvases() {
  const W = 512, H = 512, cv = canvas(W, H), rv = canvas(W, H), g = cv.getContext('2d'), q = rv.getContext('2d'), r = rng(903);
  g.fillStyle = '#3a3129'; g.fillRect(0, 0, W, H);
  q.fillStyle = 'rgb(150,150,150)'; q.fillRect(0, 0, W, H);
  for (let i = 0; i < 9000; i++) {
    const v = r();
    g.fillStyle = v < 0.5 ? `rgba(20,17,14,${0.3 + r() * 0.4})` : `rgba(${110 + r() * 50},${100 + r() * 40},${88 + r() * 30},${0.2 + r() * 0.3})`;
    g.fillRect(r() * W, r() * H, 1 + r() * 2, 1 + r() * 2);
  }
  // The gate is at the canvas top, a little right of centre.
  const gx = W * ((GATE[0] + GATE[1]) / 2 - X0) / (X1 - X0);
  const track = (x0, bend, x1, y1, w) => {
    for (const [c, k] of /** @type {[CanvasRenderingContext2D, string][]} */ ([[g, 'rgba(18,15,12,0.55)'], [q, 'rgb(105,105,105)']])) {
      c.strokeStyle = k; c.lineWidth = w;
      c.beginPath(); c.moveTo(x0, -10); c.quadraticCurveTo(x0 + bend, H * 0.35, x1, y1); c.stroke();
    }
  };
  for (const dx of [-14, 14]) track(gx + dx, 60, gx + 90 + dx, H * 0.6, 9);
  for (const dx of [-12, 12]) track(gx - 30 + dx, -70, gx - 150 + dx, H * 0.45, 8);
  // Puddles in the ruts and the low ground.
  for (let i = 0; i < 16; i++) {
    const x = i < 6 ? gx + (r() - 0.3) * 160 : r() * W, y = i < 6 ? r() * H * 0.5 : r() * H;
    const rx = 10 + r() * 40, ry = rx * (0.4 + r() * 0.5);
    for (const [c, k] of /** @type {[CanvasRenderingContext2D, string][]} */ ([[g, 'rgba(14,13,12,0.75)'], [q, 'rgb(22,22,22)']])) {
      c.fillStyle = k; c.beginPath(); c.ellipse(x, y, rx, ry, r() * 3, 0, Math.PI * 2); c.fill();
    }
  }
  return [cv, rv];
}

// A lit window: light through a blind, one third pulled up.
function blindCanvas() {
  const cv = canvas(64, 64), g = cv.getContext('2d');
  g.fillStyle = '#fff'; g.fillRect(0, 0, 64, 64);
  for (let y = 22; y < 64; y += 4) { g.fillStyle = 'rgba(60,50,40,0.55)'; g.fillRect(0, y, 64, 1.5); }
  g.fillStyle = 'rgba(40,34,28,0.5)'; g.fillRect(0, 20, 64, 2);
  // Two cords hang down the blind.
  g.fillStyle = 'rgba(40,34,28,0.4)'; g.fillRect(16, 22, 1, 42); g.fillRect(48, 22, 1, 42);
  return cv;
}

function glowCanvas() {
  const cv = canvas(128, 128), g = cv.getContext('2d'), k = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  k.addColorStop(0, 'rgba(255,255,255,0.9)'); k.addColorStop(0.35, 'rgba(255,255,255,0.3)'); k.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = k; g.fillRect(0, 0, 128, 128);
  return cv;
}

/**
 * Builds the lot.
 * @param {(o: any) => any} keep Marks a geometry, material or texture for disposal.
 * @param {{ warm: Color, cold: Color, aniso?: number }} opts The toy's lamp colours, linear.
 * @returns {{ group: Group, light: SpotLight, setLevel: (lv: number) => void }} setLevel takes 0 to 1.
 */
export function makeLot(keep, { warm, cold, aniso = 4 }) {
  const group = new Group(), k = kit();
  const tex = (cv, wrap = false) => {
    const t = keep(new CanvasTexture(cv));
    t.colorSpace = SRGBColorSpace; t.anisotropy = aniso;
    if (wrap) t.wrapS = t.wrapT = RepeatWrapping;
    return t;
  };
  const std = o => keep(new MeshStandardMaterial(o));

  /* materials */
  const [gc, gr] = groundCanvases();
  const groundRough = keep(new CanvasTexture(gr));
  const ground = std({ map: tex(gc), roughnessMap: groundRough, roughness: 1, metalness: 0.05 });
  const paintFence = std({ map: tex(fenceCanvas(), true), roughness: 0.62 });
  const ply = std({ color: 0x6e5a40, roughness: 0.9 });
  const timber = std({ color: 0x564632, roughness: 0.92 });
  const galv = std({ color: 0x8a8d90, roughness: 0.42, metalness: 0.85 });
  const darkSteel = std({ color: 0x2b2b2a, roughness: 0.55, metalness: 0.7 });
  const rebar = std({ color: 0x4d3224, roughness: 0.8, metalness: 0.55 });
  const formA = std({ color: 0x4b3c33, roughness: 0.45 }), formB = std({ color: 0x43352d, roughness: 0.5 });
  const h20 = std({ color: 0xa88c3c, roughness: 0.8 });
  const prop = std({ color: 0x7e3a24, roughness: 0.6, metalness: 0.4 });
  const concrete = std({ color: 0x8b8a84, roughness: 0.95 });
  const cabinWall = std({ map: tex(cabinCanvas()), roughness: 0.55, metalness: 0.35 });
  const cabinFrame = std({ color: 0x3a3d40, roughness: 0.5, metalness: 0.6 });
  const door = std({ color: 0x5c6266, roughness: 0.5, metalness: 0.5 });
  const glass = std({ color: 0x141a1e, roughness: 0.06, metalness: 0.2 });
  const grate = std({ color: 0x55575a, roughness: 0.6, metalness: 0.7 });
  const yellow = std({ color: 0xa98c3e, roughness: 0.45, metalness: 0.15 });
  const black = std({ color: 0x161616, roughness: 0.6, metalness: 0.3 });
  const track = std({ color: 0x2a2826, roughness: 0.7, metalness: 0.6 });
  const chrome = std({ color: 0xc8c8c8, roughness: 0.15, metalness: 1 });
  const towerPaint = std({ color: 0xc9c8c0, roughness: 0.5, metalness: 0.2 });
  // The lit parts: their colour is set by setLevel.
  const windowLit = keep(new MeshBasicMaterial({ map: tex(blindCanvas()) }));
  const doorLamp = keep(new MeshBasicMaterial());
  const floodFace = keep(new MeshBasicMaterial());
  const glowTex = keep(new CanvasTexture(glowCanvas()));
  const pool = c => keep(new MeshBasicMaterial({ map: glowTex, transparent: true, blending: AdditiveBlending, depthWrite: false, color: c.clone() }));
  const warmPool = pool(warm), coldPool = pool(cold);
  // The flood's light in the rain: a soft dome over the lot.
  const dome = keep(new SpriteMaterial({ map: glowTex, transparent: true, blending: AdditiveBlending, depthWrite: false, fog: false }));

  /* ground */
  // The ground lies just over the asphalt.
  // So the tarp's mirror stops at the fence.
  const gw = X1 - X0, gd = Z0 - Z1;
  const groundGeo = new PlaneGeometry(gw, gd);
  k.geo(ground, groundGeo, (X0 + X1) / 2, 0.015, (Z0 + Z1) / 2, -Math.PI / 2);
  groundGeo.dispose();

  /* fence */
  // A run goes from a to b.
  // Its painted face is on the walk's left, outside the lot.
  const run = (ax, az, bx, bz, { gaps = [], gate = null, kick = false } = {}) => {
    const dx = bx - ax, dz = bz - az, len = Math.hypot(dx, dz);
    k.at(frameAt(ax, az, Math.atan2(-dz / len, dx / len)));
    // Pieces of plywood between the gaps and the gate.
    const cuts = [[0, len]];
    const cut = (s0, s1) => { const i = cuts.findIndex(([a, b]) => s0 > a && s1 < b); if (i >= 0) { const [a, b] = cuts[i]; cuts.splice(i, 1, [a, s0], [s1, b]); } };
    for (const s of gaps) cut(s - 0.025, s + 0.025);
    if (gate) cut(gate[0], gate[1]);
    for (const [s0, s1] of cuts) {
      const w = s1 - s0, outer = new PlaneGeometry(w, FENCE_H), uv = outer.attributes.uv;
      for (let i = 0; i < uv.count; i++) uv.setX(i, (s0 + uv.getX(i) * w) / TEX_LEN);
      k.geo(paintFence, outer, (s0 + s1) / 2, FENCE_H / 2 + 0.03, 0.012);
      k.box(ply, w, FENCE_H, 0.006, (s0 + s1) / 2, FENCE_H / 2 + 0.03, 0.003);
      outer.dispose();
    }
    // Posts stand at every other joint, with two rails.
    // The front run also gets kickers to stakes.
    for (let s = 0, i = 0; s <= len + 0.01; s += PANEL * 2, i++) {
      if (gate && s > gate[0] - 0.2 && s < gate[1] + 0.2) continue;
      const x = Math.min(s, len - 0.05);
      k.box(timber, 0.09, 2.6, 0.09, x, 1.3, -0.055);
      if (kick && i % 2 === 0) {
        k.beam(timber, [x, 1.7, -0.12], [x - 0.02, 0.05, -1.45], 0.04, 0.09);
        k.box(timber, 0.05, 0.6, 0.05, x, 0.15, -1.5);
      }
    }
    for (const y of [0.45, 2.1]) for (const [s0, s1] of cuts) k.box(timber, s1 - s0, 0.09, 0.04, (s0 + s1) / 2, y, -0.12);
    return len;
  };
  run(X0, Z0, X1, Z0, { gaps: GAPS.map(x => x - X0), gate: [GATE[0] - X0, GATE[1] - X0], kick: true });
  run(X1, Z0, X1, Z1);
  run(X1, Z1, X0, Z1);
  run(X0, Z1, X0, Z0);

  // The gate: two weld-mesh leaves on tube frames.
  // One leaf is closed; one is swung in.
  const gateBase = frameAt(X0, Z0, 0);
  const leaf = (s0, yaw) => {
    k.at(gateBase.clone().multiply(frameAt(s0, 0, yaw)));
    const w = 3.35, h = 2.2;
    for (const [a, b] of [[[0, 0.08, 0], [w, 0.08, 0]], [[0, h, 0], [w, h, 0]], [[0, 0.08, 0], [0, h, 0]], [[w, 0.08, 0], [w, h, 0]], [[0, h / 2, 0], [w, h / 2, 0]]]) k.rod(galv, 0.024, a, b);
    for (let x = 0.1; x < w; x += 0.1) k.box(galv, 0.006, h - 0.1, 0.006, x, h / 2 + 0.04, 0);
    for (let y = 0.25; y < h; y += 0.2) k.box(galv, w, 0.006, 0.006, w / 2, y, 0);
  };
  leaf(GATE[0] - X0 + 0.05, 0);
  leaf(GATE[1] - X0 - 0.05, Math.PI - 1.13);
  k.at(gateBase);
  for (const s of [GATE[0] - X0, GATE[1] - X0]) k.cyl(galv, 0.05, 2.7, s, 1.35, 0);

  /* formwork and rebar */
  k.at();
  const FW = [14, 22], FZ = -16.35, FH = 3;
  // Film-faced panels, two shades, with hairline joints.
  for (let x = FW[0], i = 0; x < FW[1] - 0.01; x += PANEL, i++) {
    const w = Math.min(PANEL, FW[1] - x) - 0.01;
    k.box(i % 2 ? formA : formB, w, FH, 0.02, x + w / 2, FH / 2, FZ);
    k.box(formB, w, FH, 0.02, x + w / 2, FH / 2, FZ - 0.4);
  }
  // Timber beams stand on the face, and steel walers cross them.
  // Tie rods go through both.
  for (let x = FW[0] + 0.25; x < FW[1]; x += 0.5) k.box(h20, 0.08, FH, 0.2, x, FH / 2, FZ + 0.11);
  for (const y of [0.5, 1.5, 2.5]) {
    k.box(darkSteel, FW[1] - FW[0] + 0.2, 0.12, 0.1, (FW[0] + FW[1]) / 2, y, FZ + 0.26);
    for (let x = FW[0] + 0.5; x < FW[1]; x += 1) {
      k.rod(darkSteel, 0.012, [x, y, FZ - 0.55], [x, y, FZ + 0.42], 6);
      k.box(darkSteel, 0.1, 0.1, 0.04, x, y, FZ + 0.33);
    }
  }
  // Push-pull props hold the face, each with a kicker and plate.
  for (let x = FW[0] + 1; x < FW[1]; x += 2) {
    k.rod(prop, 0.03, [x, 2.4, FZ + 0.32], [x, 0.06, FZ + 2.75]);
    k.rod(prop, 0.024, [x, 0.9, FZ + 0.32], [x, 0.06, FZ + 1.7]);
    k.box(darkSteel, 0.22, 0.02, 0.22, x, 0.04, FZ + 2.75);
  }
  // Starter bars stand out of the form's top, two layers.
  for (let x = FW[0] + 0.1; x < FW[1]; x += 0.2) for (const z of [FZ - 0.1, FZ - 0.3]) k.rod(rebar, 0.008, [x, FH - 0.4, z], [x, FH + 0.75, z], 5);
  for (const y of [FH + 0.3, FH + 0.65]) for (const z of [FZ - 0.1, FZ - 0.3]) k.rod(rebar, 0.008, [FW[0], y, z], [FW[1], y, z], 5);
  // Column cages on their footings.
  for (const [cx, lean] of [[25.6, 0], [27.1, 0.02], [28.6, 0], [30.1, -0.015]]) {
    const cz = -17.6, top = 4.4, h = 0.19;
    k.box(concrete, 1.5, 0.4, 1.5, cx, 0.2, cz);
    k.at(new Matrix4().makeRotationZ(lean).setPosition(cx, 0.4, cz));
    for (const [bx, bz] of [[-h, -h], [h, -h], [h, h], [-h, h], [0, -h], [h, 0], [0, h], [-h, 0]]) k.rod(rebar, 0.0125, [bx, 0, bz], [bx, top, bz], 6);
    for (let y = 0.1; y < top - 0.05; y += 0.15) {
      for (const s of [-1, 1]) {
        k.box(rebar, 2 * h + 0.03, 0.012, 0.012, 0, y, s * h);
        k.box(rebar, 0.012, 0.012, 2 * h + 0.03, s * h, y, 0);
      }
    }
    k.at();
  }

  /* cabins */
  const cabinPlane = (w, h, uscale) => { const p = new PlaneGeometry(w, h), uv = p.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setX(i, uv.getX(i) * uscale); return p; };
  const front = cabinPlane(CAB_L - 0.3, CAB_H - 0.3, 1), end = cabinPlane(CAB_D - 0.3, CAB_H - 0.3, CAB_D / CAB_L);
  const cabin = (y0, lit) => {
    const x0 = CAB_X, z0 = CAB_Z, cx = x0 + CAB_L / 2, cz = z0 - CAB_D / 2, cy = y0 + CAB_H / 2;
    // The frame: corner posts, top and bottom rails, corner castings.
    for (const x of [x0 + 0.08, x0 + CAB_L - 0.08]) for (const z of [z0 - 0.08, z0 - CAB_D + 0.08]) {
      k.box(cabinFrame, 0.16, CAB_H, 0.16, x, cy, z);
      for (const y of [y0 + 0.06, y0 + CAB_H - 0.06]) k.box(darkSteel, 0.18, 0.12, 0.18, x, y, z);
    }
    for (const y of [y0 + 0.08, y0 + CAB_H - 0.08]) for (const z of [z0 - 0.08, z0 - CAB_D + 0.08]) k.box(cabinFrame, CAB_L - 0.2, 0.16, 0.14, cx, y, z);
    for (const y of [y0 + 0.08, y0 + CAB_H - 0.08]) for (const x of [x0 + 0.08, x0 + CAB_L - 0.08]) k.box(cabinFrame, 0.14, 0.16, CAB_D - 0.2, x, y, cz);
    // The walls: ribbed steel on all four sides.
    k.geo(cabinWall, front, cx, cy, z0 - 0.06);
    k.geo(cabinWall, front, cx, cy, z0 - CAB_D + 0.06, 0, Math.PI);
    k.geo(cabinWall, end, x0 + 0.06, cy, cz, 0, -Math.PI / 2);
    k.geo(cabinWall, end, x0 + CAB_L - 0.06, cy, cz, 0, Math.PI / 2);
    k.box(cabinFrame, CAB_L, 0.08, CAB_D, cx, y0 + CAB_H - 0.02, cz);
    // Two windows behind grilles; lit[i] says which one glows.
    [x0 + 2.6, x0 + 4.7].forEach((wx, i) => {
      const wy = y0 + 1.55, ww = 1.0, wh = 0.85, fz = z0 - 0.04;
      k.box(lit[i] ? windowLit : glass, ww, wh, 0.01, wx, wy, z0 - 0.055);
      k.box(cabinFrame, ww + 0.1, 0.05, 0.05, wx, wy + wh / 2 + 0.025, fz);
      k.box(cabinFrame, ww + 0.14, 0.06, 0.1, wx, wy - wh / 2 - 0.03, fz + 0.02);
      for (const s of [-1, 1]) k.box(cabinFrame, 0.05, wh, 0.05, wx + s * (ww / 2 + 0.025), wy, fz);
      for (let b = -2; b <= 2; b++) k.rod(darkSteel, 0.008, [wx + b * 0.2, wy - wh / 2, z0 + 0.03], [wx + b * 0.2, wy + wh / 2, z0 + 0.03], 5);
      for (const s of [-1, 1]) k.box(darkSteel, ww, 0.03, 0.01, wx, wy + s * (wh / 2 - 0.05), z0 + 0.035);
    });
    // The door, its frame and handle, and a bulkhead lamp over it.
    const dx = x0 + 0.95;
    k.box(door, 0.9, 2.0, 0.03, dx, y0 + 0.16 + 1.0, z0 - 0.045);
    for (const s of [-1, 1]) k.box(cabinFrame, 0.05, 2.05, 0.06, dx + s * 0.475, y0 + 1.18, z0 - 0.03);
    k.box(cabinFrame, 1.0, 0.05, 0.06, dx, y0 + 2.2, z0 - 0.03);
    k.box(galv, 0.12, 0.025, 0.04, dx + 0.32, y0 + 1.15, z0 - 0.01);
    k.box(darkSteel, 0.26, 0.13, 0.1, dx, y0 + 2.38, z0 - 0.01);
    k.box(doorLamp, 0.2, 0.08, 0.01, dx, y0 + 2.37, z0 + 0.045);
  };
  // Sleepers under the stack.
  for (const x of [CAB_X + 0.4, CAB_X + CAB_L / 2, CAB_X + CAB_L - 0.4]) k.box(timber, 0.2, SLEEPER, CAB_D + 0.3, x, SLEEPER / 2, CAB_Z - CAB_D / 2);
  cabin(SLEEPER, [false, true]);
  cabin(UPPER, [true, false]);
  front.dispose(); end.dispose();
  // An air unit on the upper cabin's far end.
  k.box(cabinFrame, 0.35, 0.55, 0.8, CAB_X + CAB_L + 0.2, UPPER + 1.0, CAB_Z - 1.2);
  k.box(black, 0.01, 0.42, 0.42, CAB_X + CAB_L + 0.38, UPPER + 1.0, CAB_Z - 1.2);
  // A walkway serves the upper door; a stair goes down.
  const wz0 = CAB_Z + 0.05, wz1 = CAB_Z + 0.95, wy = UPPER + 0.03, wx0 = CAB_X - 0.1, wx1 = CAB_X + 4.1;
  k.box(grate, wx1 - wx0, 0.05, wz1 - wz0, (wx0 + wx1) / 2, wy, (wz0 + wz1) / 2);
  for (const x of [wx0 + 0.1, wx1 - 0.1]) k.rod(galv, 0.04, [x, 0.02, wz1 - 0.06], [x, wy, wz1 - 0.06]);
  for (const x of [wx0 + 0.03, wx0 + 1.4, wx0 + 2.75, wx1 - 0.6]) k.rod(galv, 0.022, [x, wy, wz1 - 0.03], [x, wy + 1.1, wz1 - 0.03], 6);
  for (const y of [0.55, 1.1]) k.rod(galv, 0.02, [wx0, wy + y, wz1 - 0.03], [wx1 - 0.6, wy + y, wz1 - 0.03], 6);
  for (const y of [0.55, 1.1]) k.rod(galv, 0.02, [wx0 + 0.03, wy + y, wz0], [wx0 + 0.03, wy + y, wz1 - 0.03], 6);
  const sx0 = wx1, sx1 = wx1 + 3.6, steps = 13;
  for (const z of [wz0 + 0.05, wz1 - 0.05]) {
    k.beam(galv, [sx0, wy - 0.12, z], [sx1, -0.08, z], 0.22, 0.05);
    k.rod(galv, 0.02, [sx0, wy + 1.0, z], [sx1, 1.0, z], 6);
    k.rod(galv, 0.022, [sx1 - 0.05, 0.02, z], [sx1 - 0.05, 1.0, z], 6);
  }
  for (let i = 1; i < steps; i++) k.box(grate, 0.26, 0.035, wz1 - wz0 - 0.12, sx0 + i * (sx1 - sx0) / steps, wy - i * wy / steps, (wz0 + wz1) / 2);

  /* excavator */
  // Undercarriage, in its own heading: track frames, rollers, idlers, chains of shoes.
  k.at(frameAt(DIG[0], DIG[1], DIG_TRACKS));
  const TC = 1.85, TR = 0.4, TY = 0.45, GAUGE = 2.38, PITCH = 0.19;
  const straight = 2 * TC, arc = Math.PI * TR, per = 2 * straight + 2 * arc;
  // A place on the chain loop: x, y, angle, outward normal.
  const oval = s => {
    if (s < straight) return [-TC + s, TY + TR, 0, 0, 1];
    s -= straight;
    if (s < arc) { const a = Math.PI / 2 - s / TR; return [TC + TR * Math.cos(a), TY + TR * Math.sin(a), a - Math.PI / 2, Math.cos(a), Math.sin(a)]; }
    s -= arc;
    if (s < straight) return [TC - s, TY - TR, Math.PI, 0, -1];
    s -= straight;
    const a = -Math.PI / 2 - s / TR;
    return [-TC + TR * Math.cos(a), TY + TR * Math.sin(a), a - Math.PI / 2, Math.cos(a), Math.sin(a)];
  };
  for (const side of [-1, 1]) {
    const z = side * GAUGE / 2;
    k.box(yellow, 2 * TC, 0.42, 0.4, 0, TY, z);
    k.box(yellow, 1.2, 0.12, 0.5, 0.2, TY + 0.27, z);
    for (const x of [-TC, TC]) k.cyl(darkSteel, x > 0 ? 0.36 : 0.33, 0.44, x, TY, z, Math.PI / 2, 0, 0, 16);
    for (let t = 0; t < 10; t++) { const a = t / 10 * Math.PI * 2; k.box(darkSteel, 0.09, 0.07, 0.12, -TC + 0.37 * Math.cos(a), TY + 0.37 * Math.sin(a), z, 0, 0, a); }
    for (let i = 0; i < 7; i++) k.cyl(darkSteel, 0.085, 0.42, -1.4 + i * 0.47, 0.16, z, Math.PI / 2, 0, 0, 10);
    for (const x of [-0.7, 0.8]) k.cyl(darkSteel, 0.065, 0.2, x, TY + 0.27, z, Math.PI / 2, 0, 0, 8);
    for (let s = 0; s < per - 0.01; s += per / Math.round(per / PITCH)) {
      const [x, y, ang, nx, ny] = oval(s);
      k.box(track, 0.18, 0.035, 0.6, x, y, z, 0, 0, ang);
      k.box(track, 0.03, 0.03, 0.6, x + nx * 0.03, y + ny * 0.03, z, 0, 0, ang);
    }
    k.box(black, 0.3, 0.04, 0.22, 0.6, TY + 0.38, z + side * 0.32);
  }
  k.box(yellow, 1.5, 0.45, GAUGE - 0.38, 0, 0.78, 0);
  k.cyl(darkSteel, 0.95, 0.18, 0, 1.08, 0, 0, 0, 0, 24);

  // The house: deck, counterweight, engine hood, cab, tank box.
  k.at(frameAt(DIG[0], DIG[1], DIG_HOUSE));
  k.box(yellow, 3.3, 0.14, 2.5, -0.45, 1.24, 0);
  const cw = new CylinderGeometry(2.7, 2.7, 0.95, 20, 1, false, 1.5 * Math.PI - 0.47, 0.94);
  k.geo(yellow, cw, 0, 1.79, 0);
  cw.dispose();
  k.box(yellow, 1.75, 1.05, 2.48, -1.25, 1.8, 0);
  k.box(black, 1.5, 0.03, 0.9, -1.25, 2.33, -0.5);
  for (const z of [-1.245, 1.245]) for (let i = 0; i < 6; i++) k.box(black, 0.04, 0.5, 0.01, -1.8 + i * 0.12, 1.85, z);
  k.box(black, 0.02, 0.95, 2.4, -0.38, 1.8, 0);
  k.cyl(black, 0.06, 0.45, -1.0, 2.55, -0.65, 0, 0, 0, 10);
  // The tank box right of the boom, with a hand rail.
  k.box(yellow, 1.55, 0.95, 1.0, 0.35, 1.75, -0.75);
  k.box(black, 0.02, 0.8, 0.9, 1.13, 1.75, -0.75);
  for (const x of [-0.35, 0.5, 1.05]) k.rod(yellow, 0.02, [x, 2.23, -1.2], [x, 2.85, -1.2], 6);
  k.rod(yellow, 0.02, [-0.35, 2.85, -1.2], [1.05, 2.85, -1.2], 6);
  // The cab: panels, posts, roof, glass, door handle, seat.
  const CX = [-0.55, 1.1], CZ = [0.27, 1.25], cx = (CX[0] + CX[1]) / 2, cz = (CZ[0] + CZ[1]) / 2;
  k.box(yellow, CX[1] - CX[0], 0.35, CZ[1] - CZ[0], cx, 1.45, cz);
  for (const x of [CX[0] + 0.035, CX[1] - 0.035]) for (const z of [CZ[0] + 0.035, CZ[1] - 0.035]) k.box(black, 0.07, 1.34, 0.07, x, 2.3, z);
  k.box(black, 0.06, 1.3, 0.06, cx + 0.1, 2.3, CZ[1] - 0.03);
  k.box(yellow, CX[1] - CX[0] + 0.08, 0.08, CZ[1] - CZ[0] + 0.06, cx, 3.0, cz);
  for (const x of [-0.3, 0.3, 0.85]) k.rod(black, 0.02, [x, 3.08, CZ[0] + 0.05], [x, 3.08, CZ[1] - 0.05], 6);
  k.box(glass, 0.02, 1.25, CZ[1] - CZ[0] - 0.1, CX[1] - 0.01, 2.28, cz, 0, 0, -0.06);
  k.box(glass, CX[1] - CX[0] - 0.12, 1.25, 0.02, cx, 2.28, CZ[1] - 0.01);
  k.box(glass, CX[1] - CX[0] - 0.12, 1.25, 0.02, cx, 2.28, CZ[0] + 0.01);
  k.box(glass, 0.02, 0.7, CZ[1] - CZ[0] - 0.1, CX[0] + 0.01, 2.55, cz);
  k.box(black, 0.02, 0.25, 0.04, cx + 0.4, 2.0, CZ[1] + 0.005);
  k.box(black, 0.5, 0.75, 0.5, cx - 0.15, 1.95, cz);
  k.rod(black, 0.008, [CX[1] + 0.01, 1.75, cz - 0.1], [CX[1] + 0.03, 2.6, cz + 0.05], 5);
  k.rod(black, 0.012, [CX[1] - 0.1, 2.7, CZ[1]], [CX[1] - 0.1, 2.95, CZ[1] + 0.25], 5);
  k.box(black, 0.04, 0.24, 0.16, CX[1] - 0.1, 3.0, CZ[1] + 0.3);
  k.box(black, 0.16, 0.12, 0.14, CX[1] - 0.05, 3.1, cz + 0.2);

  // Boom, stick and bucket lie in the house's x-y plane.
  // The bucket rests on the ground.
  const add = (p, d, s) => [p[0] + d[0] * s, p[1] + d[1] * s];
  const dir = deg => [Math.cos(deg * Math.PI / 180), Math.sin(deg * Math.PI / 180)];
  const F = [1.05, 1.85], dA = dir(48), K = add(F, dA, 3.2), dB = dir(-18), T = add(K, dB, 2.9);
  const dS = dir(-98), Bp = add(T, dS, 2.9), St = add(T, dS, -0.55);
  const up = d => [-d[1], d[0]], z3 = (p, z = 0) => [p[0], p[1], z];
  k.box(yellow, 0.7, 0.6, 0.5, 1.05, 1.6, 0);
  k.beam(yellow, z3(F), z3(K), 0.62, 0.52);
  k.beam(yellow, z3(add(K, dA, -0.3)), z3(T), 0.55, 0.5);
  k.box(yellow, 0.5, 0.55, 0.52, K[0], K[1], 0, 0, 0, 0.26);
  k.beam(yellow, z3(St), z3(Bp), 0.45, 0.4);
  for (const p of [F, T, Bp]) k.cyl(darkSteel, 0.11, 0.62, p[0], p[1], 0, Math.PI / 2, 0, 0, 12);
  // Hoses ride the boom's top.
  for (const z of [-0.1, 0.1]) {
    const pts = [add(F, up(dA), 0.36), add(K, up(dA), 0.36), add(K, up(dB), 0.32), add(T, up(dB), 0.32)];
    for (let i = 0; i < 3; i++) k.rod(black, 0.022, z3(pts[i], z), z3(pts[i + 1], z), 6);
  }
  // A ram: a barrel, a chrome rod, an eye at each end.
  const ram = (a, b, r, z = 0, f = 0.58) => {
    const m = [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f];
    k.rod(yellow, r, z3(a, z), z3(m, z), 12);
    k.rod(chrome, r * 0.55, z3(m, z), z3(b, z), 10);
    for (const p of [a, b]) k.cyl(darkSteel, r * 0.9, 0.12, p[0], p[1], z, Math.PI / 2, 0, 0, 10);
  };
  const boomLow = add(add(F, dA, 1.7), up(dA), -0.36);
  for (const z of [-0.36, 0.36]) ram([1.3, 1.35], boomLow, 0.09, z);
  ram(add(add(K, dA, -0.9), up(dA), 0.42), St, 0.085);
  const out = [-up(dS)[0], -up(dS)[1]];
  const bTop = add(add(T, dS, -0.2), out, 0.28), bLow = add(add(Bp, dS, -0.4), out, 0.25);
  ram(bTop, bLow, 0.075);
  k.beam(darkSteel, z3(bLow, 0.12), z3(add(Bp, out, 0.2), 0.12), 0.08, 0.04);
  k.beam(darkSteel, z3(bLow, -0.12), z3(add(Bp, out, 0.2), -0.12), 0.08, 0.04);
  k.beam(darkSteel, z3(bLow, 0.18), z3(add(Bp, dS, -0.45), 0.18), 0.08, 0.04);
  k.beam(darkSteel, z3(bLow, -0.18), z3(add(Bp, dS, -0.45), -0.18), 0.08, 0.04);
  // The bucket: side plates, a wrapper, an edge, five teeth.
  const prof = [[-0.15, 0.1], [0.25, 0.15], [0.75, -0.1], [0.95, -0.42], [0.55, -0.46], [0.15, -0.38], [-0.18, -0.15]].map(p => [Bp[0] + p[0], Bp[1] + p[1]]);
  const sh = new Shape();
  prof.forEach((p, i) => i ? sh.lineTo(p[0], p[1]) : sh.moveTo(p[0], p[1]));
  const plate = new ExtrudeGeometry(sh, { depth: 0.025, bevelEnabled: false });
  for (const z of [0.475, -0.5]) k.geo(darkSteel, plate, 0, 0, z);
  plate.dispose();
  const wrap = [prof[0], prof[6], prof[5], prof[4], prof[3]];
  for (let i = 0; i < 4; i++) k.beam(darkSteel, z3(wrap[i]), z3(wrap[i + 1]), 0.03, 0.98);
  k.box(black, 0.1, 0.04, 1.0, prof[3][0] - 0.02, prof[3][1] + 0.02, 0);
  for (let i = -2; i <= 2; i++) k.box(black, 0.16, 0.05, 0.08, prof[3][0] + 0.1, prof[3][1] + 0.03, i * 0.21, 0, 0, -0.1);

  /* flood tower */
  // A trailer on outriggers, a three-stage mast, four floods.
  const towerFrame = frameAt(TOWER[0], TOWER[1], TOWER_YAW);
  k.at(towerFrame);
  k.box(towerPaint, 2.3, 0.9, 1.2, 0, 1.0, 0);
  k.box(black, 0.01, 0.5, 0.8, 1.155, 1.05, 0);
  for (const z of [-0.601, 0.601]) { k.box(black, 0.8, 0.5, 0.01, -0.3, 1.05, z); k.box(black, 0.5, 0.3, 0.01, 0.6, 1.1, z); }
  for (const z of [-0.72, 0.72]) k.cyl(black, 0.32, 0.2, 0.1, 0.32, z, Math.PI / 2, 0, 0, 16);
  k.rod(darkSteel, 0.04, [1.15, 0.6, 0], [2.1, 0.45, 0]);
  k.cyl(black, 0.08, 0.05, 2.0, 0.08, 0, Math.PI / 2, 0, 0, 10);
  for (const [x, z] of [[1, 0.6], [1, -0.6], [-1, 0.6], [-1, -0.6]]) {
    k.rod(darkSteel, 0.035, [x, 0.8, z], [x * 1.45, 0.06, z * 2.1]);
    k.box(darkSteel, 0.25, 0.03, 0.25, x * 1.45, 0.03, z * 2.1);
  }
  const mx = -0.85;
  for (const [w, y0, y1] of [[0.2, 1.45, 4.3], [0.16, 4.1, 6.85], [0.12, 6.65, 7.95]]) k.box(galv, w, y1 - y0, w, mx, (y0 + y1) / 2, 0);
  k.rod(black, 0.012, [mx + 0.12, 1.5, 0.05], [mx + 0.08, 7.8, 0.05], 5);
  k.box(galv, 0.08, 0.08, 1.7, mx, 7.98, 0);
  for (const z of [-0.75, -0.3, 0.3, 0.75]) {
    k.at(towerFrame.clone().multiply(new Matrix4().makeRotationZ(-0.62).setPosition(mx + 0.12, 8.08, z)));
    k.box(black, 0.14, 0.38, 0.4, 0, 0, 0);
    k.box(floodFace, 0.01, 0.32, 0.34, 0.075, 0, 0);
    k.at(towerFrame);
  }
  k.at();
  k.build(group, keep);

  /* light */
  const light = new SpotLight(cold, FLOOD, FLOOD_REACH, 0.62, 0.75, 2);
  light.position.set(mx + 0.2, 8.0, 0).applyMatrix4(towerFrame);
  light.target.position.fromArray(AIM);
  group.add(light, light.target);
  // Glow pools: the spill through the gate, and the door lamps.
  const glows = [
    [coldPool, (GATE[0] + GATE[1]) / 2, 0.175, 1.4, 7.5, 3.2],
    [coldPool, (GATE[0] + GATE[1]) / 2 - 0.5, 0.03, -2.8, 8, 6],
    [warmPool, CAB_X + 0.95, 0.03, CAB_Z + 0.8, 2.6, 2.2],
    [warmPool, CAB_X + 0.95, UPPER + 0.06, CAB_Z + 0.5, 2.2, 1.0],
  ];
  const air = new Sprite(dome);
  air.position.set(24, 5.5, -12.5);
  air.scale.set(26, 13, 1);
  air.renderOrder = 3;
  group.add(air);
  const poolGeo = keep(new PlaneGeometry(1, 1));
  for (const [mat, x, y, z, sx, sz] of glows) {
    const m = new Mesh(poolGeo, mat);
    m.rotation.x = -Math.PI / 2;
    m.scale.set(sx, sz, 1);
    m.position.set(x, y, z);
    m.renderOrder = 2;
    group.add(m);
  }

  /** k: how much the lamps show, 0 by day to 1 at night, times the Dev level. */
  function setLevel(lv) {
    light.intensity = FLOOD * lv;
    floodFace.color.copy(cold).multiplyScalar(20 * lv);
    windowLit.color.copy(warm).multiplyScalar(3 * lv);
    doorLamp.color.copy(warm).multiplyScalar(10 * lv);
    dome.color.copy(cold).multiplyScalar(0.05 * lv);
    warmPool.color.copy(warm).multiplyScalar(0.22 * lv);
    coldPool.color.copy(cold).multiplyScalar(0.12 * lv);
  }
  setLevel(1);
  return { group, light, setLevel };
}
