// The shared fluid runs on a small WebGL2 canvas. Both street renderers read it as a texture.
import { BufferGeometry, CanvasTexture, Float32BufferAttribute, LinearFilter, Mesh, MeshBasicMaterial, MeshBasicNodeMaterial, PlaneGeometry, type Node, type Scene } from 'three/webgpu';
import * as TSL from 'three/tsl';
import { TRI_VS, program, uniforms } from '../../../shared/gl.js';
import { SMOKE, SM_FIRE } from '../../../shared/smoke.js';
import { createSmoke2D, setSmoke2D, SMOKE2D_GLSL } from '../../../shared/smoke2d.js';
import { fxPreset } from '../../../shared/fx-presets.js';
import { LEVEL } from '../light.ts';
import { FLUE } from '../measures.ts';
import { WAY } from '../snow/weather.ts';
import type { Plume } from './flues.ts';

type N = any;
const { attribute, mix, sin, smoothstep, texture, uniform, uv, vec2, vec4 } = TSL as unknown as Record<string, N>;

export const SMOKEV = { ...SM_FIRE, ...fxPreset('depanneur', 'smoke') };

// The solver's lengths are for cooling towers. The flue uses 14 of its metres per metre.
const SCALE = 14, STEP = 1 / 20;
/** The smoke's sheet: the shop's plume at the bottom, then two that the neighbours share. */
const SLOTS = 3, SLOT = { w: 288, h: 192 };
/** The plane round a mouth, in the solver's metres. */
const FRAME = { x0: -36, y0: -4, w: 144, h: 96 };
const DRAW = `#version 300 es
precision highp float;
in vec2 vUv;
out vec4 pixel;
uniform float smAbsorb, smAmbient, smPowder, smMulti, smG;
${SMOKE}
${SMOKE2D_GLSL}
void main() {
  vec4 s = smoke2d(uSm2Origin + uSm2Dom * vUv, normalize(vec3(.7, .35, -.55)));
  vec2 edge = min(vUv, 1.0 - vUv);
  float fade = smoothstep(0., .16, edge.x) * smoothstep(0., .32, 1. - vUv.y);
  pixel = vec4(s.rgb / max(.001, s.a), s.a * fade);
}`;

/** One quad for each plume, all in one mesh. The two shared plumes, bent by each quad's seed, make every one its own. */
function crowd(list: readonly Plume[], map: CanvasTexture, t: N): Mesh {
  const at: number[] = [], st: number[] = [], own: number[] = [], index: number[] = [], long = Math.hypot(...WAY), d = [WAY[0] / long, WAY[1] / long];
  list.forEach(({ x, y, z, size, seed, k }, i) => {
    for (const [u, v] of [[0, 0], [1, 0], [1, 1], [0, 1]]) {
      const along = (FRAME.x0 + FRAME.w * u) / SCALE * size, up = (FRAME.y0 + FRAME.h * v) / SCALE * size;
      at.push(x + d[0] * along, y + up, z + d[1] * along);
      st.push(u, v);
      own.push(seed, k, i % 2);
    }
    index.push(...[0, 1, 2, 0, 2, 3].map(n => n + 4 * i));
  });
  const geo = new BufferGeometry();
  geo.setAttribute('position', new Float32BufferAttribute(at, 3));
  geo.setAttribute('uv', new Float32BufferAttribute(st, 2));
  geo.setAttribute('own', new Float32BufferAttribute(own, 3));
  geo.setIndex(index);
  const mine: N = attribute('own', 'vec3'), p: N = uv(), far = p.x.sub(.25).max(0).toVar(), turn = mine.x.mul(6.283);
  // The bend is nothing at the mouth and grows downwind.
  const sway = sin(p.x.mul(7).sub(t.mul(.35)).add(turn)).add(sin(p.x.mul(15).sub(t.mul(.6)).add(turn.mul(2.3))).mul(.4)).mul(far).mul(.13);
  // It goes up, so no smoke sinks into the roofs.
  const lift = p.y.sub(far.mul(mine.x).mul(.3)).sub(sway).clamp(.01, .985);
  const seen = (slot: number) => texture(map, vec2(p.x, lift.add(slot).div(SLOTS)));
  const puff = mix(seen(1), seen(2), mine.z).toVar();
  // The bend moves smoke to the quad's own edges: it fades before each one.
  const foot = mix(1, smoothstep(0, .16, p.y), far.mul(8).min(1)), edge = smoothstep(.6, .97, p.y).oneMinus().mul(foot).mul(p.x.mul(p.x.oneMinus()).mul(12).min(1));
  const mat = new MeshBasicNodeMaterial({ transparent: true, depthWrite: false });
  mat.colorNode = vec4(puff.rgb, puff.a.mul(mine.y).mul(edge)) as Node<'vec4'>;
  mat.opacity = .55;
  const mesh = new Mesh(geo, mat);
  mesh.layers.set(2);
  return mesh;
}

/** neighbours: the plumes over the other roofs. */
export function chimney(scene: Scene, still: boolean, neighbours: readonly Plume[] = []) {
  const canvas = document.createElement('canvas');
  canvas.width = SLOT.w; canvas.height = SLOT.h * SLOTS;
  const gl = canvas.getContext('webgl2', { premultipliedAlpha: false, antialias: false, depth: false });
  if (!gl?.getExtension('EXT_color_buffer_float')) return;
  const flue = (rate: number, surge: number, heat = 1.5) => {
    const smoke = createSmoke2D(gl, {
      width: 144, height: 96, origin: [FRAME.x0, FRAME.y0], domain: [FRAME.w, FRAME.h], windHeight: 25, jacobi: 12,
    });
    smoke.sources = [{ x: 0, top: 0, mouth: FLUE.radius * SCALE, rate, speed: 12, heat, fine: .92, churn: 1.2, soot: .13, surge }];
    return smoke;
  };
  const smoke = flue(.29, .7), shared = [flue(.31, .5, 1.8), flue(.26, .85)];
  const draw = uniforms(gl, program(gl, TRI_VS, DRAW));
  const map = new CanvasTexture(canvas);
  map.generateMipmaps = false;
  map.minFilter = LinearFilter;
  const card = new PlaneGeometry(FRAME.w / SCALE, FRAME.h / SCALE).translate((FRAME.x0 + FRAME.w / 2) / SCALE, (FRAME.y0 + FRAME.h / 2) / SCALE, 0);
  const st = card.attributes.uv;
  // Half a pixel stays clear of the next slot.
  for (let i = 0; i < st.count; i++) st.setY(i, Math.min(st.getY(i), 1 - .5 / SLOT.h) / SLOTS);
  const plane = new Mesh(card,
    new MeshBasicMaterial({ map, transparent: true, depthWrite: false, opacity: .55 }));
  plane.position.set(FLUE.x, FLUE.y, FLUE.z);
  plane.rotation.y = Math.atan2(-WAY[1], WAY[0]);
  // The fog depth pass must not treat the whole plane as a wall.
  plane.layers.set(2);
  scene.add(plane);
  const t = uniform(0);
  if (neighbours.length) scene.add(crowd(neighbours, map, t));
  // Above the lamps the flue gets only reflected street light and cloud cover.
  const light = { sun: [0, 0, 0], sky: [0, 0, 0] };
  function relight() {
    light.sun = [.13, .084, .052].map(v => v * LEVEL.street.value);
    light.sky = [.048, .044, .047].map(v => v * LEVEL.sky.value);
    dirty = true;
  }
  let due = 0, turn = 0, first = true, dirty = true;
  relight();
  return {
    relight,
    step(dt: number, wind: number) {
      smoke.wind = wind * 2.5;
      // Smoke far off seems to drift slowly: a softer wind, and one of the two steps at a time.
      for (const s of shared) s.wind = wind * 1.9;
      if (first) { smoke.warm(3, STEP); shared[0].warm(11, .1); shared[1].warm(14, .1); first = false; }
      if (!still) { due += dt; t.value += dt; }
      if (due >= STEP) {
        smoke.step(STEP);
        shared[turn++ % 2].step(STEP);
        due %= STEP; dirty = true;
      }
      if (!dirty) return;
      dirty = false;
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      gl.useProgram(draw.p);
      gl.uniform1f(draw.u.smAbsorb, SMOKEV.absorb);
      gl.uniform1f(draw.u.smAmbient, SMOKEV.ambient);
      gl.uniform1f(draw.u.smPowder, SMOKEV.powder);
      gl.uniform1f(draw.u.smMulti, SMOKEV.multi);
      gl.uniform1f(draw.u.smG, SMOKEV.g);
      // The canvas starts empty each time: every slot draws again.
      [smoke, ...shared].forEach((s, i) => {
        gl.viewport(0, SLOT.h * i, SLOT.w, SLOT.h);
        setSmoke2D(gl, draw, s, light);
        gl.drawArrays(gl.TRIANGLES, 0, 3);
      });
      map.needsUpdate = true;
    },
  };
}
