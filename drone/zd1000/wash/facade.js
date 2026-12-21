// The office facade on WebGPU: an endless face, the frame caps, and the block behind.
// The meshes span sixteen floors and step a floor at a time with the camera.
// The face's maps hold one floor; every floor repeats it.
// Node materials carry the PBR: coated glass, a mirror of the scene, pane normals, concrete aggregate.
import * as THREE from 'three/webgpu';
import {
  Fn, texture, vec2, vec3, vec4, float, uniform, mix, step, floor, fract, sin, exp, max, min, length, normalize, select,
  smoothstep, transformNormalToView, hash as thash, positionWorld, cameraPosition, dFdx, dFdy, reflector, pow
} from 'three/tsl';
import { WALL, SIDE, partAt, frameBoxes } from './layout.js';
import { gn, dirtAt } from './nodes.js';
import { inRing } from './ring.js';

const { Group, Mesh, PlaneGeometry, BoxGeometry, MeshPhysicalNodeMaterial, MeshStandardNodeMaterial,
  CanvasTexture, SRGBColorSpace, NoColorSpace, BufferGeometry, Float32BufferAttribute, DataTexture, Vector4, RepeatWrapping } = THREE;

// The bake: 2048 texels across the wall, one floor high at the same pitch.
const N = 2048, NY = Math.round(N / WALL.w * WALL.floor);
// Floors in the moving meshes, half above and half below their centre.
const SPAN = 16;

// A cheap hash for per-pixel and per-pane noise.
const hash = (x, y) => {
  let h = (x * 374761393 + y * 668265263) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
};

// Base colours in sRGB, 0 to 255.
// The glass is a deep Vancouver teal; spandrels are back-painted, a shade darker.
const COL = {
  glass: [3, 15, 17], mullion: [62, 66, 72], spandrel: [3, 11, 13], blank: [96, 98, 102]
};
// Roughness and metalness per part.
// Float glass is a smooth dielectric; its reflectance comes from F0 in the shader.
const SURF = {
  glass: [0.02, 0], mullion: [0.32, 1], spandrel: [0.05, 0], blank: [0.7, 0]
};

// Albedo in one canvas; roughness (G), metalness (B) and a glass flag (R) in another.
// One floor: the shader adds each pane's tint.
function bake() {
  const ca = document.createElement('canvas'), co = document.createElement('canvas');
  ca.width = co.width = N;
  ca.height = co.height = NY;
  const xa = ca.getContext('2d'), xo = co.getContext('2d');
  const A = xa.createImageData(N, NY), O = xo.createImageData(N, NY);
  for (let j = 0; j < NY; j++) {
    // Canvas rows run top down; v runs bottom up.
    const y = (1 - (j + 0.5) / NY) * WALL.floor;
    for (let i = 0; i < N; i++) {
      const x = (i + 0.5) / N * WALL.w, part = partAt(x, y), k = (j * N + i) * 4;
      const c = COL[part];
      let n = 1;
      if (part === 'blank') {
        n = 0.92 + 0.1 * hash(i, j) + 0.06 * hash(i >> 4, j >> 4);
        // The blank bay is precast panels: 3 m by one floor, with sealed joints.
        if (part === 'blank') {
          const jx = (x - WALL.blank) % 3, jy = y % WALL.floor;
          if (Math.min(jx, 3 - jx) < 0.012 || Math.min(jy, WALL.floor - jy) < 0.012) n *= 0.55;
        }
      }
      A.data[k] = Math.min(255, c[0] * n);
      A.data[k + 1] = Math.min(255, c[1] * n);
      A.data[k + 2] = Math.min(255, c[2] * n);
      A.data[k + 3] = 255;
      const s = SURF[part];
      // R: 255 vision glass, 200 spandrel glass, 0 else.
      O.data[k] = part === 'glass' ? 255 : part === 'spandrel' ? 200 : 0;
      O.data[k + 1] = s[0] * 255;
      O.data[k + 2] = s[1] * 255;
      O.data[k + 3] = 255;
    }
  }
  xa.putImageData(A, 0, 0);
  xo.putImageData(O, 0, 0);
  return { ca, co };
}


// Wall metres at a uv.
const WM = vec2(WALL.w, WALL.h);
const MUD = vec3(0.10, 0.072, 0.040);

// No pane is optically flat: each pillows, tilts, and carries roller wave from tempering.
const paneTilt = Fn(([p]) => {
  const bx = floor(p.x.div(WALL.bay)), lx = fract(p.x.div(WALL.bay));
  const fk = floor(p.y.div(WALL.floor)), fy = p.y.sub(fk.mul(WALL.floor));
  const ly = fy.sub(WALL.sill).div(WALL.floor - WALL.sill);
  const h1 = thash(bx.mul(17.0).add(fk.mul(131.0))), h2 = thash(bx.mul(29.0).add(fk.mul(7.0)).add(3.0)), h3 = thash(bx.mul(5.0).add(fk.mul(53.0)).add(11.0));
  const o = vec2(lx, ly).sub(0.5).mul(2.0).mul(h1.sub(0.5).mul(0.016)).toVar();
  o.addAssign(vec2(h2, h3).sub(0.5).mul(0.006));
  o.y.addAssign(sin(fy.div(0.32).mul(6.2832).add(h1.mul(20.0))).mul(0.0012));
  return o;
});
// Precast concrete: fine aggregate in the surface.
const concreteBump = Fn(([p]) => vec2(gn(p.mul(45.0)), gn(p.mul(45.0).add(17.3))).sub(0.5).mul(0.12)
  .add(vec2(gn(p.mul(160.0)), gn(p.mul(160.0).add(5.1))).sub(0.5).mul(0.06)));

/**
 * The wall's look: dirt, water, the jet's line. One graph for the face and the frame.
 * @param {ReturnType<typeof makeU>} U
 * @param {{ map?: any, orm?: any }} [t] the face's baked maps; none for the frame
 */
function surface(U, t = {}) {
  const frame = !t.map;
  const hiW = q => {
    const h = q.sub(U.patch.xy).div(U.patch.zw.sub(U.patch.xy));
    const e = min(h, float(1).sub(h)).mul(U.patchM);
    return { h, k: smoothstep(0, 0.5, min(e.x, e.y)) };
  };
  // Inside the patch, the fine maps; they fade to the full maps over the last 0.5 m.
  // Past the washable wall the glass keeps its first dirt and stays dry.
  const onMap = q => q.x.greaterThanEqual(0).and(q.x.lessThanEqual(1));
  const wat = q => { const { h, k } = hiW(q); return select(onMap(q), mix(U.water.sample(q), U.waterHi.sample(h), k), vec4(0)); };
  const drt = q => { const { h, k } = hiW(q); return select(onMap(q), mix(U.dirt.sample(q), U.dirtHi.sample(h), k), vec4(dirtAt(q.mul(WM), 0).mul(float(1).sub(U.clean)))); };
  const tt = U.time.mul(float(1).sub(U.still));
  // Wall metres from the world: the meshes move, the wall does not.
  const zp = positionWorld.xy, zuv = zp.div(WM);
  // The one-floor maps, with the unwrapped slope so no seam shows at a floor line.
  const tile = (m, q) => {
    const tq = vec2(q.x, q.y.mul(WALL.h / WALL.floor));
    return texture(m, vec2(tq.x, fract(tq.y))).grad(dFdx(tq), dFdy(tq));
  };
  // The slope step is 1 cm at every quality, as the washer's texel.
  const ox = vec2(0.01 / WALL.w, 0), oy = vec2(0, 0.01 / WALL.h);
  const zw = wat(zuv);
  const zwx = wat(zuv.add(ox)).x.sub(wat(zuv.sub(ox)).x), zwy = wat(zuv.add(oy)).x.sub(wat(zuv.sub(oy)).x);
  const wfilm = smoothstep(0.03, 0.25, zw.x);
  // Flowing water bends the wall seen through it.
  const ruv = zuv.sub(vec2(zwx, zwy).mul(0.025).mul(wfilm).div(WM));
  const glassR = frame ? float(0) : tile(t.orm, ruv).r;
  const onGlass = smoothstep(0.55, 0.75, glassR), vision = smoothstep(0.85, 0.95, glassR);
  // Each pane has its own slight tint.
  const pane = thash(floor(zp.x.div(WALL.bay)).mul(17.0).add(floor(zp.y.div(WALL.floor)).mul(131.0)).add(5.0));
  const base = frame ? vec3(0.16, 0.17, 0.19) : tile(t.map, ruv).rgb.mul(mix(1, pane.mul(0.3).add(0.85), onGlass));
  const baseR = frame ? float(0.38) : tile(t.orm, zuv).g;
  const baseM = frame ? float(1) : tile(t.orm, zuv).b;
  const finish = select(onMap(zuv).and(inRing(zp.y)), U.done.sample(vec2(zuv.x, fract(zuv.y))).r, float(0));
  const complete = finish.greaterThan(0).select(vision, float(0));
  const grime = drt(ruv).rgb.mul(complete.oneMinus());
  const crust = select(onMap(ruv).and(inRing(zp.y)), grime.gb, vec2(0)).mul(vision);
  const f = max(grime.r, max(crust.x, crust.y));
  // Dirty glass: a film that scatters. Thin film is a pale haze, thick film browns, dried deposits turn dark.
  // The mottle and each pane's own load keep it from reading as one grey.
  const hz = gn(zp.mul(2.3)).mul(0.6).add(gn(vec2(zp.x.mul(14), zp.y.mul(3))).mul(0.4));
  const mott = gn(zp.mul(21)).mul(0.3).add(0.85).mul(gn(zp.mul(120)).mul(0.2).add(0.9));
  const load = f.add(hz.sub(0.5).mul(0.12));
  const thick = smoothstep(0.8, 1.05, load);
  // Back-painted spandrel glass shows less of it.
  const spand = onGlass.sub(vision).clamp(0, 1);
  // A washed edge keeps a thin line of residue where the jet stopped.
  const edge = smoothstep(0.04, 0.1, f).mul(float(1).sub(smoothstep(0.16, 0.3, f)));
  // Warm mineral haze separates the dirt from the cool glass.
  const gFilm = max(smoothstep(0.12, 1.05, load).mul(mix(0.68, 0.32, spand)), edge.mul(0.22));
  const dirtC = mix(vec3(0.4, 0.32, 0.22), vec3(0.16, 0.1, 0.055), thick).mul(hz.mul(0.5).add(0.75)).mul(pane.mul(0.2).add(0.9)).mul(mix(1, 0.5, spand));
  const chalk = mix(mix(base, dirtC, gFilm), vec3(0.77, 0.69, 0.52).mul(mott), crust.x);
  const glassC = mix(chalk, vec3(0.063, 0.095, 0.025).mul(mott), crust.y);
  // Concrete darkens and browns in streaks; the frame dulls to grey-brown.
  const concC = base.mul(mix(vec3(1), vec3(0.50, 0.45, 0.38).mul(mott), f.mul(0.9)));
  const frameC = mix(base, vec3(0.40, 0.38, 0.34).mul(mott), f.mul(0.8));
  const col0 = frame ? frameC : mix(concC, glassC, onGlass);
  const rough0 = frame ? mix(baseR, 0.8, f) : mix(mix(baseR, 0.95, f.mul(0.5)), mix(baseR, mix(0.3, 0.6, hz), gFilm), onGlass);
  const metal = frame ? float(1).sub(f.mul(0.75)) : baseM.mul(float(1).sub(f));
  // The film kills the sun's sharp glint on dirty glass.
  const specK = mix(1, 0.15, smoothstep(0.05, 0.3, gFilm).mul(onGlass));
  // Wet surfaces darken and deepen in colour; glass is not porous.
  const wwet = max(zw.z, wfilm);
  const por = mix(mix(0.6, 0.1, onGlass), 0.6, f);
  const walb0 = col0.mul(mix(1, col0.y.mul(0.3).add(0.42), por));
  const wl = walb0.dot(vec3(0.2126, 0.7152, 0.0722));
  const col1 = mix(col0, max(mix(vec3(wl), walb0, 1.2), 0), wwet);
  // The water skin takes its slope from the depth; small ripples run down it.
  const rp = vec2(gn(zp.mul(70).add(vec2(0, tt.mul(0.9)))), gn(zp.mul(70).add(vec2(5.2, tt.mul(0.9).add(1.3))))).sub(0.5);
  // Fine wavelets run fast down a thin film.
  const rq = vec2(gn(zp.mul(vec2(150, 60)).add(vec2(0, tt.mul(2.4)))), gn(zp.mul(vec2(150, 60)).add(vec2(3.7, tt.mul(2.4).add(0.6))))).sub(0.5);
  const thin = wfilm.mul(float(1).sub(smoothstep(0.25, 0.7, zw.x)));
  const wN = normalize(vec3(vec2(zwx, zwy).mul(-1.2).add(rp.mul(0.35)).add(rq.mul(thin.mul(0.3))), 1));
  // Mud per unit of depth sets how murky the water is.
  const conc = zw.y.div(max(zw.x, 0.03)).clamp(0, 1.5);
  // Silt streaks stretch along the flow; still water flows down the wall.
  const fd = vec2(zwx, zwy), fl2 = fd.dot(fd);
  const ax0 = select(fl2.greaterThan(1e-8), fd.div(fl2.sqrt().max(1e-6)), vec2(1, 0));
  // The slope flips across a rivulet; one sign keeps the silt moving down.
  const ax = select(ax0.x.lessThan(0), ax0.negate(), ax0);
  const sq = vec2(zp.dot(ax), zp.dot(vec2(ax.y.negate(), ax.x)));
  const silt = gn(vec2(sq.x.mul(90), sq.y.mul(14)).add(vec2(0, tt.mul(0.6))));
  const swirl = mix(gn(zp.mul(30).add(tt.mul(0.3))), silt, smoothstep(0, 0.002, fl2.sqrt())).mul(0.5).add(0.75);
  const mudC = MUD.mul(swirl);
  // Thin muddy water tints the wall under it; thick mud hides it.
  const col2 = col1.mul(mix(vec3(1), MUD.mul(2.4).clamp(0, 1), conc.mul(0.7).clamp(0, 0.8).mul(wfilm)));
  const mudA = float(1).sub(exp(zw.y.mul(swirl).mul(-2.6))).mul(0.94).mul(smoothstep(0, 0.12, zw.x));
  const col3 = mix(col2, mudC, mudA);
  // Silt settles where the water runs thin: a dark tide line.
  const rim = smoothstep(0.01, 0.05, zw.x).mul(float(1).sub(smoothstep(0.05, 0.18, zw.x)));
  const col4a = mix(col3, mudC.mul(0.7), rim.mul(conc.clamp(0, 1)).mul(0.45));
  // Sheets overlap: faint silt lines follow the depth contours.
  const band = fract(zw.x.mul(7).add(silt.mul(0.35)));
  const layer = smoothstep(0, 0.06, band).mul(float(1).sub(smoothstep(0.1, 0.2, band))).mul(wfilm);
  const col4 = mix(col4a, mudC.mul(0.85), layer.mul(conc.clamp(0, 1)).mul(0.3));
  // Foam: soft clumps of bubbles that shrink as it thins; mud turns it tan.
  const fbR = gn(zp.mul(55).add(vec2(tt.mul(0.7), 0))).mul(0.6).add(gn(zp.mul(130).sub(vec2(0, tt.mul(0.9)))).mul(0.4));
  // Moving suds stretch into trails along the flow.
  const fbS = gn(vec2(sq.x.mul(150), sq.y.mul(22).add(tt.mul(1.1)))).mul(0.55).add(gn(vec2(sq.x.mul(320), sq.y.mul(60).add(tt.mul(1.6)))).mul(0.45));
  const fb = mix(fbR, fbS, smoothstep(0, 0.003, fl2.sqrt()));
  const fa = zw.w.clamp(0, 1);
  const foam = smoothstep(float(1).sub(fa.mul(0.6)), float(1.05).sub(fa.mul(0.45)), fb.add(0.25)).mul(zw.w.mul(1.5).clamp(0, 1));
  const foamC = mix(vec3(0.85), mudC.mul(1.6), zw.y.div(max(zw.x, 0.05)).clamp(0, 0.75));
  const lace = smoothstep(0.62, 0.8, gn(zp.mul(420).add(vec2(0, tt.mul(1.3))))).mul(zw.w.mul(3).clamp(0, 1)).mul(float(1).sub(foam));
  const color = mix(col4, foamC, foam.mul(0.7).add(lace.mul(0.35)));
  const rough = mix(mix(rough0, min(rough0, 0.24), wwet), 0.85, foam.mul(0.7));
  // The coat is the water: a film shines fully, a wet wall a little.
  const shine = max(max(wfilm, rim.mul(0.9)), wwet.mul(0.55).mul(float(1).sub(rough)));
  const coat = shine.clamp(0, 1).mul(float(1).sub(foam.mul(0.7))).mul(float(1).sub(mudA.mul(0.75)));
  // The jet's line on the wall: white water, flickering.
  const ja = U.J.xy, jb = U.J.zw.sub(ja);
  const jt = zp.sub(ja).dot(jb).div(max(jb.dot(jb), 1e-8)).clamp(0, 1);
  const jd = length(zp.sub(ja).sub(jb.mul(jt)));
  const al = float(1).sub(smoothstep(0.7, 1, jt.mul(2).sub(1).abs()));
  const fl = gn(vec2(jt.mul(70), tt.mul(50))).add(0.5);
  const jetE = vec3(1, 0.99, 0.97).mul(1.4).mul(exp(jd.mul(jd).div(-3.0e-5)).mul(al).mul(2.2).add(exp(jd.div(-0.025)).mul(al.mul(0.7).add(0.3)).mul(0.3))).mul(fl).mul(U.jetOn);
  // The aim: a faint ring where the jet will land, shown while it is off.
  const ad = length(zp.sub(U.aim.xy));
  const ring = float(1).sub(smoothstep(0.006, 0.016, ad.sub(0.17).abs())).add(float(1).sub(smoothstep(0.01, 0.025, ad)));
  const aimE = vec3(0.75, 0.9, 1).mul(ring).mul(U.aim.z).mul(0.55);
  // The highlight leaves the pane before the next stroke.
  const age = U.time.add(1).sub(finish);
  const local = fract(zp.div(vec2(WALL.bay, WALL.floor)));
  const line = local.x.add(local.y.mul(0.32)).add(0.15).sub(age.mul(2.6));
  const glint = exp(line.mul(line).mul(-85)).mul(complete).mul(U.still.oneMinus());
  const emissive = jetE.add(aimE).add(vec3(0.18, 0.32, 0.4).mul(glint));
  return { color, rough, metal, coat, coatR: mix(0.24, 0.06, wfilm), wN, emissive, onGlass, vision, specK, zp, gFilm, wfilm, foam, f };
}

const makeU = () => {
  // Clean and dry until grime.js and water.js give their maps.
  const none = new DataTexture(new Uint8Array([0, 0, 0, 255]), 1, 1);
  none.needsUpdate = true;
  return {
    none, done: texture(none),
    dirt: texture(none), dirtHi: texture(none), water: texture(none), waterHi: texture(none),
    patch: uniform(new Vector4(0, 0, 0, 0)), patchM: uniform(10), time: uniform(0), still: uniform(0),
    // 1 starts the glass past the washable wall clean too (?dev&clean).
    clean: uniform(0),
    J: uniform(new Vector4()), jetOn: uniform(0),
    // The aim ring: x, y in wall metres, and how much it shows.
    aim: uniform(new THREE.Vector3()),
    // The mirror's strength, for the look.
    mirrorK: uniform(0.85),
    // The street cube's strength: a soft backdrop, behind the rooms and the drone.
    streetK: uniform(0.3),
    // The soft sky sheen on clean glass: it makes a washed pane shine.
    skyK: uniform(0.75)
  };
};

/**
 * @param {import('three/webgpu').WebGPURenderer} renderer
 * @param {{ rooms?: ((p: any, d: any) => any) | null, mirror?: boolean, env?: { lookup: (p: any, r: any, rough: any) => any } | null,
 *   egg?: ((p: any, d: any, c: any) => any) | null }} [o]
 *   egg: lays the easter egg over the room light.
 *   rooms: the light from the room behind a pane point, along a view ray into the wall.
 *   env: the street in a cube; the glass mirrors it, blurred by its dirt.
 *   mirror: a planar mirror too, for what moves: the drone, the hose and the spray (layer 1).
 */
export function createFacade(renderer, { rooms = null, mirror = true, env = null, egg = null } = {}) {
  const { ca, co } = bake();
  const aniso = renderer.getMaxAnisotropy();
  const map = new CanvasTexture(ca);
  map.colorSpace = SRGBColorSpace;
  map.anisotropy = aniso;
  map.wrapS = map.wrapT = RepeatWrapping;
  const orm = new CanvasTexture(co);
  orm.colorSpace = NoColorSpace;
  orm.anisotropy = aniso;
  orm.wrapS = orm.wrapT = RepeatWrapping;
  const U = makeU();

  // The face: albedo, then glass F0 and the pane or concrete normal.
  const material = new MeshPhysicalNodeMaterial();
  const S = surface(U, { map, orm });
  material.colorNode = S.color;
  material.roughnessNode = S.rough;
  material.metalnessNode = S.metal;
  material.clearcoatNode = S.coat;
  material.clearcoatRoughnessNode = S.coatR;
  // The sky's lobe stays soft on glass; the mirror gives the sharp image.
  material.iorNode = float(1.5);
  // Teal coated glass: its glint takes the coating's colour.
  material.specularColorNode = mix(vec3(1.0), vec3(0.8, 1.15, 1.1), S.onGlass).mul(S.specK);
  const tilt = paneTilt(S.zp);
  // Dried deposit roughens the glass's surface under the sun.
  const grit = vec2(gn(S.zp.mul(140)), gn(S.zp.mul(140).add(7.7))).sub(0.5).mul(0.3).mul(S.gFilm);
  const wOff = mix(concreteBump(S.zp), tilt.add(grit), step(0.5, S.onGlass));
  // The face's normal is +z; the offsets lie in the wall.
  material.normalNode = transformNormalToView(normalize(vec3(wOff, 1.0)));
  material.clearcoatNormalNode = transformNormalToView(S.wN);
  // Low-e coating: a thin film gives the glass a faint sheen of colour at an angle.
  const clear = S.onGlass.mul(float(1).sub(S.gFilm));
  material.iridescenceNode = clear.mul(0.55);
  material.iridescenceIORNode = float(1.4);
  material.iridescenceThicknessNode = float(420);

  // The glass's own light: the mirrored scene by Fresnel, the room through the rest.
  const V = normalize(cameraPosition.sub(positionWorld));
  const Ng = normalize(vec3(tilt, 1));
  const cosV = Ng.dot(V).clamp(0.02, 1);
  // Coated glass: about a sixth of the light mirrors head on, and most of it at a graze.
  const fres = float(0.17).add(float(0.83).mul(pow(float(1).sub(cosV), 5)));
  // The teal coating darkens what it mirrors and greens it.
  const coatTint = vec3(0.26, 0.44, 0.43);
  let glassLight = vec3(0);
  // 1 on washed glass, 0 under the first dirt: it splits the two looks.
  const washed = float(1).sub(smoothstep(0.04, 0.42, S.f));
  if (env) {
    // The reflected ray off the tilted pane; dirt blurs it and wet glass sharpens it.
    const R = Ng.mul(Ng.dot(V).mul(2)).sub(V);
    // The jet reveals the tower edges through the haze.
    const rough = mix(float(0.7).add(S.gFilm.mul(0.3)), float(0.075), washed).mul(float(1).sub(S.wfilm.mul(0.25)));
    const keep = mix(0.25, 2.4, washed);
    glassLight = glassLight.add(env.lookup(positionWorld, R, rough).mul(coatTint).mul(fres).mul(U.streetK).mul(S.onGlass).mul(keep));
  }
  // Clean glass mirrors a soft sky: bright above, street haze below.
  // Each pane's tilt shifts it, so washed panes catch the light one by one.
  const Rs = Ng.mul(Ng.dot(V).mul(2)).sub(V);
  const skyC = mix(vec3(0.025, 0.13, 0.18), vec3(0.17, 0.45, 0.68), smoothstep(-0.2, 0.3, Rs.y));
  // Washed glass takes it fully; dirty glass keeps a dull trace of it.
  const polish = S.onGlass.mul(mix(0.06, 1.2, washed));
  // Broad sky patches vary it across the wall, as real panes do.
  const patchy = gn(S.zp.mul(0.22)).mul(0.5).add(0.75);
  glassLight = glassLight.add(skyC.mul(fres).mul(U.skyK).mul(polish).mul(patchy).mul(float(1).sub(S.wfilm.mul(0.3))));
  /** @type {any} */
  let refl = null;
  if (mirror) {
    // Only layer 1 draws in it, so it holds the drone and its spray, not the street.
    refl = reflector({ resolutionScale: 0.5, bounces: false });
    // Pane tilts break the mirror into the pane-by-pane jumps of a real curtain wall.
    refl.uvNode = refl.uvNode.add(tilt.mul(vec2(-1.6, 1.6)));
    glassLight = glassLight.add(refl.rgb.mul(coatTint).mul(fres).mul(U.mirrorK).mul(S.onGlass.mul(mix(0.12, 1, washed)).mul(float(1).sub(S.wfilm.mul(0.5)))));
  }
  if (rooms) {
    // The rooms show where the glass does not mirror; film and foam hide them.
    const through = float(1).sub(fres).mul(float(1).sub(S.gFilm.mul(0.7))).mul(float(1).sub(S.foam.mul(0.7)));
    const room0 = rooms(S.zp, V.negate());
    // The face shows only through washed glass: dirt keeps the secret.
    const room = egg ? mix(room0, egg(S.zp, V.negate(), room0), washed) : room0;
    // Washed glass shows the rooms a touch brighter.
    // By day the rooms read dark: coated glass and a dim inside against the sky.
    glassLight = glassLight.add(room.mul(through).mul(S.vision).mul(vec3(0.045, 0.085, 0.08)).mul(mix(1, 1.25, washed)));
  }
  material.emissiveNode = S.emissive.add(glassLight);

  // The frame: clear anodised aluminium caps.
  const frameMat = new MeshPhysicalNodeMaterial();
  const SF = surface(U);
  frameMat.colorNode = SF.color;
  frameMat.roughnessNode = SF.rough;
  frameMat.metalnessNode = SF.metal;
  frameMat.clearcoatNode = SF.coat;
  frameMat.clearcoatRoughnessNode = SF.coatR;
  frameMat.emissiveNode = SF.emissive;

  const H = SPAN * WALL.floor;
  const face = new Mesh(new PlaneGeometry(WALL.w + 2 * SIDE, H), material);
  face.position.set(WALL.w / 2, 0, 0);
  face.receiveShadow = true;
  // The mirror's plane is the face's own: local +z faces out.
  if (refl) face.add(refl.target);

  const fp = [], fn = [];
  const quad = (a, b, c, d, n) => {
    for (const v of [a, b, c, a, c, d]) { fp.push(...v); fn.push(...n); }
  };
  for (const { x0, y0, x1, y1, d } of frameBoxes(-SPAN / 2, SPAN / 2, -SIDE, WALL.w + SIDE)) {
    quad([x0, y0, d], [x1, y0, d], [x1, y1, d], [x0, y1, d], [0, 0, 1]);
    quad([x0, y1, 0], [x0, y1, d], [x1, y1, d], [x1, y1, 0], [0, 1, 0]);
    quad([x0, y0, 0], [x1, y0, 0], [x1, y0, d], [x0, y0, d], [0, -1, 0]);
    quad([x0, y0, 0], [x0, y0, d], [x0, y1, d], [x0, y1, 0], [-1, 0, 0]);
    quad([x1, y0, 0], [x1, y1, 0], [x1, y1, d], [x1, y0, d], [1, 0, 0]);
  }
  const frameGeo = new BufferGeometry();
  frameGeo.setAttribute('position', new Float32BufferAttribute(fp, 3));
  frameGeo.setAttribute('normal', new Float32BufferAttribute(fn, 3));
  const frameMesh = new Mesh(frameGeo, frameMat);
  frameMesh.castShadow = frameMesh.receiveShadow = true;

  // The block behind the face: plain concrete sides.
  const blockM = new MeshStandardNodeMaterial({ color: 0x9c958a, roughness: 0.9 });
  const block = new Mesh(new BoxGeometry(WALL.w + 2 * SIDE + 0.2, H, 18), blockM);
  block.position.set(WALL.w / 2, 0, -9.05);
  block.castShadow = block.receiveShadow = true;

  const mesh = new Group();
  mesh.add(face, frameMesh, block);
  return {
    mesh, material, frameMat, U, refl,
    /** Centres the meshes on the floor nearest a height. */
    follow(y) { mesh.position.y = Math.round(y / WALL.floor) * WALL.floor; },
    dispose() {
      map.dispose(); orm.dispose(); U.none.dispose();
      face.geometry.dispose(); block.geometry.dispose(); frameGeo.dispose();
      material.dispose(); frameMat.dispose(); blockM.dispose();
    }
  };
}
