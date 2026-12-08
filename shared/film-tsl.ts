// @ts-nocheck: the pinned TSL types are 0.170; the runtime is 0.186.1.
// Film on WebGPURenderer, in TSL. The values and the maths live in film.ts.
// The toy passes the three/tsl and three/webgpu namespaces; this file imports none.
//
// Use:
//   const film = makeFilm(TSL, GPU, renderer, { camera, depth: scenePass.getTextureNode('depth') });
//   film.set(filmLook({ shutter: 0.4 }));
//   if (filmDue(now, last, film.look.fps)) {
//     renderer.setRenderTarget(film.frame()); // draw the finished frame, in display colour
//     pipe.render();
//     film.render(now);
//   }
// The depth node must come from the pass that draws into frame().
// Each pixel's place a frame ago comes from the depth and the last camera.
// The blur runs along that move; the last frame blends back.
import { FILM, FILM_TAPS, filmLook, filmStale, type FilmLook } from './film.js';

export type Film = {
  /** The look now set. */
  readonly look: FilmLook;
  /** The blended frame, as a texture node: sample it in a pipeline of your own. */
  shown: unknown;
  set(look: FilmLook): void;
  /** Sizes the buffers to the drawing buffer and returns the target to draw the frame into. */
  frame(): unknown;
  /** Blurs and blends the frame in frame(); now is in ms. show false keeps it off the screen. */
  render(now: number, show?: boolean): void;
  /** Drops the last frame: the next one has no blend and no blur. */
  reset(): void;
  dispose(): void;
};

type Options = {
  camera: { matrixWorld; matrixWorldInverse; projectionMatrix; projectionMatrixInverse };
  /** The scene pass's depth texture node. */
  depth: { sample(uv: unknown): { r: unknown } };
  /** A render target to share, so two Films read one frame. */
  input?: unknown;
  /** A look on the colour in the show pass only, such as grain or halation; it never feeds back. */
  grade?: (rgb: unknown) => unknown;
};

export function makeFilm(T, G, renderer, opts: Options): Film {
  const { Fn, uniform, texture, uv, vec2, vec3, vec4, fract, dot, mix, getViewPosition, getScreenPosition, screenCoordinate } = T;
  const { camera } = opts;
  const rt = () => new G.RenderTarget(1, 1, { depthBuffer: false, type: G.HalfFloatType });
  const input = opts.input ?? rt();
  const hist = [rt(), rt()];
  const buf = new G.Vector2();
  let look = filmLook(FILM), k = 0, on = false, at = 0;
  const src = texture(input.texture), prev = texture(hist[1].texture), shown = texture(hist[0].texture);
  const projInv = uniform(new G.Matrix4()), camWorld = uniform(new G.Matrix4()), prevView = uniform(new G.Matrix4()), prevProj = uniform(new G.Matrix4());
  const blend = uniform(0), shutter = uniform(0);
  const node = Fn(() => {
    const u = uv();
    const vp = getViewPosition(u, opts.depth.sample(u).r, projInv);
    const was = getScreenPosition(prevView.mul(camWorld.mul(vec4(vp, 1))).xyz, prevProj);
    const move = u.sub(was).mul(shutter);
    // Interleaved gradient noise offsets each pixel's taps, so no ghost copies show.
    const j = fract(dot(screenCoordinate.xy, vec2(0.06711056, 0.00583715)).mul(52.9829189));
    let sum = vec3(0);
    for (let i = 0; i < FILM_TAPS; i++) sum = sum.add(src.sample(u.sub(move.mul(j.add(i).div(FILM_TAPS)))).rgb);
    return vec4(mix(sum.div(FILM_TAPS), prev.sample(u).rgb, blend), 1);
  })();
  const pipe = new G.RenderPipeline(renderer, node);
  pipe.outputColorTransform = false;
  const rgb = shown.sample(uv()).rgb;
  const out = new G.RenderPipeline(renderer, vec4(opts.grade ? opts.grade(rgb) : rgb, 1));
  out.outputColorTransform = false;
  const keepCamera = () => { prevView.value.copy(camera.matrixWorldInverse); prevProj.value.copy(camera.projectionMatrix); };

  return {
    get look() { return look; },
    shown,
    set(next) { look = next; },
    frame() {
      renderer.getDrawingBufferSize(buf);
      if (input.width !== buf.x || input.height !== buf.y) { input.setSize(buf.x, buf.y); on = false; }
      for (const t of hist) if (t.width !== buf.x || t.height !== buf.y) { t.setSize(buf.x, buf.y); on = false; }
      return input;
    },
    render(now, show = true) {
      if (filmStale(now, at)) on = false;
      at = now;
      // The first frame has no last frame: no blend, no blur.
      if (!on) keepCamera();
      blend.value = on ? look.blend : 0;
      shutter.value = look.shutter;
      projInv.value.copy(camera.projectionMatrixInverse);
      camWorld.value.copy(camera.matrixWorld);
      prev.value = hist[k ^ 1].texture;
      renderer.setRenderTarget(hist[k]);
      pipe.render();
      shown.value = hist[k].texture;
      renderer.setRenderTarget(null);
      if (show) out.render();
      k ^= 1;
      on = true;
      keepCamera();
    },
    reset() { on = false; at = 0; },
    dispose() {
      pipe.dispose?.(); out.dispose?.();
      for (const t of hist) t.dispose();
      if (!opts.input) input.dispose();
    },
  };
}
