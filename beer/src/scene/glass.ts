// @ts-nocheck: the TSL types are 0.170; the runtime is 0.186.
// The glass: three's physical transmission, after Snow globe's dome, with the real wall.
// The same as glassMaterials(), the dry part of wetWall() and GLASS_BACK_FS in beer/glass.js,
// and the glass geometry and buildBarEnv() in beer/index.html, at c1e9e727.
import { Fn, If, Discard, vec2, vec3, vec4, float, uniform, texture, select, length, normalize, dot, max, abs, pow, exp, log, log2, mix, refract, reflect, smoothstep, clamp,
  positionWorld, positionView, normalView, normalWorld, normalWorldGeometry, cameraPosition, modelWorldMatrix, cameraViewMatrix, cameraProjectionMatrix, cameraViewport, screenSize, screenCoordinate, frontFacing,
  viewportOpaqueMipTexture, viewportMipTexture, textureBicubicLevel, EnvironmentBRDF, output, materialThickness, materialRoughness,
  roughness, diffuseContribution, specularColorBlended, specularF90, ior, thickness, attenuationColor, attenuationDistance, transmission, diffuseColor } from 'three/tsl';
import { AdditiveBlending, BackSide, CanvasTexture, Color, DoubleSide, LatheGeometry, Mesh, MeshBasicMaterial, MeshBasicNodeMaterial, MeshPhysicalNodeMaterial, PhysicalLightingModel, PlaneGeometry, PMREMGenerator, Scene, Vector2, Vector3, type Texture, type WebGPURenderer } from 'three/webgpu';
import { LAMP_POS, room, studio } from '../shaders/room.ts';
import { NP, GMAX, outlineR, type Outline, type Vessel } from '../sim/vessel.ts';
import { trace, bendNormal } from './trace.ts';
import { wet, type WetPass } from './wetpass.ts';

/* ---------- geometry ---------- */
// The glass is one closed solid, cut in two at the bowl floor's height.
// The hull: up the outer wall, down the inner wall to the axis.
export function hullGeometry(pts: Outline, g: Vessel): LatheGeometry {
  const P: Vector2[] = [], H = pts[pts.length - 1][0], dy = GMAX / NP;
  for (const [y, r] of pts) P.push(new Vector2(Math.max(r, 0.001), y));
  for (let i = Math.floor(H / dy) - 1; i > 0; i -= 2) {
    const y = (i + 0.5) * dy, ri = g.prof[i * 4 + 1];
    if (ri <= 0) break;
    P.push(new Vector2(ri, y));
  }
  P.push(new Vector2(0.001, g.ybot));
  return new LatheGeometry(P, 160);
}
// The bowl: up the outer wall, over a round rim, down the inner wall to the axis.
export function shellGeometry(pts: Outline, g: Vessel): LatheGeometry {
  const P: Vector2[] = [], H = pts[pts.length - 1][0], dy = GMAX / NP, yb = g.ybot;
  // The rim is a half circle as wide as the wall.
  const w0 = outlineR(pts, H) - g.ri(H - 0.1);
  const yc = H - w0 / 2, ro = outlineR(pts, yc), ri = g.ri(yc);
  const cx = (ro + ri) / 2, rr = (ro - ri) / 2;
  P.push(new Vector2(outlineR(pts, yb), yb));
  for (const [y, r] of pts) if (y > yb && y < yc) P.push(new Vector2(Math.max(r, 0.001), y));
  for (let k = 0; k <= 12; k++) {
    const a = k / 12 * Math.PI;
    P.push(new Vector2(cx + rr * Math.cos(a), yc + rr * Math.sin(a)));
  }
  for (let i = Math.floor(yc / dy) - 1; i > 0; i -= 2) {
    const y = (i + 0.5) * dy, r = g.prof[i * 4 + 1];
    if (r <= 0) break;
    P.push(new Vector2(r, y));
  }
  P.push(new Vector2(0.001, yb));
  return new LatheGeometry(P, 160);
}
// The foot, the stem and the bowl's base: solid glass below the bowl floor.
export function footGeometry(pts: Outline, g: Vessel): LatheGeometry {
  const P = [new Vector2(0.001, 0)], yb = g.ybot;
  for (const [y, r] of pts) if (y < yb) P.push(new Vector2(Math.max(r, 0.001), y));
  P.push(new Vector2(outlineR(pts, yb), yb));
  return new LatheGeometry(P, 160);
}

/* ---------- the dark bar the glass reflects ---------- */
// Black, lit from behind by the lamp panel, a dim back-wall band, a warm strip overhead and a faint key.
export function buildBarEnv(renderer: WebGPURenderer): Texture {
  const sc = new Scene();
  sc.background = new Color(0x000000);
  // A soft panel fades to its sides and ends, as a real softbox does.
  const cv = document.createElement('canvas');
  cv.width = 64; cv.height = 128;
  const cx = cv.getContext('2d') as CanvasRenderingContext2D, img = cx.createImageData(64, 128);
  for (let y = 0; y < 128; y++) for (let x = 0; x < 64; x++) {
    const u = (x + 0.5) / 32 - 1, v = (y + 0.5) / 64 - 1;
    const a = Math.exp(-u * u * 3.2) * Math.min(1, (1 - Math.abs(v)) * 4) ** 1.5;
    const i = (y * 64 + x) * 4;
    img.data[i] = img.data[i + 1] = img.data[i + 2] = Math.round(255 * a);
    img.data[i + 3] = 255;
  }
  cx.putImageData(img, 0, 0);
  const soft = new CanvasTexture(cv);
  const panel = (w: number, h: number, hex: number, k: number, pos: number[], rot: number[], map: Texture | null = null) => {
    const m = new Mesh(new PlaneGeometry(w, h), new MeshBasicMaterial({ color: new Color(hex).multiplyScalar(k), map, side: DoubleSide }));
    m.position.set(pos[0], pos[1], pos[2]);
    m.rotation.set(rot[0], rot[1], rot[2]);
    sc.add(m);
  };
  // The lamp behind the glass: a tall warm panel, in the lamp's true direction from the bowl.
  const ld = new Vector3(LAMP_POS[0], LAMP_POS[1] - 9, -70).normalize();
  panel(5, 12, 0xffa850, 5, [ld.x * 12, ld.y * 12, ld.z * 12], [0, Math.atan2(-ld.x, -ld.z), 0]);
  // The back wall's lights: a wide, dim warm band.
  panel(44, 5, 0xff8a3a, 0.5, [0, 2, -20], [0, 0, 0]);
  // A warm strip overhead: the lip catches it as a fine ring.
  panel(30, 3, 0xffd2a0, 1.1, [0, 14, -2], [Math.PI / 2, 0, 0]);
  // A faint key, front left: soft-edged, so its streak fades cleanly.
  panel(5, 10, 0xffe2c4, 1.4, [-10, 5, 8], [0, -Math.PI * 0.25, 0], soft);
  const pm = new PMREMGenerator(renderer);
  const t = pm.fromScene(sc, 0.01).texture;
  pm.dispose();
  return t;
}

/* ---------- the refraction with the real wall ---------- */
// three's getIBLVolumeRefraction, with the traced ray mixed into its one-step ray.
// All colours leave at one angle: the wall shows no colour fringes.
const wallRefraction = (traceF: Texture, traceB: Texture) => Fn(([n, v, rough, diffuse, specColor, f90, position, ior_, thick, attColor, attDist], { material }) => {
  const scale = vec3(length(modelWorldMatrix[0].xyz), length(modelWorldMatrix[1].xyz), length(modelWorldMatrix[2].xyz));
  const old = normalize(refract(v.negate(), normalize(n), float(1).div(ior_))).mul(thick.mul(scale));
  const tuv = screenCoordinate.xy.div(screenSize);
  const tr = select(frontFacing, texture(traceF, tuv), texture(traceB, tuv));
  const ray = mix(old, tr.xyz.sub(position), trace.on);
  const len = mix(length(ray), tr.w, trace.on);
  const ndc = cameraProjectionMatrix.mul(cameraViewMatrix.mul(vec4(position.add(ray), 1)));
  const rc = ndc.xy.div(ndc.w).add(1).div(2).toVar();
  rc.assign(vec2(rc.x, rc.y.oneMinus()));
  const vTex = material.side === BackSide ? viewportMipTexture() : viewportOpaqueMipTexture();
  const lod = log2(cameraViewport.z).mul(rough.mul(clamp(ior_.mul(2).sub(2), 0, 1)));
  const sample = textureBicubicLevel(vTex.sample(rc.mul(cameraViewport.zw).add(cameraViewport.xy).div(screenSize)), lod);
  // Beer's law through the glass.
  const att = exp(log(attColor).negate().div(attDist).negate().mul(len));
  const transmittance = diffuse.mul(att);
  const F = vec3(EnvironmentBRDF({ dotNV: n.dot(v).clamp(), specularColor: specColor, specularF90: f90, roughness: rough }));
  const tf = transmittance.r.add(transmittance.g, transmittance.b).div(3);
  return vec4(F.oneMinus().mul(transmittance.mul(sample.rgb)), sample.a.oneMinus().mul(tf).oneMinus());
});

class WallLighting extends PhysicalLightingModel {
  constructor(private traceF: Texture, private traceB: Texture) { super(false, false, false, false, true, false, false); }
  start(builder) {
    // three's own refraction is left out; the wall's takes its place.
    this.transmission = false;
    super.start(builder);
    this.transmission = true;
    const v = cameraPosition.sub(positionWorld).normalize();
    const ctx = builder.context;
    ctx.backdrop = wallRefraction(this.traceF, this.traceB)(normalWorld, v, roughness, diffuseContribution, specularColorBlended, specularF90, positionWorld, ior, thickness, attenuationColor, attenuationDistance);
    ctx.backdropAlpha = transmission;
    diffuseColor.a.mulAssign(mix(float(1), ctx.backdrop.a, transmission));
  }
}
class WallGlass extends MeshPhysicalNodeMaterial {
  traceF: Texture; traceB: Texture;
  setupLightingModel() { return new WallLighting(this.traceF, this.traceB); }
}

// The bowl seen edge-on: its lens fades, and a dark line runs inside the bright outline.
const ndv = () => abs(dot(normalView, normalize(positionView)));

export function glassMaterials(env: Texture, traceF: Texture, traceB: Texture, wetPass: WetPass) {
  const base = {
    color: 0xffffff, metalness: 0, roughness: 0.055, transmission: 1, ior: 2, dispersion: 0,
    specularIntensity: 0.36, envMap: env, envMapIntensity: 1.15,
  };
  const make = (o) => { const m = new WallGlass(); m.traceF = traceF; m.traceB = traceB; m.setValues({ ...base, ...o }); return m; };
  // Both faces draw: the far wall refracts and reflects for real, as the near wall does.
  // The thickness is the bowl's lens strength, not the wall's.
  // Values from Tom's Dev tuning, 2026-11-29: a high IOR, a weak lens.
  const shell = make({ thickness: 0.1, side: DoubleSide, attenuationColor: new Color(0.9, 0.95, 0.93), attenuationDistance: 10 });
  // The cold wall below the beer: drops bend the normal; fog raises the roughness.
  shell.normalNode = bendNormal(normalView, normalize(cameraViewMatrix.mul(vec4(0, 1, 0, 0)).xyz), wetPass.a().xy);
  shell.roughnessNode = mix(materialRoughness, float(0.1), wetPass.b().y);
  // The bowl is a lens: it bends the room across its whole body; the bend fades at the silhouette.
  // A drop is a thick lens.
  shell.thicknessNode = materialThickness.mul(pow(ndv(), 0.6)).add(wetPass.b().x.mul(2.5));
  shell.outputNode = Fn(() => {
    const k = ndv(), wa = wetPass.a(), wb = wetPass.b();
    const key = vec3(1, 0.95, 0.88);
    let c = output.rgb.mul(float(1).sub(wa.z.mul(0.7)));
    // The wall seen edge-on is dark: a line inside the bright outline.
    c = c.mul(float(1).sub(smoothstep(0.5, 0.25, k).mul(smoothstep(0.06, 0.2, k)).mul(0.3)));
    // Fog scatters the room light; the drops catch the key and the lamp.
    c = c.add(room.lamp.mul(0.05).add(key.mul(0.015)).mul(wb.y).mul(0.9)).add(key.mul(2.4).add(room.lamp.mul(0.8)).mul(wa.w));
    return vec4(c, output.a);
  })();
  // The foot and the stem are solid, clear glass.
  const solid = make({ thickness: 2, envMapIntensity: 1.02, attenuationColor: new Color(0.9, 0.97, 0.94), attenuationDistance: 44 });
  return { shell, solid };
}

/* ---------- the far wall ---------- */
// Its highlights show through the empty bowl: only the far half; the near half is the front pass's.
export function farWallMaterial() {
  const m = new MeshBasicNodeMaterial({ side: BackSide, transparent: true, depthTest: false, depthWrite: false, blending: AdditiveBlending });
  m.colorNode = Fn(() => {
    const vW = positionWorld;
    If(dot(vW.xz, cameraPosition.xz).greaterThan(0), () => { Discard(); });
    const v = normalize(cameraPosition.sub(vW));
    // The geometry's normal, turned to face the eye.
    const n0 = normalWorldGeometry;
    const n = select(dot(n0, v).lessThan(0), n0.negate(), n0);
    const edge = float(1).sub(max(dot(n, v), 0));
    const F = pow(edge, 5).mul(0.96).add(0.04);
    let col = studio(vW, reflect(v.negate(), n)).mul(F).mul(0.35).add(room.lamp.mul(pow(edge, 7)).mul(0.12));
    // The far lip: a fine line across the back of the rim.
    col = col.add(vec3(1, 0.95, 0.88).mul(0.18).mul(smoothstep(trace.gh.sub(0.2), trace.gh.sub(0.02), vW.y)));
    return vec4(col, 1);
  })();
  return m;
}
