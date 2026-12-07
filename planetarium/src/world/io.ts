// @ts-nocheck: the TSL types are 0.170; the runtime is 0.186.
// Io: sulphur plains, dark volcano spots, Pele's red ring.
// The ground is the USGS colour mosaic from Galileo and Voyager.
// Longitude 0 faces Jupiter along +x; the leading apex, 90° west, is +z.
import { AdditiveBlending, DoubleSide, Group, Mesh, MeshBasicNodeMaterial, MeshStandardNodeMaterial, RepeatWrapping, SRGBColorSpace, SphereGeometry, TextureLoader, Vector3 } from 'three/webgpu';
import { abs, float, cameraPosition, dot, max, modelWorldMatrix, mx_noise_float, normalView, normalWorld, normalize, positionLocal, positionView, positionWorld, pow, smoothstep, texture, uniform, uv, vec3, vec4 } from 'three/tsl';
import { WORLDS } from './bodies.ts';

// Minnaert's k: 1 is Lambert; Io's limb darkens a little less.
const K = 0.8;
// The map's brightness on the stage; Io is a little brighter than Jupiter.
const GAIN = 1.9;
// A colour gain per channel, toward Galileo's true-colour disc.
const TINT = [1, 1.16, 0.68];
// Umbrella plumes: [latitude, east longitude, height km, reach km, colour, strength].
// Pele's is faint and wide; Prometheus's is small and bright.
const PLUMES: [number, number, number, number, [number, number, number], number][] = [
  [-18.7, 104.7, 300, 600, [0.9, 0.78, 0.7], 0.5],
  [-1.5, -153, 100, 150, [0.72, 0.82, 1], 1],
];
// The plumes' overall brightness.
const GLOW = 0.35;
const DEG = Math.PI / 180;

// One plume: a dome over its vent, bright where the eye grazes its shell.
function plume(sun: Vector3, glow, colour: [number, number, number], strength: number) {
  const m = new MeshBasicNodeMaterial({ transparent: true, depthWrite: false, blending: AdditiveBlending, side: DoubleSide });
  const c = abs(dot(normalView, normalize(positionView.negate())));
  const shell = float(0.2).div(max(c, 0.2));
  // Filaments run up the canopy.
  const n = normalize(positionLocal);
  const streak = mx_noise_float(vec3(n.x.mul(9), n.z.mul(9), n.y.mul(1.5))).mul(0.5).add(0.75);
  // Lit while the Sun stands over the vent, a little past the terminator.
  const up = normalize(modelWorldMatrix.mul(vec4(0, 1, 0, 0)).xyz), l = uniform(sun);
  const lit = smoothstep(-0.2, 0.15, dot(up, l));
  // The dust scatters forward: brighter toward the Sun.
  const fw = pow(max(dot(normalize(positionWorld.sub(cameraPosition)), l), 0), 6).mul(1.5).add(1);
  m.colorNode = vec3(...colour).mul(glow).mul(strength).mul(shell).mul(streak).mul(lit).mul(fw);
  return m;
}

export function makeIo(sun: Vector3) {
  const k = uniform(K), gain = uniform(GAIN), tint = uniform(vec3(...TINT));
  // The map's centre is longitude 0, the face toward Jupiter; east runs right.
  const map = new TextureLoader().load('./maps/io.webp');
  map.colorSpace = SRGBColorSpace;
  map.wrapS = RepeatWrapping;
  map.anisotropy = 8;
  const material = new MeshStandardNodeMaterial({ roughness: 1, metalness: 0 });
  // Lambert's diffuse times (mu0 mu)^(k - 1) gives Minnaert's law.
  const mu0 = max(dot(normalWorld, uniform(sun)), 0.03);
  const mu = max(dot(normalWorld, normalize(cameraPosition.sub(positionWorld))), 0.03);
  material.colorNode = texture(map, uv()).rgb.mul(tint).mul(gain).mul(pow(mu0.mul(mu), k.sub(1)));
  // QA reaches the uniforms through the material.
  // The plumes stand on the globe; Io's spin carries them.
  const glow = uniform(GLOW), plumes = new Group(), dome = new SphereGeometry(1, 64, 24, 0, 2 * Math.PI, 0, Math.PI / 2);
  const R = WORLDS.io.rKm, Y = new Vector3(0, 1, 0);
  for (const [la, lo, h, w, col, k0] of PLUMES) {
    const up = new Vector3(Math.cos(la * DEG) * Math.cos(lo * DEG), Math.sin(la * DEG), -Math.cos(la * DEG) * Math.sin(lo * DEG));
    const mesh = new Mesh(dome, plume(sun, glow, col, k0));
    mesh.position.copy(up);
    mesh.quaternion.setFromUnitVectors(Y, up);
    mesh.scale.set(w / R, h / R, w / R);
    plumes.add(mesh);
  }
  material.userData.u = { k, gain, tint, glow };
  return {
    material, plumes, u: { k, gain, tint, glow },
    dispose: () => { material.dispose(); map.dispose(); dome.dispose(); for (const p of plumes.children) (p as Mesh).material.dispose(); },
  };
}

export type Io = ReturnType<typeof makeIo>;
