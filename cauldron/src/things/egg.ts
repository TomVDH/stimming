// @ts-nocheck: the TSL types are 0.170; the runtime is 0.186.
// An egg: whole in its brown shell until it lands; then it cracks open and poaches.
// Poached, a yolk dome sits on a white.
// The white spreads in ragged ribbons as it sets.
// As sdEgg and thingLook k 52 in index.html.
import { BufferGeometry, DoubleSide, Float32BufferAttribute, Group, Mesh, MeshPhysicalNodeMaterial, SphereGeometry } from 'three/webgpu';
import { float, length, mix, smoothstep, clamp, positionLocal, mx_noise_float } from 'three/tsl';
import { spikes } from '../spikes.ts';
import { lch, col3, cookMat } from './lib.ts';
import type { ThingModule } from './types.ts';

type P = [number, number, number];
const C = (L: number, c: number, h: number) => col3(lch(L, c, h));
// Perlin noise, shifted toward the 0-to-1 range of noise3.
const nz = (p) => clamp(mx_noise_float(p).mul(0.75).add(0.5), 0, 1);
const ss = (a: number, b: number, x: number) => { const t = Math.min(Math.max((x - a) / (b - a), 0), 1); return t * t * (3 - 2 * t); };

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

// The shell stands on end: 0.046 tall, 0.034 round, narrower at the top.
function shellGeo(): BufferGeometry {
  const rings: P[][] = [], N = 36, S = 40;
  for (let i = 1; i < N; i++) {
    const b = i / N * Math.PI, y = -0.046 * Math.cos(b);
    const r = 0.034 * Math.sin(b) / (1 + 0.14 * Math.min(Math.max(y / 0.045, -1), 1));
    rings.push(Array.from({ length: S }, (_, j) => { const a = j / S * Math.PI * 2; return [r * Math.cos(a), y, r * Math.sin(a)] as P; }));
  }
  return skin(rings, [0, -0.046, 0], [0, 0.046, 0]);
}

// The set white at full spread: a ragged disc, thinner toward its edge.
function whiteGeo(): BufferGeometry {
  const S = 96, K = 8, G = 6, rings: P[][] = [];
  const th = (f: number) => 0.008 * (1 - 0.6 * ss(0.3, 1, f)), te = th(1);
  // The radius round the rim: a lumpy circle with seven soft lobes.
  const R = Array.from({ length: S }, (_, j) => {
    const a = j / S * Math.PI * 2;
    return 0.09 * (1 + 0.16 * noise2(Math.cos(a) * 1.6 + 3, Math.sin(a) * 1.6 + 3) + 0.07 * Math.sin(a * 7 + 1.3));
  });
  const ring = (fn: (r: number) => [number, number]) => R.map((r, j) => {
    const a = j / S * Math.PI * 2, [rho, y] = fn(r);
    return [rho * Math.cos(a), y, rho * Math.sin(a)] as P;
  });
  // The top runs out to the rim, rounds over, and runs back in.
  for (let k = 1; k <= K; k++) rings.push(ring(r => { const f = k / K * (1 - te / r); return [f * r, -0.002 + th(f)]; }));
  for (let g = 1; g < G; g++) rings.push(ring(r => { const q = Math.PI / 2 - Math.PI * g / G; return [r - te + te * Math.cos(q), -0.002 + te * Math.sin(q)]; }));
  for (let k = K; k >= 1; k--) rings.push(ring(r => { const f = k / K * (1 - te / r); return [f * r, -0.002 - th(f)]; }));
  return skin(rings, [0, -0.002 + 0.008, 0], [0, -0.002 - 0.008, 0]);
}

export const thing: ThingModule = {
  id: 'egg',
  build() {
    const p = positionLocal;
    // A speckled brown shell.
    let sc = C(0.64, 0.07, 62).mul(nz(p.mul(60)).mul(0.1).add(0.92));
    sc = mix(sc, C(0.45, 0.06, 50), smoothstep(0.72, 0.8, nz(p.mul(150))).mul(0.6));
    const shellM = new MeshPhysicalNodeMaterial({ metalness: 0, roughness: 0.55 });
    shellM.colorNode = sc;
    // The white goes from grey and glassy to opaque.
    const white = cookMat({ raw: lch(0.72, 0.01, 90).multiplyScalar(0.8), cooked: lch(0.97, 0.008, 95), rough: 0.12, roughCooked: 0.35, noise: 0.05, noiseScale: 70 });
    // The glossy orange yolk pales as it sets.
    const yolk = cookMat({ raw: lch(0.76, 0.18, 72), cooked: lch(0.86, 0.12, 85), rough: 0.08, roughCooked: 0.5 });
    const shellG = shellGeo(), whiteG = whiteGeo(), yolkG = new SphereGeometry(1, 32, 20);
    yolkG.scale(0.026, 0.017, 0.026);
    yolkG.translate(0.006, 0.01, -0.004);
    const shell = new Mesh(shellG, shellM), whiteMesh = new Mesh(whiteG, white.mat), yolkMesh = new Mesh(yolkG, yolk.mat);
    const poached = new Group();
    poached.add(whiteMesh, yolkMesh);
    // It starts whole.
    poached.visible = false;
    const root = new Group();
    root.add(shell, poached);
    const halves: Mesh[] = [];
    let openAge = 0, lagX = 0, lagZ = 0;
    if (spikes.cook) {
      // Split the original shell along one broken meridian.
      shellM.side = DoubleSide;
      const index = shellG.index.array, pos = shellG.attributes.position;
      const cuts: number[][] = [[], []];
      for (let i = 0; i < index.length; i += 3) {
        const a = index[i], b = index[i + 1], c = index[i + 2];
        const x = (pos.getX(a) + pos.getX(b) + pos.getX(c)) / 3;
        cuts[x > Math.sin(420 * pos.getY(a)) * 0.003 ? 1 : 0].push(a, b, c);
      }
      for (const cut of cuts) {
        const part = new Mesh(shellG.clone().setIndex(cut), shellM);
        part.visible = false;
        halves.push(part);
        root.add(part);
      }
      // The thin fringe sets first; the thicker centre stays translucent.
      const edge = length(p.xz).mul(5.6).add(nz(p.mul(95)).mul(0.29));
      const set = smoothstep(0.57, 0.98, white.t.add(edge));
      white.mat.transparent = true;
      white.mat.depthWrite = false;
      white.mat.opacityNode = mix(float(0.21), float(0.99), set);
      white.mat.colorNode = mix(C(0.82, 0.035, 104), C(0.97, 0.016, 89), set);
      white.mat.roughnessNode = mix(float(0.07), float(0.36), set);
      whiteMesh.renderOrder = 1;
      yolk.mat.colorNode = mix(C(0.72, 0.18, 57), C(0.87, 0.145, 86), yolk.t);
      yolk.mat.emissiveNode = C(0.65, 0.17, 48).mul(0.21);
    }
    return {
      root,
      cook(t: number) {
        t = Math.min(Math.max(t, 0), 1);
        // Below 0.07 the egg is whole; the crack sets cooking to 8 per cent.
        const open = t >= 0.07, set = ss(0.07, 0.5, t), k = (0.055 + (0.09 - 0.055) * set) / 0.09;
        shell.visible = !open;
        poached.visible = open;
        // The white spreads from 0.055 to 0.09 as it sets.
        whiteMesh.scale.set(k, 1, k);
        white.set(set);
        yolk.set(ss(0.5, 1, t));
      },
      animate(b, dt, w) {
        if (!b.cracked) return;
        openAge += dt;
        const crack = w.reduced ? 1 : ss(0, 0.65, openAge);
        for (let i = 0; i < halves.length; i++) {
          const h = halves[i], sign = i ? 1 : -1;
          h.visible = crack < 1;
          h.position.set(sign * crack * 0.127, 0.042 * Math.sin(crack * Math.PI) - 0.085 * crack ** 3, sign * 0.03 * crack);
          h.rotation.z = -sign * 1.9 * crack;
        }
        const soft = 1 - ss(0.18, 0.82, b.cook);
        const bounce = w.reduced ? 0 : Math.sin(openAge * 21) * Math.exp(-openAge * 2.8);
        const flex = w.reduced ? 0 : Math.min(1, Math.hypot(b.vx, b.vz)) * soft;
        const ease = -Math.expm1(-dt * 9);
        lagX += (b.vx - lagX) * ease;
        lagZ += (b.vz - lagZ) * ease;
        const a = Math.atan2(lagZ, lagX) + b.yaw;
        const spread = (0.46 + 0.54 * crack) * (1.28 + 0.19 * soft);
        whiteMesh.scale.set(spread * (1 + 0.44 * flex), 1.3, spread * (0.91 - 0.2 * flex));
        const turn = -a - whiteMesh.rotation.y;
        whiteMesh.rotation.y += Math.atan2(Math.sin(turn), Math.cos(turn)) * ease * flex;
        yolkMesh.position.set(-0.029 * flex * Math.cos(a), 0.003, -0.029 * flex * Math.sin(a));
        yolkMesh.scale.set(1.52 - bounce * 0.16, 1.55 + bounce * 0.44 - 0.22 * flex, 1.52 - bounce * 0.16);
      },
      dispose() {
        for (const h of halves) h.geometry.dispose();
        for (const g of [shellG, whiteG, yolkG]) g.dispose();
        shellM.dispose(); white.mat.dispose(); yolk.mat.dispose();
      },
    };
  },
};
