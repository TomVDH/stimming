// Probe GI: bounced light in a still scene, for raw WebGL2 (stimming-w1lx).
// A grid of probes fills the scene. Each probe sends rays through the host's distance field once.
// A light change then lights the stored hits again and sums them into each probe.
// So a light can move, fade or change colour, and a still light costs nothing.
// The method is irradiance probes with a depth test (Majercik and others 2019, DDGI).
// The scene must hold still. A camera move costs nothing here.
// Rose window is the reference. Knobs: PROBEGI_FX in probegi-fx.ts.
//
// The host writes GLSL for the scene and its lights:
//   float giMap(vec3 p)                          the distance field, in metres
//   vec3 giAlbedo(vec3 p, vec3 n)                the surface colour, linear
//   vec3 giLight(vec3 p, vec3 n, float foot)     the direct light on p; foot is the ray's width there
// The surface shows albedo times that light, so 1 is a white surface at white.
//
// Use:
//   const gi = makeProbeGI(gl, { lo, hi, count: [11, 7, 17], scene, light, lamps });
//   const P = await linked(gl, { ...toyPrograms, ...gi.programs });
//   gi.light(prog => { set the uniforms of giLight; its textures take units 6 and up });
// A receiving shader pastes gi.glsl, calls giAt(p, n), and gets the bounced light on p.
//   gl.useProgram(prog.p); gi.bind(prog, 9);     takes two texture units
import { TRI_VS, program, bind, tri, target, free } from './gl.js';
import type { Prog, Target } from './gl.js';
import { PROBEGI_FX } from './probegi-fx.js';

type Vec3 = readonly [number, number, number];
export type ProbeGIValues = { -readonly [K in keyof typeof PROBEGI_FX.defaults]: number };

export interface ProbeGISpec {
  /** The corners of the probe grid, in metres. A probe inside a solid switches itself off. */
  lo: Vec3;
  hi: Vec3;
  /** Probes on each axis, 2 or more. */
  count: Vec3;
  /** Rays for each probe. More rays catch small bright patches. Default 256. */
  rays?: number;
  /** The longest ray, in metres. Default 60. */
  far?: number;
  /** GLSL with giMap() and giAlbedo(). */
  scene: string;
  /** GLSL with giLight(), and its uniforms. */
  light: string;
  /** Small lamps that hold still, up to 12. Their shadows bake at the first light. */
  lamps?: readonly Vec3[];
  values?: Partial<ProbeGIValues>;
}

const OCT = 8;
const MAX_LAMPS = 12;
const HEAD = `#version 300 es
precision highp float;
precision highp int;
precision highp sampler2D;
precision highp sampler3D;
`;
const f = (x: number) => (Number.isInteger(x) ? `${x}.0` : String(x));
const v3 = (v: Vec3) => `vec3(${v.map(f).join(', ')})`;

/** The grid's constants, and the directions that both the rays and the sums use. */
const gridGLSL = (s: ProbeGISpec, rays: number) => {
  const step = s.lo.map((l, i) => (s.hi[i]! - l) / (s.count[i]! - 1)) as unknown as Vec3;
  return /* glsl */`
const ivec3 GI_N = ivec3(${s.count.join(', ')});
const int GI_RAYS = ${rays};
const vec3 GI_LO = ${v3(s.lo)};
const vec3 GI_STEP = ${v3(step)};
const float GI_REACH = ${f(1.5 * Math.hypot(...step))};
// An even spread of directions over the sphere.
vec3 giDir(int i) {
  float z = 1.0 - (2.0 * float(i) + 1.0) / float(GI_RAYS), a = 2.39996323 * float(i);
  return vec3(sqrt(1.0 - z * z) * vec2(cos(a), sin(a)), z);
}
vec3 giProbe(int i) {
  int nxy = GI_N.x * GI_N.y;
  return GI_LO + GI_STEP * vec3(i % GI_N.x, (i / GI_N.x) % GI_N.y, i / nxy);
}
`;
};

/** What a receiver pastes. giAt(p, n) is the bounced light on p. */
const readGLSL = /* glsl */`
uniform highp sampler2D uGiSH;    // four blocks side by side: the mean, then its lean along x, y and z
uniform highp sampler2D uGiD;     // each probe's depth and squared depth, on an octahedral tile
uniform vec4 uGiK;          // intensity, normal bias, visibility test
vec2 giOct(vec3 d) {
  d /= abs(d.x) + abs(d.y) + abs(d.z);
  vec2 s = vec2(d.x < 0.0 ? -1.0 : 1.0, d.y < 0.0 ? -1.0 : 1.0);
  return (d.z < 0.0 ? (1.0 - abs(d.yx)) * s : d.xy) * 0.5 + 0.5;
}
vec3 giAt(vec3 p, vec3 n) {
  if (uGiK.x <= 0.0) return vec3(0.0);
  vec3 q = p + n * uGiK.y;
  vec3 g = clamp((q - GI_LO) / GI_STEP, vec3(0.0), vec3(GI_N) - 1.001);
  ivec3 b = ivec3(g);
  vec3 fr = g - vec3(b), sum = vec3(0.0);
  float all = 0.0;
  int block = GI_N.x * GI_N.z;
  vec2 tiles = vec2(block, GI_N.y) * ${f(OCT)};
  for (int i = 0; i < 8; i++) {
    ivec3 o = ivec3(i & 1, (i >> 1) & 1, (i >> 2) & 1), c = b + o;
    ivec2 at = ivec2(c.x + GI_N.x * c.z, c.y);
    vec4 mean = texelFetch(uGiSH, at, 0);
    // A probe inside a solid holds no light.
    if (mean.a < 0.5) continue;
    vec3 pp = GI_LO + GI_STEP * vec3(c), away = q - pp;
    float face = dot(normalize(pp - p), n) * 0.5 + 0.5;
    float w = face * face + 0.2;
    // The probe sees p when p stands nearer than the wall in that direction.
    float d = length(away);
    vec2 uv = (vec2(at) * ${f(OCT)} + clamp(giOct(away / max(d, 1e-4)) * ${f(OCT)}, 0.5, ${f(OCT - 0.5)})) / tiles;
    vec2 m = texture(uGiD, uv).rg;
    if (d > m.x) {
      float var = max(abs(m.y - m.x * m.x), 0.002), far = d - m.x, ch = var / (var + far * far);
      w *= mix(1.0, ch * ch * ch, uGiK.z);
    }
    // Weak votes fade out in full, so no wall glows from the far side.
    w = max(w, 1e-5);
    if (w < 0.2) w *= w * w * 25.0;
    vec3 tr = mix(1.0 - fr, fr, vec3(o));
    w *= tr.x * tr.y * tr.z + 1e-4;
    vec3 lean = texelFetch(uGiSH, at + ivec2(block, 0), 0).rgb * n.x
      + texelFetch(uGiSH, at + ivec2(2 * block, 0), 0).rgb * n.y
      + texelFetch(uGiSH, at + ivec2(3 * block, 0), 0).rgb * n.z;
    sum += w * max(mean.rgb + 2.0 * lean, mean.rgb * 0.1);
    all += w;
  }
  return all > 0.0 ? sum / all * uGiK.x : vec3(0.0);
}
`;

// One texel is one ray: x is the ray, y is the probe.
// oA: distance (-1 past the far end, -2 inside a solid), and the normal. oB: the colour.
const TRACE = (s: ProbeGISpec, grid: string) => `${HEAD}
layout(location = 0) out vec4 oA;
layout(location = 1) out vec4 oB;
uniform int uGiZero;
${grid}
${s.scene}
void main() {
  ivec2 px = ivec2(gl_FragCoord.xy);
  vec3 o = giProbe(px.y), d = giDir(px.x);
  oA = vec4(-2.0, 0.0, 0.0, 0.0);
  oB = vec4(0.0);
  float t = giMap(o);
  if (t < 0.06) return;
  for (int i = 0; i < 110 + uGiZero; i++) {
    float h = giMap(o + d * t);
    if (h < 0.004 + 0.0005 * t || t > ${f(s.far ?? 60)}) break;
    t += h * 0.9;
  }
  if (t > ${f(s.far ?? 60)}) { oA.x = -1.0; return; }
  vec3 p = o + d * t;
  const vec2 k = vec2(1.0, -1.0);
  const float e = 0.01;
  vec3 n = normalize(k.xyy * giMap(p + k.xyy * e) + k.yyx * giMap(p + k.yyx * e) + k.yxy * giMap(p + k.yxy * e) + k.xxx * giMap(p + k.xxx * e));
  oA = vec4(t, n);
  oB = vec4(giAlbedo(p, n), 1.0);
}`;

// Each depth texel sends four short rays of its own: the light rays are too sparse for a wall's edge.
const DEPTH = (s: ProbeGISpec, grid: string) => `${HEAD}
out vec4 o;
uniform int uGiZero;
${grid}
${s.scene}
vec3 unOct(vec2 e) {
  e = e * 2.0 - 1.0;
  vec3 d = vec3(e, 1.0 - abs(e.x) - abs(e.y));
  if (d.z < 0.0) d.xy = (1.0 - abs(d.yx)) * vec2(d.x < 0.0 ? -1.0 : 1.0, d.y < 0.0 ? -1.0 : 1.0);
  return normalize(d);
}
void main() {
  ivec2 px = ivec2(gl_FragCoord.xy), at = px / ${OCT};
  int id = at.x % GI_N.x + GI_N.x * (at.y + GI_N.y * (at.x / GI_N.x));
  vec3 at0 = giProbe(id);
  float t0 = giMap(at0);
  vec2 m = vec2(0.0);
  for (int k = 0; k < 4 + uGiZero; k++) {
    vec2 sub = vec2(k & 1, k >> 1) * 0.5 + 0.25;
    vec3 dir = unOct((vec2(px % ${OCT}) + sub) / ${f(OCT)});
    float t = t0;
    for (int i = 0; i < 40 + uGiZero; i++) {
      float h = giMap(at0 + dir * t);
      if (h < 0.01 || t > GI_REACH) break;
      t += h;
    }
    t = min(t, GI_REACH);
    m += vec2(t, t * t) * 0.25;
  }
  o = vec4(m, 0.0, 1.0);
}`;

// How much of each lamp reaches each hit: twelve channels in three maps.
const LAMP = (s: ProbeGISpec, grid: string) => `${HEAD}
layout(location = 0) out vec4 o0;
layout(location = 1) out vec4 o1;
layout(location = 2) out vec4 o2;
uniform int uGiZero, uGiLamps;
uniform vec3 uGiLamp[${MAX_LAMPS}];
uniform sampler2D uGiA;
${grid}
${s.scene}
void main() {
  ivec2 px = ivec2(gl_FragCoord.xy);
  vec4 a = texelFetch(uGiA, px, 0);
  vec4 e[3];
  e[0] = e[1] = e[2] = vec4(0.0);
  if (a.x > 0.0) {
    vec3 p = giProbe(px.y) + giDir(px.x) * a.x + a.yzw * 0.03;
    for (int i = 0; i < ${MAX_LAMPS} + uGiZero; i++) {
      if (i >= uGiLamps) break;
      vec3 v = uGiLamp[i] - p;
      float d = length(v), k = max(dot(a.yzw, v / d), 0.0) / (d * d + 0.06);
      if (k < 2e-4) continue;
      float t = 0.05, sh = 1.0;
      for (int j = 0; j < 40 + uGiZero; j++) {
        if (t > d - 0.1) break;
        float h = giMap(p + v / d * t);
        if (h < 0.004) { sh = 0.0; break; }
        t += clamp(h, 0.03, 4.0);
      }
      e[i >> 2][i & 3] = k * sh;
    }
  }
  o0 = e[0]; o1 = e[1]; o2 = e[2];
}`;

const LIGHT = (s: ProbeGISpec, grid: string) => `${HEAD}
out vec4 o;
uniform sampler2D uGiA, uGiB, uGiL0, uGiL1, uGiL2;
uniform vec4 uGiLevel[3];
uniform vec3 uGiLampC;
uniform float uGiMore, uGiBleed;
${grid}
${readGLSL}
${s.light}
void main() {
  ivec2 px = ivec2(gl_FragCoord.xy);
  vec4 a = texelFetch(uGiA, px, 0);
  o = vec4(0.0);
  if (a.x <= 0.0) return;
  vec3 n = a.yzw, p = giProbe(px.y) + giDir(px.x) * a.x;
  vec3 e = giLight(p, n, a.x * 3.5 / sqrt(float(GI_RAYS)));
  e += uGiLampC * (dot(texelFetch(uGiL0, px, 0), uGiLevel[0]) + dot(texelFetch(uGiL1, px, 0), uGiLevel[1]) + dot(texelFetch(uGiL2, px, 0), uGiLevel[2]));
  if (uGiMore > 0.5) e += giAt(p, n);
  vec3 c = texelFetch(uGiB, px, 0).rgb;
  o = vec4(e * max(mix(vec3(dot(c, vec3(0.2126, 0.7152, 0.0722))), c, uGiBleed), 0.0), 1.0);
}`;

const GATHER = (grid: string) => `${HEAD}
out vec4 o;
uniform int uGiZero;
uniform sampler2D uGiA, uGiR;
${grid}
void main() {
  ivec2 px = ivec2(gl_FragCoord.xy);
  int block = GI_N.x * GI_N.z, k = px.x / block, x = px.x % block;
  int id = x % GI_N.x + GI_N.x * (px.y + GI_N.y * (x / GI_N.x));
  o = vec4(0.0);
  if (texelFetch(uGiA, ivec2(0, id), 0).x < -1.5) return;
  vec3 s = vec3(0.0);
  for (int i = 0; i < GI_RAYS + uGiZero; i++) {
    vec3 d = giDir(i);
    s += texelFetch(uGiR, ivec2(i, id), 0).rgb * (k == 0 ? 1.0 : d[k - 1]);
  }
  o = vec4(s / float(GI_RAYS), 1.0);
}`;

type Many = { fb: WebGLFramebuffer; tex: WebGLTexture[]; w: number; h: number };

export function makeProbeGI(gl: WebGL2RenderingContext, spec: ProbeGISpec) {
  const rays = spec.rays ?? 256, [nx, ny, nz] = spec.count, probes = nx * ny * nz, block = nx * nz;
  const lamps = spec.lamps ?? [];
  const size = gl.getParameter(gl.MAX_TEXTURE_SIZE) as number;
  if (probes > size || block * OCT > size) throw new Error('Probe GI: too many probes for one texture');
  if (lamps.length > MAX_LAMPS) throw new Error(`Probe GI: ${MAX_LAMPS} lamps at most`);
  const grid = gridGLSL(spec, rays);
  const P = {
    giTrace: program(gl, TRI_VS, TRACE(spec, grid)) as Prog,
    giDepth: program(gl, TRI_VS, DEPTH(spec, grid)) as Prog,
    giLamp: program(gl, TRI_VS, LAMP(spec, grid)) as Prog,
    giLight: program(gl, TRI_VS, LIGHT(spec, grid)) as Prog,
    giGather: program(gl, TRI_VS, GATHER(grid)) as Prog,
  };
  const values: ProbeGIValues = { ...PROBEGI_FX.defaults, ...spec.values };
  const vao = gl.createVertexArray();
  const at = new Float32Array(MAX_LAMPS * 3), levels = new Float32Array(MAX_LAMPS);
  lamps.forEach((l, i) => at.set(l, i * 3));

  // Several float targets on one framebuffer.
  function many(n: number, w: number, h: number): Many {
    const fb = gl.createFramebuffer()!;
    gl.bindFramebuffer(gl.FRAMEBUFFER, fb);
    const tex = Array.from({ length: n }, (_, i) => {
      const t = gl.createTexture()!;
      gl.bindTexture(gl.TEXTURE_2D, t);
      gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA16F, w, h);
      for (const k of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, k, gl.NEAREST);
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0 + i, gl.TEXTURE_2D, t, 0);
      return t;
    });
    gl.drawBuffers(tex.map((_, i) => gl.COLOR_ATTACHMENT0 + i));
    return { fb, tex, w, h };
  }
  const near = { filter: gl.NEAREST };
  const hits = many(2, rays, probes);
  const depth = target(gl, block * OCT, ny * OCT) as Target;
  const lit = target(gl, rays, probes, near) as Target;
  // Two copies of the probes: a pass reads one bounce and writes the next.
  let now = target(gl, block * 4, ny, { ...near, clear: true }) as Target, next = target(gl, block * 4, ny, { ...near, clear: true }) as Target;
  let lampMaps: Many | null = null, traced = false;
  const none = target(gl, 1, 1, { ...near, clear: true }) as Target;

  const tex = (prog: Prog, name: string, unit: number, t: WebGLTexture) => {
    gl.activeTexture(gl.TEXTURE0 + unit);
    gl.bindTexture(gl.TEXTURE_2D, t);
    gl.uniform1i(prog.u[name]!, unit);
  };
  const use = (prog: Prog) => { gl.useProgram(prog.p); if (prog.u.uGiZero) gl.uniform1i(prog.u.uGiZero, 0); };
  function read(prog: Prog, unit: number, gain: number) {
    bind(gl, prog, 'uGiSH', unit, now);
    bind(gl, prog, 'uGiD', unit + 1, depth);
    gl.uniform4f(prog.u.uGiK!, gain, values.bias, values.vis, 0);
  }

  /** Sends the rays, once. */
  function trace() {
    traced = true;
    use(P.giTrace);
    tri(gl, hits, vao);
    use(P.giDepth);
    tri(gl, depth, vao);
  }
  function bakeLamps() {
    lampMaps = many(3, rays, probes);
    use(P.giLamp);
    tex(P.giLamp, 'uGiA', 0, hits.tex[0]!);
    gl.uniform1i(P.giLamp.u.uGiLamps!, lamps.length);
    gl.uniform3fv(P.giLamp.u.uGiLamp!, at);
    tri(gl, lampMaps, vao);
  }

  return {
    /** Pass these to linked() with the toy's own programs. */
    programs: P,
    /** Paste this in a shader that calls giAt(p, n). */
    glsl: grid + readGLSL,
    values,
    probes,
    /**
     * Lights the probes again. Call it when a light changes, never for a camera move.
     * @param host  Sets giLight()'s uniforms on this program. Its textures take units 6 and up.
     * @param lamp  Each lamp's level, and the colour they share.
     */
    light(host: (prog: Prog) => void, lamp?: { level: ArrayLike<number>; color: ArrayLike<number> }) {
      if (values.gain <= 0) return;
      gl.disable(gl.BLEND);
      if (!traced) trace();
      levels.fill(0);
      if (lamp) for (let i = 0; i < lamps.length; i++) levels[i] = lamp.level[i] ?? 0;
      const on = levels.some(k => k > 0);
      if (on && !lampMaps) bakeLamps();
      const L = P.giLight, S = P.giGather, n = Math.max(1, Math.round(values.bounces));
      for (let i = 0; i < n; i++) {
        use(L);
        tex(L, 'uGiA', 0, hits.tex[0]!);
        tex(L, 'uGiB', 1, hits.tex[1]!);
        ['uGiL0', 'uGiL1', 'uGiL2'].forEach((name, j) => tex(L, name, 2 + j, on ? lampMaps!.tex[j]! : none.tex));
        read(L, 14, 1);
        gl.uniform4fv(L.u.uGiLevel!, levels);
        gl.uniform3f(L.u.uGiLampC!, lamp?.color[0] ?? 0, lamp?.color[1] ?? 0, lamp?.color[2] ?? 0);
        gl.uniform1f(L.u.uGiMore!, i > 0 ? 1 : 0);
        gl.uniform1f(L.u.uGiBleed!, values.bleed);
        host(L);
        tri(gl, lit, vao);
        use(S);
        tex(S, 'uGiA', 0, hits.tex[0]!);
        tex(S, 'uGiR', 1, lit.tex);
        tri(gl, next, vao);
        [now, next] = [next, now];
      }
    },
    /** Gives the probes to a shader that pasted glsl. It takes unit and unit + 1. */
    bind(prog: Prog, unit: number) { read(prog, unit, values.gain); },
    dispose() {
      for (const t of [depth, lit, now, next, none]) free(gl, t);
      for (const m of [hits, lampMaps]) if (m) { m.tex.forEach(t => gl.deleteTexture(t)); gl.deleteFramebuffer(m.fb); }
      for (const x of Object.values(P)) gl.deleteProgram(x.p);
      gl.deleteVertexArray(vao);
    },
  };
}
export type ProbeGI = ReturnType<typeof makeProbeGI>;
