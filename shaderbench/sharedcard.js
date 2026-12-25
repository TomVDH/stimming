// @ts-check
// The card that draws every module of bench.js, as the frame sees it.
// One WebGL2 canvas and one clock serve them all.

/**
 * @param {object} o
 * @param {WebGL2RenderingContext} o.gl The page's context.
 * @param {HTMLElement} o.view The picture's box.
 * @param {any} o.bench bench(gl) from bench.js.
 * @param {(id: string, v: Record<string, any>) => Record<string, any>} o.post The post chain's values for one side.
 * @param {number[]} o.src The light on the picture, 0 to 1; a drag moves it.
 * @param {() => void} o.onDraw Runs after a frame: a wired card's roots have moved.
 */
export function sharedCard({ gl, view, bench, post, src, onDraw }) {
  let shown = false, playing = false, raf = 0, last = 0, t = 0;
  /** @type {{ v: Record<string, any>, left: Record<string, any> | null, split: number, id: string } | null} */
  let now = null;
  function draw() {
    if (!now) return;
    const cv = /** @type {HTMLCanvasElement} */ (gl.canvas), { v, left, split, id } = now;
    // The stack and the checks size this canvas too, so each frame checks it.
    const dpr = Math.min(devicePixelRatio || 1, 2);
    const w = Math.max(1, Math.round(view.clientWidth * dpr)), h = Math.max(1, Math.round(view.clientHeight * dpr));
    if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; }
    if (left) bench.draw(id, left, w, h, t, post(id, left), src);
    bench.draw(id, v, w, h, t, post(id, v), src, left ? Math.round(split * w) : 0);
    onDraw();
  }
  bench.redraw = () => { if (shown) draw(); };
  /** @param {number} at */
  function frame(at) {
    raf = 0;
    if (!shown || !playing || document.hidden) return;
    t += Math.min(0.05, (at - last) / 1000);
    last = at;
    draw();
    raf = requestAnimationFrame(frame);
  }
  const stop = () => { if (raf) cancelAnimationFrame(raf); raf = 0; };
  return {
    splits: ['values'],
    /** @param {Record<string, any>} v @param {any} left @param {number} split @param {string} id */
    set(v, left, split, id) { now = { v, left, split, id }; if (shown) draw(); },
    /** @param {boolean} on */
    show(on) { shown = bench.open = on; if (on) draw(); else stop(); },
    /** @param {boolean} on */
    play(on) {
      playing = on;
      stop();
      if (on && shown) { last = performance.now(); raf = requestAnimationFrame(frame); }
    },
    gust() { bench.gust(); },
    /** Clears the canvas under a card that has its own. */
    blank() { gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.clearColor(0.02, 0.02, 0.03, 1); gl.clear(gl.COLOR_BUFFER_BIT); },
  };
}
