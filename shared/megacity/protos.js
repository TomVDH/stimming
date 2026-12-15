// @ts-check
// Megacity: city prototypes.
// A bench model has thousands of parts in many meshes. The merger folds one
// model into one lean geometry, so the city draws each kind in one call.
import { BufferGeometry, BufferAttribute, Matrix4, Matrix3, Vector3, ShaderMaterial, DoubleSide } from 'three';

/** Part kinds, carried in each vertex. */
export const MASS = 0, WALL = 1, WRAP = 2, LAMP = 3, ROAD = 4;

/**
 * The least strut radius and box size a model keeps at LOD 1, by class.
 * A class is a scale of building: near (houses), mid, tower, giant.
 */
export const LOD_BASE = { near: { rMin: 0.02, sMin: 0.12 }, mid: { rMin: 0.03, sMin: 0.3 }, tower: { rMin: 0.035, sMin: 0.5 }, giant: { rMin: 0.12, sMin: 1.6 } };
// LOD 0 keeps finer parts than LOD 1; LOD 2 keeps only crane chords and big boxes.
const LOD_K = [[0.55, 0.5], [1, 1], [1.75, 4]];
/**
 * The limits for one class at one level: 0 is full, 1 is middle, 2 is far.
 * @param {keyof typeof LOD_BASE} cls @param {number} level
 */
export const lodOf = (cls, level) => ({ rMin: LOD_BASE[cls].rMin * LOD_K[level][0], sMin: LOD_BASE[cls].sMin * LOD_K[level][1], lampMin: LOD_BASE[cls].sMin * 0.3 });

const byte = v => Math.max(0, Math.min(255, Math.round(v * 255)));

// What a bench material becomes in the city: a kind and a colour.
function classify(m, seed) {
  if (m.isMeshBasicMaterial) return [LAMP, [byte(m.color.r / 8), byte(m.color.g / 8), byte(m.color.b / 8)]];
  // A curtain wall: its windows are drawn by the shader.
  if (m.emissiveMap) return [WALL, [23, byte(seed), 0]];
  if (m.emissive && m.emissiveIntensity > 0 && m.emissive.r + m.emissive.g + m.emissive.b > 0) return [WRAP, [byte(m.emissive.r * m.emissiveIntensity * 4), byte(m.emissive.g * m.emissiveIntensity * 4), byte(m.emissive.b * m.emissiveIntensity * 4)]];
  return [MASS, [byte(m.color.r), byte(m.color.g), byte(m.color.b)]];
}

/**
 * Collects lean boxes, struts and loose meshes into one geometry.
 * `foot` is the ground plan it covers; `top` is its height.
 */
export function builder() {
  const pos = [], nrm = [], col = [], info = [], idx = [], turn = [];
  // The crane top now folding in: its pivot x and z, and a number above 0.
  let pivot = null, turns = 0;
  const foot = [1e9, -1e9, 1e9, -1e9];
  let top = 0;
  const AX = [new Vector3(), new Vector3(), new Vector3()], O = new Vector3(), V = new Vector3(), N = new Vector3(), N3 = new Matrix3(), W = new Matrix4(), I = new Matrix4(), S = new Matrix4();
  const vert = (x, y, z, nx, ny, nz, c, kind, thin, wu, wv) => {
    pos.push(x, y, z); nrm.push(nx * 127, ny * 127, nz * 127); col.push(c[0], c[1], c[2], kind * 63); info.push(thin, wu, wv);
    if (pivot) turn.push(pivot[0], pivot[1], pivot[2]); else turn.push(0, 0, 0);
    if (y < 2) { foot[0] = Math.min(foot[0], x); foot[1] = Math.max(foot[1], x); foot[2] = Math.min(foot[2], z); foot[3] = Math.max(foot[3], z); }
    top = Math.max(top, y);
  };
  // A box from a matrix that holds its place, turn and size.
  // A lamp may swell to stay in sight; a road carries its lane coordinates.
  function box(M, c, kind, { lamp = false, road = false } = {}) {
    const e = M.elements;
    AX[0].set(e[0], e[1], e[2]); AX[1].set(e[4], e[5], e[6]); AX[2].set(e[8], e[9], e[10]); O.set(e[12], e[13], e[14]);
    const L = [AX[0].length(), AX[1].length(), AX[2].length()], thin = lamp ? Math.min(L[0], L[1], L[2]) / 2 : 0;
    for (let a = 0; a < 3; a++) for (const s of [-1, 1]) {
      const b = (a + 1) % 3, d = (a + 2) % 3, base = pos.length / 3;
      for (const [sb, sd] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
        const x = O.x + 0.5 * (s * AX[a].x + sb * AX[b].x + sd * AX[d].x), y = O.y + 0.5 * (s * AX[a].y + sb * AX[b].y + sd * AX[d].y), z = O.z + 0.5 * (s * AX[a].z + sb * AX[b].z + sd * AX[d].z);
        // A wall face knows where it is along the wall, and how high.
        let wu = 0, wv = 0;
        if (road && a === 1) { wu = sd * L[0] / 2; wv = (sb * 0.5 + 0.5) * L[2]; } else if (!road && a !== 1) { wu = (b === 1 ? sd * L[d] : sb * L[b]) / 2; wv = y; }
        vert(x, y, z, s * AX[a].x / L[a], s * AX[a].y / L[a], s * AX[a].z / L[a], c, kind, thin, wu, wv);
      }
      idx.push(base, base + 1, base + 2, base, base + 2, base + 3);
    }
  }
  // A strut as a four-sided prism with no caps; it may swell to stay in sight.
  function strut(M, c, kind) {
    const e = M.elements;
    AX[0].set(e[0], e[1], e[2]); AX[1].set(e[4], e[5], e[6]); AX[2].set(e[8], e[9], e[10]); O.set(e[12], e[13], e[14]);
    const r = AX[0].length(), base = pos.length / 3;
    AX[0].normalize(); AX[2].normalize();
    for (const s of [-0.5, 0.5]) for (let k = 0; k < 4; k++) {
      N.copy(k % 2 ? AX[2] : AX[0]).multiplyScalar(k < 2 ? 1 : -1);
      vert(O.x + s * AX[1].x + N.x * r, O.y + s * AX[1].y + N.y * r, O.z + s * AX[1].z + N.z * r, N.x, N.y, N.z, c, kind, r, 0, 0);
    }
    for (let k = 0; k < 4; k++) { const a = base + k, b = base + (k + 1) % 4; idx.push(a, b, b + 4, a, b + 4, a + 4); }
  }
  // Any other mesh, vertex for vertex.
  function loose(geo, M, c, kind) {
    const p = geo.getAttribute('position'), n = geo.getAttribute('normal'), base = pos.length / 3;
    N3.getNormalMatrix(M);
    for (let i = 0; i < p.count; i++) {
      V.fromBufferAttribute(p, i).applyMatrix4(M);
      if (n) N.fromBufferAttribute(n, i).applyMatrix3(N3).normalize(); else N.set(0, 1, 0);
      vert(V.x, V.y, V.z, N.x, N.y, N.z, c, kind, 0, 0, 0);
    }
    if (geo.index) for (let i = 0; i < geo.index.count; i++) idx.push(base + geo.index.getX(i)); else for (let i = 0; i < p.count; i++) idx.push(base + i);
  }
  /**
   * Folds a bench model in. Parts under the limits are left out.
   * @param {import('three').Object3D} root
   * @param {{ rMin?: number, sMin?: number, lampMin?: number }} [o] The least strut radius, box size and lamp size, in metres.
   */
  function model(root, { rMin = 0.03, sMin = 0.3, lampMin = sMin * 0.3 } = {}) {
    const seen = new Map();
    let seed = 0.13;
    root.updateMatrixWorld(true);
    const pivots = new Map();
    root.traverse(/** @param {any} o */ o => {
      if (o.userData.turns) { turns++; pivots.set(o, [o.matrixWorld.elements[12], o.matrixWorld.elements[14], turns]); }
      // A shader of its own, such as a beam, has no place in the fold.
      if (!o.isMesh || !o.material || !o.material.color) return;
      pivot = null;
      for (let q = o; q && !pivot; q = q.parent) pivot = pivots.get(q) ?? null;
      if (!seen.has(o.material)) { seed = (seed * 7.31 + 0.17) % 1; seen.set(o.material, classify(o.material, seed)); }
      const [kind, c] = seen.get(o.material), g = o.geometry, t = g.type, n = o.isInstancedMesh ? o.count : 1;
      for (let i = 0; i < n; i++) {
        if (o.isInstancedMesh) { o.getMatrixAt(i, I); W.multiplyMatrices(o.matrixWorld, I); } else W.copy(o.matrixWorld);
        const e = W.elements, sx = Math.hypot(e[0], e[1], e[2]), sy = Math.hypot(e[4], e[5], e[6]), sz = Math.hypot(e[8], e[9], e[10]);
        if (t === 'BoxGeometry') {
          const q = g.parameters, big = Math.max(sx * q.width, sy * q.height, sz * q.depth);
          if (big < (kind === LAMP ? lampMin : sMin)) continue;
          box(W.multiply(S.makeScale(q.width, q.height, q.depth)), c, kind, { lamp: kind === LAMP });
        } else if (t === 'CylinderGeometry' && o.isInstancedMesh && g.parameters.radialSegments === 6) {
          if (sx >= rMin) strut(W, c, kind);
        } else if (t === 'SphereGeometry') {
          // A lamp ball becomes a lamp box of the same width.
          const d = g.parameters.radius * 2;
          box(W.multiply(S.makeScale(d, d, d)), c, kind, { lamp: true });
        } else if (t !== 'TorusGeometry') {
          // A loose part obeys the size limit too: a wheel goes at the far LOD.
          if (!g.boundingSphere) g.computeBoundingSphere();
          if (g.boundingSphere.radius * 2 * Math.max(sx, sy, sz) >= sMin) loose(g, W, c, kind);
        }
      }
    });
    pivot = null;
  }
  /** @param {(o: any) => any} keep */
  function finish(keep) {
    const g = keep(new BufferGeometry());
    g.setAttribute('position', new BufferAttribute(new Float32Array(pos), 3));
    g.setAttribute('normal', new BufferAttribute(new Int8Array(nrm), 3, true));
    g.setAttribute('aCol', new BufferAttribute(new Uint8Array(col), 4, true));
    g.setAttribute('aInfo', new BufferAttribute(new Float32Array(info), 3));
    // A model with no crane reads zero here, and stays still.
    if (turns) g.setAttribute('aTurn', new BufferAttribute(new Float32Array(turn), 3));
    g.setIndex(new BufferAttribute(new Uint32Array(idx), 1));
    return { geometry: g, tris: idx.length / 3, top, foot: foot[0] > foot[1] ? [0, 0, 0, 0] : foot };
  }
  return { box, strut, model, finish, get tris() { return idx.length / 3; } };
}

const VS = /* glsl */`
attribute vec4 aCol;
attribute vec3 aInfo;
attribute vec4 aRun;
attribute vec3 aTurn;
uniform vec3 uCam;
uniform float uPx, uT, uAlive, uAliveT;
float h1(float p) { return fract(sin(p * 12.9898) * 43758.5453); }
varying vec3 vP;
varying vec3 vN;
varying float vUp;
varying vec4 vCol;
varying vec3 vInfo;
void main() {
#ifdef USE_INSTANCING
  mat4 im = instanceMatrix;
#else
  mat4 im = mat4(1.0);
#endif
  mat4 mm = modelMatrix * im;
  vec3 p0 = position, n0 = normal;
  if (uAlive > 0.5 && aTurn.z > 0.5) {
    // Each crane slews to a random bearing, waits, and slews again.
    float id = h1(aTurn.z * 3.7 + fract(dot(mm[3].xz, vec2(0.0137, 0.0291))) * 41.0);
    float t = uAliveT / (38.0 + 44.0 * id) + id * 17.0, k = floor(t);
    float a = (mix(h1(k + id * 91.0), h1(k + 1.0 + id * 91.0), smoothstep(0.0, 0.6, t - k)) - 0.5) * 5.0;
    mat2 R = mat2(cos(a), -sin(a), sin(a), cos(a));
    p0.xz = R * (p0.xz - aTurn.xy) + aTurn.xy;
    n0.xz = R * n0.xz;
  }
  vec4 w = mm * vec4(p0, 1.0);
  // A vehicle drives along its own nose: aRun is speed, run length, start.
  // A part with no aRun reads zero speed, and stays put.
  w.xyz += mat3(modelMatrix) * (normalize(im[0].xyz) * mod(aRun.z + uT * aRun.x, max(aRun.y, 1.0)));
  vec3 n = normalize(mat3(mm) * n0);
  float size = length(im[0].xyz), cover = 1.0;
  // A strut or a lamp thinner than a pixel swells to one, and dims to match.
  if (aInfo.x > 0.0) {
    float px = 0.55 * uPx * length(w.xyz - uCam), thin = aInfo.x * size * length(modelMatrix[0].xyz);
    w.xyz += n * max(0.0, px - thin);
    cover = clamp(thin / px, 0.0, 1.0);
  }
  vP = w.xyz;
  vN = n;
  vUp = normal.y;
  vCol = aCol;
  vInfo = vec3(cover, aInfo.yz * size);
  gl_Position = projectionMatrix * viewMatrix * w;
  // The Distance dial can push a part past the far plane; it must still draw.
  gl_Position.z = min(gl_Position.z, gl_Position.w * 0.99999);
}`;

const FS = /* glsl */`
uniform vec3 uFogC, uSky, uCam, uKeyD, uKeyC;
uniform float uCityFog, uLampK, uWinK, uWrapK, uCloud, uWinRows, uAlive, uAliveT;
varying vec3 vP;
varying vec3 vN;
varying float vUp;
varying vec4 vCol;
varying vec3 vInfo;
float h2(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
void main() {
  vec3 N = normalize(vN);
  float kind = floor(vCol.a * 4.05 + 0.5);
  // The cloud lights from above; the moon or the sun adds a little form.
  vec3 light = uSky * (0.5 + 0.9 * max(N.y, 0.0)) + uKeyC * max(dot(N, uKeyD), 0.0) * 0.25;
  vec3 c = vCol.rgb * light, em = vec3(0.0);
  if (kind > 3.5) {
    // A street: asphalt, a dashed line, a pool of sodium light at each lamp.
    float gap = vCol.r * 1000.0, off = (fract(vInfo.z / gap) - 0.5) * gap;
    float dash = step(abs(vInfo.y), 0.3) * step(fract(vInfo.z / 14.0), 0.4);
    c = (vec3(0.09) + vec3(0.3) * dash) * light + uSky * 0.2;
    em = vec3(1.0, 0.5, 0.14) * uLampK * (0.012 + 0.07 * exp(-off * off / (gap * gap * 0.05)));
  } else if (kind > 2.5) {
    // A far lamp keeps a floor of light, so it reads as a point.
    em = vCol.rgb * 8.0 * uLampK * max(vInfo.x * vInfo.x, 0.22);
    // Red lamps swell and fade slowly; the beat rolls outward.
    if (uAlive > 0.5 && vCol.g < vCol.r * 0.2) {
      float b = 0.5 + 0.5 * sin(uAliveT * 0.42 - length(vP.xz) * 0.0016);
      em *= 0.08 + 1.9 * b * b * b * b;
    }
  } else if (kind > 1.5) {
    // Lit sheeting: an uneven glow; each slab edge draws a dark line.
    c = vec3(0.4) * light;
    em = vCol.rgb * 0.25 * uWrapK * (0.72 + 0.28 * step(0.14, fract(vP.y / 3.6)));
  } else if (kind > 0.5) {
    c = vec3(0.05) * light;
    if (abs(vUp) < 0.5) {
      // Windows: a grid on the wall; a hash lights a share of them.
      vec2 g = vec2(vInfo.y / 3.0, vInfo.z / 3.6), cell = floor(g), f = fract(g);
      float r = h2(cell + vCol.g * 31.0);
      float lit = step(0.9, r) * step(0.18, f.x) * step(f.x, 0.82) * step(0.3, f.y) * step(f.y, 0.78);
      vec2 fw = fwidth(g);
      // Far off, the grid goes to its mean light.
      float fine = clamp(1.6 - max(fw.x, fw.y) * 2.4, 0.0, 1.0);
      vec3 tone = mix(vec3(1.0, 0.66, 0.34), vec3(0.62, 0.8, 1.0), step(0.8, fract(r * 7.3)));
      em = tone * 0.3 * uWinK * mix(mix(0.04, 0.012, uWinRows), lit, fine);
      // With uWinRows, far walls hold points of light, each with its own hash.
      // Cells double in size with distance, so a point stays a few pixels wide.
      if (uWinRows > 0.5 && fine < 0.999) {
        float lod = max(log2(max(fw.x, fw.y) * 3.2), 0.0), l0 = floor(lod), side = floor(vN.x * 2.0 + 0.5) * 7.0 + floor(vN.z * 2.0 + 0.5) * 13.0;
        for (int i = 0; i < 2; i++) {
          float l = l0 + float(i), sc = exp2(l);
          vec2 q = g / sc, ci = floor(q), cf = fract(q);
          float k = h2(ci + vCol.g * 131.0 + side + l * 17.0), j = fract(k * 57.3), w = fract(k * 911.7);
          vec2 o = (cf - vec2(0.3 + 0.4 * j, 0.3 + 0.4 * w)) / max(fw / sc, vec2(0.02));
          float on = step(0.8, k) * exp(-dot(o, o) * 1.1) * (i == 0 ? 1.0 - fract(lod) : fract(lod));
          vec3 hue = j < 0.55 ? vec3(1.0, 0.6, 0.27) : j < 0.8 ? vec3(1.0, 0.82, 0.56) : vec3(0.6, 0.8, 1.0);
          em += hue * on * (0.7 + 3.4 * w * w * w) * uWinK * (1.0 - fine);
        }
      }
      c += uSky * 0.25 * f.y * fine;
    }
  }
  float dist = length(vP - uCam);
  // The haze stops short of all, so a giant still shows as a ghost.
  float fog = 0.9 * (1.0 - exp(-uCityFog * 0.42 * dist));
  vec3 col = mix(c, uFogC, fog) + em * (1.0 - fog * 0.8);
  // A swollen strut fades toward the haze behind it.
  col = mix(uFogC, col, kind > 2.5 && kind < 3.5 ? 1.0 : vInfo.x);
  // The cloud deck takes what stands above it.
  float a = 1.0 - smoothstep(uCloud, uCloud + 1100.0, vP.y);
  gl_FragColor = vec4(col, a);
}`;

/**
 * The one material every city part shares.
 * @param {Record<string, { value: any }>} uniforms The scene's uniforms and the city's own.
 * @param {(o: any) => any} keep
 */
export function cityMaterial(uniforms, keep) {
  return keep(new ShaderMaterial({ vertexShader: VS, fragmentShader: FS, transparent: true, side: DoubleSide, uniforms }));
}
