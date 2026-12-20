// @ts-nocheck: the TSL types are 0.170; the runtime is 0.186.
// Fish: a slim body on its side, a forked tail, five fins and two bulging eyes.
// It follows sdFish and the k == 2 look in index.html.
// The fish floats on its flank: +y is its flank, +z its back.
import { BufferGeometry, Float32BufferAttribute, Group, Mesh, MeshPhysicalNodeMaterial, SphereGeometry } from 'three/webgpu';
import { abs, atan, exp, float, floor, fract, length, max, mix, mx_noise_float, positionLocal, pow, sin, smoothstep, sqrt, step, uniform, vec2, vec3 } from 'three/tsl';
import { col3, lch } from './lib.ts';
import type { ThingModule } from './types.ts';
import { spikes } from '../spikes.ts';

const sstep = (a: number, b: number, x: number) => { const t = Math.min(Math.max((x - a) / (b - a), 0), 1); return t * t * (3 - 2 * t); };

// TSL helpers: an OKLCH colour, a 0 to 1 noise, a smoothstep that runs either way.
const ss = (a: number, b: number, x) => (a < b ? smoothstep(a, b, x) : float(1).sub(smoothstep(b, a, x)));
const C = (L: number, c: number, h: number) => col3(lch(L, c, h));
const n01 = (p) => mx_noise_float(p).mul(0.75).add(0.5).clamp(0, 1);
// Cooking deepens every thing a little toward brown, as shadeThing does.
const deepen = (c, t) => c.mul(mix(vec3(1, 1, 1), vec3(0.92, 0.84, 0.76), smoothstep(0, 1, t).mul(0.45)));

// Rings of points round the x axis, joined into one surface; end points close it.
function sweep(rings: number, sides: number, at: (i: number, j: number) => number[], start?: number[], end?: number[]) {
  const pos: number[] = [], idx: number[] = [];
  for (let i = 0; i <= rings; i++) for (let j = 0; j < sides; j++) pos.push(...at(i, j));
  for (let i = 0; i < rings; i++) for (let j = 0; j < sides; j++) {
    const a = i * sides + j, b = i * sides + (j + 1) % sides;
    idx.push(a, b, a + sides, b, b + sides, a + sides);
  }
  if (start) { const k = pos.length / 3; pos.push(...start); for (let j = 0; j < sides; j++) idx.push(k, (j + 1) % sides, j); }
  if (end) { const k = pos.length / 3, o = rings * sides; pos.push(...end); for (let j = 0; j < sides; j++) idx.push(k, o + j, o + (j + 1) % sides); }
  return { pos, idx };
}
// Turns the triangles to face out: the signed volume round the centre is positive.
function orient(pos: number[], idx: number[]) {
  let cx = 0, cy = 0, cz = 0; const n = pos.length / 3;
  for (let i = 0; i < n; i++) { cx += pos[i * 3]; cy += pos[i * 3 + 1]; cz += pos[i * 3 + 2]; }
  cx /= n; cy /= n; cz /= n;
  let vol = 0;
  for (let t = 0; t < idx.length; t += 3) {
    const a = idx[t] * 3, b = idx[t + 1] * 3, c = idx[t + 2] * 3;
    const ax = pos[a] - cx, ay = pos[a + 1] - cy, az = pos[a + 2] - cz;
    const bx = pos[b] - cx, by = pos[b + 1] - cy, bz = pos[b + 2] - cz;
    const qx = pos[c] - cx, qy = pos[c + 1] - cy, qz = pos[c + 2] - cz;
    vol += ax * (by * qz - bz * qy) - ay * (bx * qz - bz * qx) + az * (bx * qy - by * qx);
  }
  if (vol < 0) for (let t = 0; t < idx.length; t += 3) { const k = idx[t + 1]; idx[t + 1] = idx[t + 2]; idx[t + 2] = k; }
}
// Moves a geometry between its raw and cooked shapes.
function cooker(g: BufferGeometry, done: BufferGeometry) {
  const pa = g.attributes.position, na = g.attributes.normal;
  const p0 = Float32Array.from(pa.array), p1 = done.attributes.position.array;
  const n0 = Float32Array.from(na.array), n1 = done.attributes.normal.array;
  done.computeBoundingSphere();
  g.boundingSphere = done.boundingSphere;
  return (t: number) => {
    for (let i = 0; i < p0.length; i++) { pa.array[i] = p0[i] + (p1[i] - p0[i]) * t; na.array[i] = n0[i] + (n1[i] - n0[i]) * t; }
    pa.needsUpdate = true; na.needsUpdate = true;
  };
}

// The body's half-height down its length, as fishH.
function fishH(x: number) {
  const u = x - 0.03;
  if (u > 0) return 0.112 * Math.sqrt(Math.max(1 - (u / 0.275) ** 2, 0));
  return 0.112 + (0.02 - 0.112) * Math.pow(Math.min(Math.max(-u / 0.3, 0), 1), 1.25);
}
// The same in TSL, with masks in place of branches.
function fishHN(x) {
  const u = x.sub(0.03);
  const front = sqrt(max(float(1).sub(u.div(0.275).mul(u.div(0.275))), 0)).mul(0.112);
  const back = mix(float(0.112), float(0.02), pow(u.negate().div(0.3).clamp(0, 1), 1.25));
  return mix(back, front, step(0, u));
}
const hy = (x: number, s: number) => 0.42 * (fishH(Math.min(Math.max(x, -0.27), 0.3)) + s) + 0.005 + 0.5 * s;

const RINGS = 100, SIDES = 40;

// The body at swell s: an oval section that tracks the height down its length.
function body(s: number) {
  const { pos, idx } = sweep(RINGS, SIDES, (i, j) => {
    const x = -0.275 + 0.58 * (1 - Math.pow(1 - i / RINGS, 1.4)), a = j / SIDES * Math.PI * 2;
    const hz = fishH(Math.min(Math.max(x, -0.27), 0.3)) + s, h = hy(x, s);
    const zc = 0.008 * sstep(-0.2, 0.1, x);
    let y = h * Math.sin(a), z = hz * Math.cos(a);
    // The gill cover: a shallow groove in an arc behind the head.
    const gill = Math.abs(Math.hypot(x - 0.27, (zc + z) * 0.85) - 0.085);
    const k = 1 - 0.0027 * Math.exp(-gill * gill / 0.00002) * (x > 0.15 ? 1 : 0) / Math.max(Math.hypot(y, z), 0.005);
    y *= k; z *= k;
    return [x, y, zc + z];
  }, [-0.275, 0, 0], [0.305, 0, 0.008]);
  orient(pos, idx);
  const g = new BufferGeometry();
  g.setAttribute('position', new Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

// A thin fin: a flat ellipsoid, turned about y by a, then moved to (x, y, z).
function fin(r: number[], a: number, o: number[], pre = 0) {
  const g = new SphereGeometry(1, 20, 8);
  g.scale(r[0], r[1], r[2]);
  g.translate(pre, 0, 0);
  g.rotateY(a);
  g.translate(o[0], o[1], o[2]);
  return g;
}

export const thing: ThingModule = {
  id: 'fish',
  build() {
    const t = uniform(0);
    const group = new Group();
    const done = smoothstep(0.4, 1, t);
    const p = positionLocal, x = p.x;
    const zn = p.z.div(max(fishHN(x.clamp(-0.27, 0.3)), 0.02));
    // The gill cover's edge, a thin dark arc.
    const gill = abs(length(vec2(x.sub(0.27), p.z.mul(0.85))).sub(0.085));
    const gillDark = float(1).sub(exp(gill.mul(gill).div(-0.00003)).mul(0.35).mul(step(0.15, x)));

    // Skin: a dark blue-green back with wavy bars over a silver belly.
    const skin = new MeshPhysicalNodeMaterial({ metalness: 0 });
    {
      const back = smoothstep(-0.25, 0.25, zn);
      let c = mix(C(0.9, 0.012, 230), C(0.34, 0.07, 195), back);
      const bar = sin(x.mul(95).add(mx_noise_float(vec2(x, p.z).mul(18)).mul(0.75).add(0.5).mul(6)).add(zn.mul(2.5)));
      c = mix(c, C(0.14, 0.04, 220), smoothstep(0.1, 0.6, bar).mul(smoothstep(-0.05, 0.35, zn)).mul(0.9));
      // Fine scales, a brassy sheen on the flank and a lateral line.
      const sq = vec2(x.mul(150), p.z.mul(150).add(floor(x.mul(150)).mul(0.5)));
      c = c.mul(float(0.94).add(smoothstep(0.2, 0.5, length(fract(sq).sub(0.5))).mul(0.1)));
      c = mix(c, C(0.7, 0.06, 95), exp(abs(zn.sub(0.05)).mul(-7)).mul(0.25).mul(float(1).sub(back)));
      c = mix(c, C(0.3, 0.03, 220), exp(abs(zn.sub(0.3).add(x.mul(0.1))).mul(-70)).mul(0.4));
      c = mix(c.mul(gillDark), C(0.84, 0.02, 80), done.mul(0.7));
      skin.colorNode = deepen(c, t);
      if (spikes.cook) {
        const flake = abs(sin(x.mul(86).add(abs(zn).mul(3)).add(mx_noise_float(p.mul(53)))));
        const seams = ss(0.2, 0.02, flake).mul(done).mul(ss(0.21, 0.14, abs(x)));
        skin.colorNode = mix(skin.colorNode, C(0.97, 0.04, 74), seams);
        skin.iridescenceNode = float(0.47).mul(done.oneMinus());
        skin.iridescence = 0.47;
        skin.iridescenceThicknessNode = length(fract(sq).sub(0.5)).mul(120).add(310);
      }
      // The silver belly mirrors; the dark back is a little duller.
      skin.roughnessNode = mix(mix(float(0.12), float(0.24), back), float(0.4), done).mul(mix(float(1), float(0.7), t));
    }

    // Fins: thin grey with dark rays.
    const finMat = new MeshPhysicalNodeMaterial({ metalness: 0 });
    {
      const ray = sin(atan(p.z, x.add(0.1)).mul(70)).mul(0.5).add(0.5);
      const c = mix(mix(C(0.55, 0.03, 220), C(0.3, 0.03, 220), ray.mul(0.6)), C(0.84, 0.02, 80), done.mul(0.7));
      finMat.colorNode = deepen(c, t);
      finMat.roughnessNode = mix(float(0.35), float(0.4), done).mul(mix(float(1), float(0.7), t));
    }

    // The eye: a gold ring round a black pupil; cooked, it clouds.
    const eyeMat = new MeshPhysicalNodeMaterial({ metalness: 0 });
    {
      const e = length(vec2(x.sub(0.235), p.z.sub(0.024)));
      let c = mix(C(0.72, 0.12, 85), vec3(0.004, 0.004, 0.004), ss(0.013, 0.01, e));
      c = mix(c, C(0.84, 0.02, 80), done.mul(0.7));
      eyeMat.colorNode = deepen(c, t);
      eyeMat.roughnessNode = mix(float(0.05), float(0.4), done);
    }

    const b = body(0), bc = body(0.012);
    const grow = cooker(b, bc);
    bc.dispose();
    group.add(new Mesh(b, skin));
    const geoms: BufferGeometry[] = [b];

    // The forked tail, the dorsal fins, the anal fin and a pectoral fin on each flank.
    const fins = [
      fin([0.085, 0.005, 0.03], -0.62, [-0.27, 0, 0], -0.075),
      fin([0.085, 0.005, 0.03], 0.62, [-0.27, 0, 0], -0.075),
      fin([0.065, 0.004, 0.03], 0.35, [0.02, 0, fishH(0.02) + 0.012]),
      fin([0.035, 0.004, 0.018], 0, [-0.13, 0, fishH(-0.13) + 0.008]),
      fin([0.04, 0.004, 0.018], 0, [-0.12, 0, -fishH(-0.12) - 0.008]),
      fin([0.045, 0.004, 0.016], 0.5, [0.14, hy(0.14, 0) * 0.85, -0.03]),
      fin([0.045, 0.004, 0.016], 0.5, [0.14, -hy(0.14, 0) * 0.85, -0.03]),
    ];
    const finMeshes = fins.map(g => new Mesh(g, finMat));
    group.add(...finMeshes);
    geoms.push(...fins);

    // The eyes bulge a little from each flank.
    for (const sy of [1, -1]) {
      const g = new SphereGeometry(0.021, 20, 14);
      g.translate(0.235, sy * hy(0.235, 0) * 0.55, 0.024);
      group.add(new Mesh(g, eyeMat));
      geoms.push(g);
    }

    let last = -1;
    return {
      root: group,
      animate(b, dt, w) {
        const flex = w.reduced ? 0 : Math.min(1, Math.hypot(b.vx, b.vz)) * (1 - b.cook);
        for (let i = 0; i < 2; i++) {
          const fin = finMeshes[i];
          fin.rotation.z = 0.32 * flex * Math.sin(b.age * 9);
          fin.position.y = 0.21 * Math.sin(fin.rotation.z);
        }
      },
      cook(v: number) {
        t.value = v;
        if (Math.abs(v - last) > 0.002) { last = v; grow(v); }
      },
      dispose() {
        for (const g of geoms) g.dispose();
        skin.dispose(); finMat.dispose(); eyeMat.dispose();
      },
    };
  },
};
