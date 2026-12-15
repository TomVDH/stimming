// FX lab's Ocean card: Flare stack's sea, composed by shared/waterscape.ts, on its own three.js canvas.
// This file is the card's glue only: the lab's palette, an orbit camera, and four posts that stand
// in for a rig. The composition (FFT, surface, sky, foam fluid, spindrift) is the waterscape bundle's.
// The card draws on change; Play runs the sea, and only while the card is open.
import * as THREE from 'three';
import { createWaterscape, FOAM_PARTS } from '../shared/waterscape.js';
import { FOAM_SIZES, FOAM_CELLS } from '../shared/foamfluid.js';
import { FOAMFIELD_SIZES, FOAMFIELD_CELLS } from '../shared/foamfield.js';
import { skyAt } from '../shared/sky.js';
import { SKYFN } from '../shared/ocean-sky.js';
import { applySeaPalette, SEA_PALETTE_NAMES } from '../shared/ocean-recipe.js';
import { legSway } from '../shared/ocean-surface.js';
import { createStormSea } from '../shared/stormsea.js';

// The lab's look, from the hour and the water's depth.
// palette: 0 is the lab's own colours, then SEA_PALETTE_NAMES in order.
const env = { hour: 14, deep: 1, palette: 0 };
const BASE_KEY = [0.9, 0.82, 0.72];

// The sky reflection the sea reads: Flare Stack's skyColor() with a still palette for the hour.
function applySky(skyU) {
  const s = skyAt(env.hour);
  const v = (c) => new THREE.Vector3(c[0], c[1], c[2]);
  skyU.uSSun.value.copy(v(s.sun)).normalize();
  skyU.uSZen.value.copy(v(s.zen));
  skyU.uSMid.value.copy(v(s.mid));
  skyU.uSBand.value.copy(v(s.band));
  skyU.uSAnti.value.copy(v(s.anti));
  skyU.uSLit.value.copy(v(s.cloudLit));
  skyU.uSShade.value.copy(v(s.cloudShade));
  skyU.uSHor.value.copy(v(s.band));
  skyU.uSStars.value = s.stars ?? 0;
  skyU.uSLight.value = 1;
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
  const s = skyAt(env.hour), up = Math.min(1, Math.max(0, s.sun[1] * 2.5));
  u.uZen.value.set(0.16, 0.32, 0.50).multiplyScalar(0.25 + 0.75 * up);
  u.uMid.value.copy(skyU.uSMid.value).multiplyScalar(0.7);
  u.uBand.value.copy(skyU.uSBand.value);
  u.uDeep.value.set(0.003, 0.016, 0.026).multiplyScalar(env.deep);
  u.uScatter.value.set(0.001, 0.071, 0.068);
  if (env.palette > 0) applySeaPalette(u, SEA_PALETTE_NAMES[env.palette - 1], env.deep);
  u.uKeyDir.value.copy(skyU.uSSun.value);
  u.uKey.value.set(...BASE_KEY).multiplyScalar(4.5 * (0.08 + 0.92 * up));
  u.uFoamCol.value.set(0.82, 0.86, 0.88).multiplyScalar(0.3 + 0.7 * up);
  u.uFogFar.value = 15000;
}

// The test rig: four legs and a deck at the origin, in metres. The fluid breaks white round the legs.
const LEGS = [[-24, -17], [24, -17], [24, 17], [-24, 17]], LEG_R = 3.6;
const TARGET = new THREE.Vector3(0, 8, 0);

/**
 * Builds the Ocean card on a new canvas, placed after the bench canvas.
 * @param {HTMLElement} after
 * @param {{ onView?: (v: { yaw: number, pitch: number, dist: number }) => void }} [hooks]
 */
export function oceanBench(after, { onView } = {}) {
  const canvas = document.createElement('canvas');
  canvas.id = 'oceanCanvas';
  canvas.tabIndex = 0;
  canvas.setAttribute('aria-label', 'Ocean: drag to turn the view, wheel to move in and out, double click to reset');
  after.after(canvas);

  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x7a93ad);
  const camera = new THREE.PerspectiveCamera(42, 1, 1, 12000);

  const sea = createWaterscape(renderer, {
    look: (u, skyU, s, t) => { applySky(skyU); applySeaLook(u, skyU); skyU.uST.value = t * 0.25; },
    legs: { xz: LEGS, r: LEG_R },
    fine: true,
  });
  scene.add(sea.group);
  // The sky dome draws the same skyColor() that the sea reflects.
  const dome = new THREE.Mesh(new THREE.SphereGeometry(10000, 48, 24), new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, uniforms: sea.sky,
    vertexShader: 'varying vec3 vD; void main() { vec4 w = modelMatrix * vec4(position, 1.0); vD = w.xyz - cameraPosition; gl_Position = projectionMatrix * viewMatrix * w; }',
    fragmentShader: 'varying vec3 vD;\n' + SKYFN + '\nvoid main() { gl_FragColor = vec4(skyColor(normalize(vD), 4), 1.0);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}',
  }));
  dome.renderOrder = -1;
  dome.onBeforeRender = (r, sc, cam) => dome.position.copy(cam.position);
  scene.add(dome);

  // Four plain posts and a deck stand in for the rig: the geometry the water breaks on.
  const rig = new THREE.Group();
  const steel = new THREE.MeshBasicMaterial({ color: 0x23282c });
  const posts = LEGS.map(([x, z]) => {
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 34, 20), steel);
    leg.position.set(x, 5, z);
    leg.scale.set(LEG_R, 1, LEG_R);
    rig.add(leg);
    return leg;
  });
  const deck = new THREE.Mesh(new THREE.BoxGeometry(54, 3, 41), steel);
  deck.position.set(0, 23.5, 0);
  rig.add(deck);
  rig.visible = false;
  scene.add(rig);

  // Engine 0 is ours, 1 is Storm Passage's sea (shared/stormsea.ts), built when first picked.
  let engine = 0, storm = null;
  // The view: yaw round the rig in degrees, pitch above the water, distance in metres.
  const view = { yaw: 0, pitch: 6, dist: 45 };
  const VIEW0 = { ...view };
  // Top down: the eye hangs straight over the target, north up, as a map.
  let top = false;
  function aim() {
    if (top) {
      camera.up.set(0, 0, -1);
      camera.position.set(TARGET.x, Math.max(view.dist, 40), TARGET.z);
      camera.lookAt(TARGET.x, 0, TARGET.z);
      return;
    }
    camera.up.set(0, 1, 0);
    const yaw = view.yaw * Math.PI / 180, pitch = view.pitch * Math.PI / 180;
    camera.position.set(
      TARGET.x + view.dist * Math.cos(pitch) * Math.sin(yaw),
      TARGET.y + view.dist * Math.sin(pitch),
      TARGET.z + view.dist * Math.cos(pitch) * Math.cos(yaw));
    // A tall roller must not pass over the eye: the eye rides up over it.
    const lift = Math.max(0, waterAt(camera.position.x, camera.position.z) + 3 - camera.position.y);
    camera.position.y += lift;
    camera.lookAt(TARGET.x, TARGET.y + lift, TARGET.z);
  }
  // The rollers' highest water within 4 m of a point; the FFT adds less than the 3 m margin.
  const swayOut = { set() {} };
  function waterAt(x, z) {
    if (engine) {
      let h = -Infinity;
      for (const [dx, dz] of [[0, 0], [4, 0], [-4, 0], [0, 4], [0, -4]]) h = Math.max(h, storm.heightAt(x + dx, z + dz));
      return h;
    }
    const s = sea.state, t = sea.time;
    let h = -Infinity;
    for (const [dx, dz] of [[0, 0], [4, 0], [-4, 0], [0, 4], [0, -4]]) h = Math.max(h, legSway(x + dx, z + dz, t, s.hero, s.red, swayOut));
    return h;
  }
  aim();
  const clampView = () => {
    view.yaw = ((view.yaw + 180) % 360 + 360) % 360 - 180;
    view.pitch = Math.min(80, Math.max(2, view.pitch));
    view.dist = Math.min(900, Math.max(30, view.dist));
  };
  const tell = () => onView?.({ yaw: Math.round(view.yaw), pitch: Math.round(view.pitch), dist: Math.round(view.dist / 5) * 5 });

  let speed = 1, on = false, running = false, raf = 0, last = 0, drag = null;
  function pickEngine(e) {
    engine = e;
    if (engine && !storm) { storm = createStormSea(renderer); scene.add(storm.group); }
    if (storm) storm.group.visible = !!engine;
    sea.group.visible = dome.visible = !engine;
    rig.visible = rig.visible && !engine;
  }
  // Runs the picked sea for dt seconds.
  const stepSea = (dt) => (engine ? storm.step(dt, camera) : sea.step(dt, camera));
  const lastFoam = {}, lastSim = {};
  // The field's settings, only what changed, so a slider drag does not build it again.
  function simChanges(v) {
    const f = { size: FOAMFIELD_SIZES[v.simSize], cells: FOAMFIELD_CELLS[v.simCells], life: v.simLife };
    const out = {};
    for (const [k, x] of Object.entries(f)) if (x != null && x !== lastSim[k]) out[k] = lastSim[k] = x;
    return out;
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
    aim();
    // A still frame runs the FFT without time passing; else the sea shows empty maps.
    stepSea(0);
    renderer.render(scene, camera);
  }
  function frame(now) {
    if (!running) { raf = 0; return; }
    raf = requestAnimationFrame(frame);
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    place();
    aim();
    stepSea(dt * speed);
    renderer.render(scene, camera);
  }
  function stop() { running = false; if (raf) cancelAnimationFrame(raf); raf = 0; }

  // Drag turns the view, the wheel moves in and out, a double click resets it.
  canvas.addEventListener('pointerdown', e => { drag = { x: e.clientX, y: e.clientY }; canvas.setPointerCapture(e.pointerId); });
  canvas.addEventListener('pointermove', e => {
    if (!drag) return;
    view.yaw -= (e.clientX - drag.x) * 0.4;
    view.pitch += (e.clientY - drag.y) * 0.3;
    drag = { x: e.clientX, y: e.clientY };
    clampView(); tell();
    if (!running) draw();
  });
  const release = () => { drag = null; };
  canvas.addEventListener('pointerup', release);
  canvas.addEventListener('pointercancel', release);
  canvas.addEventListener('lostpointercapture', release);
  canvas.addEventListener('wheel', e => {
    e.preventDefault();
    view.dist *= Math.exp(e.deltaY * 0.001);
    clampView(); tell();
    if (!running) draw();
  }, { passive: false });
  canvas.addEventListener('dblclick', () => { Object.assign(view, VIEW0); tell(); if (!running) draw(); });

  return {
    canvas,
    // The host's name for it: it sizes the canvas to the view and draws one frame.
    size() { place(); draw(); },
    get playing() { return running; },
    set(v) {
      if (v.engine != null && v.engine !== engine) pickEngine(v.engine);
      if (storm) storm.set({ rogue: v.rogue != null ? v.rogue > 0.5 : undefined, spray: v.spray != null ? v.spray > 0.5 : undefined, exposure: v.expo });
      if (v.speed != null) speed = v.speed;
      if (v.yaw != null) view.yaw = v.yaw;
      if (v.pitch != null) view.pitch = v.pitch;
      if (v.top != null) top = !!v.top;
      if (v.dist != null) view.dist = v.dist;
      clampView();
      // The foam field follows the eye, so it needs to know where the eye stands.
      aim();
      sea.eye(camera.position.x, camera.position.z);
      if (v.hour != null) env.hour = v.hour;
      if (v.deep != null) env.deep = v.deep;
      if (v.palette != null) env.palette = v.palette;
      if (v.height != null) TARGET.y = v.height;
      if (v.fov != null && v.fov !== camera.fov) { camera.fov = v.fov; camera.updateProjectionMatrix(); }
      aim();
      sea.eye(camera.position.x, camera.position.z);
      sea.set({ weather: v.weather, foam: v.foam, foamCrest: v.foamCrest, foamLull: v.foamLull, foamLod: v.foamLod, foamOn: Object.fromEntries(FOAM_PARTS.map(k => [k, v['fp_' + k]])), square: v.mesh === 1, curve: !!v.curve, lulls: !!v.lulls, waves: v.waves, chop: v.chop, clear: v.clear, lean: v.lean });
      sea.simSettings(simChanges(v));
      // Foam model: 0 Analytic, 1 Field, 2 Fluid. Fluid runs the field beyond its square; the legs stand in the fluid.
      const fluidOn = v.sim > 1.5, legsOn = fluidOn && v.legs > 0.5;
      sea.layers({ fluid: v.sim != null ? fluidOn : undefined, legs: v.legs != null || v.sim != null ? legsOn : undefined, sim: v.sim != null ? v.sim > 0.5 : undefined, spray: v.spray != null ? v.spray > 0.5 : undefined });
      rig.visible = legsOn && !engine;
      // The fluid's settings: only what changed, so a slider drag does not rebuild it.
      const f = {
        size: FOAM_SIZES[v.domain], cells: FOAM_CELLS[v.grid], jacobi: v.jacobi, eps: v.eps, life: v.life, drift: v.drift, legR: v.legR,
      };
      const changed = {};
      for (const [k, x] of Object.entries(f)) if (x != null && x !== lastFoam[k]) changed[k] = lastFoam[k] = x;
      if (Object.keys(changed).length) {
        sea.foamSettings(changed);
        if (changed.legR != null) for (const p of posts) p.scale.set(changed.legR, 1, changed.legR);
      }
      draw();
    },
    show(v) {
      on = v;
      canvas.style.display = v ? 'block' : 'none';
      if (!v) stop(); else draw();
    },
    play(v) {
      if (v && on) { if (running) return; running = true; last = performance.now(); raf = requestAnimationFrame(frame); }
      else stop();
    },
  };
}
