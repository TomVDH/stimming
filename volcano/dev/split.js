// A throwaway test: the mountain splits open along its old scar (stimming-frmi). Open volcano/?split and hold to full.
// It patches the ground's shader while it runs. dev/ is not published. Delete it when the real one is designed.
import * as THREE from 'three';

const SCAR = Math.atan2(8300, 1700) - 0.3, DX = Math.cos(SCAR), DZ = Math.sin(SCAR);
const ease = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const f = n => n.toFixed(4);

/** A gas box some 12 km wide and 14 km tall, for a column of Krakatoa's kind. */
const CELL = 190, CELLS = [64, 72, 64];
export const BIG = {
  pace: 0.6, free: true,
  gas: { cells: CELLS, cell: CELL, boxMin: [-CELLS[0] * CELL * 0.55, 700, -CELLS[2] * CELL / 2], steps: 80, ceiling: { lo: 5200, hi: 8600, rate: 0.7 }, drain: { lo: 13500, hi: 15000, rate: 0.2 } },
  values: { lobe: 13, depth: 1.08, fine: 0.55, micro: 0.36, life: 12, swell: 0.045, buoyancy: 26, turbulence: 90, vorticity: 2, cooling: 0.03, fallout: 0.002, moist: 0.15, flame: 1.7, flameAt: 1.3, tongue: 0.6, fade: 0.4 },
};

// Where the crack runs, for the vertex and the fragment shader. s is metres down the scar from the summit.
const LINE = /* glsl */`
// How far the crack has run, how wide it stands (0 to 1), how far the summit has fallen, and its heat.
uniform vec4 uSplit;
uniform float uSplitT;
float sh2(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float sn(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(sh2(i), sh2(i + vec2(1, 0)), f.x), mix(sh2(i + vec2(0, 1)), sh2(i + vec2(1, 1)), f.x), f.y); }
// x: metres from the crack's middle; y: its half width here; z: metres along it; w: its depth.
vec4 crackAt(vec2 p) {
  float s = dot(p, vec2(${f(DX)}, ${f(DZ)})), q = dot(p, vec2(${f(-DZ)}, ${f(DX)}));
  float far = smoothstep(0.0, 700.0, abs(s));
  q -= (sn(vec2(s / 420.0, 1.7)) - 0.5) * 420.0 * far + (sn(vec2(s / 120.0, 8.3)) - 0.5) * 130.0 * (0.3 + 0.7 * far);
  float body = smoothstep(-900.0, -150.0, s) * (1.0 - 0.8 * smoothstep(700.0, 3600.0, s));
  float w = (12.0 + uSplit.y * 460.0 * body) * smoothstep(uSplit.x, uSplit.x - 500.0, s) * smoothstep(-900.0, -700.0, s);
  w *= 0.78 + 0.5 * sn(vec2(s / 95.0, sign(q) * 3.0 + 5.0));
  float deep = uSplit.y * (140.0 + 760.0 * smoothstep(-900.0, 100.0, s) * (1.0 - smoothstep(900.0, 3500.0, s)));
  return vec4(q, w, s, deep);
}
`;
const VERTEX = /* glsl */`
// The ground with the crack in it, and the summit fallen in.
vec3 splitGround(vec3 p) {
  if (uSplit.x <= 0.0) return p;
  vec4 c = crackAt(p.xz);
  float r = length(p.xz), side = abs(c.x);
  p.y -= c.w * smoothstep(c.y, c.y * 0.35, side);
  // The lips lift and lean out.
  p.y += uSplit.y * 55.0 * exp(-max(side - c.y, 0.0) / 170.0) * step(c.y, side) * step(1.0, c.y);
  float bowl = 470.0 + 170.0 * (sn(p.xz / 190.0) - 0.5);
  p.y -= uSplit.z * 420.0 * smoothstep(bowl, bowl * 0.45, r);
  return p;
}
`;
const HOT = /* glsl */`
// Molten rock inside, dark plates on it, and glowing walls.
vec3 inside(vec4 c, vec3 w, out float rock) {
  float d = abs(c.x) / max(c.y, 1.0);
  rock = 0.0;
  if (d > 1.0) {
    float off = abs(c.x) - c.y;
    float veins = smoothstep(0.86, 1.0, 1.0 - abs(sn(w.xz / 38.0) * 2.0 - 1.0)) * exp(-off / 60.0);
    return (vec3(1.0, 0.16, 0.025) * (0.16 * exp(-off / 40.0) + 0.05 * exp(-off / 260.0)) + vec3(1.0, 0.2, 0.03) * veins * 0.7) * uSplit.w * step(1.0, c.y);
  }
  rock = 1.0;
  float flow = sn(vec2(c.x / 60.0, c.z / 110.0 - uSplitT * 0.16)) * 0.6 + sn(vec2(c.x / 22.0 + 9.0, c.z / 40.0 - uSplitT * 0.3)) * 0.4;
  float plate = smoothstep(0.42, 0.62, flow);
  // Layers of old lava show in the walls.
  float band = 0.5 + 0.5 * sin(w.y * 0.16 + 5.0 * sn(w.xz / 90.0)), wall = smoothstep(0.3, 0.46, d + 0.16 * (sn(w.xz / 70.0) - 0.5));
  vec3 pool = mix(vec3(1.0, 0.5, 0.12) * 2.1, vec3(1.0, 0.12, 0.015) * 0.42, plate);
  // The pool lights the foot of the walls; hot veins run up them.
  float vein = smoothstep(0.88, 1.0, 1.0 - abs(sn(vec2(c.z / 60.0, w.y / 90.0) + 3.0) * 2.0 - 1.0));
  vec3 cliff = vec3(1.0, 0.17, 0.025) * ((0.05 + 0.28 * band * sn(w.xz / 30.0)) * pow(1.15 - d, 2.0) * 3.0 + vein * 0.8 * (1.1 - d));
  return mix(pool, cliff, wall) * uSplit.w;
}
`;

export function makeSplit({ S, W, clouds, plume, flow, blast, height, VENT, jolt }) {
  const U = { uSplit: { value: new THREE.Vector4() }, uSplitT: { value: 0 } };
  const patch = (mat, fragment) => {
    Object.assign(mat.uniforms, U);
    mat.vertexShader = mat.vertexShader.replace('void main() {', `${LINE}${VERTEX}\nvoid main() {`).replace(/vW = position;/, 'vW = splitGround(position);').replace('vec4(position, 1.0)', 'vec4(vW, 1.0)');
    if (fragment) {
      mat.fragmentShader = mat.fragmentShader.replace('void main() {', `${LINE}${HOT}\nvoid main() {`)
        .replace('float rock; vec3 hot, near;', `vec4 cr = crackAt(vW.xz);
        bool cut = uSplit.x > 0.0 && (abs(cr.x) < cr.y * 1.25 || r < 640.0 * uSplit.z);
        if (cut) { n = normalize(cross(dFdx(vW), dFdy(vW))); if (n.y < 0.0) n = -n; }
        float rock; vec3 hot, near;`)
        .replace('// Sky light from above, and a lift', `if (uSplit.x > 0.0) { float deep; vec3 g = inside(cr, vW, deep); hot = max(hot, g); alb = mix(alb, vec3(0.05, 0.035, 0.03), deep); }
        // Sky light from above, and a lift`);
    }
    mat.needsUpdate = true;
  };
  patch(S.terrain.mesh.material, true);
  patch(clouds.distMat, false);

  // Sheets of fire that face the eye, one behind the other along the crack.
  const N = 26, g = new THREE.InstancedBufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute([-1, 0, 0, 1, 0, 0, 1, 1, 0, -1, 0, 0, 1, 1, 0, -1, 1, 0], 3));
  const at = new Float32Array(N * 4);
  for (let i = 0; i < N; i++) { const s = -350 + i * 115, x = DX * s, z = DZ * s; at.set([x, height(x, z), z, s], i * 4); }
  g.setAttribute('aAt', new THREE.InstancedBufferAttribute(at, 4)); g.instanceCount = N;
  const fire = new THREE.Mesh(g, new THREE.ShaderMaterial({
    uniforms: { ...U, uFireK: { value: 0 } }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
    vertexShader: /* glsl */`attribute vec4 aAt; varying vec3 vQ; varying float vK;${LINE}
      uniform float uFireK;
      void main() {
        vec4 c = crackAt(aAt.xz);
        vec3 right = vec3(viewMatrix[0][0], viewMatrix[1][0], viewMatrix[2][0]);
        float tall = (260.0 + 520.0 * sh2(vec2(aAt.w, 2.0))) * uFireK * smoothstep(3300.0, 300.0, aAt.w);
        // The sheet stands on the middle of the crack.
        vec2 mid = aAt.xz - vec2(${f(-DZ)}, ${f(DX)}) * c.x;
        vec3 p = vec3(mid.x, aAt.y - c.w * 0.75, mid.y) + right * position.x * (c.y * 0.95 + 25.0) + vec3(0.0, position.y * (tall + c.w * 0.75), 0.0);
        vQ = vec3(position.x, position.y, aAt.w); vK = uFireK * step(1.0, c.y);
        gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0);
      }`,
    fragmentShader: /* glsl */`varying vec3 vQ; varying float vK;${LINE}
      void main() {
        float t = uSplitT;
        vec2 p = vec2(vQ.x * 2.2 + vQ.z * 0.37, vQ.y * 3.2 - t * 0.55);
        float n = sn(p * 1.4) * 0.5 + sn(p * 3.1 + 4.0) * 0.3 + sn(p * 7.0 + 9.0) * 0.2;
        float body = (1.0 - vQ.x * vQ.x) * (1.15 - vQ.y);
        float k = smoothstep(0.32, 0.75, body * 0.75 + (n - 0.5) * 1.3) * smoothstep(1.0, 0.6, vQ.y);
        vec3 c = mix(vec3(1.0, 0.13, 0.015), vec3(1.0, 0.55, 0.16), smoothstep(0.3, 1.0, k * (1.2 - vQ.y)));
        gl_FragColor = vec4(c * k * vK * 0.13, 1.0);
      }`,
  }));
  fire.frustumCulled = false; fire.renderOrder = 1.2; fire.visible = false;
  S.scene.add(fire);

  // Lightning in the giant column: a jagged path, two or three strokes, never more than one bolt in two seconds.
  let nextBolt = 0;
  function bolt() {
    const R = (a, b) => a + Math.random() * (b - a), side = Math.random() < 0.5 ? -1 : 1;
    const a = [side * R(300, 1500), VENT[1] + R(500, 3200), R(900, 1700)], b = [a[0] + R(-1100, 1100), a[1] - R(700, 1900), a[2] + R(-300, 300)];
    const path = (p, q, n, rough) => { let L = [p, q]; for (let i = 0; i < n; i++) L = L.flatMap((c, j) => { if (!j) return [c]; const o = L[j - 1], d = Math.hypot(c[0] - o[0], c[1] - o[1], c[2] - o[2]) * rough; return [[(o[0] + c[0]) / 2 + R(-d, d), (o[1] + c[1]) / 2 + R(-d, d) * 0.5, (o[2] + c[2]) / 2 + R(-d, d) * 0.5], c]; }); return L; };
    const main = path(a, b, 5, 0.2), segs = main.slice(1).map((q, i) => [main[i], q, 1.6]);
    for (let k = 0; k < 2; k++) { const o = main[6 + (Math.random() * 18 | 0)], br = path(o, [o[0] + R(-700, 700), o[1] - R(200, 800), o[2] + R(0, 200)], 4, 0.22); br.slice(1).forEach((q, i) => segs.push([br[i], q, 0.7])); }
    const mid = main[main.length >> 1];
    W.bolts.push({ segs, strokes: [0, R(0.06, 0.1), R(0.16, 0.26)], age: 0, life: 0.6, glow: 0, x: mid[0], y: mid[1], z: mid[2], s: 1 });
    W.events.push({ type: 'bolt', x: mid[0], y: mid[1], z: mid[2], s: 1 });
  }

  let t = -1, second = false, acc = 0;
  const heal = () => { t = -1; second = false; U.uSplit.value.set(0, 0, 0, 0); fire.visible = false; clouds.U.uCollar.value = 1; clouds.U.uBare.value = 0; };
  heal();
  return {
    U, heal,
    /** Drives the giant column out of the crack, and a second one out of its side. Before the split it leaves the toy's own jets alone. */
    drive(plume) {
      if (t < 0) return false;
      const k = ease(3, 14, t) * (1 - 0.65 * ease(90, 220, t)), heave = 1 + 0.35 * Math.sin(t * 1.1) * Math.sin(t * 0.41 + 1);
      plume.jet(0, [DX * 250, VENT[1] - 700 * ease(3, 12, t), DZ * 250], [0.08 * Math.sin(t * 0.7), 1, 0.08 * Math.cos(t * 0.5)], { radius: 260 + 760 * k, length: 700 + 900 * k, speed: (140 + 280 * k) * heave, heat: 4 + 6 * k, smoke: (1.5 + 3.2 * k) * heave });
      const side = ease(4, 8, t) * (1 - ease(22, 40, t)), n = Math.hypot(0.8, 0.45);
      plume.jet(1, [DX * 1000, VENT[1] - 1250, DZ * 1000], [DX * 0.8 / n, 0.45 / n, DZ * 0.8 / n], { radius: 200 + 380 * side, length: 900 * side, speed: 230 * side, heat: 6 * side, smoke: 4 * side });
      return true;
    },
    /** Seconds since the split began, or -1. */
    get t() { return t; },
    start() { if (t < 0) { t = 0; second = false; nextBolt = 0; } },
    step(dt) {
      if (t < 0 || !(dt > 0)) return;
      t += dt;
      // A thin line first, then the halves grind apart.
      const run = 200 + 4000 * ease(0, 3.5, t), open = ease(2.5, 15, t), fall = ease(8, 20, t), heat = ease(0, 1.5, t) * (0.35 + 0.65 * Math.exp(-Math.max(0, t - 30) / 60));
      U.uSplit.value.set(run, open, fall, heat);
      U.uSplitT.value = t;
      const blaze = ease(3, 9, t) * (1 - ease(26, 60, t));
      fire.material.uniforms.uFireK.value = blaze; fire.visible = blaze > 0.01;
      // The light of the open mountain on the clouds, the land and the ash.
      W.wound = Math.max(W.wound, 0.95 * heat); W.heat = Math.max(W.heat, 0.5 + 0.8 * open * heat);
      // The shock blows the summit cloud away.
      clouds.U.uCollar.value = 1 - ease(2, 6, t) * (1 - ease(70, 120, t));
      clouds.U.uBare.value = 5200 * ease(9, 50, t) * (1 - ease(200, 300, t));
      jolt(0.5 * ease(0, 1, t) * (1 - ease(13, 18, t)));
      if (!second && t > 7) { second = true; blast(W, 1, 1); const ash = W.emitters.filter(e => e.kind === 'ash').at(-1); ash.over = 2.4; ash.s = 1; }
      if (t > 16 && t < 200 && t > nextBolt) { nextBolt = t + 2 + 4 * Math.random(); bolt(); }
      // Fountains along the whole crack.
      acc += dt * 420 * blaze;
      while (acc > 1 && W.sparks.length < W.maxSparks - 10) {
        acc--;
        const s = -300 + 2600 * Math.random() ** 1.4, w = (Math.random() - 0.5) * 260 * open, x = DX * s - DZ * w, z = DZ * s + DX * w, v = 50 + 110 * Math.random(), a = Math.random() * 6.283, th = 0.22 * Math.random();
        W.sparks.push({ x, y: height(x, z) + 5, z, vx: Math.cos(a) * th * v, vy: v, vz: Math.sin(a) * th * v, px: x, py: height(x, z), pz: z, kind: 0, T: 0.8 + 0.2 * Math.random(), tau: 3 + 4 * Math.random(), tauRest: 3, size: 3 + 5 * Math.random(), drag: 0.0012, state: 0, age: 0, landed: false, trail: null, trailT: 0 });
      }
      acc = Math.min(acc, 2);
    },
  };
}
