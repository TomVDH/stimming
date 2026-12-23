import * as THREE from 'three';
import { linFit } from '../../../shared/stim.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { gridGeometry, INLET, isleAt, landAt, landGeometry, smooth } from './land.ts';
import { AMBER, COOLW, dot, FIRE, fires, FN, heightTexture, landMat, PARTY, WARM } from './festival.ts';
import { cityDim, LIGHT, rnd, SCENES } from '../util.ts';
import { type PlaceData, type Vec } from '../types.ts';
import { game } from '../state.ts';
import { bargeMat, CU, dotMat, FU, HEAD, LU, noise, U } from '../main.ts';
import { LN } from '../fx/lights.ts';
export const places: Record<string, PlaceData> = {};

// Needs place === p: the land height reads the current place.
export function buildPlace(p: string): PlaceData {
  const group = new THREE.Group();
  game.dots = { pos: [], col: [], k: [], str: [] };
  game.hiDots = { pos: [], col: [], k: [], str: [] };
  game.darkParts = [];
  const fl: Vec[] = [];
  if (p === 'bay') for (const [cx, n] of [[-700, 4], [-330, 2], [90, 3], [520, 4], [880, 2], [-1050, 1]]) {
    for (let i = 0; i < n && fl.length < FN; i++) fl.push(landAt(cx + (rnd() - 0.5) * 140, 18 + rnd() * 50, 1));
  }
  // The island has one fire by the cabin; the city has none.
  if (p === 'island') fl.push(isleAt(1.75, 0.82, 1));
  if (p === 'bay') {
    // String lights sag between poles near the fires.
    for (let s = 0; s < 7; s++) {
      const x0 = (rnd() - 0.5) * 2200, len = 60 + rnd() * 120, b0 = 10 + rnd() * 60, n = Math.round(len / 5), party = rnd() < 0.45;
      for (let i = 0; i <= n; i++) {
        const t = i / n, x = x0 + len * t, sag = 2.2 * 4 * t * (1 - t);
        dot(landAt(x, b0 + 8 * Math.sin(t * 3 + s), 5 - sag), party ? PARTY[i % 5] : WARM, 0.45, 2.0, party ? 0.2 : 0.05, s);
      }
    }
    // Lanterns, torches and phones scattered over the beach.
    for (let i = 0; i < 240; i++) {
      const r = rnd(), col = r < 0.45 ? AMBER : r < 0.75 ? WARM : r < 0.9 ? COOLW : PARTY[i % 5];
      dot(landAt((rnd() - 0.5) * 2600, 4 + rnd() * 200, 1 + rnd() * 1.5), col, 0.4 + rnd() * 0.8, 1.6 + rnd() * 1.2, rnd() < 0.3 ? 0.6 : 0.08);
    }
    // A few homes and a winding path of lamps up the hill.
    for (let i = 0; i < 105; i++) dot(landAt((rnd() - 0.5) * 3600, 160 + rnd() * 700, 2), rnd() < 0.7 ? AMBER : WARM, 0.25 + rnd() * 0.4, 1.6, 0.02);
    // Boats at anchor on the bay, each a small cluster of lamps.
    for (let i = 0; i < 11; i++) {
      const z = -350 - rnd() * 1050, x = (rnd() - 0.5) * 1.1 * -z, n = 2 + Math.floor(rnd() * 4);
      for (let j = 0; j < n; j++) dot(new THREE.Vector3(x + (rnd() - 0.5) * 8, 1 + rnd() * (j ? 3 : 7), z + (rnd() - 0.5) * 4), j ? AMBER : WARM, 0.6 + rnd() * 0.5, 2.2, 0.03);
    }
    // Paper lanterns afloat on the water, in loose drifts.
    for (let i = 0; i < 85; i++) {
      const z = -250 - Math.pow(rnd(), 0.7) * 1150, x = (rnd() - 0.5) * 1.05 * -z;
      dot(new THREE.Vector3(x, 0.4, z), rnd() < 0.85 ? AMBER : PARTY[i % 5], 0.35 + rnd() * 0.35, 1.8, 0.25);
    }
  }
  if (p === 'island') {
    // A cabin window and a lamp by its door, a beacon on the point, and nothing else.
    dot(isleAt(1.8, 0.7, 3), AMBER, 0.9, 2.4, 0.03); dot(isleAt(1.83, 0.7, 2.6), AMBER, 0.7, 2.0, 0.03);
    dot(isleAt(1.7, 0.78, 2.2), WARM, 0.8, 2.2, 0.05);
    dot(isleAt(0.35, 0.93, 10.5), COOLW, 1.6, 3.2, 0.9);
  }
  if (p === 'city') {
    // The seawall's lamps round English Bay, and the avenue behind the beach.
    for (let x = -2600; x <= 1800; x += 18) dot(landAt(x + (rnd() - 0.5) * 5, 6, 5), rnd() < 0.7 ? WARM : AMBER, 0.5, 1.7, 0.02);
    for (let x = -650; x <= 900; x += 26) dot(landAt(x, 48 + (rnd() - 0.5) * 6, 7), AMBER, 0.45, 1.6, 0.02);
    // The North Shore: a road along the water, then homes that thin out up the slope.
    const nsAt = (x: number, u: number, y: number) => landAt(x, INLET[1] + u, y);
    for (let x = -6200; x <= 6200; x += 26) dot(nsAt(x + (rnd() - 0.5) * 8, 40 + 20 * noise(x * 0.001, 2.2), 6), AMBER, 0.42, 1.5, 0.02);
    for (let i = 0, n = 0; i < 12000 && n < 2600; i++) {
      const x = (rnd() - 0.5) * 11000, u = 70 + Math.pow(rnd(), 1.4) * 1900, p = nsAt(x, u, 3);
      if (p.y > 620 || rnd() < p.y / 900) continue;
      const r = rnd();
      dot(p, r < 0.55 ? AMBER : r < 0.85 ? WARM : COOLW, 0.35 + rnd() * 0.4, 1.5 + rnd() * 0.7, 0.02);
      n++;
    }
    // Ski runs light the faces of three mountains: strings of white lamps down from each top.
    // Each lit area is a few short runs, read from afar as a soft white patch.
    for (const [px, pb, runs, len] of [[900, 6300, 3, 260], [3600, 7100, 2, 230], [-4200, 6900, 2, 220]]) {
      for (let r = 0; r < runs; r++) {
        const x0 = px + (r - (runs - 1) / 2) * 110, bend = (rnd() - 0.5) * 120;
        for (let t = 0, k = 0; t <= 1; t += 10 / len, k++) {
          const x = x0 + bend * Math.sin(t * 2.6), bb = pb - 160 - len * t;
          dot(landAt(x, bb, 4), COOLW, 0.2, 1.3, 0.03, -1, game.hiDots);
          if (k % 3 === 0) dot(landAt(x, bb, 2), COOLW, 0.035, 10, 0, -1, game.hiDots);
        }
      }
      // The lodge at the top.
      for (let k = 0; k < 10; k++) dot(landAt(px + (rnd() - 0.5) * 70, pb - 100 - rnd() * 60, 3 + rnd() * 6), rnd() < 0.6 ? WARM : AMBER, 0.45, 1.7, 0.02, -1, game.hiDots);
    }
    // Freighters at anchor in the bay: lamps along the deck, a lit bridge aft.
    const SHIPS = [[-430, -1180, 0.15], [530, -1290, -0.1], [-760, -1430, 0.05]];
    for (const [x, z, a] of SHIPS) {
      const c = Math.cos(a), sn = Math.sin(a), at = (u: number, y: number, v = 0) => new THREE.Vector3(x + u * c - v * sn, y, z + u * sn + v * c);
      // Deck lamps along the hatches, then lit cabins in rows down the house side.
      for (let u = -74; u <= 44; u += 12) dot(at(u, 13.5, 8), WARM, 0.5, 1.7, 0.02);
      for (let row = 0; row < 4; row++) for (let u = 51.5; u <= 64.5; u += 2.6) if (rnd() < 0.55) dot(at(u, 12.8 + row * 2.8, 12.3), rnd() < 0.7 ? COOLW : WARM, 0.45, 1.5, 0.03);
      // The bridge glass faces the bow; the masthead lights sit fore and aft.
      for (let v = -9; v <= 9; v += 2.25) dot(at(50.8, 25.6, v), COOLW, 0.35, 1.4, 0.03);
      dot(at(-80, 23.2), COOLW, 0.9, 2.2, 0.02); dot(at(58, 34.6), COOLW, 0.9, 2.2, 0.02);
    }
  }
  if (p === 'city') {
    /* The skyline: slim glass towers, densest and tallest in the core. */
    const parts: THREE.BufferGeometry[] = [], dark = game.darkParts;
    let id = 0;
    const RED_A = linFit(0.6, 0.22, 25), NECK = linFit(0.9, 0.07, 160);
    // Each box carries its id, kind (0 homes, 1 offices) and top.
    const tower = (g: THREE.BufferGeometry, kind: number, top: number) => {
      const n = g.attributes.position.count;
      g.setAttribute('aK', new THREE.Float32BufferAttribute(Array.from({ length: n }, () => [id, kind, top]).flat(), 3));
      parts.push(g); id++;
    };
    const box = (w: number, h: number, d: number, base: Vec, kind: number, shape?: (x: number, t: number) => number) => {
      const g = new THREE.BoxGeometry(w, h, d, 1, shape ? 10 : 1, 1);
      if (shape) { const P = g.attributes.position; for (let i = 0; i < P.count; i++) P.setX(i, shape(P.getX(i), (P.getY(i) + h / 2) / h)); g.computeVertexNormals(); }
      g.translate(base.x, base.y + h / 2, base.z);
      tower(g, kind, base.y + h);
      if (h > 140) dot(new THREE.Vector3(base.x, base.y + h + 2, base.z), RED_A, 1.2, 2.6, 0.9);
    };
    // Landmarks, loosely placed: the tallest tower, a round-topped lookout, a twisting tower by the bridge.
    const SPECIAL = [[560, 1000], [980, 1350], [860, 240]];
    box(30, 201, 26, landAt(560, 1000), 1);
    {
      const base = landAt(980, 1350);
      box(22, 140, 22, base, 1);
      const disc = new THREE.CylinderGeometry(24, 20, 11, 28).translate(base.x, base.y + 146, base.z);
      tower(disc, 1, base.y + 151.5);
      for (let k = 0; k < 18; k++) { const a = (k / 18) * Math.PI * 2; dot(new THREE.Vector3(base.x + Math.cos(a) * 24.5, base.y + 146, base.z + Math.sin(a) * 24.5), WARM, 0.8, 2.0, 0.03); }
    }
    // The base is narrow and the tower flares out as it climbs.
    box(44, 150, 30, landAt(860, 240), 0, (x, t) => x * (0.32 + 0.68 * t) - (1 - t) * 12);
    // Uneven cuts split the ground into blocks, so no rows form.
    const blocks: number[][] = [];
    const split = (x0: number, x1: number, b0: number, b1: number) => {
      const w = x1 - x0, d = b1 - b0;
      if (Math.max(w, d) < 80 || (Math.max(w, d) < 118 && rnd() < 0.45)) { blocks.push([x0, x1, b0, b1]); return; }
      const cut = 0.32 + rnd() * 0.36;
      if (w > d) { const m = x0 + w * cut; split(x0, m, b0, b1); split(m, x1, b0, b1); }
      else { const m = b0 + d * cut; split(x0, x1, b0, m); split(x0, x1, m, b1); }
    };
    split(-710, 1680, 70, 1460);
    // Three open squares: x, depth, radius.
    const PARKS = [[-260, 430, 70], [430, 760, 85], [1190, 600, 70]];
    const open = (x: number, bb: number, list: number[][], r?: number) => list.some(([sx, sb, sr]) => Math.hypot(sx - x, sb - bb) < (r ?? sr));
    // One building on a lot: a slab, a point tower or a plain block.
    const raise = (x: number, bb: number, lotW: number, lotD: number, h: number, kind: number) => {
      const fitW = lotW - 6, fitD = lotD - 6, form = rnd();
      let w = kind ? 28 + rnd() * 16 : 20 + rnd() * 11, d = kind ? 24 + rnd() * 14 : 19 + rnd() * 11;
      if (form < 0.13) {
        const long = 46 + rnd() * 18, thin = 14 + rnd() * 4;
        if (fitW > fitD) { w = long; d = thin; } else { w = thin; d = long; }
        h *= 0.72;
      } else if (form < 0.3) { w = d = 16 + rnd() * 5; h *= 1.1; }
      w = Math.min(w, fitW); d = Math.min(d, fitD);
      const at = landAt(x, bb);
      const up = (bw: number, bh: number, bd: number, y: number, dx = 0, dz = 0) => box(bw, bh, bd, new THREE.Vector3(at.x + dx, at.y + y, at.z + dz), kind);
      let y = 0;
      // A wide low podium carries the tower, set to one side.
      if (h > 45 && rnd() < 0.2) {
        const pw = Math.min(w + 12 + rnd() * 16, fitW), pd = Math.min(d + 10 + rnd() * 14, fitD), ph = 9 + rnd() * 9;
        const dx = (rnd() - 0.5) * (pw - w), dz = (rnd() - 0.5) * (pd - d);
        up(pw, ph, pd, 0);
        at.x += dx; at.z += dz; y = ph; h -= ph;
      }
      // Setbacks: each upper tier is narrower than the one below.
      const tiers = h > 65 && rnd() < 0.24 ? (rnd() < 0.3 ? 3 : 2) : 1;
      let dx = 0, dz = 0;
      for (let t = 0; t < tiers; t++) {
        const th = t === tiers - 1 ? h : h * (0.55 + rnd() * 0.2);
        up(w, th, d, y, dx, dz);
        y += th; h -= th;
        const nw = w * (0.66 + rnd() * 0.18), nd = d * (0.66 + rnd() * 0.18);
        dx += (rnd() - 0.5) * (w - nw); dz += (rnd() - 0.5) * (d - nd);
        w = nw; d = nd;
      }
    };
    // The West End is homes, the core mostly offices.
    for (const [x0, x1, b0, b1] of blocks) {
      const bw = x1 - x0, bd = b1 - b0;
      // A wide or deep block sometimes holds two buildings.
      const two = Math.max(bw, bd) > 74 && rnd() < 0.3, lots = two ? 2 : 1;
      for (let n = 0; n < lots; n++) {
        const lw = two && bw >= bd ? bw / 2 : bw, ld = two && bw < bd ? bd / 2 : bd;
        const x = x0 + (two && bw >= bd ? n * lw : 0) + lw * (0.3 + rnd() * 0.4);
        const bb = b0 + (two && bw < bd ? n * ld : 0) + ld * (0.3 + rnd() * 0.4);
        if (open(x, bb, SPECIAL, 70) || open(x, bb, PARKS)) continue;
        const west = smooth(-680, -520, x) * (1 - smooth(20, 160, x));
        const core = smooth(260, 460, x) * (1 - smooth(1200, 1450, x)) * smooth(320, 650, bb);
        const yale = smooth(760, 950, x) * (1 - smooth(1400, 1600, x)) * (1 - smooth(450, 650, bb));
        const zone = Math.max(west, core, yale);
        // The gap between the West End and the core keeps a few low blocks.
        if (zone < 0.05) { if (rnd() < 0.18 && x > -600 && x < 1500) box(Math.min(24 + rnd() * 16, lw - 6), 10 + rnd() * 14, Math.min(22 + rnd() * 12, ld - 6), landAt(x, bb), 0); continue; }
        if (rnd() > zone * (two ? 0.3 : 0.38)) continue;
        const isCore = core >= west && core >= yale, office = isCore && rnd() < 0.6;
        // Heights cluster: a slow swell over the ground, then a long tail of tall towers.
        const swell = 0.75 + 0.5 * noise(x * 0.0016, bb * 0.0016 + 4.4);
        let h;
        if (isCore) h = (70 + 110 * Math.pow(rnd(), 1.6)) * swell + (rnd() < 0.12 ? 50 + rnd() * 40 : 0);
        else if (yale > west) h = (45 + 95 * Math.pow(rnd(), 1.5)) * swell;
        else h = (28 + 80 * Math.pow(rnd(), 1.7)) * swell + bb * 0.03;
        // Close to the beach the towers step down; a few low blocks fill the gaps.
        h *= 0.5 + 0.5 * smooth(60, 420, bb);
        if (rnd() < 0.1) h = 12 + rnd() * 18;
        raise(x, bb, lw, ld, h, office ? 1 : 0);
      }
    }
    const towers = new THREE.Mesh(mergeGeometries(parts), new THREE.ShaderMaterial({
      uniforms: { ...U, uDim: cityDim },
      vertexShader: /* glsl */`attribute vec3 aK; varying vec3 vP; varying vec3 vN; varying vec3 vK;
      void main() { vK = aK; vN = normal; vP = (modelMatrix * vec4(position, 1.0)).xyz; gl_Position = projectionMatrix * viewMatrix * vec4(vP, 1.0); }`,
      fragmentShader: /* glsl */`varying vec3 vP; varying vec3 vN; varying vec3 vK; uniform float uTime; uniform float uDim; ${HEAD}
      void main() {
        vec3 N = normalize(vN), V = normalize(cameraPosition - vP);
        float office = vK.y, id = vK.x;
        // Facade metres: homes have 2.9 m floors and 3.2 m bays; offices 3.8 m floors and 1.6 m mullions.
        vec2 f = abs(N.z) > abs(N.x) ? vP.xy : vP.zy;
        vec2 fs = office > 0.5 ? vec2(1.6, 3.8) : vec2(3.2, 2.9);
        vec2 g = f / fs, cell = floor(g), fr = fract(g);
        float hs = k2hash(cell + id * 13.1), hf = k2hash(vec2(cell.y, id * 7.7));
        float wall = step(0.5, 1.0 - abs(N.y));
        // Homes: windows above a pale balcony slab. Offices: whole floors lit between mullions.
        float win = office > 0.5 ? step(0.08, fr.x) * step(0.12, fr.y) * step(fr.y, 0.92) : step(0.14, fr.x) * step(fr.x, 0.86) * step(0.3, fr.y) * step(fr.y, 0.88);
        float slab = office > 0.5 ? 0.0 : (1.0 - step(0.12, fr.y)) * 0.6;
        float on = office > 0.5 ? step(0.8, hf) * step(0.15, hs) : step(0.74, hs);
        on *= step(0.05, fract(hs * 7.3 + floor(uTime / 23.0 + hs * 5.0) * 0.37));
        // As the show grows, offices go dark floor by floor and homes window by window.
        on *= step(uDim * 0.8, fract((office > 0.5 ? hf : hs) * 31.7));
        // Windows below a pixel blur to their average, so far towers do not shimmer.
        float blur = clamp(fwidth(g.x) * 0.8, 0.0, 1.0);
        win = mix(win, 0.55, blur);
        slab = mix(slab, 0.08, blur);
        vec3 wc = office > 0.5 ? vec3(0.8, 0.9, 1.0) : mix(vec3(1.0, 0.72, 0.42), vec3(0.72, 0.84, 1.0), step(0.84, fract(hs * 13.7)));
        // Glass: each pane tilts a hair on its own, so it mirrors its own bit of sky.
        // Far panes blur together, so their tilt fades and they never fizz.
        vec3 T = normalize(cross(vec3(0.0, 1.0, 0.0), N) + vec3(1e-4, 0.0, 0.0));
        vec2 tilt = (vec2(k2hash(cell + id * 3.7), k2hash(cell.yx + id * 5.3)) - 0.5) * 0.11 * (1.0 - blur * 0.8);
        vec3 Np = normalize(N + T * tilt.x + vec3(0.0, tilt.y, 0.0));
        vec3 R = reflect(-V, Np);
        float pane = office > 0.5 ? 0.9 : win;
        float fres = 0.05 + 0.55 * pow(1.0 - max(dot(N, V), 0.0), 4.0);
        vec3 glass = k2sky(R) * fres * (office > 0.5 ? 1.0 : 0.6) * wall * (0.4 + 0.6 * pane);
        vec3 lit = vec3(0.0), spec = vec3(0.0), mir = vec3(0.0);
        for (int i = 0; i < ${LN}; i++) {
          if (i >= uLN) break;
          vec3 L = uL[i].xyz - vP;
          float d2 = dot(L, L);
          L *= inversesqrt(d2);
          lit += uLC[i] * uL[i].w * max((dot(N, L) + 0.25) / 1.25, 0.0) / (1.0 + d2 / 2.2e6);
          // A burst glints in the panes that tilt toward it.
          spec += uLC[i] * uL[i].w * pow(max(dot(R, L), 0.0), 320.0) * wall * pane / (1.0 + d2 / 3.0e7);
          // The glass mirrors the burst as a soft coloured smear.
          mir += uLC[i] * uL[i].w * pow(max(dot(R, L), 0.0), 18.0) / (1.0 + d2 / 3.0e7);
        }
        vec3 base = mix(vec3(0.03, 0.045, 0.05), vec3(0.09, 0.09, 0.09), slab);
        vec3 c = base * (uCool * 0.006 + lit * 1.2) + glass + spec * 2.4 + mir * fres * wall * (0.4 + 0.6 * pane) * 0.6 + wc * win * on * wall * 0.22;
        // Some crowns glow: a lit band round the top floors.
        float crown = step(0.7, k2hash(vec2(id, 3.1))) * step(130.0, vK.z) * smoothstep(6.0, 4.5, vK.z - vP.y) * wall;
        c += vec3(0.85, 0.92, 1.0) * crown * 0.1;
        gl_FragColor = vec4(k2haze(c, vP), 1.0);
      }`,
    }));
    towers.layers.enable(LIGHT);
    group.add(towers);

    /* The suspension bridge west of the park: towers, a deck and a necklace of lamps. */
    const A = landAt(-1500, INLET[0] - 30), B = landAt(-950, INLET[1] + 30);
    const bp = (t: number) => new THREE.Vector3(A.x + (B.x - A.x) * t, 0, A.z + (B.z - A.z) * t);
    const deckY = (t: number) => 38 + 23 * Math.sin(Math.PI * t);
    const ax = new THREE.Vector3(B.x - A.x, 0, B.z - A.z).normalize(), side = new THREE.Vector3(-ax.z, 0, ax.x);
    const yaw = Math.atan2(-ax.z, ax.x);
    for (let k = 0; k < 24; k++) {
      const t0 = k / 24, t1 = (k + 1) / 24, p0 = bp(t0), p1 = bp(t1), len = p0.distanceTo(p1) + 1;
      const g = new THREE.BoxGeometry(len, 2.5, 16).rotateY(yaw).translate((p0.x + p1.x) / 2, (deckY(t0) + deckY(t1)) / 2, (p0.z + p1.z) / 2);
      dark.push(g);
    }
    const TW = [0.34, 0.66];
    for (const t of TW) for (const sgn of [-1, 1]) {
      const p = bp(t).addScaledVector(side, sgn * 9);
      dark.push(new THREE.BoxGeometry(4, 111, 4).translate(p.x, 55.5, p.z));
      dot(new THREE.Vector3(p.x, 113, p.z), RED_A, 1.1, 2.4, 0.9);
    }
    // Main cables: from each anchor to a tower top, and a sag between the towers.
    const cableY = (t: number) => (t < TW[0] ? deckY(0) + (111 - deckY(0)) * (t / TW[0]) ** 1.6
      : t > TW[1] ? deckY(1) + (111 - deckY(1)) * ((1 - t) / (1 - TW[1])) ** 1.6
      : 111 - (111 - deckY(0.5) - 4) * (1 - ((t - 0.5) / (TW[1] - 0.5)) ** 2));
    for (const sgn of [-1, 1]) for (let t = 0; t <= 1.0001; t += 0.012) {
      const p = bp(t).addScaledVector(side, sgn * 9);
      dot(new THREE.Vector3(p.x, cableY(t), p.z), NECK, 0.7, 1.9, 0.02);
    }
    for (let t = 0; t <= 1.0001; t += 0.02) { const p = bp(t); dot(new THREE.Vector3(p.x, deckY(t) + 6, p.z), AMBER, 0.5, 1.6, 0.02); }

    /* The freighters, after a handymax bulk carrier: hatches and cranes forward, a tall house aft. */
    for (const [x, z, a] of [[-430, -1180, 0.15], [530, -1290, -0.1], [-760, -1430, 0.05]]) {
      const ship: THREE.BufferGeometry[] = [];
      const part = (w: number, h: number, d: number, u: number, y: number, v = 0) => ship.push(new THREE.BoxGeometry(w, h, d).translate(u, y, v));
      // The hull runs from u -88 at the stem to u 72 at the stern.
      const hull = new THREE.BoxGeometry(160, 10, 24, 32, 1, 2);
      const hp = hull.attributes.position;
      for (let i = 0; i < hp.count; i++) {
        const u = hp.getX(i) - 8, top = hp.getY(i) > 0;
        // The bow narrows to a flared stem, and the deck sheers up toward it.
        const f = Math.min(1, Math.max(0, (-50 - u) / 38));
        hp.setZ(i, hp.getZ(i) * (1 - 0.94 * Math.pow(f, 1.6) * (top ? 0.92 : 1)));
        if (top) hp.setY(i, hp.getY(i) + 2.5 * f * f); else hp.setX(i, hp.getX(i) + 12 * f * f);
        // The stern rounds in plan, and its counter overhangs the waterline.
        const g = Math.min(1, Math.max(0, (u - 52) / 20));
        hp.setZ(i, hp.getZ(i) * (1 - (top ? 0.4 : 0.7) * g * g));
        if (top) hp.setY(i, hp.getY(i) + 0.8 * g); else hp.setX(i, hp.getX(i) - 7 * g * g);
      }
      hull.computeVertexNormals();
      ship.push(hull.translate(-8, 5, 0));
      // A forecastle at the bow, with a foremast.
      part(16, 2.4, 9, -79, 12.8);
      part(0.5, 9, 0.5, -80, 18.5);
      // Five raised hatch coamings, with a crane on the centre line between each pair.
      for (const u of [-62, -38, -14, 10, 34]) part(15, 2.2, 16, u, 11.1);
      for (const u of [-50, -26, -2, 22]) {
        part(1.8, 12, 1.8, u, 16);
        part(3, 2.2, 3, u, 22.6);
        ship.push(new THREE.BoxGeometry(16, 0.7, 0.7).translate(8, 0, 0).rotateZ(0.42).translate(u, 22, 0));
      }
      // The house: five decks, full beam, with a slight setback toward the top.
      part(16, 8, 24, 58, 14);
      part(15, 6, 23, 58.5, 21);
      // The bridge: a deck with glass forward, and wings that reach past the hull side.
      part(13, 3, 21, 57.5, 25.5);
      part(3, 0.7, 30, 51.5, 26.6);
      part(14, 0.6, 22, 57.5, 27.3);
      // Lifeboats hang in davits on both sides of the house.
      for (const v of [-13, 13]) part(7, 2, 2.4, 62, 17, v);
      // The funnel stands aft of the bridge, with a dark cap; the mast sits on the bridge roof.
      part(5, 8, 6, 68, 28);
      part(5.6, 1, 6.6, 68, 32.5);
      part(0.5, 7, 0.5, 58, 31);
      for (const g of ship) dark.push(g.rotateY(-a).translate(x, 0, z));
    }
  }
  // The flames: one tall sprite per fire.
  for (const [i, f] of fl.entries()) { dot(f.clone().setY(f.y + 0.6), FIRE, 2.2, 6.5, -1 - i * 1.37); }
  const dotGeo = new THREE.BufferGeometry();
  dotGeo.setAttribute('position', new THREE.Float32BufferAttribute(game.dots.pos, 3));
  dotGeo.setAttribute('aCol', new THREE.Float32BufferAttribute(game.dots.col, 3));
  dotGeo.setAttribute('aK', new THREE.Float32BufferAttribute(game.dots.k, 4));
  dotGeo.setAttribute('aStr', new THREE.Float32BufferAttribute(game.dots.str, 1));
  const dotPts = new THREE.Points(dotGeo, dotMat);
  dotPts.layers.enable(LIGHT);
  group.add(dotPts);
  if (game.hiDots.pos.length) {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(game.hiDots.pos, 3));
    g.setAttribute('aCol', new THREE.Float32BufferAttribute(game.hiDots.col, 3));
    g.setAttribute('aK', new THREE.Float32BufferAttribute(game.hiDots.k, 4));
    g.setAttribute('aStr', new THREE.Float32BufferAttribute(game.hiDots.str, 1));
    group.add(new THREE.Points(g, dotMat));
  }
  if (game.darkParts.length) {
    const darkMesh = new THREE.Mesh(mergeGeometries(game.darkParts), bargeMat);
    darkMesh.layers.enable(LIGHT);
    group.add(darkMesh);
  }
  // The main camera sees the full land; the mirror sees the cheap copy.
  const sc = SCENES.indexOf(p);
  const land = new THREE.Mesh(p === 'island' ? gridGeometry() : landGeometry(), landMat(false, sc));
  const landMirror = new THREE.Mesh(land.geometry, landMat(true, sc));
  landMirror.layers.set(LIGHT);
  group.add(land, landMirror);
  return { group, fires: fl, tex: heightTexture() };
}
// Per-place uniforms: the sky dome, the deck tint, the fires and the shadow height map.
export function applyPlace(p: string) {
  const d = places[p];
  fires.length = 0; fires.push(...d.fires);
  if (p === 'city') {
    U.uDome.value.set(0.12, 1.4, 0.011);
    // A ground mist softens tower bases and the seawall.
    U.uMist.value.set(0.0006, 28);
    // Over the city, its own light glows orange on the deck, from the bay to the range.
    CU.uWarm.value.set(1, 0.6, 0.38); CU.uBand.value.set(-8000, -4500, -1700, -700); CU.uBandK.value = 0.03;
  } else {
    U.uDome.value.set(0, 1, 0);
    U.uMist.value.set(0, 30);
    CU.uWarm.value.set(...FIRE); CU.uBand.value.set(-3400, -1800, -1500, -400); CU.uBandK.value = 0.006;
  }
  // Empty slots sit far below the world, so they light nothing.
  FU.uF.value.forEach((s, i) => { const f = fires[i]; if (f) s.set(f.x, f.y, f.z, i * 1.37); else s.set(0, -1e5, 0, i * 1.37); });
  LU.tHeight.value = d.tex;
}
