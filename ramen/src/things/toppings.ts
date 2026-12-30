import {
  CanvasTexture, Color, DoubleSide, Float32BufferAttribute, Group, LatheGeometry, Mesh,
  MeshStandardNodeMaterial, PlaneGeometry, SphereGeometry, SRGBColorSpace, TorusGeometry, Vector2, Vector3,
  type BufferGeometry,
} from 'three/webgpu';
import { tube } from './lib.ts';
import type { Model, ThingModule } from './types.ts';

const TAU = Math.PI * 2;
const { sin, cos, pow, abs } = Math;

// Each serving owns its geometry. Pieces can share a material.
function serving() {
  const root = new Group();
  const surfaces = new Map<MeshStandardNodeMaterial, { raw: Color; cooked: Color }>();
  const shapes = new Set<BufferGeometry>();
  function surface(raw: string, cooked = raw, roughness = 0.42) {
    const mat = new MeshStandardNodeMaterial({ color: raw, roughness });
    surfaces.set(mat, { raw: mat.color.clone(), cooked: new Color(cooked) });
    return mat;
  }
  function add(geo: BufferGeometry, mat: MeshStandardNodeMaterial) {
    const mesh = new Mesh(geo, mat);
    shapes.add(geo);
    root.add(mesh);
    return mesh;
  }
  function finish(soften?: (t: number) => void): Model {
    return {
      root,
      cook(t) {
        for (const [mat, colours] of surfaces) mat.color.lerpColors(colours.raw, colours.cooked, t);
        soften?.(t);
      },
      dispose() {
        for (const g of shapes) g.dispose();
        for (const mat of surfaces.keys()) { mat.map?.dispose(); mat.dispose(); }
      },
    };
  }
  return { add, surface, finish };
}

// The spiral runs through the slice, so either face can show.
function spiral(pork: boolean) {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 256;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;
  ctx.translate(128, 128);
  ctx.fillStyle = pork ? '#e19876' : '#fff9ed';
  ctx.fillRect(-128, -128, 256, 256);
  ctx.lineCap = 'round';
  function stripe(offset: number, width: number, ink: string) {
    if (!ctx) return;
    ctx.beginPath();
    for (let i = 0; i <= 240; i++) {
      const t = i / 240, a = (pork ? 4.9 : 3.6) * Math.PI * t;
      const r = 3 + t * (pork ? 110 : 80) + offset + (pork ? 3 * sin(3 * a) + 1.6 * cos(7 * a) : 0);
      ctx.lineTo(r * cos(a), r * sin(a));
    }
    ctx.lineWidth = width;
    ctx.strokeStyle = ink;
    ctx.stroke();
  }
  if (pork) {
    stripe(-3, 24, '#b85b43');
    stripe(2, 14, '#ffdbab');
    stripe(10, 3, '#ffedcb');
    stripe(-20, 3, '#fbb68b');
    const edge = ctx.createRadialGradient(0, 0, 92, 0, 0, 124);
    edge.addColorStop(0, '#a8542100');
    edge.addColorStop(0.65, '#c46727aa');
    edge.addColorStop(1, '#612306');
    ctx.fillStyle = edge;
    ctx.fillRect(-128, -128, 256, 256);
    for (let i = 0; i < 190; i++) {
      const r = 110 + 11 * sin(i * 2.3), a = i * 2.4;
      ctx.fillStyle = i % 3 ? '#6c270a8a' : '#ffd28b88';
      ctx.fillRect(r * cos(a), r * sin(a), 2 + i % 5, 3);
    }
  } else stripe(0, 25, '#ff2874');
  const map = new CanvasTexture(canvas);
  map.colorSpace = SRGBColorSpace;
  return map;
}

function slice(pork: boolean) {
  const { add, surface, finish } = serving();
  const mat = surface('#ffffff', pork ? '#efbd97' : '#ffecd9', 0.54);
  mat.map = spiral(pork);
  const rim = [[0, -1], [0.88, -1], [0.94, -1], [0.99, -0.8], [1, 0], [0.99, 0.78], [0.94, 1], [0.88, 1], [0, 1]];
  const geo = new LatheGeometry(rim.map(([r, h]) => new Vector2(r, h)), 144);
  const { position: p, uv } = geo.attributes;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), z = p.getZ(i), a = Math.atan2(z, x);
    const r = pork ? 0.146 + 0.003 * cos(7 * a) + 0.004 * sin(3 * a) : 0.107 + 0.007 * sin(16 * a);
    // Keep the spiral circular inside the scalloped edge.
    const uvScale = pork ? 0.49 : 0.49 * r / 0.114;
    uv.setXY(i, 0.5 + uvScale * x, 0.5 - uvScale * z);
    p.setXYZ(i, r * x, p.getY(i) * (pork ? 0.022 : 0.018), r * z * (pork ? 0.87 : 1));
  }
  geo.computeVertexNormals();
  add(geo, mat);
  return finish();
}

function scallions() {
  const { add, surface, finish } = serving();
  const greens = [surface('#95db30', '#639621'), surface('#43b542', '#427534'), surface('#d5ee73', '#98b94c')];
  const edge = [[1, -0.3], [1, 0.3], [0.95, 0.39], [0.66, 0.39], [0.6, 0.3], [0.6, -0.3], [1, -0.3]];
  const geo = new LatheGeometry(edge.map(([r, h]) => new Vector2(r, h)), 24);
  const rings = Array.from({ length: 7 }, (_, i) => {
    const part = add(geo, greens[i % 3]), r = 0.029 + 0.004 * sin(4 * i);
    part.scale.set(r, r, r * 0.78);
    part.rotation.set(0.17 * cos(i), i * 2.2, 0.26 * sin(i));
    return part;
  });
  return finish(t => rings.forEach((ring, i) => {
    const a = i * TAU / 6, d = i ? 0.057 + t * 0.03 + 0.006 * cos(5 * i) : 0;
    ring.position.set(d * cos(a) * 1.16, 0.003 * sin(i), d * sin(a));
  }));
}

function nori() {
  const { add, surface, finish } = serving();
  const leaf = surface('#28543a', '#1e3026', 0.72);
  leaf.side = DoubleSide;
  leaf.vertexColors = true;
  const geo = new PlaneGeometry(0.28, 0.172, 48, 28);
  geo.rotateX(-Math.PI / 2);
  const p = geo.attributes.position, colours = [];
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), z = p.getZ(i), crease = sin(x * 193 + sin(z * 45));
    const grain = sin(i * 81.27) * cos(i * 19.4);
    p.setY(i, 0.01 + x * x * 1.8 + 0.009 * sin(z * 38 + x * 23) + 0.004 * crease + 0.002 * grain);
    const k = 1 + grain * 0.5 + crease * 0.18;
    colours.push(k, k, k);
  }
  geo.setAttribute('color', new Float32BufferAttribute(colours, 3));
  geo.computeVertexNormals();
  const sheet = add(geo, leaf);
  return finish(t => { sheet.scale.y = 1 - 0.68 * t; });
}

function gyoza() {
  const { add, surface, finish } = serving();
  const dough = surface('#ffedbd', '#f4ba69', 0.48);
  dough.emissive.set('#533817');
  const geo = new SphereGeometry(1, 48, 88);
  const p = geo.attributes.position, colours = [];
  // The wrapper curves into a crescent and gathers along the seam.
  for (let i = 0; i < p.count; i++) {
    const u = p.getY(i), v = p.getX(i), w = p.getZ(i), arch = 1 - u * u;
    const top = Math.max(0, v), fold = cos(u * 8 * Math.PI + 3 * w);
    const pinch = pow(top, 3);
    const x = -0.164 * u;
    const y = 0.057 * v + 0.038 * pinch + 0.008 * top * fold + 0.014 * u * u;
    const z = 0.075 * w * (1 - 0.78 * pinch) + 0.053 * (arch - 0.55) + 0.01 * top * sin(u * 8 * Math.PI);
    p.setXYZ(i, x, y, z);
    const k = 0.83 + 0.17 * fold * top;
    colours.push(k + 0.14, k, k * 0.93);
  }
  geo.computeVertexNormals();
  dough.vertexColors = true;
  geo.setAttribute('color', new Float32BufferAttribute(colours, 3));
  const belly = add(geo, dough);
  return finish(t => { belly.scale.z = 1 + 0.18 * t; });
}

function planet() {
  const { add, surface, finish } = serving();
  const skin = surface('#85edff', '#d59bff', 0.32);
  skin.emissive.set('#293452');
  const geo = new SphereGeometry(1, 96, 36);
  const p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
    const pleat = cos(12 * Math.atan2(z, x) + 2.8 * y);
    const r = 0.1 * (1 + 0.09 * pleat * (y + 1) - 0.33 * pow(Math.max(y, 0), 3));
    p.setXYZ(i, r * x, 0.096 * y - 0.021 * pow(Math.max(y, 0), 14), r * z);
  }
  geo.computeVertexNormals();
  const bun = add(geo, skin);
  const gold = surface('#ffd964', '#ff9d45', 0.26);
  gold.emissive.set('#85410b');
  for (const [r, width] of [[0.134, 0.009], [0.154, 0.003]]) {
    const ring = add(new TorusGeometry(r, width, 10, 72), gold);
    ring.rotation.x = Math.PI / 2 - 0.22;
    ring.position.y = 0.009;
  }
  return finish(t => { bun.scale.setScalar(1 + 0.12 * t); });
}

function comet() {
  const { add, surface, finish } = serving();
  const red = surface('#ff303e', '#bf122b', 0.23);
  red.emissive.set('#710d08');
  const gold = surface('#ffd23a', '#ff6523', 0.27);
  gold.emissive.set('#a84003');
  const path = (t: number) => new Vector3(0.225 * t - 0.127, 0.009 * sin(t * Math.PI), 0.026 - 0.07 * t * t);
  add(tube(path, t => 0.065 * pow(sin(Math.PI * t), 0.4) * (1 - 0.89 * t) + 0.001, 52, 24), red);
  const stalk = surface('#79c445', '#587922');
  add(tube(t => new Vector3(-0.119 - t * 0.05, 0.008 + 0.035 * t, 0.026 - 0.034 * t * t),
    t => 0.009 + 0.021 * pow(1 - t, 5), 14, 12), stalk);
  for (const side of [-1, 0, 1]) {
    add(tube(t => new Vector3(0.038 + t * (0.15 - 0.035 * abs(side)), 0.008 + 0.018 * t,
      -0.011 - 0.04 * sin(t * 2.5) + side * 0.051 * t), t => 0.012 * (1 - t) + 0.0005, 22, 10), gold);
  }
  return finish();
}

export const toppings: ThingModule[] = [
  { id: 'naruto', build: () => slice(false) }, { id: 'chashu', build: () => slice(true) },
  { id: 'scallions', build: scallions }, { id: 'gyoza', build: gyoza }, { id: 'nori', build: nori },
  { id: 'planet', build: planet }, { id: 'comet', build: comet },
];
