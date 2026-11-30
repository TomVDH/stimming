// The wooden stand (Kwak).
// The same as woodTexture() and buildStand() in beer/index.html at c1e9e727.
// The glass's round bottom rests in the base; the top plate holds its waist.
import { CanvasTexture, CylinderGeometry, ExtrudeGeometry, Group, Mesh, MeshStandardNodeMaterial, RepeatWrapping, Shape, SRGBColorSpace, type Texture } from 'three/webgpu';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { STAND_LIFT } from '../sim/shape.ts';

function woodTexture(): CanvasTexture {
  const cv = document.createElement('canvas');
  cv.width = cv.height = 256;
  const c = cv.getContext('2d')!;
  c.fillStyle = '#5a3a22'; c.fillRect(0, 0, 256, 256);
  // Long grain lines, lighter and darker.
  let seed = 7;
  const r = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  for (let i = 0; i < 90; i++) {
    c.strokeStyle = `rgba(${r() < 0.6 ? '34,20,10' : '150,104,62'},${0.08 + 0.16 * r()})`;
    c.lineWidth = 0.6 + 2.2 * r();
    const y = r() * 256, w = 4 * r();
    c.beginPath(); c.moveTo(0, y); c.bezierCurveTo(85, y + w, 170, y - w, 256, y + (r() - 0.5) * 3); c.stroke();
  }
  const t = new CanvasTexture(cv);
  t.colorSpace = SRGBColorSpace;
  t.wrapS = t.wrapT = RepeatWrapping;
  t.anisotropy = 8;
  return t;
}

function buildStand(wood: MeshStandardNodeMaterial): Group {
  const g = new Group();
  // The base is as thick as the lift, so the bulb rests on top of it.
  const base = new Mesh(new RoundedBoxGeometry(11.4, STAND_LIFT, 8.4, 4, 0.32), wood);
  base.position.set(1.9, STAND_LIFT / 2, 0);
  const post = new Mesh(new CylinderGeometry(0.85, 0.85, 9.9, 32), wood);
  post.position.set(5.6, STAND_LIFT + 4.95, 0);
  // The top plate holds the waist; a slot open at the front lets the glass slide in.
  const sh = new Shape(), R = 1.85;
  sh.moveTo(-2.9, 3.2); sh.lineTo(6.9, 3.2); sh.lineTo(6.9, -3.2); sh.lineTo(R, -3.2); sh.lineTo(R, 0);
  sh.absarc(0, 0, R, 0, Math.PI, false);
  sh.lineTo(-R, -3.2); sh.lineTo(-2.9, -3.2); sh.closePath();
  const pg = new ExtrudeGeometry(sh, { depth: 0.8, bevelEnabled: true, bevelSize: 0.16, bevelThickness: 0.16, bevelSegments: 4, curveSegments: 32 }).rotateX(-Math.PI / 2);
  const uv = pg.attributes.uv;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 0.09, uv.getY(i) * 0.09);
  const plate = new Mesh(pg, wood);
  plate.position.y = 10.9;
  g.add(base, post, plate);
  g.visible = false;
  return g;
}

// Two copies: one behind the glass (the middle layer), one in front (the top layer).
export function createStands(env: Texture | null): [Group, Group] {
  const wood = new MeshStandardNodeMaterial({ map: woodTexture(), roughness: 0.82, metalness: 0, envMap: env, envMapIntensity: 0.25 });
  const back = buildStand(wood), front = buildStand(wood);
  back.traverse(o => { o.renderOrder = 0.5; });
  front.traverse(o => { o.renderOrder = 4; });
  return [back, front];
}
