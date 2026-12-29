// The Shader bench's Fog card, Whiteout and Dépanneur on WebGPU: makeRushFog() from shared/fogvolume-tsl.ts on three 0.186.1.
// The page maps three 0.186.1 in a scope, apart from the bench's three 0.170.
// WebGPU first; the WebGL2 backend takes over where WebGPU fails.
// The call picks the scene. Whiteout is rushbench.js's field, light and lens, so the two backends can be compared.
// Dépanneur is a street at night: lamps, houses and one lit window.
// It draws on change, and streams only while the card is open and Play is pressed.
import { makeRushFog, rushPhase } from '../shared/fogvolume-tsl.js';
import { startRenderer } from '../shared/backend.js';

const R = 'https://cdn.jsdelivr.net/npm/three@0.186.1/';
// The page rewrites its query later, so ?gl and ?gpu are read at load.
const SEARCH = location.search;
// Half the lens's angle in radians, rushbench.js.
const LENS = 0.52;

/**
 * Builds the card on the frame's canvas.
 * @param {HTMLCanvasElement} host
 * @param {{ random(): number }} ctx
 */
export async function make(host, ctx) {
  const [G, T] = await Promise.all([import(R + 'build/three.webgpu.min.js'), import(R + 'build/three.tsl.min.js')]);
  const { Fn, clamp, dot, exp, float, max, min, mix, normalWorld, normalize, pass, positionWorld, positionWorldDirection, screenUV, smoothstep, sqrt, step, uniform, vec3, vec4 } = T;
  const { renderer, backend } = await startRenderer(G.WebGPURenderer, { antialias: false, search: SEARCH, canvas: host });
  renderer.toneMapping = G.ACESFilmicToneMapping;
  // A failed WebGPU start swaps the canvas.
  const canvas = renderer.domElement;
  const uLight = uniform(1), uLamp = uniform(1), uCut = uniform(0);
  const c3 = a => vec3(a[0], a[1], a[2]);
  const lit = node => { const m = new G.MeshBasicNodeMaterial(); m.colorNode = node; return m; };

  // Whiteout: rushbench.js's field, number for number.
  function field() {
    const amb = c3([0.017, 0.023, 0.034]).mul(uLight), top = c3([0.006, 0.009, 0.015]), low = c3([0.02, 0.027, 0.04]), lamp = c3([1, 0.62, 0.3]).mul(uLamp), at = vec3(1.5, 2.6, -6);
    const scene = new G.Scene();
    scene.backgroundNode = Fn(() => mix(low, top, smoothstep(-0.3, 0.6, normalize(positionWorldDirection).y)).mul(uLight))();
    const ground = new G.Mesh(new G.PlaneGeometry(1600, 1600).rotateX(-Math.PI / 2), lit(Fn(() => {
      const dl = at.sub(positionWorld).toVar();
      return vec3(0.85, 0.88, 0.92).mul(amb.mul(1.6).add(lamp.mul(max(normalize(dl).y, 0)).div(dot(dl, dl).add(0.06))));
    })()));
    const poles = new G.InstancedMesh(new G.CylinderGeometry(0.05, 0.05, 2, 12, 1, true), lit(amb.mul(0.25).mul(normalWorld.x.mul(0.4).add(1.2))), 24), m = new G.Matrix4();
    for (let i = 0; i < 24; i++) poles.setMatrixAt(i, m.makeTranslation(i % 2 ? -2.5 : 2.5, 1, -4 - (i >> 1) * 5));
    scene.add(ground, poles);
    return {
      scene, pitch: 0.12,
      light(p, d, _t, g, fine) {
        const L = amb.mul(min(g, 1.2).mul(0.55).add(1));
        if (!fine) return L;
        const dl = p.sub(at).toVar();
        // Forward scatter: the lamp glows brighter seen through the fog.
        return L.add(lamp.mul(max(dot(normalize(dl), d), 0).pow(6).mul(1.6).add(0.4)).div(dot(dl, dl).add(0.06)));
      },
    };
  }

  // Dépanneur: two rows of houses, a lamp every 18 m, and one lit window on the left.
  function street() {
    const murk = vec3(0.055, 0.037, 0.034).mul(uLight), sodium = vec3(1, 0.55, 0.24).mul(uLamp).mul(95), pane = vec3(0.86, 1, 0.94).mul(uLamp).mul(40);
    const posts = [[4.6, -8], [-4.6, -20], [4.6, -32], [-4.6, -44], [4.6, -56]], win = [-9, -14], wx = -6.2;
    // Light on p from the lamps and the window; take turns a light's way into its share.
    const fall = (p, take, near) => {
      let sum = vec3(0);
      for (const [x, z] of posts) {
        const v = p.sub(vec3(x, 6.1, z)).toVar(), r = sqrt(max(dot(v, v), 1e-3)).toVar(), way = v.div(r);
        const ends = float(1).sub(r.mul(r).mul(r).mul(r).div(22 ** 4)).max(0);
        sum = sum.add(sodium.mul(take(way, 0.55)).mul(smoothstep(0.3, 0.9, way.y.negate())).mul(ends.mul(ends)).mul(exp(r.mul(-0.06))).div(r.mul(r).add(0.15)));
      }
      if (!near) return sum;
      const v = p.sub(vec3(wx, 1.6, clamp(p.z, win[1], win[0]))).toVar(), r = sqrt(max(dot(v, v), 1e-3)).toVar(), way = v.div(r);
      return sum.add(pane.mul(take(way, 0.3)).mul(max(way.x, 0)).mul(exp(r.mul(-0.22))).div(r.mul(r).add(2.5)));
    };
    const skin = (r, g, b) => lit(Fn(() => {
      const n = normalWorld;
      return vec3(r, g, b).mul(murk.mul(n.y.mul(0.5).add(1.4)).add(fall(positionWorld, way => max(dot(n, way).negate(), 0).mul(1 / Math.PI), true)));
    })());
    const scene = new G.Scene(), box = new G.BoxGeometry(1, 1, 1);
    scene.backgroundNode = murk.mul(0.6);
    const put = (mat, x, y, z, w, h, l) => { const b = new G.Mesh(box, mat); b.position.set(x, y, z); b.scale.set(w, h, l); scene.add(b); };
    const snow = skin(0.82, 0.86, 0.9), brick = skin(0.3, 0.13, 0.1), iron = skin(0.06, 0.06, 0.07), bank = skin(0.78, 0.82, 0.88);
    put(snow, 0, -0.5, -60, 60, 1, 180);
    for (const s of [-1, 1]) {
      for (let k = 0; k < 9; k++) put(brick, s * 11.3, 3.5 + (k * 7 % 3) * 0.6, 2 - k * 11, 10, 8 + (k * 7 % 3) * 1.2, 10.6);
      for (let k = 0; k < 14; k++) put(bank, s * 3.9, 0.15, 3 - k * 6.5, 1.1, 0.5 + (k * 5 % 4) * 0.12, 4.6);
    }
    for (const [x, z] of posts) { put(iron, x * 1.06, 3.1, z, 0.12, 6.2, 0.12); put(lit(sodium.mul(0.06)), x, 6.15, z, 0.5, 0.06, 0.2); }
    put(lit(pane.mul(0.045)), wx - 0.06, 1.6, (win[0] + win[1]) / 2, 0.06, 2.2, win[0] - win[1]);
    return { scene, pitch: 0, light: (p, d, _t, g, fine) => murk.mul(min(g, 1.2).mul(0.55).add(1)).add(fall(p, (way, lobe) => rushPhase(T, dot(way, d).negate(), lobe), fine)) };
  }

  /** @type {Record<string, any>} */
  const worlds = {};
  let w0 = 16, h0 = 9;
  function world(call) {
    const kind = call === 'depanneur' ? 'depanneur' : 'whiteout';
    if (!worlds[kind]) {
      const host = kind === 'depanneur' ? street() : field(), camera = new G.PerspectiveCamera(LENS * 360 / Math.PI, w0 / h0, 0.05, 900);
      camera.position.set(0, 1.7, 0);
      // The renderer rebuilds the projection when this differs, and drops the shift.
      camera.coordinateSystem = renderer.coordinateSystem;
      const fog = makeRushFog(T, G, renderer, host.scene, camera, { light: host.light });
      const sharp = pass(host.scene, camera), pipe = new G.RenderPipeline(renderer, vec4(0));
      pipe.outputNode = Fn(() => vec4(mix(fog.over(sharp).rgb, sharp.rgb, step(screenUV.x, uCut)), 1))();
      worlds[kind] = { ...host, camera, fog, pipe };
    }
    const w = worlds[kind], P = w.camera;
    P.aspect = w0 / h0;
    P.updateProjectionMatrix();
    // The lens shifts down and does not turn, as in rushbench.js.
    P.projectionMatrix.elements[9] = -w.pitch * P.projectionMatrix.elements[5];
    P.projectionMatrixInverse.copy(P.projectionMatrix).invert();
    P.updateMatrixWorld();
    return w;
  }

  let shown = false, playing = false, raf = 0, last = 0, cut = 0;
  // travel is metres the air has moved; front is the gust front, metres downwind.
  let front = -1e4, nextGust = 4;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  /** @type {Record<string, any>} */
  let vals = { call: 'whiteout', wind: 12, angle: 166, light: 1, lamp: 0.6, expo: 3, gustAmp: 1 };

  function draw(dt = 0) {
    const w = world(vals.call), a = vals.angle * Math.PI / 180, { fog } = w;
    uLight.value = vals.light; uLamp.value = vals.lamp; uCut.value = cut;
    renderer.toneMappingExposure = vals.expo;
    fog.set(vals);
    fog.flow(Math.cos(a), Math.sin(a));
    fog.move(vals.wind * dt);
    // A gust front: it rises behind the front and fades over 50 m.
    fog.gusts(u => { const x = front - u, k = Math.min(Math.max(x / 6, 0), 1); return vals.gustAmp * k * k * (3 - 2 * k) * Math.exp(-Math.max(x, 0) / 50); });
    // A still frame takes a few marches, so its grain settles.
    if (!dt) { fog.reset(); for (let k = 0; k < 12; k++) fog.render(1 / 60); } else fog.render(dt);
    w.pipe.render();
  }
  function frame(now) {
    raf = 0;
    if (!shown || !playing || document.hidden) return;
    const dt = last ? Math.min((now - last) / 1000, 0.1) : 0;
    last = now;
    front += vals.wind * dt;
    nextGust -= dt;
    if (nextGust <= 0) { gust(); nextGust = 10 + ctx.random() * 6; }
    draw(dt || 1e-3);
    raf = requestAnimationFrame(frame);
  }
  function tick() {
    if (!raf && shown && playing && !document.hidden) { last = 0; raf = requestAnimationFrame(frame); }
  }
  const halt = () => { if (raf) { cancelAnimationFrame(raf); raf = 0; last = 0; } };
  // A new front starts 60 m upwind of the eye.
  function gust() { front = -60; }
  return {
    canvas,
    /** 'webgpu' or 'webgl2'. */
    backend,
    reduced,
    splits: ['off'],
    /** Sizes the canvas to w x h CSS pixels and draws one frame. The march stays under 0.35 MP. */
    size(w, h) {
      w0 = w; h0 = h;
      renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 1.5, Math.sqrt(1.4e6 / Math.max(w * h, 1))));
      renderer.setSize(w, h, false);
      if (shown) draw();
    },
    /**
     * Sets the card's values.
     * @param {Record<string, any>} v Module roots, the call and the scene knobs.
     * @param {null | 'off'} left 'off' draws the clean frame left of the split.
     * @param {number} split
     */
    set(v, left, split) {
      vals = { ...vals, ...v }; cut = left === 'off' ? split : 0;
      if (shown && !playing) draw();
    },
    /** Shows or hides the card; the loop only runs while it is open. */
    show(on) {
      const was = shown;
      shown = on;
      if (on && !was) draw();
      if (on) tick(); else halt();
    },
    /** Starts or stops the stream. */
    play(on) { playing = on; if (on) tick(); else halt(); },
    /** Sends a gust front across. */
    gust() { gust(); if (shown && !playing) draw(); },
    dispose() {
      halt();
      for (const w of Object.values(worlds)) { w.pipe.dispose(); w.fog.dispose(); }
      renderer.dispose();
    },
  };
}
