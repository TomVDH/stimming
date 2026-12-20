// @ts-nocheck: the TSL types are 0.170; the runtime is 0.186.
// A brown cap mushroom, cap toward +x: a dome with an in-rolled rim, gills under it,
// and a fibrous stem with a torn ring. As sdMush and thingLook k 9 in index.html.
// The parts are built in the cap frame q: the cap axis is +y there.
import { BufferGeometry, Float32BufferAttribute, Group, Mesh, MeshPhysicalNodeMaterial, RingGeometry, TorusGeometry } from 'three/webgpu';
import { vec3, mix, smoothstep, sin, abs, atan, clamp, positionLocal, mx_noise_float } from 'three/tsl';
import { lch, col3 } from './lib.ts';
import type { ThingModule } from './types.ts';
import { uniform } from 'three/tsl';
import { spikes } from '../spikes.ts';

type P = [number, number, number];
const C = (L: number, c: number, h: number) => col3(lch(L, c, h));
// Perlin noise, shifted toward the 0-to-1 range of noise3.
const nz = (p) => clamp(mx_noise_float(p).mul(0.75).add(0.5), 0, 1);

// Value noise, as noise2 in index.html.
const fract = (x: number) => x - Math.floor(x);
function hash12(x: number, y: number) {
  let a = fract(x * 0.1031), b = fract(y * 0.1031), c = fract(x * 0.1031);
  const d = a * (b + 33.33) + b * (c + 33.33) + c * (a + 33.33);
  a += d; b += d; c += d;
  return fract((a + b) * c);
}
function noise2(x: number, y: number) {
  const ix = Math.floor(x), iy = Math.floor(y);
  let fx = x - ix, fy = y - iy;
  fx = fx * fx * (3 - 2 * fx); fy = fy * fy * (3 - 2 * fy);
  const a = hash12(ix, iy), b = hash12(ix + 1, iy), c = hash12(ix, iy + 1), d = hash12(ix + 1, iy + 1);
  return (a + (b - a) * fx) * (1 - fy) + (c + (d - c) * fx) * fy;
}

// Rings of points become a closed mesh with two poles.
// The winding turns outward by the volume sign.
function skin(rings: P[][], p0: P, p1: P): BufferGeometry {
  const n = rings[0].length, R = rings.length, pos: number[] = [...p0], idx: number[] = [];
  for (const r of rings) for (const v of r) pos.push(...v);
  pos.push(...p1);
  const last = pos.length / 3 - 1;
  for (let i = 0; i < R - 1; i++) for (let j = 0; j < n; j++) {
    const j2 = (j + 1) % n, a = 1 + i * n + j, b = 1 + i * n + j2, c = a + n, d = b + n;
    idx.push(a, c, b, b, c, d);
  }
  for (let j = 0; j < n; j++) {
    const j2 = (j + 1) % n;
    idx.push(0, 1 + j, 1 + j2, 1 + (R - 1) * n + j, last, 1 + (R - 1) * n + j2);
  }
  let v = 0;
  for (let k = 0; k < idx.length; k += 3) {
    const a = idx[k] * 3, b = idx[k + 1] * 3, c = idx[k + 2] * 3;
    v += pos[a] * (pos[b + 1] * pos[c + 2] - pos[b + 2] * pos[c + 1]) - pos[a + 1] * (pos[b] * pos[c + 2] - pos[b + 2] * pos[c]) + pos[a + 2] * (pos[b] * pos[c + 1] - pos[b + 1] * pos[c]);
  }
  if (v < 0) for (let k = 0; k < idx.length; k += 3) { const t = idx[k + 1]; idx[k + 1] = idx[k + 2]; idx[k + 2] = t; }
  const g = new BufferGeometry();
  g.setAttribute('position', new Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

// A profile of [r, y] points turned round the y axis; the first and last points sit on the axis.
// rad(a) scales the radius at angle a round the axis.
function latheY(prof: [number, number][], sides: number, rad = (_a: number) => 1): BufferGeometry {
  const rings: P[][] = [];
  for (let i = 1; i < prof.length - 1; i++) {
    const [r, y] = prof[i], ring: P[] = [];
    for (let j = 0; j < sides; j++) {
      const a = j / sides * Math.PI * 2, k = r * rad(a);
      ring.push([k * Math.cos(a), y, k * Math.sin(a)]);
    }
    rings.push(ring);
  }
  return skin(rings, [0, prof[0][1], 0], [0, prof[prof.length - 1][1], 0]);
}

// The cap's rim wobbles a little out of round; a closed loop of noise round the axis.
const wobR = (a: number) => 0.006 * noise2(Math.cos(a) * 1.6 + 2, Math.sin(a) * 1.6 + 2);

function capGeo(): BufferGeometry {
  const prof: [number, number][] = [[0, -0.004]];
  // The rim rolls under: a torus of radius 0.022 at (0.128, 0.01).
  for (let i = 0; i <= 16; i++) {
    const f = (200 + 160 * i / 16) * Math.PI / 180;
    prof.push([0.128 + 0.022 * Math.cos(f), 0.01 + 0.022 * Math.sin(f)]);
  }
  // The dome: an ellipse 0.15 wide and 0.1 tall, at y 0.015.
  for (let i = 0; i <= 24; i++) {
    const b = i / 24 * Math.PI / 2;
    prof.push([0.15 * Math.cos(b), 0.015 + 0.1 * Math.sin(b)]);
  }
  prof[prof.length - 1][0] = 0;
  // The first point is a hidden centre under the cap; it closes the shell.
  return latheY(prof, 64, a => 1 + wobR(a) / 0.14);
}

function stemGeo(): BufferGeometry {
  // A round cone: radius 0.056 at y -0.15, 0.046 at y -0.005.
  const prof: [number, number][] = [];
  for (let i = 0; i <= 8; i++) { const b = i / 8 * Math.PI / 2; prof.push([0.056 * Math.sin(b), -0.15 - 0.056 * Math.cos(b)]); }
  for (let i = 1; i < 12; i++) { const f = i / 12; prof.push([0.056 + (0.046 - 0.056) * f, -0.15 + 0.145 * f]); }
  for (let i = 0; i <= 8; i++) { const b = i / 8 * Math.PI / 2; prof.push([0.046 * Math.cos(b), -0.005 + 0.046 * Math.sin(b)]); }
  return latheY(prof, 40);
}

function gillGeo(): BufferGeometry {
  // A ring under the cap that faces down; thin blades hang 2.5 mm below the gaps.
  const g = new RingGeometry(0.042, 0.122, 456, 3);
  g.rotateX(Math.PI / 2);
  const pos = g.getAttribute('position');
  for (let i = 0; i < pos.count; i++) {
    const a = Math.atan2(pos.getZ(i), pos.getX(i));
    pos.setY(i, -0.007 + 0.0025 * Math.abs(Math.sin(a * 38)));
  }
  g.computeVertexNormals();
  return g;
}

function ringGeo(): BufferGeometry {
  // The torn ring just under the cap: its thickness changes round the stem.
  const g = new TorusGeometry(0.049, 0.006, 8, 96);
  g.rotateX(Math.PI / 2);
  const pos = g.getAttribute('position');
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i), a = Math.atan2(z, x);
    const cx = 0.049 * Math.cos(a), cz = 0.049 * Math.sin(a), k = (0.006 + 0.002 * Math.sin(a * 7)) / 0.006;
    pos.setXYZ(i, cx + (x - cx) * k, -0.028 + y * k, cz + (z - cz) * k);
  }
  g.computeVertexNormals();
  return g;
}

function mats() {
  const p = positionLocal, a = atan(p.z, p.x), wob = nz(p.mul(40)).mul(0.08).add(0.95);
  // Cap: warm brown, darker at the crown, with radial fibres and pale cracks.
  let cap = mix(C(0.6, 0.06, 66), C(0.4, 0.055, 52), smoothstep(0.05, 0.12, p.y));
  cap = cap.mul(sin(a.mul(90).add(nz(vec3(p.x.mul(30), p.z.mul(30), 0.5)).mul(4))).mul(0.08).add(0.92));
  cap = mix(cap, C(0.78, 0.04, 75), smoothstep(0.75, 0.95, nz(p.mul(45))).mul(smoothstep(0.04, 0.1, p.y)).mul(0.6));
  // Stem: cream with fine fibres, earthy at the cut base.
  let stem = C(0.88, 0.03, 82).mul(sin(a.mul(40).add(nz(p.mul(40)).mul(3))).mul(0.03).add(0.97));
  stem = mix(stem, C(0.55, 0.05, 65), smoothstep(-0.12, -0.15, p.y).mul(0.8));
  // Gills: dusky pink-brown, darker in the gaps.
  const gill = C(0.56, 0.05, 42).mul(abs(sin(a.mul(38))).mul(0.2).add(0.85));
  const m = (c, r: number) => { const x = new MeshPhysicalNodeMaterial({ roughness: r, metalness: 0 }); x.colorNode = c.mul(wob); return x; };
  return { cap: m(cap, 0.45), stem: m(stem, 0.5), gill: m(gill, 0.6) };
}

export const thing: ThingModule = {
  id: 'mushroom',
  build() {
    const root = new Group(), q = new Group();
    // The cap frame turns so its axis, q.y, runs along +x.
    q.rotation.z = -Math.PI / 2;
    root.add(q);
    const M = mats();
    const soaked = uniform(0);
    if (spikes.cook) {
      M.cap.colorNode = mix(M.cap.colorNode, C(0.34, 0.056, 46), soaked.mul(0.67));
      M.cap.roughnessNode = soaked.mul(-0.32).add(0.45);
      M.gill.colorNode = M.gill.colorNode.mul(abs(sin(atan(positionLocal.z, positionLocal.x).mul(38))).mul(0.67).add(0.42));
    }
    const geos = [capGeo(), gillGeo(), stemGeo(), ringGeo()];
    const cap = new Mesh(geos[0], M.cap), gill = new Mesh(geos[1], M.gill);
    const stem = new Group();
    stem.add(new Mesh(geos[2], M.stem), new Mesh(geos[3], M.stem));
    q.add(cap, gill, stem);
    return {
      root,
      cook(t: number) {
        // Cooking swells the cap and the stem by s.
        const s = 0.012 * Math.min(Math.max(t, 0), 1);
        const kr = (0.15 + s) / 0.15, ky = (0.1 + s) / 0.1, ks = (0.051 + s) / 0.051;
        cap.scale.set(kr, ky, kr);
        cap.position.y = 0.015 * (1 - ky);
        if (spikes.cook) {
          soaked.value = t * t;
          gill.scale.copy(cap.scale);
          gill.position.y = cap.position.y;
          q.rotation.z = -Math.PI / 2 - 0.48 * t;
        }
        stem.scale.set(ks, 1, ks);
      },
      dispose() {
        for (const g of geos) g.dispose();
        for (const m of Object.values(M)) m.dispose();
      },
    };
  },
};
