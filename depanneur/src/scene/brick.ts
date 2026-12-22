// The block uses one bond, in four colours.
import { Mesh, MeshStandardMaterial, RepeatWrapping, SRGBColorSpace, TextureLoader, type Group } from 'three/webgpu';
import { ok } from '../color.ts';

export const BRICK = {
  shop: new MeshStandardMaterial({ color: ok(.44, .07, 34) }),
  red: new MeshStandardMaterial({ color: ok(.43, .075, 30) }),
  tan: new MeshStandardMaterial({ color: ok(.5, .045, 62) }),
  brown: new MeshStandardMaterial({ color: ok(.4, .035, 48) }),
};
const walls = Object.values(BRICK);

export async function loadBrick() {
  const loader = new TextureLoader();
  const [clay, buff, normal, pores] = await Promise.all(['clay', 'buff', 'normal', 'pores'].map(async name => {
    const t = await loader.loadAsync(`./brick-${name}.webp`).catch(() => null);
    if (!t) return null;
    t.wrapS = t.wrapT = RepeatWrapping;
    t.anisotropy = 4;
    return t;
  }));
  if (clay) clay.colorSpace = SRGBColorSpace;
  if (buff) buff.colorSpace = SRGBColorSpace;
  for (const mat of walls) {
    mat.map = mat === BRICK.shop || mat === BRICK.red ? clay : buff;
    if (mat.map) {
      mat.color.setScalar(1);
      if (mat === BRICK.red) mat.color.copy(ok(.96, .02, 35));
      if (mat === BRICK.brown) mat.color.copy(ok(.756, .015, 55));
    }
    mat.aoMap = mat.roughnessMap = pores;
    mat.normalMap = normal;
  }
}

/** Bake puts both streets in metres before the courses go on. */
export function layBrick(group: Group) {
  for (const m of group.children) {
    if (!(m instanceof Mesh) || !walls.includes(m.material)) continue;
    const { position: p, normal: n, uv } = m.geometry.attributes;
    for (let i = 0; i < p.count; i++) {
      // Positive U runs right as seen from outside each wall.
      const flat = Math.abs(n.getY(i)) > .5;
      const u = flat ? p.getX(i) : p.getX(i) * n.getZ(i) - p.getZ(i) * n.getX(i);
      const v = flat ? -p.getZ(i) * n.getY(i) : p.getY(i);
      uv.setXY(i, u / (8 * .215) + .03125, v / (22 * .075));
    }
  }
}
