// @ts-nocheck: the TSL types are 0.170; the runtime is 0.186.
// The final image: the scene, depth of field on a moon, three's own output step, then shared Film.
// shared/film-tsl.ts holds the finish, the frame blend and the shutter.
// With every part off the scene renders straight to the screen.
import { Fn, dot, float, pass, renderOutput, step, uniform, uv, vec3 } from 'three/tsl';
import { AmbientLight, Frustum, Matrix4, RenderPipeline, Sphere, Vector2, Vector3, type Object3D, type PerspectiveCamera, type Scene, type WebGPURenderer } from 'three/webgpu';
import * as TSL from 'three/tsl';
import * as GPU from 'three/webgpu';
import { reduced } from '../../../shared/stim.js';
import { state } from '../state.ts';
import { makeToyFilm, type ToyFilm } from '../../../shared/film-tsl.js';
import { makeBand, makeProbeCam } from '../../../shared/probecam-tsl.js';
import type { BandNumbers, ProbeNumbers } from '../../../shared/probecam.js';
import { makeGlow } from './glow.ts';
import { makeDof } from './dof.ts';

// The light's luminance, for the halation.
const LUMA = vec3(0.2126, 0.7152, 0.0722);
// The Sun's light in the lens: white with a warm cast, as the flare's.
const WARM = new Vector3(1, 0.93, 0.82);
// The widest blur at Depth of field 1: 3 CSS pixels.
const BLUR = 3;
// A flat band lights the night side faintly, so its colour reads there.
// 0.15 is 5 % of the Sun's 3: the day side keeps its look.
const NIGHT = 0.15;
// Rings reach 2.5 radii: the frame test takes the world that wide.
const RING = 2.5;
// The Sun's flare: its place, gain, light past the world and tint.
type SunLike = { mesh: Object3D; u: { src: { value: Vector3 }; gain: { value: number }; light: { value: Vector3 }; tint: { value: Vector3 } } };
// On a moon: the moon and its world, each a unit globe scaled; else null.
type Focus = () => { moon: Object3D; world: Object3D } | null;
export type Post = {
  // Shared Film: the finish's amounts, the frame blend and the shutter.
  film: ToyFilm;
  dof: { value: number };
  useSun(sun: SunLike): void; useFocus(f: Focus): void; render(): void;
  // A probe camera's look over the final image; null is off.
  probe(n: ProbeNumbers | null): void;
  // The wavelength filter; null is off.
  band(n: BandNumbers | null): void;
  // The camera's and the band's share of the frame, 0 to 1.
  fade(k: number): void;
};

export function makePost(renderer: WebGPURenderer, scene: Scene, camera: PerspectiveCamera): Post {
  let sun: SunLike | null = null, focusOf: Focus | null = null;
  const dof = uniform(1), deep = uniform(0);
  // The probe camera builds on first use.
  let cam: ReturnType<typeof makeProbeCam> | null = null, look: ProbeNumbers | null = null;
  const buf = new Vector2(), camSize = new Vector2();
  // The wavelength filter sits before the grain, as a filter before film.
  const band = makeBand(TSL, GPU);
  const night = new AmbientLight(0xffffff, 0);
  scene.add(night);
  // The scene's pass matches three's own frame buffer: half floats, the same samples.
  const scenePass = pass(scene, camera, { samples: renderer.samples });
  // Film's finish runs in this frame: it stays on with Look Lively.
  const film = makeToyFilm(TSL, GPU, renderer, { toy: 'planetarium', camera, depth: scenePass.getTextureNode('depth'), finishIn: 'frame', reduced, look: state.look === 'film' ? {} : null });
  // The bloom chain runs only while the halation shows.
  const glow = makeGlow(scenePass.getTextureNode(), () => film.finish.hal > 0);
  // The depth of field runs only on a moon with its world in frame.
  const lens = makeDof(scenePass.getTextureNode(), scenePass.getTextureNode('depth'), () => deep.value > 0);
  // The parts below find the world in frame and the moon's far side.
  const frustum = new Frustum(), pm = new Matrix4(), ball = new Sphere(), at = new Vector3(), ahead = new Vector3(), eye = new Vector3();
  const aim = () => {
    const f = focusOf?.();
    if (!f) return false;
    camera.updateMatrixWorld();
    pm.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
    frustum.setFromProjectionMatrix(pm, camera.coordinateSystem, camera.reversedDepth);
    f.world.getWorldPosition(ball.center);
    ball.radius = f.world.getWorldScale(at).x * RING;
    if (!frustum.intersectsSphere(ball)) return false;
    // The sharp band ends at the moon's far side, along the view axis.
    camera.getWorldPosition(eye);
    camera.getWorldDirection(ahead);
    lens.focus.value = f.moon.getWorldPosition(at).sub(eye).dot(ahead) + f.moon.getWorldScale(at).x;
    lens.near.value = camera.near;
    lens.far.value = camera.far;
    lens.blur.value = dof.value * BLUR * renderer.getPixelRatio();
    return true;
  };
  const out = Fn(() => {
    const t = scenePass.getTextureNode(), u = uv();
    const src = p => deep.greaterThan(0.5).select(lens.out.sample(p), t.sample(p));
    // The light's luminance stands in for Star Chart's hot plus cool light.
    const bright = dot(glow.out.sample(u).rgb, LUMA);
    // A disc band reads the globes from the scene's depth: space is 1.
    const depth = scenePass.getTextureNode('depth');
    const maskAt = d => float(1).sub(step(1, depth.sample(u.add(d)).r));
    return film.finishNode(p => renderOutput(src(p)), bright, c => band.node(c, maskAt));
  })();
  const pipe = new RenderPipeline(renderer, out);
  // The pass applies three's output step itself, before the grain.
  pipe.outputColorTransform = false;

  return {
    film, dof,
    useSun(s) { sun = s; },
    useFocus(f) { focusOf = f; },
    band(n) {
      band.set(n);
      night.intensity = n && n.disc > 0 ? NIGHT * n.flat : 0;
    },
    fade(k) {
      band.strength(k);
      if (look && cam) cam.setMix(look.mix * k);
    },
    probe(next) {
      look = next;
      if (!next) return;
      cam ??= makeProbeCam(TSL, GPU, renderer);
      cam.set(next);
    },
    render() {
      deep.value = dof.value > 0 && aim() ? 1 : 0;
      const now = performance.now();
      // A probe camera keeps its own frames: Film steps aside.
      const filming = film.on && !look;
      if (!filming) film.reset();
      const plain = !Object.values(film.finish).some(v => v > 0);
      if (!filming && !look && !band.on && !deep.value && plain) { renderer.render(scene, camera); return; }
      // The Sun lights the dirt only while its flare shows.
      if (sun) {
        const L = sun.u.light.value, fx = film.fx;
        fx.sunK.value = sun.mesh.visible ? sun.u.gain.value * Math.max(L.x, L.y, L.z) : 0;
        fx.sunAt.value.set(sun.u.src.value.x, sun.u.src.value.y);
        fx.sunCol.value.copy(sun.u.tint.value).multiply(WARM);
      }
      const target = film.frame(now);
      if (!look || !cam) {
        renderer.setRenderTarget(target);
        pipe.render();
        if (target) film.render(now);
        return;
      }
      // The probe camera looks at the finished frame.
      renderer.getDrawingBufferSize(buf);
      if (!buf.equals(camSize)) { camSize.copy(buf); cam.setSize(buf.x, buf.y); }
      // Between the camera's frames the scene does not draw: the held frame shows.
      const at = now / 1000;
      const shot = cam.due(at);
      if (!shot) { cam.present(); return; }
      renderer.setRenderTarget(cam.input);
      pipe.render();
      renderer.setRenderTarget(null);
      cam.render(at, reduced());
    },
  };
}
