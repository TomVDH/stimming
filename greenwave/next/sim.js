// Green wave sim: a two-way boulevard, one lane each way, ten signalled crossings.
// Cars run the Intelligent Driver Model in their lane and stop for red.
// Each crossing runs one cycle for both directions, shifted by the offset times its place.
// Half a cycle of offset gives both directions a wave.
// Metres. Outbound runs away from the camera along -z; inbound comes back along +z.

export const LANE_W = 3.5;
export const MEDIAN = 9;
// Kerb to kerb, half: median half, the lane, a parking strip.
export const PARK = 2.2;
export const HALF = MEDIAN / 2 + LANE_W + PARK;
export const CROSSINGS = 10;
export const SPACING = 125;
// The first stop line, and the two ends of the boulevard.
export const Z0 = -60, Z_IN = 120, Z_OUT = Z0 - SPACING * (CROSSINGS - 1) - 260;
export const CROSS_W = 14;
// The cycle: avenue green, amber, all-red, then the side street, its amber, all-red.
export const CYCLE = 36, GREEN = 20, AMBER = 3, SIDE_GREEN = 9, SIDE_AMBER = 2;
// Zone 30: 8.33 m/s. A block takes 15 s, plus a start-up allowance.
export const V_WAVE = 30 / 3.6;
export const IDEAL = CYCLE / 2;
export const MAX_CARS = 360, MAX_SIDE = 80;
const P = { T: 1.2, s0: 2.0, a: 1.6, b: 2.4 };
const SUB = 1 / 60;
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
// The outbound stop line of crossing i; the inbound one is CROSS_W further out.
export const stopZ = i => Z0 - i * SPACING;

// Lane 0 runs out on the right of the median; lane 1 comes back on the left.
export const LANES = [
  { dir: 1, x: MEDIAN / 2 + LANE_W / 2 },
  { dir: -1, x: -(MEDIAN / 2 + LANE_W / 2) },
];
// A car's distance along its lane, as z.
export const laneZ = (dir, u) => dir > 0 ? Z_IN - u : Z_OUT + u;
// The stop lines of one direction, in lane distance, first met first.
export function stopLines(dir) {
  const out = [];
  for (let i = 0; i < CROSSINGS; i++) out.push({ i, u: dir > 0 ? Z_IN - stopZ(i) : stopZ(i) - CROSS_W - Z_OUT });
  return out.sort((a, b) => a.u - b.u);
}

function rng(seed) {
  let s = seed >>> 0;
  return () => { s = (s + 0x6d2b79f5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

export function makeSim({ warm = 240 } = {}) {
  const rand = rng(375);
  const LEN = Z_IN - Z_OUT;
  // Each lane holds its cars front first (largest u first).
  const lanes = LANES.map((L, k) => ({ ...L, k, cars: [], stops: stopLines(L.dir), acc: rand() }));
  const side = [];
  let t = 0, nextId = 0, offset = IDEAL, flow = 0.55;
  const sideGates = Array.from({ length: CROSSINGS }, () => ({ acc: rand() }));
  const events = [];

  // The avenue's light at crossing i at time tt: 0 green, 1 amber, 2 red.
  function light(i, tt = t) {
    const ph = (((tt - i * offset) % CYCLE) + CYCLE) % CYCLE;
    return ph < GREEN ? 0 : ph < GREEN + AMBER ? 1 : 2;
  }
  // The side street runs while the avenue is red, between one second of all-red at each end.
  function sideLight(i, tt = t) {
    const ph = (((tt - i * offset) % CYCLE) + CYCLE) % CYCLE;
    const g0 = GREEN + AMBER + 1;
    return ph >= g0 && ph < g0 + SIDE_GREEN ? 0 : ph >= g0 + SIDE_GREEN && ph < g0 + SIDE_GREEN + SIDE_AMBER ? 1 : 2;
  }

  function makeCar(lane, u, v) {
    const len = 4.2 + 0.7 * rand();
    return {
      id: nextId++, lane: lane.k, dir: lane.dir, u, z: laneZ(lane.dir, u), v, acc: 0, len,
      T: P.T * (0.9 + 0.2 * rand()), a: P.a * (0.85 + 0.3 * rand()),
      // Drivers aim a little over or under the limit.
      v0: V_WAVE * (0.96 + 0.1 * rand()),
      paint: Math.floor(rand() * 9), lamp: 0, braking: false, stop: 0, held: false, fade: 0, go: -1,
    };
  }

  // The next red stop line ahead of a car, as a gap; amber stops only a car that can stop.
  function stopGap(c, lane) {
    const front = c.u + c.len / 2;
    for (const s of lane.stops) {
      const d = s.u - front;
      if (d < -0.5) continue;
      if (d > 220) return 1e9;
      const L = light(s.i);
      if (L === 0) { c.go = -1; continue; }
      if (L === 1) {
        if (c.go === s.i) continue;
        // On amber: stop if a firm brake does it, else go through.
        if (c.v * c.v / (2 * 3.4) < d) return d;
        c.go = s.i;
        continue;
      }
      if (c.go === s.i && d < 6) continue;
      // A moving car rolls on when the light turns green before it arrives.
      if (c.v > 2 && light(s.i, t + d / c.v + 0.3) === 0 && d > c.v * c.v / (2 * 3.4)) continue;
      return d;
    }
    return 1e9;
  }

  function sub(dt) {
    for (const lane of lanes) {
      const cars = lane.cars;
      for (let k = 0; k < cars.length; k++) {
        const c = cars[k], lead = cars[k - 1];
        let s = 1e9, vl = c.v;
        if (lead) { s = lead.u - c.u - (c.len + lead.len) / 2; vl = lead.v; }
        const sg = stopGap(c, lane);
        let dv = c.v - vl;
        if (sg < s) { s = sg; dv = c.v; }
        const ss = P.s0 + Math.max(0, c.v * c.T + c.v * dv / (2 * Math.sqrt(c.a * P.b)));
        let a = c.a * (1 - (c.v / c.v0) ** 4 - (s < 1e8 ? (ss / Math.max(0.3, s)) ** 2 : 0));
        if (c.held || c.stop > 0) a = Math.min(a, c.v > 0.01 ? -7 : -c.v / dt);
        c.acc = clamp(a, -8, c.a);
      }
      for (const c of cars) {
        c.v = Math.max(0, c.v + c.acc * dt);
        c.u += c.v * dt;
        c.z = laneZ(c.dir, c.u);
        if (c.stop > 0 && c.v < 0.05 && !c.held) c.stop -= dt / 0.8;
        const want = c.acc < -1.0 || c.v < 0.6 ? 1 : 0;
        if (want && !c.braking) events.push({ type: 'brake', id: c.id, z: c.z, lane: c.lane, hard: clamp(-c.acc / 6, 0, 1) });
        c.braking = !!want;
        c.lamp = want ? Math.min(1, c.lamp + dt / 0.06) : Math.max(0, c.lamp - dt / 0.2);
        c.fade = Math.min(1, c.fade + dt / 0.6);
      }
      while (cars.length && cars[0].u > LEN) cars.shift();
      // New cars come in at the lane's start, in loose bunches.
      lane.acc += (0.1 + 0.3 * flow) * (0.8 + 0.4 * Math.sin(t * 0.21 + lane.k * 2.1)) * dt;
      if (lane.acc >= 1) {
        const back = cars[cars.length - 1];
        if (!(back && back.u < back.len + 10)) {
          lane.acc = Math.min(lane.acc - 1, 2);
          if (lanes.reduce((n, l) => n + l.cars.length, 0) < MAX_CARS) cars.push(makeCar(lane, 0, back ? Math.min(back.v + 1, V_WAVE) : V_WAVE));
        }
      }
    }
    // Side-street cars: they cross when their light is green, for life in the picture.
    for (let i = 0; i < CROSSINGS; i++) {
      const g = sideGates[i];
      g.acc += 0.06 * dt * (0.5 + flow);
      if (g.acc >= 1 && side.length < MAX_SIDE) {
        g.acc -= 1;
        const dir = rand() < 0.5 ? 1 : -1;
        side.push({ id: nextId++, i, dir, x: -dir * 140, v: V_WAVE, len: 4.4, paint: Math.floor(rand() * 9), lamp: 0, fade: 0 });
      }
    }
    const kerb = HALF + 1;
    for (const c of side) {
      const L = sideLight(c.i);
      // Distance from the car's front to its stop line.
      const front = c.x + c.dir * c.len / 2, stopX = -c.dir * (kerb + 1), d = c.dir * (stopX - front);
      let s = 1e9;
      for (const o of side) if (o !== c && o.i === c.i && o.dir === c.dir && c.dir * (o.x - c.x) > 0) s = Math.min(s, c.dir * (o.x - c.x) - (o.len + c.len) / 2);
      if (L !== 0 && d > -0.5 && d < 120 && !(L === 1 && c.v * c.v / 6.8 > d)) s = Math.min(s, d);
      const ss = P.s0 + c.v * 1.2;
      const a = 1.6 * (1 - (c.v / V_WAVE) ** 4 - (s < 1e8 ? (ss / Math.max(0.3, s)) ** 2 : 0));
      c.v = Math.max(0, c.v + clamp(a, -8, 1.6) * dt);
      c.x += c.dir * c.v * dt;
      c.lamp = a < -1 || c.v < 0.6 ? Math.min(1, c.lamp + dt / 0.06) : Math.max(0, c.lamp - dt / 0.2);
      c.fade = Math.min(1, c.fade + dt / 0.6);
    }
    for (let k = side.length - 1; k >= 0; k--) if (Math.abs(side[k].x) > 150) side.splice(k, 1);
    t += dt;
  }

  // A first picture: the boulevard already full of traffic.
  for (let k = 0; k < warm * 60; k++) sub(SUB);
  events.length = 0;

  return {
    lanes, side,
    get t() { return t; },
    get offset() { return offset; },
    set offset(v) { offset = clamp(v, 0, CYCLE); },
    get flow() { return flow; },
    set flow(v) { flow = clamp(v, 0, 1); },
    light, sideLight,
    *cars() { for (const l of lanes) yield* l.cars; },
    // Cars standing past their first crossing, per lane.
    stoppedIn(k) { const l = lanes[k], u0 = l.stops[0].u; let n = 0; for (const c of l.cars) if (c.v < 1 && c.u > u0) n++; return n; },
    step(dt) { let left = dt; while (left > 1e-6) { const h = Math.min(SUB, left); sub(h); left -= h; } },
    brake(id, held) {
      for (const c of this.cars()) if (c.id === id) { c.stop = 1; c.held = !!held; return c; }
      return null;
    },
    release(id) { for (const c of this.cars()) if (c.id === id) { c.held = false; c.stop = Math.max(c.stop, 0.01); } },
    takeEvents() { return events.splice(0); },
  };
}
