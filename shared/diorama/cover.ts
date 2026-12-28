// The block seen from above: a picture that holds the height of the top part at each place.
// The wet ground and the drops read it, so both know what lies under a roof, however thin.
// WebGL2, three.js 0.170 to 0.187.
import { Camera, Color, DoubleSide, HalfFloatType, Mesh, NearestFilter, RedFormat, Scene, ShaderMaterial, Vector3, WebGLRenderTarget } from 'three';
import type { WebGLRenderer } from 'three';
import { f } from './lit.js';
import { TONES } from './parts.js';
import type { Tone } from './parts.js';

// A crown lets the rain through.
const OPEN: Tone[] = ['leaf', 'spray', 'bark'];
/** The room of the picture in world metres, and the size of a cell. */
export interface CoverPlace { renderer: WebGLRenderer; lo: readonly [number, number, number]; hi: readonly [number, number, number]; cell?: number }
/** Makes the picture. It is empty before draw(). */
export function makeCover({ renderer, lo, hi, cell = 0.2 }: CoverPlace) {
  const [wide, high, deep] = hi.map((v, i) => v - lo[i]), names = Object.keys(TONES);
  const target = new WebGLRenderTarget(Math.round(wide / cell), Math.round(deep / cell), { type: HalfFloatType, format: RedFormat, minFilter: NearestFilter, magFilter: NearestFilter });
  const paint = new ShaderMaterial({
    side: DoubleSide, uniforms: { uLo: { value: new Vector3(...lo) }, uSize: { value: new Vector3(wide, high, deep) } },
    vertexShader: /* glsl */`attribute float aTone; uniform vec3 uLo, uSize; flat varying float vTone; varying float vHigh;
void main() {
  vec3 q = (position - uLo) / uSize;
  vTone = aTone; vHigh = position.y - uLo.y;
  gl_Position = vec4(q.x * 2.0 - 1.0, 1.0 - 2.0 * q.z, 1.0 - 2.0 * q.y, 1.0);
}`,
    fragmentShader: /* glsl */`flat varying float vTone; varying float vHigh;
void main() {
  if (${OPEN.map(t => `abs(vTone - ${f(names.indexOf(t))}) < 0.5`).join(' || ')}) discard;
  gl_FragColor = vec4(vHigh, 0.0, 0.0, 1.0);
}`,
  });
  const uniforms = { uCover: { value: target.texture } };
  /** GLSL: covered() is true for a point with a part over it. The slack keeps a slope from covering itself. */
  const glsl = /* glsl */`
uniform highp sampler2D uCover;
bool covered(vec3 p) { return ${f(lo[1])} + textureLod(uCover, vec2((p.x - ${f(lo[0])}) / ${f(wide)}, (${f(hi[2])} - p.z) / ${f(deep)}), 0.0).r > p.y + 0.6; }
`;
  /** Draws the picture from these meshes. They stand in world metres. */
  function draw(meshes: readonly Mesh[]) {
    const scene = new Scene(), was = renderer.getClearColor(new Color()), alpha = renderer.getClearAlpha();
    for (const { geometry } of meshes) { const m = new Mesh(geometry, paint); m.frustumCulled = false; scene.add(m); }
    renderer.setClearColor(0x000000, 0);
    renderer.setRenderTarget(target);
    renderer.clear();
    renderer.render(scene, new Camera());
    renderer.setRenderTarget(null);
    renderer.setClearColor(was, alpha);
  }
  return { uniforms, glsl, draw };
}
export type Cover = ReturnType<typeof makeCover>;
