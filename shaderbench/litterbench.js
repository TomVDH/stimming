// The Shader bench's Leaf litter card: fallen leaves and twigs on a stone slab, on either backend.
// Both backends march the same pieces, under one sun and one sky.
// The scene is still, so it draws on change only.
import { LITTER_REACH } from '../shared/litter-fx.js';
import { OUTPUT } from '../shared/output.js';
import { dragOn } from './drag.js';

const R = 'https://cdn.jsdelivr.net/npm/three@0.186.1/', rad = Math.PI / 180, MAX = 19;
// x, z, angle in degrees, size, kind, seed.
const ALL = [
  [-1.75, -0.7, 24, 1, 0, 0.13], [0.35, -1.05, -38, 1.08, 2, 0.37], [2.05, -0.55, 100, 0.92, 0, 0.71], [-0.5, 0.75, 8, 1.05, 1, 0.29],
  [1.35, 1.0, -18, 1.02, 2, 0.83], [-2.1, 1.15, 118, 0.85, 2, 0.58], [0.45, 0.05, 62, 1.2, 3, 0.21], [-2.75, 0.25, -72, 0.95, 3, 0.66],
  [2.9, 0.75, 48, 0.9, 1, 0.92], [-0.75, -1.85, 172, 0.9, 1, 0.47], [2.35, -1.9, 205, 0.95, 3, 0.35],
  [-0.75, 1.75, 35, 0.6, 4, 0.19], [0.95, -2.05, 210, 0.56, 4, 0.62],
  [-2.3, -1.8, 50, 0.62, 5, 0.4], [0.65, 2.05, -70, 0.6, 5, 0.77],
  [1.85, 0.3, 20, 0.34, 6, 0.23], [-1.3, 0.2, 80, 0.3, 6, 0.51], [-0.15, 1.55, 140, 0.36, 6, 0.88],
  [1.5, -1.6, 205, 0.42, 7, 0.3],
];
// One kind alone: three pieces side by side.
const ONE = [[-1.45, -0.15, 62, 1.15, 0.13], [0.15, 0.1, 96, 1.2, 0.71], [1.7, -0.1, 128, 1.1, 0.42]];
/** The pieces for a pick: 0 is a mix, then one kind each. */
const piecesOf = kind => (kind ? ONE.map(([x, z, a, s, seed]) => [x, z, a, kind === 5 ? s * 0.7 : s, kind - 1, seed]) : ALL);
const SUN = [3.3, 3.05, 2.65], ZEN = [0.2, 0.36, 0.66], HOR = [0.72, 0.78, 0.82], GROUND = [0.16, 0.15, 0.135];

/** The camera and the sun from the lab's knobs. */
function stage(v, w, h) {
  const a = v.yaw * rad, p = v.pitch * rad, d = 11.5 / v.zoom, az = v.sunAz * rad, el = v.sunEl * rad, tan = Math.tan(15 * rad) * Math.max(0.95, 1.12 * h / w);
  const f = [-Math.sin(a) * Math.cos(p), -Math.sin(p), -Math.cos(a) * Math.cos(p)];
  return {
    eye: f.map(x => -x * d), f, r: [Math.cos(a), 0, -Math.sin(a)], u: [-Math.sin(a) * Math.sin(p), Math.cos(p), -Math.cos(a) * Math.sin(p)],
    tan: [tan * w / h, tan], px: 2 * tan / h, sun: [Math.sin(az) * Math.cos(el), Math.sin(el), Math.cos(az) * Math.cos(el)],
  };
}

async function webgpu(canvas) {
  if (!('gpu' in navigator)) return null;
  const [THREE, T, { makeLitter }] = await Promise.all([import(R + 'build/three.webgpu.min.js'), import(R + 'build/three.tsl.min.js'), import('../shared/litter-tsl.js')]);
  const renderer = new THREE.WebGPURenderer({ canvas });
  await renderer.init();
  if (!renderer.backend.isWebGPUBackend) { renderer.dispose(); return null; }
  // The pass writes screen colour itself, as the WebGL2 side does.
  renderer.toneMapping = THREE.NoToneMapping;
  renderer.outputColorSpace = THREE.LinearSRGBColorSpace;
  const { Fn, If, Loop, abs, clamp, dot, exp, float, floor, fract, length, max, min, mix, normalize, pow, screenCoordinate, select, smoothstep, step, uniform, uniformArray, uv, vec2, vec3, vec4 } = T;
  const L = makeLitter(T), V3 = () => uniform(new THREE.Vector3()), A = Array.from({ length: MAX }, () => new THREE.Vector4()), B = Array.from({ length: MAX }, () => new THREE.Vector4());
  const at = uniformArray(A, 'vec4'), as = uniformArray(B, 'vec4'), n = uniform(0, 'int');
  const u = { eye: V3(), f: V3(), r: V3(), u: V3(), sun: V3(), tan: uniform(new THREE.Vector2()), px: uniform(0.001) };
  const sun = vec3(...SUN), zen = vec3(...ZEN), hor = vec3(...HOR);
  // Bright haze stands round the sun.
  const sky = d => mix(hor, zen, pow(clamp(d.y, 0, 1), 0.5)).mul(1.1).add(sun.mul(pow(max(dot(d, u.sun), 0), 9)).mul(0.9));
  // Into a piece's own space, and back.
  const into = (v, c) => vec3(v.x.mul(c.x).add(v.z.mul(c.y)), v.y, v.z.mul(c.x).sub(v.x.mul(c.y))), out = (v, c) => vec3(v.x.mul(c.x).sub(v.z.mul(c.y)), v.y, v.z.mul(c.x).add(v.x.mul(c.y)));
  const skip = (ro, rd, a) => { const o = ro.sub(vec3(a.x, a.z.mul(0.2), a.y)), b = dot(o, rd); return dot(o, o).sub(b.mul(b)).greaterThan(a.z.mul(a.z).mul(LITTER_REACH * LITTER_REACH * 1.05)); };
  // The share of the sun that reaches p, with the light that a leaf lets through.
  const lit = (p, self) => {
    const s = float(1).toVar();
    Loop({ start: 0, end: n, type: 'int' }, ({ i }) => {
      const a = at.element(i).toVar(), b = as.element(i).toVar();
      If(skip(p, u.sun, a).not(), () => {
        const o = into(p.sub(vec3(a.x, 0, a.y)), b).div(a.z), h = L.trace(o, into(u.sun, b), b.z, b.w, float(0.02)).toVar();
        If(h.x.greaterThan(self), () => { s.mulAssign(h.w.mul(select(b.z.greaterThan(5.5).and(b.z.lessThan(6.5)).or(b.z.greaterThan(2.5).and(b.z.lessThan(3.5))), float(-1), L.u.thin.mul(0.16).sub(1))).add(1)); });
      });
    });
    return s;
  };
  const hash = p => { const q = fract(vec3(p.x, p.y, p.x).mul(0.1031)).toVar(); q.addAssign(dot(q, q.yzx.add(33.33))); return fract(q.x.add(q.y).mul(q.z)); };
  const vn = Fn(([p]) => { const i = floor(p), f = fract(p), k = f.mul(f).mul(f.mul(-2).add(3)); return mix(mix(hash(i), hash(i.add(vec2(1, 0))), k.x), mix(hash(i.add(vec2(0, 1))), hash(i.add(vec2(1, 1))), k.x), k.y); });
  const scene = Fn(() => {
    // QuadMesh's uv runs down the canvas.
    const s = vec2(uv().x.mul(2).sub(1), uv().y.mul(-2).add(1)), rd = normalize(u.f.add(u.r.mul(s.x.mul(u.tan.x))).add(u.u.mul(s.y.mul(u.tan.y)))).toVar(), view = rd.negate();
    const best = vec4(1e5, 0, 0, 0).toVar(), who = vec4(0).toVar(), place = vec4(0).toVar();
    Loop({ start: 0, end: n, type: 'int' }, ({ i }) => {
      const a = at.element(i).toVar(), b = as.element(i).toVar();
      If(skip(u.eye, rd, a).not(), () => {
        const o = into(u.eye.sub(vec3(a.x, 0, a.y)), b).div(a.z), dist = length(o);
        const h = L.trace(o, into(rd, b), b.z, b.w, dist.mul(u.px)).toVar();
        If(h.x.greaterThan(0).and(h.x.mul(a.z).lessThan(best.x)), () => { best.assign(vec4(h.x.mul(a.z), h.yz, h.w)); who.assign(b); place.assign(a); });
      });
    });
    // The slab: worn stone, darker when it is wet.
    const tg = u.eye.y.negate().div(min(rd.y, -1e-4)).toVar(), G = u.eye.add(rd.mul(tg)).toVar(), g = G.xz;
    const grain = vn(g.mul(3)).mul(0.3).add(vn(g.mul(17)).mul(0.25)).add(vn(g.mul(70)).mul(0.45)).toVar(), wet = L.u.wet;
    const near = float(0).toVar();
    Loop({ start: 0, end: n, type: 'int' }, ({ i }) => {
      const a = at.element(i).toVar(), b = as.element(i).toVar(), o = into(vec3(g.x.sub(a.x), 0, g.y.sub(a.y)), b).div(a.z);
      If(length(o).lessThan(1.7), () => { near.assign(max(near, exp(max(L.dist(o.xz, b.z, b.w), 0).mul(-11)))); });
    });
    const stone = mix(vec3(0.24, 0.23, 0.212), vec3(0.37, 0.357, 0.33), grain).mul(wet.mul(-0.5).add(1));
    const gn = normalize(vec3(vn(g.mul(23)).sub(0.5).mul(0.12), 1, vn(g.mul(23).add(9)).sub(0.5).mul(0.12)).mul(vec3(wet.mul(-0.7).add(1), 1, wet.mul(-0.7).add(1))));
    const gf = pow(clamp(dot(gn, view), 0, 1).oneMinus(), 5).mul(0.96).add(0.04), rf = rd.sub(gn.mul(dot(rd, gn).mul(2)));
    const ground = stone.mul(sun.mul(max(dot(gn, u.sun), 0)).mul(lit(G, float(0))).add(vec3(...HOR).add(zen).mul(0.42).mul(near.mul(-0.7).add(1))))
      .add(sky(vec3(rf.x, abs(rf.y), rf.z)).mul(gf).mul(wet.mul(0.7)).mul(near.mul(-0.6).add(1))).toVar();
    If(best.x.lessThan(1e4), () => {
      const P = u.eye.add(rd.mul(best.x)).toVar(), lrd = into(rd, who).toVar(), m = L.shade(best.yz, lrd, who.z, who.w, best.x.div(place.z).mul(u.px)), v = lrd.negate(), b = L.bounce(m, lrd).toVar();
      const c = L.light(m, v, into(u.sun, who)).mul(sun).mul(lit(P.add(m2w(m, who).mul(0.012)), float(0.03)))
        .add(L.fill(m, hor.add(zen).mul(0.42), vec3(...GROUND)))
        .add(mix(vec3(...GROUND), sky(out(b, who)), smoothstep(-0.1, 0.15, b.y)).mul(L.gloss(m, v)));
      ground.assign(mix(ground, c, best.w));
    });
    const x = ground.mul(0.52), ac = clamp(x.mul(x.mul(2.51).add(0.03)).div(x.mul(x.mul(2.43).add(0.59)).add(0.14)), 0, 1);
    const srgb = mix(ac.mul(12.92), pow(ac, vec3(1 / 2.4)).mul(1.055).sub(0.055), step(0.0031308, ac));
    return vec4(srgb.add(hash(screenCoordinate.xy).sub(0.5).div(255)), 1);
  });
  const m2w = (m, b) => out(m.normal, b);
  const mat = new THREE.MeshBasicNodeMaterial();
  mat.fragmentNode = scene();
  const quad = new THREE.QuadMesh(mat);
  return {
    backend: 'webgpu', renderer,
    size(w, h) { renderer.setPixelRatio(1); renderer.setSize(w, h, false); },
    draw(v, st, list) {
      L.set(v);
      for (const k of ['eye', 'f', 'r', 'u', 'sun']) u[k].value.set(...st[k]);
      u.tan.value.set(...st.tan);
      u.px.value = st.px;
      n.value = list.length;
      list.forEach(([x, z, a, s, kind, seed], i) => { A[i].set(x, z, s, 0); B[i].set(Math.cos(a * rad), Math.sin(a * rad), kind, seed); });
      quad.render(renderer);
    },
    dispose() { mat.dispose(); renderer.dispose(); },
  };
}

const FRAG = lt => `#version 300 es
precision highp float;
precision highp int;
in vec2 vUv;
out vec4 o;
uniform vec3 uEye, uF, uR, uU, uSun;
uniform vec2 uTan;
uniform float uPx;
uniform int uN;
uniform vec4 uAt[${MAX}], uAs[${MAX}];
${lt}
${OUTPUT}
const vec3 SUN = vec3(${SUN}), ZEN = vec3(${ZEN}), HOR = vec3(${HOR}), GROUND = vec3(${GROUND});
vec3 sky(vec3 d) { return mix(HOR, ZEN, pow(clamp(d.y, 0.0, 1.0), 0.5)) * 1.1 + SUN * pow(max(dot(d, uSun), 0.0), 9.0) * 0.9; }
// Into a piece's own space, and back.
vec3 into(vec3 v, vec4 c) { return vec3(v.x * c.x + v.z * c.y, v.y, v.z * c.x - v.x * c.y); }
vec3 back(vec3 v, vec4 c) { return vec3(v.x * c.x - v.z * c.y, v.y, v.z * c.x + v.x * c.y); }
bool skip(vec3 ro, vec3 rd, vec4 a) { vec3 q = ro - vec3(a.x, a.z * 0.2, a.y); float b = dot(q, rd); return dot(q, q) - b * b > a.z * a.z * ${(LITTER_REACH * LITTER_REACH * 1.05).toFixed(4)}; }
// The share of the sun that reaches p, with the light that a leaf lets through.
float lit(vec3 p, float self) {
  float s = 1.0;
  for (int i = 0; i < uN; i++) {
    vec4 a = uAt[i], b = uAs[i];
    if (skip(p, uSun, a)) continue;
    vec4 h = ltTrace(into(p - vec3(a.x, 0.0, a.y), b) / a.z, into(uSun, b), b.z, b.w, 0.02);
    if (h.x > self) s *= 1.0 + h.w * ((b.z > 5.5 && b.z < 6.5) || (b.z > 2.5 && b.z < 3.5) ? -1.0 : uLtB.y * 0.16 - 1.0);
  }
  return s;
}
void main() {
  vec2 s = vUv * 2.0 - 1.0;
  vec3 rd = normalize(uF + uR * s.x * uTan.x + uU * s.y * uTan.y), view = -rd;
  vec4 best = vec4(1e5, 0.0, 0.0, 0.0), who = vec4(0.0), place = vec4(0.0);
  for (int i = 0; i < uN; i++) {
    vec4 a = uAt[i], b = uAs[i];
    if (skip(uEye, rd, a)) continue;
    vec3 q = into(uEye - vec3(a.x, 0.0, a.y), b) / a.z;
    vec4 h = ltTrace(q, into(rd, b), b.z, b.w, length(q) * uPx);
    if (h.x > 0.0 && h.x * a.z < best.x) { best = vec4(h.x * a.z, h.yzw); who = b; place = a; }
  }
  // The slab: worn stone, darker when it is wet.
  vec3 G = uEye + rd * (-uEye.y / min(rd.y, -1e-4));
  vec2 g = G.xz;
  float grain = ltNoise(g * 3.0) * 0.3 + ltNoise(g * 17.0) * 0.25 + ltNoise(g * 70.0) * 0.45, wet = uLtB.z, near = 0.0;
  for (int i = 0; i < uN; i++) {
    vec3 q = into(vec3(g.x - uAt[i].x, 0.0, g.y - uAt[i].y), uAs[i]) / uAt[i].z;
    if (length(q) < 1.7) near = max(near, exp(max(ltDist(q.xz, uAs[i].z, uAs[i].w), 0.0) * -11.0));
  }
  vec3 stone = mix(vec3(0.24, 0.23, 0.212), vec3(0.37, 0.357, 0.33), grain) * (1.0 - 0.5 * wet);
  float flat1 = 1.0 - 0.7 * wet;
  vec3 gn = normalize(vec3((ltNoise(g * 23.0) - 0.5) * 0.12 * flat1, 1.0, (ltNoise(g * 23.0 + 9.0) - 0.5) * 0.12 * flat1)), rf = reflect(rd, gn);
  vec3 c = stone * (SUN * max(dot(gn, uSun), 0.0) * lit(G, 0.0) + (HOR + ZEN) * 0.42 * (1.0 - 0.7 * near))
    + sky(vec3(rf.x, abs(rf.y), rf.z)) * ltFresnel(dot(gn, view)) * wet * 0.7 * (1.0 - 0.6 * near);
  if (best.x < 1e4) {
    vec3 lrd = into(rd, who);
    Litter m = ltShade(best.yz, lrd, who.z, who.w, best.x / place.z * uPx);
    vec3 b = reflect(lrd, m.coatNormal), P = uEye + rd * best.x + back(m.normal, who) * 0.012;
    vec3 piece = ltLight(m, -lrd, into(uSun, who)) * SUN * lit(P, 0.03) + ltFill(m, (HOR + ZEN) * 0.42, GROUND) + mix(GROUND, sky(back(b, who)), smoothstep(-0.1, 0.15, b.y)) * ltGloss(m, -lrd);
    c = mix(c, piece, best.w);
  }
  o = vec4(ouFilm(c, 0.52, gl_FragCoord.xy), 1.0);
}`;

async function webgl2(canvas) {
  const gl = canvas.getContext('webgl2', { antialias: false, alpha: false });
  if (!gl) return null;
  const [{ TRI_VS, program, linked, tri }, { LITTER, litterUniforms }] = await Promise.all([import('../shared/gl.js'), import('../shared/litter.js')]);
  const { view } = await linked(gl, { view: program(gl, TRI_VS, FRAG(LITTER)) }), vao = gl.createVertexArray(), at = new Float32Array(MAX * 4), as = new Float32Array(MAX * 4);
  return {
    backend: 'webgl2',
    size(w, h) { canvas.width = w; canvas.height = h; },
    draw(v, st, list) {
      const { u } = view;
      gl.useProgram(view.p);
      for (const [k, name] of [['eye', 'uEye'], ['f', 'uF'], ['r', 'uR'], ['u', 'uU'], ['sun', 'uSun']]) gl.uniform3fv(u[name], st[k]);
      gl.uniform2fv(u.uTan, st.tan);
      gl.uniform1f(u.uPx, st.px);
      gl.uniform1i(u.uN, list.length);
      list.forEach(([x, z, a, s, kind, seed], i) => { at.set([x, z, s, 0], i * 4); as.set([Math.cos(a * rad), Math.sin(a * rad), kind, seed], i * 4); });
      gl.uniform4fv(u.uAt ?? u['uAt[0]'], at);
      gl.uniform4fv(u.uAs ?? u['uAs[0]'], as);
      for (const [k, x] of Object.entries(litterUniforms(v))) gl.uniform4fv(u[k], x);
      tri(gl, null, vao);
    },
    dispose() { gl.deleteProgram(view.p); gl.deleteVertexArray(vao); },
  };
}

/** Builds the card on the frame's canvas, or gives null when the browser lacks the backend. @param {HTMLCanvasElement} canvas @param {import('./frame.js').CardCtx} ctx */
export async function make(canvas, ctx) {
  canvas.style.touchAction = 'none';
  const G = await (ctx.backend === 'webgl2' ? webgl2(canvas) : webgpu(canvas));
  if (!G) return null;
  let shown = false, raf = 0, vals = { kind: 0, sunAz: 300, sunEl: 40, yaw: 0, pitch: 52, zoom: 1 }, W = 1, H = 1;
  const draw = () => { raf = 0; if (shown) G.draw(vals, stage(vals, W, H), piecesOf(Math.round(vals.kind))); };
  const ask = () => { if (shown && !raf) raf = requestAnimationFrame(draw); };
  dragOn(canvas, (dx, dy) => {
    vals.yaw = ((vals.yaw - dx * 0.35 + 540) % 360) - 180;
    vals.pitch = Math.max(8, Math.min(89, vals.pitch + dy * 0.3));
    ctx.view({ yaw: vals.yaw, pitch: vals.pitch });
    ask();
  });
  return {
    backend: G.backend, G,
    /** Sizes the canvas to w x h CSS pixels and draws one frame. */
    size(w, h) {
      const k = Math.min(devicePixelRatio || 1, 2, Math.sqrt(2.4e6 / (w * h)));
      W = Math.round(w * k); H = Math.round(h * k);
      G.size(W, H);
      draw();
    },
    set(v) { vals = { ...vals, ...v }; ask(); },
    show(on) { shown = on; if (on) draw(); },
    dispose() { cancelAnimationFrame(raf); G.dispose(); },
  };
}
