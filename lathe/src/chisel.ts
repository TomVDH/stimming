// A gouge: a fluted round steel bar with its grind,
// a brass ferrule and a turned, oiled ash handle. The kind sets the steel.
// Local frame: the cutting edge sits at the origin; the tool runs back along +z.
import {
  BoxGeometry, CanvasTexture, Color, CylinderGeometry, Group, LatheGeometry, Mesh, MeshPhysicalMaterial,
  SRGBColorSpace, Vector2,
} from 'three';
import { room } from './env.ts';
import { steelMaps } from './scene/finish.ts';
import { TOOLS } from './tools.ts';
import type { ToolKind } from './tools.ts';

// The steel showing past the ferrule.
const BLADE = 0.72;

// Polished tool steel: satin, so the bright room blurs in it.
const steel = new MeshPhysicalMaterial({
  ...steelMaps(), color: 0xa2a6ab, metalness: 1, roughness: 1, bumpScale: 0.3,
  envMap: room, envMapIntensity: 0.32,
});
// Old brass: a little dull and dark.
const brass = new MeshPhysicalMaterial({
  color: 0xb08a4c, metalness: 1, roughness: 0.4, envMap: room, envMapIntensity: 0.7,
});

// The bar: a cylinder along +z, then the flute pressed into the top,
// then every point in front of the grind moved back onto it.
function bladeGeometry(k: ToolKind) {
  const BAR = k.bar, FLUTE = k.flute, FLUTE_W = k.fluteW, SWEEP = k.sweep;
  const g = new CylinderGeometry(BAR, BAR, BLADE, 32, 48, false);
  g.rotateX(Math.PI / 2);
  g.translate(0, 0, BLADE / 2);
  const p = g.attributes.position;
  const cot = 1 / Math.tan(k.bevel * Math.PI / 180);
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i);
    let y = p.getY(i), z = p.getZ(i);
    // The flute: a U channel along the top of the bar.
    if (y > 0) {
      const u = Math.max(0, 1 - (x / FLUTE_W) ** 2);
      y -= FLUTE * Math.sqrt(u) * Math.min(1, y / (BAR * 0.5));
    }
    // The grind: the edge leads at the top; the heel sits back below.
    const back = (BAR - y) * cot * 0.5 + SWEEP * x * x;
    if (z < back) z = back;
    p.setXYZ(i, x, y, z);
  }
  g.computeVertexNormals();
  return g;
}

// A flat bar: a box along +z, ground to a square or slanted edge.
// A skewed edge's long point leads at +x.
function flatGeometry(k: ToolKind) {
  const W = k.width ?? 0.09, T = k.bar;
  const tan = Math.tan((k.skew ?? 0) * Math.PI / 180);
  const cot = 1 / Math.tan(k.bevel * Math.PI / 180);
  const under = k.grind === 'under';
  const z0 = -W / 2 * tan;
  const g = new BoxGeometry(W, 2 * T, BLADE - z0, 16, 2, 64);
  g.translate(0, 0, (BLADE + z0) / 2);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i);
    // Ground from below, the edge sits on top; else it runs through the middle.
    // A swept flat bar has a round nose.
    const back = -x * tan + k.sweep * x * x + (under ? T - y : Math.abs(y)) * cot;
    if (p.getZ(i) < back) p.setZ(i, back);
  }
  g.computeVertexNormals();
  return g;
}

// Oiled ash: long grain lines along the handle, drawn once.
// The lines double as the bump map, so the dark lines sit low.
function ashTexture() {
  const c = document.createElement('canvas');
  c.width = 256; c.height = 512;
  const g = c.getContext('2d');
  if (!g) return null;
  g.fillStyle = '#93673f';
  g.fillRect(0, 0, c.width, c.height);
  for (let i = 0; i < 220; i++) {
    const x = Math.random() * c.width, w = 0.4 + Math.random() * 1.6;
    const dark = Math.random() < 0.65;
    g.fillStyle = dark ? `rgba(58,34,18,${0.12 + Math.random() * 0.3})` : `rgba(196,150,100,${0.08 + Math.random() * 0.16})`;
    // Each line wanders a little along the length.
    g.beginPath();
    g.moveTo(x, 0);
    for (let y = 0; y <= c.height; y += 32) g.lineTo(x + Math.sin(y * 0.01 + i) * 2, y);
    g.lineTo(x + w, c.height);
    for (let y = c.height; y >= 0; y -= 32) g.lineTo(x + w + Math.sin(y * 0.01 + i) * 2, y);
    g.fill();
  }
  const t = new CanvasTexture(c);
  t.colorSpace = SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

// The handle profile: radius against length, from the ferrule to the butt.
function handleGeometry() {
  const pts = [
    [0.043, 0], [0.046, 0.08], [0.055, 0.3], [0.058, 0.42], [0.05, 0.62],
    [0.054, 0.85], [0.052, 0.98], [0.04, 1.04], [0.0, 1.06],
  ].map(([r, y]) => new Vector2(r, y));
  const g = new LatheGeometry(pts, 40);
  g.rotateX(Math.PI / 2);
  return g;
}

// Fills group with the tool of kind k; the old parts go.
export function buildChisel(group: Group, k: ToolKind) {
  for (const o of [...group.children]) {
    group.remove(o);
    if (!(o instanceof Mesh)) continue;
    o.geometry.dispose();
    // Each handle has its own ash; steel and brass are shared.
    const m = o.material as MeshPhysicalMaterial;
    if (m !== steel && m !== brass) { m.map?.dispose(); m.dispose(); }
  }
  const big = k.grip;
  const bar = new Mesh(k.shape === 'flat' ? flatGeometry(k) : bladeGeometry(k), steel);
  const ferrule = new Mesh(new CylinderGeometry(0.047 * big, 0.047 * big, 0.09, 40), brass);
  ferrule.rotation.x = Math.PI / 2;
  ferrule.position.z = BLADE + 0.035;
  const map = ashTexture();
  const ash = new MeshPhysicalMaterial({
    color: new Color(0xffffff), map, bumpMap: map, bumpScale: 0.6, roughness: 0.55,
    clearcoat: 0.3, clearcoatRoughness: 0.4, envMap: room, envMapIntensity: 0.45,
  });
  const handle = new Mesh(handleGeometry(), ash);
  handle.scale.set(big, big, 1);
  handle.position.z = BLADE + 0.075;
  group.add(bar, ferrule, handle);
  return group;
}
export const makeChisel = (k: ToolKind = TOOLS[0]) => buildChisel(new Group(), k);
