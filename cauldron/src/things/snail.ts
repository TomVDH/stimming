// @ts-nocheck: the TSL types are 0.170; the runtime is 0.186.
// Snail, as sdSnail at 1.5 times its size: head at +x.
// A soft foot, two eye stalks, two short feelers, and a coiled shell on its back.
import { BufferGeometry, Float32BufferAttribute, Group, Mesh, MeshStandardNodeMaterial, SphereGeometry, Vector3 } from 'three/webgpu';
import { atan, float, fract, length, log, max, min, mix, mx_noise_float, positionLocal, sin, smoothstep, vec3 } from 'three/tsl';
import { col3, lch, tube } from './lib.ts';
import type { ThingModule } from './types.ts';

const n3 = (v) => mx_noise_float(v).mul(0.5).add(0.5);
const SHELL = new Vector3(-0.012, 0.03, 0);

// The shell's coil, 0 on a suture line, 0.5 mid-whorl, in JS.
function coilJS(x: number, y: number) {
  const qx = x - SHELL.x, qy = y - SHELL.y, r = Math.max(Math.hypot(qx, qy), 1e-4), a = Math.atan2(qy, qx);
  const v = (Math.log(r / 0.006) / 0.32 - a) / 6.2832;
  return v - Math.floor(v);
}


// Polynomial smooth min.
const smin = (a: number, b: number, k: number) => { const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - h * h * k * 0.25; };
// An ellipsoid's distance, as sdEll in index.html.
function sdEll(x: number, y: number, z: number, rx: number, ry: number, rz: number) {
  const k0 = Math.hypot(x / rx, y / ry, z / rz), k1 = Math.hypot(x / (rx * rx), y / (ry * ry), z / (rz * rz));
  return k0 * (k0 - 1) / Math.max(k1, 1e-6);
}
// The foot and head together, as in sdSnail.
const sdFoot = (x: number, y: number, z: number) => smin(sdEll(x, y + 0.012, z, 0.085, 0.013, 0.024), sdEll(x - 0.07, y, z, 0.022, 0.016, 0.016), 0.015);

// A body swept along x: each ring is an ellipse, centre c, half-height a, half-width b.
function sweepX(f: (x: number) => { c: number; a: number; b: number }, x0: number, x1: number, rings: number, sides: number) {
  const pos: number[] = [], idx: number[] = [];
  for (let i = 0; i <= rings; i++) {
    // Rings bunch at the ends, where the body rounds off.
    const x = (x0 + x1) / 2 - (x1 - x0) / 2 * Math.cos(Math.PI * i / rings);
    const e = i === 0 || i === rings ? { c: f(x).c, a: 0, b: 0 } : f(x);
    for (let j = 0; j < sides; j++) {
      const t = j / sides * Math.PI * 2;
      pos.push(x, e.c + e.a * Math.sin(t), e.b * Math.cos(t));
    }
  }
  for (let i = 0; i < rings; i++) for (let j = 0; j < sides; j++) {
    const a = i * sides + j, b = i * sides + (j + 1) % sides, c = a + sides, d = b + sides;
    idx.push(a, c, b, b, c, d);
  }
  const g = new BufferGeometry();
  g.setAttribute('position', new Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

export const thing: ThingModule = {
  id: 'snail',
  build() {
    const root = new Group();
    // The model is drawn at the SDF's own size, then scaled up by 1.5.
    const body = new Group();
    body.scale.setScalar(1.5);
    root.add(body);
    const geos: BufferGeometry[] = [];

    // The foot, long and low, blends into the round head.
    // Each ring's height and width come from the SDF itself.
    const foot = sweepX((x) => {
      let ym = 0, dm = 1;
      for (let i = 0; i <= 30; i++) { const y = -0.03 + i * 0.0017, d = sdFoot(x, y, 0); if (d < dm) { dm = d; ym = y; } }
      if (dm >= 0) return { c: ym, a: 0, b: 0 };
      const edge = (dx: number, dy: number, dz: number) => {
        let lo = 0, hi = 0.05;
        for (let j = 0; j < 30; j++) { const m = (lo + hi) / 2; if (sdFoot(x + dx * m, ym + dy * m, dz * m) < 0) lo = m; else hi = m; }
        return lo;
      };
      const top = ym + edge(0, 1, 0), bot = ym - edge(0, -1, 0), c = (top + bot) / 2;
      ym = c;
      return { c, a: (top - bot) / 2, b: edge(0, 0, 1) };
    }, -0.0852, 0.0925, 64, 28);
    geos.push(foot);

    // Eye stalks and feelers: thin tapered rods, one each side.
    const rod = (a: Vector3, b: Vector3, r0: number, r1: number) => (tube((t) => a.clone().lerp(b, t), (t) => r0 + (r1 - r0) * t, 6, 8));
    const rods: BufferGeometry[] = [];
    for (const z of [1, -1]) {
      rods.push(rod(new Vector3(0.078, 0.01, 0.007 * z), new Vector3(0.098, 0.045, 0.016 * z), 0.0035, 0.0018));
      rods.push(rod(new Vector3(0.084, -0.002, 0.008 * z), new Vector3(0.102, -0.004, 0.014 * z), 0.003, 0.0018));
    }
    geos.push(...rods);

    // The skin: glossy grey-beige, darker on top.
    const p = positionLocal;
    const skin = new MeshStandardNodeMaterial({ metalness: 0 });
    skin.colorNode = mix(col3(lch(0.74, 0.04, 75)), col3(lch(0.56, 0.035, 65)), smoothstep(-0.01, 0.01, p.y)).mul(float(0.9).add(n3(p.mul(90)).mul(0.15)));
    skin.roughnessNode = float(0.15);
    body.add(new Mesh(foot, skin));
    const stalks = rods.map(g => new Mesh(g, skin));
    body.add(...stalks);

    // Black eye tips.
    const eye = new SphereGeometry(0.0042, 10, 8);
    geos.push(eye);
    const eyeMat = new MeshStandardNodeMaterial({ metalness: 0 });
    eyeMat.colorNode = vec3(0.02);
    eyeMat.roughnessNode = float(0.1);
    const tips: Mesh[] = [];
    for (const z of [1, -1]) {
      const e = new Mesh(eye, eyeMat);
      e.position.set(0.098, 0.046, 0.016 * z);
      body.add(e);
      tips.push(e);
    }

    // The shell: a round coil, flat on its sides, a groove at each suture.
    const shell = new SphereGeometry(1, 72, 48);
    const sp = shell.attributes.position;
    const R = new Vector3(0.042, 0.04, 0.028);
    for (let i = 0; i < sp.count; i++) {
      const ux = sp.getX(i), uy = sp.getY(i), uz = sp.getZ(i);
      let x = ux * R.x + SHELL.x, y = uy * R.y + SHELL.y, z = uz * R.z;
      const u = coilJS(x, y), groove = 0.0015 * Math.max(0, Math.min(1, 1 - Math.min(u, 1 - u) / 0.12)) ** 2;
      const nx = ux / R.x, ny = uy / R.y, nz = uz / R.z, nl = Math.hypot(nx, ny, nz) || 1;
      x -= nx / nl * groove; y -= ny / nl * groove; z -= nz / nl * groove;
      sp.setXYZ(i, x, y, z);
    }
    shell.computeVertexNormals();
    geos.push(shell);

    // Brown bands along the coil, pale mid-whorl, dark in each suture.
    const qx = p.x.sub(SHELL.x), qy = p.y.sub(SHELL.y);
    const r = max(length(vec3(qx, qy, 0)), 1e-4), ang = atan(qy, qx);
    const u = fract(log(r.div(0.006)).div(0.32).sub(ang).div(6.2832));
    let sc = mix(col3(lch(0.58, 0.12, 58)), col3(lch(0.8, 0.08, 80)), smoothstep(0.3, 0.7, u));
    sc = mix(sc, col3(lch(0.32, 0.07, 45)), smoothstep(0.62, 0.72, sin(u.mul(6.2832 * 3)).mul(0.5).add(0.5)).mul(0.5));
    sc = sc.mul(float(1).sub(smoothstep(0.08, 0, min(u, float(1).sub(u))).mul(0.6)));
    sc = sc.mul(float(0.92).add(sin(ang.mul(40)).mul(0.1)));
    const shellMat = new MeshStandardNodeMaterial({ metalness: 0 });
    shellMat.colorNode = sc;
    shellMat.roughnessNode = float(0.3);
    body.add(new Mesh(shell, shellMat));

    return {
      root,
      // A snail does not cook.
      cook() {},
      animate(b, dt, w, spoon) {
        const near = spoon.on && Math.hypot(spoon.x - b.x, spoon.z - b.z) < 0.25;
        tips.forEach((tip, i) => {
          const stalk = stalks[i * 2];
          const reach = w.reduced ? 1 : near ? 0.12 : 0.9 + 0.1 * Math.sin(b.age * 3 + i * 1.4);
          stalk.scale.y += (reach - stalk.scale.y) * -Math.expm1(-dt * (near ? 16 : 4));
          stalk.position.y = 0.01 * (1 - stalk.scale.y);
          tip.position.y = 0.01 + 0.036 * stalk.scale.y;
        });
      },
      dispose() {
        for (const g of geos) g.dispose();
        skin.dispose(); eyeMat.dispose(); shellMat.dispose();
      },
    };
  },
};
