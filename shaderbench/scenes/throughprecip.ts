// World precipitation on the scene's frame, on WebGPU: shared/precipfield-tsl.ts.
// The drops fall in the camera's own space, as the WebGL2 side draws them (bench.js, PF_VS).
// They add to the scene's linear light. The renderer's tone mapping then makes the picture.
import * as GPU from 'three/webgpu';
import { AdditiveBlending, HalfFloatType, InstancedBufferGeometry, Mesh, MeshBasicNodeMaterial, PlaneGeometry, RenderTarget, Scene, Vector2, Vector3 } from 'three/webgpu';
import * as TSL from 'three/tsl';
import { makePrecipFieldTSL } from '../../shared/precipfield-tsl.js';
import type { MakeThrough } from './through.js';
import { sight } from './throughgl.js';

// The toys' drop light against the bench's lamp: bench.js, PF_TOY.
const PF_TOY = 17;
// The sky's light on a drop when the scene gives none: bench.js, PF_SKY.
const PF_SKY = [0.0004, 0.0005, 0.0008] as const;
// The box of drops in metres, in the camera's space: its low corner and its size.
const LO = [-4, -2.2, -12] as const, SIZE = [8, 6, 11.5] as const;
// The values that go to the drops as they stand.
const KEYS = ['fall', 'radius', 'radiusVar', 'flutter', 'rate', 'rateVar', 'lobe', 'expo', 'focus', 'aper'] as const;

export const throughPrecip: MakeThrough = async kit => {
  const { renderer, shoot } = kit, look = sight(kit);
  const { uniform, vec2, vec3, vec4, float, varying, positionGeometry, instanceIndex, normalize, dot, sqrt, smoothstep, select, texture, renderOutput } = TSL as any;
  const P = (makePrecipFieldTSL as any)(TSL);
  const u: Record<string, any> = Object.fromEntries([...KEYS, 't', 'f', 'gain'].map(k => [k, uniform(0)]));
  const res = uniform(new Vector2(1, 1)), lampP = uniform(new Vector3()), lampC = uniform(new Vector3()), sky = uniform(new Vector3(...PF_SKY));

  // The vertex stage: one streak per drop.
  const id = float(instanceIndex), r = P.hash3(id.mul(1.37).add(0.5));
  const rate = u.rate.add(u.rateVar.mul(P.H1(id.add(3.1)))), ph = P.H1(id.add(5.7)).mul(6.2832);
  const p = P.place(r, vec3(...LO), vec3(...SIZE), vec2(u.t.mul(0.25), 0), u.fall.mul(u.t), P.flutter(u.t, rate, ph, u.flutter));
  const vel = vec3(0.25, u.fall.negate(), 0).add(P.flutterVel(u.t, rate, ph, u.flutter));
  const proj = (q: any) => vec4(q.x.mul(u.f).mul(res.y).div(res.x), q.y.mul(u.f), 0, q.z.negate());
  const c1 = proj(p), c0 = proj(p.sub(vel.mul(u.expo)));
  const gone = c1.w.lessThan(0.2).or(c0.w.lessThan(0.2));
  const rad = u.radius.add(u.radiusVar.mul(P.H1(id.add(9.3)))).mul(u.f).mul(res.y).mul(0.5).div(c1.w);
  const w = P.width(rad, P.coc(c1.w, u.focus, u.aper, res.y), 26);
  const s = P.streak(P.px(c0, res), P.px(c1, res), w, P.planeCorner(positionGeometry.xy), res, 0.5);
  const dl = p.sub(lampP), d2 = dot(dl, dl), l = dl.div(sqrt(d2)), eye = normalize(p.negate());
  // The lamp's cone points down.
  const beam = smoothstep(0.55, 0.85, l.y.negate());
  const lit = lampC.mul(P.point(beam, d2, 0.3, 0.02)).mul(P.phase(dot(l, eye), u.lobe)).add(sky);
  const vQ = varying(s.q, 'vQ'), vLen = varying(s.len, 'vLen'), vW = varying(s.w, 'vW');
  const vCol = varying(lit.mul(P.spread(rad, s.len, s.w)).mul(u.gain), 'vCol');

  const material = new MeshBasicNodeMaterial({ transparent: true, blending: AdditiveBlending, depthTest: false, depthWrite: false, fog: false });
  material.vertexNode = select(gone, P.off, s.pos);
  material.fragmentNode = vec4(vCol.mul(P.cover(vQ, vLen, vW)), 1);
  const plane = new PlaneGeometry(1, 1), geo = new InstancedBufferGeometry();
  geo.index = plane.index;
  geo.setAttribute('position', plane.getAttribute('position'));
  const mesh = new Mesh(geo, material);
  mesh.frustumCulled = false;
  const scene = new Scene();
  scene.add(mesh);

  // The drops' light, added to the scene's frame before the tone curve.
  const drops = new RenderTarget(1, 1, { type: HalfFloatType, depthBuffer: false });
  const pipe = new (GPU as any).RenderPipeline(renderer, renderOutput(vec4(texture(shoot.frame.texture).rgb.add(texture(drops.texture).rgb), 1)));
  pipe.outputColorTransform = false;

  let now: Record<string, any> = {}, left: Record<string, any> | null = null, split = 0, t = 0;
  /** Draws one side's drops into the share from x0 to x1, in pixels. */
  const side = (v: Record<string, any>, x0: number, x1: number, h: number) => {
    const n = Math.round(v.count ?? 0);
    if (!(n > 0) || !(v.gain > 0) || x1 <= x0) return;
    for (const k of KEYS) u[k].value = v[k] ?? 0;
    u.gain.value = v.gain * PF_TOY;
    geo.instanceCount = n;
    drops.scissor.set(x0, 0, x1 - x0, h);
    renderer.render(scene, kit.camera);
  };
  return {
    after: true, splits: ['values'],
    set(v, other = null, at = 0) { now = v; left = other; split = at; },
    tick(dt) { t += Math.min(0.05, dt); },
    show() {
      const { width: w, height: h } = renderer.domElement, by = look(), cutX = left ? Math.round(split * w) : 0;
      if (drops.width !== w || drops.height !== h) drops.setSize(w, h);
      res.value.set(w, h);
      u.t.value = t;
      u.f.value = by.f;
      lampP.value.fromArray(by.lamp);
      lampC.value.fromArray(by.lampC);
      const clear = renderer.autoClear;
      drops.scissorTest = false;
      renderer.setRenderTarget(drops);
      renderer.clear();
      renderer.autoClear = false;
      drops.scissorTest = true;
      if (left) side(left, 0, cutX, h);
      side(now, cutX, w, h);
      drops.scissorTest = false;
      renderer.autoClear = clear;
      renderer.setRenderTarget(null);
      pipe.render();
    },
    dispose() { pipe.dispose(); drops.dispose(); geo.dispose(); plane.dispose(); material.dispose(); },
  };
};
