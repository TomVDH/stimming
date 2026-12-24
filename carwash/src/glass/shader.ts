// Load order: state runs first.
import '../state.ts';
import { CONSTS, NOISE } from '../place.ts';

// The windscreen's state, mapped on the glass itself in metres. Two maps, stepped each frame.
// Map 0: foam depth, sheet water, bead wetness, foam dye.
// Map 1: the foam's own offset (x, y), the soap film it leaves, a smear from cloth and blades.
export const SIM_FS = `#version 300 es
precision highp float;
uniform sampler2D tS0, tS1;
uniform vec2 uSimRes;
uniform float uDt, uTime, uInit;
// Lines swept since the last step, as gh up the rake: soak and foam, then rinse and spot.
uniform vec4 uC1, uC2;
// The dryer's air line: the last and the present gh, the air.
uniform vec4 uKnife;
// The top brush on the glass: lowest and highest gh, the press, the cloth's speed down the rake.
uniform vec4 uBrush;
// Mitter strips on the glass: lowest and highest gh, on, the strips' sway.
uniform vec4 uMit;
// The blades: driver's last and present angle, then the passenger's.
uniform vec4 uWip;
// Spray reaching the glass: soak mist, rinse jets, wax mist, brush splash.
uniform vec4 uMist;
// Strange: a hand on the glass (x, y, press); a knock (x, y, strength); foam's gravity.
uniform vec4 uHand, uTap;
uniform float uGrav;
layout(location = 0) out vec4 o0;
layout(location = 1) out vec4 o1;
${CONSTS}
${NOISE}
// A hand pressed flat on the glass, as a distance in metres: palm, four fingers, a thumb.
float segD(vec2 p, vec2 a, vec2 b) { vec2 pa = p - a, ba = b - a; return length(pa - ba * clamp(dot(pa, ba) / dot(ba, ba), 0.0, 1.0)); }
float handD(vec2 p) {
  float d = length(max(abs(p - vec2(0.0, -0.02)) - vec2(0.036, 0.04), 0.0)) - 0.013;
  for (int i = 0; i < 4; i++) {
    float fi = float(i) - 1.5;
    vec2 a = vec2(fi * 0.021, 0.03);
    d = min(d, segD(p, a, a + vec2(fi * 0.012, 0.056 + 0.012 * (1.0 - abs(fi) * 0.5))) - 0.0085);
  }
  return min(d, segD(p, vec2(-0.042, -0.02), vec2(-0.078, 0.024)) - 0.0105);
}
// True when x lies between a and b.
bool between(float x, float a, float b) { return x >= min(a, b) - 0.002 && x <= max(a, b) + 0.002; }
vec2 toMap(vec2 g) { return (g - GM.xy) / GM.zw; }
void main() {
  vec2 su = gl_FragCoord.xy / uSimRes;
  vec2 g = GM.xy + su * GM.zw;
  // A new run starts on a dry night glass with a few old beads.
  if (uInit > 0.5) {
    o0 = vec4(0.0, 0.0, smoothstep(0.55, 0.85, cwFbm(g * 9.0 + 4.0)) * 0.35, 0.0);
    o1 = vec4(0.0);
    return;
  }
  vec4 c0 = texture(tS0, su), c1 = texture(tS1, su);
  // Water runs fastest in lanes, so a sheet breaks into rivulets.
  float lane = cwN(vec2(g.x * 26.0, g.y * 1.5 - uTime * 0.2));
  float fn = cwN(vec2(g.x * 18.0, g.y * 5.0 - uTime * 0.04));
  // Speeds down the rake in metres a second: a thick coat slips; a thin film clings.
  float vf = -(0.004 + 0.022 * clamp(c0.r, 0.0, 1.6) * (0.3 + 1.2 * fn)) - 0.05 * min(c0.g, 1.0);
  // Strange: for a moment the foam may slide up the glass.
  vf *= uGrav;
  float vs = -(0.08 + 0.6 * c0.g) * (0.4 + 1.2 * lane);
  // A heavy rinse carries the foam down with it.
  vf -= 0.5 * max(c0.g - 0.9, 0.0);
  // Brush cloth drags everything down the glass in its band.
  // Cloth tips end unevenly, so the band has ragged edges.
  float by = g.y + 0.09 * (cwN(vec2(g.x * 17.0, uTime * 0.9)) - 0.5) + 0.03 * (cwN(vec2(g.x * 61.0, uTime * 2.1)) - 0.5);
  float inBrush = uBrush.z * smoothstep(uBrush.x - 0.03, uBrush.x + 0.03, by) * smoothstep(uBrush.y + 0.03, uBrush.y - 0.03, by);
  vf -= inBrush * uBrush.w;
  vs -= inBrush * uBrush.w;
  // Mitter strips lie in lanes and drag up the glass as the car moves on.
  float strips = 0.0;
  if (uMit.z > 0.5 && g.y > uMit.x - 0.03 && g.y < uMit.y + 0.03) {
    // Each strip sways and snakes on its own, so no lane is ruler straight.
    float sid = floor((g.x + uMit.w) / 0.15);
    float wob = 0.05 * (cwN(vec2(sid * 3.1, uTime * 0.8)) - 0.5) + 0.018 * sin(g.y * 11.0 + sid * 5.0 + uTime * 2.6);
    float lf = fract((g.x + uMit.w + wob) / 0.15);
    strips = smoothstep(0.0, 0.08, lf) * smoothstep(0.78, 0.7, lf) * smoothstep(uMit.x - 0.03, uMit.x + 0.01, g.y) * smoothstep(uMit.y + 0.03, uMit.y - 0.01, g.y);
    vf += strips * 0.22;
  }
  // The dryer's air: water ahead of its line runs up the rake and piles in a ridge.
  float air = 0.0;
  if (uKnife.z > 0.0) {
    float dk = g.y - uKnife.y;
    air = uKnife.z * smoothstep(-0.05, 0.0, dk) * smoothstep(0.16, 0.02, dk);
    vs += air * 1.9;
    vf += air * 1.2;
  }
  // The cowl holds a pool; a parked blade dams the water above it.
  float dam = 0.0;
  for (int b = 0; b < 2; b++) {
    vec2 piv = b == 0 ? PIV1 : PIV2, bl = b == 0 ? BL1 : BL2;
    float a = b == 0 ? uWip.y : uWip.w;
    vec2 dir = vec2(cos(a), sin(a));
    if (abs(dir.x) < 0.5) continue;
    float r = (g.x - piv.x) / dir.x;
    if (r < bl.x || r > bl.y) continue;
    float above = g.y - (piv.y + dir.y * r) - 0.01;
    dam = max(dam, smoothstep(0.022, 0.0, above) * step(-0.006, above));
  }
  float hold = max(dam, smoothstep(0.02, 0.004, g.y));
  vs *= 1.0 - hold;
  vf *= 1.0 - hold;
  // Semi-Lagrangian steps: each texel takes what was upstream.
  vec2 fromF = su - vec2(0.0, vf * uDt / GM.w), fromS = su - vec2(0.0, vs * uDt / GM.w);
  // Neighbouring runs feed the same low channels below the Soak jets.
  if (uC1.y >= 0.0 && uC1.z < 0.0 && c0.g > 0.01) {
    float channel = g.x * 54.0 + 2.4 * fn + g.y * 3.5;
    fromS.x -= sin(channel) * vs * uDt * 0.26 / GM.z;
  }
  vec4 aF = texture(tS0, fromF), aF1 = texture(tS1, fromF), aS = texture(tS0, fromS);
  // Nothing comes down from past the top of the map.
  float foam = aF.r * step(fromF.y, 1.0), hue = aF.a;
  vec2 off = aF1.rg - vec2(0.0, vf * uDt);
  float sheet = aS.g * step(fromS.y, 1.0);
  float beads = c0.b, film = c1.b, smear = c1.a;
  // Bubbles pop slowly; a sheet thins as it drains; pools and dams drain slowly into the cowl.
  foam *= exp(-uDt / 32.0);
  sheet *= exp(-uDt / (1.1 + 1.6 * smoothstep(0.0, 0.5, g.y)));
  sheet = mix(sheet, max(sheet, c0.g * exp(-uDt / 3.0)), hold);
  smear *= exp(-uDt / 2.5);
  // A draining sheet leaves beads behind it.
  beads = max(beads, min(1.0, sheet * 1.3));

  float n1 = cwN(g * 40.0 + uTime * 0.7);
  // Three nozzles per metre throw overlapping fans up the rake.
  if (uC1.y >= 0.0 && uC1.x < 2.0) {
    float x = g.x * 3.0;
    float pulse = cwN(vec2(floor(x), uTime * 12.0));
    float spread = abs(fract(x + 0.12 * (fn - 0.5)) - 0.5);
    float jet = 1.0 - smoothstep(0.04, 0.45, spread);
    float front = min(uC1.y, GLEN) + jet * (0.035 + 0.09 * pulse);
    float edge = g.y - front - 0.042 * (n1 - 0.5);
    float hit = (1.0 - smoothstep(-0.018, 0.016, edge))
      * smoothstep(max(uC1.x, 0.0) - 0.08, max(uC1.x, 0.0), g.y + 0.025);
    float pressure = 0.19 + jet * (0.54 + pulse * 0.65) + lane * 0.39;
    sheet = max(sheet, hit * pressure * (0.55 + n1));
    beads = max(beads, hit + smoothstep(0.73, 0.91, n1) * (1.0 - smoothstep(0.0, 0.16, edge)));
  }
  beads = max(beads, uMist.x * smoothstep(0.55, 0.8, cwN(g * 90.0 + uTime * 3.0)));
  // Foam: the fall's clumps slap onto the glass, each when the line crosses its middle.
  // Only while the line is on the glass: a wiper's stroke stays clear after.
  if (max(uC1.z, uC1.w) > -0.5 && min(uC1.z, uC1.w) < 2.5) {
    // A fresh clump spreads: thick foam pushes into thinner foam round it.
    vec2 tx = 1.0 / uSimRes;
    vec4 nE = texture(tS0, su + vec2(tx.x, 0.0)), nW = texture(tS0, su - vec2(tx.x, 0.0));
    vec4 nN = texture(tS0, su + vec2(0.0, tx.y)), nS = texture(tS0, su - vec2(0.0, tx.y));
    vec4 nb = nE.r > nW.r ? nE : nW;
    nb = nN.r > nb.r ? nN : nb;
    nb = nS.r > nb.r ? nS : nb;
    // Each texel out loses some height, so a clump thins to a lacy rim.
    float spread = (nb.r - 0.07 - 0.14 * fn) * smoothstep(0.18, 0.6, nb.r);
    if (spread > foam) { if (foam < 0.05) hue = nb.a; foam = spread; }
    float f = 0.0;
    vec2 sp = g * 13.0, si = floor(sp);
    for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) {
      vec2 c = si + vec2(x, y);
      vec3 h = vec3(cwH(c), cwH(c + 7.3), cwH(c + 13.1));
      if (!between((c.y + h.y) / 13.0, uC1.z, uC1.w + 0.04)) continue;
      // Clumps come in all sizes: many small, a few big.
      float r = 0.36 + 0.8 * h.z * h.z;
      // A torn rim, a little long down the rake, lacy at its edge.
      float d = length((c + h.xy - sp) * vec2(1.0, 0.8)) / r + (cwFbm(g * 28.0 + c * 1.7) - 0.5) * 0.9;
      float lace = smoothstep(0.55, 1.0, d) * smoothstep(0.45, 0.7, cwN(g * 150.0 + c));
      f = max(f, smoothstep(1.0, 0.8, d) * (0.9 + 0.6 * h.z) * (1.0 - 0.75 * lace));
    }
    // Flecks thrown out round the slaps, laid along the line itself.
    if (between(g.y, uC1.z, uC1.w + 0.04)) f = max(f, smoothstep(0.8, 0.9, cwN(g * 110.0 + 5.0)) * 0.6);
    f *= 0.85 + 0.65 * cwFbm(g * vec2(12.0, 18.0) + 11.0);
    if (f > foam) {
      // Three streams lay three bands across the glass; they marble where they meet.
      float xw = g.x + 0.14 * (cwFbm(g * vec2(5.0, 9.0) + 2.0) - 0.5) + 0.04 * sin(g.y * 24.0 + cwN(g * 7.0) * 6.0);
      hue = clamp(0.5 + (xw + 0.17) * 1.2, 0.0, 1.0);
      off = vec2(0.0);
      foam = f;
    }
  }
  // Rinse: the jets flood the glass; only a heavy flow strips the foam.
  if (between(g.y, uC2.x, uC2.y + 0.03)) { sheet = max(sheet, 1.25 + 0.4 * n1); beads = 1.0; }
  float jets = uMist.y * smoothstep(0.55, 0.85, cwN(g * 22.0 + vec2(uTime * 1.7, -uTime * 2.3)));
  sheet = max(sheet, jets * 1.3);
  // Foam goes where the water hits it, not everywhere at once.
  foam *= exp(-uDt * (9.0 * max(sheet - 0.9, 0.0) + 0.3 * uMist.y));
  // Spot rinse: a last soft curtain.
  // Where wax foam lies the curtain runs heavy, so it carries the foam off.
  if (between(g.y, uC2.z, uC2.w + 0.03)) { sheet = max(sheet, 0.7 + 0.2 * n1 + 0.7 * smoothstep(0.03, 0.15, foam)); beads = 1.0; }
  // Wax mist beads the glass and leaves a faint haze.
  beads = max(beads, uMist.z * smoothstep(0.4, 0.75, cwN(g * 130.0 + uTime * 2.0)));
  film = min(1.0, film + uMist.z * uDt * 0.4);
  // Wax foam: three streams lay thin coloured lather in bands across the glass.
  if (uMist.z > 0.01) {
    float wf = uMist.z * (0.3 + 0.5 * cwFbm(g * vec2(9.0, 4.0) + vec2(0.0, uTime * 0.25))) * smoothstep(0.3, 0.6, cwN(g * vec2(6.0, 2.2) + vec2(1.7, uTime * 0.4)));
    if (wf > foam) {
      float xw = g.x + 0.14 * (cwFbm(g * vec2(5.0, 9.0) + 4.0) - 0.5) + 0.04 * sin(g.y * 24.0 + cwN(g * 7.0) * 6.0);
      // A dye above 1 is wax: pink, yellow, blue.
      hue = 1.1 + 0.9 * clamp(0.5 + (xw + 0.17) * 1.2, 0.0, 1.0);
      off = vec2(0.0);
      foam = wf;
    }
  }
  beads = max(beads, uMist.w * 0.8);

  // Brush cloth: presses the foam thin and leaves wet streaks along its travel.
  if (inBrush > 0.0) {
    float streak = smoothstep(0.35, 0.75, cwN(vec2(g.x * 70.0, g.y * 3.0 + uTime * 2.0)));
    foam *= exp(-uDt * 1.8 * inBrush);
    sheet = max(sheet, 0.5 * inBrush * (0.6 + 0.6 * streak));
    beads = max(beads, inBrush);
    smear = max(smear, inBrush * (0.4 + 0.6 * streak));
  }
  // Mitter strips wipe lanes through the foam.
  foam *= exp(-uDt * 1.6 * strips);
  sheet = max(sheet, 0.35 * strips);
  smear = max(smear, strips * 0.7);

  // The air line strips the glass behind it and feeds the ridge ahead.
  if (uKnife.z > 0.0) {
    float behind = uKnife.z * smoothstep(0.0, -0.05, g.y - uKnife.y);
    // Beads keep their hold near the glass edges.
    float edge = smoothstep(0.42, 0.66, abs(g.x));
    beads = mix(beads, 0.08 + 0.4 * edge, behind * clamp(uDt * 9.0, 0.0, 1.0));
    sheet *= exp(-uDt * 9.0 * behind);
    foam *= exp(-uDt * 12.0 * (behind + air));
    sheet += air * beads * uDt * 4.0;
    beads *= 1.0 - air * clamp(uDt * 5.0, 0.0, 1.0);
  }

  // The blades: whatever they sweep rides ahead of them as a bow wave.
  for (int b = 0; b < 2; b++) {
    vec2 piv = b == 0 ? PIV1 : PIV2, bl = b == 0 ? BL1 : BL2;
    float a0 = b == 0 ? uWip.x : uWip.z, a1 = b == 0 ? uWip.y : uWip.w;
    vec2 p = g - piv;
    float r = length(p), da = a1 - a0;
    if (r < bl.x - 0.01 || r > bl.y + 0.02 || abs(da) < 1e-4) continue;
    float ang = atan(p.y, p.x);
    if (between(ang, a0, a1)) {
      // The rubber leaves a thin wet film and a trace of soap.
      foam *= 0.03; sheet = 0.22; beads = 0.02; smear = 1.0; film = max(film, 0.35);
    } else {
      float ahead = (ang - a1) * sign(da);
      if (ahead > 0.0 && ahead < 0.09) {
        vec4 sw = texture(tS0, toMap(piv + r * vec2(cos(0.5 * (a0 + a1)), sin(0.5 * (a0 + a1)))));
        float k = min(1.0, abs(da) / 0.09) * smoothstep(0.09, 0.0, ahead);
        foam += sw.r * k * 1.25;
        sheet += sw.g * k * 0.8;
        if (sw.r * k > 0.02) hue = mix(hue, sw.a, 0.5);
      }
    }
  }
  // Strange: a hand presses the foam away from outside, and drags it as it slides.
  if (uHand.z > 0.0) {
    float m = smoothstep(0.004, -0.003, handD((g - uHand.xy) / 0.85) * 0.85) * uHand.z;
    foam *= 1.0 - m * min(1.0, uDt * 14.0);
    smear = max(smear, m * 0.8);
    sheet = max(sheet, m * 0.15);
  }
  // A knock from outside shakes the beads off in a ring.
  if (uTap.z > 0.0) {
    float r = length(g - uTap.xy), ring = exp(-pow((r - 0.02 - 0.05 * (1.0 - uTap.z)) / 0.012, 2.0)) * uTap.z;
    beads *= 1.0 - 0.7 * ring;
    sheet = max(sheet, ring * 0.35);
  }
  // Foam that moves on leaves a soapy film; a heavy rinse washes the film off.
  film = clamp(film + max(c0.r - foam, 0.0) * 0.6, 0.0, 1.0) * exp(-uDt * 2.0 * max(sheet - 0.8, 0.0));
  o0 = vec4(min(foam, 2.5), min(sheet, 2.0), clamp(beads, 0.0, 1.0), hue);
  o1 = vec4(off, film, smear);
}`;
