// @ts-nocheck: the TSL types are 0.170; the runtime is 0.186.
// Candle stub, as sdCandle: a hand-dipped stub with a melt pool, a crooked rim,
// six runs of wax, a curled wick and a flame. Cooking burns it down to about half.
// The flame is the child named 'flame'; hide it for the candle without its flame.
import { Group, LatheGeometry, Mesh, MeshBasicNodeMaterial, MeshStandardNodeMaterial, Quaternion, SphereGeometry, Vector2, Vector3 } from 'three/webgpu';
import { clamp, cos, float, length, mix, mx_noise_float, positionGeometry, sin, step, time, uniform, vec3 } from 'three/tsl';
import { col3, latheX, lch, tube } from './lib.ts';
import type { ThingModule } from './types.ts';

// Smoothstep that also runs downhill when e0 > e1, as GLSL does.
const sst = (e0, e1, x) => { const t = clamp(float(x).sub(e0).div(e1 - e0), 0, 1); return t.mul(t).mul(float(3).sub(t.mul(2))); };

// ---- Noise on the CPU, as noise3 in index.html ----
const fract = (v) => v - Math.floor(v);
function hash13(x, y, z) {
  x = fract(x * 0.1031); y = fract(y * 0.1031); z = fract(z * 0.1031);
  const d = x * (z + 31.32) + y * (y + 31.32) + z * (x + 31.32);
  x += d; y += d; z += d;
  return fract((x + y) * z);
}
function noise3(x, y, z) {
  const ix = Math.floor(x), iy = Math.floor(y), iz = Math.floor(z);
  let fx = x - ix, fy = y - iy, fz = z - iz;
  fx = fx * fx * (3 - 2 * fx); fy = fy * fy * (3 - 2 * fy); fz = fz * fz * (3 - 2 * fz);
  const h = (a, b, c) => hash13(ix + a, iy + b, iz + c), l = (a, b, t) => a + (b - a) * t;
  return l(l(l(h(0, 0, 0), h(1, 0, 0), fx), l(h(0, 1, 0), h(1, 1, 0), fx), fy), l(l(h(0, 0, 1), h(1, 0, 1), fx), l(h(0, 1, 1), h(1, 1, 1), fx), fy), fz);
}

// A rounded cone from a to b, radii r1 to r2, as a lathe along the segment.
function rconeGeo(a, b, r1, r2, rings = 16, sides = 12) {
  const A = new Vector3(...a), B = new Vector3(...b), L = A.distanceTo(B);
  const r = (x) => x < 0 ? Math.sqrt(Math.max(r1 * r1 - x * x, 0)) : x > L ? Math.sqrt(Math.max(r2 * r2 - (x - L) ** 2, 0)) : r1 + (r2 - r1) * x / L;
  const g = latheX(r, -r1, L + r2, rings, sides);
  g.applyQuaternion(new Quaternion().setFromUnitVectors(new Vector3(1, 0, 0), B.clone().sub(A).normalize()));
  g.translate(A.x, A.y, A.z);
  return g;
}

// The model is built at full height: the top of the wax sits at y 0.09.
const TOP = 0.09;
// The rim's height round the pool: uneven, and dipped where wax spilled over.
const rimY = (a) => TOP + 0.004 * Math.sin(a * 3 + 1) - 0.008 * Math.exp(-((a - 0.4) ** 2) / 0.08);
const wrapA = (a) => Math.atan2(Math.sin(a), Math.cos(a));

// The stub's outline, base to pool, as a lathe round y.
function bodyGeo() {
  const pts = [new Vector2(0, -0.09)];
  const arc = (cx, cy, r, a0, a1, n) => { for (let i = 0; i <= n; i++) { const a = a0 + (a1 - a0) * i / n; pts.push(new Vector2(cx + r * Math.cos(a), cy + r * Math.sin(a))); } };
  pts.push(new Vector2(0.05, -0.09));
  arc(0.05, -0.082, 0.008, -Math.PI / 2, 0, 5);
  for (let i = 1; i < 20; i++) pts.push(new Vector2(0.058, -0.082 + 0.164 * i / 20));
  arc(0.05, 0.082, 0.008, 0, Math.PI / 2, 5);
  // The melt pool: a shallow bowl cut into the top.
  for (let i = 0; i <= 10; i++) {
    const r = 0.0367 * (1 - i / 10);
    pts.push(new Vector2(Math.max(r, 1e-4), TOP + 0.008 - 0.02 * Math.sqrt(1 - (r / 0.04) ** 2)));
  }
  const g = new LatheGeometry(pts, 48);
  // Not quite round: soft swells from the dipping.
  const pos = g.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i), r = Math.hypot(x, z);
    if (r < 0.045) continue;
    const a = Math.atan2(z, x), k = 1 + 0.004 * (noise3(Math.cos(a) * 1.5, Math.sin(a) * 1.5, y * 14) - 0.5) / r;
    pos.setXYZ(i, x * k, y, z * k);
  }
  g.computeVertexNormals();
  return g;
}

export const thing: ThingModule = {
  id: 'candle',
  build() {
    const geos = [];
    const keep = (g) => { geos.push(g); return g; };
    const body = keep(bodyGeo());
    const rim = keep(tube((t) => { const a = -Math.PI + t * Math.PI * 2; return new Vector3(0.047 * Math.cos(a), rimY(a), 0.047 * Math.sin(a)); }, () => 0.007, 72, 10, false));
    // Six runs of wax down the side, each ending in a round bead.
    const runs = [];
    for (let i = 0; i < 6; i++) {
      const ai = 0.4 + i * 1.05 + 0.3 * Math.sin(i * 2.9), li = 0.02 + 0.05 * fract(i * 0.618 + 0.2);
      const ox = Math.cos(ai), oz = Math.sin(ai);
      const a0 = [ox * 0.054, rimY(wrapA(ai)) - 0.003, oz * 0.054], a1 = [ox * 0.058, TOP - li, oz * 0.058];
      runs.push(keep(rconeGeo(a0, a1, 0.007, 0.006)), keep(new SphereGeometry(0.009, 14, 10).translate(...a1)));
    }
    // A charred wick that curls over at its tip.
    const wick = [
      keep(rconeGeo([0, TOP - 0.01, 0], [0.002, TOP + 0.024, 0], 0.0048, 0.0048, 12, 8)),
      keep(rconeGeo([0.002, TOP + 0.024, 0], [0.01, TOP + 0.034, 0.004], 0.0042, 0.0042, 10, 8)),
    ];

    // Burning lowers everything above the base; the stub between shortens.
    const dTop = uniform(0), lit = uniform(1);
    const g = positionGeometry;
    const burnt = vec3(g.x, g.y.add(dTop.mul(clamp(g.y.add(0.08).div(0.085), 0, 1))), g.z);

    // Creamy wax; fresh runs paler and glossier; the pool clear amber while it burns.
    const r = length(g.xz);
    const run = sst(0.057, 0.062, r).mul(step(g.y, TOP));
    const pool = sst(0.04, 0.032, r).mul(step(g.y, TOP + 0.004)).mul(lit);
    let c = col3(lch(0.92, 0.035, 88)).mul(float(0.95).add(mx_noise_float(g.mul(40)).mul(0.03)));
    c = mix(c, col3(lch(0.95, 0.025, 92)), run.mul(0.6));
    c = mix(c, col3(lch(0.75, 0.08, 75)), pool.mul(0.6));
    const wax = new MeshStandardNodeMaterial({ metalness: 0 });
    wax.positionNode = burnt;
    wax.colorNode = c;
    wax.roughnessNode = mix(mix(float(0.38), float(0.22), run), float(0.06), pool);
    // Wax near a lit flame glows warm.
    wax.emissiveNode = col3(lch(0.8, 0.13, 70)).mul(sst(TOP - 0.06, TOP, g.y).mul(0.35).mul(lit));

    // The wick is black; its tip glows ember red while lit.
    const char = new MeshStandardNodeMaterial({ metalness: 0 });
    char.positionNode = burnt;
    char.colorNode = col3(lch(0.14, 0.01, 60));
    char.roughnessNode = float(0.7);
    char.emissiveNode = col3(lch(0.7, 0.2, 40)).mul(sst(TOP + 0.015, TOP + 0.03, g.y).mul(lit));

    // The flame: a teardrop round y, blue at its root, then gold to a white heart.
    // It gives light and takes none.
    const fpts = [];
    for (let i = 0; i <= 24; i++) {
      const y = -0.02 + 0.072 * i / 24;
      const fr = y < 0 ? Math.sqrt(Math.max(0.0004 - y * y, 0)) : 0.02 * Math.pow(Math.max(1 - y / 0.052, 0), 0.85);
      fpts.push(new Vector2(Math.max(fr, 1e-4), y));
    }
    const flameGeo = keep(new LatheGeometry(fpts, 20));
    const u = clamp(g.y.add(0.018).div(0.07), 0, 1);
    const hot = mix(col3(lch(0.97, 0.08, 95)).mul(3), col3(lch(0.78, 0.19, 58)).mul(2), u);
    const fire = new MeshBasicNodeMaterial();
    fire.colorNode = mix(col3(lch(0.55, 0.14, 262)).mul(0.8), hot, sst(0, 0.25, u)).mul(sin(time.mul(23)).mul(0.1).add(0.9));
    // It sways and its tip stretches and shrinks.
    const lift = float(1).add(sin(time.mul(17)).mul(0.14).mul(step(0, g.y)));
    fire.positionNode = vec3(g.x.add(sin(time.mul(9)).mul(0.004)), g.y.mul(lift), g.z.add(cos(time.mul(7)).mul(0.004)));

    const root = new Group();
    for (const geo of [body, rim, ...runs]) root.add(new Mesh(geo, wax));
    for (const geo of wick) root.add(new Mesh(geo, char));
    const flame = new Mesh(flameGeo, fire);
    flame.name = 'flame';
    flame.position.y = TOP + 0.058;
    root.add(flame);

    return {
      root,
      animate(b, dt, w) {
        const lean = w.reduced ? 0 : Math.min(0.55, Math.hypot(b.vx, b.vz));
        flame.rotation.z = -(b.vx * Math.cos(b.yaw) - b.vz * Math.sin(b.yaw)) * Math.min(0.45, lean);
        flame.scale.y = 1 - lean * 0.38;
        runs.forEach((run, i) => {
          const wax = root.children[2 + i];
          const stretch = Math.min(1, b.cook * (1.5 + 0.45 * i));
          wax.scale.y = 1 + 0.38 * stretch;
          wax.position.y = -TOP * 0.38 * stretch;
        });
      },
      // The candle does not cook: t burns it down.
      cook(t) {
        const e = Math.min(Math.max(t, 0), 1);
        dTop.value = -0.081 * e;
        flame.position.y = TOP + 0.058 + dTop.value;
        // Without its flame, the wax and wick stop glowing.
        lit.value = flame.visible ? 1 : 0;
      },
      dispose() { for (const geo of geos) geo.dispose(); wax.dispose(); char.dispose(); fire.dispose(); },
    };
  },
};
