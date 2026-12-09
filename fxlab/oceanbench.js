// FX lab's Ocean card: the exact Flare Stack sea surface, on its own three.js canvas.
// The FFT engine and the surface shader bundle/recipe are shared; the rig-only foam
// fluid, rogue-wave scheduling and flame/bolt lighting stay out (neutral inputs).
// The card draws on change; Play runs the sea, and only while the card is open.
import * as THREE from 'three';
import { createOcean } from '../shared/ocean.js';
import { createSeaSurface } from '../shared/ocean-surface.js';
import { FLARE_CASCADES, flareSeaState } from '../shared/ocean-flare.js';
import { makeFlareSkyUniforms, SKYFN } from '../shared/flare-sky.js';
import { skyAt } from '../shared/sky.js';

// The sky reflection the sea reads: Flare Stack's skyColor() with a still day palette.
function applySky(skyU, weather, fog) {
  const s = skyAt(14); // a clear afternoon, same palette source Flare Stack uses
  const v = (c) => new THREE.Vector3(c[0], c[1], c[2]);
  skyU.uSSun.value.copy(v(s.sun)).normalize();
  skyU.uSZen.value.copy(v(s.zen));
  skyU.uSMid.value.copy(v(s.mid));
  skyU.uSBand.value.copy(v(s.band));
  skyU.uSAnti.value.copy(v(s.anti));
  skyU.uSLit.value.copy(v(s.cloudLit));
  skyU.uSShade.value.copy(v(s.cloudShade));
  skyU.uSHor.value.copy(v(s.band));
  skyU.uSStars.value = 0;
  skyU.uSLight.value = 1;
  skyU.uSCover.value = (0.55 + 0.45 * weather) * (1 - fog);
  skyU.uSFogD.value = 0;
  skyU.uSFogH.value = 200;
  // No rig flames, bolt or blast in the lab.
  skyU.uSFlamePos.value[0].set(0, -1000, 0);
  skyU.uSFlamePos.value[1].set(0, -1000, 0);
  skyU.uSFlameCol.value[0].set(0, 0, 0);
  skyU.uSFlameCol.value[1].set(0, 0, 0);
  skyU.uSBoltPos.value.set(0, -1000, 0);
  skyU.uSBoltCol.value.set(0, 0, 0);
  skyU.uSHazeCol.value.set(0, 0, 0);
}

// The sea colours Flare Stack derives from the hour: deep water, key, foam tint.
function applySeaLook(u, skyU) {
  // A north-sea day look (matches Flare Stack's blue/green water family).
  u.uZen.value.set(0.16, 0.32, 0.50);
  u.uMid.value.copy(skyU.uSMid.value).multiplyScalar(0.7);
  u.uBand.value.copy(skyU.uSBand.value);
  u.uDeep.value.set(0.010, 0.055, 0.075);
  u.uKeyDir.value.copy(skyU.uSSun.value);
  u.uKey.value.set(0.9, 0.82, 0.72).multiplyScalar(4.5);
  u.uFoamCol.value.set(0.82, 0.86, 0.88);
  u.uFogFar.value = 15000;
}

export function oceanBench(after) {
  const canvas = document.createElement('canvas');
  canvas.id = 'oceanCanvas';
  canvas.tabIndex = 0;
  canvas.setAttribute('aria-label', 'Ocean');
  after.after(canvas);

  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x7a93ad);

  const camera = new THREE.PerspectiveCamera(42, 1, 1, 12000);
  camera.position.set(0, 26, 95);
  camera.lookAt(0, 0, -180);

  const skyU = makeFlareSkyUniforms();
  // fluidL=1 makes the rig-foam square tiny and off-view; the lab has no foam fluid.
  const surface = createSeaSurface(skyU, SKYFN, [FLARE_CASCADES[0].size, FLARE_CASCADES[1].size, FLARE_CASCADES[2].size], 1);
  const mesh = surface.mesh;
  const u = surface.uniforms;
  scene.add(mesh);

  // A 1x1 empty fluid texture: the rig foam fluid has no place in the lab.
  const empty = new THREE.DataTexture(new Uint8Array([0, 0, 0, 0]), 1, 1, THREE.RGBAFormat);
  empty.needsUpdate = true;
  u.uFluid.value = empty;

  const ocean = createOcean(THREE, renderer, { cascades: FLARE_CASCADES });

  // Default: a fresh breeze, the same recipe Flare Stack uses.
  let weatherK = 0.35, foamGain = 1, speed = 1, dirty = true;
  let t = 0, last = 0, raf = 0, running = false, on = false;
  const clock = new THREE.Clock();

  function applyState() {
    const s = flareSeaState(weatherK, { foam: foamGain });
    for (let i = 0; i < FLARE_CASCADES.length; i++) ocean.fill(i, s.systems);
    u.uC0.value = ocean.out(0);
    u.uC1.value = ocean.out(1);
    u.uC2.value = ocean.out(2);
    u.uFoamMap.value = ocean.foam();
    u.uChopK.value = s.chopK;
    u.uHero.value = s.hero;
    u.uFft.value = s.fft;
    u.uHs.value = s.hs;
    u.uBreak.value = s.break;
    u.uFoam.value = s.foam;
    u.uRed.value = s.red;
    u.uRogue.value.set(0, 0, 1, 0); // no rogue wave in the lab
    applySky(skyU, weatherK, 0);
    applySeaLook(u, skyU);
    skyU.uSCover.value = s.cover;
    // One still transform gives the card a shaped surface.
    ocean.run(0, 1 / 60, s.chop, s.foamLife);
    u.uChop.value = s.chop;
  }

  function place() {
    const w = Math.max(1, Math.round(canvas.clientWidth * devicePixelRatio));
    const h = Math.max(1, Math.round(canvas.clientHeight * devicePixelRatio));
    if (canvas.width === w && canvas.height === h) return;
    renderer.setSize(canvas.clientWidth, canvas.clientHeight, false);
    camera.aspect = canvas.clientWidth / Math.max(1, canvas.clientHeight);
    camera.updateProjectionMatrix();
  }

  function draw() {
    place();
    applySky(skyU, weatherK, 0);
    skyU.uST.value = t * 0.25;
    renderer.render(scene, camera);
  }

  function frame(now) {
    if (!running) { raf = 0; return; }
    raf = requestAnimationFrame(frame);
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    t += dt * speed;
    const s = flareSeaState(weatherK, { foam: foamGain });
    u.uTime.value = t;
    ocean.run(t, dt * speed, s.chop, s.foamLife);
    u.uFoamMap.value = ocean.foam();
    u.uChop.value = s.chop;
    place();
    applySky(skyU, weatherK, 0);
    skyU.uST.value = t * 0.25;
    renderer.render(scene, camera);
  }

  function stop() { running = false; if (raf) cancelAnimationFrame(raf); raf = 0; }

  applyState();
  clock.getDelta(); // prime

  return {
    canvas,
    // The host's name for it: it sizes the canvas to the view and draws one frame.
    size() { place(); draw(); },
    resize() { place(); draw(); },
    get playing() { return running; },
    set(v) {
      if (v.weather != null) weatherK = v.weather;
      if (v.foam != null) foamGain = v.foam;
      if (v.speed != null) speed = v.speed;
      applyState();
      draw();
      dirty = false;
    },
    show(v) {
      on = v;
      canvas.style.display = v ? 'block' : 'none';
      if (!v) stop();
      else if (dirty) { applyState(); draw(); dirty = false; }
    },
    play(v) {
      if (v && on) { if (running) return; running = true; last = performance.now(); raf = requestAnimationFrame(frame); }
      else stop();
    },
  };
}
