// @ts-nocheck: the TSL types are 0.170; the runtime is 0.186.
// The final image: bloom, grade, grain, the film curve and one sRGB step.
// Look Film adds shared Film: shared/film-tsl.ts.
// The grain here is a copy of shared grain: debt. Film's grain replaces it.
// K: copied from cauldron/src/scene/post.ts, without the shimmer, the fire layer and the depth blur.
// Sources: shared/glow.js (bloom), shared/grade.js (grade), shared/output.js (film curve).
import { Fn, float, vec2, vec3, vec4, uvec2, uint, uniform, texture, uv, screenCoordinate, mix, smoothstep, clamp, max, min, dot, length, pow, step, fract } from 'three/tsl';
import { HalfFloatType, NodeMaterial, QuadMesh, RenderPipeline, RenderTarget, Vector2 } from 'three/webgpu';
import type { PerspectiveCamera, Scene, WebGPURenderer } from 'three/webgpu';
import { reduced } from '../../shared/stim.js';
import * as TSL from 'three/tsl';
import * as GPU from 'three/webgpu';
import { makeBand, makeProbeCam } from '../../shared/probecam-tsl.js';
import { makeToyFilm, type ToyFilm } from '../../shared/film-tsl.js';
import type { BandNumbers, ProbeNumbers } from '../../shared/probecam.js';
import { volumeLayer } from './view/volume.ts';

export type Post = {
  U: Record<string, { value: number }>;
  film: ToyFilm;
  volume: ReturnType<typeof volumeLayer>;
  render(): void;
  setSize(): void;
  compile(): Promise<void>;
  // The probe camera and the wavelength filter; null is off.
  probe(n: ProbeNumbers | null): void;
  band(n: BandNumbers | null): void;
};

const LEVELS = 5;

export function createPost(renderer: WebGPURenderer, scene: Scene, camera: PerspectiveCamera): Post {
  const target = () => new RenderTarget(1, 1, { type: HalfFloatType, depthBuffer: false });
  const hdr = target();
  const volume = volumeLayer(renderer, scene, camera);
  const mips = Array.from({ length: LEVELS }, () => target());
  const ups = Array.from({ length: LEVELS - 1 }, () => target());
  const U = { bloomK: uniform(0.4), bloomT: uniform(0.55), exposure: uniform(1.1), seed: uniform(0), asp: uniform(1), grain: uniform(0.035) };
  // The view's place() sets near to 1 % of the view distance.
  const film = makeToyFilm(TSL, GPU, renderer, { toy: 'deepfield', glass: true, camera, dist: () => camera.near * 100, reduced, look: null });
  const tColor = texture(hdr.texture), tBloom = texture(ups[0].texture);
  // The filter sits on the finished colour; the camera looks at the result.
  const band = makeBand(TSL, GPU);
  // The probe camera builds on first use.
  let cam: ReturnType<typeof makeProbeCam> | null = null, look: ProbeNumbers | null = null;
  const buf = new Vector2(), camSize = new Vector2();

  // glow.js gwDown: a 13-tap downsample with no flicker and no squares.
  const gwDown = (t, texel) => {
    const at = (x, y) => t.sample(uv().add(vec2(x, y).mul(texel))).rgb;
    const a = at(-2, 2), b = at(0, 2), c = at(2, 2), d = at(-2, 0), e = at(0, 0), f = at(2, 0);
    const g = at(-2, -2), h = at(0, -2), i = at(2, -2), j = at(-1, 1), k = at(1, 1), l = at(-1, -1), m = at(1, -1);
    return e.mul(0.125).add(a.add(c).add(g).add(i).mul(0.03125)).add(b.add(d).add(f).add(h).mul(0.0625)).add(j.add(k).add(l).add(m).mul(0.125));
  };
  // glow.js gwBright: keeps the light above thr; cap stops a flash from blowing out.
  const gwBright = (s0, thr, cap) => {
    const s = min(s0, vec3(cap));
    const br = max(s.r, max(s.g, s.b));
    return s.mul(max(br.sub(thr), 0)).div(max(br, 1e-4));
  };
  // glow.js gwUp: a 9-tap tent that doubles a level and stays round.
  const gwUp = (t, texel) => {
    const at = (x, y) => t.sample(uv().add(vec2(x, y).mul(texel))).rgb;
    const s = at(0, 0).mul(4).add(at(-1, 0).add(at(1, 0)).add(at(0, -1)).add(at(0, 1)).mul(2))
      .add(at(-1, -1)).add(at(1, -1)).add(at(-1, 1)).add(at(1, 1));
    return s.div(16);
  };
  const quad = (node, name) => { const m = new NodeMaterial(); m.name = name; m.fragmentNode = node; return new QuadMesh(m); };
  const downTexel = mips.map(() => uniform(new Vector2(1, 1)));
  const downQ = mips.map((_, i) => {
    const src = texture(i === 0 ? hdr.texture : mips[i - 1].texture);
    const s = gwDown(src, downTexel[i]);
    return quad(vec4(i === 0 ? gwBright(s, U.bloomT, 8) : s, 1), `Deep Field bloom down ${i}`);
  });
  const upTexel = ups.map(() => uniform(new Vector2(1, 1)));
  const upQ = ups.map((_, i) => {
    const src = texture(i === LEVELS - 2 ? mips[i + 1].texture : ups[i + 1].texture);
    return quad(vec4(gwUp(src, upTexel[i]).add(texture(mips[i].texture).sample(uv()).rgb), 1), `Deep Field bloom up ${i}`);
  });

  // grade.js gdHashU: an integer hash per pixel; float hashes draw faint stripes.
  const gdHash = (p) => {
    const q = uvec2(p);
    const n = q.x.mul(uint(1597334677)).bitXor(q.y.mul(uint(3812015801))).toVar();
    n.assign(n.mul(uint(1597334677)));
    n.assign(n.bitXor(n.shiftRight(uint(16))));
    n.assign(n.mul(uint(2246822519)));
    n.assign(n.bitXor(n.shiftRight(uint(13))));
    return float(n).div(4294967295.0);
  };
  const gdLuma = (c) => dot(c, vec3(0.2126, 0.7152, 0.0722));
  const ouHash = (p) => {
    const q0 = fract(vec3(p.x, p.y, p.x).mul(0.1031));
    const q = q0.add(dot(q0, q0.yzx.add(33.33)));
    return fract(q.x.add(q.y).mul(q.z));
  };
  const ouAces = (x) => clamp(x.mul(x.mul(2.51).add(0.03)).div(x.mul(x.mul(2.43).add(0.59)).add(0.14)), 0, 1);
  const ouSrgb = (c) => mix(c.mul(12.92), pow(c, vec3(1 / 2.4)).mul(1.055).sub(0.055), step(0.0031308, c));

  const finalNode = Fn(() => {
    const u0 = uv(), px = screenCoordinate.xy;
    const c0 = tColor.sample(u0).rgb.add(tBloom.sample(u0).rgb.mul(U.bloomK));
    // grade.js gdGrade: a soft vignette, then grain that eases off in the shadows.
    const q = u0.sub(0.5).mul(vec2(U.asp, 1));
    const c2 = c0.mul(float(1).sub(float(0.35).mul(smoothstep(0.45, 1.15, length(q)))));
    const n = gdHash(px.add(vec2(U.seed.mul(37), U.seed.mul(91))));
    const c3 = max(c2.mul(float(1).add(n.sub(0.5).mul(U.grain).mul(mix(0.6, 1, smoothstep(0, 0.3, gdLuma(c2)))).mul(2))), 0);
    // output.js ouFilm: exposure, the film curve, sRGB, then half a step of dither.
    const c4 = band.node(ouSrgb(ouAces(c3.mul(U.exposure))));
    return vec4(c4.add(ouHash(px).sub(0.5).div(255)), 1);
  })();
  const pipe = new RenderPipeline(renderer, finalNode);
  pipe.outputColorTransform = false;

  const draw = (q, rt) => { renderer.setRenderTarget(rt); q.render(renderer); };
  const size = new Vector2();
  let seedN = 0;
  return {
    U, film, volume,
    probe(n) {
      look = n;
      if (!n) return;
      cam ??= makeProbeCam(TSL, GPU, renderer);
      cam.set(n);
    },
    band(n) { band.set(n); },
    render() {
      const shoot = look && cam;
      const now = performance.now() / 1000;
      if (shoot) {
        renderer.getDrawingBufferSize(buf);
        if (!buf.equals(camSize)) { camSize.copy(buf); cam.setSize(buf.x, buf.y); }
        // Between the camera's frames the scene does not draw: the held frame shows.
        if (!cam.due(now)) { cam.present(); return; }
      }
      renderer.setRenderTarget(hdr);
      volume.draw();
      for (let i = 0; i < LEVELS; i++) draw(downQ[i], mips[i]);
      for (let i = LEVELS - 2; i >= 0; i--) draw(upQ[i], ups[i]);
      renderer.setRenderTarget(null);
      U.seed.value = reduced() ? 0 : (seedN = (seedN + 1) % 64);
      // A probe camera keeps its own frames: Film steps aside.
      const filming = film.on && !shoot;
      if (!filming) film.reset();
      U.grain.value = filming ? 0 : 0.035;
      if (!shoot) {
        const ms = now * 1000, target = film.live ? film.frame(ms) : null;
        renderer.setRenderTarget(target);
        pipe.render();
        if (target) film.render(ms);
        return;
      }
      renderer.setRenderTarget(cam.input);
      pipe.render();
      renderer.setRenderTarget(null);
      cam.render(now, reduced());
    },
    setSize() {
      renderer.getDrawingBufferSize(size);
      const W = Math.max(1, size.x), H = Math.max(1, size.y);
      hdr.setSize(W, H);
      U.asp.value = W / H;
      let lw = W, lh = H;
      for (let i = 0; i < LEVELS; i++) {
        downTexel[i].value.set(1 / lw, 1 / lh);
        lw = Math.max(1, lw >> 1); lh = Math.max(1, lh >> 1);
        mips[i].setSize(lw, lh);
        if (i < LEVELS - 1) ups[i].setSize(lw, lh);
        if (i > 0) upTexel[i - 1].value.set(1 / lw, 1 / lh);
      }
    },
    async compile() {
      renderer.setRenderTarget(hdr);
      await renderer.compileAsync(scene, camera);
      renderer.setRenderTarget(null);
    },
  };
}
