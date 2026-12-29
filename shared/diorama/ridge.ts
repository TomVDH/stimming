// Far mountains behind a diorama: flat outlines, one behind the other, that fade out at the foot.
// They keep their true direction and their true angle over the horizon, on a ring round the block.
// WebGL2, three.js 0.170 to 0.187. Front: ridge-fx.ts.
import { BufferGeometry, Color, DoubleSide, Float32BufferAttribute, MathUtils, Mesh, ShaderMaterial } from 'three';
import type { HemisphereLight, Scene } from 'three';
import { FARRIDGE_FX } from './ridge-fx.js';
import { DEEP } from './world.js';

/** The outlines as a bake writes them, the nearest one first. from is the compass heading of the first point, and step goes to the next one, in degrees.
 * km is how far an outline stands, and rise its height over the horizon, in hundredths of a degree. */
export interface Outlines { from: number; step: number; bands: readonly Band[] }
/** One outline. A town is one too, with a from and a step of its own. gain is its light against the others',
 * firm lets one metre of it count for more, so that the foot fade of a mountain does not hide a tower,
 * and out is its own radius on the ring in metres, so that its foot meets the others'. */
export interface Band { km: number; rise: readonly number[]; from?: number; step?: number; gain?: number; firm?: number; out?: number }
/** What the ridge needs from the host. back is the compass heading of the way to the block's back. fill is the sky's light.
 * mid is the middle of the ring in x and z, and ring its least and its largest radius in metres. cover gives the clouds, 0 to 1. */
export interface RidgePlace {
  scene: Scene; fill: HemisphereLight; outlines: Outlines; back: number;
  mid?: readonly [number, number]; ring?: readonly [number, number]; cover?: () => number; values?: Record<string, number>;
}
const RAD = Math.PI / 180;
// Both ends of the outlines fade over this many degrees.
const END = 6;

/** The outlines as a mesh: each point's place at a height scale of 1, its height in metres with its distance in km and its light, and its share at the ends. */
export function ridgeMesh({ from: first0, step: step0, bands }: Outlines, back: number, [r0, r1]: readonly [number, number]) {
  const position: number[] = [], info: number[] = [], share: number[] = [], index: number[] = [], on = bands.filter(b => b.out === undefined), near = on[0]?.km ?? 1, span = Math.log((on[on.length - 1]?.km ?? 1) / near) || 1;
  for (const { km, rise, from = first0, step = step0, gain = 1, firm = 1, out } of bands) {
    const r = out ?? r0 + (r1 - r0) * Math.log(km / near) / span, first = position.length / 3;
    rise.forEach((v, i) => {
      const a = (from + i * step - back) * RAD, up = Math.tan(v / 100 * RAD), end = Math.min(i, rise.length - 1 - i) * step;
      for (const y of [0, up]) { position.push(Math.sin(a) * r, y * r, -Math.cos(a) * r); info.push(y * km * 1000 * firm, km, gain); share.push(MathUtils.smoothstep(end, 0, END)); }
      // Flat land draws nothing.
      if (i && (v || rise[i - 1])) { const k = first + 2 * i; index.push(k - 2, k, k - 1, k - 1, k, k + 1); }
    });
  }
  return { position, info, share, index };
}
/** Makes the ridge. It draws behind all else, and no far plane cuts it. */
export function makeRidge({ scene, fill, outlines, back, mid = [0, 0], ring = [480, 720], cover = () => 0, values = { ...FARRIDGE_FX.defaults } }: RidgePlace) {
  const { position, info, share, index } = ridgeMesh(outlines, back, ring), shape = new BufferGeometry(), kms = outlines.bands.map(b => b.km);
  shape.setAttribute('position', new Float32BufferAttribute(position, 3));
  shape.setAttribute('aInfo', new Float32BufferAttribute(info, 3));
  shape.setAttribute('aShare', new Float32BufferAttribute(share, 1));
  shape.setIndex(index);
  const U = { uAir: { value: new Color() }, uHigh: { value: 1 }, uHaze: { value: 18 }, uFoot: { value: 480 }, uCeiling: { value: 1e4 }, uDeep: { value: 1 / Math.max(...kms) } };
  const material = new ShaderMaterial({
    uniforms: U, transparent: true, side: DoubleSide,
    vertexShader: /* glsl */`
attribute vec3 aInfo;
attribute float aShare;
uniform float uHigh, uDeep;
varying vec3 vInfo;
varying float vShare;
void main() {
  vInfo = aInfo;
  vShare = aShare;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position.x, position.y * uHigh, position.z, 1.0);
  // A near outline still hides a far one.
  gl_Position.z = gl_Position.w * (0.9999 + 0.00009 * aInfo.y * uDeep);
}`,
    fragmentShader: /* glsl */`
uniform vec3 uAir;
uniform float uHaze, uFoot, uCeiling;
varying vec3 vInfo;
varying float vShare;
void main() {
  gl_FragColor = vec4(uAir * vInfo.z * mix(0.45, 1.15, 1.0 - exp(-vInfo.y / uHaze)), 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
  float low = smoothstep(0.0, uFoot + 1.0, vInfo.x);
  gl_FragColor.a = low * low * (3.0 - 2.0 * low) * vShare * (1.0 - smoothstep(uCeiling - 350.0, uCeiling + 250.0, vInfo.x));
}` });
  const mesh = new Mesh(shape, material);
  mesh.frustumCulled = false;
  mesh.renderOrder = -10;
  // The puddles' mirror skips it.
  mesh.layers.set(DEEP);
  mesh.position.set(mid[0], 0, mid[1]);
  mesh.onBeforeRender = () => {
    const { r, g, b } = fill.color, sky = Math.max(1e-4, (0.3 * r + 0.6 * g + 0.1 * b) * fill.intensity), hue = (c: number) => 0.4 + 0.6 * c * fill.intensity / sky;
    // The outlines dim slower than the sky, so that they still show in the dusk.
    const k = values.gain * 0.368 * sky ** 0.606;
    U.uAir.value.setRGB(0.055 * hue(r) * k, 0.082 * hue(g) * k, 0.12 * hue(b) * k);
    U.uHigh.value = values.high;
    U.uHaze.value = values.haze;
    U.uFoot.value = values.foot;
    // Rain clouds come down over the tops.
    U.uCeiling.value = MathUtils.lerp(2600, 450, values.cloud * MathUtils.smoothstep(cover(), 0.17, 0.62));
  };
  /** Takes the knobs that move it. */
  const tune = () => { mesh.position.y = -values.drop; mesh.updateMatrixWorld(); mesh.visible = shown && values.gain > 0; };
  let shown = true;
  /** Shows or hides it. */
  const show = (on: boolean) => { shown = on; tune(); };
  tune();
  scene.add(mesh);
  return { values, mesh, show, tune };
}
export type Ridge = ReturnType<typeof makeRidge>;
