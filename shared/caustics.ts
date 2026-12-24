// Caustics: light that a moving water surface gathers on the floor, for raw WebGL2 (stimming-pqkv).
// A grid of light rays starts on the water. Each ray bends at the surface and lands on the floor.
// The floor is bright where the grid shrinks, and dim where it stretches.
// Red, green and blue bend by their own index, so bright lines get fringes.
// The result is one map of the light. 1 is the light under flat water.
// Caustic pool is the reference. Knobs: CAUSTICS_FX in caustics-fx.ts.
//
// y points up. Still water lies at y = 0, over a level floor at y = -depth.
// The host writes GLSL for its water, with its own uniforms:
//   vec3 csSurface(vec2 p, vec2 uv)   the height, then the slope along x and z
//   vec3 csTint(vec2 p, vec2 uv)      optional: the light that gets through at p, for floaters and foam
// p is the place in metres. uv is the centre of the grid cell, for a simulation's texture.
//
// Use:
//   const cs = makeCaustics(gl, { surface, tint });
//   const P = await linked(gl, { ...toyPrograms, ...cs.programs });     before size() and draw()
//   cs.size(256, 144, 4);
//   cs.draw({ area: [1, 0.6], depth: 0.45, light, host: prog => { set csSurface's uniforms, bind its textures } });
// A shader that receives the light pastes cs.glsl:
//   vec2 q = csPoint(P);              where the light on P entered the water
//   vec3 c = csLit(csAt(q));          the light, with the contrast; csAt() alone has none
//   gl.useProgram(prog.p); cs.bind(prog, 1);     takes one texture unit
import { program, bind, target, free, to } from './gl.js';
import type { Prog, Target } from './gl.js';
import { CAUSTICS_FX, csEta, csRay } from './caustics-fx.js';
import type { CausticsValues } from './caustics-fx.js';

type Vec3 = readonly [number, number, number];

export interface CausticsSpec {
  /** GLSL with csSurface(), and its uniforms. */
  surface: string;
  /** GLSL with csTint(). It may read what surface declares. Default: all light gets through. */
  tint?: string;
  values?: Partial<CausticsValues>;
}
export interface CausticsFrame {
  /** Half the water's size along x and z, in metres. */
  area: readonly [number, number];
  /** The water's depth, in metres. */
  depth: number;
  /** The direction to the light, as a unit vector. */
  light: Vec3;
  /** Sets the host's uniforms and textures. The module holds no texture unit here. */
  host?: (prog: Prog) => void;
}

const HEAD = `#version 300 es
precision highp float;
precision highp int;
precision highp sampler2D;
`;
const ALL = 'vec3 csTint(vec2 p, vec2 uv) { return vec3(1.0); }';

// One instance per colour channel.
const VS = (s: CausticsSpec) => `${HEAD}
uniform ivec2 uCsN;
uniform vec4 uCsA;
uniform vec3 uCsLight, uCsEta;
uniform float uCsDepth, uCsGain;
out vec2 vCsFrom, vCsTo;
out vec3 vCsC;
${s.surface}
${s.tint ?? ALL}
void main() {
  ivec2 c = ivec2(gl_VertexID % uCsN.x, gl_VertexID / uCsN.x);
  vec2 uv = (vec2(c) + 0.5) / vec2(uCsN);
  vec2 p = (vec2(c) / vec2(uCsN - 1) * 2.0 - 1.0) * uCsA.xy;
  vec3 s = csSurface(p, uv);
  vec2 g = clamp(s.yz * uCsGain, -2.0, 2.0);
  vec3 r = refract(-uCsLight, normalize(vec3(-g.x, 1.0, -g.y)), uCsEta[gl_InstanceID]);
  // A ray that runs level never lands.
  vec3 f = vec3(p.x, s.x, p.y) + r * ((-uCsDepth - s.x) / min(r.y, -0.02));
  // The map lies on the surface: a floor point goes back up the calm ray.
  vCsTo = f.xz - f.y * uCsA.zw;
  vCsFrom = p;
  vCsC = csTint(p, uv) * vec3(equal(ivec3(gl_InstanceID), ivec3(0, 1, 2)));
  gl_Position = vec4(vCsTo / uCsA.xy, 0.0, 1.0);
}`;

const FS = `${HEAD}
in vec2 vCsFrom, vCsTo;
in vec3 vCsC;
uniform float uCsCap;
out vec4 o;
void main() {
  vec2 ax = dFdx(vCsFrom), ay = dFdy(vCsFrom), bx = dFdx(vCsTo), by = dFdy(vCsTo);
  float a0 = abs(ax.x * ay.y - ax.y * ay.x), a1 = abs(bx.x * by.y - bx.y * by.x);
  o = vec4(vCsC * min(a0 / max(a1, 1e-14), uCsCap), 0.0);
}`;

/** What a receiver pastes. */
const READ = /* glsl */`
uniform highp sampler2D uCs;
uniform vec4 uCsA;        // half the water's size, then the lean of the calm ray
uniform float uCsContrast;
// The place on the water where the light on P came in.
vec2 csPoint(vec3 P) { return P.xz - P.y * uCsA.zw; }
vec3 csAt(vec2 q) { return texture(uCs, q / uCsA.xy * 0.5 + 0.5).rgb; }
vec3 csLit(vec3 c) { return pow(c, vec3(uCsContrast)); }
`;

export function makeCaustics(gl: WebGL2RenderingContext, spec: CausticsSpec) {
  const P = { caustics: program(gl, VS(spec), FS) as Prog };
  const values: CausticsValues = { ...CAUSTICS_FX.defaults, ...spec.values };
  const vao = gl.createVertexArray(), index = gl.createBuffer();
  let map: Target | null = null, nx = 0, nz = 0, count = 0;
  const at: [number, number, number, number] = [1, 1, 0, 0];
  let calm: Vec3 = [0, -1, 0];

  return {
    /** Pass these to linked() with the toy's own programs. */
    programs: P,
    /** Paste this in a shader that receives the light. */
    glsl: READ,
    values,
    /** The light's direction under flat water, from the last draw. */
    get calm() { return calm; },
    /** The map, for a pass that reads it by itself. */
    get map() { return map; },
    /**
     * Sets the grid of rays. The map has scale texels per ray along each axis.
     * A finer grid draws finer lines. Call it again when the water changes shape.
     */
    size(w: number, h: number, scale = 4) {
      if (w * scale !== map?.w || h * scale !== map.h) {
        free(gl, map);
        map = target(gl, w * scale, h * scale) as Target;
      }
      if (w === nx && h === nz) return;
      nx = w; nz = h;
      const idx = new Uint32Array((w - 1) * (h - 1) * 6);
      count = 0;
      for (let z = 0; z < h - 1; z++) for (let x = 0; x < w - 1; x++) {
        const i = z * w + x;
        idx[count++] = i; idx[count++] = i + 1; idx[count++] = i + w;
        idx[count++] = i + w; idx[count++] = i + 1; idx[count++] = i + w + 1;
      }
      gl.bindVertexArray(vao);
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, index);
      gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, idx, gl.STATIC_DRAW);
      gl.bindVertexArray(null);
    },
    /** Draws the map. Call it when the water, the light or a knob changes. Blending is off after it. */
    draw({ area, depth, light, host }: CausticsFrame) {
      if (!map) throw new Error('Caustics: call size() before draw()');
      const u = P.caustics.u, eta = csEta(values);
      calm = csRay(light, [0, 0], eta[1]);
      at[0] = area[0]; at[1] = area[1]; at[2] = calm[0] / calm[1]; at[3] = calm[2] / calm[1];
      gl.useProgram(P.caustics.p);
      gl.uniform2i(u.uCsN!, nx, nz);
      gl.uniform4fv(u.uCsA!, at);
      gl.uniform3fv(u.uCsLight!, light);
      gl.uniform3fv(u.uCsEta!, eta);
      gl.uniform1f(u.uCsDepth!, depth);
      gl.uniform1f(u.uCsGain!, values.gain);
      gl.uniform1f(u.uCsCap!, values.cap);
      host?.(P.caustics);
      to(gl, map);
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);
      // Folds of the grid add their light.
      gl.enable(gl.BLEND);
      gl.blendEquation(gl.FUNC_ADD);
      gl.blendFunc(gl.ONE, gl.ONE);
      gl.bindVertexArray(vao);
      gl.drawElementsInstanced(gl.TRIANGLES, count, gl.UNSIGNED_INT, 0, 3);
      gl.bindVertexArray(null);
      gl.disable(gl.BLEND);
    },
    /** Gives the map to a shader that pasted glsl. The program must be in use. It takes one unit. */
    bind(prog: Prog, unit: number) {
      if (map) bind(gl, prog, 'uCs', unit, map);
      gl.uniform4fv(prog.u.uCsA!, at);
      if (prog.u.uCsContrast) gl.uniform1f(prog.u.uCsContrast, values.contrast);
    },
    dispose() {
      free(gl, map);
      map = null;
      gl.deleteProgram(P.caustics.p);
      gl.deleteBuffer(index);
      gl.deleteVertexArray(vao);
    },
  };
}
export type Caustics = ReturnType<typeof makeCaustics>;
