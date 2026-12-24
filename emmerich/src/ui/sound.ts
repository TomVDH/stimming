// The village's sound: reads the sim's own events and plays a voice for each.
// It opens on the shell's Sound button, never by itself.
import * as THREE from 'three/webgpu';
import { audioKit, sound } from '../../../shared/stim.js';
import { voiceFor } from './voicemap.ts';
import * as V from './voices.ts';

// Sound crosses the model quicker than real air, so a bang stays with its flash.
const AIR = 4000;
// The most voices at once, and the least gap between two of one kind, in seconds.
const VOICES = 16, GAP = { boom: 0.04, crumble: 0.14, moo: 0.3, whistle: 0.08 };
// Full loudness up to this distance from the camera, in metres.
const NEAR = 900;

export function createSound(app) {
  const kit = audioKit({ gain: 0.6, noiseSeconds: 4 });
  const p = new THREE.Vector3();
  let bus = null, sea = null, seen = new WeakSet(), last = {}, ends = [], bird = 0;

  // One bus per village, so Reset can drop every sound in flight.
  function open(ac) {
    if (bus) return;
    bus = ac.createGain();
    bus.connect(kit.out);
    const src = ac.createBufferSource(), low = ac.createBiquadFilter(), swell = ac.createOscillator(), depth = ac.createGain();
    sea = ac.createGain();
    src.buffer = kit.noise;
    src.loop = true;
    low.type = 'lowpass';
    low.frequency.value = 420;
    sea.gain.value = 0.02;
    // One slow swell, about nine seconds long.
    swell.frequency.value = 0.11;
    depth.gain.value = 0.008;
    swell.connect(depth).connect(sea.gain);
    src.connect(low).connect(sea).connect(bus);
    src.start();
    swell.start();
    bus.stop = () => { src.stop(); swell.stop(); bus.disconnect(); };
  }
  function close() {
    bus?.stop();
    bus = null;
    ends = [];
  }
  function play(ac, [name, numbers, seconds, level], at) {
    const now = ac.currentTime;
    ends = ends.filter((v) => v > now);
    if (ends.length >= VOICES || now - (last[name] ?? -1) < (GAP[name] ?? 0)) return;
    last[name] = now;
    const far = p.set(at.x, 0, at.z).distanceTo(app.camera.position), side = p.project(app.camera).x;
    const g = ac.createGain(), pan = ac.createStereoPanner();
    g.gain.value = level * Math.min(1, 1.6 / (1 + far / NEAR));
    pan.pan.value = Math.max(-0.7, Math.min(0.7, side * 0.7)) || 0;
    g.connect(pan).connect(bus);
    const t = now + 0.01 + (name === 'boom' ? far / AIR : 0);
    ends.push(t + seconds);
    V[name]({ ac, out: g, noise: kit.noise, t }, numbers);
    // The graph goes once its last voice has ended.
    setTimeout(() => pan.disconnect(), (t - now + (numbers.seconds ?? 10) + 1) * 1000);
  }

  return {
    // Runs with each drawn frame.
    sync() {
      const running = app.speed > 0 && !document.hidden;
      // Events that pass in silence stay silent when sound comes on.
      const fresh = [];
      const list = app.world.events;
      for (let i = list.length - 1; i >= 0 && !seen.has(list[i]); i--) { seen.add(list[i]); fresh.push(list[i]); }
      if (!sound.on || !kit.ac) return;
      if (!running) { this.hush(); return; }
      if (kit.ac.state === 'suspended') kit.wake();
      const ac = kit.live();
      if (!ac) return;
      open(ac);
      for (const e of fresh.reverse()) { const v = voiceFor(e, app.speed); if (v) play(ac, v, e); }
      // Birds sing by day, while nothing has happened yet.
      if (ac.currentTime > bird) {
        if (bird && app.world.havocSince === null && app.sky.hour > 5 && app.sky.hour < 20) V.chirp({ ac, out: bus, noise: kit.noise, t: ac.currentTime + 0.02 });
        bird = ac.currentTime + 3 + Math.random() * 6;
      }
    },
    // Sleep, pause and a hidden page hold the sound where it is.
    hush() { if (kit.ac?.state === 'running') kit.ac.suspend().catch(() => {}); },
    reset() { close(); seen = new WeakSet(app.world.events); last = {}; },
  };
}
