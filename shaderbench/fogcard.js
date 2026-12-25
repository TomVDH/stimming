// @ts-check
// The Shader bench's Fog card: the bench for each backend and scene.
// WebGPU is rushgpubench.js. On WebGL2 the sea and the rushing scenes share one context.
import { make as sea } from './fogbench.js';
import { make as rush } from './rushbench.js';

/**
 * @param {HTMLCanvasElement} canvas
 * @param {import('./frame.js').CardCtx} ctx
 * @returns {Promise<any>}
 */
export async function make(canvas, ctx) {
  if (ctx.backend !== 'webgl2') return (await import('./rushgpubench.js')).make(canvas, ctx);
  const both = { sea: sea(canvas), rush: rush(canvas, ctx) };
  if (!both.sea || !both.rush) return null;
  let at = both.rush, shown = false, playing = false, w = 0, h = 0;
  return {
    /** @param {number} x @param {number} y */
    size(x, y) { w = x; h = y; at.size(w, h); },
    /** @param {Record<string, any>} v */
    set(v) {
      const to = v.call === 'sea' ? both.sea : both.rush;
      if (to !== at) {
        at.show(false);
        at = to;
        at.set(v);
        at.size(w, h);
        at.play(playing);
        at.show(shown);
      } else at.set(v);
    },
    /** @param {boolean} on */
    show(on) { shown = on; at.show(on); },
    /** @param {boolean} on */
    play(on) { playing = on; at.play(on); },
    gust() { if (at === both.rush) both.rush.gust(); },
  };
}
