// Load order: sky/haze runs first.
import '../sky/haze.ts';
import * as THREE from 'three';
import { WATER } from '../../../shared/water.js';
import { NG, NOISE, f8, out } from './base.ts';
import { LAND, OUTU, UGX, UGZ } from './land.ts';
import { CAS, LANDTILE } from './tiles.ts';
import { BRL, HAZE, terrain } from '../sky/haze.ts';

const land = new THREE.Mesh(terrain, new THREE.ShaderMaterial({
  uniforms: OUTU,
  vertexShader: /* glsl */`
  uniform float uCamX, uDay;
  uniform vec3 uSun;
  varying vec3 vP, vN;
  ${NOISE}
  ${LAND}
  void main() {
    float dx = position.z;
    vec3 w = vec3((floor(uCamX / dx) + position.x) * dx, 0.0, position.y);
    w.y = land(w.xz);
    // Far rows sit up to 30 m apart; a cliff between two rows would show as teeth.
    // Five taps over the row's footprint turn that step into an even slope.
    if (dx > 6.0) {
      float a = dx * 0.5, b = dx * 0.9;
      w.y = w.y * 0.4 + 0.15 * (land(w.xz + vec2(a, 0.0)) + land(w.xz - vec2(a, 0.0)) + land(w.xz + vec2(0.0, b)) + land(w.xz - vec2(0.0, b)));
    }
    float e = max(dx * 0.5, 1.0);
    vN = normalize(vec3(w.y - land(w.xz + vec2(e, 0.0)), e, w.y - land(w.xz + vec2(0.0, e))));
    vP = w;
    gl_Position = projectionMatrix * viewMatrix * vec4(w, 1.0);
  }`,
  fragmentShader: /* glsl */`
  varying vec3 vP, vN;
  uniform float uTime, uCamX;
  ${NOISE}
  ${LAND}
  ${HAZE}
  ${LANDTILE}
  ${BRL}
  ${WATER}
  uniform float uScale, uCalm;
  // The near tunnel's mouths in world x.
  uniform vec2 uTun;
  // The near platform, and 1 when its station is under ground.
  uniform vec2 uStn;
  uniform float uUnder;
  // Terrain shadow: a short march toward the sun, soft-edged.
  // The march starts on the smooth map, a little up: small bumps must not shade themselves.
  float sunShadow(vec3 P) {
    vec3 o = vec3(P.x, max(P.y, landC(P.xz)) + 4.0, P.z);
    float st = 30.0, s = 1.0;
    for (int i = 0; i < 11; i++) {
      vec3 q = o + uSun * st;
      s = min(s, clamp(4.0 * (q.y - landC(q.xz)) / st + 0.5, 0.0, 1.0));
      st *= 1.75;
    }
    return smoothstep(0.0, 1.0, s);
  }
  // The land's light at P, seen along V toward the eye: sun, sky, rim, moon and town pools.
  vec3 litLand(vec3 P, vec3 alb, vec3 N, float ao, float glowK, vec3 V, float vSh) {
    float dist = length(cameraPosition - P);
    float shSoft = mix(0.72 + 0.28 * vSh, 1.0, max(uRain * 0.7, smoothstep(250.0, 60.0, dist)));
    // Wrapped key light: the sun bends softly round each hill.
    float wrapD = clamp((dot(N, uSun) + 0.3) / 1.3, 0.0, 1.0);
    float keyL = wrapD * wrapD * shSoft;
    // Shade is tinted cool blue, never dead black.
    vec3 shadeTint = mix(vec3(0.42, 0.5, 0.75), vec3(1.0), keyL);
    // Shaded faces get strong sky fill and a soft green bounce from sunlit ground.
    vec3 day = sunC() * vec3(1.0, 0.95, 0.85) * keyL + skyA(N.y) * ao * shadeTint * 1.9 + sunC() * vec3(0.05, 0.065, 0.04) * (1.0 - keyL) * (1.0 - uRain * 0.7);
    // Rim light: edges turned from the eye catch a warm line, strongest against the sun.
    float rimF = pow(1.0 - max(dot(N, V), 0.0), 3.0);
    day += sunC() * vec3(1.0, 0.82, 0.55) * rimF * (0.06 + 0.3 * pow(max(dot(-V, uSun), 0.0), 2.0)) * (1.0 - uRain * 0.8);
    // Against the sun, grass and leaves glow at their edges.
    float back = pow(max(dot(-V, uSun), 0.0), 6.0) * (1.0 - uRain);
    day += sunC() * back * glowK * vec3(0.9, 1.0, 0.6);
    // Night: moonlight wraps too, and ridges keep a cool moon rim.
    vec3 night = vec3(0.3, 0.34, 0.42) * 0.5 * clamp((dot(N, uMoon) + 0.25) / 1.25, 0.0, 1.0) + vec3(0.012, 0.016, 0.026);
    night += vec3(0.25, 0.3, 0.42) * 0.12 * pow(1.0 - max(dot(N, V), 0.0), 3.0);
    vec3 c = alb * mix(night, day, uDay);
    // Town glow pools: each bright source lights the ground round it.
    if (uDay < 0.99) {
      vec3 pool = vec3(0.0);
      for (int i = 0; i < ${NG}; i++) {
        float d = length(uGP[i].xyz - P);
        pool += uGC[i].rgb * uGP[i].w * 500.0 / (d * d + 2500.0);
      }
      c += alb * pool * (1.0 - uDay);
    }
    return c;
  }
  // The baked tiles at a level of detail: foot is the metres one sample must cover.
  // The finest tile that holds the point answers; x of a is below zero past every tile.
  void landTileLod(vec2 xz, float foot, out vec4 a, out vec4 b) {
    float ax = abs(xz.x - uCamX), t = -xz.y;
    vec2 p = vec2(xz.x, t);
    ${CAS.map(([s, W, H], k) => `if (ax < ${f8(W * s / 2 * 0.94)} && t < ${f8(H * s * 0.94)}) {
      vec2 uv = p * vec2(${f8(1 / (W * s))}, ${f8(1 / (H * s))});
      float l = max(log2(foot / ${f8(s)}), 0.0);
      a = textureLod(tA${k}, uv, l); b = textureLod(tB${k}, uv, l);
      return;
    }`).join(' else ')}
    a = vec4(-1.0); b = vec4(0.0);
  }
  // Limestone seen from the side, at f (along the face, height): colour, and grass on ledges in a.
  // Each layer fades before a pixel can span it.
  vec4 cliffSide(vec2 f) {
    vec2 fw = fwidth(f);
    // Bedding wanders a little along the face.
    float y = f.y + 14.0 * gnoise(vec2(f.x * 0.004, 0.0));
    float bed = gnoise(vec2(f.x * 0.002, y * 0.05)) * (1.0 - smoothstep(0.3, 0.8, fw.y * 0.05));
    float bed2 = gnoise(vec2(f.x * 0.006, y * 0.15)) * (1.0 - smoothstep(0.3, 0.8, fw.y * 0.15));
    // Water streaks run long and dark down the face.
    float st = gnoise(vec2(f.x * 0.025, f.y * 0.002)) * (1.0 - smoothstep(0.3, 0.8, fw.x * 0.025));
    vec3 lime = vec3(0.19, 0.18, 0.165) * (0.85 + 0.5 * bed + 0.25 * bed2);
    lime *= 1.0 - 0.45 * smoothstep(0.05, 0.35, st);
    float ledge = smoothstep(0.15, 0.35, gnoise(vec2(f.x * 0.004, y * 0.04 + 3.0))) * (1.0 - smoothstep(0.3, 0.8, fw.y * 0.04));
    return vec4(lime, ledge);
  }
  // Tree crowns seen from the side, at f (along the slope, height): a light factor round 1.
  // Two offset rows of crowns some 18 m wide, so no grid shows; sizes vary and a third are pointed spruce.
  // The sky lights each crown's top; the gaps between fall into shade.
  // The pattern settles to its mean before a pixel can span a crown.
  float crownLayer(vec2 g, float soft, float seed) {
    g.x += floor(g.y) * 0.5;
    vec2 id = floor(g) + seed;
    if (hash1(id + 2.7) < 0.12) return 0.0;
    float sz = 0.75 + 0.35 * hash1(id + 5.9);
    vec2 q = (fract(g) - 0.5 - (hash2(id) - 0.5) * vec2(0.5, 0.3)) / sz;
    float cone = smoothstep(0.03 + soft, -soft, abs(q.x) - (0.42 - q.y) * 0.55) * step(-0.45, q.y);
    float round = smoothstep(0.46, 0.46 - soft, length(q * vec2(1.0, 0.9)));
    float crown = mix(round, cone, step(0.66, hash1(id + 7.1)));
    return crown * (0.92 + 0.28 * clamp(q.y + 0.3, 0.0, 1.0)) * (0.92 + 0.16 * hash1(id + 3.3));
  }
  float canopySide(vec2 f) {
    vec2 g = f / vec2(18.0, 14.0);
    vec2 fw = fwidth(g);
    float keep = 1.0 - smoothstep(0.2, 0.55, max(fw.x, fw.y));
    // Clumps: darker stands of spruce among lighter beech.
    float clump = 0.88 + 0.24 * gnoise(f * 0.012);
    if (keep <= 0.0) return clump;
    float soft = clamp(max(fw.x, fw.y) * 1.5, 0.05, 0.3);
    float a = crownLayer(g, soft, 0.0), b = crownLayer(g * 0.83 + vec2(0.37, 0.52), soft, 41.0) * 0.92;
    float v = max(max(a, b), 0.74);
    return clump * mix(1.0, v / 0.96, keep);
  }
  // The lake's mirror: the reflected ray climbs to the far slopes.
  // The march runs along the ray's heading and keeps the highest skyline it sees.
  // The ray's depth under that skyline sets the cover, so the mirrored edge is soft.
  // wid is that edge's width as a slope; foot0 is the eye's footprint on the water.
  // It returns the lit land in rgb and its cover in a.
  vec4 mirrorLand(vec3 P, vec3 Rm, float wid, float foot0) {
    float hl = length(Rm.xz);
    vec2 hd = Rm.xz / hl;
    float slope = Rm.y / hl, s = 20.0, best = -1e3, sBest = 20.0, sHit = -1.0;
    // 32 steps reach 20 km, past the ridges behind the far shore.
    for (int i = 0; i < 32; i++) {
      float a = (landO(P.xz + hd * s, 3) - P.y) / s;
      if (a > best) { best = a; sBest = s; }
      // Past the hit, a few more steps find any higher skyline behind.
      if (sHit < 0.0 && a > slope) sHit = s;
      if (sHit > 0.0 && s > sHit * 2.5) break;
      s *= 1.25;
    }
    float cover = smoothstep(-wid, wid, best - slope);
    if (cover <= 0.0) return vec4(0.0);
    // Four halvings bracket the hit; a straight line between the bracket's ends places it.
    // Without that last step the hit moves in steps, and ripples cut the image into hard bands.
    // A miss shows the skyline itself, faintly.
    float sh = sBest;
    if (sHit > 0.0) {
      float lo = sHit / 1.25, hi = sHit;
      for (int b = 0; b < 4; b++) { float m = 0.5 * (lo + hi); if (landO(P.xz + hd * m, 3) - P.y > slope * m) hi = m; else lo = m; }
      float dl = slope * lo - (landO(P.xz + hd * lo, 3) - P.y), dhv = slope * hi - (landO(P.xz + hd * hi, 3) - P.y);
      sh = mix(lo, hi, clamp(dl / max(dl - dhv, 1e-4), 0.0, 1.0));
    }
    vec2 qxz = P.xz + hd * sh;
    vec3 q = vec3(qxz.x, landO(qxz, 3), qxz.y);
    // The image blurs with distance, and the ripples smear it further.
    float tq = length(q - P);
    vec4 m0, m1;
    landTileLod(q.xz, foot0 + tq / (uScale * 400.0) + tq * wid * 0.5, m0, m1);
    vec3 col;
    vec3 Vq = normalize(P - q);
    if (m0.x < 0.0) col = vec3(0.03, 0.07, 0.025) * mix(vec3(0.02, 0.025, 0.04), sunC() * 0.45 + skyA(1.0), uDay);
    else {
      vec3 N = normalize(vec3(m1.x, sqrt(max(1.0 - dot(m1.xy, m1.xy), 0.0004)), m1.y));
      float vSh = uDay > 0.01 ? sunShadow(q) : 1.0;
      col = litLand(q, m0.rgb * m0.rgb, N, m1.z, m0.a * 0.32, Vq, vSh);
    }
    return vec4(mix(col, hazeCol(-Vq, q), hazeAmt(q)), cover);
  }
  void main() {
    // Inside a tunnel the tube holds the line: no land shows within its walls.
    if (vP.x > uTun.x && vP.x < uTun.y && vP.z > -10.5) discard;
    // Nor within an underground station's hall.
    if (uUnder > 0.5 && abs(vP.x - uStn.x) < ${UGX + 2}.0 && vP.z > ${UGZ}.0) discard;
    // Under a rail bridge a road, a river or a dip passes below: the ground there is dug out.
    if (brIn(vP.x) > 0.0 && vP.z < -8.0 && vP.z > -42.0 && vP.y > brFloor(vP.z) - 0.05) discard;
    vec3 V = normalize(cameraPosition - vP);
    float dist = length(cameraPosition - vP);
    vec3 sg = seg(vP.x);
    // Colour, normal, sky cover and shore distance come from the baked tiles.
    vec4 m0, m1;
    // A steep face seen from above smears its colour down the fall line.
    // There the tiles give only a wide blur; the rock's detail comes from the side below.
    float steepG = smoothstep(0.15, 0.45, 1.0 - normalize(vN).y) * smoothstep(60.0, 160.0, dist);
    landTile(vP.xz, 1.0 + 14.0 * steepG, m0, m1);
    // The colour is stored as its square root, to keep the dark tones fine.
    vec3 alb = m0.rgb * m0.rgb;
    float glowK = m0.a * 0.32, ao = m1.z, wd = m1.w;
    vec3 N = normalize(vec3(m1.x, sqrt(max(1.0 - dot(m1.xy, m1.xy), 0.0004)), m1.y));
    // Cliffs: limestone drawn on the face itself, blended by how it faces x or z.
    float steep = smoothstep(0.35, 0.6, 1.0 - N.y) * smoothstep(60.0, 160.0, dist) * (1.0 - smoothstep(0.4, 0.7, max(alb.r, max(alb.g, alb.b))));
    if (steep > 0.0) {
      vec2 wq = N.xz * N.xz;
      wq /= wq.x + wq.y + 1e-5;
      vec4 rk = wq.x * cliffSide(vec2(vP.z, vP.y)) + wq.y * cliffSide(vec2(vP.x, vP.y));
      // Grass holds on the ledges in the tiles' broad colour.
      alb = mix(alb, mix(rk.rgb, alb * 0.85, rk.a), steep);
    }
    // Far woods: tree crowns seen from the side, where the near trees stand no more.
    // The tiles' glow holds the wood's share: 0.12 for open ground, 0.32 for full wood.
    float woodK = clamp((glowK - 0.12) / 0.2, 0.0, 1.0) * smoothstep(350.0, 650.0, dist) * (1.0 - steep);
    if (woodK > 0.0) {
      vec2 wq = N.xz * N.xz;
      wq /= wq.x + wq.y + 1e-5;
      float cf = wq.x * canopySide(vec2(vP.z, vP.y)) + wq.y * canopySide(vec2(vP.x, vP.y));
      alb *= mix(1.0, cf, woodK);
    }
    // Asphalt beside the line: grain, saw-cut patches and worn wheel paths.
    if (dist < 400.0 && wd > 2.0) {
      float rp = roadD(vP.xz);
      if (rp < 0.7) {
        // The painted road ends 0.5 m out from the map's edge.
        float onR = 1.0 - smoothstep(0.4, 0.6, rp);
        vec2 fwA = fwidth(vP.xz);
        float px = max(fwA.x, fwA.y);
        // Each layer fades before a pixel can span it.
        float gq = 1.0 - smoothstep(0.04, 0.12, px), mq = 1.0 - smoothstep(0.4, 1.2, px);
        float grain = (vnoise(vP.xz * 7.0) - 0.5) * 0.14 * gq + (vnoise(vP.xz * 0.45 + 5.3) - 0.5) * 0.16 * mq;
        // One cell in seven holds a patch: fresh and dark, or old and pale.
        vec2 cs = vec2(9.0, 4.0), ci = floor(vP.xz / cs), cf = fract(vP.xz / cs);
        float hp = hash1(ci + 17.3), patchK = 0.0;
        if (hp < 0.14) {
          vec2 lo = vec2(0.1, 0.15) + 0.25 * vec2(hash1(ci + 3.1), hash1(ci + 7.7));
          vec2 hi = lo + vec2(0.35, 0.4) + 0.2 * vec2(hash1(ci + 9.2), hash1(ci + 1.4));
          vec2 e = min(cf - lo, hi - cf) * cs;
          patchK = smoothstep(-px, px, min(e.x, e.y)) * mq;
        }
        // Wheel paths run 0.9 m and 2.6 m in from each edge.
        float tr = (smoothstep(0.3, 0.0, abs(rp + 0.4)) + smoothstep(0.3, 0.0, abs(rp + 2.1))) * mq;
        float k = (1.0 + grain) * (1.0 - 0.18 * tr) * mix(1.0, hp < 0.07 ? 0.7 : 1.25, patchK);
        alb = mix(alb, alb * k, onR);
      }
    }
    // Terrain shadow: a short march toward the sun at each pixel.
    float vSh = 1.0;
    if (uDay > 0.01 && dist > 60.0) vSh = sunShadow(vP);
    // Grey ground is road, paving or roof: smooth, so it shines when wet.
    float mxA = max(alb.r, max(alb.g, alb.b)), satA = (mxA - min(alb.r, min(alb.g, alb.b))) / max(mxA, 1e-4);
    // Wet soil and grass darken.
    alb *= 1.0 - 0.22 * uWet;
    vec3 c = litLand(vP, alb, N, ao, glowK, V, vSh);
    if (uWet > 0.0) {
      float smoothG = mix(0.55, 0.1, smoothstep(0.15, 0.45, satA));
      // Mapped roads beside the line shine most.
      smoothG = max(smoothG, (1.0 - smoothstep(0.3, 1.2, roadD(vP.xz))) * 0.8);
      // Puddles stand in the hollows of flat ground near the line: few in grass, more on roads and bare earth.
      // Their pattern fades before a pixel can span it.
      float pq = 1.0 - smoothstep(0.3, 0.8, length(fwidth(vP.xz * 0.3)));
      float pt = mix(0.82, 0.7, smoothG);
      float pud = smoothstep(0.99, 0.998, N.y) * smoothstep(pt, pt + 0.04, vnoise(vP.xz * 0.3) * 0.7 + vnoise(vP.xz * 1.1 + 3.1) * 0.3) * pq;
      pud *= smoothstep(0.4, 0.9, uWet) * smoothstep(8.0, 20.0, -vP.z) * step(2.0, wd);
      vec3 Nr = normalize(mix(N, vec3(0.0, 1.0, 0.0), pud));
      vec3 Rw = reflect(-V, Nr);
      Rw.y = abs(Rw.y);
      float Fw = 0.02 + 0.98 * pow(1.0 - max(dot(Nr, V), 0.0), 5.0);
      // Rough ground spreads its sheen thin; a puddle is a mirror over dark water.
      vec3 sk = skyCol(Rw);
      c += sk * Fw * smoothG * 0.6 * uWet * (1.0 - pud);
      c = mix(c, c * 0.35 + sk * (0.1 + 0.9 * Fw), pud * 0.85);
    }
    // Water: rippled on the river, calm on the lakes.
    // Lakes are flat; the coarse lake mask must not paint water up a cliff.
    float water = smoothstep(2.0, -2.0, wd) * smoothstep(0.985, 0.997, normalize(vN).y);
    if (water > 0.0) {
      // The shared water (shared/water.js): swell, chop and wave sets; a wave too fine
      // for a pixel moves into sig2, so far water becomes a smooth glitter path.
      float foot = max(max(fwidth(vP.x), fwidth(vP.z)), 0.001), sig2;
      // A calm hour lowers the chop most; the long swell stays a little.
      vec2 slopeW = wtWaves(vP.xz, uTime, foot, 0.012 * (1.0 - 0.5 * uCalm), 0.16 * (1.0 - 0.75 * uCalm), 0.4, sig2);
      // Rain rings, as hard as it falls.
      slopeW += wtRings(vP.xz, uTime, foot, uRain, 0.6, sig2);
      vec3 Nw = wtNormal(slopeW);
      vec3 R = reflect(-V, Nw);
      R.y = abs(R.y);
      float F = wtFresnel(-V, Nw);
      vec3 refl = skyCol(R);
      // The land in the mirror uses a calmer normal, so far slopes do not break into blobs.
      vec3 Rm = reflect(-V, normalize(vec3(-slopeW.x * 0.3, 1.0, -slopeW.y * 0.3)));
      Rm.y = max(Rm.y, 0.005);
      // The mirrored skyline softens with the roughness no pixel resolves.
      vec4 ml = mirrorLand(vP, Rm, 0.003 + sqrt(sig2) * 0.12, foot);
      refl = mix(refl, ml.rgb, ml.a);
      // Lake Zurich is blue-green; the Walensee is emerald; shallows near the shore run lighter.
      float shallow = smoothstep(-25.0, -2.0, wd);
      vec3 deep = mix(vec3(0.006, 0.035, 0.05), vec3(0.004, 0.055, 0.045), sg.z);
      vec3 body = mix(deep, deep * 1.8 + vec3(0.01, 0.02, 0.012), shallow);
      vec3 wc = mix(vec3(0.0, 0.003, 0.005), body, uDay) * (1.0 - F) + refl * max(F, 0.08);
      // The sun lays a glittering path; each facet that tilts to it flashes.
      if (uDay > 0.01) wc += sunC() * wtGlint(R, uSun, sig2, 0.02) * F * 40.0 * uDay * (1.0 - 0.8 * uRain);
      // A thin pale lap line where the water meets the shore.
      // It is about a metre wide, so it fades once a pixel covers more ground than that.
      // Past the near band the coarse lake map would smear it into a wide bright seam.
      float lapK = clamp(1.2 / foot, 0.0, 1.0) * (1.0 - smoothstep(600.0, 760.0, abs(vP.z)));
      wc = mix(wc, mix(vec3(0.02), vec3(0.35, 0.38, 0.36), uDay), smoothstep(-1.2, -0.2, wd) * smoothstep(0.6, -0.2, wd) * 0.5 * lapK);
      // The moon on the water: a slim path; the town lights lay their own streak quads.
      // Its length comes from the calm surface, so it holds steady;
      // its sideways wobble comes from the rippled one, so near water shatters it.
      if (uDay < 0.99) {
        vec3 right = normalize(cross(V, vec3(0.0, 1.0, 0.0)));
        vec3 R0 = reflect(-V, vec3(0.0, 1.0, 0.0));
        float near = 1.0 - smoothstep(200.0, 1500.0, dist);
        vec3 Rw = normalize(mix(R0, R, 0.35 + 0.65 * near));
        // The moon's path: narrow far out, wider and fainter toward the eye.
        float mx = dot(Rw - uMoon, right), my = (R0 - uMoon).y, mw = 0.012 + 0.05 * max(my, 0.0);
        vec3 cols = vec3(0.7, 0.75, 0.85) * exp(-mx * mx / (mw * mw) - pow(max(my, 0.0) / 0.3, 2.0) - pow(min(my, 0.0) / 0.03, 2.0)) * 0.3 * (0.012 / mw + 0.2);
        wc += cols * (1.0 - uDay);
      }
      c = mix(c, wc, water);
    }
    gl_FragColor = vec4(mix(c, hazeCol(-V, vP), hazeAmt(vP)), 1.0);
  }`,
}));
land.frustumCulled = false;
out.add(land);
