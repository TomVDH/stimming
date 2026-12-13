// FX lab's Film finish card: makeFinish() from shared/film-tsl.js on its own WebGPU canvas.
// The page maps three 0.186.1 in a scope, apart from the bench's three 0.170.
// A night frame drawn in one pass: a hot light, a row of lamps, edge bars, a grey step chart.
// Left of the cut shows the frame clean; right of it shows the finish.
// It draws on change; Play only moves the grain.
import { makeFinish } from '../shared/film-tsl.js';

const R = 'https://cdn.jsdelivr.net/npm/three@0.186.1/';
// The lamps sit in a row low in the frame, at these x places.
const LAMPS = [0.14, 0.26, 0.38, 0.5, 0.62, 0.74, 0.86];

/**
 * Builds the Film finish card on a new canvas, placed after the bench canvas.
 * Resolves to null when the browser has no WebGPU.
 * @param {HTMLElement} after
 */
export async function finishBench(after) {
  if (!('gpu' in navigator)) return null;
  const [THREE, TSL] = await Promise.all([import(R + 'build/three.webgpu.min.js'), import(R + 'build/three.tsl.min.js')]);
  const renderer = new THREE.WebGPURenderer();
  await renderer.init();
  if (!renderer.backend.isWebGPUBackend) { renderer.dispose(); return null; }
  const canvas = renderer.domElement;
  // The page's canvas rule sets display, so hidden alone does not hide it.
  canvas.style.display = 'none';
  after.after(canvas);

  const { Fn, uniform, uv, vec2, vec3, vec4, float, exp, length, max, mix, step, smoothstep, abs, pow, floor, clamp, screenUV, screenSize } = TSL;
  const fin = makeFinish(TSL, THREE, renderer);
  const at = uniform(new THREE.Vector2(0.7, 0.36)), lightK = uniform(1), cut = uniform(0);
  // The hot light is warm; the lamps are a cooler white.
  const WARM = [1, 0.8, 0.55], LAMP = vec3(0.85, 0.92, 1);
  const asp = screenSize.x.div(screenSize.y);
  // A light: a hard core 4 times over white, and a soft glow round it.
  const disc = (q, c, r) => {
    const d = length(q.sub(c).mul(vec2(asp, 1)));
    return smoothstep(r, r * 0.6, d).mul(4).add(exp(d.div(-r * 3)).mul(0.8));
  };
  // The glow alone, wider: it stands in for a bloom chain's light for the halation.
  const halo = (q, c, r) => exp(length(q.sub(c).mul(vec2(asp, 1))).div(-r * 5)).mul(2);
  // The frame in linear light at screen UV q.
  const frame = q => {
    let c = mix(vec3(0.004, 0.006, 0.014), vec3(0.03, 0.035, 0.05), q.y);
    // Thin white bars near each edge show the colour split, which grows outward.
    const bar = x => step(abs(q.x.sub(x)), 0.003).mul(step(0.15, q.y)).mul(step(q.y, 0.8));
    c = c.add(bar(0.06).add(bar(0.94)));
    // Eight grey steps along the bottom, black to near white.
    const g = floor(q.x.mul(8)).div(7);
    c = mix(c, vec3(g.mul(g).mul(0.9)), step(0.88, q.y).mul(step(q.y, 0.96)));
    let lamps = float(0);
    for (const x of LAMPS) lamps = lamps.add(disc(q, vec2(x, 0.72), 0.004).mul(0.5));
    return c.add(LAMP.mul(lamps)).add(vec3(...WARM).mul(disc(q, at, 0.012).mul(lightK)));
  };
  const bright = q => {
    let b = halo(q, at, 0.012).mul(lightK);
    for (const x of LAMPS) b = b.add(halo(q, vec2(x, 0.72), 0.004).mul(0.5));
    return b;
  };
  // Display colour; values over 1 stay, so the roll-off has highlights to work on.
  const show = c => vec4(pow(max(c, 0), vec3(1 / 2.2)), 1);
  // The finish samples at uv(); the frame is drawn in screen UV.
  // Where the two run opposite ways in y, the sample offset flips with them.
  const out = Fn(() => {
    const fy = float(1).sub(step(0.001, abs(uv().y.sub(screenUV.y))).mul(2));
    const f = fin.node(p => show(frame(screenUV.add(p.sub(uv()).mul(vec2(1, fy))))), bright(screenUV));
    return mix(f, clamp(show(frame(screenUV)), 0, 1), step(screenUV.x, cut));
  })();
  const pipe = new THREE.RenderPipeline(renderer, out);
  pipe.outputColorTransform = false;

  let shown = false, playing = false, raf = 0, last = 0, clock = 0;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const draw = () => { fin.prepare(clock); pipe.render(); };
  const run = now => {
    raf = 0;
    if (!shown || !playing || document.hidden) { last = 0; return; }
    clock += last ? Math.min(now - last, 100) : 0;
    last = now;
    draw();
    raf = requestAnimationFrame(run);
  };
  const kick = () => { if (!raf && shown && playing && !document.hidden) { last = 0; raf = requestAnimationFrame(run); } };
  return {
    canvas,
    /** Sizes the canvas to w x h CSS pixels and draws one frame. */
    size(w, h) {
      renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 1.5));
      renderer.setSize(w, h, false);
      if (shown) draw();
    },
    /**
     * Sets the knobs: the five amounts (1 is Star Chart's look), the light and the cut.
     * @param {{ grain: number, split: number, hal: number, dirt: number, roll: number, lx: number, ly: number, light: number, cut: number }} v
     */
    set(v) {
      for (const k of ['grain', 'split', 'hal', 'dirt', 'roll']) fin[k].value = v[k];
      at.value.set(v.lx, v.ly);
      lightK.value = v.light;
      cut.value = v.cut;
      // The dirt catches the hot light, in its own colour.
      fin.sunAt.value.set(v.lx, v.ly);
      fin.sunK.value = v.light;
      fin.sunCol.value.set(...WARM);
      if (shown) draw();
    },
    /** Shows or hides the card; the loop only runs while it is open. */
    show(on) { shown = on; canvas.style.display = on ? '' : 'none'; if (on) draw(); kick(); },
    /** Starts or stops the grain. */
    play(on) { playing = on; if (!on && raf) { cancelAnimationFrame(raf); raf = 0; } kick(); },
    get playing() { return playing; },
    reduced,
  };
}
