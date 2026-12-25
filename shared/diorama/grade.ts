// The shared Colour grade as three.js's own tone mapping: every material ends in it, and no pass is added.
import { CustomToneMapping, Data3DTexture, HalfFloatType, type Material, type Mesh, NearestFilter, RGBAFormat, ShaderChunk, Vector4 } from 'three';
import type { Object3D, WebGLRenderer } from 'three';
import type { GradeLook } from '../grade-fx.js';
import { GRADE_GLSL } from '../grade-gl.js';
import { makeGradeLut } from '../gradelut.js';

/** Makes the grade. values holds the knobs of GRADE_FX. Make it before the first material compiles. */
export function makeGrade(renderer: WebGLRenderer, values: Record<string, number>) {
  const uGradeLut: { value: Data3DTexture | null } = { value: null }, uGrade = { value: new Vector4() };
  let redraw = () => {}, shown = -1;
  const lut = makeGradeLut(values as Partial<GradeLook>, () => { take(); redraw(); });
  /** Hands the table and the knobs outside it to the shaders. */
  function take() {
    const { look, table, version } = lut;
    uGrade.value.set(2 ** look.ev, table?.n ?? 0, look.dither, look.check);
    if (version === shown) return;
    shown = version;
    const n = table?.n ?? 1, t = new Data3DTexture(null, n, n, n);
    t.image.data = (table?.data ?? new Uint16Array(4)) as never;
    t.format = RGBAFormat;
    t.type = HalfFloatType;
    t.internalFormat = 'RGBA16F';
    t.minFilter = t.magFilter = NearestFilter;
    t.needsUpdate = true;
    uGradeLut.value?.dispose();
    uGradeLut.value = t;
  }
  take();
  /** Takes the knobs again after a change. */
  function tune() { lut.set(values as Partial<GradeLook>); take(); }

  // The grade gives the screen's sRGB, and three.js encodes its own output, so this goes back to linear light.
  ShaderChunk.tonemapping_pars_fragment = ShaderChunk.tonemapping_pars_fragment.replace('vec3 CustomToneMapping( vec3 color ) { return color; }', `${GRADE_GLSL}
vec3 CustomToneMapping( vec3 color ) {
  vec3 c = grade(color * toneMappingExposure, gl_FragCoord.xy);
  return mix(c / 12.92, pow((c + 0.055) / 1.055, vec3(2.4)), step(0.04045, c));
}`);
  renderer.toneMapping = CustomToneMapping;
  /** Gives the grade to each material in the scene. draw shows a better table when one stands. */
  function dress(scene: Object3D, draw: () => void) {
    redraw = draw;
    const seen = new Set<Material>();
    scene.traverse(o => {
      const list = (o as Mesh).material;
      for (const m of Array.isArray(list) ? list : list ? [list] : []) {
        if (seen.has(m)) continue;
        seen.add(m);
        const was = m.onBeforeCompile;
        m.onBeforeCompile = (s, r) => { was.call(m, s, r); Object.assign(s.uniforms, { uGradeLut, uGrade }); };
        m.needsUpdate = true;
      }
    });
  }
  return { values, tune, dress };
}
export type Grade = ReturnType<typeof makeGrade>;
