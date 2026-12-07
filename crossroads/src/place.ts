// The crossroads: two narrow polder roads, verges, ditches, poplars, fields, one far farm.
// The pole stands at the origin, on the right-hand verge of road A, just before road B.
// Road A runs along z; road B runs along x. Units are metres.
import {
  AdditiveBlending, BoxGeometry, BufferAttribute, BufferGeometry, CanvasTexture, Color, CylinderGeometry,
  ExtrudeGeometry, Group, IcosahedronGeometry, InstancedMesh, Matrix4, Mesh, MeshBasicMaterial, MeshStandardMaterial,
  PlaneGeometry, PointLight, Quaternion, RepeatWrapping, Shape, SphereGeometry, Sprite, SpriteMaterial, SRGBColorSpace, Vector3,
} from 'three';
import { scene } from './world.ts';

// Road A: its centre line and half width. Road B: the same along z.
export const ROAD = { ax: -3.5, bz: -3.75, half: 2.75 };
// A ditch: a trough beside each road, past a verge.
const DITCH = { off: 3.1, half: 1.3, depth: 0.6, water: -0.36 };
// Ditches stop short of the junction; culverts carry the roads over.
const GAP = 7;
const FAR = 220;

// Small value noise for the textures and the ground tint.
const hash = (x: number, y: number) => {
  const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453;
  return s - Math.floor(s);
};
function noise(x: number, y: number) {
  const ix = Math.floor(x), iy = Math.floor(y), fx = x - ix, fy = y - iy;
  const ux = fx * fx * (3 - 2 * fx), uy = fy * fy * (3 - 2 * fy);
  const a = hash(ix, iy), b = hash(ix + 1, iy), c = hash(ix, iy + 1), d = hash(ix + 1, iy + 1);
  return a + (b - a) * ux + (c - a) * uy + (a - b - c + d) * ux * uy;
}
const fbm = (x: number, y: number, n = 4) => {
  let v = 0, a = 0.5, f = 1;
  for (let i = 0; i < n; i++) { v += a * noise(x * f, y * f); a *= 0.5; f *= 2.03; }
  return v;
};

// A canvas texture from a per-pixel function of (u, v) in 0..1, tiled.
function tex(w: number, h: number, px: (u: number, v: number) => [number, number, number, number?]) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  const g = c.getContext('2d')!, img = g.createImageData(w, h);
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
    const [r, gg, b, a = 1] = px(i / w, j / h);
    const k = (j * w + i) * 4;
    img.data[k] = r * 255; img.data[k + 1] = gg * 255; img.data[k + 2] = b * 255; img.data[k + 3] = a * 255;
  }
  g.putImageData(img, 0, 0);
  const t = new CanvasTexture(c);
  t.wrapS = t.wrapT = RepeatWrapping;
  t.anisotropy = 8;
  return t;
}

// Asphalt: u runs across the road, v along 8 m of it.
// Two polished wheel tracks per lane; grit, tar seams and old patches.
const AS_LEN = 8;
function asphalt(rough: boolean) {
  return tex(256, 512, (u, v) => {
    const grit = hash(u * 913, v * 1771) * 0.5 + fbm(u * 40, v * 80, 3) * 0.5;
    const track = [0.17, 0.33, 0.67, 0.83].reduce((m, c) => Math.max(m, Math.exp(-(((u - c) / 0.045) ** 2))), 0);
    const patch = fbm(u * 3 + 7, v * 1.5, 3) > 0.7 ? 1 : 0;
    const seam = Math.abs(u - 0.5) < 0.006 || Math.abs(fbm(u * 2, v * 9, 2) - 0.5) < 0.004 ? 1 : 0;
    if (rough) {
      const r = 0.9 - 0.14 * track + 0.06 * grit - 0.05 * patch - 0.12 * seam;
      return [r, r, r];
    }
    const b = 0.2 + 0.1 * grit + 0.012 * track - 0.025 * patch - 0.07 * seam;
    return [b, b * 1.0, b * 1.02];
  });
}
const roadMap = asphalt(false);
roadMap.colorSpace = SRGBColorSpace;
const roadRough = asphalt(true);
const roadMat = new MeshStandardMaterial({ map: roadMap, roughnessMap: roadRough, roughness: 1, metalness: 0 });

// Worn white paint: whole in the middle, gone in patches.
const wear = tex(64, 256, (u, v) => {
  const n = fbm(u * 6, v * 24, 4);
  const a = Math.min(1, Math.max(0, (n - 0.36) * 3.2)) * (0.7 + 0.3 * hash(u * 300, v * 900));
  return [1, 1, 1, a];
});
const paintMat = new MeshStandardMaterial({
  color: 0xcfcfc6, roughness: 0.62, alphaMap: wear, transparent: true, depthWrite: false,
  polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2,
});

// Grass and field: one tiled texture, tinted per vertex on the ground.
const grass = tex(256, 256, (u, v) => {
  const n = fbm(u * 18, v * 18, 4), blade = hash(u * 517, v * 733);
  const b = 0.22 + 0.22 * n + 0.08 * blade;
  return [b * 0.78, b, b * 0.6];
});
grass.colorSpace = SRGBColorSpace;

export const place = new Group();
scene.add(place);

// Depth of the ground below 0 at (x, z): the ditch troughs.
function trough(d: number) {
  const t = Math.min(1, Math.max(0, 1 - d / DITCH.half));
  return t * t * (3 - 2 * t);
}
function fade(s: number, lo: number, hi: number) {
  // 1 outside the junction band [lo, hi], easing to 0 over 2 m inside it.
  const a = Math.min(1, Math.max(0, (lo - s) / 2)), b = Math.min(1, Math.max(0, (s - hi) / 2));
  return Math.max(a, b);
}
const DITCHES_X = [ROAD.ax - ROAD.half - DITCH.off, ROAD.ax + ROAD.half + DITCH.off];
const DITCHES_Z = [ROAD.bz - ROAD.half - DITCH.off, ROAD.bz + ROAD.half + DITCH.off];
export function groundY(x: number, z: number) {
  let d = 0;
  for (const cx of DITCHES_X) d = Math.max(d, trough(Math.abs(x - cx)) * fade(z, ROAD.bz - GAP, ROAD.bz + GAP));
  for (const cz of DITCHES_Z) d = Math.max(d, trough(Math.abs(z - cz)) * fade(x, ROAD.ax - GAP, ROAD.ax + GAP));
  return -d * DITCH.depth;
}

// Grid lines: dense near the ditches, sparse far away.
function lines(centres: number[]) {
  const out: number[] = [];
  for (let s = -FAR; s <= FAR + 1e-6;) {
    out.push(s);
    const near = Math.min(...centres.map(c => Math.abs(s - c)));
    const r = Math.abs(s);
    s += near < DITCH.half + 0.6 ? 0.22 : r < 30 ? 1 : r < 80 ? 4 : 14;
  }
  return out;
}

// The ground: one grid with the ditches pressed in, tinted per field.
{
  const xs = lines(DITCHES_X), zs = lines(DITCHES_Z);
  const nx = xs.length, nz = zs.length;
  const pos = new Float32Array(nx * nz * 3), uv = new Float32Array(nx * nz * 2), col = new Float32Array(nx * nz * 3);
  const tint = new Color();
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) {
    const x = xs[i], z = zs[j], k = j * nx + i, y = groundY(x, z);
    pos.set([x, y, z], k * 3);
    uv.set([x / 6, z / 6], k * 2);
    // Fields are parcels of 40 by 90 m, each its own crop.
    const p = hash(Math.floor((x + 13) / 40), Math.floor((z + 31) / 90));
    const verge = Math.abs(x - ROAD.ax) < ROAD.half + DITCH.off + DITCH.half || Math.abs(z - ROAD.bz) < ROAD.half + DITCH.off + DITCH.half;
    const wet = -y / DITCH.depth;
    if (verge) tint.setRGB(0.62, 0.7, 0.5);
    else if (p < 0.35) tint.setRGB(0.55, 0.68, 0.42);
    else if (p < 0.7) tint.setRGB(0.66, 0.6, 0.45);
    else tint.setRGB(0.48, 0.52, 0.36);
    tint.multiplyScalar((0.85 + 0.3 * fbm(x * 0.05, z * 0.05, 3)) * (1 - 0.45 * wet));
    col.set([tint.r, tint.g, tint.b], k * 3);
  }
  const idx: number[] = [];
  for (let j = 0; j < nz - 1; j++) for (let i = 0; i < nx - 1; i++) {
    const a = j * nx + i, b = a + 1, c = a + nx, d = c + 1;
    idx.push(a, c, b, b, c, d);
  }
  const g = new BufferGeometry();
  g.setAttribute('position', new BufferAttribute(pos, 3));
  g.setAttribute('uv', new BufferAttribute(uv, 2));
  g.setAttribute('color', new BufferAttribute(col, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  place.add(new Mesh(g, new MeshStandardMaterial({ map: grass, vertexColors: true, roughness: 1 })));
}

// Still water in the ditches: dark, smooth, a little above the trough floor.
{
  // It mirrors the night sky: a faint sheen over the dark ditch.
  const water = new MeshStandardMaterial({ color: 0x141b20, roughness: 0.04, metalness: 0.6, envMapIntensity: 2.5, emissive: 0x131b27 });
  const strip = (w: number, l: number, x: number, z: number) => {
    const m = new Mesh(new PlaneGeometry(w, l), water);
    m.rotation.x = -Math.PI / 2;
    m.position.set(x, DITCH.water, z);
    place.add(m);
  };
  const w = DITCH.half * 1.4;
  for (const cx of DITCHES_X) {
    strip(w, FAR - (ROAD.bz + GAP), cx, (FAR + ROAD.bz + GAP) / 2);
    strip(w, FAR + (ROAD.bz - GAP), cx, (ROAD.bz - GAP - FAR) / 2);
  }
  for (const cz of DITCHES_Z) {
    const a = new Mesh(new PlaneGeometry(FAR - (ROAD.ax + GAP), w), water);
    a.rotation.x = -Math.PI / 2; a.position.set((FAR + ROAD.ax + GAP) / 2, DITCH.water, cz); place.add(a);
    const b = new Mesh(new PlaneGeometry(FAR + (ROAD.ax - GAP), w), water);
    b.rotation.x = -Math.PI / 2; b.position.set((ROAD.ax - GAP - FAR) / 2, DITCH.water, cz); place.add(b);
  }
}

// The roads: flat strips just above the ground; road A lies over road B.
const Y = 0.02;
function road(alongZ: boolean, lift: number) {
  const len = FAR * 2, w = ROAD.half * 2;
  const g = new PlaneGeometry(alongZ ? w : len, alongZ ? len : w);
  const uv = g.attributes.uv, p = g.attributes.position;
  for (let i = 0; i < uv.count; i++) {
    const x = p.getX(i), yy = p.getY(i);
    // u across the road, v along it in units of AS_LEN.
    if (alongZ) uv.setXY(i, x / w + 0.5, yy / AS_LEN);
    else uv.setXY(i, yy / w + 0.5, x / AS_LEN);
  }
  const m = new Mesh(g, roadMat);
  m.rotation.x = -Math.PI / 2;
  m.position.set(alongZ ? ROAD.ax : 0, Y + lift, alongZ ? 0 : ROAD.bz);
  place.add(m);
}
road(true, 0.002);
road(false, 0);

// Paint: the stop line and centre dashes on both roads.
function stripe(x: number, z: number, w: number, l: number, rot = 0) {
  const m = new Mesh(new PlaneGeometry(w, l), paintMat);
  m.rotation.set(-Math.PI / 2, 0, rot);
  m.position.set(x, Y + 0.006, z);
  place.add(m);
}
stripe(ROAD.ax + ROAD.half / 2 - 0.05, ROAD.bz + ROAD.half + 2.2, ROAD.half - 0.3, 0.3);
for (let s = 0; s < FAR; s += 12) {
  if (s > 22) stripe(ROAD.ax, ROAD.bz + ROAD.half + s, 0.12, 3);
  if (s > ROAD.half + 2) stripe(ROAD.ax, ROAD.bz - ROAD.half - s, 0.12, 3);
  if (s > ROAD.half + 3) {
    stripe(ROAD.ax + ROAD.half + s, ROAD.bz, 3, 0.12);
    stripe(ROAD.ax - ROAD.half - s, ROAD.bz, 3, 0.12);
  }
}
// A solid line runs up to the stop line, so no one overtakes there.
stripe(ROAD.ax, ROAD.bz + ROAD.half + 2.35 + 9, 0.12, 18);

// Poplars: tall narrow crowns in rows along both roads.
{
  const spots: [number, number][] = [];
  const r = (i: number) => hash(i * 1.7, 9.1);
  for (let i = 0, x = -FAR + 20; x < FAR - 20; x += 7.5, i++) {
    if (Math.abs(x - ROAD.ax) < 14) continue;
    spots.push([x + (r(i) - 0.5) * 1.2, ROAD.bz - ROAD.half - DITCH.off - DITCH.half - 1.6 + (r(i + 50) - 0.5)]);
  }
  for (let i = 0, z = ROAD.bz - 16; z > -FAR + 20; z -= 7.5, i++) {
    spots.push([ROAD.ax - ROAD.half - DITCH.off - DITCH.half - 1.6 + (r(i + 99) - 0.5), z + (r(i + 7) - 0.5) * 1.2]);
  }
  const crownGeo = new IcosahedronGeometry(1, 3);
  {
    // Lumpy foliage: push each vertex in and out by noise.
    const p = crownGeo.attributes.position, v = new Vector3();
    for (let i = 0; i < p.count; i++) {
      v.fromBufferAttribute(p, i);
      const k = 0.62 + 0.7 * fbm(v.x * 3.1 + 5, v.y * 3.1 + v.z * 2.3, 4);
      p.setXYZ(i, v.x * k, v.y * k, v.z * k);
    }
    crownGeo.computeVertexNormals();
  }
  const trunkGeo = new CylinderGeometry(0.16, 0.3, 1, 8).translate(0, 0.5, 0);
  const crowns = new InstancedMesh(crownGeo, new MeshStandardMaterial({ color: 0x1f2a1c, roughness: 1 }), spots.length);
  const trunks = new InstancedMesh(trunkGeo, new MeshStandardMaterial({ color: 0x2a2724, roughness: 0.95 }), spots.length);
  const m = new Matrix4(), q = new Quaternion(), s = new Vector3(), at = new Vector3(), up = new Vector3(0, 1, 0);
  spots.forEach(([x, z], i) => {
    const h = 19 + 7 * hash(i, 3.3), w = 1.2 + 0.7 * hash(i, 4.4);
    q.setFromAxisAngle(up, hash(i, 5.5) * Math.PI * 2);
    m.compose(at.set(x, groundY(x, z), z), q, s.set(1, h * 0.5, 1));
    trunks.setMatrixAt(i, m);
    // The crown starts a quarter up, so the far fields show between the trunks.
    m.compose(at.set(x, h * 0.62, z), q, s.set(w, h * 0.38, w * (0.85 + 0.3 * hash(i, 6.6))));
    crowns.setMatrixAt(i, m);
  });
  place.add(trunks, crowns);
}

// The far farm: a house and a barn, one lit window, one yard lamp.
export const FARM = { x: -58, z: -104 };
{
  const farm = new Group();
  farm.position.set(FARM.x, 0, FARM.z);
  farm.rotation.y = 0.35;
  const wall = new MeshStandardMaterial({ color: 0x5a524a, roughness: 0.95 });
  const roof = new MeshStandardMaterial({ color: 0x2a1d18, roughness: 0.85 });
  const gable = (w: number, h: number, ridge: number, d: number) => {
    const s = new Shape();
    s.moveTo(-w / 2, h); s.lineTo(0, h + ridge); s.lineTo(w / 2, h); s.lineTo(-w / 2, h);
    return new ExtrudeGeometry(s, { depth: d, bevelEnabled: false }).translate(0, 0, -d / 2);
  };
  const house = new Mesh(new BoxGeometry(8, 5, 11).translate(0, 2.5, 0), wall);
  const houseRoof = new Mesh(gable(8.6, 5, 3.6, 11.6), roof);
  const barn = new Mesh(new BoxGeometry(14, 6, 20).translate(13, 3, -4), wall);
  const barnRoof = new Mesh(gable(14.8, 6, 4.4, 20.6).translate(13, 0, -4), roof);
  const window = new Mesh(new PlaneGeometry(1.1, 1.3), new MeshBasicMaterial({ color: 0xffb46a }));
  window.position.set(-1.6, 2.6, 5.52);
  farm.add(house, houseRoof, barn, barnRoof, window);
  // The yard lamp on the barn's corner.
  const bulb = new Mesh(new SphereGeometry(0.18, 12, 8), new MeshBasicMaterial({ color: 0xffd9a0 }));
  bulb.position.set(6.4, 5.2, 6.2);
  const glow = new Sprite(new SpriteMaterial({ color: 0xffb060, transparent: true, depthWrite: false, blending: AdditiveBlending, opacity: 0.7, map: haloMap() }));
  glow.position.copy(bulb.position);
  glow.scale.setScalar(6);
  const yard = new PointLight(0xffb060, 60, 40, 2);
  yard.position.copy(bulb.position);
  farm.add(bulb, glow, yard);
  place.add(farm);
}
function haloMap() {
  const t = tex(64, 64, (u, v) => {
    const r = Math.hypot(u - 0.5, v - 0.5) * 2;
    const b = Math.max(0, Math.exp(-r * r * 7) * 0.9 + Math.exp(-r * 3) * 0.25 - 0.06 * r);
    return [b, b, b];
  });
  t.colorSpace = SRGBColorSpace;
  return t;
}
