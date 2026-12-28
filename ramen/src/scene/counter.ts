import {
  CanvasTexture, Color, Float32BufferAttribute, Group, LatheGeometry, Mesh,
  MeshPhysicalNodeMaterial, MeshStandardNodeMaterial, PlaneGeometry, SRGBColorSpace, Vector2, Vector3,
} from 'three/webgpu';
import { POT } from './stage.ts';

// The walnut artwork includes the distant sign reflected in the varnish.
const SPAN = 6, CENTRE_Z = -0.92;
const TIP = new Vector3(0.71, 0.097, -1.643);
const GRIP = new Vector3(1.64, 0.032, -0.21);
const REST = 0.215;
const across = new Vector3(GRIP.z - TIP.z, 0, TIP.x - GRIP.x).normalize();

// Each profile ring carries its own lacquer or glaze colour.
function turned(profile: [number, number, Color][]) {
  const geo = new LatheGeometry(profile.map(([r, y]) => new Vector2(r, y)), 24);
  const colours = new Float32Array(geo.attributes.position.count * 3);
  for (let i = 0; i < geo.attributes.position.count; i++) {
    profile[i % profile.length][2].toArray(colours, i * 3);
  }
  geo.setAttribute('color', new Float32BufferAttribute(colours, 3));
  return geo;
}

function chopsticks() {
  const group = new Group();
  const length = GRIP.distanceTo(TIP);
  const bamboo = new Color('#e2a45d'), black = new Color('#30101c');
  const gold = new Color('#ffc257'), red = new Color('#bd2421');
  const finish = new MeshStandardNodeMaterial({ vertexColors: true, roughness: 0.3 });
  const shape = turned([
    [0, 0, bamboo], [0.009, 0, bamboo], [0.012, 0.004, bamboo],
    [0.02, 0.43, bamboo], [0.02, 0.432, black],
    [0.021, 0.49, black], [0.021, 0.492, gold], [0.021, 0.509, gold],
    [0.021, 0.511, black], [0.021, 0.525, black], [0.021, 0.527, gold],
    [0.021, 0.534, gold], [0.021, 0.536, red],
    [0.03, length - 0.135, red], [0.03, length - 0.133, gold],
    [0.03, length - 0.118, gold], [0.03, length - 0.116, black],
    [0.031, length - 0.08, black], [0.031, length - 0.078, red],
    [0.032, length - 0.005, red], [0.028, length, black], [0, length, black],
  ]);
  for (const side of [-1, 1]) {
    const stick = new Mesh(shape, finish);
    stick.position.copy(TIP).addScaledVector(across, side * 0.039);
    const aim = GRIP.clone().addScaledVector(across, side * 0.052).sub(stick.position);
    stick.quaternion.setFromUnitVectors(new Vector3(0, 1, 0), aim.normalize());
    group.add(stick);
  }

  // The ceramic saddle keeps both tips off the wood.
  const ivory = new Color('#ffebc7'), indigo = new Color('#283674');
  const ceramic = turned(Array.from({ length: 73 }, (_, i) => {
    const t = (i - 36) / 36;
    const r = (0.051 + 0.02 * t * t) * Math.sqrt(1 - t ** 12);
    return [r, t * 0.145, [23, 24, 28, 29, 30, 31].includes(Math.abs(i - 36)) ? ivory : indigo];
  }));
  ceramic.rotateZ(-Math.PI / 2);
  ceramic.scale(1, 0.72, 1);
  const p = ceramic.attributes.position;
  for (let i = 0; i < p.count; i++) p.setY(i, Math.max(0, p.getY(i) + 0.028));
  ceramic.computeVertexNormals();
  const rest = new Mesh(ceramic, finish);
  rest.rotation.y = Math.atan2(-across.z, across.x);
  rest.position.lerpVectors(TIP, GRIP, REST).y = 0;
  group.add(rest);
  return group;
}

// The bowl, sticks and lamp stay fixed. Bake their shadows once.
function shadows(key: Vector3, foot: number) {
  const mask = document.createElement('canvas');
  mask.width = mask.height = 1024;
  const ctx = mask.getContext('2d')!;
  ctx.fillStyle = 'white';
  ctx.fillRect(0, 0, mask.width, mask.height);
  const scale = mask.width / SPAN;
  ctx.scale(scale, scale);
  ctx.translate(SPAN / 2, SPAN / 2 - CENTRE_Z);
  const reach = (POT.RY - POT.GROUND) * 0.4 / key.y;
  const shade = ctx.createRadialGradient(0, 0, foot, -key.x * reach, -key.z * reach, POT.RO[0] * 1.32);
  shade.addColorStop(0, 'rgba(0,0,0,0.99)');
  shade.addColorStop(0.35, 'rgba(0,0,0,0.82)');
  shade.addColorStop(0.65, 'rgba(0,0,0,0.42)');
  shade.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = shade;
  ctx.fillRect(-2, -2, 4, 4);

  const rest = TIP.clone().lerp(GRIP, REST);
  ctx.filter = 'blur(3px)';
  ctx.fillStyle = 'rgba(0,0,0,0.88)';
  ctx.beginPath();
  ctx.ellipse(rest.x, rest.z + 0.02, 0.16, 0.072, Math.atan2(across.z, across.x), 0, Math.PI * 2);
  ctx.fill();
  for (const side of [-1, 1]) {
    const tip = TIP.clone().addScaledVector(across, side * 0.039);
    const grip = GRIP.clone().addScaledVector(across, side * 0.052);
    for (const point of [tip, grip]) point.addScaledVector(key, -point.y / key.y);
    ctx.strokeStyle = 'rgba(0,0,0,0.65)';
    ctx.lineWidth = 0.049;
    ctx.beginPath();
    ctx.moveTo(tip.x, tip.z);
    ctx.lineTo(grip.x, grip.z);
    ctx.stroke();
  }
  return mask;
}

export async function createCounter(key: Vector3, foot: number) {
  const walnut = new Image();
  walnut.src = new URL('../walnut.webp', import.meta.url).href;
  const mask = shadows(key, foot);
  const group = chopsticks();
  const art = document.createElement('canvas');
  await walnut.decode().catch(() => {});
  art.width = art.height = walnut.naturalWidth || mask.width;
  const ctx = art.getContext('2d')!;
  if (walnut.naturalWidth) ctx.drawImage(walnut, 0, 0);
  else {
    ctx.fillStyle = '#533224';
    ctx.fillRect(0, 0, art.width, art.height);
  }
  ctx.globalCompositeOperation = 'multiply';
  ctx.drawImage(mask, 0, 0, art.width, art.height);
  const map = new CanvasTexture(art);
  map.colorSpace = SRGBColorSpace;
  const specular = new CanvasTexture(mask);
  const width = 28;
  for (const texture of [map, specular]) {
    texture.center.set(0.5, 0.5);
    texture.repeat.setScalar(width / SPAN);
    texture.offset.y = CENTRE_Z / SPAN;
  }
  const wood = new MeshPhysicalNodeMaterial({ map, specularColorMap: specular, specularIntensity: 0.32, roughness: 0.72 });
  const table = new Mesh(new PlaneGeometry(width, width), wood);
  table.rotation.x = -Math.PI / 2;
  group.add(table);
  group.position.y = POT.GROUND;
  return group;
}
