// Tarp wrap: the far city, as real 3D boxes.
// Four layers: a near street, towers under construction, a downtown, giants.
// Every part is one instance of a unit box; one shader draws them all.
import { Group, InstancedMesh, BoxGeometry, ShaderMaterial, InstancedBufferAttribute, Matrix4, Quaternion, Vector3, Euler, DynamicDrawUsage } from 'three';

const FLOOR = 3.6;
// The city fans out behind the block, round the camera's line of sight.
const AHEAD = [0.6, -0.8], RIGHT = [0.8, 0.6];
// Part kinds: 0 dark mass, 1 a wall with windows, 2 a lit wrap, 3 a lamp.
const MASS = 0, WALLK = 1, WRAP = 2, LAMP = 3;
const WARM = [1, 0.62, 0.3], COLD = [0.6, 0.78, 1], RED = [1, 0.07, 0.03], SODIUM = [1, 0.5, 0.14];

function rng(seed) {
  let a = seed >>> 0;
  return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t ^= t + Math.imul(t ^ (t >>> 7), 61 | t); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

const VS = /* glsl */`
attribute vec4 aTint;
varying vec3 vP;
varying vec3 vN;
varying vec4 vTint;
void main() {
  vec4 w = modelMatrix * instanceMatrix * vec4(position, 1.0);
  vP = w.xyz;
  vN = normalize(mat3(instanceMatrix) * normal);
  vTint = aTint;
  gl_Position = projectionMatrix * viewMatrix * w;
}`;

const FS = /* glsl */`
uniform vec3 uFogC, uSky, uCam;
uniform float uCityFog, uLampK, uWinK, uWrapK, uCloud;
varying vec3 vP;
varying vec3 vN;
varying vec4 vTint;
float h2(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
void main() {
  vec3 N = normalize(vN);
  float kind = vTint.a;
  // At night a far building is a dark mass under the lit cloud.
  vec3 c = uSky * (0.22 + 0.3 * max(N.y, 0.0));
  vec3 em = vec3(0.0);
  if (kind > 2.5) {
    em = vTint.rgb * uLampK;
  } else if (kind > 1.5) {
    // A wrapped floor glows unevenly; each slab edge draws a dark line.
    float n = h2(vec2(floor((vP.x + vP.z) / 9.0), 3.0));
    em = vTint.rgb * uWrapK * (0.78 + 0.22 * n) * (0.72 + 0.28 * step(0.14, fract(vP.y / ${FLOOR.toFixed(1)})));
  } else if (kind > 0.5 && N.y < 0.5) {
    // Windows: a grid on the wall; tint.r is the lit share.
    float u = abs(N.x) > abs(N.z) ? vP.z : vP.x;
    vec2 g = vec2(u / 3.0, vP.y / ${FLOOR.toFixed(1)}), cell = floor(g), f = fract(g);
    float r = h2(cell + vTint.g * 31.0);
    float lit = step(1.0 - vTint.r, r) * step(0.18, f.x) * step(f.x, 0.82) * step(0.3, f.y) * step(f.y, 0.78);
    vec2 fw = fwidth(g);
    // Far off, the grid goes to its mean light.
    float fine = clamp(1.6 - max(fw.x, fw.y) * 2.4, 0.0, 1.0);
    vec3 tone = mix(vec3(1.0, 0.66, 0.34), vec3(0.62, 0.8, 1.0), step(0.8, fract(r * 7.3)));
    em = tone * 0.3 * uWinK * mix(vTint.r * 0.4, lit, fine);
    c += uSky * 0.25 * f.y * fine;
  }
  float dist = length(vP - uCam);
  // The fog stops short of all, so a giant still shows as a ghost.
  float fog = 0.93 * (1.0 - exp(-uCityFog * dist));
  // Lamps reach through the haze further than dark walls do.
  vec3 col = mix(c, uFogC, fog) + em * (1.0 - fog * 0.8);
  // The cloud deck takes what stands above it.
  float a = 1.0 - smoothstep(uCloud, uCloud + 1100.0, vP.y);
  gl_FragColor = vec4(col, a);
}`;

/**
 * Builds the city.
 * @param {Record<string, { value: any }>} U The scene's shared uniforms.
 * @param {(o: any) => any} keep Marks a geometry or material for disposal.
 */
export function makeCity(U, keep) {
  const r = rng(90210);
  const mats = [], tints = [], cranes = [];
  const M = new Matrix4(), Q = new Quaternion(), E = new Euler(), P = new Vector3(), S = new Vector3();
  const put = (list, tl, x, y, z, sx, sy, sz, tint, kind, yaw = 0, tx = 0, tz = 0) => {
    Q.setFromEuler(E.set(tx, yaw, tz, 'YXZ'));
    M.compose(P.set(x, y, z), Q, S.set(sx, sy, sz));
    list.push(...M.elements);
    tl.push(tint[0], tint[1], tint[2], kind);
  };
  // A box by its base centre.
  const box = (x, y0, z, sx, sy, sz, tint, kind, yaw = 0) => put(mats, tints, x, y0 + sy / 2, z, sx, sy, sz, tint, kind, yaw);
  const at = (dist, bearing) => {
    const c = Math.cos(bearing), s = Math.sin(bearing);
    return [dist * (c * AHEAD[0] + s * RIGHT[0]), dist * (c * AHEAD[1] + s * RIGHT[1])];
  };
  const DARK = [0, 0, 0];
  const glow = (c, k) => [c[0] * k, c[1] * k, c[2] * k];

  // A tower crane on a deck: the mast stands; the jib is a moving part.
  function crane(x, y, z, size) {
    const ch = 22 * size, L = 46 * size, t = 1.5 * size;
    box(x, y, z, t, ch, t, DARK, MASS);
    box(x, y + ch, z, t * 2, t * 1.6, t * 2, DARK, MASS);
    box(x, y + ch + t * 1.6, z, t * 0.5, t * 4, t * 0.5, DARK, MASS);
    box(x, y + ch + t * 5.4, z, t * 0.7, t * 0.7, t * 0.7, glow(RED, 7), LAMP);
    cranes.push({ x, y: y + ch + t * 1.2, z, L, t, a: r(), b: r(), c: r(), d: r() });
  }

  // A tower: a closed lower part, an open frame above, a core that leads.
  function tower(x, z, w, d, H, q) {
    const yaw = (r() - 0.5) * 0.9, c = Math.cos(yaw), s = Math.sin(yaw);
    // A place in the tower's own frame.
    const lx = (ax, az) => x + ax * c + az * s, lz = (ax, az) => z - ax * s + az * c;
    const seed = () => [0.05 + r() * 0.12, r(), 0];
    const done = Math.floor(H * (0.3 + 0.45 * r()) / FLOOR) * FLOOR;
    box(x, 0, z, w * 1.5, FLOOR * 4, d * 1.4, seed(), WALLK, yaw);
    // The closed part steps in once on the way up.
    const step = done * (0.5 + 0.3 * r());
    box(x, 0, z, w, step, d, seed(), WALLK, yaw);
    box(x, step, z, w * 0.9, done - step, d * 0.9, seed(), WALLK, yaw);
    const wf = w * 0.9, df = d * 0.9;
    const cw = wf * 0.3, cd = df * 0.36, cx = wf * 0.12 * (r() - 0.5), top = H + FLOOR * 3;
    box(lx(cx, 0), done, lz(cx, 0), cw, top - done, cd, DARK, MASS, yaw);
    // Climbing formwork wraps the core's top; a lamp burns on it.
    box(lx(cx, 0), top - 5, lz(cx, 0), cw + 1.6, 6.5, cd + 1.6, DARK, MASS, yaw);
    box(lx(cx, 0), top + 1.5, lz(cx, 0), 1.2 * q.lamp, 0.8 * q.lamp, 1.2 * q.lamp, glow(WARM, 5), LAMP, yaw);
    for (const ax of [-0.5, 0, 0.5]) for (const az of [-0.5, 0.5]) box(lx(ax * (wf - 1), az * (df - 1)), done, lz(ax * (wf - 1), az * (df - 1)), 0.9, H - done, 0.9, DARK, MASS, yaw);
    for (const az of [-0.5, 0.5]) box(lx(az * (wf - 1), 0), done, lz(az * (wf - 1), 0), 0.9, H - done, 0.9, DARK, MASS, yaw);
    const every = q.every;
    let wrapLeft = 0, n = 0;
    for (let y = done; y <= H + 0.1; y += FLOOR, n++) {
      if (n % every === 0) box(x, y - q.thick, z, wf + 0.8, q.thick, df + 0.8, DARK, MASS, yaw);
      // A band of floors behind lit sheeting.
      if (wrapLeft <= 0 && y + FLOOR * 4 * q.wrap < H && r() < 0.16 / q.wrap) {
        const k = (3 + Math.floor(r() * 4)) * q.wrap;
        wrapLeft = k + 2 * q.wrap;
        box(x, y, z, wf + 1.4, k * FLOOR, df + 1.4, glow(r() < 0.3 ? COLD : WARM, 0.03 + r() * 0.04), WRAP, yaw);
      }
      wrapLeft--;
      // Work lamps under some open slabs.
      if (wrapLeft < 0 && y < H && r() < 0.55 / q.every) for (let i = 0, m = 1 + Math.floor(r() * 3); i < m; i++) {
        const ax = (r() - 0.5) * wf * 0.9, az = (r() < 0.5 ? -0.5 : 0.5) * (df - 0.6);
        box(lx(ax, az), y + FLOOR - 1.1, lz(ax, az), 1.1 * q.lamp, 0.5 * q.lamp, 1.1 * q.lamp, glow(WARM, 2.2 + r() * 2.5), LAMP, yaw);
      }
    }
    // A hoist mast climbs one side.
    box(lx(wf / 2 + 2, df * 0.2), 0, lz(wf / 2 + 2, df * 0.2), 2.6, H + 4, 2.6, DARK, MASS, yaw);
    if (r() < 0.8) crane(lx(-wf * 0.3, df * 0.25), H, lz(-wf * 0.3, df * 0.25), (1 + r() * 0.5) * q.crane);
    if (H > 420 && r() < 0.5) crane(lx(wf * 0.3, -df * 0.25), H, lz(wf * 0.3, -df * 0.25), 1.2 * q.crane);
  }

  // A giant: a square shaft on leaning legs, ringed with decks, lost in cloud.
  function giant(x, z, k) {
    const H = 1150 * k, w = 64 * k, yaw = r() * 0.8, c = Math.cos(yaw), s = Math.sin(yaw);
    const lx = (ax, az) => x + ax * c + az * s, lz = (ax, az) => z - ax * s + az * c;
    box(x, 0, z, w * 0.5, H, w * 0.5, [0.025, r(), 0], WALLK, yaw);
    for (const ax of [-0.5, 0.5]) for (const az of [-0.5, 0.5]) {
      box(lx(ax * w, az * w), 0, lz(ax * w, az * w), 9 * k, H, 9 * k, DARK, MASS, yaw);
      // Red lamps climb each corner.
      for (let y = 40 * k; y < 2400; y += 46 * k) box(lx(ax * (w + 10 * k), az * (w + 10 * k)), y, lz(ax * (w + 10 * k), az * (w + 10 * k)), 4.2 * k, 4.2 * k, 4.2 * k, glow(RED, 6), LAMP, yaw);
    }
    let n = 0;
    for (let y = 30 * k; y < 2400; y += 30 * k, n++) {
      const wide = n % 5 === 4;
      box(x, y, z, w * (wide ? 1.9 : 1.12), (wide ? 4 : 1.6) * k, w * (wide ? 1.9 : 1.12), DARK, MASS, yaw);
      if (wide) {
        for (const ax of [-0.8, 0.8]) crane(lx(ax * w, -ax * w * 0.8), y + 4 * k, lz(ax * w, -ax * w * 0.8), 2.6 * k);
        for (let i = 0; i < 7; i++) {
          const ax = (r() - 0.5) * w * 1.8, az = (r() < 0.5 ? -0.93 : 0.93) * w;
          box(lx(ax, az), y - 3 * k, lz(ax, az), 2.6 * k, 1.4 * k, 2.6 * k, glow(WARM, 4), LAMP, yaw);
        }
      } else if (r() < 0.22) {
        box(x, y, z, w * 1.16, 30 * k * (1 + Math.floor(r() * 2)), w * 1.16, glow(r() < 0.35 ? COLD : WARM, 0.05 + r() * 0.04), WRAP, yaw);
      }
    }
    // Four legs lean in and meet the shaft a third of the way up.
    const reach = 170 * k, rise = 400 * k, len = Math.hypot(reach, rise), tilt = Math.atan2(reach, rise);
    for (let i = 0; i < 4; i++) {
      const a = yaw + Math.PI / 4 + i * Math.PI / 2, dx = Math.sin(a), dz = Math.cos(a);
      put(mats, tints, x + dx * (w * 0.6 + reach / 2), rise / 2, z + dz * (w * 0.6 + reach / 2), 15 * k, len, 15 * k, DARK, MASS, a, -tilt, 0);
      for (let t = 0.15; t < 1; t += 0.2) box(x + dx * (w * 0.6 + reach * (1 - t)), rise * t + 9 * k, z + dz * (w * 0.6 + reach * (1 - t)), 3 * k, 3 * k, 3 * k, glow(RED, 6), LAMP);
    }
  }

  // Layer 0: the next streets. Low houses, poles, sodium lamps.
  for (let i = 0; i < 46; i++) {
    const [x, z] = at(120 + r() * 130, (r() - 0.5) * 2.1);
    const w = 8 + r() * 9, h = FLOOR * (2 + Math.floor(r() * 2.4));
    box(x, 0, z, w, h, 9 + r() * 6, [0.02 + r() * 0.05, r(), 0], WALLK, (r() - 0.5) * 0.3 + 0.93);
  }
  for (let i = 0; i < 13; i++) {
    const [x, z] = at(62 + (i % 3) * 38, (i / 12 - 0.5) * 1.9 + (r() - 0.5) * 0.1);
    box(x, 0, z, 0.28, 9.5, 0.28, DARK, MASS);
    box(x, 8.6, z, 2.4, 0.16, 0.16, DARK, MASS, 0.93);
    if (i % 2) box(x + 1, 8.1, z, 0.7, 0.22, 0.4, glow(SODIUM, 5), LAMP, 0.93);
  }
  // In between: dark low blocks and a few lamps, out to the towers.
  for (let i = 0; i < 44; i++) {
    const [x, z] = at(380 + r() * 620, (r() - 0.5) * 2.0);
    box(x, 0, z, 22 + r() * 30, FLOOR * (3 + Math.floor(r() * 9)), 20 + r() * 24, [0.015 + r() * 0.04, r(), 0], WALLK, r() * 1.5);
    if (i % 3 === 0) box(x + 20, 9, z + 14, 1.6, 0.6, 1.6, glow(SODIUM, 4), LAMP);
  }
  // The city leans to the right: it is tallest there, and thin on the left.
  const lean = b => 0.4 + 0.8 * Math.exp(-(((b - 0.22) / 0.34) ** 2));
  const side = () => -0.9 + 1.8 * Math.pow(r(), 0.6);
  // Layer 1: towers going up, two kilometres off.
  for (let i = 0; i < 12; i++) {
    const b = side(), [x, z] = at(1600 + r() * 900, b);
    tower(x, z, 64 + r() * 30, 58 + r() * 26, (300 + r() * 330) * lean(b), { every: 4, thick: 1.8, lamp: 3.6, crane: 2.6, wrap: 3 });
  }
  // Layer 2: downtown, far off, tall and close-packed.
  for (let i = 0; i < 40; i++) {
    const b = side(), big = i % 8 === 3, [x, z] = at(big ? 3000 + r() * 900 : 2200 + r() * 1500, b);
    const H = (big ? 1050 + r() * 350 : 420 + r() * r() * 560) * lean(b);
    tower(x, z, H * (0.13 + r() * 0.07), H * (0.12 + r() * 0.06), H, { every: 8, thick: 3.6, lamp: 6, crane: 4, wrap: 6 });
  }
  // Layer 3: the giants. One looms right of centre; one stands far left.
  giant(...at(5200, 0.2), 2.2);
  giant(...at(7800, -0.58), 1.7);

  const geo = keep(new BoxGeometry(1, 1, 1));
  const mat = keep(new ShaderMaterial({
    vertexShader: VS, fragmentShader: FS, transparent: true,
    uniforms: { uFogC: U.uFogC, uSky: U.uSky, uCam: U.uCam, uCityFog: { value: 0.0011 }, uLampK: { value: 1 }, uWinK: { value: 1 }, uWrapK: { value: 1 }, uCloud: { value: 1300 } },
  }));
  const mesh = (m, t, n) => {
    const g = keep(geo.clone());
    g.setAttribute('aTint', new InstancedBufferAttribute(new Float32Array(t), 4));
    const im = new InstancedMesh(g, mat, n);
    im.instanceMatrix.array.set(m);
    im.frustumCulled = false;
    return im;
  };
  const still = mesh(mats, tints, mats.length / 16);
  // Each crane's jib, counter-jib and tip lamp move; they get their own mesh.
  const jt = [];
  for (let i = 0; i < cranes.length; i++) jt.push(0, 0, 0, MASS, 0, 0, 0, MASS, RED[0] * 7, RED[1] * 7, RED[2] * 7, LAMP);
  const jibs = mesh(new Array(cranes.length * 48).fill(0), jt, cranes.length * 3);
  jibs.instanceMatrix.setUsage(DynamicDrawUsage);

  // A parked crane slews free: the jib trails downwind and swings slowly.
  function update(t) {
    const arr = jibs.instanceMatrix.array;
    cranes.forEach((k, i) => {
      const th = (k.d - 0.5) * 1.3 + 0.95 * Math.sin(t * (0.06 + 0.06 * k.a) + k.c * 6.283) + 0.14 * Math.sin(t * 0.23 + k.b * 6.283);
      const dx = Math.cos(th), dz = Math.sin(th);
      Q.setFromEuler(E.set(0, -th, 0));
      M.compose(P.set(k.x + dx * k.L * 0.5, k.y, k.z + dz * k.L * 0.5), Q, S.set(k.L, k.t, k.t));
      M.toArray(arr, i * 48);
      M.compose(P.set(k.x - dx * k.L * 0.16, k.y, k.z - dz * k.L * 0.16), Q, S.set(k.L * 0.32, k.t * 1.7, k.t * 1.5));
      M.toArray(arr, i * 48 + 16);
      M.compose(P.set(k.x + dx * k.L, k.y + k.t, k.z + dz * k.L), Q, S.set(k.t * 0.6, k.t * 0.6, k.t * 0.6));
      M.toArray(arr, i * 48 + 32);
    });
    jibs.instanceMatrix.needsUpdate = true;
  }
  update(0);
  const group = new Group();
  group.add(still, jibs);
  return { group, u: mat.uniforms, update, count: mats.length / 16 + cranes.length * 3 };
}
