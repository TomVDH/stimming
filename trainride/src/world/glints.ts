// Load order: world/roads runs first.
import './roads.ts';
import * as THREE from 'three';
import { ROUTE } from '../route/load.ts';
import { NOISE, NT, TAU, TB, TILE, f8, jOf, out, range, rnd, townAt } from './base.ts';
import { LAND, OUTU } from './land.ts';
import { HAZE } from '../sky/haze.ts';
import { onMotorway } from './roads.ts';

/* Town lights: a fixed tile of sources, wrapped round the camera on the GPU. */
// A light colour: red, green, blue.
export type RGB = [number, number, number];
// One town's glow: its place, its colour and its strength.
export interface Glint {
  x: number;
  z: number;
  col: RGB;
  k: number;
}
export const glints: Glint[] = [];
{
  const pos: number[] = [], col: number[] = [], size: number[] = [];
  const SOD: RGB = [1.0, 0.55, 0.2], WARM: RGB = [1.0, 0.75, 0.45], WHITE: RGB = [0.85, 0.92, 1.0];
  const light = (x: number, z: number, c: RGB, k: number, sz: number) => { pos.push(x, 2 + rnd() * 4, z); col.push(...c.map(q => q * k)); size.push(sz); };
  const pick = () => rnd() < 0.6 ? WARM : rnd() < 0.7 ? SOD : WHITE;
  // Each real town and village gets a cluster; the map spreads the rest.
  const KIND: Record<string, number[]> = { c: [1400, 1400, 1.4], t: [420, 650, 1.2], s: [220, 400, 0.9], v: [110, 260, 0.8] };
  for (const [ps, pt, kind] of ROUTE.meta.places) {
    const [n, r, k] = KIND[kind];
    for (let i = 0; i < n; i++) {
      const a = rnd() * TAU, d = r * Math.sqrt(rnd()), t = pt + Math.sin(a) * d * 0.6;
      if (t > 40) light(ps + Math.cos(a) * d, -t, pick(), range(1.4, 3.2), range(24, 50));
    }
    if (kind !== 's') glints.push({ x: ps, z: -pt, col: WARM, k });
  }
  // The city: a dense field round the terminus throat, with taller blocks and a few towers.
  const CITY = ROUTE.ride.city;
  for (let i = 0; i < CITY.lights; i++) {
    const x = ((range(CITY.from, CITY.to) % TILE) + TILE) % TILE, t = 70 + CITY.reach * rnd() ** 1.6;
    const c = rnd() < 0.45 ? WHITE : rnd() < 0.6 ? WARM : SOD;
    // Lights sit on the ground or on low buildings, never floating.
    pos.push(x, 2 + rnd() ** 2 * 12, -t);
    col.push(...c.map(q => q * range(1.2, 3)));
    size.push(range(22, 44));
  }
  // Sector by sector: shore strings and hillside houses, from the lake mask in the map.
  // ride.json sets each sector: the share lit, the tone, the hillside share.
  {
    const W = ROUTE.w, tOf = (j: number) => -400 + 8 * j + TB * j * j;
    const TONE = { white: WHITE, warm: WARM, sodium: SOD };
    const SECT = ROUTE.ride.sectors.map(([to, p, c, hill]) => [to ?? Infinity, p, TONE[c], hill] as const);
    const sector = (x: number): [number, RGB, number] => { const s = SECT.find(q => x < q[0])!; return [s[1], s[2], s[3]]; };
    const lit = (x: number, tt: number, c: RGB, k: number, sz: number, y = 0) => { pos.push(((x % TILE) + TILE) % TILE, 2 + y + rnd() * 4, -tt); col.push(...c.map(q => q * k)); size.push(sz); };
    for (let i = 0; i < W; i++) {
      const x = i / W * TILE, [p, c0, hill] = sector(x);
      // The far shore: the first dry row after the lake, going out from the line.
      let seen = false, js = -1;
      for (let j = Math.ceil(jOf(40)); j < NT; j++) {
        const lake = ROUTE.f[(j * W + i) * 2] === 255;
        if (lake) seen = true; else if (seen) { js = j; break; }
      }
      if (js < 0) continue;
      const ts = tOf(js);
      // The shore road: streetlights every column or so, a little back from the water.
      if (rnd() < p) lit(x + rnd() * 17, ts + 8 + rnd() * 20, rnd() < 0.5 ? c0 : WARM, range(1.4, 2.6), range(26, 40));
      // Houses climb the slope above the shore.
      for (let k = 0; k < 3; k++) if (rnd() < hill) lit(x + rnd() * 17, ts + 40 + rnd() ** 1.5 * 320, rnd() < 0.7 ? WARM : WHITE, range(0.9, 2.0), range(20, 32), rnd() * 6);
    }
    // The motorway's lit stretch (ride.json): a sodium string with a gentle curve.
    for (let x = ROUTE.ride.motorway[0]; x < ROUTE.ride.motorway[1]; x += 38) {
      const tt = 330 + 90 * Math.sin(x / 2300) + 40 * Math.sin(x / 700);
      // Where the mapped motorway runs, its own lamps stand in for this string.
      if (rnd() < 0.9) { const xj = x + rnd() * 6, k = range(1.6, 2.2); lit(xj, tt, SOD, onMotorway(x) ? 0 : k, range(24, 30), 6); }
    }
    // A few warm lights across the water, with no road to them (ride.json).
    const FL = ROUTE.ride.farLights;
    const murg = FL ? ROUTE.meta.stations.find(s => s[0] === FL.station)?.[1] ?? FL.at : -1;
    let jq = -1;
    if (murg >= 0) { const i = Math.round(murg / TILE * W); let seen = false; for (let j = Math.ceil(jOf(40)); j < NT; j++) { const lake = ROUTE.f[(j * W + i) * 2] === 255; if (lake) seen = true; else if (seen) { jq = j; break; } } }
    if (jq > 0) for (let k = 0; k < 28; k++) lit(murg + range(-260, 260), tOf(jq) + 10 + rnd() * 90, WARM, range(1.2, 2.4), range(22, 34), rnd() * 10);
  }
  for (let i = 0; i < 60000 && pos.length < 3 * 26000; i++) {
    const x = rnd() * TILE, t = 60 + 7000 * rnd() ** 1.4;
    if (rnd() < townAt(x, t) * 0.9) light(x, -t, pick(), range(1.2, 3), range(22, 40));
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.setAttribute('size', new THREE.Float32BufferAttribute(size, 1));
  const p = new THREE.Points(g, new THREE.ShaderMaterial({
    uniforms: OUTU,
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    vertexShader: /* glsl */`
    attribute vec3 color;
    attribute float size;
    uniform float uScale, uCamX, uTime, uDay;
    varying vec3 vC;
    varying vec3 vP;
    ${NOISE}
    ${LAND}
    void main() {
      vec3 w = position;
      w.x = uCamX + mod(w.x - uCamX + ${f8(TILE / 2)}, ${f8(TILE)}) - ${f8(TILE / 2)};
      // Lights go out by day, and none stand in the water.
      if (uDay > 0.995 || shore(w.xz) < 6.0) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); gl_PointSize = 0.0; vC = vec3(0.0); vP = w; return; }
      // Far lights lift a little, so the coarse far mesh never hides them.
      // The far mesh is filtered now, so far lights need only a small lift.
      w.y += land(w.xz) + length(w.xz - cameraPosition.xz) * 0.002;
      vP = w;
      // Distant lights flicker a little in the valley air, each at its own pace.
      float fh = hash1(position.xz * 0.37);
      float tw = sin(uTime * (2.2 + 3.6 * fh) + fh * 60.0) * sin(uTime * (0.6 + 1.1 * fract(fh * 7.3)) + fh * 17.0);
      // Most lights are dim windows; one in six burns bright, as a street lamp does.
      float hb = hash1(position.xz * 0.53 + 7.1), b = 0.45 + 2.0 * hb * hb * hb * hb;
      vC = color * b * (1.0 - uDay) * (0.9 + 0.1 * tw);
      vec4 mv = viewMatrix * vec4(w, 1.0);
      // A dim light is a fine speck; a bright one a little larger.
      gl_PointSize = clamp(abs(size) * 7.0 * uScale / -mv.z * (0.6 + 0.4 * sqrt(b)), 1.5, 28.0);
      gl_Position = projectionMatrix * mv;
    }`,
    fragmentShader: /* glsl */`
    varying vec3 vC;
    varying vec3 vP;
    ${HAZE}
    void main() {
      vec2 c = gl_PointCoord - 0.5;
      float a = exp(-dot(c, c) * 22.0);
      // A cap keeps tight clusters from blowing the bloom into blocks.
      gl_FragColor = vec4(min(vC * a * (1.0 - hazeAmt(vP) * 0.6), vec3(4.0)), 1.0);
    }`,
  }));
  p.frustumCulled = false;
  p.renderOrder = 2;
  out.add(p);
  // Their light on the lake: a soft strip on the water below each mirror image.
  const qg = new THREE.InstancedBufferGeometry();
  qg.setAttribute('position', new THREE.Float32BufferAttribute([-1, 0, 0, 1, 0, 0, 1, 1, 0, -1, 0, 0, 1, 1, 0, -1, 1, 0], 3));
  qg.setAttribute('iPos', new THREE.InstancedBufferAttribute(new Float32Array(pos), 3));
  qg.setAttribute('iCol', new THREE.InstancedBufferAttribute(new Float32Array(col), 3));
  qg.setAttribute('iSize', new THREE.InstancedBufferAttribute(new Float32Array(size), 1));
  // Each light's crowd: the lights within some 150 m, so a town's lines dim each other.
  {
    const cell = new Map<string, number>(), key = (x: number, z: number) => Math.floor(x / 100) + ',' + Math.floor(z / 100), n = size.length, den = new Float32Array(n);
    for (let k = 0; k < n; k++) { const q = key(pos[k * 3], pos[k * 3 + 2]); cell.set(q, (cell.get(q) || 0) + 1); }
    for (let k = 0; k < n; k++) {
      const cx = Math.floor(pos[k * 3] / 100), cz = Math.floor(pos[k * 3 + 2] / 100);
      for (let a = -1; a <= 1; a++) for (let c = -1; c <= 1; c++) den[k] += cell.get((cx + a) + ',' + (cz + c)) || 0;
    }
    qg.setAttribute('iDen', new THREE.InstancedBufferAttribute(den, 1));
  }
  qg.instanceCount = size.length;
  const streaks = new THREE.Mesh(qg, new THREE.ShaderMaterial({
    uniforms: OUTU,
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
    vertexShader: /* glsl */`
    attribute vec3 iPos, iCol;
    attribute float iSize, iDen;
    uniform float uScale, uCamX, uTime, uDay, uCalm;
    varying vec3 vC, vP;
    varying vec2 vU;
    varying float vSd;
    varying vec2 vW;
    flat varying vec2 vDL;
    ${NOISE}
    ${LAND}
    void main() {
      vec3 w = iPos;
      w.x = uCamX + mod(w.x - uCamX + ${f8(TILE / 2)}, ${f8(TILE)}) - ${f8(TILE / 2)};
      // Only lights on land within 400 m of a shore lay a streak.
      float sd = shore(w.xz);
      if (uDay > 0.995 || sd < 6.0 || sd > 400.0) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); return; }
      float lk = textureLod(tLk, vec2(w.x / ${f8(TILE)}, 0.5), 0.0).r;
      w.y += landC(w.xz);
      // The mirror image lies as far under the water as the light stands over it.
      vec3 E = cameraPosition, M = vec3(w.x, 2.0 * lk - w.y, w.z);
      if (E.y <= lk || M.y >= lk) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); return; }
      // Where the eye's line to that image meets the water, the streak starts.
      vec3 R = E + (M - E) * ((E.y - lk) / (E.y - M.y));
      if (shore(R.xz) > -3.0 || length(R.xz - E.xz) > 9000.0) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); return; }
      // The streak lies on the water, from R toward the eye, so nearer water never covers it.
      vec2 toE = E.xz - R.xz;
      float dR = length(toE), focal = uScale * 400.0, hE = E.y - lk, hf = fract(iPos.x * 0.0137 + iPos.z * 0.0071);
      toE /= dR;
      // Three lights in five lay a washed line; one in five a small glint; the rest none.
      bool glint = hf > 0.6;
      if (hf > 0.8) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); return; }
      // A glint sits somewhere down its light's path, not on the shore row.
      // u is its place as a share of the path's height on screen.
      if (glint) {
        float u = fract(hf * 13.7) * 0.7, du = 1.0 / (1.0 / dR + u * (1.0 / (0.15 * dR) - 1.0 / dR));
        R.xz += toE * (dR - du);
        dR = du;
      }
      // Ripples stretch a light into a line some 15 to 135 px long; calm water draws it shorter.
      float px = glint ? 5.0 : mix(90.0, 30.0, uCalm) * (0.5 + hf), lw = min(px * dR * dR / (focal * hE), 0.85 * dR);
      float sv = position.y * 1.05 - 0.05, dd = dR - sv * lw;
      // The ripples wash a line sideways, 12 to 24 px wide; a glint stays 2 px.
      // Its width in metres grows with the distance, so it holds in pixels.
      float hw = (glint ? 1.2 : clamp(iSize * 0.3, 6.0, 12.0) * mix(1.0, 0.6, uCalm)) * dd / focal;
      vec2 xz = R.xz + toE * sv * lw + vec2(-toE.y, toE.x) * position.x * hw;
      vU = vec2(position.x, sv);
      vW = xz;
      // A light in a crowd of 60 lays a seventh of a lone one's line.
      // Each keeps its own light's strength, as the point layer sets it.
      float hb = hash1(iPos.xz * 0.53 + 7.1);
      vC = iCol * (0.45 + 2.0 * hb * hb * hb * hb) * (1.0 - uDay) / (1.0 + iDen / 10.0);
      vP = R; vSd = hf; vDL = vec2(dR, lw);
      // A lift of 2 mm a metre keeps it over the far water; near banks still stand above it.
      gl_Position = projectionMatrix * viewMatrix * vec4(xz.x, lk + 0.05 + dd * 0.002, xz.y, 1.0);
    }`,
    fragmentShader: /* glsl */`
    uniform float uTime, uCalm;
    varying vec3 vC, vP;
    varying vec2 vU;
    varying float vSd;
    varying vec2 vW;
    flat varying vec2 vDL;
    ${NOISE}
    ${LAND}
    ${HAZE}
    void main() {
      // A line ends where the water does: a low bank must not carry it.
      if (shore(vW) > -0.5) discard;
      // t runs 0 to 1 down the screen: far water crowds into few pixels, so metres would bunch the light.
      float dd = vDL.x - vU.y * vDL.y, t = (1.0 / dd - 1.0 / vDL.x) / (1.0 / (vDL.x - vDL.y) - 1.0 / vDL.x);
      bool glint = vSd > 0.6;
      // Each line starts a little lower or higher, so a row of lamps never shares one hard top.
      t -= 0.2 * fract(vSd * 7.3);
      // A soft start, so a lamp row's lines never add to a bar; then a fade toward the eye.
      float across = exp(-vU.x * vU.x * (glint ? 3.0 : 2.0)), along = glint ? clamp(1.0 - t, 0.0, 1.0) : smoothstep(0.0, 0.35, t) * pow(clamp(1.0 - t, 0.0, 1.0), 1.5);
      // The ripples break the wash into soft level bars that drift, each light at its own pace.
      float n = vnoise(vec2(t * 26.0 - uTime * (1.2 + vSd), vSd * 40.0 + vU.x * 0.7));
      // Glints come and go, each at its own slow pace.
      float br = glint ? smoothstep(0.45, 0.85, vnoise(vec2(uTime * 0.4, vSd * 90.0))) : mix(0.35 + 0.65 * smoothstep(0.3, 0.8, n), 1.0, uCalm * 0.4);
      gl_FragColor = vec4(min(vC * across * along * br * (glint ? 0.5 : 0.06) * (1.0 - hazeAmt(vP) * 0.6), vec3(2.0)), 1.0);
    }`,
  }));
  streaks.frustumCulled = false;
  streaks.renderOrder = 2;
  out.add(streaks);
}
