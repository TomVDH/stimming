// Contact shadows: soft dark where things meet the ground.
// Wall feet: one baked map of blurred building footprints that the ground shader reads.
// Cars and walkers: a soft blob that shares each body's instance matrices.
import { BufferGeometry, CanvasTexture, Float32BufferAttribute, InstancedMesh, LinearFilter, MeshBasicMaterial } from 'three';
import type { Site } from './site.ts';

// The map's half size in metres, its side in pixels, and the blur in pixels.
const E = 440, SIDE = 2048, BLUR = 14;
export const FOOT = { uFoot: { value: null as CanvasTexture | null }, uFootE: { value: E } };

// The footprint map: 1 inside a building, falling off over a few metres outside.
export function footMap(site: Site) {
  const c = document.createElement('canvas');
  c.width = c.height = SIDE;
  const g = c.getContext('2d')!;
  g.fillStyle = '#000';
  g.fillRect(0, 0, SIDE, SIDE);
  // Only the shadow lands on the canvas; the shapes draw one canvas width off to the left.
  g.shadowColor = '#fff';
  g.shadowBlur = BLUR;
  g.shadowOffsetX = SIDE;
  g.fillStyle = '#fff';
  const k = SIDE / (2 * E), u = site.unit;
  g.beginPath();
  for (const b of site.blds) {
    for (let i = 1; i + 1 < b.length; i += 2) {
      const x = (b[i] * u + E) * k - SIDE, y = (b[i + 1] * u + E) * k;
      if (i === 1) g.moveTo(x, y); else g.lineTo(x, y);
    }
    g.closePath();
  }
  g.fill();
  const t = new CanvasTexture(c);
  // Row 0 is the north edge, z = -E.
  t.flipY = false;
  t.minFilter = LinearFilter;
  t.generateMipmaps = false;
  return t;
}

// The GLSL that darkens the ground by the map; gp is the ground point.
export const FOOT_GLSL = `uniform sampler2D uFoot;
uniform float uFootE;
float footAt(vec2 gp) { return texture2D(uFoot, gp / (2.0 * uFootE) + 0.5).r; }`;

// A soft round falloff.
function blobTexture() {
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const g = c.getContext('2d')!;
  const r = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  r.addColorStop(0, 'rgba(0,0,0,1)');
  r.addColorStop(0.5, 'rgba(0,0,0,0.7)');
  r.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = r;
  g.fillRect(0, 0, 64, 64);
  return new CanvasTexture(c);
}
let tex: CanvasTexture | null = null;

// Adds a blob under every instance of a body mesh, w across and l along, in its local metres.
export function addBlob(body: InstancedMesh, w: number, l: number, opacity: number) {
  tex ??= blobTexture();
  const g = new BufferGeometry(), x = w / 2, z = l / 2, y = 0.06;
  g.setAttribute('position', new Float32BufferAttribute([-x, y, z, x, y, z, x, y, -z, -x, y, z, x, y, -z, -x, y, -z], 3));
  g.setAttribute('uv', new Float32BufferAttribute([0, 0, 1, 0, 1, 1, 0, 0, 1, 1, 0, 1], 2));
  const m = new MeshBasicMaterial({ map: tex, color: 0x000000, transparent: true, opacity, depthWrite: false });
  const blob = new InstancedMesh(g, m, 1);
  blob.instanceMatrix = body.instanceMatrix;
  blob.frustumCulled = false;
  // The blobs draw before the bodies' see-through parts and after the ground.
  blob.renderOrder = 1;
  blob.onBeforeRender = () => { blob.count = body.count; };
  body.add(blob);
  body.addEventListener('dispose', () => { g.dispose(); m.dispose(); });
}
