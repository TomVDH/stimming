// @ts-nocheck: the TSL types are 0.170; the runtime is 0.186.
// Wisps of fine ice dust in the ring layer: a baked noise volume, marched per pixel.
// The volume bakes once, the first time a ring cut shows it.
import { BackSide, BoxGeometry, Data3DTexture, LinearFilter, Mesh, MeshBasicNodeMaterial, RedFormat, RepeatWrapping, UnsignedByteType, type Vector3 } from 'three/webgpu';
import { Fn, Loop, abs, cameraPosition, exp, float, length, max, min, smoothstep, modelWorldMatrixInverse, normalize, positionLocal, select, texture3D, uniform, vec2, vec3, vec4 } from 'three/tsl';

// The volume's texels a side.
const N = 64;
// The box round the eye, in metres: half width and half height.
const HALF = 650, TALL = 30;
// One noise tile across and along the orbit, and up, in metres.
const TILE_U = 160, TILE_V = 640, TILE_Y = 40;
// The dust's scale height over the midplane, in metres.
const H = 12;
// Extinction at full density, per metre.
const DENSE = 0.004;
const STEPS = 32;
// Forward lean of the dust's scatter.
const G = 0.55;

// Tileable value noise, four octaves, made ridged so it reads as strands.
function bake(): Uint8Array {
  let s = 20261207 >>> 0;
  const rnd = () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
  const out = new Float32Array(N * N * N);
  for (let o = 0, per = 4, amp = 1; o < 4; o++, per *= 2, amp *= 0.5) {
    const lat = Float32Array.from({ length: per * per * per }, rnd);
    const at = (x: number, y: number, z: number) => lat[((z % per) * per + (y % per)) * per + (x % per)];
    const sm = (t: number) => t * t * (3 - 2 * t);
    for (let z = 0; z < N; z++) for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
      const fx = x * per / N, fy = y * per / N, fz = z * per / N;
      const ix = Math.floor(fx), iy = Math.floor(fy), iz = Math.floor(fz);
      const tx = sm(fx - ix), ty = sm(fy - iy), tz = sm(fz - iz);
      const l = (a: number, b: number, t: number) => a + (b - a) * t;
      const v = l(l(l(at(ix, iy, iz), at(ix + 1, iy, iz), tx), l(at(ix, iy + 1, iz), at(ix + 1, iy + 1, iz), tx), ty),
        l(l(at(ix, iy, iz + 1), at(ix + 1, iy, iz + 1), tx), l(at(ix, iy + 1, iz + 1), at(ix + 1, iy + 1, iz + 1), tx), ty), tz);
      out[(z * N + y) * N + x] += amp * (1 - Math.abs(2 * v - 1));
    }
  }
  const u8 = new Uint8Array(out.length);
  // Strands: only the ridges' tops keep density.
  for (let i = 0; i < out.length; i++) u8[i] = Math.round(255 * Math.min(1, Math.max(0, (out[i] / 1.875 - 0.55) / 0.4)) ** 2);
  return u8;
}

// tau: the layer's optical depth; colour: the dust's tint.
export function makeRingWisps(tau: number, colour: [number, number, number]) {
  const volume = new Data3DTexture(new Uint8Array(N * N * N), N, N, N);
  Object.assign(volume, { format: RedFormat, type: UnsignedByteType, minFilter: LinearFilter, magFilter: LinearFilter, wrapS: RepeatWrapping, wrapT: RepeatWrapping, wrapR: RepeatWrapping, unpackAlignment: 1 });
  let baked = false;
  const sunL = uniform(vec3(0, -1, 0)), gain = uniform(1), out = uniform(vec2(1, 0));
  const vol = texture3D(volume);

  const march = Fn(() => {
    const eye = modelWorldMatrixInverse.mul(vec4(cameraPosition, 1)).xyz;
    const dir = normalize(positionLocal.sub(eye));
    // The ray's span inside the box.
    const lo = vec3(-HALF, -TALL, -HALF), hi = vec3(HALF, TALL, HALF);
    const inv = vec3(1).div(select(abs(dir).lessThan(vec3(1e-5)), vec3(1e-5), dir));
    const a = lo.sub(eye).mul(inv), b = hi.sub(eye).mul(inv);
    const t0 = max(max(min(a.x, b.x), min(a.y, b.y)), min(a.z, b.z)).max(0);
    const t1 = min(min(max(a.x, b.x), max(a.y, b.y)), max(a.z, b.z));
    const dt = max(t1.sub(t0), 0).div(STEPS);
    // The Sun's side, its height and the scatter toward the eye.
    const mu0 = max(abs(sunL.y), 0.01), side = sunL.y.sign();
    const c = dir.dot(sunL).negate();
    const hg = float(1 - G * G).div(float(1 + G * G).sub(c.mul(2 * G)).max(1e-4).pow(1.5));
    const acc = vec3(0).toVar(), T = float(1).toVar();
    Loop(STEPS, ({ i }) => {
      const p = eye.add(dir.mul(t0.add(dt.mul(float(i).add(0.5)))));
      const u = p.x.mul(out.x).add(p.z.mul(out.y)), v = p.z.mul(out.x).sub(p.x.mul(out.y));
      // Thinner up and down, and toward the box's sides.
      const fade = smoothstep(HALF, HALF * 0.4, length(p.xz)).mul(exp(p.y.div(H).pow(2).negate()));
      const d = vol.sample(vec3(u.div(TILE_U), p.y.div(TILE_Y), v.div(TILE_V))).r.mul(fade);
      const k = float(1).sub(exp(d.mul(DENSE).mul(dt).negate()));
      // The layer between this point and the Sun dims its light.
      const share = float(1).div(exp(p.y.mul(side).mul(1.7 / 5)).add(1));
      const lit = exp(float(tau).mul(share).div(mu0).negate());
      acc.addAssign(T.mul(k).mul(lit));
      T.mulAssign(float(1).sub(k));
    });
    const alpha = float(1).sub(T);
    return vec4(vec3(...colour).mul(acc).mul(hg).mul(gain).div(alpha.max(1e-4)), alpha);
  });

  const material = new MeshBasicNodeMaterial({ transparent: true, depthWrite: false, side: BackSide });
  const m = march();
  material.colorNode = m.xyz;
  material.opacityNode = m.w;
  const geometry = new BoxGeometry(HALF * 2, TALL * 2, HALF * 2);
  const mesh = new Mesh(geometry, material);
  mesh.frustumCulled = false;
  mesh.renderOrder = 3;
  return {
    mesh,
    // sun: the Sun's direction in the box's frame; out: the way out from Saturn.
    light(sun: Vector3, k: number, outX: number, outZ: number) {
      if (!baked) { volume.image.data = bake(); volume.needsUpdate = true; baked = true; }
      sunL.value.copy(sun); gain.value = k; out.value.set(outX, outZ);
    },
    dispose() { geometry.dispose(); material.dispose(); volume.dispose(); },
  };
}
