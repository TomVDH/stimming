/* ---------- shells ---------- */
import * as THREE from 'three';
import { type Triple } from '../values.ts';
import { rnd } from '../util.ts';
import { type ShellFunction, type Vec } from '../types.ts';
import { posAt, velAt, writeStar } from '../fx/sparks.ts';
import { addLight, lightK } from '../fx/lights.ts';
export const RED = 0, GREEN = 1, BLUE = 2, GOLD = 3, WHITE = 4, PURPLE = 5, ORANGE = 6, AQUA = 7, PINK = 8;
export const COLOURS = [RED, GREEN, BLUE, GOLD, WHITE, PURPLE, ORANGE, AQUA, PINK];
export const STROBE = 1, WILLOW = 2, COMET = 3, FISH = 4, GLITTER = 5;
export const v = new THREE.Vector3(), p = new THREE.Vector3(), q = new THREE.Vector3();
// Two unit vectors at right angles to a, and to each other.
export function basis(a: Vec): [Vec, Vec] {
  const u = new THREE.Vector3(Math.abs(a.y) < 0.9 ? 0 : 1, Math.abs(a.y) < 0.9 ? 1 : 0, 0).cross(a).normalize();
  return [u, a.clone().cross(u).normalize()];
}
export const blueish = (r: number) => (r === BLUE ? 0.7 : r === WHITE ? 0.8 : 1);
// The stepper's list; Barrage fires a fan of small shells.
export const SHELL_LIST: [string, string][] = [['mix', 'Mix'], ['peony', 'Peony'], ['chrysanthemum', 'Chrysanthemum'], ['willow', 'Willow'], ['palm', 'Palm'],
  ['kamuro', 'Kamuro'], ['crossette', 'Crossette'], ['ring', 'Ring'], ['saturn', 'Saturn'], ['pistil', 'Pistil'], ['strobe', 'Strobe'],
  ['crackle', 'Crackle'], ['fish', 'Fish'], ['heart', 'Heart'], ['galaxy', 'Galaxy'], ['cascade', 'Cascade'], ['barrage', 'Barrage'], ['supernova', 'Supernova'],
  ['smiley', 'Smiley'], ['rainbow', 'Rainbow'], ['butterfly', 'Butterfly'], ['star', 'Star'], ['cube', 'Cube'], ['jelly', 'Jellyfish'], ['swarm', 'Swarm']];
// Mix picks the classics often and the wild ones now and then.
export const MIX = ['peony', 'peony', 'chrysanthemum', 'chrysanthemum', 'willow', 'palm', 'kamuro', 'crossette', 'ring', 'saturn', 'pistil',
  'strobe', 'crackle', 'fish', 'heart', 'galaxy', 'cascade', 'barrage', 'supernova', 'smiley', 'rainbow', 'butterfly', 'star', 'cube', 'jelly', 'swarm'];

export const pick = <T>(list: T[]): T => list[Math.floor(rnd() * list.length)];
// The i-th of n directions spread evenly over the sphere.
export function sphereDir(i: number, n: number, out: Vec) {
  const y = 1 - (2 * (i + 0.5)) / n, r = Math.sqrt(1 - y * y), th = i * 2.39996 + rnd() * 0.3;
  return out.set(Math.cos(th) * r, y, Math.sin(th) * r);
}
// A plane that faces the shore, with a random tilt.
export const facing = (tilt = 1.6) => basis(new THREE.Vector3((rnd() - 0.5) * tilt, (rnd() - 0.5) * tilt, 1).normalize());
// A full sphere of stars at one speed, with a little jitter.
// Less drag lets burnt stars fall; a wide life spread makes them die out at random.
export function sphere(pos: Vec, t0: number, n: number, speed: number, k: number, ramp: number, life: number, trail: number, size: number, kind = 0, gain = 1, ramp2 = -1) {
  for (let i = 0; i < n; i++) writeStar(pos, t0, sphereDir(i, n, v).multiplyScalar(speed * 0.8 * (0.94 + rnd() * 0.12)), k * 0.78, ramp, life * 1.35 * (0.55 + rnd() * 0.9), trail, size * (0.85 + rnd() * 0.3), kind, gain, ramp2);
}
// Each shell writes its stars and returns its light: [ramp, gain].
export const SHELLS: Record<string, ShellFunction> = {
  peony(pos, t0, cal, s) {
    const r = pick([RED, GREEN, BLUE, GOLD, PURPLE, ORANGE, PINK]);
    sphere(pos, t0, Math.round(100 + 70 * cal), (70 + 45 * cal) * s, 1.6, r, 1.85, 0.22, 1.5);
    return [r, blueish(r)];
  },
  chrysanthemum(pos, t0, cal, s) {
    const a = pick(COLOURS), b = pick(COLOURS.filter(c => c !== a));
    sphere(pos, t0, Math.round(110 + 70 * cal), (75 + 45 * cal) * s, 1.3, a, 2.3, 0.55, 1.2, 0, 1, b);
    return [a, blueish(a)];
  },
  willow(pos, t0, cal, s) {
    sphere(pos, t0, Math.round(70 + 50 * cal), (55 + 35 * cal) * s, 2.2, GOLD, 4.5, 1.2, 1.15, WILLOW, 0.8);
    return [GOLD, 0.9];
  },
  palm(pos, t0, cal, s) {
    // A few heavy comets fan out and droop like fronds.
    const n = Math.round(7 + 2 * cal);
    for (let i = 0; i < n; i++) {
      const th = (i / n) * Math.PI * 2 + rnd() * 0.3;
      v.set(Math.cos(th), 0.35 + rnd() * 0.5, Math.sin(th) * 0.6).normalize().multiplyScalar((60 + 30 * cal) * s);
      writeStar(pos, t0, v, 0.9, GOLD, 2.8 + rnd() * 0.5, 0.9, 3.2, WILLOW, 1.1);
    }
    sphere(pos, t0, 40, 25 * s, 2.5, GOLD, 1.5, 0.3, 1.0, GLITTER, 0.6);
    return [GOLD, 0.8];
  },
  kamuro(pos, t0, cal, s) {
    // Dense gold glitter that hangs like a crown.
    sphere(pos, t0, Math.round(160 + 70 * cal), (60 + 40 * cal) * s, 2.6, GOLD, 4.0, 0.9, 1.1, GLITTER, 0.7);
    return [GOLD, 0.9];
  },
  crossette(pos, t0, cal, s) {
    const ramp = pick([GREEN, RED, WHITE, AQUA]), n = Math.round(14 + 6 * cal), speed = (60 + 35 * cal) * s;
    let splitAt = 0;
    for (let i = 0; i < n; i++) {
      const v0 = sphereDir(i, n, new THREE.Vector3()).multiplyScalar(speed * (0.95 + rnd() * 0.1));
      const split = 0.55 + rnd() * 0.25;
      splitAt += split / n;
      // The parent burns gold and ends at the split.
      writeStar(pos, t0, v0, 1.2, GOLD, split, 0.3, 1.6);
      posAt(pos, v0, 1.2, split, p);
      velAt(v0, 1.2, split, q);
      // Four children leave the split at right angles to the parent.
      const [u, w] = basis(q.clone().normalize());
      for (const d of [u, w, u.clone().negate(), w.clone().negate()]) {
        writeStar(p, t0 + split, v.copy(q).multiplyScalar(0.4).addScaledVector(d, 40 * s), 1.4, ramp, 1.2 + rnd() * 0.7, 0.18, 1.2);
      }
    }
    addLight(pos, ramp, t0 + splitAt, 0.5 * lightK(cal));
    return [GOLD, 0.6];
  },
  ring(pos, t0, cal, s) {
    const r = pick(COLOURS);
    ring(pos, t0, Math.round(60 + 30 * cal), (70 + 45 * cal) * s, r, facing());
    return [r, blueish(r) * 0.8];
  },
  saturn(pos, t0, cal, s) {
    const a = pick(COLOURS), b = pick(COLOURS.filter(c => c !== a));
    sphere(pos, t0, Math.round(80 + 30 * cal), (50 + 30 * cal) * s, 1.6, a, 1.8, 0.2, 1.4);
    ring(pos, t0, Math.round(70 + 30 * cal), (90 + 55 * cal) * s, b, facing(1.2));
    return [a, blueish(a)];
  },
  pistil(pos, t0, cal, s) {
    // A core of one colour inside a shell of another.
    const a = pick(COLOURS), b = pick(COLOURS.filter(c => c !== a));
    sphere(pos, t0, Math.round(50 + 20 * cal), (30 + 18 * cal) * s, 1.6, a, 1.6, 0.15, 1.6);
    sphere(pos, t0, Math.round(110 + 60 * cal), (75 + 45 * cal) * s, 1.6, b, 1.9, 0.25, 1.4);
    return [b, blueish(b)];
  },
  strobe(pos, t0, cal, s) {
    sphere(pos, t0, Math.round(70 + 40 * cal), (60 + 40 * cal) * s, 2.0, WHITE, 2.7, 0.06, 1.7, STROBE);
    return [WHITE, 0.8];
  },
  crackle(pos, t0, cal, s) {
    // Gold stars burn out, then each pops in a few white cracks.
    const n = Math.round(60 + 25 * cal), speed = (55 + 35 * cal) * s;
    for (let i = 0; i < n; i++) {
      const v0 = sphereDir(i, n, new THREE.Vector3()).multiplyScalar(speed * (0.9 + rnd() * 0.2));
      writeStar(pos, t0, v0, 1.6, GOLD, 0.9, 0.25, 1.2);
      for (let j = 0; j < 4; j++) {
        const tp = 0.9 + rnd() * 0.7;
        posAt(pos, v0, 1.6, tp, p);
        writeStar(p, t0 + tp, q.set(rnd() - 0.5, rnd() - 0.5, rnd() - 0.5).multiplyScalar(20), 3, WHITE, 0.07 + rnd() * 0.06, 0.02, 2.4, 0, 1.4);
      }
    }
    addLight(pos, WHITE, t0 + 1.2, 0.35 * lightK(cal));
    return [GOLD, 0.7];
  },
  fish(pos, t0, cal, s) {
    // Stars that swim off in wriggles.
    sphere(pos, t0, Math.round(50 + 25 * cal), (45 + 25 * cal) * s, 1.5, pick([WHITE, GOLD, AQUA]), 2.6, 0.4, 1.3, FISH);
    return [WHITE, 0.6];
  },
  heart(pos, t0, cal, s) {
    const r = pick([PINK, RED]), n = Math.round(80 + 30 * cal), speed = (55 + 30 * cal) * s;
    const u = new THREE.Vector3(1, 0, 0), w = new THREE.Vector3(0, 1, 0).applyAxisAngle(u, (rnd() - 0.5) * 0.4);
    for (let i = 0; i < n; i++) {
      const t = (i / n) * Math.PI * 2;
      const hx = Math.pow(Math.sin(t), 3), hy = (13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t)) / 16;
      v.copy(u).multiplyScalar(hx).addScaledVector(w, hy).multiplyScalar(speed);
      writeStar(pos, t0, v.multiplyScalar(0.8), 1.25, r, 2.7 * (0.7 + rnd() * 0.6), 0.15, 1.6);
    }
    return [r, 1];
  },
  galaxy(pos, t0, cal, s) {
    // Three spiral arms that spin out from a white core.
    const [u, w] = facing(0.9), n = Math.round(200 + 80 * cal), speed = (85 + 50 * cal) * s;
    for (let i = 0; i < n; i++) {
      const arm = i % 3, r = Math.pow(rnd(), 0.6), ang = (arm * Math.PI * 2) / 3 + r * 3.4 + (rnd() - 0.5) * 0.35;
      const c = Math.cos(ang), sn = Math.sin(ang);
      v.copy(u).multiplyScalar(c).addScaledVector(w, sn).multiplyScalar(speed * r)
        .addScaledVector(u, -sn * speed * 0.35 * r).addScaledVector(w, c * speed * 0.35 * r);
      writeStar(pos, t0, v.multiplyScalar(0.8), 1.2, r < 0.25 ? WHITE : AQUA, 3.2 * (0.6 + rnd() * 0.8), 0.25, 1.3, 0, 1, r < 0.25 ? -1 : PURPLE);
    }
    return [AQUA, 1];
  },
  cascade(pos, t0, cal, s) {
    // Three breaks, each wider and a new colour.
    const cols = [pick(COLOURS), pick(COLOURS), pick(COLOURS)];
    cols.forEach((c, i) => {
      sphere(pos, t0 + i * 0.55, Math.round(70 + 30 * cal), (45 + 30 * cal) * s * (1 + i * 0.45), 1.6, c, 1.7, 0.2, 1.3);
      if (i) addLight(pos, c, t0 + i * 0.55, 0.7 * lightK(cal));
    });
    return [cols[0], 0.8];
  },
  // Pattern shells: points on a flat figure that faces the shore.
  smiley(pos, t0, cal, s) {
    const sp = (60 + 30 * cal) * s, pts: Triple[] = [];
    for (let i = 0; i < 64; i++) { const a = (i / 64) * Math.PI * 2; pts.push([Math.cos(a), Math.sin(a), GOLD]); }
    for (const ex of [-0.36, 0.36]) for (let i = 0; i < 9; i++) { const a = (i / 9) * Math.PI * 2; pts.push([ex + 0.09 * Math.cos(a), 0.3 + 0.12 * Math.sin(a), AQUA]); }
    for (let i = 0; i <= 22; i++) { const a = Math.PI * (1.15 + 0.7 * (i / 22)); pts.push([0.58 * Math.cos(a), -0.02 + 0.58 * Math.sin(a), PINK]); }
    figure(pos, t0, pts, sp, 2.6);
    return [GOLD, 0.9];
  },
  rainbow(pos, t0, cal, s) {
    const sp = (70 + 35 * cal) * s, pts: Triple[] = [], cols = [RED, ORANGE, GOLD, GREEN, BLUE, PURPLE];
    cols.forEach((c, k) => { const r = 1 - k * 0.075; for (let i = 0; i <= 34; i++) { const a = Math.PI * (i / 34); pts.push([r * Math.cos(a), r * Math.sin(a) - 0.35, c]); } });
    figure(pos, t0, pts, sp, 2.8);
    return [GOLD, 1];
  },
  butterfly(pos, t0, cal, s) {
    // Two big upper wings, two small lower ones, a body and antennae.
    const sp = (60 + 30 * cal) * s, pts: Triple[] = [];
    const lobe = (cx: number, cy: number, rx: number, ry: number, tilt: number, c: number, n: number) => {
      for (let i = 0; i < n; i++) {
        const a = (i / n) * Math.PI * 2, x = rx * Math.cos(a), y = ry * Math.sin(a);
        pts.push([cx + x * Math.cos(tilt) - y * Math.sin(tilt), cy + x * Math.sin(tilt) + y * Math.cos(tilt), c]);
      }
    };
    for (const sd of [-1, 1]) {
      lobe(sd * 0.48, 0.24, 0.44, 0.34, sd * 0.5, PINK, 34);
      lobe(sd * 0.34, -0.34, 0.26, 0.22, -sd * 0.6, PURPLE, 22);
      for (let i = 0; i <= 5; i++) pts.push([sd * (0.04 + i * 0.05), 0.5 + i * 0.07, GOLD]);
    }
    for (let i = 0; i <= 10; i++) pts.push([0, -0.5 + i * 0.1, GOLD]);
    figure(pos, t0, pts, sp, 2.6);
    return [PINK, 1];
  },
  star(pos, t0, cal, s) {
    const sp = (65 + 35 * cal) * s, pts: Triple[] = [], c = pick([GOLD, WHITE, AQUA]);
    const V = Array.from({ length: 10 }, (_, k) => { const a = Math.PI / 2 + (k * Math.PI) / 5, r = k % 2 ? 0.42 : 1; return [r * Math.cos(a), r * Math.sin(a)]; });
    for (let k = 0; k < 10; k++) for (let i = 0; i < 9; i++) {
      const [ax, ay] = V[k], [bx, by] = V[(k + 1) % 10], f = i / 9;
      pts.push([ax + (bx - ax) * f, ay + (by - ay) * f, c]);
    }
    figure(pos, t0, pts, sp, 2.5);
    sphere(pos, t0, 30, 14 * s, 1.8, WHITE, 1.4, 0.15, 1.4);
    return [c, blueish(c)];
  },
  cube(pos, t0, cal, s) {
    // Stars along the twelve edges of a cube, turned at random.
    const sp = (55 + 30 * cal) * s, c = pick([WHITE, AQUA, GREEN]);
    const rot = new THREE.Quaternion().setFromEuler(new THREE.Euler(0.4 + rnd() * 0.5, 0.5 + rnd() * 0.6, rnd() * 0.4));
    for (let e = 0; e < 12; e++) {
      const ax = e >> 2, a = (e & 1) * 2 - 1, b = (e & 2) - 1;
      for (let i = 0; i <= 10; i++) {
        const t = (i / 10) * 2 - 1, p3: Triple = ax === 0 ? [t, a, b] : ax === 1 ? [a, t, b] : [a, b, t];
        v.set(...p3).multiplyScalar(0.62).applyQuaternion(rot).multiplyScalar(sp);
        writeStar(pos, t0, v, 1.25, c, 2.6 * (0.8 + rnd() * 0.4), 0.15, 1.5);
      }
    }
    return [c, blueish(c)];
  },
  jelly(pos, t0, cal, s) {
    // A glowing dome; tentacles drip from points on its rim as it spreads.
    const sp = (55 + 30 * cal) * s, n = Math.round(120 + 40 * cal), rim = new THREE.Vector3();
    for (let i = 0; i < n; i++) {
      sphereDir(i, n, v);
      if (v.y < 0.05) continue;
      writeStar(pos, t0, v.multiplyScalar(sp * 0.8), 1.4, i % 3 ? AQUA : PURPLE, 2.2 * (0.7 + rnd() * 0.6), 0.2, 1.4, 0, 1, PINK);
    }
    for (let k = 0; k < 10; k++) {
      const a = (k / 10) * Math.PI * 2;
      rim.set(Math.cos(a), 0.08, Math.sin(a) * 0.6).normalize().multiplyScalar(sp * 0.8);
      for (let j = 0; j < 16; j++) {
        const tj = 0.15 + j * 0.1;
        posAt(pos, rim, 1.4, tj, p);
        writeStar(p, t0 + tj, q.set((rnd() - 0.5) * 2, -6 - rnd() * 3, (rnd() - 0.5) * 2), 0.6, PINK, 2.8 + rnd() * 0.8, 1.1, 1.0, GLITTER, 0.7);
      }
    }
    return [AQUA, 1];
  },
  swarm(pos, t0, cal, s) {
    // A cloud of gold bees that wriggle off in every direction.
    sphere(pos, t0, Math.round(90 + 40 * cal), (35 + 20 * cal) * s, 1.3, GOLD, 3.2, 0.25, 1.1, FISH, 0.9);
    sphere(pos, t0, 30, 12 * s, 2.0, ORANGE, 1.2, 0.1, 1.4);
    return [GOLD, 0.7];
  },
  supernova(pos, t0, cal, s) {
    // A huge white flash; every star splits into three colours, then glitter hangs.
    const n = Math.round(150 + 60 * cal), speed = (120 + 60 * cal) * s;
    for (let i = 0; i < n; i++) {
      const v0 = sphereDir(i, n, new THREE.Vector3()).multiplyScalar(speed * (0.9 + rnd() * 0.2));
      const split = 0.8 + rnd() * 0.3;
      writeStar(pos, t0, v0, 1.3, WHITE, split, 0.35, 2.0, 0, 1.3);
      posAt(pos, v0, 1.3, split, p);
      velAt(v0, 1.3, split, q);
      for (let j = 0; j < 3; j++) {
        writeStar(p, t0 + split, v.set(rnd() - 0.5, rnd() - 0.5, rnd() - 0.5).multiplyScalar(55 * s).addScaledVector(q, 0.5), 1.35, pick(COLOURS), 1.6 + rnd() * 1.4, 0.25, 1.3);
      }
    }
    sphere(pos, t0 + 0.4, 220, speed * 0.5, 2.4, GOLD, 4.2, 0.8, 1.0, GLITTER, 0.6);
    addLight(pos, pick(COLOURS), t0 + 0.95, 1.5 * lightK(cal));
    return [WHITE, 4];
  },
};
// A flat figure facing the shore: each point is x, y and a colour ramp.
// Drag slows the stars, so the figure holds its shape before it droops.
export function figure(pos: Vec, t0: number, pts: [number, number, number][], speed: number, life: number) {
  const u = new THREE.Vector3(1, 0, 0), w = new THREE.Vector3(0, 1, 0).applyAxisAngle(u, (rnd() - 0.5) * 0.3);
  for (const [x, y, c] of pts) {
    v.copy(u).multiplyScalar(x).addScaledVector(w, y).multiplyScalar(speed * 0.8 * (0.97 + rnd() * 0.06));
    writeStar(pos, t0, v, 1.25, c, life * (0.75 + rnd() * 0.5), 0.15, 1.55);
  }
}
// A ring of stars in the plane of u and w.
export function ring(pos: Vec, t0: number, n: number, speed: number, r: number, [u, w]: [Vec, Vec]) {
  for (let i = 0; i < n; i++) {
    const th = (i / n) * Math.PI * 2;
    v.copy(u).multiplyScalar(Math.cos(th)).addScaledVector(w, Math.sin(th)).multiplyScalar(speed * 0.8 * (0.97 + rnd() * 0.06));
    writeStar(pos, t0, v, 1.25, r, 2.4 * (0.6 + rnd() * 0.8), 0.2, 1.5);
  }
}
