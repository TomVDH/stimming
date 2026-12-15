// @ts-check
// Sonder: the street round the hero's block: alley lamps, their haze, and passing cars.
// It stands in the hero's own frame, so the kerb runs square to the podium.
import * as THREE from 'three';
import { GLOW } from '../shared/glow.js';
import { PRECIPFIELD } from '../shared/precipfield.js';

/** Live values; each has a Dev row. */
export const STREET = { lamps: 1, haze: 1, traffic: 1, spill: 1 };
const STEP = 15, LAMP_H = 7.2, CARS = 14, ROAD = 130, SODIUM = [1, 0.5, 0.17];

const GROUND_VS = 'varying vec3 vP; varying vec3 vW; void main() { vP = position; vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }';
const GROUND_FS = /* glsl */`
uniform vec2 uHalf;
uniform vec3 uEye, uFogC;
uniform float uLamp, uWet, uHazeD, uDayK;
uniform vec4 uCar[${CARS}];
varying vec3 vP;
varying vec3 vW;
float h1(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
float noise(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h1(i), h1(i + vec2(1, 0)), f.x), mix(h1(i + vec2(0, 1)), h1(i + 1.0), f.x), f.y); }
void main() {
  vec2 p = vP.xz, q = abs(p) - uHalf;
  float o = max(q.x, q.y);
  // Pavement to 5.6 m, a kerb, then two lanes.
  float walk = 1.0 - smoothstep(5.55, 5.65, o), road = (1.0 - walk) * (1.0 - smoothstep(16.5, 16.6, o));
  float px = fwidth(o) + 1e-4, n = noise(p * 0.7) * 0.6 + noise(p * 5.0) * 0.4;
  vec3 alb = mix(vec3(0.05), vec3(0.14, 0.135, 0.13), walk) * (0.7 + 0.6 * n);
  float a = q.x > q.y ? p.y : p.x;
  float lane = (1.0 - smoothstep(0.07, 0.07 + px, abs(o - 11.0))) * step(0.45, fract(a / 6.0));
  alb = mix(alb, vec3(0.45, 0.38, 0.2), lane * road * 0.7);
  alb *= 1.0 - 0.5 * (1.0 - smoothstep(0.0, 0.05 + px, abs(o - 5.62)));
  vec3 v = normalize(uEye - vP), r = reflect(-v, normalize(vec3((noise(p * 3.1) - 0.5) * 0.05, 1.0, (noise(p * 3.1 + 9.0) - 0.5) * 0.05)));
  vec3 lit = vec3(0.0), shine = vec3(0.0);
  vec3 sod = vec3(${SODIUM.join(', ')});
  // Each side of the block has its own row of lamps.
  for (int s = 0; s < 4; s++) {
    bool ew = s < 2;
    float sg = (s & 1) == 0 ? 1.0 : -1.0, along = ew ? p.x : p.y, lim = (ew ? uHalf.x : uHalf.y) + 8.0;
    for (int k = -1; k <= 1; k++) {
      float at = (floor(along / ${STEP.toFixed(1)}) + 0.5 + float(k)) * ${STEP.toFixed(1)};
      if (abs(at) > lim) continue;
      float out_ = sg * ((ew ? uHalf.y : uHalf.x) + 6.4);
      vec3 L = vec3(ew ? at : out_, ${LAMP_H.toFixed(1)}, ew ? out_ : at) - vP;
      float d2 = dot(L, L), c = L.y * inversesqrt(d2);
      lit += sod * 34.0 * c * c * c / d2;
      shine += sod * pow(max(dot(normalize(L), r), 0.0), 160.0) * 1.5;
    }
  }
  lit *= uLamp; shine *= uLamp;
  for (int i = 0; i < ${CARS}; i++) {
    // xy: place, z: heading, w: light.
    vec2 f = vec2(cos(uCar[i].z), sin(uCar[i].z)), d = p - uCar[i].xy;
    float x = dot(d, f) - 2.1, y = dot(d, vec2(-f.y, f.x));
    float beam = smoothstep(0.0, 1.5, x) * exp(-x * 0.11) * exp(-y * y / (1.2 + x * x * 0.06));
    float back = -x - 4.3, tail = smoothstep(-0.2, 0.4, back) * exp(-max(back, 0.0) * 0.8) * exp(-y * y * 0.5);
    lit += (vec3(1.0, 0.88, 0.7) * beam * 1.7 + vec3(1.0, 0.06, 0.02) * tail * 0.5) * uCar[i].w;
  }
  float F = 0.04 + 0.5 * pow(1.0 - max(v.y, 0.0), 5.0);
  vec3 c = alb * (lit + uFogC * 0.8 + uDayK * vec3(1.1)) + shine * (F + 0.1) * (0.25 + 2.2 * uWet);
  c = mix(uFogC, c, exp(-uHazeD * length(uEye - vP)));
  gl_FragColor = vec4(c, 1.0 - smoothstep(60.0, 95.0, o));
}`;

/**
 * @param {<T>(o: T) => T} keep Takes what the page frees at its end.
 * @param {{ uFogC: { value: THREE.Vector3 }, uHazeD: { value: number } }} U
 * @param {{ group: THREE.Group, half: [number, number], mid: [number, number] }} hero Its podium's half size and centre.
 */
export function makeStreet(keep, U, hero) {
  const group = new THREE.Group(), [hx, hz] = hero.half;
  group.position.copy(hero.group.position);
  group.rotation.copy(hero.group.rotation);
  group.updateMatrixWorld();
  const inner = new THREE.Group();
  inner.position.set(hero.mid[0], 0, hero.mid[1]);
  group.add(inner);
  const cars = Array.from({ length: CARS }, () => new THREE.Vector4(0, 999, 0, 0));
  const gu = { uHalf: { value: new THREE.Vector2(hx, hz) }, uEye: { value: new THREE.Vector3() }, uFogC: U.uFogC, uLamp: { value: 1 }, uWet: { value: 0 }, uHazeD: U.uHazeD, uDayK: { value: 0 }, uCar: { value: cars } };
  const plane = keep(new THREE.PlaneGeometry(300, 300));
  plane.rotateX(-Math.PI / 2);
  const ground = new THREE.Mesh(plane, keep(new THREE.ShaderMaterial({ vertexShader: GROUND_VS, fragmentShader: GROUND_FS, uniforms: gu, transparent: true, depthWrite: false })));
  ground.position.y = 0.03;
  ground.renderOrder = -1;
  inner.add(ground);

  /* ---------- lamps ---------- */
  const at = [];
  for (const [ew, sg] of /** @type {[boolean, number][]} */ ([[true, 1], [true, -1], [false, 1], [false, -1]])) {
    const lim = (ew ? hx : hz) + 8;
    for (let k = -12; k < 12; k++) { const a = (k + 0.5) * STEP; if (Math.abs(a) <= lim) at.push(ew ? [a, sg * (hz + 6.4), 0, sg] : [sg * (hx + 6.4), a, sg, 0]); }
  }
  const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), V = new THREE.Vector3(), S = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0);
  // One instanced part per shape: [geometry, colour, offset towards the road, height, tilt].
  const part = (geo, mat, off, y, tilt = 0) => {
    const m = new THREE.InstancedMesh(keep(geo), mat, at.length);
    at.forEach(([x, z, ox, oz], i) => {
      Q.setFromAxisAngle(UP, Math.atan2(ox, oz));
      if (tilt) Q.multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), tilt));
      m.setMatrixAt(i, M.compose(V.set(x + ox * off, y, z + oz * off), Q, S.set(1, 1, 1)));
    });
    m.frustumCulled = false;
    inner.add(m);
    return m;
  };
  const timber = keep(new THREE.MeshStandardMaterial({ color: 0x3a2c20, roughness: 0.95 })), steel = keep(new THREE.MeshStandardMaterial({ color: 0x6d7474, roughness: 0.6 }));
  part(new THREE.CylinderGeometry(0.12, 0.17, 9.4, 10), timber, -1.5, 4.7);
  part(new THREE.CylinderGeometry(0.035, 0.035, 1.6, 8), steel, -0.75, LAMP_H + 0.34, Math.PI / 2 - 0.22);
  part(new THREE.CylinderGeometry(0.07, 0.3, 0.26, 16), steel, 0, LAMP_H + 0.2);
  const hot = keep(new THREE.MeshBasicMaterial({ color: new THREE.Color(9, 5, 2), toneMapped: false }));
  part(new THREE.SphereGeometry(0.17, 14, 10), hot, 0, LAMP_H + 0.02);
  // The haze under a lamp, after Whiteout: a short march through the beam.
  // Each step takes the hooded beam, its falloff, drifting haze and the forward lobe.
  const R = 7, coneU = { uK: { value: 1 }, uT: { value: 0 }, uEye: gu.uEye };
  const haze = keep(new THREE.ShaderMaterial({
    uniforms: coneU, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    vertexShader: 'varying vec3 vP; varying vec3 vC; void main() { vec4 p = instanceMatrix * vec4(position, 1.0); vP = p.xyz; vC = instanceMatrix[3].xyz; gl_Position = projectionMatrix * modelViewMatrix * p; }',
    fragmentShader: `uniform float uK, uT; uniform vec3 uEye; varying vec3 vP; varying vec3 vC;
${PRECIPFIELD}
float h3(vec3 p) { p = fract(p * 0.1031); p += dot(p, p.yzx + 33.33); return fract((p.x + p.y) * p.z); }
float n3(vec3 p) { vec3 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); vec2 e = vec2(0.0, 1.0);
  return mix(mix(mix(h3(i), h3(i + e.yxx), f.x), mix(h3(i + e.xyx), h3(i + e.yyx), f.x), f.y), mix(mix(h3(i + e.xxy), h3(i + e.yxy), f.x), mix(h3(i + e.xyy), h3(i + 1.0), f.x), f.y), f.z); }
void main() {
  vec3 d = normalize(vP - uEye), half_ = vec3(${R.toFixed(1)}, ${(LAMP_H / 2).toFixed(2)}, ${R.toFixed(1)}), o = uEye - vC;
  vec3 a = (-half_ - o) / d, b = (half_ - o) / d, lo = min(a, b), hi = max(a, b);
  float t0 = max(lo.x, max(lo.y, lo.z)), t1 = min(hi.x, min(hi.y, hi.z)), dt = (t1 - t0) / 16.0;
  if (dt <= 0.0) discard;
  float j = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))), s = 0.0;
  for (int i = 0; i < 16; i++) {
    vec3 p = o + d * (t0 + dt * (float(i) + j)), l = p - vec3(0.0, ${(LAMP_H / 2).toFixed(2)}, 0.0);
    float d2 = dot(l, l);
    l *= inversesqrt(d2);
    float c = -l.y, beam = smoothstep(0.62, 0.95, c) + 0.03 * smoothstep(-0.1, 0.5, c);
    if (beam < 0.002) continue;
    vec3 w = p + vC;
    float fog = 0.35 + 1.3 * smoothstep(0.25, 0.8, n3(w * 0.55 + vec3(uT * 0.35, -uT * 0.05, uT * 0.2)) * 0.65 + n3(w * 1.6 + vec3(uT * 0.6, 0.0, uT * 0.3)) * 0.35);
    s += beam * fog / (d2 + 0.5) * pfPhase(dot(l, -d), 0.35) * dt;
  }
  gl_FragColor = vec4(vec3(${SODIUM.join(', ')}) * s * uK * 3.2, 1.0);
}`,
  }));
  const cones = part(new THREE.BoxGeometry(R * 2, LAMP_H, R * 2), haze, 0, LAMP_H / 2);
  cones.renderOrder = 4;

  /* ---------- glows: one sprite per lamp and per car light ---------- */
  const N = at.length + CARS * 4, pos = new Float32Array(N * 3), col = new Float32Array(N * 3), size = new Float32Array(N);
  const gg = keep(new THREE.BufferGeometry());
  gg.setAttribute('position', new THREE.BufferAttribute(pos, 3).setUsage(THREE.DynamicDrawUsage));
  gg.setAttribute('aColor', new THREE.BufferAttribute(col, 3).setUsage(THREE.DynamicDrawUsage));
  gg.setAttribute('aSize', new THREE.BufferAttribute(size, 1).setUsage(THREE.DynamicDrawUsage));
  const pu = { uPx: { value: 2400 } };
  const glows = new THREE.Points(gg, keep(new THREE.ShaderMaterial({
    uniforms: pu, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    vertexShader: 'attribute vec3 aColor; attribute float aSize; uniform float uPx; varying vec3 vC; void main() { vC = aColor; vec4 p = modelViewMatrix * vec4(position, 1.0); p.z += 0.6; gl_Position = projectionMatrix * p; gl_PointSize = min(aSize * uPx / gl_Position.w, 400.0); }',
    fragmentShader: `varying vec3 vC; ${GLOW} void main() { float r = length(gl_PointCoord - 0.5) * 2.0; gl_FragColor = vec4(vC * gwOrb(gl_PointCoord, vec2(0.5), 1.0, 5.0) * (1.0 - smoothstep(0.7, 1.0, r)), 1.0); }`,
  })));
  glows.frustumCulled = false;
  glows.renderOrder = 5;
  inner.add(glows);

  /* ---------- cars ---------- */
  const paint = keep(new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.35, metalness: 0.3 })), pane = keep(new THREE.MeshStandardMaterial({ color: 0x07090b, roughness: 0.1, metalness: 0.4 }));
  // A side profile with a bonnet, a raked screen and a boot.
  const side = (pts, wide) => {
    const sh = new THREE.Shape(pts.map(([x, y]) => new THREE.Vector2(x, y)));
    const g = new THREE.ExtrudeGeometry(sh, { depth: wide - 0.16, bevelSize: 0.08, bevelThickness: 0.08, bevelSegments: 2 });
    g.translate(0, 0, -(wide - 0.16) / 2);
    return keep(g);
  };
  const body = new THREE.InstancedMesh(side([[-2.15, 0.32], [2.1, 0.32], [2.18, 0.68], [1.1, 0.86], [-1.5, 0.92], [-2.2, 0.84]], 1.8), paint, CARS);
  const cabin = new THREE.InstancedMesh(side([[-1.75, 0.88], [1.0, 0.85], [0.25, 1.4], [-1.05, 1.42]], 1.55), pane, CARS);
  const wheelG = keep(new THREE.CylinderGeometry(0.33, 0.33, 1.86, 16));
  wheelG.rotateX(Math.PI / 2);
  const wheels = new THREE.InstancedMesh(wheelG, pane, CARS * 2);
  const PAINTS = [0x1c2127, 0x8d9396, 0xd8d6cf, 0x3a1512, 0x15263d, 0x2d3830];
  for (let i = 0; i < CARS; i++) body.setColorAt(i, new THREE.Color(PAINTS[i % PAINTS.length]));
  for (const m of [body, cabin, wheels]) { m.frustumCulled = false; inner.add(m); }
  // Each car keeps to one lane of one side.
  const run = Array.from({ length: CARS }, (_, i) => ({ side: i % 4, lane: (i >> 2) & 1, at: Math.random() * ROAD * 2 - ROAD, v: 8 + Math.random() * 5, wait: Math.random() * 14 }));

  /* ---------- spill on the building ---------- */
  const lights = [[0, hz + 7], [0, -hz - 7], [hx + 7, 0], [-hx - 7, 0]].map(([x, z]) => { const l = new THREE.PointLight(new THREE.Color(...SODIUM), 0, 46, 1.6); l.position.set(x, LAMP_H, z); inner.add(l); return l; });
  const eye = new THREE.Vector3();
  let first = true;
  return {
    group,
    /**
     * @param {number} dt Seconds since the last step; 0 holds the traffic.
     * @param {{ camera: THREE.PerspectiveCamera, h: number, day: number, wet: number, late: number }} v h: the picture's height in pixels.
     */
    step(dt, { camera, h, day, wet, late }) {
      // Nothing below the picture needs work.
      eye.copy(camera.position);
      inner.worldToLocal(eye);
      gu.uEye.value.copy(eye);
      const night = 1 - Math.min(1, day * 1.6), lamp = night * STREET.lamps;
      gu.uLamp.value = lamp;
      gu.uWet.value = wet;
      gu.uDayK.value = day;
      coneU.uT.value += dt;
      coneU.uK.value = lamp * STREET.haze * (1 + wet * 1.5);
      cones.visible = glows.visible = night > 0.1;
      hot.color.setRGB(0.1 + 5 * lamp, 0.1 + 2.9 * lamp, 0.1 + 1.1 * lamp);
      for (const l of lights) l.intensity = 70 * lamp * STREET.spill;
      pu.uPx.value = h * camera.projectionMatrix.elements[5] / 2;
      const put = (i, x, y, z, s, r, g, b) => { pos[i * 3] = x; pos[i * 3 + 1] = y; pos[i * 3 + 2] = z; col[i * 3] = r; col[i * 3 + 1] = g; col[i * 3 + 2] = b; size[i] = s; };
      at.forEach(([x, z], i) => put(i, x, LAMP_H - 0.1, z, 3, SODIUM[0] * lamp * 0.5, SODIUM[1] * lamp * 0.5, SODIUM[2] * lamp * 0.5));
      // Fewer cars drive late; at least a few pass all night.
      const many = Math.round(CARS * Math.min(1, STREET.traffic) * (1 - 0.6 * late));
      run.forEach((c, i) => {
        if (first || dt > 0) {
          if (c.wait > 0) c.wait -= dt; else c.at += c.v * dt;
          if (c.at > ROAD) { c.at = -ROAD; c.wait = 1 + Math.random() * 16; c.v = 8 + Math.random() * 5; }
        }
        const on = i < many && c.wait <= 0, ew = c.side < 2, sg = c.side & 1 ? -1 : 1, dir = (c.lane ? 1 : -1) * sg;
        const out = sg * ((ew ? hz : hx) + (c.lane ? 8.4 : 13.6)), a = c.at * dir;
        const x = ew ? a : out, z = ew ? out : a, yaw = ew ? (dir > 0 ? 0 : Math.PI) : (dir > 0 ? Math.PI / 2 : -Math.PI / 2);
        // The far ends fade, so no car appears at once.
        const k = on ? Math.min(1, (ROAD - Math.abs(c.at)) / 30) : 0, fx = Math.cos(yaw), fz = Math.sin(yaw), s = k > 0.01 ? 1 : 0;
        cars[i].set(x, z, yaw, k * (0.25 + 0.75 * night));
        Q.setFromAxisAngle(UP, -yaw);
        M.compose(V.set(x, 0, z), Q, S.set(s, s, s));
        body.setMatrixAt(i, M);
        cabin.setMatrixAt(i, M);
        for (const w of [0, 1]) wheels.setMatrixAt(i * 2 + w, M.compose(V.set(x + fx * (w ? 1.35 : -1.35), 0.33, z + fz * (w ? 1.35 : -1.35)), Q, S.set(s, s, s)));
        // Lamps shine most along the car's own line.
        const ex = eye.x - x, ez = eye.z - z, face = (ex * fx + ez * fz) / Math.hypot(ex, ez, 1), front = k * (0.12 + Math.max(0, face) ** 2) * 1.6, rear = k * (0.15 + Math.max(0, -face)) * 0.8;
        for (const w of [0, 1]) {
          const sx = -fz * (w ? 0.62 : -0.62), sz = fx * (w ? 0.62 : -0.62), j = at.length + i * 4 + w * 2;
          put(j, x + fx * 2.25 + sx, 0.66, z + fz * 2.25 + sz, 2, front, front * 0.9, front * 0.74);
          put(j + 1, x - fx * 2.25 + sx, 0.74, z - fz * 2.25 + sz, 1.8, rear, rear * 0.07, rear * 0.03);
        }
      });
      first = false;
      for (const m of [body, cabin, wheels]) m.instanceMatrix.needsUpdate = true;
      for (const n of ['position', 'aColor', 'aSize']) gg.getAttribute(n).needsUpdate = true;
    },
  };
}
