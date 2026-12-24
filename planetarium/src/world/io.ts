// @ts-nocheck: the TSL types are 0.170; the runtime is 0.186.
// Io: sulphur plains, dark volcano spots, Pele's red ring, lava at night.
// The ground is the USGS colour mosaic from Galileo and Voyager.
// Longitude 0 faces Jupiter along +x; the leading apex, 90° west, is +z.
import { AdditiveBlending, BoxGeometry, Group, Mesh, MeshBasicNodeMaterial, MeshStandardNodeMaterial, RepeatWrapping, SRGBColorSpace, Texture, Vector3 } from 'three/webgpu';
import * as TSL from 'three/tsl';
import { Break, Fn, If, Loop, abs, cameraPosition, dot, exp, float, length, max, min, modelWorldMatrix, modelWorldMatrixInverse, mx_noise_float, mx_worley_noise_float, normalWorld, normalize, positionLocal, positionWorld, pow, screenCoordinate, smoothstep, texture, uniform, uv, vec3, vec4 } from 'three/tsl';
import { WORLDS } from './bodies.ts';
import { fillMap } from './maps.ts';

// Minnaert's k: 1 is Lambert; Io's limb darkens a little less.
const K = 0.8;
// The map's brightness on the stage; Io is a little brighter than Jupiter.
const GAIN = 1.9;
// A colour gain per channel, toward Galileo's true-colour disc.
const TINT = [1, 1.16, 0.68];
// Umbrella plumes: [latitude, east longitude, height km, reach km, colour, strength, column, duty].
// Duty sets how often a vent is off: higher is off more.
// Pele's is faint and wide; Prometheus's is small, bright, with a stem.
const PLUMES: [number, number, number, number, [number, number, number], number, number, number][] = [
  [-18.7, 104.7, 300, 600, [0.95, 0.8, 0.7], 0.6, 0.5, 0.45],
  [-1.5, -153, 100, 150, [0.75, 0.85, 1], 1, 1, 0.35],
];
// Hot spots that glow on the night side: [latitude, east longitude, reach km, power].
// Loki Patera, a lava lake 200 km across, gives a quarter of Io's heat.
const HOT: [number, number, number, number][] = [
  [13, 51.2, 140, 1], [-18.7, 104.7, 70, 0.9], [-12.5, 116, 70, 0.5], [-27.5, 150.3, 60, 0.4],
  [63, -124, 80, 0.6], [-17.9, -34.3, 60, 0.35], [-3.5, -38.7, 60, 0.35], [24.5, -114.7, 70, 0.35],
  [-1.5, -153, 60, 0.45], [39, -133, 50, 0.3], [-45, -56, 60, 0.3],
];
// Molten rock near 1,400 K glows orange; cooler crust glows red.
const HOT_C = [0.8, 0.1, 0.01], COOL_C = [0.45, 0.025, 0.003];
// How fast the glow climbs its shoulder; higher fills more spots to full.
const LAVA = 3;
// How dark a full canopy's shadow falls on the ground.
const SHADE = 0.45;
// The plumes' overall brightness.
const GLOW = 3;
// Rayleigh's share of the plume's scatter: SO2 gas and the finest grains.
const RAYLEIGH = 0.5;
// Rayleigh's strength per channel, (550 nm / wavelength)^4, at 680, 550 and 440 nm.
const LAMBDA4 = [0.43, 1, 2.44];
// Steps along each ray through a plume's box.
const STEPS = 40;
const DEG = Math.PI / 180;
const ign = (TSL as any).interleavedGradientNoise;

// The dust density at p, in the box's unit frame: y up, reach 1.
// Grains fly on arcs; they crowd under the arc's top, the canopy.
const density = (p, t, column, bend, now, then) => {
  // Height over the curved ground, not over the flat box floor.
  const r = length(p.xz), y = p.y.add(r.mul(r).mul(bend));
  // Billows heave the roof, so the outline is lumpy and alive.
  const heave = mx_noise_float(vec3(p.x.mul(4), p.z.mul(4), t.mul(0.12))).mul(0.18).add(mx_noise_float(vec3(p.x.mul(11), p.z.mul(11), t.mul(0.3))).mul(0.06));
  const roof = float(1).sub(r.mul(r)).add(heave.mul(r.mul(2).min(1)));
  const under = smoothstep(0.03, -0.06, y.sub(roof));
  // Billows turn slowly round the vent.
  const sw = vec3(p.x.add(p.z.mul(0.3).mul(t.mul(0.05).sin())), y, p.z.sub(p.x.mul(0.3).mul(t.mul(0.05).sin())));
  const curl = mx_noise_float(sw.mul(5).add(vec3(t.mul(0.08), t.mul(-0.1), 0))).mul(0.5)
    .add(mx_noise_float(sw.mul(13).add(vec3(0, t.mul(-0.2), t.mul(0.15)))).mul(0.25));
  // The canopy: a thin bright skin; ribs drift outward along the arcs.
  const a = p.xz.div(max(r, 0.02));
  const rib = pow(mx_noise_float(vec3(a.x.mul(7), a.y.mul(7), r.mul(4).sub(t.mul(0.3)))).mul(0.5).add(0.5), 2.5).mul(3);
  const skin = exp(roof.sub(y).div(0.08).pow(2).negate()).mul(under).mul(rib).mul(smoothstep(0.05, 0.4, r).mul(0.6).add(0.4));
  // The fallout curtain: dust snows down past the canopy's rim.
  const fall = pow(mx_noise_float(vec3(a.x.mul(9), y.mul(5).add(t.mul(0.4)), a.y.mul(9))).mul(0.5).add(0.5), 3).mul(3);
  const curtain = smoothstep(0.45, 0.9, r).mul(under).mul(fall).mul(smoothstep(0, 0.5, y).mul(0.6).add(0.4)).mul(0.45);
  // The stem: gas rushes up from the vent and fans out under the roof.
  const sr = r.div(float(0.06).add(y.mul(y).mul(0.3)));
  const rush = mx_noise_float(vec3(p.x.mul(25), y.mul(10).sub(t.mul(1.4)), p.z.mul(25))).mul(0.5).add(0.7);
  const stem = exp(sr.mul(sr).negate()).mul(under).mul(rush).mul(column).mul(2.5).mul(now);
  // A faint haze fills the dome.
  const haze = under.mul(0.02);
  const edge = smoothstep(1.02, 0.85, r).mul(smoothstep(0, 0.03, y));
  // The canopy and fallout lag the vent: they thin out after it stops.
  return max(skin.add(curtain).add(haze).mul(then).add(stem).mul(curl.add(0.75)), 0).mul(edge);
};

// The vent erupts in spells; a slow noise of time turns it on and off.
const spell = (s, seed: number, duty: number) => smoothstep(duty - 0.15, duty + 0.15, mx_noise_float(vec3(s.mul(0.015), seed, 0.5)).mul(0.5).add(0.5));

// One plume: a ray march through its box, lit by the Sun.
function plume(sun: Vector3, glow, time, colour: [number, number, number], strength: number, column: number, bend: number, seed: number, duty: number) {
  const m = new MeshBasicNodeMaterial({ transparent: true, depthWrite: false, blending: AdditiveBlending });
  const l = uniform(sun);
  m.colorNode = Fn(() => {
    const ro = modelWorldMatrixInverse.mul(vec4(cameraPosition, 1)).xyz;
    const rd = normalize(positionLocal.sub(ro));
    // The ray leaves the box at its nearest far face.
    const t0 = vec3(-1, -bend, -1).sub(positionLocal).div(rd), t1 = vec3(1, 1, 1).sub(positionLocal).div(rd);
    const tf = max(t0, t1), far = min(min(tf.x, tf.y), min(tf.z, 4));
    const ds = far.div(STEPS).toVar();
    const t = ds.mul(ign(screenCoordinate)).toVar();
    const now = spell(time, seed, duty), then = spell(time.sub(25), seed, duty);
    // Fine dust scatters forward: Henyey-Greenstein, g 0.6.
    const c = dot(normalize(positionWorld.sub(cameraPosition)), l);
    const hg = float(0.64 * 0.5).div(pow(float(1.36).sub(c.mul(1.2)), 1.5)).add(0.5);
    // Gas and the finest grains scatter as Rayleigh: 3/4 (1 + cos²).
    const rp = c.mul(c).add(1).mul(0.75);
    // Rayleigh's share of the scatter; it grows as wavelength to the -4.
    const ray = float(RAYLEIGH), K3 = vec3(...LAMBDA4);
    const T = vec3(1).toVar(), L = vec3(0).toVar();
    Loop(STEPS, () => {
      const q = positionLocal.add(rd.mul(t));
      const d = density(q, time, column, bend, now, then).mul(ds).mul(6);
      const sr = K3.mul(d.mul(ray)), sd = d.mul(ray.oneMinus());
      const a = exp(sr.add(sd).negate());
      // Sunlight crosses the canopy above the sample and loses its blue.
      const r2 = q.x.mul(q.x).add(q.z.mul(q.z));
      const over = max(float(1).sub(r2).sub(q.y.add(r2.mul(bend))), 0).mul(ray).mul(1.5);
      const sunT = exp(K3.mul(over).negate());
      const share = sr.mul(rp).add(vec3(sd).mul(hg)).div(sr.add(sd).max(1e-5));
      L.addAssign(T.mul(a.oneMinus()).mul(share).mul(sunT));
      T.mulAssign(a);
      t.addAssign(ds);
      If(max(T.x, max(T.y, T.z)).lessThan(0.01), () => { Break(); });
    });
    // Lit while the Sun stands over the vent, a little past the terminator.
    const up = normalize(modelWorldMatrix.mul(vec4(0, 1, 0, 0)).xyz);
    const lit = smoothstep(-0.2, 0.15, dot(up, l));
    return vec3(...colour).mul(L).mul(lit).mul(glow).mul(strength);
  })();
  return m;
}

export function makeIo(sun: Vector3) {
  const k = uniform(K), gain = uniform(GAIN), tint = uniform(vec3(...TINT));
  // The map's centre is longitude 0, the face toward Jupiter; east runs right.
  const map = new Texture();
  map.colorSpace = SRGBColorSpace;
  map.wrapS = RepeatWrapping;
  map.anisotropy = 8;
  const material = new MeshStandardNodeMaterial({ roughness: 1, metalness: 0 });
  // Lambert's diffuse times (mu0 mu)^(k - 1) gives Minnaert's law.
  const mu0 = max(dot(normalWorld, uniform(sun)), 0.03);
  const mu = max(dot(normalWorld, normalize(cameraPosition.sub(positionWorld))), 0.03);
  const ground = texture(map, uv()).rgb;
  const lava = uniform(LAVA), time = uniform(0), dir = normalize(positionLocal);
  // Each canopy casts a shadow: trace toward the Sun to the canopy's mid height.
  const sunL = normalize(modelWorldMatrixInverse.mul(vec4(uniform(sun), 0)).xyz);
  let shade = float(1);
  for (const [i, [la, lo, h, w, , k0, , duty]] of PLUMES.entries()) {
    const u = vec3(Math.cos(la * DEG) * Math.cos(lo * DEG), Math.sin(la * DEG), -Math.cos(la * DEG) * Math.sin(lo * DEG));
    const W = w / WORLDS.io.rKm, Hm = 0.55 * h / WORLDS.io.rKm;
    const rise = dot(sunL, u);
    const q = dir.add(sunL.mul(float(Hm).sub(dot(dir, u).sub(1)).div(max(rise, 0.05))));
    const side = q.sub(u.mul(dot(q, u)));
    const r = length(side).div(W);
    // The canopy's rim casts the darkest band; its ribs break the shadow up.
    const ring = smoothstep(0.3, 0.85, r).mul(0.5).add(0.5).mul(float(1).sub(smoothstep(0.75, 1.05, r)));
    const ribs = mx_noise_float(side.div(W).mul(6).add(vec3(0, time.mul(-0.05), 0))).mul(0.4).add(0.8);
    const up = smoothstep(0.02, 0.15, rise).mul(smoothstep(0.85, 1, dot(dir, u)));
    shade = shade.mul(float(1).sub(ring.mul(ribs).mul(up).mul(spell(time.sub(25), i * 7.3 + 1.1, duty)).mul(SHADE * k0)));
  }
  material.colorNode = ground.mul(tint).mul(gain).mul(pow(mu0.mul(mu), k.sub(1))).mul(shade);
  // Lava glows on the dark patera floors near each hot spot.
  // The map is linear here: dark floors read under 0.05, plains near 0.3.
  const floor = float(1).sub(smoothstep(0.02, 0.2, dot(ground, vec3(0.3, 0.55, 0.15))));
  // Io has hundreds of warm paterae: every dark floor glows a little.
  let heat = floor.mul(0.6);
  for (const [la, lo, km, w] of HOT) {
    const c = Math.cos(km / WORLDS.io.rKm);
    const near = dot(dir, vec3(Math.cos(la * DEG) * Math.cos(lo * DEG), Math.sin(la * DEG), -Math.cos(la * DEG) * Math.sin(lo * DEG)));
    // A hot core always glows; the rest of the reach glows on dark floors.
    const core = smoothstep(1 - (1 - c) * 0.35, 1 - (1 - c) * 0.05, near);
    heat = heat.add(smoothstep(c, 1 - (1 - c) * 0.1, near).mul(floor).add(core).mul(w * 2));
  }
  // Cracks in the crust glow brightest; the crust shifts slowly.
  const crust = mx_worley_noise_float(dir.mul(160).add(vec3(0, 0, time.mul(0.01))), 1);
  const crack = float(1).sub(smoothstep(0.05, 0.35, crust)).mul(0.7).add(0.3);
  const flicker = mx_noise_float(dir.mul(40).add(vec3(time.mul(0.05), 0, 0))).mul(0.3).add(1);
  // The glow shows only away from sunlight, as in Galileo's night images.
  const night = float(1).sub(smoothstep(-0.05, 0.12, dot(normalWorld, uniform(sun))));
  const t2 = heat.mul(crack).mul(flicker);
  // A soft shoulder caps the glow, so no channel clips and the hue holds.
  const e = float(1).sub(exp(t2.mul(lava).negate()));
  material.emissiveNode = vec3(...COOL_C).mix(vec3(...HOT_C), smoothstep(0.3, 0.9, e)).mul(e).mul(night).mul(1.1);
  // QA reaches the uniforms through the material.
  // The plumes stand on the globe; Io's spin carries them.
  const glow = uniform(GLOW), plumes = new Group(), boxes = [];
  const R = WORLDS.io.rKm, Y = new Vector3(0, 1, 0);
  for (const [i, [la, lo, h, w, col, k0, stem, duty]] of PLUMES.entries()) {
    const up = new Vector3(Math.cos(la * DEG) * Math.cos(lo * DEG), Math.sin(la * DEG), -Math.cos(la * DEG) * Math.sin(lo * DEG));
    // The ground falls away under the reach: the box reaches down to it.
    const bend = w * w / (2 * R * h);
    // The box spans x and z from -1 to 1, and y from -bend to 1.
    const box = new BoxGeometry(2, 1 + bend, 2).translate(0, (1 - bend) / 2, 0);
    boxes.push(box);
    const mesh = new Mesh(box, plume(sun, glow, time, col, k0, stem, bend, i * 7.3 + 1.1, duty));
    mesh.position.copy(up);
    mesh.quaternion.setFromUnitVectors(Y, up);
    mesh.scale.set(w / R, h / R, w / R);
    plumes.add(mesh);
  }
  material.userData.u = { k, gain, tint, glow, lava };
  return {
    material, plumes, time, u: { k, gain, tint, glow, lava },
    // Fills the ground's map, on the first visit.
    load: () => fillMap(map, 'io'),
    dispose: () => { material.dispose(); map.dispose(); for (const b of boxes) b.dispose(); for (const p of plumes.children) (p as Mesh).material.dispose(); },
  };
}

export type Io = ReturnType<typeof makeIo>;
