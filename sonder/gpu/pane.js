// @ts-check
// Sonder on WebGPU: the camera's wet pane, the TSL twin of wetPanePass() in ../wetpane.js.
// The drops are shared/wetglass-sim.js; shared/wetglass-tsl.js draws them.
// The live values PANE are the WebGL file's, so the Dev rows drive both.
import { createWetGlassSim } from '../../shared/wetglass-sim.js';
import { makeWetGlassTSL } from '../../shared/wetglass-tsl.js';
import { PANE, WET_PANE } from '../wetpane.js';

export { WET_PANE };

/**
 * @param {any} THREE The three/webgpu namespace.
 * @param {any} TSL The three/tsl namespace.
 * @param {any} renderer
 * @param {any} [sim] A fresh sim; the lab passes its own to seed the drops.
 * @returns {{ node: (linear: any) => any, step: (dt: number, w: { rain: number, wind: number, fog: number }, still?: boolean) => void, dispose: () => void }}
 *   node: the linear stage for post.insert(). step: once a frame, before post.render().
 */
export function makePane(THREE, TSL, renderer, sim = createWetGlassSim({ haze: [0.02, 0.018, 0.024] })) {
  const pane = makeWetGlassTSL(TSL, THREE, renderer, sim);
  const buffer = new THREE.Vector2();
  let pw = 0, ph = 0, grown = 0;
  function sized(drive) {
    renderer.getDrawingBufferSize(buffer);
    const W = buffer.x, H = buffer.y;
    if (W === pw && H === ph && grown === PANE.grow) return;
    pw = W; ph = H; grown = PANE.grow;
    const dpr = H / (renderer.domElement.clientHeight || H);
    // A larger layout makes the drops smaller on the screen.
    pane.size(W, H, W / dpr * PANE.grow, H / dpr * PANE.grow, 1 / PANE.grow * dpr, drive);
  }
  return {
    node: linear => pane.node(linear),
    // The weather's rates, as wetPanePass() sets them.
    step(dt, w, still = false) {
      const d = { rain: w.rain * PANE.rain * 45, mist: w.rain * PANE.rain * 320, wind: Math.min(1.6, w.wind / 15), reduce: still, fog: PANE.fog * (0.4 + w.fog), side: 1 };
      sized(d);
      pane.advance(dt, d);
      pane.draw(dt);
    },
    dispose: pane.dispose,
  };
}
