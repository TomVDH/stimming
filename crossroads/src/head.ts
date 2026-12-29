// The signal rig: the pole or mount and the heads of one region.
// A spec from regions.ts drives every part. Units are metres.
// Every head faces +z, toward the approach road.
import {
  BackSide, CanvasTexture, CatmullRomCurve3, CircleGeometry, Color, CylinderGeometry, DoubleSide, ExtrudeGeometry,
  Group, LatheGeometry, Mesh, MeshBasicMaterial, MeshPhysicalMaterial, MeshStandardMaterial, Object3D, Path,
  RepeatWrapping, Shape, SphereGeometry, SpotLight, SRGBColorSpace, TorusGeometry, TubeGeometry, Vector2, Vector3,
} from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import type { PerspectiveCamera } from 'three';
import { CYCLE } from './signal.ts';
import type { LampId, Lamps, Region } from './signal.ts';

// Dots in the Dutch wait ring.
const RING = 24;
import { aimKey, scene } from './world.ts';
import { seen, setFlare, clearFlares } from './flare.ts';
import { boardMaps, faceMap, glyphMap, normalMap, visorFade } from './lens.ts';
import { specOf } from './regions.ts';
import { dust, grime, prism, spangle } from './surface.ts';
import type { HeadSpec, Section, Spec } from './regions.ts';

// Tuning for the lit lamps. The Dev sheet edits these.
export const LOOK = { glow: 4.5, halo: 0.35, pool: 10, visor: 0.5, bowl: 1.6, coil: 60, flare: 1, led: 5 };
// A filament at about 2700 K.
const WARM = 0xffc58a;

const rubber = new MeshStandardMaterial({ color: 0x0b0b0b, roughness: 0.92 });
// Hot-dip zinc: brackets, bolts, bare poles.
const zincOf = (color = 0x8a9093) => new MeshStandardMaterial({ color, roughness: 0.9, metalness: 0.9, map: spangle.color, roughnessMap: spangle.rough });
const zinc = zincOf();
// Painted plastic or metal: dust streaks, dull dirt, orange peel, a thin clear coat.
const paintOf = (color: number, rough: number, metal = 0.05) => new MeshPhysicalMaterial({
  color, roughness: rough, metalness: metal, map: grime.color, roughnessMap: grime.rough,
  normalMap: grime.peel, normalScale: new Vector2(0.12, 0.12), clearcoat: 0.25, clearcoatRoughness: 0.35,
});
// Cast concrete: pale, rough, dull.
const concrete = new MeshStandardMaterial({ color: 0x8d8a84, roughness: 0.95, map: grime.color, roughnessMap: grime.rough });
// Inside the housing it is dark, so the bowl reflects little of the sky.
const chrome = new MeshStandardMaterial({ color: 0xdfe3e6, metalness: 1, roughness: 0.14, side: DoubleSide, envMapIntensity: 0.1 });

function roundedRect<T extends Path>(w: number, h: number, r: number, path: T): T {
  const x = -w / 2, y = -h / 2;
  path.moveTo(x + r, y);
  path.lineTo(x + w - r, y); path.quadraticCurveTo(x + w, y, x + w, y + r);
  path.lineTo(x + w, y + h - r); path.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  path.lineTo(x + r, y + h); path.quadraticCurveTo(x, y + h, x, y + h - r);
  path.lineTo(x, y + r); path.quadraticCurveTo(x, y, x + r, y);
  return path;
}
const put = <T extends Object3D>(o: T, parent: Object3D, x = 0, y = 0, z = 0) => { o.position.set(x, y, z); parent.add(o); return o; };
const mesh = (g: ConstructorParameters<typeof Mesh>[0], m: ConstructorParameters<typeof Mesh>[1]) => new Mesh(g, m);
const screw = new CylinderGeometry(0.009, 0.009, 0.008, 12).rotateX(Math.PI / 2);

interface LampPart {
  lamp: LampId;
  glass: MeshPhysicalMaterial;
  inner: MeshStandardMaterial | null;
  bowl: MeshStandardMaterial | null;
  bulb: MeshBasicMaterial | null;
  coil: MeshBasicMaterial | null;
  board: MeshStandardMaterial | null;
  pool: SpotLight;
  // The lens front centre: in head space while built, then in world space.
  at: Vector3;
  head: Object3D;
  r: number;
  tint: Color;
}

// The live rig: its group, its lamps, and where the camera looks.
export const rig = {
  group: new Group(),
  spec: specOf('be'),
  lamps: [] as LampPart[],
  // The head centre, and the wide view's aim.
  look: new Vector3(0, 2.65, 0.26),
  far: new Vector3(0, 2.25, 0),
  counter: null as null | { mat: MeshBasicMaterial; ctx: CanvasRenderingContext2D; tex: CanvasTexture; shown: string },
  ring: null as null | { dots: Mesh[]; on: MeshBasicMaterial; off: MeshStandardMaterial; shown: number },
};

// The lens dome: shallow, with planar UVs for the relief.
function lensGeo(r: number) {
  const dome = r * 4.2, cap = Math.asin(r / dome);
  const g = new SphereGeometry(dome, 48, 12, 0, Math.PI * 2, 0, cap);
  g.rotateX(Math.PI / 2);
  g.translate(0, 0, -dome * Math.cos(cap));
  const p = g.attributes.position, uv = g.attributes.uv;
  for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) / (2 * r) + 0.5, p.getY(i) / (2 * r) + 0.5);
  return g;
}

// A visor over one lens, open at the bottom unless it is a tunnel.
const visorArc = (kind: Spec['visor']) => kind === 'tunnel' ? Math.PI * 2 : kind === 'cut' ? 3.2 : 4.3;
function visorGeo(kind: Spec['visor'], r: number, len: number) {
  const vr = r + 0.026;
  const arc = visorArc(kind);
  const g = new CylinderGeometry(vr, vr, len, 40, 1, true, Math.PI - arc / 2, arc);
  g.rotateX(Math.PI / 2);
  // A hood reaches further at the top than at the sides.
  if (kind !== 'tunnel') {
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) if (p.getZ(i) > 0) p.setZ(i, p.getZ(i) + len * 0.25 * (p.getY(i) / vr));
    g.computeVertexNormals();
  }
  return g;
}

// One section: housing, door, lamp source, glass, visor, road light.
function section(spec: Spec, head: Group, s: Section, x: number, y: number, pitch: number, paint: MeshPhysicalMaterial) {
  const { r } = s, D = spec.depth, front = D / 2;
  const w = 2 * r + pad(r);
  const light = spec.light[s.lamp] ?? 0xffffff, tint = spec.tint[s.lamp] ?? 0xffffff;
  if (spec.body === 'box') {
    // The housing stops short of the front; a throat holds the reflector.
    const CAV = Math.min(0.09, D * 0.35);
    put(mesh(new RoundedBoxGeometry(w, pitch - 0.004, D - CAV, 3, 0.024), spec.back ? paintOf(spec.back, spec.rough) : paint), head, x, y, -CAV / 2);
    const throat = roundedRect(w, pitch - 0.004, 0.024, new Shape());
    const th = new Path(); th.absarc(0, 0, r + 0.008, 0, Math.PI * 2, true);
    throat.holes.push(th);
    put(mesh(new ExtrudeGeometry(throat, { depth: CAV - 0.008, bevelEnabled: false, curveSegments: 32 }), paint), head, x, y, front - CAV);
    // A door: a rounded square with a hole for the lens.
    const door = roundedRect(w - 0.014, w - 0.014, 0.03, new Shape());
    const dh = new Path(); dh.absarc(0, 0, r + 0.006, 0, Math.PI * 2, true);
    door.holes.push(dh);
    const doorMat = paint.clone(); doorMat.roughness = Math.max(0.2, paint.roughness - 0.12);
    put(mesh(new ExtrudeGeometry(door, { depth: 0.014, bevelEnabled: true, bevelThickness: 0.004, bevelSize: 0.004, bevelSegments: 2, curveSegments: 32 }), doorMat), head, x, y, front - 0.006);
    for (const sy of [-1, 1]) put(mesh(new CylinderGeometry(0.007, 0.007, 0.034, 10), zinc), head, x - w / 2 + 0.003, y + sy * 0.085 * r / 0.1, front + 0.004);
    // A wing-nut latch holds the door shut.
    put(mesh(new CylinderGeometry(0.011, 0.012, 0.012, 16).rotateX(Math.PI / 2), zinc), head, x + w / 2 - 0.022, y, front + 0.016);
    put(mesh(new RoundedBoxGeometry(0.007, 0.034, 0.012, 2, 0.003), zinc), head, x + w / 2 - 0.022, y, front + 0.026);
  }

  const mouth = front - 0.004;
  let bowl: MeshStandardMaterial | null = null, bulb: MeshBasicMaterial | null = null, coil: MeshBasicMaterial | null = null, board: MeshStandardMaterial | null = null;
  // An arrow module has a smooth lens; the arrow shows on the board behind.
  const glyph = s.glyph ?? 'ball';
  // A thin bar or a dot lights a small area, so its glow is weaker.
  const small = glyph === 'barH' || glyph === 'barV' || glyph === 'dot';
  if (spec.source === 'bulb') {
    // The reflector: a parabolic bowl; the filament sits at its focus.
    const focus = r * 0.34, pts: Vector2[] = [];
    for (let k = 0; k <= 24; k++) { const rr = 0.14 * r + (r * 0.92) * k / 24; pts.push(new Vector2(rr, rr * rr / (4 * focus))); }
    const depthB = pts[24].y;
    bowl = chrome.clone(); bowl.emissive = new Color(WARM); bowl.emissiveIntensity = 0;
    put(mesh(new LatheGeometry(pts, 48).rotateX(Math.PI / 2), bowl), head, x, y, mouth - depthB);
    bulb = new MeshBasicMaterial({ color: new Color(WARM).multiplyScalar(0.05), transparent: true, opacity: 0.55, depthWrite: false });
    put(mesh(new SphereGeometry(r * 0.17, 20, 12), bulb), head, x, y, mouth - depthB + focus).userData.see = true;
    coil = new MeshBasicMaterial({ color: new Color(0) });
    put(mesh(new TorusGeometry(r * 0.055, r * 0.013, 6, 28), coil), head, x, y, mouth - depthB + focus).userData.see = true;
  } else {
    // The LED board sits close behind the lens, in a dark cup.
    const maps = boardMaps(spec.pattern, glyph);
    board = new MeshStandardMaterial({ color: spec.clear ? new Color(0xd8dadc) : new Color(tint).lerp(new Color(0xffffff), 0.15), map: maps.color, roughness: 0.35,
      emissive: new Color(light), emissiveMap: maps.lit, emissiveIntensity: 0 });
    put(mesh(new CircleGeometry(r * 0.97, 48), board), head, x, y, mouth - 0.02).userData.see = true;
    put(mesh(new CylinderGeometry(r + 0.004, r + 0.004, 0.024, 40, 1, true).rotateX(Math.PI / 2), rubber), head, x, y, mouth - 0.008);
  }

  // The glass: thick prism glass on filament lamps, clear polycarbonate on LEDs.
  const bulbGlass = spec.source === 'bulb';
  const mask = glyph === 'ball' ? null : glyphMap(glyph);
  const glass = new MeshPhysicalMaterial({
    color: bulbGlass ? new Color(tint).multiplyScalar(0.7) : spec.clear ? new Color(0xf4f6f8)
      : spec.smoked ? new Color(tint).lerp(new Color(0x303438), 0.8) : new Color(tint).lerp(new Color(0xffffff), 0.2),
    transmission: bulbGlass ? 0.7 : spec.smoked ? 0.75 : 0.9, thickness: bulbGlass ? 0.03 : 0.006, ior: bulbGlass ? 1.52 : 1.58,
    roughness: bulbGlass ? 0.12 : 0.05, metalness: 0, dispersion: bulbGlass ? 0.3 : 0.1,
    attenuationColor: spec.clear ? new Color(0xffffff) : new Color(tint), attenuationDistance: bulbGlass ? 0.035 : 0.05,
    clearcoat: 1, clearcoatRoughness: 0.12, clearcoatRoughnessMap: dust.rough, normalMap: normalMap(glyph === 'ball' ? spec.pattern : 'fresnel'), normalScale: new Vector2(1.4, 1.4),
    emissive: new Color(light), emissiveMap: faceMap(spec.pattern, glyph), emissiveIntensity: 0,
  });
  // An arrow lens on a filament lamp: black paint round the arrow.
  if (mask && bulbGlass) { glass.map = mask; glass.transmissionMap = mask; }
  const lensZ = front + 0.008;
  put(mesh(lensGeo(r), glass), head, x, y, lensZ).userData.see = true;
  if (bulbGlass) {
    // Pressed glass is thick: its edge shows as a glass band inside the door.
    put(mesh(new CylinderGeometry(r, r, 0.016, 48, 1, true).rotateX(Math.PI / 2).translate(0, 0, -0.008), glass), head, x, y, lensZ).userData.see = true;
  }
  put(mesh(new TorusGeometry(r + 0.003, 0.006, 8, 48), rubber), head, x, y, lensZ);
  // A retaining ring holds the lens; four screws hold the ring.
  const bezel = new Shape(); bezel.absarc(0, 0, r + 0.02, 0, Math.PI * 2, false);
  const bh = new Path(); bh.absarc(0, 0, r + 0.005, 0, Math.PI * 2, true);
  bezel.holes.push(bh);
  const bezelMat = spec.body === 'slim' ? paintOf(0x26282a, 0.55) : paint;
  put(mesh(new ExtrudeGeometry(bezel, { depth: 0.003, bevelEnabled: true, bevelThickness: 0.002, bevelSize: 0.0015, bevelSegments: 2, curveSegments: 48 }), bezelMat), head, x, y, front + 0.009);
  for (let k = 0; k < 4; k++) {
    const a = Math.PI / 4 + k * Math.PI / 2;
    put(mesh(screw, zinc), head, x + Math.cos(a) * (r + 0.0125), y + Math.sin(a) * (r + 0.0125), front + 0.012).scale.setScalar(0.55);
  }

  let inner: MeshStandardMaterial | null = null;
  if (spec.visor !== 'none') {
    const vg = visorGeo(spec.visor, r, spec.visorLen * r / 0.1);
    const z0 = front + 0.012 + spec.visorLen * r / 0.1 / 2;
    put(mesh(vg, paint), head, x, y, z0);
    inner = new MeshStandardMaterial({ color: 0x111314, roughness: 0.7, side: BackSide, emissive: new Color(light), emissiveMap: visorFade, emissiveIntensity: 0 });
    put(mesh(vg, inner), head, x, y, z0);
    // A collar at the root and a rolled lip at the tip give the sheet its thickness.
    const len = spec.visorLen * r / 0.1, vr = r + 0.026, arc = visorArc(spec.visor), open = arc < Math.PI * 2;
    put(mesh(new CylinderGeometry(vr + 0.003, vr + 0.003, 0.016, 40, 1, true, Math.PI - arc / 2, arc).rotateX(Math.PI / 2), paint), head, x, y, front + 0.02);
    const tip: Vector3[] = [];
    for (let k = 0; k <= (open ? 40 : 39); k++) {
      const t = Math.PI - arc / 2 + arc * k / 40, py = -vr * Math.cos(t);
      tip.push(new Vector3(vr * Math.sin(t), py, len / 2 + (open ? len * 0.25 * py / vr : 0)));
    }
    put(mesh(new TubeGeometry(new CatmullRomCurve3(tip, !open), 64, 0.0035, 6, !open), paint), head, x, y, z0);
  }

  // A wide cone throws the lamp's colour onto the road ahead.
  const pool = new SpotLight(light, 0, 0, 0.55, 0.9, 2);
  put(pool, head, x, y, front + 0.02);
  pool.target.position.set(x, -head.position.y, 9);
  head.add(pool.target);
  return {
    lamp: s.lamp, glass, inner, bowl, bulb, coil, board, pool, r, head,
    at: new Vector3(x, y, front + 0.012), tint: new Color(light).lerp(new Color(0xffffff), 0.3).multiplyScalar(small ? 0.3 : 1),
  } satisfies LampPart;
}

// The housing margin round a lens; a small repeater lens takes less.
const pad = (r: number) => 0.1 * Math.min(1, r / 0.1);

// The size of a head along and across, from its sections.
function headSize(h: HeadSpec) {
  const pitches = h.sections.map(s => 2 * s.r + pad(s.r));
  return { along: pitches.reduce((a, b) => a + b, 0), across: Math.max(...pitches), pitches };
}

// One head with its backplate; returns its lamps.
function buildHead(spec: Spec, h: HeadSpec, parent: Group, z: number) {
  const head = put(new Group(), parent, h.x, h.y, z);
  const paint = paintOf(spec.housing, spec.rough);
  const { along, across, pitches } = headSize(h);
  const lamps: LampPart[] = [];
  // Sections run top to bottom, or left to right.
  let c = along / 2;
  h.sections.forEach((s, i) => {
    const mid = c - pitches[i] / 2;
    c -= pitches[i];
    lamps.push(h.horizontal ? section(spec, head, s, -mid, 0, pitches[i], paint) : section(spec, head, s, 0, mid, pitches[i], paint));
  });
  const [W, H] = h.horizontal ? [along, across] : [across, along];
  if (spec.body === 'box') {
    // A flange rings each joint between sections; two bolts close it.
    const CAV = Math.min(0.09, spec.depth * 0.35), bd = spec.depth - CAV - 0.02;
    let e = along / 2;
    pitches.slice(0, -1).forEach(pt => {
      e -= pt;
      const [jx, jy] = h.horizontal ? [-e, 0] : [0, e];
      const fl = h.horizontal ? new RoundedBoxGeometry(0.012, H + 0.012, bd, 2, 0.004) : new RoundedBoxGeometry(W + 0.012, 0.012, bd, 2, 0.004);
      put(mesh(fl, paint), head, jx, jy, -CAV / 2);
      for (const sd of [-1, 1]) {
        const b = put(mesh(new CylinderGeometry(0.006, 0.006, 0.016, 6), zinc), head, jx + (h.horizontal ? 0 : sd * (W / 2 + 0.004)), jy + (h.horizontal ? sd * (H / 2 + 0.004) : 0), -CAV / 2);
        if (!h.horizontal) b.rotation.z = Math.PI / 2;
      }
    });
    // A pipe fitting on top takes the cable or the hanger.
    const fz = spec.mount === 'side' ? -0.06 : 0;
    put(mesh(new CylinderGeometry(0.026, 0.026, 0.016, 6), zinc), head, 0, H / 2 + 0.008, fz);
    put(mesh(new CylinderGeometry(0.019, 0.019, 0.03, 16), zinc), head, 0, H / 2 + 0.03, fz);
  }
  // Stiffening ribs run down the back of the case.
  for (const sd of [-1, 1]) {
    const rib = h.horizontal ? new RoundedBoxGeometry(W - 0.06, 0.014, 0.02, 2, 0.005) : new RoundedBoxGeometry(0.014, H - 0.06, 0.02, 2, 0.005);
    put(mesh(rib, paint), head, h.horizontal ? 0 : sd * W * 0.28, h.horizontal ? sd * H * 0.28 : 0, -spec.depth / 2 - 0.006);
  }
  if (spec.body === 'slim') {
    // One flat case behind all the lenses.
    const [w, hh] = h.horizontal ? [along, across] : [across, along];
    put(mesh(new RoundedBoxGeometry(w, hh, spec.depth, 4, Math.min(0.05, spec.depth / 2.2)), paint), head, 0, 0, 0);
  }
  if (spec.plate) {
    const p = spec.plate;
    const [w, hh] = h.horizontal ? [along + 2 * p.margin[1], across + 2 * p.margin[0]] : [across + 2 * p.margin[0], along + 2 * p.margin[1]];
    const bz = spec.depth / 2 - 0.075;
    const board = paintOf(p.color, 0.72);
    put(mesh(new ExtrudeGeometry(roundedRect(w, hh, p.corner, new Shape()), { depth: 0.004, bevelEnabled: true, bevelThickness: 0.001, bevelSize: 0.001, bevelSegments: 1, curveSegments: 8 }), board), head, 0, 0, bz + 0.001);
    // The sheet folds back at its edge into a stiffening return.
    const ret = roundedRect(w, hh, p.corner, new Shape());
    ret.holes.push(roundedRect(w - 0.006, hh - 0.006, Math.max(0.004, p.corner - 0.003), new Path()));
    put(mesh(new ExtrudeGeometry(ret, { depth: 0.022, bevelEnabled: false, curveSegments: 8 }), board), head, 0, 0, bz - 0.021);
    if (p.borderW > 0) {
      const ring = roundedRect(w, hh, p.corner, new Shape());
      ring.holes.push(roundedRect(w - 2 * p.borderW, hh - 2 * p.borderW, Math.max(0.005, p.corner - p.borderW * 0.4), new Path()));
      // Retroreflective sheeting: a fine prism relief, a glossy face.
      const border = new MeshStandardMaterial({ color: p.border, roughness: 0.28, normalMap: prism.normal, normalScale: new Vector2(0.25, 0.25) });
      put(mesh(new ExtrudeGeometry(ring, { depth: 0.002, bevelEnabled: false, curveSegments: 8 }), border), head, 0, 0, bz + 0.0055);
    }
    for (const sx of [-1, 1]) for (const sy of [-1, 0, 1]) put(mesh(screw, zinc), head, sx * (w / 2 - 0.12), sy * (hh / 2 - 0.14), bz + 0.01);
  }
  return { head, lamps, along, across };
}

// A pole skin: plain paint, or bands of two colours.
function poleSkin(spec: Spec, h: number) {
  const p = spec.pole;
  if (!p.bands) return p.metal > 0.6 ? zincOf(p.color) : paintOf(p.color, 0.5, p.metal);
  // One canvas row per 5 mm of pole, drawn from the ground up.
  const rows = Math.ceil(h / 0.005);
  const c = document.createElement('canvas');
  c.width = 4; c.height = rows;
  const pen = c.getContext('2d')!;
  const hex = (n: number) => '#' + n.toString(16).padStart(6, '0');
  const from = p.bandFrom ?? 0, to = p.bandTo ?? h, band = p.band ?? 0.3;
  for (let j = 0; j < rows; j++) {
    const y = (j + 0.5) * 0.005;
    const col = y < from ? p.foot ?? p.color : y > to ? p.color : p.bands[Math.floor((y - from) / band) % 2 ? 0 : 1];
    pen.fillStyle = hex(col);
    pen.fillRect(0, rows - 1 - j, 4, 1);
  }
  const map = new CanvasTexture(c);
  map.colorSpace = SRGBColorSpace;
  map.wrapS = RepeatWrapping;
  return new MeshPhysicalMaterial({ map, roughness: 0.5, metalness: p.metal, roughnessMap: grime.rough, normalMap: grime.peel, normalScale: new Vector2(0.12, 0.12), clearcoat: 0.2, clearcoatRoughness: 0.4 });
}

// An ID plate wrapped round the pole at eye height, facing the road.
function tag(spec: Spec, g: Group, x: number, h: number, rad: number) {
  const t = spec.tag!, y = 1.65;
  const r = rad * 1.16 + (rad - rad * 1.16) * y / h + 0.0015;
  const c = document.createElement('canvas');
  c.width = 256; c.height = Math.round(256 * t.h / t.w);
  const pen = c.getContext('2d')!;
  const hex = (n: number) => '#' + n.toString(16).padStart(6, '0');
  pen.fillStyle = hex(t.bg); pen.fillRect(0, 0, c.width, c.height);
  pen.strokeStyle = hex(t.fg); pen.lineWidth = 6; pen.strokeRect(8, 8, c.width - 16, c.height - 16);
  pen.fillStyle = hex(t.fg); pen.textAlign = 'center'; pen.textBaseline = 'middle';
  const lh = (c.height - 24) / t.lines.length;
  pen.font = `bold ${Math.round(lh * 0.72)}px "Iosevka Term Slab", monospace`;
  t.lines.forEach((line, i) => pen.fillText(line, c.width / 2, 12 + lh * (i + 0.5)));
  const map = new CanvasTexture(c);
  map.colorSpace = SRGBColorSpace;
  map.anisotropy = 4;
  const arc = t.w / r;
  const plate = new MeshStandardMaterial({ map, roughness: 0.55, metalness: 0.1 });
  const m = put(mesh(new CylinderGeometry(r, r, t.h, 24, 1, true, -arc / 2, arc), plate), g, x, y, 0);
  m.receiveShadow = true;
}

// A pole at x, with a base flange and a cap.
function pole(spec: Spec, g: Group, x: number, h: number, rad = 0.05, main = false) {
  if (main && spec.tag) tag(spec, g, x, h, rad);
  if (main && spec.callBox) {
    // A yellow push-button box on the pole: a button and a speaker grille.
    const bx = x + rad * 1.1 + 0.05;
    put(mesh(new RoundedBoxGeometry(0.1, 0.24, 0.1, 3, 0.012), paintOf(0xf2c300, 0.45)), g, bx, 1.1, 0);
    put(mesh(new CylinderGeometry(0.022, 0.022, 0.012, 24).rotateX(Math.PI / 2), paintOf(0x2a2c2e, 0.4)), g, bx, 1.06, 0.054);
    put(mesh(new CylinderGeometry(0.026, 0.026, 0.004, 24).rotateX(Math.PI / 2), rubber), g, bx, 1.16, 0.051);
  }
  const skin = poleSkin(spec, h);
  put(mesh(new CylinderGeometry(rad, rad * 1.16, h, 32), skin), g, x, h / 2, 0);
  put(mesh(new SphereGeometry(rad * 1.02, 24, 8, 0, Math.PI * 2, 0, Math.PI / 2), new MeshStandardMaterial({ color: 0x1a1c1e, roughness: 0.6 })), g, x, h, 0);
  // A concrete footing, a square base plate and a weld at the root.
  const B = rad * 1.16;
  put(mesh(new RoundedBoxGeometry(B * 5.2, 0.06, B * 5.2, 2, 0.012), concrete), g, x, 0.03 - 0.02, 0);
  put(mesh(new RoundedBoxGeometry(B * 3.4, 0.022, B * 3.4, 2, 0.004), zinc), g, x, 0.051, 0);
  put(mesh(new TorusGeometry(B, 0.008, 6, 32).rotateX(Math.PI / 2), zinc), g, x, 0.064, 0);
  // Four anchor bolts: threaded rod, washer and nut.
  for (let k = 0; k < 4; k++) {
    const a = Math.PI / 4 + k * Math.PI / 2, bx = x + Math.cos(a) * B * 1.95, bz = Math.sin(a) * B * 1.95;
    put(mesh(new CylinderGeometry(0.011, 0.011, 0.06, 10), zinc), g, bx, 0.085, bz);
    put(mesh(new CylinderGeometry(0.026, 0.026, 0.004, 16), zinc), g, bx, 0.064, bz);
    put(mesh(new CylinderGeometry(0.021, 0.021, 0.02, 6), zinc), g, bx, 0.076, bz);
  }
  // A handhole cover low on the pole, away from the road; two screws close it.
  const hy = 0.5, hr = rad * 1.16 + (rad - rad * 1.16) * hy / h + 0.003, arc = 0.075 / hr;
  put(mesh(new CylinderGeometry(hr, hr, 0.2, 16, 1, true, Math.PI - arc / 2, arc), skin), g, x, hy, 0);
  for (const sy of [-0.085, 0.085]) put(mesh(screw, zinc), g, x, hy + sy, -hr - 0.002).rotation.y = Math.PI;
  return skin;
}

// The countdown: a dark box of two lit digits beside the head.
function counter(g: Group, x: number, y: number, z: number, k = 1) {
  const c = document.createElement('canvas');
  c.width = 128; c.height = 96;
  const ctx = c.getContext('2d')!;
  const tex = new CanvasTexture(c);
  tex.colorSpace = SRGBColorSpace;
  const mat = new MeshBasicMaterial({ map: tex, color: new Color(1, 1, 1) });
  // k scales the box; a big timer is k 1.5.
  const box = put(new Group(), g, x, y, z);
  box.scale.setScalar(k);
  put(mesh(new RoundedBoxGeometry(0.36, 0.3, 0.12, 3, 0.02), new MeshStandardMaterial({ color: 0x15171a, roughness: 0.6 })), box);
  put(mesh(new RoundedBoxGeometry(0.3, 0.22, 0.004, 2, 0.002), mat), box, 0, 0, 0.061);
  rig.counter = { mat, ctx, tex, shown: '' };
}

// The green arrow plate: matte black, a green arrow pointing right.
function arrowSign(g: Group, x: number, y: number, z: number) {
  const c = document.createElement('canvas');
  c.width = c.height = 256;
  const pen = c.getContext('2d')!;
  pen.fillStyle = '#0d0e0f'; pen.fillRect(0, 0, 256, 256);
  pen.fillStyle = '#1f9d4a';
  pen.beginPath();
  pen.moveTo(52, 108); pen.lineTo(140, 108); pen.lineTo(140, 66); pen.lineTo(208, 128);
  pen.lineTo(140, 190); pen.lineTo(140, 148); pen.lineTo(52, 148); pen.closePath(); pen.fill();
  const map = new CanvasTexture(c);
  map.colorSpace = SRGBColorSpace;
  map.anisotropy = 4;
  put(mesh(new RoundedBoxGeometry(0.25, 0.25, 0.008, 2, 0.003), paintOf(0x0d0e0f, 0.6)), g, x, y, z - 0.005);
  put(mesh(new RoundedBoxGeometry(0.244, 0.244, 0.002, 1, 0.001), new MeshStandardMaterial({ map, roughness: 0.5 })), g, x, y, z);
  // A strap bracket ties the plate to the head.
  put(mesh(new RoundedBoxGeometry(0.1, 0.03, 0.006, 2, 0.002), zinc), g, x - 0.15, y, z - 0.012);
}

// Seven-segment digits, drawn into the counter's canvas.
const SEGS = ['1110111', '0010010', '1011101', '1011011', '0111010', '1101011', '1101111', '1010010', '1111111', '1111011'];
function drawCounter(text: string, colour: string) {
  const k = rig.counter!;
  const { ctx } = k;
  ctx.fillStyle = '#050505'; ctx.fillRect(0, 0, 128, 96);
  [...text.padStart(2, ' ')].forEach((ch, i) => {
    const ox = 14 + i * 56, oy = 12, W = 40, H = 72, t = 7;
    const on = ch === ' ' ? '0000000' : SEGS[+ch];
    // Segments: top, upper left, upper right, middle, lower left, lower right, bottom.
    const bars: [number, number, number, number][] = [
      [ox + t, oy, W - 2 * t, t], [ox, oy + t, t, H / 2 - t], [ox + W - t, oy + t, t, H / 2 - t], [ox + t, oy + H / 2 - t / 2, W - 2 * t, t],
      [ox, oy + H / 2, t, H / 2 - t], [ox + W - t, oy + H / 2, t, H / 2 - t], [ox + t, oy + H - t, W - 2 * t, t],
    ];
    bars.forEach((b, j) => { ctx.fillStyle = on[j] === '1' ? colour : '#1a0d0b'; ctx.fillRect(...b); });
  });
  k.tex.needsUpdate = true;
}

// Builds a region's rig, in place of the last one.
export function build(id: Region) {
  const old = rig.group;
  scene.remove(old);
  old.traverse(o => {
    const m = o as Mesh;
    if (m.geometry) m.geometry.dispose();
    if (m.material) (Array.isArray(m.material) ? m.material : [m.material]).forEach(x => x.dispose());
    if ((o as SpotLight).isSpotLight) (o as SpotLight).dispose();
  });
  rig.counter = null;
  rig.ring = null;
  shown.length = 0;
  const spec = rig.spec = specOf(id);
  const g = rig.group = new Group();
  rig.lamps = [];
  const z = 0.055 + 0.07 + spec.depth / 2;

  if (spec.mount === 'side') {
    const h0 = spec.heads[0];
    const top = h0.y + headSize(h0).along / 2;
    pole(spec, g, 0, top + 0.3, 0.05, true);
    for (const h of spec.heads) {
      const b = buildHead(spec, h, g, z);
      rig.lamps.push(...b.lamps);
      // Two clamps on the pole, each with an arm to the back of the head.
      for (const s of [-1, 1]) {
        const y = h.y + s * b.along * 0.37;
        put(mesh(new CylinderGeometry(0.064, 0.064, 0.05, 28), zinc), g, 0, y, 0);
        put(mesh(new RoundedBoxGeometry(0.05, 0.04, z - spec.depth / 2 - 0.03, 2, 0.006), zinc), g, 0, y, (z - spec.depth / 2 + 0.03) / 2);
        put(mesh(new RoundedBoxGeometry(0.12, 0.09, 0.012, 2, 0.004), zinc), g, 0, y, z - spec.depth / 2 - 0.006);
      }
      // The cable leaves the head's top and enters the pole above it.
      const ty = h.y + b.along / 2;
      const cable = new CatmullRomCurve3([
        new Vector3(0, ty - 0.01, z - 0.06), new Vector3(0, ty + 0.09, z - 0.09),
        new Vector3(0, ty + 0.14, 0.09), new Vector3(0, ty + 0.13, 0.045),
      ]);
      put(mesh(new TubeGeometry(cable, 24, 0.008, 8), rubber), g);
    }
  } else if (spec.mount === 'arm') {
    // A mast arm from the pole out over the lane; the heads hang below it.
    const armY = Math.max(...spec.heads.map(h => h.y + (h.horizontal ? headSize(h).across : headSize(h).along) / 2)) + 0.18;
    const PR = 0.085;
    pole(spec, g, 0, armY + 0.7, PR, true);
    const reach = Math.min(...spec.heads.map(h => h.x)) - 0.6;
    const arm = poleSkin(spec, 3);
    // The arm tapers and rises 0.1 m toward its tip.
    const L = -reach, RISE = 0.1, tilt = Math.atan(RISE / L);
    const armAt = (x: number) => armY + RISE * x / reach;
    const armR = (x: number) => 0.075 - 0.025 * x / reach;
    const beam = put(mesh(new CylinderGeometry(0.05, 0.075, L, 28).rotateZ(Math.PI / 2), arm), g, reach / 2, armY + RISE / 2, 0);
    beam.rotation.z = -tilt;
    // A cap closes the tip.
    const cap = put(mesh(new SphereGeometry(0.05, 20, 8, 0, Math.PI * 2, 0, Math.PI / 2).rotateZ(Math.PI / 2), new MeshStandardMaterial({ color: 0x1a1c1e, roughness: 0.6 })), g, reach, armAt(reach), 0);
    cap.scale.set(0.4, 1, 1);
    // A flange plate on a pole bracket; gussets and six bolts hold it.
    const fx = -PR - 0.012;
    put(mesh(new RoundedBoxGeometry(0.024, 0.34, 0.26, 2, 0.006), arm), g, fx, armY, 0);
    put(mesh(new RoundedBoxGeometry(0.03, 0.3, 0.2, 2, 0.006), zinc), g, -PR + 0.004, armY, 0);
    const tri = new Shape([new Vector2(0, 0), new Vector2(0.17, 0), new Vector2(0, 0.09)]);
    const gusset = new ExtrudeGeometry(tri, { depth: 0.01, bevelEnabled: false }).translate(0, 0, -0.005);
    for (const sd of [-1, 1]) {
      const gm = put(mesh(gusset, arm), g, fx - 0.012, armY + sd * 0.065, 0);
      gm.scale.set(-1, sd, 1);
    }
    for (const by of [-0.13, 0, 0.13]) for (const bz of [-0.095, 0.095]) {
      put(mesh(new CylinderGeometry(0.014, 0.014, 0.014, 6).rotateZ(Math.PI / 2), zinc), g, fx - 0.018, armY + by, bz);
    }
    // A tie rod from higher on the pole holds the arm; a clevis at each end.
    const tx = reach * 0.55, ty = armAt(tx) + armR(tx);
    const tie = new CatmullRomCurve3([new Vector3(-PR, armY + 0.6, 0), new Vector3(tx, ty, 0)]);
    put(mesh(new TubeGeometry(tie, 2, 0.016, 8), zinc), g);
    put(mesh(new RoundedBoxGeometry(0.03, 0.06, 0.05, 2, 0.006), zinc), g, -PR - 0.012, armY + 0.6, 0);
    put(mesh(new RoundedBoxGeometry(0.06, 0.03, 0.05, 2, 0.006), zinc), g, tx, ty + 0.01, 0);
    for (const h of spec.heads) {
      const b = buildHead(spec, h, g, 0);
      rig.lamps.push(...b.lamps);
      const tall = h.horizontal ? b.across : b.along, wide = h.horizontal ? b.along : b.across;
      const top = h.y + tall / 2, ay = armAt(h.x), ar = armR(h.x);
      // A clamp-on bracket: a band round the arm and a body below it.
      const band = put(mesh(new CylinderGeometry(ar + 0.008, ar + 0.008, 0.07, 24, 1).rotateZ(Math.PI / 2), zinc), g, h.x, ay, 0);
      band.rotation.z = -tilt;
      put(mesh(new RoundedBoxGeometry(0.1, 0.06, 0.08, 2, 0.01), zinc), g, h.x, ay - ar - 0.02, 0);
      for (const sd of [-1, 1]) put(mesh(new CylinderGeometry(0.008, 0.008, 0.02, 6), zinc), g, h.x + sd * 0.035, ay + ar + 0.012, 0);
      const low = ay - ar - 0.05;
      if (spec.bracket === 'twin') {
        // A drop pipe behind the head; two level pipes clamp its top and bottom.
        const bz = -spec.depth / 2 - 0.035, lowY = h.y - tall * 0.34;
        put(mesh(new CylinderGeometry(0.024, 0.024, low - lowY + 0.03, 12), zinc), g, h.x, (low + lowY) / 2, bz);
        for (const py of [h.y + tall * 0.34, lowY]) {
          put(mesh(new CylinderGeometry(0.02, 0.02, wide * 0.82, 12).rotateZ(Math.PI / 2), zinc), g, h.x, py, bz);
          for (const sx of [-1, 1]) put(mesh(new RoundedBoxGeometry(0.04, 0.05, 0.05, 2, 0.006), zinc), g, h.x + sx * wide * 0.3, py, bz + 0.02);
        }
        // Flexible conduit loops from the arm into the back of the case.
        const cx = h.x + wide * 0.3;
        const loop = new CatmullRomCurve3([
          new Vector3(h.x + 0.07, ay - ar * 0.6, 0.02), new Vector3(h.x + 0.2, ay - 0.16, 0.05),
          new Vector3(cx + 0.04, h.y + tall * 0.1, -spec.depth / 2 - 0.05), new Vector3(cx, h.y, -spec.depth / 2 + 0.005),
        ]);
        put(mesh(new TubeGeometry(loop, 40, 0.011, 8), rubber), g);
      } else {
        // A hanger pipe drops to the head's top fitting.
        put(mesh(new CylinderGeometry(0.022, 0.022, low - top, 12), zinc), g, h.x, (low + top) / 2, 0);
        // The cable leaves the arm and loops down into the fitting.
        const loop = new CatmullRomCurve3([
          new Vector3(h.x + 0.08, ay - ar * 0.7, 0.03), new Vector3(h.x + 0.16, ay - 0.15, 0.06),
          new Vector3(h.x + 0.09, top + 0.06, 0.06), new Vector3(h.x + 0.03, top + 0.035, 0.02),
        ]);
        put(mesh(new TubeGeometry(loop, 40, 0.009, 8), rubber), g);
      }
    }
  } else {
    // A span wire from pole to pole; each head hangs from a hanger.
    const wireY = Math.max(...spec.heads.map(h => h.y + headSize(h).along / 2)) + 0.35;
    const far = -7.5;
    const PH = wireY + 1.2, PR = 0.13;
    const rAt = (y: number) => PR * 1.16 - PR * 0.16 * y / PH;
    // A clamp band and an eye bolt take a wire on the span side.
    const clamp = (px: number, cy: number, out: number) => {
      put(mesh(new CylinderGeometry(rAt(cy) + 0.012, rAt(cy) + 0.012, 0.06, 28), zinc), g, px, cy, 0);
      put(mesh(new TorusGeometry(0.018, 0.005, 6, 16).rotateY(Math.PI / 2), zinc), g, px - out * (rAt(cy) + 0.03), cy, 0);
    };
    pole(spec, g, 0.4, PH, PR, true);
    pole(spec, g, far, PH, PR);
    for (const [px, out] of [[0.4, 1], [far, -1]]) {
      clamp(px, wireY, out);
      // A guy wire from the top pulls back against the span; a guard sleeve near the ground.
      const top = new Vector3(px, PH - 0.3, 0), foot = new Vector3(px + out * 2.4, 0.04, -0.6);
      put(mesh(new CylinderGeometry(rAt(PH - 0.3) + 0.012, rAt(PH - 0.3) + 0.012, 0.05, 28), zinc), g, px, PH - 0.3, 0);
      put(mesh(new TubeGeometry(new CatmullRomCurve3([top, foot]), 2, 0.006, 6), zinc), g);
      const guard = new CatmullRomCurve3([foot.clone().lerp(top, 0.02), foot.clone().lerp(top, 0.3)]);
      put(mesh(new TubeGeometry(guard, 2, 0.022, 12), new MeshStandardMaterial({ color: 0xf2c200, roughness: 0.45 })), g);
      put(mesh(new CylinderGeometry(0.06, 0.08, 0.06, 12), concrete), g, foot.x, 0.02, foot.z);
    }
    // The wire sags 0.25 m at mid span.
    const mid = (0.4 + far) / 2, half = (0.4 - far) / 2;
    const sag = (x: number) => wireY - 0.25 * (1 - ((x - mid) / half) ** 2);
    const pts: Vector3[] = [];
    for (let k = 0; k <= 32; k++) { const x = 0.4 + (far - 0.4) * k / 32; pts.push(new Vector3(x, sag(x), 0)); }
    put(mesh(new TubeGeometry(new CatmullRomCurve3(pts), 64, 0.007, 6), rubber), g);
    for (const h of spec.heads) {
      const b = buildHead(spec, h, g, 0);
      rig.lamps.push(...b.lamps);
      const top = h.y + b.along / 2, wy = sag(h.x);
      put(mesh(new CylinderGeometry(0.03, 0.03, wy - top, 12), zinc), g, h.x, (wy + top) / 2, 0);
      put(mesh(new RoundedBoxGeometry(0.1, 0.07, 0.07, 2, 0.01), zinc), g, h.x, wy, 0);
    }
    // A tether wire below the heads stops them swinging in the wind.
    const low = Math.min(...spec.heads.map(h => h.y - headSize(h).along / 2)) - 0.18;
    const tie = [new Vector3(0.4, low + 0.05, 0), new Vector3(mid, low, 0), new Vector3(far, low + 0.05, 0)];
    put(mesh(new TubeGeometry(new CatmullRomCurve3(tie), 48, 0.005, 6), rubber), g);
    clamp(0.4, low + 0.05, 1);
    clamp(far, low + 0.05, -1);
    for (const h of spec.heads) {
      const bottom = h.y - headSize(h).along / 2;
      put(mesh(new CylinderGeometry(0.008, 0.008, bottom - low, 8), zinc), g, h.x, (bottom + low) / 2, 0);
    }
  }
  if (spec.extra === 'waitRing') {
    // The wait ring: white dots round the red lamp go out one by one.
    const red = rig.lamps.find(l => l.lamp === 'red')!;
    const on = new MeshBasicMaterial({ color: new Color(2.2, 2.2, 2.1) });
    const off = new MeshStandardMaterial({ color: 0x2a2c2e, roughness: 0.3 });
    const dot = new SphereGeometry(0.0055, 10, 6);
    const dots: Mesh[] = [];
    for (let k = 0; k < RING; k++) {
      const a = Math.PI / 2 - k / RING * Math.PI * 2;
      dots.push(put(mesh(dot, off), red.head, red.at.x + Math.cos(a) * (red.r + 0.034), red.at.y + Math.sin(a) * (red.r + 0.034), red.at.z - 0.003));
    }
    rig.ring = { dots, on, off, shown: -1 };
  }
  if (spec.sign === 'greenArrow') {
    // A fixed green arrow on a black plate beside the red: turn right on red.
    const h0 = spec.heads[0], red = rig.lamps.find(l => l.lamp === 'red')!;
    arrowSign(g, h0.x + headSize(h0).across / 2 + 0.16, h0.y + red.at.y, z + spec.depth / 2 - 0.06);
  }
  if (spec.extra === 'countdown') {
    const right = spec.counter === 'right';
    const h0 = right ? spec.heads[spec.heads.length - 1] : spec.heads[0], s0 = headSize(h0), ck = spec.counterScale ?? 1;
    if (h0.horizontal) {
      const sd = right ? 1 : -1, cz = spec.mount === 'side' ? z : 0;
      counter(g, h0.x + sd * (s0.along / 2 + 0.07 + 0.18 * ck), h0.y, cz, ck);
      // Two straps tie the counter to the end of the head.
      for (const dy of [-0.09, 0.09]) put(mesh(new RoundedBoxGeometry(0.09, 0.025, 0.06, 2, 0.004), zinc), g, h0.x + sd * (s0.along / 2 + 0.035), h0.y + dy, cz);
    }
    else counter(g, h0.x + s0.across / 2 + 0.1 + 0.18 * ck, h0.y - s0.along / 2 + 0.15 * ck, z, ck);
  }

  // Every solid part casts and takes shadow; glass and lamps do not cast.
  g.traverse(o => {
    const m = o as Mesh;
    if (!m.isMesh) return;
    m.castShadow = !m.userData.see;
    m.receiveShadow = true;
  });
  scene.add(g);
  g.updateMatrixWorld(true);
  for (const l of rig.lamps) l.head.localToWorld(l.at);
  // The camera looks at the middle of all heads, top to bottom.
  const cx = spec.heads.reduce((a, h) => a + h.x, 0) / spec.heads.length;
  const tall = (h: HeadSpec) => (h.horizontal ? headSize(h).across : headSize(h).along) / 2;
  const lo = Math.min(...spec.heads.map(h => h.y - tall(h))), hi = Math.max(...spec.heads.map(h => h.y + tall(h)));
  const cy = (lo + hi) / 2;
  rig.look.set(cx, cy, spec.mount === 'side' ? z : 0);
  // The wide view drops to show the pole, but keeps the top head in frame.
  rig.far.set(spec.mount === 'side' ? 0 : cx, Math.max(cy - 0.4, hi - 1.15), 0);
  aimKey(rig.look);
  clearFlares();
}

const toEye = new Vector3();
// The seen share eases over this many seconds, so a part edge does not flicker it.
const SEEN_TAU = 0.06;
const shown: number[] = [];

// Lamp levels in, lit glass, visor, source, flare and road pool out.
// An incandescent beam is brightest straight ahead.
// Returns true while a flare still eases; dt Infinity snaps it.
export function lightLamps(levels: Lamps, cd: { lamp: 'red' | 'green'; secs: number } | null, cam: PerspectiveCamera, dt = Infinity) {
  // The flare must use this frame's camera, not the last one.
  cam.updateMatrixWorld();
  const eye = cam.position;
  const ease = 1 - Math.exp(-dt / SEEN_TAU);
  let busy = false;
  rig.lamps.forEach((p, i) => {
    const k = levels[p.lamp] ?? 0;
    toEye.subVectors(eye, p.at).normalize();
    const face = Math.max(0, toEye.z);
    p.glass.emissiveIntensity = k * LOOK.glow * (0.25 + 0.75 * face * face) * (p.board ? 0.35 : 1);
    // An LED beam is tight, so little of it lights the visor.
    if (p.inner) p.inner.emissiveIntensity = k * LOOK.visor * (p.board ? 0.25 : 1);
    // The coil is far brighter than anything else; the bloom catches it.
    if (p.coil) p.coil.color.set(WARM).multiplyScalar(k * LOOK.coil);
    if (p.bulb) p.bulb.color.set(WARM).multiplyScalar(0.05 + k * LOOK.coil * 0.08);
    if (p.bowl) p.bowl.emissiveIntensity = k * LOOK.bowl;
    if (p.board) p.board.emissiveIntensity = k * LOOK.led;
    p.pool.intensity = k * LOOK.pool * (p.r / 0.1) ** 2;
    // The core glows only when the eye sits in the beam; the halo is wider.
    const beam = Math.pow(face, 6);
    const goal = k * face > 0.002 ? seen(p.at, p.r, eye, rig.group) : 0;
    const d = goal - (shown[i] ?? 0);
    shown[i] = Math.abs(d) < 0.003 ? goal : (shown[i] ?? 0) + d * ease;
    if (shown[i] !== goal) busy = true;
    const open = shown[i];
    setFlare(i, p.at, p.r, cam, p.tint, k * beam * open * LOOK.flare, k * face * face * open * LOOK.halo);
  });
  if (rig.ring) {
    // The dots left stand for the share of the red still to run.
    const n = cd?.lamp === 'red' ? Math.min(RING, Math.ceil(cd.secs / Math.max(1, CYCLE.red) * RING)) : 0;
    if (n !== rig.ring.shown) {
      rig.ring.shown = n;
      rig.ring.dots.forEach((d, k) => { d.material = k < n ? rig.ring!.on : rig.ring!.off; });
    }
  }
  if (rig.counter) {
    const text = cd ? String(Math.min(99, cd.secs)) : '';
    const key = text + (cd?.lamp ?? '');
    if (key !== rig.counter.shown) {
      rig.counter.shown = key;
      drawCounter(text, cd?.lamp === 'green' ? '#3dffb0' : '#ff3a1c');
    }
    // Lit digits sit above 1, so the bloom catches them.
    rig.counter.mat.color.setScalar(cd ? 2.4 : 1);
  }
  return busy;
}

