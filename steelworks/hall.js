// Steelworks hall: the furnace, the cast floor, the channels and the roof.
// Static parts merge into one mesh; the drill and the clay gun move.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { FURNACE, TAP, TAP_DIR, TAP_Y, LOW_Y, ROOF_Y, HALL, COL_X, CHANNELS, CARVE, KERB, SKIM, LADLE, LADLE_RIM, SLAG_PIT, POT_RIM, FRONT_Z, WIN, polyLength, polyAt, polyNear } from './layout.js';
import { HALL_VS, HALL_FS, NL, SHADOWED } from './shaders.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const UP = V(0, 1, 0);

// Surface kinds: the shader draws each one's relief.
const K = { steel: 0, sand: 1, brick: 2, plate: 3, sheet: 4 };
// Finishes: albedo, roughness, kind. Low albedo; the light does the work.
const M = {
  sand: [[0.17, 0.135, 0.105], 0.9, K.sand],
  bed: [[0.05, 0.042, 0.036], 0.85, K.sand],
  brick: [[0.2, 0.135, 0.095], 0.85, K.brick],
  shell: [[0.12, 0.115, 0.115], 0.5, K.plate],
  steel: [[0.1, 0.1, 0.11], 0.45, K.steel],
  dark: [[0.05, 0.05, 0.054], 0.4, K.steel],
  rust: [[0.2, 0.105, 0.06], 0.65, K.steel],
  wall: [[0.13, 0.135, 0.15], 0.6, K.sheet],
  roof: [[0.07, 0.07, 0.075], 0.8, K.sheet],
  clay: [[0.3, 0.19, 0.12], 0.9, K.sand],
  low: [[0.1, 0.085, 0.075], 0.8, K.sand],
  pane: [[0.02, 0.025, 0.035], 0.3, K.steel],
};

export function hallMaterial() {
  const vec = (n, f) => Array.from({ length: n }, f);
  const uniforms = {
    uLA: { value: vec(NL, () => new THREE.Vector4(0, -50, 0, 1)) },
    uLB: { value: vec(NL, () => new THREE.Vector3(0, -50, 0)) },
    uLC: { value: vec(NL, () => new THREE.Vector3()) },
    uSP: { value: vec(SHADOWED, () => new THREE.Vector3()) },
    uSoft: { value: 1 },
    uShaftC: { value: new THREE.Vector3(0.62, 0.88, 1.3) },
    uAmb: { value: new THREE.Vector3(0.085, 0.12, 0.185) },
    uGlowC: { value: new THREE.Vector3(1.0, 0.38, 0.07) }, uGlowK: { value: 1 }, uHot: { value: 0 },
  };
  for (let i = 0; i < SHADOWED; i++) uniforms[`uSM${i}`] = { value: null };
  return new THREE.ShaderMaterial({ vertexShader: HALL_VS, fragmentShader: HALL_FS, uniforms, side: THREE.DoubleSide });
}

// Gives a geometry its finish. glow 1 is a peephole, 2 the taphole clay, -1 a window.
function finish(g, [col, rough, kind], glow = 0) {
  const n = g.attributes.position.count, c = new Float32Array(n * 3), m = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) { c.set(col, i * 3); m.set([glow, rough, kind], i * 3); }
  g.setAttribute('color', new THREE.BufferAttribute(c, 3));
  g.setAttribute('aM', new THREE.BufferAttribute(m, 3));
  g.deleteAttribute('uv');
  return g;
}

/* ---------- the channels: a lined bed and a brick kerb, swept along each path ---------- */
// The section from the centre out: distance past the half width, height, finish.
const section = (bed, h) => [[-h, bed, 0], [-0.12, bed, 0], [0, bed + 0.12, 0], [0.03, -0.03, 0], [0.07, 0.07, 1], [0.12, 0.1, 1], [KERB - 0.16, 0.1, 1], [KERB - 0.1, 0.07, 1], [KERB, -0.05, 1]];
const bedAt = (ch, s) => ch.y0 + (ch.y1 - ch.y0) * Math.min(1, s / ch.L);
const chans = CHANNELS.map(ch => ({ ...ch, L: polyLength(ch.pts) }));

// The top a kerb may keep where another channel crosses it.
function cutAt(self, x, z) {
  let top = 9;
  for (const ch of chans) {
    if (ch === self) continue;
    const [d, s] = polyNear(ch.pts, x, z), e = d - ch.w / 2;
    if (e < 0.03) top = Math.min(top, bedAt(ch, s) - 0.01);
  }
  return top;
}
function channel(ch) {
  const pos = [], col = [], aM = [], idx = [];
  const p = new THREE.Vector2(), d = new THREE.Vector2(), hw = ch.w / 2;
  // Rows: a round cap at the head, the path, then a cap on the trough's end.
  const rows = [], capped = ch.id === 'trough', n = Math.round(ch.L / 0.09);
  for (let i = 0; i <= n; i++) rows.push([(i / n) * ch.L, 0]);
  if (capped) for (let i = 1; i <= 9; i++) rows.push([ch.L, (i / 9) * Math.PI / 2]);
  for (const sg of [-1, 1]) {
    const first = pos.length / 3;
    let ns = 0;
    for (const [s, turn] of rows) {
      polyAt(ch.pts, Math.min(s, ch.L - 1e-3), p, d);
      polyAt(ch.pts, s, p);
      const c = Math.cos(turn), q = Math.sin(turn);
      const nx = -d.y * sg * c + d.x * q, nz = d.x * sg * c + d.y * q;
      const sec = section(bedAt(ch, s), hw);
      ns = sec.length;
      for (const [o, y, f] of sec) {
        const x = p.x + nx * (hw + o), z = p.y + nz * (hw + o);
        const cut = cutAt(ch, x, z);
        pos.push(x, Math.min(y, cut), z);
        const m = cut < y ? M.bed : f ? M.brick : M.bed;
        col.push(...m[0]); aM.push(0, m[1], m[2]);
      }
    }
    for (let i = 0; i < rows.length - 1; i++) for (let j = 0; j < ns - 1; j++) {
      const a = first + i * ns + j, b = a + 1, c = a + ns, e = c + 1;
      if (sg > 0) idx.push(a, b, c, b, e, c); else idx.push(a, c, b, b, c, e);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.setAttribute('aM', new THREE.Float32BufferAttribute(aM, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

// The sand floor: it drops away under the channels; the kerbs hide the edge.
function sandFloor() {
  const { x0, x1, z0, z1, cell } = CARVE;
  const nx = Math.round((x1 - x0) / cell), nz = Math.round((z1 - z0) / cell);
  const g = new THREE.PlaneGeometry(x1 - x0, z1 - z0, nx, nz).rotateX(-Math.PI / 2).translate((x0 + x1) / 2, 0, (z0 + z1) / 2);
  const P = g.attributes.position;
  for (let i = 0; i < P.count; i++) {
    const x = P.getX(i), z = P.getZ(i);
    let d = 9;
    for (const ch of chans) d = Math.min(d, polyNear(ch.pts, x, z)[0] - ch.w / 2);
    const rim = x <= x0 + 1e-3 || x >= x1 - 1e-3 || z <= z0 + 1e-3;
    // Raked sand: low, wide swells away from the kerbs.
    const swell = rim ? 0 : 0.035 * Math.sin(x * 1.9 + Math.sin(z * 1.3)) * Math.sin(z * 2.3 + x * 0.7) * Math.min(1, Math.max(0, d - KERB) * 2);
    P.setY(i, d < 0.24 ? -0.95 : swell);
  }
  g.computeVertexNormals();
  return finish(g, M.sand);
}

export function buildHall(mat) {
  const parts = [];
  const add = (g, m, glow) => { parts.push(finish(g, m, glow)); return g; };
  const box = (x0, y0, z0, x1, y1, z1, m, glow) => add(new THREE.BoxGeometry(x1 - x0, y1 - y0, z1 - z0).translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2), m, glow);
  // A box from a to b, w wide and h tall, centred on the segment.
  function beam(a, b, w, h, m, up = UP) {
    const d = b.clone().sub(a), len = d.length();
    const z = d.normalize(), x = V(0, 0, 0).crossVectors(up, z).normalize(), y = V(0, 0, 0).crossVectors(z, x);
    const t = new THREE.Matrix4().makeBasis(x, y, z).setPosition(a.clone().add(b).multiplyScalar(0.5));
    return add(new THREE.BoxGeometry(w, h, len).applyMatrix4(t), m);
  }
  // An I section standing from y0 to y1; f is the way its web faces.
  function column(x, z, y0, y1, w, f, m = M.steel) {
    const s = V(-f.z, 0, f.x);
    for (const k of [-1, 1]) beam(V(x + s.x * k * w / 2, y0, z + s.z * k * w / 2), V(x + s.x * k * w / 2, y1, z + s.z * k * w / 2), w * 0.14, w, m, f);
    beam(V(x, y0, z), V(x, y1, z), w, w * 0.12, m, f);
    // A base plate, bolted down.
    add(new THREE.CylinderGeometry(w * 0.95, w * 1.05, 0.16, 4).rotateY(Math.PI / 4 + Math.atan2(f.x, f.z)).translate(x, y0 + 0.08, z), M.rust);
  }
  // A round bar from a to b, with a flange at each end when fl is set.
  function bar(a, b, r, m, seg = 12, fl = 0) {
    const d = b.clone().sub(a), len = d.length(), q = new THREE.Quaternion().setFromUnitVectors(UP, d.clone().normalize());
    const mid = a.clone().add(b).multiplyScalar(0.5);
    add(new THREE.CylinderGeometry(r, r, len, seg, 1, false).applyQuaternion(q).translate(mid.x, mid.y, mid.z), m);
    if (fl) for (const k of [0.12, 0.88]) {
      const c = a.clone().lerp(b, k);
      add(new THREE.CylinderGeometry(r * fl, r * fl, r * 0.35, seg).applyQuaternion(q).translate(c.x, c.y, c.z), M.dark);
    }
  }
  const cyl = (x, z, y0, y1, r0, r1, m, seg = 64, open = true) => add(new THREE.CylinderGeometry(r1, r0, y1 - y0, seg, 1, open).translate(x, (y0 + y1) / 2, z), m);
  const ringTop = (x, z, y, r0, r1, m, seg = 64) => add(new THREE.RingGeometry(r0, r1, seg).rotateX(-Math.PI / 2).translate(x, y, z), m);

  /* the floors */
  box(HALL.x0, LOW_Y, HALL.z0, HALL.x1, -1, FRONT_Z, M.sand);
  box(HALL.x0, -1, HALL.z0, CARVE.x0, 0, FRONT_Z, M.sand);
  box(CARVE.x1, -1, HALL.z0, HALL.x1, 0, FRONT_Z, M.sand);
  box(CARVE.x0, -1, HALL.z0, CARVE.x1, 0, CARVE.z0, M.sand);
  parts.push(sandFloor());
  for (const ch of chans) parts.push(channel(ch));
  // The front edge: a steel curb, open where a spout leaves.
  {
    const gaps = chans.filter(c => c.id !== 'trough').map(c => [polyAtZ(c, FRONT_Z) - c.w / 2 - KERB, polyAtZ(c, FRONT_Z) + c.w / 2 + KERB]).sort((a, b) => a[0] - b[0]);
    let x = HALL.x0;
    for (const [a, b] of [...gaps, [HALL.x1, 0]]) {
      box(x, -0.5, FRONT_Z - 0.12, a, 0.12, FRONT_Z + 0.1, M.rust);
      if (b) box(a, -1, FRONT_Z - 0.1, b, -0.62, FRONT_Z + 0.1, M.rust);
      x = b;
    }
    // Ribs down the face of the cast floor.
    for (let rx = HALL.x0 + 1; rx < HALL.x1; rx += 2.4) box(rx, LOW_Y, FRONT_Z, rx + 0.22, -0.5, FRONT_Z + 0.24, M.steel);
  }
  box(HALL.x0, LOW_Y - 0.5, FRONT_Z, HALL.x1, LOW_Y, HALL.z1, M.low);
  for (const k of [-1.1, 1.1]) box(HALL.x0, LOW_Y, LADLE.z + k - 0.08, HALL.x1, LOW_Y + 0.18, LADLE.z + k + 0.08, M.dark);

  /* the furnace: hearth, bosh, mantle, stack, bustle pipe, tuyeres */
  const { x: fx, z: fz, r: fr } = FURNACE, face = Math.atan2(TAP_DIR.y, TAP_DIR.x);
  cyl(fx, fz, -0.8, 7.2, fr, fr, M.shell, 96);
  cyl(fx, fz, 7.2, 13, fr, fr + 1.4, M.shell, 96);
  cyl(fx, fz, 13, 13.6, fr + 2.6, fr + 2.6, M.rust);
  ringTop(fx, fz, 13, fr + 1.4, fr + 2.6, M.rust);
  cyl(fx, fz, 13.6, ROOF_Y + 6, fr + 1.4, fr - 0.4, M.shell);
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 + face + Math.PI / 8;
    column(fx + Math.cos(a) * (fr + 2.4), fz + Math.sin(a) * (fr + 2.4), 0, 13, 0.8, V(Math.cos(a), 0, Math.sin(a)));
  }
  add(new THREE.TorusGeometry(fr + 3.6, 0.85, 20, 96).rotateX(Math.PI / 2).translate(fx, 11, fz), M.rust);
  // Flanged joints round the bustle pipe.
  for (let i = 0; i < 12; i++) {
    const a = ((i + 0.5) / 12) * Math.PI * 2;
    add(new THREE.TorusGeometry(0.88, 0.09, 6, 20).rotateY(-a).translate(fx + Math.cos(a) * (fr + 3.6), 11, fz + Math.sin(a) * (fr + 3.6)), M.dark);
  }
  for (let i = 0; i < 20; i++) {
    const a = ((i + 0.5) / 20) * Math.PI * 2 + face, ca = Math.cos(a), sa = Math.sin(a);
    const p0 = V(fx + ca * (fr + 3.4), 10.5, fz + sa * (fr + 3.4));
    const p1 = V(fx + ca * (fr + 1.7), 5.9, fz + sa * (fr + 1.7));
    const p2 = V(fx + ca * (fr - 0.1), 5.2, fz + sa * (fr - 0.1));
    bar(p0, p1, 0.24, M.steel, 12, 1.4);
    bar(p1, p2, 0.22, M.steel, 12, 1.5);
    add(new THREE.SphereGeometry(0.32, 14, 10).translate(p1.x, p1.y, p1.z), M.steel);
    // The tuyere cooler: a ring where the blowpipe meets the shell.
    add(new THREE.CylinderGeometry(0.42, 0.55, 0.3, 16).applyQuaternion(new THREE.Quaternion().setFromUnitVectors(UP, V(ca, 0.2, sa).normalize())).translate(fx + ca * (fr + 0.12), 5.27, fz + sa * (fr + 0.12)), M.rust);
    // The peephole: a glowing eye on a short barrel at the elbow.
    const o = V(ca, -0.1, sa).normalize(), e = p1.clone().addScaledVector(o, 0.5);
    bar(p1, e, 0.15, M.dark, 12);
    add(new THREE.CircleGeometry(0.11, 14).applyQuaternion(new THREE.Quaternion().setFromUnitVectors(V(0, 0, 1), o)).translate(e.x + o.x * 0.01, e.y + o.y * 0.01, e.z + o.z * 0.01), M.steel, 1);
  }
  // Cooling water: a header ring on the hearth and its risers.
  for (const y of [3.9, 7.3]) add(new THREE.TorusGeometry(fr + 0.24, 0.1, 8, 96).rotateX(Math.PI / 2).translate(fx, y, fz), M.rust);
  for (let i = 0; i < 40; i++) {
    const a = (i / 40) * Math.PI * 2 + face, r = fr + 0.24;
    if (i % 4 !== 1) bar(V(fx + Math.cos(a) * r, 3.9, fz + Math.sin(a) * r), V(fx + Math.cos(a) * r, 7.3, fz + Math.sin(a) * r), 0.05, M.dark, 6);
  }

  /* the taphole: a clay mass in a steel frame on the hearth wall */
  const tp = V(TAP.x, TAP_Y, TAP.y), tn = V(TAP_DIR.x, 0, TAP_DIR.y), side = V(-tn.z, 0, tn.x);
  const toFace = new THREE.Quaternion().setFromUnitVectors(V(0, 0, 1), tn);
  add(new THREE.SphereGeometry(0.8, 28, 14).scale(1, 0.95, 0.3).applyQuaternion(toFace).translate(tp.x, tp.y, tp.z), M.clay, 2);
  add(new THREE.TorusGeometry(0.98, 0.17, 10, 32).applyQuaternion(toFace).translate(tp.x + tn.x * 0.06, tp.y, tp.z + tn.z * 0.06), M.dark);
  for (const s of [-1.35, 1.35]) {
    const a = tp.clone().addScaledVector(side, s);
    beam(a.clone().setY(-0.1), a.clone().setY(3.1), 0.3, 0.5, M.steel, tn);
  }
  beam(tp.clone().addScaledVector(side, -1.5).setY(3.1), tp.clone().addScaledVector(side, 1.5).setY(3.1), 0.5, 0.35, M.steel);

  /* the hood over the taphole, and its duct */
  const hc = tp.clone().addScaledVector(tn, 2.0);
  const at = (s, t, y) => hc.clone().addScaledVector(side, s).addScaledVector(tn, t).setY(y);
  beam(at(0, -1.7, 7.4), at(0, 1.7, 6.2), 4.6, 0.12, M.steel);
  for (const s of [-2.3, 2.3]) beam(at(s, -1.7, 7.0), at(s, 1.7, 5.8), 0.12, 0.95, M.steel);
  beam(at(-2.3, 1.7, 5.8), at(2.3, 1.7, 5.8), 0.12, 0.95, M.steel);
  // Stiffeners across the hood's back.
  for (const t of [-1.1, 0, 1.1]) beam(at(-2.3, t, 6.95 - t * 0.35), at(2.3, t, 6.95 - t * 0.35), 0.1, 0.24, M.dark);
  bar(at(0, -0.6, 7), at(0, -0.6, ROOF_Y + 2), 0.95, M.rust, 28);
  for (let y = 8.4; y < ROOF_Y; y += 2.6) add(new THREE.TorusGeometry(0.98, 0.09, 6, 28).rotateX(Math.PI / 2).translate(at(0, -0.6, y).x, y, at(0, -0.6, y).z), M.dark);

  /* the spouts: short lined lips past the floor's edge */
  for (const ch of chans.filter(c => c.id !== 'trough')) {
    const x = polyAtZ(ch, FRONT_Z), b = ch.pts.at(-1), h = ch.w / 2 + 0.3;
    beam(V(x, ch.y1 - 0.2, FRONT_Z - 0.4), V(b.x, ch.y1 - 0.2, b.y), h * 2, 0.34, M.steel);
    for (const s of [-1, 1]) beam(V(x + s * h, ch.y1 + 0.16, FRONT_Z - 0.1), V(b.x + s * h, ch.y1 + 0.16, b.y), 0.1, 0.76, M.steel);
    // Two struts carry the lip.
    for (const s of [-0.7, 0.7]) bar(V(x + s * h, -2.2, FRONT_Z + 0.1), V(b.x + s * h, ch.y1 - 0.3, b.y - 0.1), 0.07, M.dark, 8);
  }
  // The skimmer: a block across the trough; iron runs under it.
  {
    const a = SKIM.clone().addScaledVector(TAP_DIR, -0.55), h = CHANNELS[0].w / 2 + 0.34;
    beam(V(a.x - side.x * h, 0.12, a.y - side.z * h), V(a.x + side.x * h, 0.12, a.y + side.z * h), 0.5, 0.72, M.brick);
    beam(V(a.x - side.x * h, 0.54, a.y - side.z * h), V(a.x + side.x * h, 0.54, a.y + side.z * h), 0.3, 0.14, M.dark);
    for (const s of [-0.6, 0.6]) add(new THREE.TorusGeometry(0.13, 0.035, 6, 14).applyQuaternion(toFace).translate(a.x + side.x * s, 0.68, a.y + side.z * s), M.dark);
  }

  /* the ladle and the slag pot on the low track */
  const vessel = (p, rim, r0, r1, lug) => {
    const y0 = LOW_Y + 0.9;
    cyl(p.x, p.z, y0, rim, r0, r1, M.shell, 48);
    cyl(p.x, p.z, y0 + 0.6, rim, r0 - 0.22, r1 - 0.24, M.clay, 48);
    ringTop(p.x, p.z, rim, r1 - 0.24, r1 + 0.1, M.clay, 48);
    for (const k of [0.25, 0.62, 0.97]) {
      const r = r0 + (r1 - r0) * k;
      add(new THREE.TorusGeometry(r + 0.03, 0.1, 8, 48).rotateX(Math.PI / 2).translate(p.x, y0 + (rim - y0) * k, p.z), M.rust);
    }
    // Trunnions, and the bogie under it.
    for (const s of [-1, 1]) bar(V(p.x + s * (r1 - 0.2), y0 + lug, p.z), V(p.x + s * (r1 + 0.55), y0 + lug, p.z), 0.26, M.dark, 16, 1.4);
    box(p.x - 2.6, LOW_Y + 0.45, p.z - 1.4, p.x + 2.6, LOW_Y + 0.95, p.z + 1.4, M.dark);
    for (const sx of [-1.8, 1.8]) for (const sz of [-1.1, 1.1]) bar(V(p.x + sx, LOW_Y + 0.55, p.z + sz - 0.1), V(p.x + sx, LOW_Y + 0.55, p.z + sz + 0.1), 0.4, M.steel, 18);
  };
  vessel(LADLE, LADLE_RIM, 1.65, 1.95, 1.8);
  vessel(SLAG_PIT, POT_RIM, 1.1, 1.75, 1.6);

  /* the hall: columns, crane runways, trusses, roof, walls */
  for (let z = HALL.z0 + 3; z <= FRONT_Z; z += 7) {
    const [xa, xb] = COL_X, xm = (xa + xb) / 2, half = (xb - xa) / 2;
    column(xa, z, 0, ROOF_Y, 0.9, V(1, 0, 0));
    column(xb, z, 0, ROOF_Y, 0.9, V(1, 0, 0));
    // A truss: three chords and diagonals.
    beam(V(xa, ROOF_Y, z), V(xb, ROOF_Y, z), 0.25, 0.4, M.steel);
    beam(V(xa, ROOF_Y + 1.2, z), V(xm, ROOF_Y + 3.4, z), 0.25, 0.4, M.steel);
    beam(V(xm, ROOF_Y + 3.4, z), V(xb, ROOF_Y + 1.2, z), 0.25, 0.4, M.steel);
    const top = x => ROOF_Y + 1.2 + 2.2 * (1 - Math.abs(x - xm) / half);
    for (let k = 0; k < 10; k++) {
      const x0 = xa + (k * (xb - xa)) / 10, x1 = xa + ((k + 1) * (xb - xa)) / 10;
      beam(k % 2 ? V(x0, top(x0), z) : V(x0, ROOF_Y, z), k % 2 ? V(x1, ROOF_Y, z) : V(x1, top(x1), z), 0.14, 0.14, M.steel);
    }
  }
  for (const x of [COL_X[0] + 0.6, COL_X[1] - 0.6]) beam(V(x, 19, HALL.z0), V(x, 19, HALL.z1), 0.8, 1.6, M.steel);
  // Girts along the walls.
  for (const y of [4, 8, 12]) {
    box(HALL.x0, y, HALL.z0, HALL.x0 + 0.25, y + 0.3, HALL.z1, M.steel);
    box(HALL.x0, y, HALL.z0, HALL.x1, y + 0.3, HALL.z0 + 0.25, M.steel);
    box(HALL.x1 - 0.25, y, HALL.z0, HALL.x1, y + 0.3, HALL.z1, M.steel);
  }
  // The blast main and two water mains along the back wall.
  bar(V(HALL.x0, 9.6, HALL.z0 + 2), V(HALL.x1, 9.6, HALL.z0 + 2), 1.0, M.rust, 24);
  bar(V(HALL.x0, 6.3, HALL.z0 + 1.2), V(HALL.x1, 6.3, HALL.z0 + 1.2), 0.35, M.steel, 14);
  bar(V(HALL.x0, 5.3, HALL.z0 + 1.2), V(HALL.x1, 5.3, HALL.z0 + 1.2), 0.35, M.steel, 14);
  box(HALL.x0, ROOF_Y + 3.6, HALL.z0, HALL.x1, ROOF_Y + 3.9, HALL.z1, M.roof);
  box(HALL.x0 - 0.4, LOW_Y, HALL.z0, HALL.x0, ROOF_Y + 4, HALL.z1, M.wall);
  box(HALL.x0, LOW_Y, HALL.z0 - 0.4, HALL.x1, ROOF_Y + 4, HALL.z0, M.wall);
  // The right wall, with a strip of windows: the panes glow faintly cool.
  box(HALL.x1, LOW_Y, HALL.z0, HALL.x1 + 0.4, WIN.y0, HALL.z1, M.wall);
  box(HALL.x1, WIN.y1, HALL.z0, HALL.x1 + 0.4, ROOF_Y + 4, HALL.z1, M.wall);
  for (let z = WIN.z0; z < WIN.z1; z += WIN.bay) {
    box(HALL.x1 + 0.1, WIN.y0, z, HALL.x1 + 0.4, WIN.y1, z + 0.3, M.wall);
    box(HALL.x1 + 0.1, WIN.y0, z + 0.3 + WIN.w, HALL.x1 + 0.4, WIN.y1, z + WIN.bay, M.wall);
    box(HALL.x1 + 0.3, WIN.y0, z + 0.3, HALL.x1 + 0.35, WIN.y1, z + 0.3 + WIN.w, M.pane, -1);
  }

  const geo = mergeGeometries(parts, false);
  parts.forEach(g => g.dispose());
  const mesh = new THREE.Mesh(geo, mat);
  mesh.matrixAutoUpdate = false;
  return mesh;
}
// Where a channel's path crosses a z line.
function polyAtZ(ch, z) {
  for (let i = 1; i < ch.pts.length; i++) {
    const a = ch.pts[i - 1], b = ch.pts[i];
    if (a.y <= z && b.y >= z) return a.x + (b.x - a.x) * ((z - a.y) / Math.max(b.y - a.y, 1e-6));
  }
  return ch.pts.at(-1).x;
}

/* ---------- shadow maps: the hall does not move, so each bakes once ---------- */
// Each map holds the distance from one light to the first wall.
export function makeShadows(renderer, hall, mat, spots, size = 384) {
  const depth = new THREE.ShaderMaterial({
    side: THREE.DoubleSide,
    vertexShader: 'varying vec3 vP; void main() { vP = position; gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.0); }',
    fragmentShader: 'varying vec3 vP; void main() { gl_FragColor = vec4(distance(vP, cameraPosition) * 0.01, 0.0, 0.0, 1.0); }',
  });
  const scene = new THREE.Scene();
  // The clear value 1 reads as 100 m: an open side casts no shadow.
  scene.background = null;
  scene.overrideMaterial = depth;
  const maps = spots.map(() => new THREE.WebGLCubeRenderTarget(size, { type: THREE.HalfFloatType, format: THREE.RedFormat, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, generateMipmaps: false }));
  function bake() {
    const parent = hall.parent, col = renderer.getClearColor(new THREE.Color()), a = renderer.getClearAlpha();
    scene.add(hall);
    renderer.setClearColor(0xffffff, 1);
    spots.forEach((p, i) => {
      const cam = new THREE.CubeCamera(0.12, 120, maps[i]);
      cam.position.copy(p);
      cam.update(renderer, scene);
      mat.uniforms.uSP.value[i].copy(p);
      mat.uniforms[`uSM${i}`].value = maps[i].texture;
    });
    renderer.setClearColor(col, a);
    parent.add(hall);
  }
  return { maps, bake };
}

/* ---------- the drill and the clay gun: each swings on its own post ---------- */
export function buildGear(mat) {
  const tn = V(TAP_DIR.x, 0, TAP_DIR.y), side = V(-tn.z, 0, tn.x);
  const tp = V(TAP.x, TAP_Y, TAP.y);
  function rig(sideK, parts) {
    const g = new THREE.Group();
    const post = tp.clone().addScaledVector(tn, 4.2).addScaledVector(side, sideK);
    g.position.set(post.x, 0, post.z);
    const arm = new THREE.Group(), fixed = new THREE.Group();
    g.add(arm, fixed);
    const meshes = parts.map(([geo, m, still]) => {
      const mesh = new THREE.Mesh(finish(geo.index ? geo.toNonIndexed() : geo, m), mat);
      (still ? fixed : arm).add(mesh);
      return mesh;
    });
    // The aim: from the post to the taphole.
    const to = tp.clone().sub(post);
    return { g, arm, post, yaw: Math.atan2(to.x, to.z), meshes };
  }
  const rod = (r, len, z, y, x = 0, r2 = r, seg = 16) => new THREE.CylinderGeometry(r2, r, len, seg).rotateX(Math.PI / 2).translate(x, y, z);
  const box = (w, h, d, x, y, z) => new THREE.BoxGeometry(w, h, d).translate(x, y, z);
  const post = (r, h, seg = 20) => new THREE.CylinderGeometry(r, r * 1.15, h, seg).translate(0, h / 2, 0);
  // The drill: a slewing post, a boom, a feed rail with its hammer, and the bit.
  const drill = rig(-3.0, [
    [post(0.34, 2.5), M.steel, true], [new THREE.CylinderGeometry(0.62, 0.7, 0.22, 20).translate(0, 0.11, 0), M.rust, true],
    [new THREE.CylinderGeometry(0.45, 0.45, 0.4, 20).translate(0, 2.5, 0), M.dark],
    [box(0.34, 0.42, 2.9, 0, 2.55, 1.3), M.rust],
    [rod(0.08, 1.9, 1.3, 2.2, 0.26), M.dark],
    [box(0.24, 0.9, 0.3, 0, 2.0, 2.4), M.steel],
    // The rail and the hammer.
    [box(0.36, 0.16, 3.6, 0, TAP_Y + 0.3, 2.5), M.steel],
    [box(0.42, 0.4, 0.8, 0, TAP_Y + 0.12, 1.6), M.rust],
    [rod(0.17, 0.4, 2.15, TAP_Y), M.dark],
    [rod(0.055, 2.7, 3.55, TAP_Y, 0, 0.055, 6), M.steel],
    [box(0.4, 0.34, 0.12, 0, TAP_Y + 0.12, 4.2), M.dark],
  ]);
  // The clay gun: a squat barrel on a curved boom, with a nose.
  const gun = rig(3.2, [
    [post(0.42, 2.0), M.steel, true], [new THREE.CylinderGeometry(0.75, 0.85, 0.24, 20).translate(0, 0.12, 0), M.rust, true],
    [new THREE.CylinderGeometry(0.55, 0.55, 0.5, 20).translate(0, 2.05, 0), M.dark],
    [box(0.46, 0.5, 3.0, 0, 2.15, 1.35), M.rust],
    [box(0.3, 0.8, 0.5, 0, 1.75, 2.5), M.steel],
    [rod(0.44, 2.1, 2.45, TAP_Y, 0, 0.44, 22), M.steel],
    [rod(0.3, 0.9, 1.0, TAP_Y, 0, 0.3, 18), M.dark],
    [rod(0.5, 0.16, 1.45, TAP_Y, 0, 0.5, 22), M.rust], [rod(0.5, 0.16, 3.45, TAP_Y, 0, 0.5, 22), M.rust],
    [rod(0.4, 0.6, 3.8, TAP_Y, 0, 0.2, 18), M.steel],
    [rod(0.21, 0.3, 4.2, TAP_Y, 0, 0.19, 16), M.clay],
  ]);
  return { drill, gun, rod: drill.meshes[9] };
}
