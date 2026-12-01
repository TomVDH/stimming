// @ts-check
// Megacity: atmospheric props for the far city.
// Each one puts light or vapour into the air: beams, strobes, flames, steam.
// A prop has a still body and a live part; `update(t)` moves the live part.
import { Group, Mesh, CylinderGeometry, SphereGeometry, BoxGeometry, PlaneGeometry, ShaderMaterial, MeshBasicMaterial, Color, AdditiveBlending, DoubleSide } from 'three';
import { makeKit, girder } from './parts.js';

const L = (label, kind) => ({ label, kind });
// The part of a number after its point; it is never below zero.
const fr = x => x - Math.floor(x);
/** Atmospheric prop variants. */
export const ATMOS = {
  searchlights: L('Searchlights', 'searchlights'), skylaser: L('Sky lasers', 'skylaser'), beacon: L('Rotating beacon', 'beacon'), strobes: L('Strobe mast', 'strobes'),
  flare: L('Flare stack', 'flare'), floodtower: L('Flood tower', 'floodtower'), steam: L('Steam vents', 'steam'), screen: L('Light screen', 'screen'),
  welders: L('Welding bay', 'welders'), helipad: L('Helipad', 'helipad'), balloon: L('Tethered balloon', 'balloon'), runway: L('Approach lights', 'runway'),
};

// A beam is a cone of lit air: bright down its middle, soft at its edge.
const BEAM_VS = /* glsl */`
varying vec3 vN;
varying vec3 vW;
varying float vT;
void main() {
  vT = uv.y;
  vec4 w = modelMatrix * vec4(position, 1.0);
  vW = w.xyz;
  vN = normalize(mat3(modelMatrix) * normal);
  gl_Position = projectionMatrix * viewMatrix * w;
}`;
const BEAM_FS = /* glsl */`
uniform vec3 uColor;
uniform float uGain, uCityFog, uCloud;
varying vec3 vN;
varying vec3 vW;
varying float vT;
void main() {
  vec3 V = cameraPosition - vW;
  float d = length(V);
  // Seen side on, the cone's rim is thin air; its middle is deep.
  float edge = pow(abs(dot(normalize(vN), V / d)), 1.6);
  float along = pow(1.0 - vT, 1.4) * smoothstep(0.0, 0.02, vT);
  float fog = 0.9 * (1.0 - exp(-uCityFog * 0.42 * d));
  float deck = 1.0 - smoothstep(uCloud, uCloud + 1100.0, vW.y);
  gl_FragColor = vec4(uColor * uGain * edge * along * (1.0 - fog * 0.7) * deck, 1.0);
}`;
// A light screen: slow blocks of amber and cold white, no picture.
const SCREEN_FS = /* glsl */`
uniform float uT;
varying vec2 vUv;
float h(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
void main() {
  vec2 g = floor(vUv * vec2(14.0, 6.0));
  float on = step(0.45, h(g + floor(uT * 0.4))), tone = step(0.5, h(g.yx + 7.0 + floor(uT * 0.13)));
  vec3 c = mix(vec3(1.0, 0.6, 0.25), vec3(0.7, 0.85, 1.0), tone) * on;
  c *= 0.75 + 0.25 * step(0.5, fract(vUv.y * 48.0));
  gl_FragColor = vec4(c * 1.6, 1.0);
}`;

/**
 * An atmospheric prop.
 * `body` is its still part; `live` is the part `update(t)` moves.
 * @param {(o: any) => any} keep Marks a geometry or material for disposal.
 * @param {{ kind?: string, paint?: number, seed?: number }} [o]
 * @param {{ uCityFog?: { value: number }, uCloud?: { value: number } }} [air] The city's haze and cloud base, for the beams.
 */
export function makeAtmos(keep, { kind = 'searchlights', paint = 0xc9c6bb, seed = 5 } = {}, air = {}) {
  const K = makeKit(keep, paint, seed + kind.length * 3), { con, drk, stl, clad, tarp, tube, dtube, cyl, mast } = K;
  const group = new Group(), live = new Group(), ticks = [];
  group.add(K.group, live);
  const uCityFog = air.uCityFog ?? { value: 0 }, uCloud = air.uCloud ?? { value: 1e9 };
  // A point that the live part turns about.
  const pivot = (x, y, z, parent = live) => { const g = new Group(); g.position.set(x, y, z); g.rotation.order = 'YXZ'; parent.add(g); return g; };
  // A beam up the parent's y axis: r0 wide at its foot, r1 at its end.
  const beam = (parent, len, r0, r1, color, gain) => {
    const g = keep(new CylinderGeometry(r1, r0, len, 20, 1, true));
    g.translate(0, len / 2, 0);
    const m = new Mesh(g, keep(new ShaderMaterial({ vertexShader: BEAM_VS, fragmentShader: BEAM_FS, transparent: true, depthWrite: false, blending: AdditiveBlending, side: DoubleSide, uniforms: { uColor: { value: new Color(...color) }, uGain: { value: gain }, uCityFog, uCloud } })));
    m.frustumCulled = false;
    parent.add(m);
    return m;
  };
  // A lamp that can dim: a small lit box.
  const lamp = (parent, size, color, k, x, y, z) => {
    const m = new Mesh(keep(new BoxGeometry(size, size, size)), keep(new MeshBasicMaterial({ color: new Color(...color).multiplyScalar(k) })));
    m.position.set(x, y, z);
    m.userData.full = m.material.color.clone();
    parent.add(m);
    return m;
  };
  const dim = (m, k) => m.material.color.copy(m.userData.full).multiplyScalar(k);
  const WHITE = [0.85, 0.92, 1], RED = [1, 0.07, 0.03], AMBER = [1, 0.55, 0.16], GREEN = [0.55, 1, 0.65];
  let H = 30, rad = 20, note = '';

  if (kind === 'searchlights') {
    // Three searchlights on a trailer sweep the cloud, each at its own pace.
    drk.add(0, 1.1, 0, 11, 0.6, 3.2); for (const x of [-4, 4]) for (const z of [-1.4, 1.4]) cyl(K.dark, 0.6, 0.6, 0.5, x, 0.6, z, 12, 'z');
    for (let i = 0; i < 3; i++) {
      const x = (i - 1) * 3.4, p = pivot(x, 3.2, 0);
      for (const s of [-1, 1]) stl.add(x, 2.3, s * 1.25, 0.3, 1.9, 0.15);
      const drum = new Mesh(keep(new CylinderGeometry(1.1, 1.1, 1.5, 16)), K.dark); p.add(drum);
      lamp(p, 1.5, WHITE, 5, 0, 0.8, 0);
      beam(p, 1500, 0.9, 30, WHITE, 0.5);
      ticks.push(t => { p.rotation.x = 0.5 + 0.35 * Math.sin(t * 0.11 + i * 2); p.rotation.y = t * 0.05 * (i % 2 ? 1 : -1) + i * 2.1 + 0.6 * Math.sin(t * 0.07 + i); });
    }
    H = 110; rad = 40; note = 'three searchlights · 1.5 km beams · each sweeps at its own pace';
  } else if (kind === 'skylaser') {
    // A fan of five thin beams opens and closes over a rooftop unit.
    for (const [x, z] of [[-2, -2], [2, -2], [2, 2], [-2, 2]]) tube.add([x, 0, z], [x, 6, z], 0.1);
    drk.add(0, 6.6, 0, 5, 1.4, 5); stl.add(0, 7.6, 0, 2.2, 0.6, 2.2);
    const p = pivot(0, 8, 0), beams = [];
    for (let i = 0; i < 5; i++) { const q = pivot(0, 0, 0, p); beam(q, 2400, 0.45, 0.45, i === 2 ? GREEN : [0.6, 0.9, 1], 1.1); lamp(q, 0.5, WHITE, 6, 0, 0.3, 0); beams.push(q); }
    ticks.push(t => { const spread = 0.12 + 0.1 * Math.sin(t * 0.13); beams.forEach((q, i) => { q.rotation.z = (i - 2) * spread; }); p.rotation.y = t * 0.03; p.rotation.x = 0.2 * Math.sin(t * 0.05); });
    H = 120; rad = 40; note = 'five sky lasers · 2.4 km · the fan opens and closes';
  } else if (kind === 'beacon') {
    // A beacon on a lattice mast turns two flat beams round the sky.
    mast(0, 0, 36, 1.1); drk.add(0, 37, 0, 3.4, 2, 3.4); con.add(0, 0.5, 0, 5, 1, 5);
    const p = pivot(0, 39, 0);
    lamp(p, 1.6, WHITE, 6, 0, 0, 0);
    for (const [s, c] of /** @type {[number, number[]][]} */ ([[1, WHITE], [-1, GREEN]])) { const q = pivot(0, 0, 0, p); q.rotation.z = s * (Math.PI / 2 - 0.06); beam(q, 900, 0.8, 32, c, 0.45); }
    ticks.push(t => { p.rotation.y = t * 0.45; });
    H = 60; rad = 40; note = 'a rotating beacon · white and green · one turn in 14 s';
  } else if (kind === 'strobes') {
    // A tall guyed mast: white strobes fire in a run up it; a red lamp tops it.
    const MH = 140;
    mast(0, 0, MH, 1); con.add(0, 0.6, 0, 5, 1.2, 5);
    for (let k = 0; k < 3; k++) { const a = k * 2.094; for (const y of [60, 120]) dtube.add([0, y, 0], [Math.cos(a) * 60, 0.5, Math.sin(a) * 60], 0.05); con.add(Math.cos(a) * 60, 0.6, Math.sin(a) * 60, 3, 1.2, 3); }
    const fl = [1, 2, 3, 4, 5].map(i => lamp(live, 1.6, WHITE, 9, 1.4, MH * i / 5, 0)), top = lamp(live, 1.4, RED, 5, 0, MH + 1.5, 0);
    ticks.push(t => { fl.forEach((m, i) => dim(m, fr(t * 0.7 - i * 0.12) < 0.06 ? 1 : 0.02)); dim(top, 0.55 + 0.45 * Math.sin(t * 1.3)); });
    H = MH + 6; rad = 62; note = `a ${MH} m strobe mast · five strobes fire in a run · a red top lamp`;
  } else if (kind === 'flare') {
    // A flare stack: a tall pipe in a lattice, a flame that never holds still.
    const SH = 90;
    cyl(K.steel, 1.2, 1, SH, 0, SH / 2, 0, 12); girder(tube, [3.4, 0.5, 0], [1.6, SH * 0.8, 0], 1, 1, 14, 0.07); con.add(0, 0.6, 0, 9, 1.2, 7);
    for (const y of [20, 45, 70]) drk.add(0.8, y, 0, 5, 0.2, 3.6);
    const p = pivot(0, SH, 0), fire = beam(p, 18, 1.5, 0.3, AMBER, 5), core = lamp(p, 3.2, AMBER, 6, 0, 3, 0), glow = beam(p, 260, 4, 60, AMBER, 0.12);
    ticks.push(t => { const n = 0.5 + 0.25 * Math.sin(t * 9.1) + 0.15 * Math.sin(t * 23.7 + 1) + 0.1 * Math.sin(t * 4.3); fire.scale.set(1 + 0.2 * n, 0.8 + 0.6 * n, 1 + 0.2 * n); fire.rotation.z = 0.35 + 0.12 * Math.sin(t * 0.8); dim(core, 0.6 + 0.6 * n); glow.material.uniforms.uGain.value = 0.08 + 0.08 * n; });
    H = SH + 30; rad = 30; note = `a ${SH} m flare stack · the flame flickers and lights the haze above it`;
  } else if (kind === 'floodtower') {
    // A flood tower: a bank of lamps on a mast, and the cone of air it lights.
    const MH = 48;
    mast(0, 0, MH, 0.8); con.add(0, 0.5, 0, 4, 1, 4); drk.add(0, MH + 2, 0.5, 9, 5.2, 0.5);
    for (let i = 0; i < 5; i++) for (let j = 0; j < 3; j++) K.lampC.add(-3.4 + i * 1.7, MH + 0.4 + j * 1.6, 0.85, 1.1, 1, 0.2);
    const p = pivot(0, MH + 2, 1);
    p.rotation.x = Math.PI - 0.55;
    const cone = beam(p, 75, 2.5, 30, WHITE, 0.2);
    ticks.push(t => { cone.material.uniforms.uGain.value = 0.19 + 0.02 * Math.sin(t * 2.1); });
    H = MH + 8; rad = 40; note = `a ${MH} m flood tower · fifteen lamps · a cone of lit air below`;
  } else if (kind === 'steam') {
    // Three vents breathe steam; each puff climbs, swells, thins and drifts.
    const puffMat = keep(new MeshBasicMaterial({ color: new Color(0.5, 0.42, 0.36), transparent: true, opacity: 0.1, depthWrite: false })), ball = keep(new SphereGeometry(1, 12, 8));
    for (let v = 0; v < 3; v++) {
      const x = (v - 1) * 9;
      cyl(K.concrete, 2.2, 1.8, 14, x, 7, 0, 14); drk.add(x, 14.2, 0, 4.6, 0.3, 4.6);
      for (let i = 0; i < 7; i++) {
        const m = new Mesh(ball, puffMat);
        live.add(m);
        ticks.push(t => { const y = fr((t * 3.2 + i * 15 + v * 6) / 105) * 105, s = 2.2 + y * 0.13; m.position.set(x + y * 0.28 + Math.sin(t * 0.4 + i) * 1.5, 14 + y, Math.sin(i * 2.3) * 2); m.scale.set(s, s * 0.8, s); });
      }
    }
    con.add(0, 0.5, 0, 30, 1, 9); K.lampW.add(0, 15, 2.5, 0.8, 0.5, 0.5);
    H = 80; rad = 34; note = 'three steam vents · the puffs climb 100 m, swell and drift';
  } else if (kind === 'screen') {
    // A light screen on a frame: slow blocks of amber and cold white.
    for (const x of [-11, 11]) { girder(tube, [x, 0.5, -1.5], [x, 30, -1.5], 1, 1, 10, 0.08); con.add(x, 0.5, -1.5, 4, 1, 4); }
    drk.add(0, 22, -0.4, 30, 14, 0.5);
    const uT = { value: 0 }, face = new Mesh(keep(new PlaneGeometry(28, 12)), keep(new ShaderMaterial({ uniforms: { uT }, vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }', fragmentShader: SCREEN_FS })));
    face.position.set(0, 22, 0);
    live.add(face);
    ticks.push(t => { uT.value = t; });
    H = 34; rad = 24; note = 'a light screen · 28 by 12 m · slow blocks of amber and cold white';
  } else if (kind === 'welders') {
    // A bay of bare steel where four welders work in bursts.
    for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) { stl.add(-9 + i * 6, 6, -6 + j * 6, 0.4, 12, 0.4); for (const y of [4, 8, 12]) { if (i < 3) stl.add(-6 + i * 6, y, -6 + j * 6, 6, 0.4, 0.25); if (j < 2) stl.add(-9 + i * 6, y, -3 + j * 6, 0.25, 0.4, 6); } }
    con.add(0, 0.3, 0, 22, 0.4, 16);
    const arcs = [[-9, 8, 0], [3, 12, -6], [9, 4, 6], [-3, 12, 6]].map(([x, y, z]) => lamp(live, 0.6, [0.7, 0.85, 1], 10, x, y, z));
    ticks.push(t => arcs.forEach((m, i) => { const busy = Math.sin(t * 0.3 + i * 1.7) > 0.2, n = Math.sin(Math.floor(t * 24) * (12.9898 + i)) * 43758.5453; dim(m, busy && n - Math.floor(n) > 0.45 ? 1 : 0); }));
    H = 18; rad = 18; note = 'a welding bay · four arcs flicker in bursts';
  } else if (kind === 'helipad') {
    // A helipad on a frame: a ring of green lamps, four white ones that flash.
    for (const [x, z] of [[-9, -9], [9, -9], [9, 9], [-9, 9]]) girder(tube, [x * 0.8, 0.4, z * 0.8], [x * 0.8, 12, z * 0.8], 0.8, 0.8, 5, 0.07);
    drk.add(0, 12.3, 0, 22, 0.5, 22); clad.add(0, 12.6, 0, 6, 0.06, 1); for (const s of [-1, 1]) clad.add(s * 2.5, 12.6, 0, 1, 0.06, 6);
    tube.add([12, 12, 12], [12, 17, 12], 0.06); tarp.add(13.2, 16.6, 12, 2.4, 0.6, 0.6);
    for (let k = 0; k < 12; k++) { const a = k / 12 * 6.283; lamp(live, 0.5, GREEN, 3, Math.cos(a) * 10, 12.8, Math.sin(a) * 10); }
    const fl = [[-10.5, -10.5], [10.5, -10.5], [10.5, 10.5], [-10.5, 10.5]].map(([x, z]) => lamp(live, 0.7, WHITE, 8, x, 12.9, z));
    ticks.push(t => fl.forEach(m => dim(m, fr(t) < 0.12 ? 1 : 0.03)));
    H = 20; rad = 20; note = 'a helipad on a frame · a green ring · four white flashers';
  } else if (kind === 'balloon') {
    // A tethered balloon rides 320 m up; red lamps mark its cable.
    const TH = 320;
    drk.add(0, 1.4, 0, 9, 1.2, 3); cyl(K.dark, 1.4, 1.4, 2.4, 2, 2.8, 0, 14, 'z'); stl.add(-3, 2.8, 0, 2.4, 2, 2.6);
    const p = pivot(2, 3, 0), cable = new Mesh(keep(new CylinderGeometry(0.12, 0.12, TH, 6)), K.dark), bag = new Mesh(keep(new SphereGeometry(1, 20, 12)), K.dark);
    cable.position.y = TH / 2; bag.position.y = TH + 7; bag.scale.set(22, 8, 8);
    p.add(cable, bag);
    for (const s of [-1, 1]) { const fin = new Mesh(keep(new BoxGeometry(7, 5, 0.4)), K.dark); fin.position.set(-19, TH + 7 + s * 3, 0); p.add(fin); }
    const reds = []; for (let y = 40; y < TH; y += 40) reds.push(lamp(p, 1.1, RED, 5, 0, y, 0));
    const belly = lamp(p, 1.4, WHITE, 8, 0, TH - 1.5, 0);
    ticks.push(t => { p.rotation.z = 0.05 * Math.sin(t * 0.21) + 0.02 * Math.sin(t * 0.47); p.rotation.x = 0.04 * Math.sin(t * 0.17 + 1); reds.forEach(m => dim(m, 0.55 + 0.45 * Math.sin(t * 1.1))); dim(belly, fr(t / 2) < 0.05 ? 1 : 0.02); });
    H = TH + 20; rad = 40; note = `a tethered balloon at ${TH} m · red lamps on its cable · it sways`;
  } else {
    // Approach lights: a row of lamps that fire in a run, toward a red bar.
    for (let i = 0; i < 12; i++) { tube.add([-55 + i * 10, 0, 0], [-55 + i * 10, 3, 0], 0.08); }
    for (const z of [-8, -4, 4, 8]) { tube.add([20, 0, z], [20, 3, z], 0.08); K.lampC.add(20, 3.3, z, 0.7, 0.5, 0.7); }
    for (const z of [-3, 0, 3]) K.lampR.add(62, 1, z, 0.7, 0.5, 0.7);
    const run = Array.from({ length: 12 }, (_, i) => lamp(live, 0.8, WHITE, 8, -55 + i * 10, 3.4, 0));
    ticks.push(t => run.forEach((m, i) => dim(m, fr(t * 1.2 - i / 12) < 0.08 ? 1 : 0.06)));
    H = 14; rad = 66; note = 'approach lights · twelve lamps fire in a run, toward a red bar';
  }
  const update = t => ticks.forEach(f => f(t));
  update(0);
  return { group, body: K.group, live, top: { rotation: { y: 0 } }, steel: K.steel, parts: K.finish() + live.children.length, h: H + 10, r: rad, note, update };
}
