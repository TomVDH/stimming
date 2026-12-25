// Two lights that are worked out once on a coarse grid: the lamps, and the soft light for when the probes are off.
import { Camera, LinearFilter, Mesh, PlaneGeometry, Scene, ShaderMaterial, WebGL3DRenderTarget } from 'three';
import { renderer } from '../setup.ts';
import { LAMPS, PALE, WARM } from './lamps.ts';
import { f, uniforms, v3 } from './lit.ts';
import type { Uniforms } from './lit.ts';
import { LO } from './solid.ts';

// The soft light, for when the probes are off: their light, worked out once on a grid. Its layers go up in y.
// rgb is the light from all sides, and a tells how much more of it comes from above than from below.
const STEP = 1.5, LOW = [-100, LO[1], LO[2]], GRID = [134, 107, Math.round((22.8 - LO[1]) / STEP)] as const, WIDE = [GRID[0] * STEP, GRID[2] * STEP, GRID[1] * STEP];
// The lamps' light stands on the same grid: the mean, then its lean along x, y and z.
export const LAMP_GLSL = /* glsl */`
uniform highp sampler3D uSoft;
uniform float uLampK;
// One texture holds both grids, the soft light under the lamps: a shader has only 16 pictures.
vec4 gridAt(vec3 p, float part) {
  vec3 c = clamp((p - ${v3(LOW)}) / ${v3(WIDE)}, 0.0, 1.0).xzy;
  c.z = (clamp(c.z * ${f(GRID[2])}, 0.5, ${f(GRID[2] - 0.5)}) + part * ${f(GRID[2])}) / ${f(GRID[2] * 2)};
  return textureLod(uSoft, c, 0.0);
}
vec3 lampAt(vec3 p, vec3 n) {
  if (uLampK <= 0.0) return vec3(0.0);
  vec4 s = gridAt(p + n * 0.6, 1.0);
  return mix(${v3(WARM.toArray())}, ${v3(PALE.toArray())}, step(8.0, p.y)) * uLampK * max(s.x + dot(s.yzw, n), 0.0);
}
`;
/** GLSL: the lamps' light, then softAt(), the light at p from the side that n faces. */
export const SOFT_GLSL = /* glsl */`${LAMP_GLSL}vec3 softAt(vec3 p, vec3 n) {
  vec4 s = gridAt(p + n * 0.9, 0.0);
  return s.rgb * (1.0 + s.a * n.y);
}
`;
const grids = new WebGL3DRenderTarget(GRID[0], GRID[1], GRID[2] * 2, { depthBuffer: false });
// This three.js gives a 3D target's options to no texture, so the texture takes them here.
// Its light stays in 8 bits: the night look was set with them.
grids.texture.minFilter = grids.texture.magFilter = LinearFilter;
uniforms.uSoft.value = grids.texture;
/** The one texture that holds both grids. */
export const softGrids = grids.texture;
/** A pass that fills one of the two grids, layer by layer. main sets gl_FragColor for the point p, which stands clear of the solids. */
function layers(own: Uniforms, glsl: string, main: string, part: 0 | 1) {
  const layer = { value: 0 }, to = grids;
  const m = new ShaderMaterial({ depthTest: false, depthWrite: false, uniforms: { uField: uniforms.uField, ...own, uLayer: layer },
    vertexShader: 'void main() { gl_Position = vec4(position.xy, 0.0, 1.0); }',
    fragmentShader: /* glsl */`${glsl}
uniform float uLayer;
const vec2 E = vec2(0.3, 0.0);
void main() {
  vec3 p = ${v3(LOW)} + vec3(gl_FragCoord.x, uLayer + 0.5, gl_FragCoord.y) * ${f(STEP)};
  // A point in a solid goes out to the nearest open place.
  for (int i = 0; i < 3; i++) {
    float d = field(p);
    if (d > 0.5) break;
    p += normalize(vec3(field(p + E.xyy) - field(p - E.xyy), field(p + E.yxy) - field(p - E.yxy), field(p + E.yyx) - field(p - E.yyx)) + vec3(0.0, 1e-4, 0.0)) * (0.6 - d);
  }
${main}
}` });
  const pass = new Scene(), eye = new Camera(), sheet = new Mesh(new PlaneGeometry(2, 2), m);
  sheet.frustumCulled = false;
  pass.add(sheet);
  return {
    // The shader takes seconds the first time, so it builds beside the page. A target sets how it writes its colours.
    async ready() {
      renderer.setRenderTarget(to);
      const done = renderer.compileAsync(pass, eye);
      renderer.setRenderTarget(null);
      await done;
    },
    draw() {
      for (let i = 0; i < GRID[2]; i++) { layer.value = i; renderer.setRenderTarget(to, i + part * GRID[2]); renderer.render(pass, eye); }
      renderer.setRenderTarget(null);
    },
  };
}
/** Makes the pass that fills the soft light. glsl holds the field, and reads the probes. */
export function softLight(glsl: string) {
  const { uGiSH, uGiD, uGiK } = uniforms;
  return layers({ uGiSH, uGiD, uGiK }, glsl, `
  const vec3 BRIGHT = vec3(0.3, 0.6, 0.1);
  vec3 all = vec3(0.0);
  float lift = 0.0;
  for (int i = 0; i < 6; i++) {
    float way = i % 2 == 0 ? 1.0 : -1.0;
    vec3 n = i < 2 ? vec3(0.0, way, 0.0) : i < 4 ? vec3(way, 0.0, 0.0) : vec3(0.0, 0.0, way), e = giAt(p, n);
    all += e / 6.0;
    lift += n.y * dot(e, BRIGHT);
  }
  gl_FragColor = vec4(all * ${f(Math.PI)}, clamp(lift / max(2.0 * dot(all, BRIGHT), 1e-4), -0.8, 0.8));`, 0);
}
// A lamp's strength, so that a street lamp lights the road under it by about a quarter of the sun.
const LAMP = 32, FAR = 26;
/** Works out the lamps' light once. The big parts of the block cast its shadows. */
export async function lampLight(glsl: string) {
  const grid = layers({}, `${glsl}
const vec3 LAMPS[${LAMPS.length}] = vec3[](${LAMPS.map(v3).join(', ')});
bool seen(vec3 p, vec3 l, float far) {
  float t = 0.25;
  for (int i = 0; i < 28 && t < far - 0.5; i++) {
    float h = field(p + l * t);
    if (h < 0.04) return false;
    t += max(h, 0.2);
  }
  return true;
}`, `
  gl_FragColor = vec4(0.0);
  for (int i = 0; i < ${LAMPS.length}; i++) {
    vec3 l = LAMPS[i] - p;
    float d = length(l);
    if (d > ${f(FAR)} || l.y < 0.0) continue;
    l /= max(d, 0.01);
    if (!seen(p, l, d)) continue;
    float e = ${f(LAMP)} / (d * d + 0.6) * smoothstep(0.0, 0.45, l.y) * smoothstep(${f(FAR)}, ${f(FAR * 0.6)}, d);
    gl_FragColor += e * vec4(0.25, 0.5 * l);
  }`, 1);
  await grid.ready();
  grid.draw();
}
