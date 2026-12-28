// The Shader bench's Far lights card: a town at night, seen over dark roofs, on either backend.
// The streets run away from the eye, from 300 m to 12 km. Play runs the clock.
import { dragOn } from './drag.js';
import { LAMP_COLOURS } from '../shared/farlights-fx.js';

const R = 'https://cdn.jsdelivr.net/npm/three@0.186.1/', RAD = Math.PI / 180;

/** One town for every visit: street lamps in rows, houses on a slope, a dock and two beacons. */
export function town() {
  let s = 11;
  const r = () => (s = (s * 16807) % 2147483647) / 2147483647, spots = [], colours = [], powers = [], pulses = [];
  const add = (x, y, z, kind, power) => { spots.push(x, y, z); colours.push(...LAMP_COLOURS[kind]); powers.push(power * 4 ** (r() - 0.5)); pulses.push(+(kind === 'beacon')); };
  for (let row = 0; row < 26; row++) {
    const z = -300 * 1.13 ** row, kind = r() < 0.4 ? 'sodium' : 'led', step = 34 + r() * 14, wide = Math.min(-z * 0.75, 2600);
    for (let x = -wide + r() * step; x < wide; x += step * (1 + row * 0.06)) add(x + r() * 6, 8, z + (r() - 0.5) * 60, kind, 0.7 + r() * 0.6);
  }
  for (let i = 0; i < 700; i++) { const up = r() ** 1.7; add((r() - 0.5) * 11000, 12 + up * 520, -8200 - up * 2600 - r() * 500, r() < 0.6 ? 'house' : 'led', 0.6 + r() * 1.4); }
  for (let i = 0; i < 9; i++) add(900 + i * 95, 30, -2700 - r() * 60, 'flood', 8);
  add(-1180, 210, -3400, 'beacon', 2); add(-760, 160, -3650, 'beacon', 2);
  return { spots, colours, powers, pulses };
}

/** @param {HTMLCanvasElement} canvas @param {import('./frame.js').CardCtx} ctx */
export async function make(canvas, ctx) {
  const [THREE, TSL, { makeFarLights }] = await Promise.all([import(R + 'build/three.webgpu.min.js'), import(R + 'build/three.tsl.min.js'), import('../shared/farlights-tsl.js')]);
  const renderer = new THREE.WebGPURenderer({ canvas, antialias: true, forceWebGL: ctx.backend === 'webgl2' });
  await renderer.init();
  if (ctx.backend === 'webgpu' && !renderer.backend.isWebGPUBackend) { renderer.dispose(); return null; }
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  const { Fn, mix, normalize, positionWorld, cameraPosition, smoothstep, vec3, vec4, float, length } = TSL;
  const cam = new THREE.PerspectiveCamera(14, 1, 1, 30000), T = town();
  cam.position.set(0, 46, 0);
  const far = makeFarLights(THREE, TSL, { ...T, gain: 5, poolGain: 0.02, through: p => length(p.sub(cameraPosition)).div(-9000).exp() });
  // The sky, the slope and the roofs stay dark, so the lamps are the picture.
  const back = new THREE.MeshBasicNodeMaterial({ side: THREE.BackSide, depthWrite: false });
  back.colorNode = Fn(() => {
    const d = normalize(positionWorld.sub(cameraPosition)).toVar(), hill = float(0.034).add(d.x.mul(19).sin().mul(0.006)).add(d.x.mul(47).add(1).sin().mul(0.003));
    const sky = mix(vec3(0.030, 0.020, 0.016), vec3(0.004, 0.006, 0.014), smoothstep(0, 0.22, d.y));
    return vec4(mix(vec3(0.003, 0.0035, 0.005), sky, smoothstep(-0.0006, 0.0006, d.y.sub(hill))), 1);
  })();
  const ball = new THREE.Mesh(new THREE.SphereGeometry(20000, 32, 16), back);
  ball.frustumCulled = false; ball.renderOrder = -1;
  far.scene.add(ball);

  let v = { yaw: 0, zoom: 1, up: 1 }, shown = false, playing = false, seconds = 3, raf = 0, last = 0;
  const draw = () => {
    cam.fov = 14 / v.zoom;
    cam.updateProjectionMatrix();
    cam.lookAt(Math.sin(v.yaw * RAD) * 100, 46.6, -Math.cos(v.yaw * RAD) * 100);
    far.set({ ...v, time: seconds });
    renderer.render(far.scene, cam);
  };
  const run = now => {
    raf = 0;
    if (!shown || !playing || document.hidden) return;
    seconds += Math.min(0.05, (now - last) / 1000); last = now;
    draw();
    raf = requestAnimationFrame(run);
  };
  const kick = () => { if (!raf && shown && playing) { last = performance.now(); raf = requestAnimationFrame(run); } };
  dragOn(canvas, dx => { const yaw = Math.max(-20, Math.min(20, v.yaw - dx * 0.03 / v.zoom)); v.yaw = yaw; ctx.view({ yaw }); if (shown) draw(); });
  document.addEventListener('visibilitychange', kick);
  return {
    backend: renderer.backend.isWebGPUBackend ? 'webgpu' : 'webgl2',
    size(w, h) { renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2)); renderer.setSize(w, h, false); cam.aspect = w / h; if (shown) draw(); },
    set(next) { v = { ...v, ...next }; if (shown) draw(); },
    show(on) { shown = on; if (on) { draw(); kick(); } else { cancelAnimationFrame(raf); raf = 0; } },
    play(on) { playing = on; kick(); },
    /** Moves the clock n steps on, then draws one still. */
    warm(n) { seconds += n / 60; if (shown) draw(); },
    dispose() { cancelAnimationFrame(raf); document.removeEventListener('visibilitychange', kick); far.dispose(); ball.geometry.dispose(); back.dispose(); renderer.dispose(); },
  };
}
