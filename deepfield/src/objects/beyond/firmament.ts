// @ts-nocheck: the TSL types are 0.170; the runtime is 0.186.
// Threshold 7, the firmament: past the hall the sky is a hard dome.
// Riveted plates and seams; the stars are paint on its inside, seen through a service hatch.
// Genesis sets the vault between the waters, so the dome stands under a sea:
// light from far above ripples over the plates, and bubbles leak from its seams.
// Zoom on past its arrival: the hatch swings wide and the eye flies in.
// Inside, gold stars and the two great lights hang over the waters below.
import { Fn, If, Discard, float, vec2, vec3, vec4, uniform, uv, varying, instancedBufferAttribute, texture3D, positionLocal, positionWorld, normalLocal, normalWorld, cameraPosition, max, min, clamp, cos, sin, sqrt, dot, exp, abs, fract, floor, asin, acos, atan, length, normalize, mix, step, pow, fwidth, reflect } from 'three/tsl';
import {
  AdditiveBlending, BackSide, BoxGeometry, CatmullRomCurve3, CircleGeometry, CylinderGeometry, DoubleSide, FrontSide, Group, InstancedBufferAttribute, Matrix4, Mesh,
  MeshBasicNodeMaterial, Quaternion, RingGeometry, SphereGeometry, Sprite, SpriteNodeMaterial, TorusGeometry, TubeGeometry, Vector3,
} from 'three/webgpu';
import type { Ctx, Threshold } from '../beyond.ts';

// The dome's radius, in hall radii; the hall fits inside it.
const RD = 1.35;
// The dome leans back to this angle, so it shows three quarters on.
const LEAN = 55 * Math.PI / 180;
// Plate rings, each BAND tall; the top ring is one cap plate.
const BAND = 10 * Math.PI / 180, RINGS = 8;
// The hatch: its latitude, its longitude, and its radius, in radians of the dome.
const H_LAT = 26 * Math.PI / 180, H_LON = 36 * Math.PI / 180, H_R = 0.11;
// A seam's half width, a rivet's radius, the rivets' pitch and their offset from the seam, in dome radii.
const SEAM = 0.0035, RIVET = 0.0055, PITCH = 0.03, ROW = 0.009;
// Bubbles from the seams, bubbles from the hatch, and motes in the water.
const LEAKS = 220, GUSH = 110, SNOW = 500;
// The fly-in: the eye stops IN dome radii past the hatch, then looks up by LOOK.
const IN = 0.6, LOOK = 34 * Math.PI / 180;
// Shafts of light from the sea's surface far above.
const RAYS = 10;

const sstep = (a, b, x) => { const t = clamp(x.sub(a).div(float(b).sub(a)), 0, 1); return t.mul(t).mul(t.mul(-2).add(3)); };
const ss = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const sq = (x) => x.mul(x);
const v3 = (v: Vector3) => vec3(v.x, v.y, v.z);
const hash = (c) => fract(sin(dot(c, vec2(127.1, 311.7))).mul(43758.5453));
const TAU = Math.PI * 2;

function rng(seed: number) {
  let s = seed >>> 0;
  return () => { s = (s + 0x6d2b79f5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

export function createFirmament({ S, basis, noise }: Ctx): Threshold {
  const { rt, u, d } = basis, Rw = RD * S;
  // up: the dome's axis in world space. on: the dome. sea: the water round it.
  // gush: how wide the hatch stands. deep: the fly-in, 0 to 1.
  // hatch: the hatch's centre in world space. upScr: up, on the screen.
  // piv, ax, az: the dome's origin and its x and z axes in world space. camL: the eye in the dome's frame.
  const U = {
    fade: uniform(0), t: uniform(0), px: uniform(0.001), up: uniform(new Vector3(0, 1, 0)), on: uniform(0), sea: uniform(0),
    gush: uniform(0), deep: uniform(0), hatch: uniform(new Vector3()), lamp: uniform(new Vector3()), upScr: uniform(new Vector3(0, 1, 0)), rayRot: uniform(0),
    piv: uniform(new Vector3()), ax: uniform(new Vector3(1, 0, 0)), az: uniform(new Vector3(0, 0, 1)), camL: uniform(new Vector3()),
  };
  // The hatch in the dome's own frame: y is the axis, z faces the eye once the dome leans.
  const HD = new Vector3(Math.cos(H_LAT) * Math.sin(H_LON), Math.sin(H_LAT), Math.cos(H_LAT) * Math.cos(H_LON));
  const EAST = new Vector3(Math.cos(H_LON), 0, -Math.sin(H_LON)), NORTH = new Vector3().crossVectors(HD, EAST);
  const rH = Math.sin(H_R) * Rw, HDn = v3(HD), EASTn = v3(EAST), NORTHn = v3(NORTH);
  const LAMP = HD.clone().multiplyScalar(Rw * 1.02).addScaledVector(NORTH, rH * 1.9);

  // Light on steel under water: from above, rippled by the surface, warm near the hatch.
  const caustic = (P) => {
    const q = P.div(Rw * 0.16), t = U.t.mul(0.06);
    const a = texture3D(noise, vec3(q.mul(0.9), t)).level(0).r, b = texture3D(noise, vec3(q.mul(0.9).add(vec2(0.37, 0.11)), t.add(0.5))).level(0).r;
    return pow(sstep(0.09, 0.0, abs(a.sub(b))), 2);
  };
  const flicker = sin(U.t.mul(1.7)).mul(sin(U.t.mul(3.1))).mul(0.15).add(0.85);
  const steel = (base, Nw, Pw) => {
    const V = normalize(cameraPosition.sub(Pw)), up = U.up;
    const top = max(dot(Nw, up), 0), ndv = abs(dot(Nw, V));
    // The ripples hold to the dome's frame, so they stay put as the eye flies.
    const Pl = Pw.sub(U.piv), flat = vec2(dot(Pl, U.ax), dot(Pl, U.az));
    const key = top.mul(0.7).add(max(dot(Nw, v3(d)), 0).mul(0.15)).add(0.12);
    const water = vec3(0.30, 0.55, 0.62).mul(key).mul(0.14);
    const ripple = vec3(0.55, 0.9, 0.95).mul(caustic(flat).mul(top).mul(0.07));
    const toH = length(Pw.sub(U.hatch)).div(Rw), toL = length(Pw.sub(U.lamp)).div(Rw);
    const warm = vec3(1.0, 0.68, 0.38).mul(exp(toH.div(-0.09)).mul(U.gush.mul(0.6).add(0.25)).add(exp(toL.div(-0.16)).mul(flicker).mul(1.2))).mul(0.12);
    const spec = pow(max(dot(reflect(V.negate(), Nw), up), 0), 24).mul(0.03);
    const lit = base.mul(water.add(warm).add(ripple)).add(vec3(0.5, 0.8, 0.85).mul(spec));
    // The sea's haze takes the limb, and the far side.
    const haze = pow(float(1).sub(ndv), 2).mul(0.6).add(0.15);
    return mix(lit, vec3(0.010, 0.035, 0.045), haze);
  };
  // The hatch's place on the dome: its angle from the centre, and the angle round it.
  const hatchAt = (p) => {
    const hd = acos(clamp(dot(p, HDn), -1, 1));
    return { hd, ang: atan(dot(p, NORTHn), dot(p, EASTn)) };
  };

  // The dome, outside: painted steel plates in rings, seams, rivets, rust.
  const om = new MeshBasicNodeMaterial({ transparent: true, depthWrite: true, depthTest: true, side: FrontSide });
  om.colorNode = Fn(() => {
    const p = normalize(positionLocal), lat = asin(clamp(p.y, -1, 1)), lon = atan(p.x, p.z);
    const { hd, ang } = hatchAt(p);
    If(hd.lessThan(H_R), () => { Discard(); });
    const band = min(floor(lat.div(BAND)), RINGS), cap = step(RINGS - 0.5, band);
    // Gores per ring follow the latitude; each ring is offset half a plate.
    const nG = max(floor(cos(band.add(0.5).mul(BAND)).mul(10)).mul(4), 4);
    const lonP = lon.div(TAU).mul(nG).add(band.mul(0.5));
    const pu = fract(lonP), pv = fract(lat.div(BAND));
    const dv = mix(min(pv, float(1).sub(pv)), pv, cap).mul(BAND);
    const du = mix(min(pu, float(1).sub(pu)).mul(float(TAU).div(nG)).mul(cos(lat)), float(1), cap);
    const seamD = min(du, dv), aa = max(fwidth(seamD), 1e-5);
    const groove = sstep(SEAM, 0, seamD.sub(aa));
    // The plate above laps the one below, so its lower lip catches light.
    const lip = sstep(SEAM * 3, SEAM, dv).mul(step(pv, 0.5)).mul(float(1).sub(cap));
    // Rivets in a row on each side of every seam.
    const arc = lon.mul(cos(lat)), alongH = fract(arc.div(PITCH)).sub(0.5).mul(PITCH);
    const alongV = fract(lat.div(PITCH)).sub(0.5).mul(PITCH);
    const rH_ = length(vec2(alongH, dv.sub(ROW))), rV = length(vec2(alongV, du.sub(ROW)));
    const rr = min(rH_, rV), raa = max(fwidth(rr), 1e-5);
    const rivet = sstep(RIVET, RIVET * 0.6, rr.sub(raa.mul(0.5))).mul(sstep(RIVET * 0.5, RIVET * 3, raa).oneMinus());
    const rivLit = clamp(alongH.add(dv.sub(ROW)).div(-RIVET), -1, 1).mul(0.5).add(1.0);
    // Each plate's paint: weathered steel, a few repainted, a few in primer.
    const pid = vec2(band, floor(lonP)), h = hash(pid);
    let paint = mix(vec3(0.42, 0.50, 0.52), vec3(0.58, 0.64, 0.66), step(0.9, h));
    paint = mix(paint, vec3(0.62, 0.24, 0.14), step(h, 0.04));
    const mottle = texture3D(noise, p.mul(3.1)).level(0).a.mul(0.5).add(0.75);
    const grime = mix(float(0.6), float(1), sstep(0, 0.6, lat));
    // Rust runs down from some rivets of the row above.
    const hr = hash(vec2(band.add(17.3), floor(arc.div(PITCH))));
    const runLen = hr.mul(hr).mul(0.06).add(0.01), drop = float(1).sub(pv).mul(BAND);
    const rust = exp(sq(alongH.div(RIVET * 0.8)).negate()).mul(exp(drop.div(runLen).negate())).mul(step(0.62, hr))
      .mul(texture3D(noise, vec3(arc.mul(30), drop.mul(6), 0.3)).level(0).g.mul(0.8).add(0.5)).mul(float(1).sub(cap));
    // Hazard paint on the ring round the hatch.
    const ring = sstep(H_R * 1.48, H_R * 1.42, hd).mul(sstep(H_R * 1.06, H_R * 1.1, hd));
    const stripe = step(0.5, fract(ang.div(TAU).mul(24).add(hd.div(H_R).mul(1.6))));
    const hazard = mix(vec3(0.05, 0.05, 0.05), vec3(0.95, 0.68, 0.08), stripe);
    let col = paint.mul(mottle).mul(grime);
    col = mix(col, vec3(0.55, 0.22, 0.08), clamp(rust, 0, 0.85));
    col = mix(col, hazard.mul(mottle), ring);
    col = col.mul(float(1).sub(groove.mul(0.75))).add(col.mul(lip.mul(0.5))).mul(mix(float(1), rivLit, rivet));
    // The coaming: a raised lip right round the hole.
    col = col.add(vec3(0.5).mul(sstep(H_R * 1.1, H_R * 1.02, hd)));
    return vec4(steel(col, normalize(normalWorld), positionWorld), U.on);
  })();
  const dg = new SphereGeometry(Rw, 288, 96, 0, TAU, 0, Math.PI / 2);
  const outer = new Mesh(dg, om);
  outer.renderOrder = 8;

  // The fly-in's end: the eye's place inside, its gaze, and its up, in the dome's frame.
  const EYE = HD.clone().multiplyScalar(1 - IN);
  const GAZE = HD.clone().multiplyScalar(-Math.cos(LOOK)).addScaledVector(NORTH, Math.sin(LOOK));
  const UPF = NORTH.clone().multiplyScalar(Math.cos(LOOK)).addScaledVector(HD, Math.sin(LOOK));
  // The two great lights hang in that view: the sun up left, the moon low right.
  // They sit near the centre, so a tall frame shows them too.
  const hang = (x: number, y: number, dist: number) => EYE.clone().addScaledVector(GAZE.clone().addScaledVector(EAST, x).addScaledVector(UPF, y).normalize(), dist).multiplyScalar(Rw);
  const SUN = hang(-0.085, 0.09, 0.9), MOON = hang(0.095, -0.05, 1.05);
  const SUNn = v3(SUN.clone().normalize()), MOONn = v3(MOON.clone().normalize());

  // The dome, inside: the stars are gold paint on lapis, lit by the lamps of heaven.
  // p: a point on the dome, as a unit vector in its frame.
  const paint = (p) => {
    const lat = asin(clamp(p.y, -1, 1)), lon = atan(p.x, p.z);
    const row = floor(lat.div(Math.PI / 2).mul(40)), nC = max(floor(cos(row.add(0.5).mul(Math.PI / 80)).mul(130)), 6);
    const cell = vec2(lon.div(TAU).mul(nC), lat.div(Math.PI / 2).mul(40)), id = floor(cell);
    const j = vec2(hash(id), hash(id.add(7.1))).sub(0.5).mul(0.45), l = fract(cell).sub(0.5).sub(j);
    // A five-pointed star, painted.
    const a = atan(l.y, l.x), r = length(l), size = hash(id.add(3.3)).mul(0.1).add(0.12);
    const star = sstep(size.mul(pow(abs(cos(a.mul(2.5))), 3).mul(0.55).add(0.45)), size.mul(0.35), r).mul(step(0.3, hash(id.add(9.9))));
    const brush = texture3D(noise, p.mul(9)).level(0).g.mul(0.5).add(0.75);
    const lapis = vec3(0.05, 0.09, 0.30).mul(brush).mul(sstep(0, 1.2, lat).mul(0.5).add(0.6));
    const gold = vec3(1.0, 0.74, 0.28).mul(star).mul(brush.mul(0.8).add(0.4));
    // Each light throws a pool on the paint above it.
    const pool = vec3(1.0, 0.7, 0.4).mul(exp(sq(length(p.sub(SUNn))).div(-0.05)).mul(1.4))
      .add(vec3(0.6, 0.7, 1.0).mul(exp(sq(length(p.sub(MOONn))).div(-0.03)).mul(0.6)));
    const lamps = exp(float(1).sub(p.y).mul(-1.6)).mul(0.6).add(0.4);
    return lapis.mul(0.3).add(gold.mul(0.7)).mul(pool.add(lamps)).mul(U.gush.mul(0.5).add(0.8));
  };
  const im = new MeshBasicNodeMaterial({ transparent: true, depthWrite: true, depthTest: true, side: BackSide });
  im.colorNode = Fn(() => {
    const p = normalize(positionLocal);
    If(hatchAt(p).hd.lessThan(H_R), () => { Discard(); });
    return vec4(paint(p), U.on);
  })();
  const inner = new Mesh(dg, im);
  inner.renderOrder = 7;

  // The waters below: a still, dark sea under the dome; it mirrors the painted sky.
  const wm = new MeshBasicNodeMaterial({ transparent: true, depthWrite: true, depthTest: true, side: DoubleSide });
  wm.colorNode = Fn(() => {
    const q = positionLocal.div(Rw), V = normalize(q.sub(U.camL.div(Rw)));
    // A slow swell tilts the mirror a little.
    const sw = texture3D(noise, vec3(q.xz.mul(3.1), U.t.mul(0.02))).level(0).g.sub(0.5).mul(0.12);
    const R = normalize(vec3(V.x.add(sw), V.y.negate(), V.z.sub(sw)));
    // R meets the dome where the reflected ray leaves the unit sphere.
    const b = dot(q, R), k = b.negate().add(sqrt(max(b.mul(b).sub(dot(q, q)).add(1), 0)));
    const sky = paint(normalize(q.add(R.mul(k))));
    const fres = pow(float(1).sub(abs(V.y)), 5).mul(0.3).add(0.03);
    return vec4(vec3(0.001, 0.003, 0.007).add(sky.mul(fres)), U.on);
  })();
  const wg = new CircleGeometry(Rw * 0.996, 192);
  wg.rotateX(-Math.PI / 2);
  const waters = new Mesh(wg, wm);
  waters.renderOrder = 7;

  // The two great lights: painted props, gilt and silver, on chains from the vault.
  const lightM = (moon: boolean) => {
    const m = new SpriteNodeMaterial({ transparent: true, depthWrite: false, depthTest: true });
    m.colorNode = Fn(() => {
      const q = uv().sub(0.5).mul(2), r = length(q), a = atan(q.y, q.x), aa = max(fwidth(r), 1e-4);
      if (moon) {
        // A crescent: the disc less a disc set off to the right.
        const disc = sstep(0.9, float(0.9).sub(aa.mul(1.5)), r), bite = sstep(0.78, float(0.78).sub(aa.mul(1.5)), length(q.sub(vec2(0.36, 0.1))));
        const shape = disc.mul(float(1).sub(bite));
        const tone = texture3D(noise, vec3(q.mul(0.8), 0.2)).level(0).a.mul(0.4).add(0.8);
        return vec4(vec3(0.75, 0.80, 0.92).mul(tone).mul(1.1), shape.mul(U.on));
      }
      // A gilt boss, and sixteen rays: straight and wavy by turns.
      const n = 16, sec = a.div(TAU).mul(n).add(0.5), k = floor(sec), odd = fract(k.mul(0.5)).mul(2);
      const off = sin(r.mul(34)).mul(0.09).mul(odd), w = abs(fract(sec).sub(0.5).add(off)).mul(2);
      const reach = mix(float(0.97), float(0.8), odd), taper = clamp(reach.sub(r).div(reach.sub(0.4)), 0, 1);
      const ray = sstep(taper.mul(0.62), taper.mul(0.62).sub(0.06), w).mul(step(0.38, r));
      const boss = sstep(0.42, float(0.42).sub(aa.mul(1.5)), r), rim = exp(sq(r.sub(0.36).div(0.025)).negate());
      const shape = max(boss, ray);
      const tone = mix(float(0.8), float(1.15), sstep(0.42, 0, r)).sub(rim.mul(0.35)).mul(texture3D(noise, vec3(q.mul(0.9), 0.6)).level(0).a.mul(0.3).add(0.85));
      return vec4(vec3(1.0, 0.72, 0.26).mul(tone).mul(1.6), shape.mul(U.on));
    })();
    return m;
  };
  const haloM = (col: Vector3, k: number) => {
    const m = new SpriteNodeMaterial({ transparent: true, depthWrite: false, depthTest: true, blending: AdditiveBlending });
    m.colorNode = Fn(() => {
      const r = length(uv().sub(0.5)).mul(2);
      return vec4(v3(col).mul(exp(r.mul(r).mul(-7)).mul(k)).mul(U.on), 1);
    })();
    return m;
  };
  const heaven = new Group();
  const hangLight = (at: Vector3, size: number, moon: boolean) => {
    const halo = new Sprite(haloM(moon ? new Vector3(0.5, 0.6, 0.9) : new Vector3(1.0, 0.65, 0.3), moon ? 0.12 : 0.25));
    halo.position.copy(at);
    halo.scale.setScalar(size * 4);
    halo.renderOrder = 9;
    const body = new Sprite(lightM(moon));
    body.position.copy(at);
    body.scale.setScalar(size);
    body.renderOrder = 10;
    // The chain runs straight up from the light to the vault.
    const top = new Vector3(at.x, Math.sqrt(Math.max(Rw * Rw - at.x * at.x - at.z * at.z, 0)), at.z), from = at.clone().setY(at.y + size * 0.4);
    const chain = new Mesh(new CylinderGeometry(Rw * 0.0013, Rw * 0.0013, top.y - from.y, 6), chainM);
    chain.position.copy(from).add(top).multiplyScalar(0.5);
    chain.renderOrder = 8;
    heaven.add(halo, body, chain);
  };
  const chainM = new MeshBasicNodeMaterial({ transparent: true, depthWrite: true, depthTest: true });
  chainM.colorNode = vec4(vec3(0.07, 0.05, 0.03).mul(step(0.5, fract(uv().y.mul(260))).mul(0.8).add(0.6)), U.on);
  hangLight(SUN, Rw * 0.13, false);
  hangLight(MOON, Rw * 0.1, true);

  // The hatch: a riveted coaming round the hole, the door on its hinge, a wheel to turn.
  const metal = (base: Vector3, bolts = 0) => {
    const m = new MeshBasicNodeMaterial({ transparent: true, depthWrite: true, depthTest: true });
    m.colorNode = Fn(() => {
      let col = v3(base).mul(texture3D(noise, positionLocal.div(rH * 2.2)).level(0).a.mul(0.5).add(0.75));
      if (bolts) {
        // A ring of bolts round the door's face.
        const q = uv().sub(0.5).mul(2), cap = step(0.5, abs(normalLocal.y));
        const ang = fract(atan(q.y, q.x).div(TAU).mul(bolts)).sub(0.5).mul(TAU / bolts * 0.85);
        const bolt = sstep(0.07, 0.045, length(vec2(ang, length(q).sub(0.82)))).mul(cap);
        col = col.mul(bolt.mul(0.9).add(1)).mul(float(1).sub(sstep(0.66, 0.68, length(q)).mul(sstep(0.71, 0.69, length(q))).mul(cap).mul(0.6)));
      }
      return vec4(steel(col, normalize(normalWorld), positionWorld), U.on);
    })();
    return m;
  };
  const hatch = new Group();
  const coaming = new Mesh(new TorusGeometry(rH * 1.02, rH * 0.07, 14, 96), metal(new Vector3(0.36, 0.40, 0.41)));
  coaming.position.copy(HD).multiplyScalar(Rw);
  coaming.quaternion.setFromUnitVectors(new Vector3(0, 0, 1), HD);
  const hinge = new Group();
  // The hinge sits on the far side, so the door swings away from the eye.
hinge.position.copy(HD).multiplyScalar(Rw * 1.004).addScaledVector(EAST, rH);
  hinge.quaternion.setFromRotationMatrix(new Matrix4().makeBasis(EAST, HD, new Vector3().crossVectors(EAST, HD)));
  const swing = new Group();
  hinge.add(swing);
  const door = new Mesh(new CylinderGeometry(rH, rH, rH * 0.12, 96), metal(new Vector3(0.44, 0.50, 0.50), 18));
  door.position.set(-rH, rH * 0.06, 0);
  const brass = metal(new Vector3(0.85, 0.58, 0.26));
  const wheel = new Mesh(new TorusGeometry(rH * 0.45, rH * 0.045, 10, 64), brass);
  wheel.rotation.x = Math.PI / 2;
  wheel.position.y = rH * 0.22;
  const spokes = [0, 1].map(k => { const b = new Mesh(new BoxGeometry(rH * 0.9, rH * 0.04, rH * 0.04), brass); b.rotation.y = k * Math.PI / 2; b.position.y = rH * 0.2; return b; });
  const hub = new Mesh(new CylinderGeometry(rH * 0.09, rH * 0.09, rH * 0.2, 24), brass);
  hub.position.y = rH * 0.14;
  door.add(wheel, ...spokes, hub);
  swing.add(door);
  // A ladder runs from the hatch down the dome to the flange.
  const rail = (off: number) => {
    const pts: Vector3[] = [];
    for (let k = 0; k <= 24; k++) {
      const la = (H_LAT - H_R * 1.5) * (1 - k / 24) + 0.01 * (k / 24), lo = H_LON + off;
      pts.push(new Vector3(Math.cos(la) * Math.sin(lo), Math.sin(la), Math.cos(la) * Math.cos(lo)).multiplyScalar(Rw * 1.012));
    }
    return new CatmullRomCurve3(pts);
  };
  const ladM = metal(new Vector3(0.40, 0.33, 0.28));
  const ladder = new Group();
  const railW = 0.03;
  for (const off of [-railW, railW]) ladder.add(new Mesh(new TubeGeometry(rail(off), 48, Rw * 0.0035, 8, false), ladM));
  for (let k = 1; k < 12; k++) {
    const a = rail(-railW).getPoint(k / 12), b = rail(railW).getPoint(k / 12);
    const rung = new Mesh(new CylinderGeometry(Rw * 0.0025, Rw * 0.0025, a.distanceTo(b), 6), ladM);
    rung.position.copy(a).add(b).multiplyScalar(0.5);
    rung.quaternion.setFromUnitVectors(new Vector3(0, 1, 0), b.clone().sub(a).normalize());
    ladder.add(rung);
  }
  hatch.add(coaming, hinge, ladder);
  for (const o of [coaming, door, wheel, hub, ...spokes, ...ladder.children]) (o as Mesh).renderOrder = 8;

  // The work lamp over the hatch, and the light that pours from the open hatch.
  const glowM = new SpriteNodeMaterial({ transparent: true, depthWrite: false, depthTest: true, blending: AdditiveBlending });
  glowM.positionNode = vec3(0);
  glowM.scaleNode = float(rH * 3.2);
  glowM.colorNode = Fn(() => {
    const r = length(uv().sub(0.5)).mul(2);
    return vec4(vec3(1.0, 0.82, 0.55).mul(sstep(0.16, 0.1, r).mul(1.2).add(exp(r.mul(r).mul(-9)).mul(0.25))).mul(flicker).mul(U.on), 1);
  })();
  const lamp = new Sprite(glowM);
  lamp.position.copy(LAMP);
  lamp.renderOrder = 9;
  const shaftM = new MeshBasicNodeMaterial({ transparent: true, depthWrite: false, depthTest: true, side: DoubleSide, blending: AdditiveBlending });
  shaftM.colorNode = Fn(() => {
    // v: 0 at the hatch, 1 at the shaft's far end; the sides fade as a beam does in water.
    const v = uv().y, V = normalize(cameraPosition.sub(positionWorld));
    const side = pow(abs(dot(normalize(normalWorld), V)), 2.5);
    const motes = texture3D(noise, vec3(uv().mul(vec2(6, 2)), U.t.mul(0.05))).level(0).g.mul(0.6).add(0.7);
    return vec4(vec3(1.0, 0.75, 0.45).mul(exp(v.mul(-3.2))).mul(side).mul(motes).mul(U.gush.mul(0.75).add(0.2)).mul(0.14).mul(U.sea), 1);
  })();
  const shaft = new Mesh(new CylinderGeometry(rH * 3.4, rH * 0.95, Rw * 0.9, 64, 1, true), shaftM);
  shaft.quaternion.setFromUnitVectors(new Vector3(0, 1, 0), HD);
  shaft.position.copy(HD).multiplyScalar(Rw + Rw * 0.45);
  shaft.renderOrder = 9;

  // The flange the dome is bolted to, and the sea floor round it.
  // ring: the flat ring lies in its own xy plane; the skirt stands round y.
  const flMat = (ring: boolean) => {
    const m = new MeshBasicNodeMaterial({ transparent: true, depthWrite: true, depthTest: true, side: DoubleSide });
    m.colorNode = Fn(() => {
      const P = positionLocal, xz = ring ? P.xy : P.xz, r = length(xz).div(Rw), ang = atan(xz.x, xz.y);
      const bolt = sstep(0.012, 0.007, length(vec2(fract(ang.div(TAU).mul(96)).sub(0.5).mul(TAU / 96), r.sub(1.07))));
      const col = vec3(0.34, 0.36, 0.35).mul(texture3D(noise, P.div(Rw * 0.3)).level(0).a.mul(0.5).add(0.75)).mul(bolt.mul(1.2).add(1));
      return vec4(steel(col, normalize(normalWorld), positionWorld), U.on);
    })();
    return m;
  };
  const flange = new Mesh(new RingGeometry(Rw * 0.995, Rw * 1.13, 384, 1), flMat(true));
  flange.rotation.x = -Math.PI / 2;
  const skirt = new Mesh(new CylinderGeometry(Rw * 1.13, Rw * 1.15, Rw * 0.05, 384, 1, true), flMat(false));
  skirt.position.y = -Rw * 0.025;
  // The flange draws before the dome, so the hatch never shows its far side.
  flange.renderOrder = skirt.renderOrder = 6;
  const bedM = new MeshBasicNodeMaterial({ transparent: true, depthWrite: true, depthTest: true, side: DoubleSide });
  bedM.colorNode = Fn(() => {
    const P = positionLocal, xz = vec2(P.x, P.y).div(Rw), r = length(xz);
    // Sand ripples, bent by a slow warp; dark close in, where the flange shades it.
    const warp = texture3D(noise, vec3(xz.mul(0.4), 0.7)).level(0).g.sub(0.5).mul(3);
    const sand = sin(xz.x.mul(38).add(xz.y.mul(9)).add(warp.mul(6))).mul(0.5).add(0.5);
    const lit = caustic(xz.mul(Rw)).mul(0.035).add(0.02).mul(sand.mul(0.45).add(0.55));
    const shade = sstep(1.13, 1.5, r);
    const col = vec3(0.45, 0.6, 0.55).mul(lit).mul(shade.mul(0.8).add(0.2));
    return vec4(mix(col, vec3(0.010, 0.035, 0.045), sstep(1.3, 3.2, r)), sstep(4.2, 2.4, r).mul(U.sea));
  })();
  const bed = new Mesh(new RingGeometry(Rw * 1.13, Rw * 7, 256, 12), bedM);
  bed.rotation.x = -Math.PI / 2;
  bed.position.y = -Rw * 0.05;
  bed.renderOrder = 5;

  // Bubbles: some leak from rivets all over the dome; a gush pours from the hatch.
  const rb = rng(7), BA: number[] = [], BB: number[] = [];
  for (let k = 0; k < LEAKS + GUSH; k++) {
    const fromHatch = k >= LEAKS;
    let p: Vector3;
    if (fromHatch) {
      const a = rb() * TAU, r = rH * (0.4 + 0.6 * Math.sqrt(rb()));
      p = HD.clone().multiplyScalar(Rw).addScaledVector(EAST, Math.cos(a) * r).addScaledVector(NORTH, Math.sin(a) * r);
    } else {
      const la = 0.08 + rb() * 1.2, lo = rb() * TAU;
      p = new Vector3(Math.cos(la) * Math.sin(lo), Math.sin(la), Math.cos(la) * Math.cos(lo)).multiplyScalar(Rw * 1.005);
    }
    BA.push(p.x, p.y, p.z, fromHatch ? 1 : 0);
    BB.push(fromHatch ? 3 + rb() * 2 : 6 + rb() * 9, rb(), 0.006 + 0.012 * rb() * rb(), rb() * 40);
  }
  const ba = instancedBufferAttribute(new InstancedBufferAttribute(new Float32Array(BA), 4));
  const bb = instancedBufferAttribute(new InstancedBufferAttribute(new Float32Array(BB), 4));
  const age = fract(U.t.div(bb.x).add(bb.y)), isH = ba.w;
  // Hatch bubbles pour as wide as the hatch stands.
  const gushAt = min(U.gush.add(0.06), 1);
  const wob = vec3(sin(age.mul(14).add(bb.w)), 0, cos(age.mul(11).add(bb.w))).mul(Rw * 0.012);
  const out = mix(normalize(ba.xyz).mul(age.mul(Rw * 0.03)), HDn.mul(age.mul(Rw * 0.25)), isH);
  const rise = mix(age.mul(Rw * 1.4), age.mul(age).mul(Rw * 1.1), isH);
  const bm = new SpriteNodeMaterial({ transparent: true, depthWrite: false, depthTest: true, blending: AdditiveBlending });
  bm.positionNode = ba.xyz.add(out).add(vec3(0, rise, 0)).add(wob);
  bm.scaleNode = bb.z.mul(Rw).mul(age.mul(0.6).add(1));
  const vB = varying(sstep(0, 0.04, age).mul(sstep(1, 0.75, age)).mul(mix(float(1), gushAt, isH))), vW = varying(isH.mul(float(1).sub(age)));
  bm.colorNode = Fn(() => {
    const q = uv().sub(0.5).mul(2), r = length(q);
    const rim = exp(sq(r.sub(0.8).div(0.12)).negate()), spec = sstep(0.22, 0.08, length(q.sub(vec2(-0.32, 0.34))));
    const tint = mix(vec3(0.6, 0.85, 1.0), vec3(1.0, 0.8, 0.55), vW);
    return vec4(tint.mul(rim.mul(0.1).add(spec.mul(0.22)).add(sstep(0.9, 0.7, r).mul(0.008))).mul(vB).mul(U.sea), 1);
  })();
  const bubbles = new Sprite(bm);
  bubbles.count = LEAKS + GUSH;
  bubbles.frustumCulled = false;
  bubbles.renderOrder = 9;

  // Motes in the water drift down and wrap round, as sea snow.
  const rm = rng(5), MA: number[] = [];
  for (let k = 0; k < SNOW; k++) MA.push(rm(), rm(), rm(), rm());
  const ma = instancedBufferAttribute(new InstancedBufferAttribute(new Float32Array(MA), 4));
  const box = vec3(ma.x, fract(ma.y.sub(U.t.mul(0.004).mul(ma.w.add(0.5)))), ma.z).sub(0.5).mul(vec3(6, 3.2, 6)).add(vec3(0, 1.2, 0));
  const mm = new SpriteNodeMaterial({ transparent: true, depthWrite: false, depthTest: true, blending: AdditiveBlending });
  mm.positionNode = box.add(vec3(sin(U.t.mul(0.2).add(ma.w.mul(30))), 0, 0).mul(0.05)).mul(Rw);
  mm.scaleNode = float(Rw * 0.008);
  // The dome is dry inside: no motes there.
  const vDry = varying(float(1).sub(sstep(1.04, 0.98, length(box)).mul(step(0, box.y))));
  mm.colorNode = Fn(() => {
    const r = length(uv().sub(0.5)).mul(2);
    return vec4(vec3(0.6, 0.85, 0.8).mul(exp(r.mul(r).mul(-5))).mul(0.05).mul(U.sea).mul(vDry), 1);
  })();
  const snow = new Sprite(mm);
  snow.count = SNOW;
  snow.frustumCulled = false;
  snow.renderOrder = 9;

  // Shafts of light slant down from the surface far above.
  const rr = rng(3), RA: number[] = [];
  for (let k = 0; k < RAYS; k++) { const a = rr() * TAU, r = (0.6 + rr() * 2.2) * Rw; RA.push(Math.cos(a) * r, Math.sin(a) * r, 0.4 + rr() * 0.6, rr()); }
  const ra = instancedBufferAttribute(new InstancedBufferAttribute(new Float32Array(RA), 4));
  const rm2 = new SpriteNodeMaterial({ transparent: true, depthWrite: false, depthTest: true, blending: AdditiveBlending });
  rm2.positionNode = vec3(ra.x.add(sin(U.t.mul(0.05).add(ra.w.mul(20))).mul(Rw * 0.15)), float(Rw * 1.6), ra.y);
  rm2.scaleNode = vec2(ra.z.mul(Rw * 0.35), float(Rw * 4));
  rm2.rotationNode = U.rayRot;
  rm2.colorNode = Fn(() => {
    const q = uv();
    const across = exp(sq(q.x.sub(0.5).div(0.2)).negate()), along = sstep(0, 0.5, q.y).mul(sstep(1, 0.8, q.y));
    const sway = sin(U.t.mul(0.3).add(ra.w.mul(9))).mul(0.3).add(0.7);
    return vec4(vec3(0.45, 0.8, 0.85).mul(across.mul(along).mul(sway).mul(0.012)).mul(U.sea), 1);
  })();
  const rays = new Sprite(rm2);
  rays.count = RAYS;
  rays.frustumCulled = false;
  rays.renderOrder = 5;

  // The sea itself: dark below, lit toward the surface.
  const sm = new SpriteNodeMaterial({ transparent: true, depthWrite: false, depthTest: false, blending: AdditiveBlending });
  const back = d.clone().multiplyScalar(-6 * Rw);
  sm.positionNode = v3(back);
  sm.scaleNode = float(60 * Rw);
  sm.colorNode = Fn(() => {
    const q = uv().sub(0.5), g = dot(q, U.upScr.xy).mul(6);
    const col = mix(vec3(0.0015, 0.006, 0.009), vec3(0.010, 0.036, 0.046), sstep(-0.6, 0.9, g));
    return vec4(col.mul(sstep(0.5, 0.35, length(q))).mul(U.sea), 1);
  })();
  const sea = new Sprite(sm);
  sea.frustumCulled = false;
  sea.renderOrder = 5;

  // The dome's frame: y along its axis; it leans as the eye pulls back.
  const pivot = new Group();
  pivot.add(inner, outer, waters, heaven, hatch, lamp, shaft, flange, skirt, bed, bubbles, snow, rays);
  const group = new Group();
  group.add(sea, pivot);
  const outside = [outer, hatch, lamp, shaft, flange, skirt, bed, bubbles, snow, rays, sea];
  const Y = new Vector3(), Z = new Vector3(), m4 = new Matrix4(), m5 = new Matrix4(), tmp = new Vector3();
  const cR = new Vector3(), cU = new Vector3(), cB = new Vector3(), fwd = new Vector3(), Hn = new Vector3(), Ht = new Vector3();
  const q0 = new Quaternion(), q1 = new Quaternion(), qa = new Quaternion(), qp = new Quaternion();
  // The hatch's own frame: east, north and out, as the columns of a basis.
  const hatchBasisT = new Matrix4().makeBasis(EAST, NORTH, HD).transpose();
  let openT = -1;
  const frame = (cam) => {
    const f = U.fade.value, t = U.t.value, p = U.deep.value;
    const th = LEAN * ss(0.1, 0.75, f);
    Y.copy(d).multiplyScalar(Math.cos(th)).addScaledVector(u, Math.sin(th));
    Z.crossVectors(rt, Y);
    q0.setFromRotationMatrix(m4.makeBasis(rt, Y, Z));
    // The fly-in: the dome turns its hatch to the eye, comes on, and the eye passes in.
    cam.updateMatrixWorld();
    cR.setFromMatrixColumn(cam.matrixWorld, 0).normalize();
    cU.setFromMatrixColumn(cam.matrixWorld, 1).normalize();
    cB.setFromMatrixColumn(cam.matrixWorld, 2).normalize();
    fwd.copy(cB).negate();
    q1.setFromRotationMatrix(m5.makeBasis(cR, cU, cB).multiply(hatchBasisT));
    const s = ss(0, 0.45, p);
    qa.slerpQuaternions(q0, q1, s);
    Hn.copy(HD).multiplyScalar(Rw).applyQuaternion(qa);
    // The approach runs on a log scale, so the hatch grows at an even pace.
    const Ln = Math.max(tmp.copy(Hn).sub(cam.position).dot(fwd), 0.3 * Rw);
    const Da = Ln * Math.pow(0.25 * Rw / Ln, ss(0.1, 0.75, p));
    const D = Da + (-IN * Rw - Da) * ss(0.65, 0.88, p);
    Ht.copy(cam.position).addScaledVector(fwd, D).sub(Hn).multiplyScalar(s).add(Hn);
    // Inside, the eye looks up into the vault.
    qp.setFromAxisAngle(cR, -LOOK * ss(0.8, 1, p));
    pivot.quaternion.copy(qp).multiply(qa);
    pivot.position.copy(Ht).sub(Hn).sub(cam.position).applyQuaternion(qp).add(cam.position);
    pivot.updateMatrixWorld(true);
    U.up.value.set(0, 1, 0).applyQuaternion(pivot.quaternion);
    U.ax.value.set(1, 0, 0).applyQuaternion(pivot.quaternion);
    U.az.value.set(0, 0, 1).applyQuaternion(pivot.quaternion);
    U.piv.value.copy(pivot.position);
    U.camL.value.copy(cam.position).applyMatrix4(m4.copy(pivot.matrixWorld).invert());
    // The frame keeps no depth: inside the dome, only the inside draws.
    const inside = U.camL.value.length() < Rw;
    heaven.visible = inside;
    for (const o of outside) o.visible = !inside;
    U.on.value = ss(0, 0.25, f);
    U.sea.value = ss(0.2, 0.7, f);
    // The hatch stands ajar; the zoom swings it wide, it overshoots a little and settles.
    const g = ss(0.08, 0.45, p);
    if (g > 0.97 && openT < 0) openT = t;
    else if (g < 0.9) openT = -1;
    const dt = openT < 0 ? -1 : t - openT;
    const kick = dt >= 0 && dt < 3 ? 0.07 * Math.sin(dt * 9) * Math.exp(-dt * 2.2) : 0;
    U.gush.value = g;
    swing.rotation.z = -(0.2 + 1.15 * g + kick + 0.02 * Math.sin(t * 0.7));
    U.hatch.value.copy(HD).multiplyScalar(Rw).applyMatrix4(pivot.matrixWorld);
    U.lamp.value.copy(LAMP).applyMatrix4(pivot.matrixWorld);
    // Up, on the screen: the sea's light, and the shafts' slant.
    tmp.copy(U.up.value).transformDirection(cam.matrixWorldInverse);
    U.upScr.value.set(tmp.x, tmp.y, 0).normalize();
    U.rayRot.value = Math.atan2(-tmp.x, tmp.y);
  };
  // The dome hides the hall; its plates take the hall's place.
  return { id: 'firmament', group, U, frame, hideMirror: true };
}
