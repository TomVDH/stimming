// @ts-nocheck: the TSL types are 0.170; the runtime is 0.186.
// Enceladus: the brightest ground in the Solar System, and its south pole's geysers.
// The ground is the USGS Cassini mosaic (grey) and the 2019 shape model's heights, tinted lightly in code.
// Longitude 0 faces Saturn at the map's centre; east runs right.
import { AdditiveBlending, BoxGeometry, Group, Mesh, MeshBasicNodeMaterial, MeshStandardNodeMaterial, RepeatWrapping, SRGBColorSpace, TextureLoader, Vector3, type Texture } from 'three/webgpu';
import * as TSL from 'three/tsl';
import { Break, Fn, If, Loop, bumpMap, cameraPosition, dot, exp, float, length, max, min, mix, modelWorldMatrix, modelWorldMatrixInverse, mx_noise_float, normalWorld, normalize, positionLocal, positionWorld, pow, screenCoordinate, smoothstep, texture, uniform, uv, vec3, vec4 } from 'three/tsl';
import { WORLDS } from './bodies.ts';

// The tint stops, sRGB 0 to 255: the grooves' pale blue-grey, clean snow.
// After Cassini's colour views, where the tiger stripes run blue-green.
const TINT: [number, number, number][] = [[150, 160, 166], [250, 251, 252]];
const lin = (c: [number, number, number]) => c.map(v => { const s = v / 255; return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4; });
// Minnaert's k: 1 is Lambert; fresh snow darkens a little less toward the limb.
const K = 0.9;
// The relief: the map's fine detail, and the heights over it.
const RELIEF = 0.3, HEIGHT = 0.6;

// The plumes: the box's half width and its height, in radii; how bright it shines.
const PLUME_W = 1.6, PLUME_H = 3.2, PLUME = 0.42;
const STEPS = 36;
const ign = (TSL as any).interleavedGradientNoise;

export type EnceladusMaps = { colour: Texture; height: Texture };

export async function loadEnceladusMaps(): Promise<EnceladusMaps> {
  const ld = new TextureLoader();
  const [colour, height] = await Promise.all(['enceladus', 'enceladus-height'].map(f => ld.loadAsync(`./maps/${f}.webp`)));
  colour.colorSpace = SRGBColorSpace;
  colour.wrapS = height.wrapS = RepeatWrapping;
  colour.anisotropy = 8;
  return { colour, height };
}

// The ice density at p in the box's unit frame: y up from the pole, reach 1.
// Thin jets leave the stripes, then spread into huge slow billows that thin to nothing.
const density = (p, t, bend) => {
  const r = length(p.xz), y = p.y.add(r.mul(r).mul(bend));
  // Billows: the whole column is warped by a slow, large noise, more the higher it climbs.
  const wa = smoothstep(0, 0.8, y).mul(0.7);
  const w = vec3(
    mx_noise_float(vec3(p.x.mul(1.3), y.mul(1.1).sub(t.mul(0.05)), p.z.mul(1.3))),
    mx_noise_float(vec3(p.x.mul(1.3).add(5.2), y.mul(1.1), p.z.mul(1.3).sub(t.mul(0.04)))),
    mx_noise_float(vec3(p.x.mul(1.3).sub(t.mul(0.045)), y.mul(1.1).add(2.7), p.z.mul(1.3).add(9.1)))).mul(wa);
  const q = vec3(p.x.add(w.x), y, p.z.add(w.z));
  const rq = length(q.xz);
  // The fountain's edge opens wide with height: the plume becomes a cloud.
  const cr = float(0.06).add(pow(y, 0.9).mul(0.8));
  const core = exp(rq.div(cr).pow(2).negate());
  // Jets near the vents: thin bright rays, fading out by mid height.
  const u = p.xz.div(r.add(0.08));
  const n1 = mx_noise_float(vec3(u.x.mul(11), u.y.mul(11), y.mul(2.2).sub(t.mul(0.35)))).mul(0.5).add(0.5);
  const n2 = mx_noise_float(vec3(u.x.mul(23).add(4), u.y.mul(23), y.mul(3.5).sub(t.mul(0.55)))).mul(0.5).add(0.5);
  const jets = smoothstep(0.5, 0.8, n1).mul(0.8).add(smoothstep(0.55, 0.85, n2).mul(0.5)).mul(smoothstep(0.6, 0.05, y));
  // Billows: big soft lumps that rise and swell; the gaps between them stay thin.
  const b1 = mx_noise_float(vec3(q.x.mul(2.2), y.mul(1.7).sub(t.mul(0.07)), q.z.mul(2.2))).mul(0.5).add(0.5);
  const b2 = mx_noise_float(vec3(q.x.mul(4.6).add(3.3), y.mul(3.4).sub(t.mul(0.11)), q.z.mul(4.6))).mul(0.5).add(0.5);
  const b3 = mx_noise_float(vec3(q.x.mul(9.5).add(1.7), y.mul(7).sub(t.mul(0.16)), q.z.mul(9.5).add(6.1))).mul(0.5).add(0.5);
  const lumps = smoothstep(0.42, 0.64, b1).mul(1.1).add(smoothstep(0.45, 0.7, b2).mul(0.7)).add(smoothstep(0.5, 0.75, b3).mul(0.5).mul(smoothstep(0.1, 0.6, y))).mul(smoothstep(0.02, 0.35, y));
  // A faint haze rides under all of it.
  const haze = float(0.015);
  // Eruptions swell and fall with the tides, slowly.
  const swell = mx_noise_float(vec3(t.mul(0.04), y.mul(2), 0.7)).mul(0.25).add(0.9);
  // Density thins as it rises and is gone before the box's top, so no cut shows.
  const fall = exp(y.mul(1.9).negate()).mul(smoothstep(0.9, 0.2, y));
  const edge = smoothstep(1.0, 0.3, rq).mul(smoothstep(-0.02, 0.03, y));
  return core.mul(jets.add(lumps).add(haze)).mul(fall).mul(swell).mul(edge);
};

// One ray march through the box, lit by the Sun; fine grains scatter mostly forward.
function plume(sun: Vector3, glow, time, bend: number) {
  const m = new MeshBasicNodeMaterial({ transparent: true, depthWrite: false, blending: AdditiveBlending });
  const l = uniform(sun);
  m.colorNode = Fn(() => {
    const ro = modelWorldMatrixInverse.mul(vec4(cameraPosition, 1)).xyz;
    const rd = normalize(positionLocal.sub(ro));
    const t0 = vec3(-1, -bend, -1).sub(positionLocal).div(rd), t1 = vec3(1, 1, 1).sub(positionLocal).div(rd);
    const tf = max(t0, t1), far = min(min(tf.x, tf.y), min(tf.z, 4));
    const ds = far.div(STEPS).toVar();
    const t = ds.mul(ign(screenCoordinate)).toVar();
    // Henyey-Greenstein, g 0.85: ice grains throw light ahead, so a backlit fountain glows.
    const c = dot(normalize(positionWorld.sub(cameraPosition)), l);
    const hg = float(0.05).div(pow(float(1.7225).sub(c.mul(1.7)), 1.5)).add(0.015);
    const T = float(1).toVar(), L = float(0).toVar();
    Loop(STEPS, () => {
      const q = positionLocal.add(rd.mul(t));
      const d = density(q, time, bend).mul(ds).mul(2.4);
      const a = exp(d.negate());
      L.addAssign(T.mul(a.oneMinus()));
      T.mulAssign(a);
      t.addAssign(ds);
      If(T.lessThan(0.01), () => { Break(); });
    });
    // A soft knee keeps the core from clipping to white, so the jets keep their shape.
    const lit = L.mul(hg).mul(glow);
    return vec3(0.82, 0.92, 1).mul(float(1).sub(exp(lit.mul(1.6).negate())));
  })();
  return m;
}

export function enceladusMaterial(maps: EnceladusMaps, sun: Vector3) {
  const k = uniform(K), relief = uniform(RELIEF), height = uniform(HEIGHT);
  const material = new MeshStandardNodeMaterial({ roughness: 1, metalness: 0 });
  const g = texture(maps.colour, uv()).r.pow(1 / 2.2);
  const [dark, ice] = TINT.map(c => vec3(...lin(c)));
  const c = mix(dark, ice, smoothstep(0.12, 0.62, g));
  const mu0 = max(dot(normalWorld, uniform(sun)), 0.03);
  const mu = max(dot(normalWorld, normalize(cameraPosition.sub(positionWorld))), 0.03);
  material.colorNode = c.mul(pow(mu0.mul(mu), k.sub(1)));
  // The map's fine detail, plus the shape model's heights, make the bump.
  const fine = texture(maps.colour, uv()).r.sub(texture(maps.colour, uv(), 5).r);
  material.normalNode = bumpMap(fine.add(texture(maps.height, uv()).r.mul(height)), relief);
  return { material, k, relief, height };
}

// The fountain stands on the south pole; the moon's spin carries it.
export function makeEnceladusPlume(sun: Vector3) {
  const glow = uniform(PLUME), time = uniform(0);
  const w = WORLDS.enceladus, flat = w.flat;
  // The box reaches down to the curved ground under its width.
  const bend = PLUME_W * PLUME_W / (2 * PLUME_H);
  const box = new BoxGeometry(2, 1 + bend, 2).translate(0, (1 - bend) / 2, 0);
  const mesh = new Mesh(box, plume(sun, glow, time, bend));
  // Local +y points down the axis, away from the south pole.
  mesh.rotation.x = Math.PI;
  mesh.position.set(0, -flat, 0);
  mesh.scale.set(PLUME_W, PLUME_H, PLUME_W);
  const group = new Group();
  group.add(mesh);
  return { group, time, glow, dispose() { box.dispose(); mesh.material.dispose(); } };
}
