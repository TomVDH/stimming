// The signal: pole, brackets, backplate and a three-lamp head.
// An old installation: filament lamps behind ribbed glass lenses.
// Units are metres. The head faces +z, toward the approach road.
import {
  BackSide, CanvasTexture, CatmullRomCurve3, Color, CylinderGeometry, DoubleSide, ExtrudeGeometry,
  Group, LatheGeometry, Mesh, MeshBasicMaterial, MeshPhysicalMaterial, MeshStandardMaterial, NoColorSpace, Object3D, Path, RepeatWrapping, Shape, SphereGeometry,
  SpotLight, SRGBColorSpace, TorusGeometry, TubeGeometry, Vector2, Vector3,
} from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import type { PerspectiveCamera } from 'three';
import type { Lamp, Lamps } from './signal.ts';
import { scene } from './world.ts';
import { seen, setFlare } from './flare.ts';

// Section pitch, housing depth and lens radius.
const P = 0.3, D = 0.26, R = 0.1;
export const HEAD_Y = 2.65;
export const HEAD_Z = 0.055 + 0.07 + D / 2;
const POLE_H = 3.4;

// Tuning for the lit lamps. The Dev sheet edits these.
export const LOOK = { glow: 4.5, halo: 0.35, pool: 10, visor: 0.5, bowl: 1.6, coil: 60, flare: 1 };

const ORDER: Lamp[] = ['red', 'amber', 'green'];
// The light each lamp gives, and the glass tint when it is dark.
const LIGHT: Record<Lamp, number> = { red: 0xff2008, amber: 0xff7a00, green: 0x14ffb4 };
const TINT: Record<Lamp, number> = { red: 0xff1a0c, amber: 0xff9208, green: 0x18ffc4 };
// A filament at about 2700 K.
const WARM = 0xffc58a;

const paint = new MeshStandardMaterial({ color: 0x24282b, roughness: 0.62, metalness: 0.15 });
const door = new MeshStandardMaterial({ color: 0x272b2e, roughness: 0.5, metalness: 0.2 });
const rubber = new MeshStandardMaterial({ color: 0x0b0b0b, roughness: 0.92 });
const zinc = new MeshStandardMaterial({ color: 0x7e8487, roughness: 0.38, metalness: 0.9 });
const board = new MeshStandardMaterial({ color: 0x0c0d0e, roughness: 0.72 });
// Flemish signal yellow, on the pole bands and the board border.
const YELLOW = 0xf2b800;
const border = new MeshStandardMaterial({ color: YELLOW, roughness: 0.45 });

// A canvas texture from a per-pixel function of (u, v) in -1..1.
function texture(size: number, px: (u: number, v: number) => [number, number, number], srgb: boolean) {
  const c = document.createElement('canvas');
  c.width = c.height = size;
  const g = c.getContext('2d')!, img = g.createImageData(size, size);
  for (let j = 0; j < size; j++) for (let i = 0; i < size; i++) {
    const [r, gg, b] = px((i + 0.5) / size * 2 - 1, 1 - (j + 0.5) / size * 2);
    const k = (j * size + i) * 4;
    img.data[k] = r * 255; img.data[k + 1] = gg * 255; img.data[k + 2] = b * 255; img.data[k + 3] = 255;
  }
  g.putImageData(img, 0, 0);
  const t = new CanvasTexture(c);
  t.colorSpace = srgb ? SRGBColorSpace : NoColorSpace;
  t.anisotropy = 4;
  return t;
}

// The lens relief: diamond knurls in the centre, stepped rings outside.
const fract = (x: number) => x - Math.floor(x);
function relief(u: number, v: number) {
  const r = Math.hypot(u, v);
  if (r > 0.96) return 0;
  if (r < 0.42) {
    // The knurl grid turns 45 degrees, so each knurl stands as a diamond.
    const fx = fract((u + v) / Math.SQRT2 / 0.13) - 0.5, fy = fract((u - v) / Math.SQRT2 / 0.13) - 0.5;
    return Math.cos(Math.PI * fx) * Math.cos(Math.PI * fy);
  }
  return fract((r - 0.42) / 0.075);
}
const normals = texture(256, (u, v) => {
  const e = 2 / 256, k = 0.035;
  const dx = (relief(u + e, v) - relief(u - e, v)) * k / e;
  const dy = (relief(u, v + e) - relief(u, v - e)) * k / e;
  const n = new Vector3(-dx, -dy, 1).normalize();
  return [n.x * 0.5 + 0.5, n.y * 0.5 + 0.5, n.z * 0.5 + 0.5];
}, false);
// The lit face: a hot spot from the filament, the prisms catching it.
const face = texture(128, (u, v) => {
  const r = Math.hypot(u, v);
  const hot = 0.5 + 0.5 * Math.exp(-r * r / 0.18);
  const grain = 0.82 + 0.18 * relief(u, v);
  const edge = r > 0.93 ? 0.45 : 1;
  const b = Math.min(1, hot * grain * edge);
  return [b, b, b];
}, true);
// The inside of the visor: lit near the lens, dark at the tip.
const fade = texture(64, (_u, v) => { const b = Math.pow((1 - v) / 2, 2.2); return [b, b, b]; }, true);

function roundedRect<T extends Path>(w: number, h: number, r: number, path: T): T {
  const x = -w / 2, y = -h / 2;
  path.moveTo(x + r, y);
  path.lineTo(x + w - r, y); path.quadraticCurveTo(x + w, y, x + w, y + r);
  path.lineTo(x + w, y + h - r); path.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  path.lineTo(x + r, y + h); path.quadraticCurveTo(x, y + h, x, y + h - r);
  path.lineTo(x, y + r); path.quadraticCurveTo(x, y, x + r, y);
  return path;
}
const put = (o: Object3D, parent: Object3D, x = 0, y = 0, z = 0) => { o.position.set(x, y, z); parent.add(o); return o; };

export const signal = new Group();
const head = put(new Group(), signal, 0, HEAD_Y, HEAD_Z);

// A door: a rounded square with a hole for the lens.
const doorShape = roundedRect(0.286, 0.286, 0.03, new Shape());
const hole = new Path(); hole.absarc(0, 0, R + 0.006, 0, Math.PI * 2, true);
doorShape.holes.push(hole);
const doorGeo = new ExtrudeGeometry(doorShape, { depth: 0.014, bevelEnabled: true, bevelThickness: 0.004, bevelSize: 0.004, bevelSegments: 2, curveSegments: 32 });
// The housing stops short of the front; a throat holds the reflector.
const CAV = 0.09;
const boxGeo = new RoundedBoxGeometry(0.3, P - 0.004, D - CAV, 3, 0.024);
const throatShape = roundedRect(0.3, P - 0.004, 0.024, new Shape());
const throatHole = new Path(); throatHole.absarc(0, 0, R + 0.008, 0, Math.PI * 2, true);
throatShape.holes.push(throatHole);
const throatGeo = new ExtrudeGeometry(throatShape, { depth: CAV - 0.008, bevelEnabled: false, curveSegments: 32 });

// The reflector: a parabolic bowl; the filament sits at its focus.
const FOCUS = 0.034;
const bowlPts: Vector2[] = [];
for (let k = 0; k <= 24; k++) {
  const r = 0.014 + (R + 0.006 - 0.014) * k / 24;
  bowlPts.push(new Vector2(r, r * r / (4 * FOCUS)));
}
const BOWL = bowlPts[24].y;
const bowlGeo = new LatheGeometry(bowlPts, 48).rotateX(Math.PI / 2);
const bulbGeo = new SphereGeometry(0.017, 20, 12);
const coilGeo = new TorusGeometry(0.0055, 0.0013, 6, 28);
// Inside the housing it is dark, so the bowl reflects little of the sky.
const chrome = new MeshStandardMaterial({ color: 0xdfe3e6, metalness: 1, roughness: 0.14, side: DoubleSide, envMapIntensity: 0.1 });

// The lens: a shallow dome, with planar UVs for the relief.
const DOME = 0.42, cap = Math.asin(R / DOME);
const lensGeo = new SphereGeometry(DOME, 48, 12, 0, Math.PI * 2, 0, cap);
lensGeo.rotateX(Math.PI / 2);
lensGeo.translate(0, 0, -DOME * Math.cos(cap));
{
  const p = lensGeo.attributes.position, uv = lensGeo.attributes.uv;
  for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) / (2 * R) + 0.5, p.getY(i) / (2 * R) + 0.5);
}
// Pressed glass is thick: its edge shows as a glass band inside the door.
const EDGE = 0.016;
const edgeGeo = new CylinderGeometry(R, R, EDGE, 48, 1, true).rotateX(Math.PI / 2).translate(0, 0, -EDGE / 2);
const gasket = new TorusGeometry(R + 0.003, 0.006, 8, 48);

// The visor: an open hood over the top two thirds, longer at the top.
const VL = 0.2, VR = R + 0.026;
const visorGeo = new CylinderGeometry(VR, VR, VL, 40, 1, true, Math.PI - 2.15, 4.3);
visorGeo.rotateX(Math.PI / 2);
{
  const p = visorGeo.attributes.position;
  for (let i = 0; i < p.count; i++) if (p.getZ(i) > 0) p.setZ(i, p.getZ(i) + 0.05 * (p.getY(i) / VR));
  visorGeo.computeVertexNormals();
}
const hinge = new CylinderGeometry(0.007, 0.007, 0.034, 10);
const screw = new CylinderGeometry(0.009, 0.009, 0.008, 12).rotateX(Math.PI / 2);

interface LampParts {
  glass: MeshPhysicalMaterial; inner: MeshStandardMaterial; bowl: MeshStandardMaterial; bulb: MeshBasicMaterial; coil: MeshBasicMaterial;
  pool: SpotLight; at: Vector3; tint: Color;
}
export const LAMPS = {} as Record<Lamp, LampParts>;

ORDER.forEach((lamp, i) => {
  const y = (1 - i) * P, front = D / 2;
  put(new Mesh(boxGeo, paint), head, 0, y, -CAV / 2);
  put(new Mesh(throatGeo, paint), head, 0, y, front - CAV);
  put(new Mesh(doorGeo, door), head, 0, y, front - 0.006);
  // Behind the glass: the bowl, the bulb and its coil.
  const mouth = front - 0.004;
  const bowl = chrome.clone();
  bowl.emissive = new Color(WARM);
  bowl.emissiveIntensity = 0;
  put(new Mesh(bowlGeo, bowl), head, 0, y, mouth - BOWL);
  const bulb = new MeshBasicMaterial({ color: new Color(WARM).multiplyScalar(0.05), transparent: true, opacity: 0.55, depthWrite: false });
  put(new Mesh(bulbGeo, bulb), head, 0, y, mouth - BOWL + FOCUS).userData.see = true;
  const coil = new MeshBasicMaterial({ color: new Color(0) });
  put(new Mesh(coilGeo, coil), head, 0, y, mouth - BOWL + FOCUS).userData.see = true;
  // Thick ribbed glass: deep colour, it bends and splits the view behind.
  const glass = new MeshPhysicalMaterial({
    color: new Color(TINT[lamp]).multiplyScalar(0.7), transmission: 0.7, thickness: 0.03, ior: 1.52,
    roughness: 0.12, metalness: 0, dispersion: 0.3,
    attenuationColor: new Color(TINT[lamp]), attenuationDistance: 0.035,
    clearcoat: 1, clearcoatRoughness: 0.03, normalMap: normals, normalScale: new Vector2(1.4, 1.4),
    emissive: new Color(LIGHT[lamp]), emissiveMap: face, emissiveIntensity: 0,
  });
  put(new Mesh(lensGeo, glass), head, 0, y, front + 0.008).userData.see = true;
  put(new Mesh(edgeGeo, glass), head, 0, y, front + 0.008).userData.see = true;
  put(new Mesh(gasket, rubber), head, 0, y, front + 0.008);
  const z0 = front + 0.012 + VL / 2;
  put(new Mesh(visorGeo, paint), head, 0, y, z0);
  const inner = new MeshStandardMaterial({ color: 0x111314, roughness: 0.7, side: BackSide, emissive: new Color(LIGHT[lamp]), emissiveMap: fade, emissiveIntensity: 0 });
  put(new Mesh(visorGeo, inner), head, 0, y, z0);
  for (const s of [-1, 1]) put(new Mesh(hinge, zinc), head, -0.147, y + s * 0.085, front + 0.004);
  put(new Mesh(screw, zinc), head, 0.128, y, front + 0.016);
  // A wide cone throws the lamp's colour onto the road ahead.
  const pool = new SpotLight(LIGHT[lamp], 0, 0, 0.55, 0.9, 2);
  put(pool, head, 0, y, front + 0.02);
  pool.target.position.set(0, -HEAD_Y, 9);
  head.add(pool.target);
  LAMPS[lamp] = { glass, inner, bowl, bulb, coil, pool, at: new Vector3(0, y, front + 0.012), tint: new Color(LIGHT[lamp]).lerp(new Color(0xffffff), 0.3) };
});

// The backplate: black, with a yellow border, its back black too.
const BW = 0.66, BH = 1.12, BZ = D / 2 - 0.075;
const plate = new ExtrudeGeometry(roundedRect(BW, BH, 0.05, new Shape()), { depth: 0.006, bevelEnabled: false, curveSegments: 8 });
put(new Mesh(plate, board), head, 0, 0, BZ);
const ring = roundedRect(BW, BH, 0.05, new Shape());
ring.holes.push(roundedRect(BW - 0.1, BH - 0.1, 0.03, new Path()));
put(new Mesh(new ExtrudeGeometry(ring, { depth: 0.002, bevelEnabled: false, curveSegments: 8 }), border), head, 0, 0, BZ + 0.0055);
// Screws hold the board to the housing.
for (const sx of [-1, 1]) for (const sy of [-1, 0, 1]) put(new Mesh(screw, zinc), head, sx * 0.21, sy * 0.42, BZ + 0.01);

// The pole: Flemish black and yellow bands, a base flange with four nuts, a black cap.
const BAND = 0.3;
const bands = document.createElement('canvas');
bands.width = 4; bands.height = 64;
const pen = bands.getContext('2d')!;
pen.fillStyle = '#' + YELLOW.toString(16).padStart(6, '0');
pen.fillRect(0, 0, 4, 32);
pen.fillStyle = '#121314';
pen.fillRect(0, 32, 4, 32);
const bandMap = new CanvasTexture(bands);
bandMap.colorSpace = SRGBColorSpace;
bandMap.wrapS = bandMap.wrapT = RepeatWrapping;
bandMap.repeat.set(1, POLE_H / (2 * BAND));
const poleSkin = new MeshStandardMaterial({ map: bandMap, roughness: 0.5, metalness: 0.15 });
put(new Mesh(new CylinderGeometry(0.05, 0.058, POLE_H, 32), poleSkin), signal, 0, POLE_H / 2, 0);
put(new Mesh(new SphereGeometry(0.051, 24, 8, 0, Math.PI * 2, 0, Math.PI / 2), paint), signal, 0, POLE_H, 0);
put(new Mesh(new CylinderGeometry(0.13, 0.13, 0.018, 32), zinc), signal, 0, 0.009, 0);
const nut = new CylinderGeometry(0.016, 0.016, 0.022, 6);
for (let k = 0; k < 4; k++) {
  const a = Math.PI / 4 + k * Math.PI / 2;
  put(new Mesh(nut, zinc), signal, Math.cos(a) * 0.095, 0.029, Math.sin(a) * 0.095);
}

// Two clamps on the pole, each with an arm to the back of the head.
const band = new CylinderGeometry(0.064, 0.064, 0.05, 28);
const arm = new RoundedBoxGeometry(0.05, 0.04, HEAD_Z - D / 2 - 0.03, 2, 0.006);
const flange = new RoundedBoxGeometry(0.12, 0.09, 0.012, 2, 0.004);
const bolt = new CylinderGeometry(0.011, 0.011, 0.02, 6);
for (const s of [-1, 1]) {
  const y = HEAD_Y + s * 0.33;
  put(new Mesh(band, zinc), signal, 0, y, 0);
  put(new Mesh(arm, zinc), signal, 0, y, (HEAD_Z - D / 2 + 0.03) / 2);
  put(new Mesh(flange, zinc), signal, 0, y, HEAD_Z - D / 2 - 0.006);
  for (const bx of [-1, 1]) {
    put(new Mesh(bolt, zinc), signal, bx * 0.068, y, 0).rotation.z = Math.PI / 2;
    for (const by of [-1, 1]) put(new Mesh(screw, zinc), signal, bx * 0.04, y + by * 0.028, HEAD_Z - D / 2 - 0.014).rotation.y = Math.PI;
  }
}

// The cable leaves the head's top and enters the pole above it.
const cable = new CatmullRomCurve3([
  new Vector3(0, HEAD_Y + 1.5 * P - 0.01, HEAD_Z - 0.06),
  new Vector3(0, HEAD_Y + 1.5 * P + 0.09, HEAD_Z - 0.09),
  new Vector3(0, HEAD_Y + 1.5 * P + 0.14, 0.09),
  new Vector3(0, HEAD_Y + 1.5 * P + 0.13, 0.045),
]);
put(new Mesh(new TubeGeometry(cable, 24, 0.008, 8), rubber), signal);

scene.add(signal);
signal.updateMatrixWorld(true);
for (const l of ORDER) head.localToWorld(LAMPS[l].at);

const toEye = new Vector3();
// The seen share eases over this many seconds, so a part edge does not flicker it.
const SEEN_TAU = 0.06;
const shown = [0, 0, 0];
// Lamp levels in, lit glass, visor, bowl, flare and road pool out.
// An incandescent beam is brightest straight ahead.
// Returns true while a flare still eases; dt Infinity snaps it.
export function lightLamps(levels: Lamps, cam: PerspectiveCamera, dt = Infinity) {
  // The flare must use this frame's camera, not the last one.
  cam.updateMatrixWorld();
  const eye = cam.position;
  const ease = 1 - Math.exp(-dt / SEEN_TAU);
  let busy = false;
  ORDER.forEach((l, i) => {
    const p = LAMPS[l], k = levels[l];
    toEye.subVectors(eye, p.at).normalize();
    const face = Math.max(0, toEye.z);
    p.glass.emissiveIntensity = k * LOOK.glow * (0.25 + 0.75 * face * face);
    p.inner.emissiveIntensity = k * LOOK.visor;
    // The coil is far brighter than anything else; the bloom catches it.
    p.coil.color.set(WARM).multiplyScalar(k * LOOK.coil);
    p.bulb.color.set(WARM).multiplyScalar(0.05 + k * LOOK.coil * 0.08);
    p.bowl.emissiveIntensity = k * LOOK.bowl;
    p.pool.intensity = k * LOOK.pool;
    // The streak shows only when the eye sits in the beam; the glow is wider.
    const beam = Math.pow(face, 6);
    const goal = k * face > 0.002 ? seen(p.at, R, eye, signal) : 0;
    const d = goal - shown[i];
    shown[i] = Math.abs(d) < 0.003 ? goal : shown[i] + d * ease;
    if (shown[i] !== goal) busy = true;
    const open = shown[i];
    setFlare(i, p.at, R, cam, p.tint, k * beam * open * LOOK.flare, k * face * face * open * LOOK.halo);
  });
  return busy;
}
