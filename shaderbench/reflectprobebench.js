// The Shader bench's Reflection probe card: a chrome ball that mirrors the test room, on either backend.
// Drag the ball: the probe goes with it. Play moves it in a circle.
import { buildRoom } from './lightroom.js';

const R = 'https://cdn.jsdelivr.net/npm/three@0.186.1/';
// The ball's radius, its circle on Play in metres, and the seconds for one turn.
const BALL = 0.7, ROUND = 1.1, TURN = 14;

/** @param {HTMLCanvasElement} canvas @param {import('./frame.js').CardCtx} ctx */
export async function make(canvas, ctx) {
  const [THREE, TSL, { makeReflectionProbe }] = await Promise.all([import(R + 'build/three.webgpu.min.js'), import(R + 'build/three.tsl.min.js'), import('../shared/reflectprobe-tsl.js')]);
  const renderer = new THREE.WebGPURenderer({ canvas, antialias: true, forceWebGL: ctx.backend === 'webgl2' });
  await renderer.init();
  if (ctx.backend === 'webgpu' && !renderer.backend.isWebGPUBackend) { renderer.dispose(); return null; }
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.shadowMap.enabled = true;
  const scene = new THREE.Scene(), st = buildRoom(THREE), cam = new THREE.PerspectiveCamera(46, 16 / 9, 0.1, 100);
  scene.add(st.group);
  scene.background = st.background;
  const old = st.movables[2], home = new THREE.Vector3(0.2, BALL + 0.35, 1.9);
  st.group.remove(old);
  const ball = new THREE.Mesh(new THREE.SphereGeometry(BALL, 96, 48), new THREE.MeshStandardNodeMaterial({ metalness: 1, roughness: 0.04 }));
  ball.position.copy(home);
  ball.castShadow = true;
  scene.add(ball);

  const probe = makeReflectionProbe(TSL, THREE, renderer), sky = new THREE.MeshBasicNodeMaterial({ color: st.background, side: THREE.BackSide, depthWrite: false });
  st.group.traverse(o => { if (o.isMesh || o.isLight) probe.see(o); });
  scene.add(probe.sky(sky));
  probe.dress([ball.material], () => TSL.vec3(st.background.r, st.background.g, st.background.b));
  // The room's walls, as seen from the ball.
  const { x0, x1, z0, z1 } = st.bounds, wall = 0.4;
  const ask = () => { const { x, y, z } = ball.position; probe.ask(ball.position, { lo: [x0 - wall - x, -y, z0 - wall - z], hi: [x1 + wall - x, 5 - y, z1 + wall - z] }); };

  let shown = false, built = false, playing = false, seconds = 0, raf = 0, last = 0, zoom = 1;
  const draw = () => {
    cam.position.set(0.3, 2.1, 2 + 4.6 / zoom);
    cam.lookAt(0, 1.05, 1);
    renderer.render(scene, cam);
  };
  const run = now => {
    raf = 0;
    if (!shown || document.hidden) return;
    if (playing) {
      seconds += Math.min(0.05, (now - last) / 1000);
      const a = seconds / TURN * Math.PI * 2;
      ball.position.set(home.x + Math.sin(a) * ROUND, home.y, home.z - (1 - Math.cos(a)) * ROUND);
      if (!probe.busy) ask();
    }
    last = now;
    // The capture is a part of the frame: first the room, then the ball's picture of it.
    const more = built && probe.step(scene);
    draw();
    if (playing || more) raf = requestAnimationFrame(run);
  };
  const kick = () => { if (!raf && shown) { last = performance.now(); raf = requestAnimationFrame(run); } };
  document.addEventListener('visibilitychange', kick);

  const ray = new THREE.Raycaster(), ndc = new THREE.Vector2(), hit = new THREE.Vector3(), plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0), grab = new THREE.Vector3();
  let held = false;
  const aim = e => { const b = canvas.getBoundingClientRect(); ndc.set((e.clientX - b.left) / b.width * 2 - 1, 1 - (e.clientY - b.top) / b.height * 2); ray.setFromCamera(ndc, cam); };
  canvas.addEventListener('pointerdown', e => {
    aim(e);
    const o = ray.intersectObject(ball)[0];
    if (!o) return;
    held = true;
    plane.constant = -o.point.y;
    grab.subVectors(ball.position, o.point);
    canvas.setPointerCapture(e.pointerId);
    e.stopPropagation();
  });
  canvas.addEventListener('pointermove', e => {
    aim(e);
    if (!held) { canvas.style.cursor = ray.intersectObject(ball).length ? 'grab' : ''; return; }
    if (!ray.ray.intersectPlane(plane, hit)) return;
    ball.position.x = Math.min(x1 - BALL, Math.max(x0 + BALL, hit.x + grab.x));
    ball.position.z = Math.min(z1 - BALL - 2, Math.max(z0 + BALL, hit.z + grab.z));
    ask();
    kick();
    e.stopPropagation();
  });
  for (const n of ['pointerup', 'pointercancel']) canvas.addEventListener(n, () => { held = false; });

  // Shadows and shaders need one frame before the first capture.
  draw();
  ask();
  probe.ready(scene).then(() => { built = true; kick(); });
  return {
    backend: renderer.backend.isWebGPUBackend ? 'webgpu' : 'webgl2',
    size(w, h) { renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2)); renderer.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); if (shown) draw(); },
    set(v) {
      probe.set(v);
      ball.material.roughness = v.rough ?? 0.04;
      zoom = v.zoom ?? 1;
      st.light(v.sun ?? 1, v.lamp ?? 4);
      ask();
      kick();
    },
    show(on) { shown = on; if (on) kick(); else { cancelAnimationFrame(raf); raf = 0; } },
    play(on) { playing = on; kick(); },
    dispose() { cancelAnimationFrame(raf); document.removeEventListener('visibilitychange', kick); probe.dispose(); ball.geometry.dispose(); ball.material.dispose(); sky.dispose(); renderer.dispose(); },
  };
}
