// @ts-nocheck: the TSL types are 0.170; the runtime is 0.186.
// The table: raw oak as a PBR material, plus what three cannot know:
// the foot's shade, the lamp's falloff and the bar's lit edge.
import { Fn, vec2, vec3, vec4, float, uniform, uniformArray, output, positionWorld, length, exp, pow, max, min, clamp, mix, smoothstep, select } from 'three/tsl';
import { Mesh, MeshStandardNodeMaterial, Vector4, PlaneGeometry, RepeatWrapping, SRGBColorSpace, TextureLoader, type Texture } from 'three/webgpu';
import { LAMP_POS, lampAt, toW } from '../shaders/room.ts';
import { gp } from './profile.ts';

// The wood maps load behind the intro.
export async function loadWood(): Promise<Texture[]> {
  const ld = new TextureLoader();
  const maps = await Promise.all(['diff', 'nor', 'rough'].map(n => ld.loadAsync(`./tex/oak_${n}.jpg`)));
  for (const t of maps) {
    t.wrapS = t.wrapT = RepeatWrapping;
    t.anisotropy = 8;
    // The grain runs along the bar, left to right; one tile spans 60 cm.
    t.center.set(0.5, 0.5);
    t.rotation = Math.PI / 2;
    t.repeat.set(106 / 60, 200 / 60);
  }
  maps[0].colorSpace = SRGBColorSpace;
  return maps;
}

export function createTable(maps: Texture[], env: Texture) {
  const fill = uniform(0);
  // Things that stand on the bar, in the glass frame: x, z, radius, strength (0 is off).
  // The bottle is the first, the cap on the bar the second.
  const contacts = uniformArray([new Vector4(), new Vector4()], 'vec4');
  // Raw oak, no varnish (Tom, 2026-11-29): fully matte, the grain's relief at full strength.
  const m = new MeshStandardNodeMaterial({ map: maps[0], normalMap: maps[1], roughnessMap: maps[2], roughness: 1, metalness: 0, envMap: env, envMapIntensity: 0.12 });
  m.outputNode = Fn(() => {
    // positionWorld is in the glass frame: the table's matrix is the room to the glass.
    const p = positionWorld, pw = toW(p);
    const Lw = vec3(LAMP_POS[0] * 0.5, 30, -40).sub(pw);
    const dist = length(Lw);
    // The lamp stands behind the glass: the table is brightest under it.
    const irr = max(Lw.y.div(dist), 0).mul(1300).div(dist.mul(dist));
    // A dark bar: the table takes a third of the studio's light.
    let c = output.rgb.mul(clamp(irr.div(0.31), 0.22, 1.9).mul(0.34));
    // Ambient shade only (Tom, 2026-11-29): no cast shadows.
    // A dark line where the foot's rim meets the wood, a soft fall-off outside it,
    // light still through the clear foot, and a wide faint pool round the glass.
    const fd = length(p.xz).sub(gp(float(0.1)).x);
    let ao = max(exp(pow(fd.div(0.1), 2).negate()).mul(0.72), select(fd.lessThan(0), float(0.3), exp(pow(fd.div(1.1), 2).negate()).mul(0.5)));
    ao = max(ao, fill.mul(0.12).add(0.32).mul(exp(pow(max(fd, 0).div(3.5), 2).negate())));
    // The bottle and the cap: solid things, dark beneath, a contact line, a soft fall-off.
    for (let i = 0; i < 2; i++) {
      const c = contacts.element(i);
      const d = length(p.xz.sub(c.xy)).sub(c.z);
      const near = max(exp(pow(d.div(0.12), 2).negate()).mul(0.75), select(d.lessThan(0), float(0.62), exp(pow(d.div(c.z.mul(0.5).add(0.5)), 2).negate()).mul(0.5)));
      const pool = exp(pow(max(d, 0).div(c.z.mul(1.6).add(1)), 2).negate()).mul(0.22);
      ao = max(ao, max(near, pool).mul(c.w));
    }
    ao = min(ao, 0.85);
    c = c.mul(float(1).sub(ao));
    // The bar top ends in a lit edge, then drops away to the dark below the shelves.
    const edge = exp(pow(p.z.add(58).div(0.7), 2).negate());
    c = c.add(lampAt(vec2(p.x, 2)).mul(1.4).add(vec3(0.01, 0.006, 0.003)).mul(edge));
    c = mix(c, vec3(0.0025, 0.0022, 0.0022), smoothstep(-58.5, -60, p.z));
    return vec4(c, output.a);
  })();
  const mesh = new Mesh(new PlaneGeometry(200, 106).rotateX(-Math.PI / 2).translate(0, 0, -16), m);
  mesh.matrixAutoUpdate = false;
  return { mesh, fill, contacts };
}
