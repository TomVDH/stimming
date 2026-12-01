// @ts-nocheck: the TSL types are 0.170; the runtime is 0.186.
// The glass's prints and lacing: a layer on the outer wall, and one on the inner wall.
// The same as LOGOS and drawLogo() in beer/index.html, and PRINT_FS, LACE_FS
// and badgeMaterial() in beer/glass.js, at c1e9e727.
import { Fn, If, Discard, vec2, vec3, vec4, float, uniform, uniformArray, texture, atan, length, normalize, dot, max, abs, sin, cos, pow, step, floor, fract, clamp, smoothstep, mix, reflect, sign, cross, select,
  positionLocal, positionWorld, positionView, normalWorldGeometry, normalView, cameraPosition, dFdx, dFdy, output } from 'three/tsl';
import { CanvasTexture, DoubleSide, MeshBasicNodeMaterial, MeshPhysicalNodeMaterial, NoColorSpace, Vector3, Vector4, type Texture } from 'three/webgpu';
import { room } from '../shaders/room.ts';
import { noise, hash, fbm, voro } from '../shaders/noise.ts';
import { hexLin } from '../sim/vessel.ts';
import { trace } from './trace.ts';

type Logo = { col: string; w: number; at: number; metal?: boolean; rgb?: boolean; img?: string; pic?: HTMLImageElement; draw?: (c: CanvasRenderingContext2D) => void };
// The glass's print: a wordmark per beer; generated type stands in for the real artwork.
const LOGOS: Record<string, Logo> = {
  // Duvel's own wordmark (Duvel Moortgat), printed in rose gold.
  duvel: { col: '#E3A58C', metal: true, w: 5.0, at: 0.6, img: './tex/duvel-logo.png' },
  // Westmalle's crest, printed in its own colours.
  'westmalle-tripel': { col: '#FFFFFF', rgb: true, w: 8.5, at: 0.62, img: './tex/westmalle-crest.webp' },
  // Chimay's gold shield, cut from its label.
  'chimay-blue': { col: '#FFFFFF', rgb: true, w: 10, at: 0.6, img: './tex/chimay-crest.webp' },
  // Kwak: the real Pauwel Kwak signature, cut from the label.
  kwak: { col: '#F4F1EA', w: 6.2, at: 0.8, img: './tex/kwak-signature.webp' },
  // Lindemans: the white wordmark, cut from the Kriek label.
  'lindemans-kriek': { col: '#F4F1EA', w: 5.4, at: 0.55, img: './tex/kriek-wordmark.webp' },
  averbode: { col: '#565C62', w: 5.2, at: 0.66, draw(c) {
    // A four-point compass star over the name.
    c.save(); c.translate(512, 120); c.lineWidth = 8;
    c.beginPath(); c.moveTo(0, -72); c.lineTo(14, -14); c.lineTo(72, 0); c.lineTo(14, 14); c.lineTo(0, 72); c.lineTo(-14, 14); c.lineTo(-72, 0); c.lineTo(-14, -14); c.closePath(); c.stroke(); c.restore();
    c.font = '500 132px Georgia, "Times New Roman", serif'; c.fillText('AVERBODE', 512, 300);
    c.font = '500 52px Georgia, "Times New Roman", serif'; c.fillText('ABDIJ  ·  ABBAYE', 512, 420);
  } },
};

const KEY = normalize(vec3(-0.5, 0.5, 0.72));

export function createDecals(studioEnv: Texture | null) {
  const canvas = document.createElement('canvas');
  canvas.width = 1024; canvas.height = 512;
  const logoTex = new CanvasTexture(canvas);
  logoTex.colorSpace = NoColorSpace;
  logoTex.anisotropy = 8;
  const u = {
    // Centre height (cm), width (cm), mode: 0 none, 1 ink, 2 metal, 3 full colour.
    logo: uniform(new Vector3()), logoCol: uniform(new Vector3(1, 1, 1)),
    // A silver or gold rim band: colour, on or off.
    metal: uniform(new Vector4()), foamCol: uniform(new Vector3(1, 1, 1)), level: uniform(0),
    // Height, strength, age (s), seed for up to six lacing rings.
    lace: uniformArray(Array.from({ length: 6 }, () => new Vector4()), 'vec4'),
    bump: uniform(0.008), edge: uniform(0.05), edgeK: uniform(0.12),
    // The jet's sheet down the inner wall: angle round the axis, top height, half width (cm), strength.
    sheet: uniform(new Vector4()), beerTint: uniform(new Vector3(1, 0.8, 0.4)),
  };
  // The print wraps the wall: u runs along the arc, v up the height.
  const logoQ = () => {
    const vL = positionLocal;
    return vec2(atan(vL.x, vL.z).mul(length(vL.xz)).div(u.logo.y).add(0.5), vL.y.sub(u.logo.x).div(u.logo.y.mul(0.5)).add(0.5));
  };
  const inBox = (q) => q.x.greaterThan(0).and(q.x.lessThan(1)).and(q.y.greaterThan(0)).and(q.y.lessThan(1));

  /* ---------- the print and the metal rim band: ink on the outer wall ---------- */
  const print = new MeshBasicNodeMaterial({ transparent: true, depthWrite: false });
  print.colorNode = Fn(() => {
    const vL = positionLocal, vW = positionWorld;
    const n = normalWorldGeometry, v = normalize(cameraPosition.sub(vW));
    const a = float(0).toVar(), col = vec3(0).toVar();
    If(u.logo.z.greaterThan(0.5).and(vL.z.greaterThan(0)), () => {
      const q = logoQ();
      If(inBox(q), () => {
        const t = texture(logoTex, q);
        a.assign(t.a.mul(0.9));
        const diff = max(dot(n, KEY), 0).mul(0.7).add(0.3);
        col.assign(u.logoCol.mul(diff.mul(0.7).add(0.1)).add(room.lamp.mul(u.logoCol).mul(0.12)));
        // A full-colour print: the art's own colours.
        If(u.logo.z.greaterThan(2.5), () => {
          col.assign(pow(t.rgb, vec3(2.2)).mul(diff.mul(0.75).add(0.15)).add(room.lamp.mul(0.04)));
          a.assign(t.a.mul(0.95));
        // A metal print: the badge mesh draws it.
        }).ElseIf(u.logo.z.greaterThan(1.5), () => { a.assign(0); });
      });
    });
    If(u.metal.w.greaterThan(0.5), () => {
      const band = smoothstep(trace.gh.sub(0.42), trace.gh.sub(0.36), vL.y);
      const edge = float(1).sub(max(dot(n, v), 0));
      const glint = pow(max(dot(reflect(v.negate(), n), KEY), 0), 24);
      const mt = u.metal.xyz.mul(vec3(max(dot(n, KEY), 0).mul(0.5).add(0.18)).add(vec3(1, 0.95, 0.88).mul(1.6).mul(glint)).add(room.lamp.mul(0.25).mul(edge.mul(edge))));
      col.assign(mix(col, mt, band));
      a.assign(max(a, band));
    });
    If(a.lessThan(0.004), () => { Discard(); });
    return vec4(col, a);
  })();

  /* ---------- a metal print: lacquered metal, lit by the lights and the studio map ---------- */
  // Metal keeps its colour in its reflections; the clear coat adds the gloss.
  const badge = new MeshPhysicalNodeMaterial({ color: 0xffffff, metalness: 1, roughness: 0.32, clearcoat: 0.6, clearcoatRoughness: 0.08,
    envMap: studioEnv, envMapIntensity: 0.75, transparent: true, depthWrite: false });
  badge.envMapRotation.y = -0.4;
  // Mask, height and border, once per pixel.
  const lg = Fn(() => {
    const vL = positionLocal;
    const A = float(0).toVar(), H = float(0).toVar(), B = float(0).toVar();
    If(vL.z.greaterThan(0), () => {
      const q = logoQ();
      If(inBox(q), () => {
        A.assign(texture(logoTex, q).a);
        // A blurred read is the print's height: a soft raised edge.
        H.assign(texture(logoTex, q).bias(2.5).a);
        // The border: the mask grown by the edge width, less the letters.
        const grown = float(0).toVar();
        const e = vec2(1, 2).mul(u.edge).div(u.logo.y);
        for (let i = 0; i < 12; i++) {
          const t = i * 0.5236;
          grown.assign(max(grown, texture(logoTex, q.add(vec2(Math.cos(t), Math.sin(t)).mul(e))).a));
        }
        B.assign(clamp(grown.sub(A), 0, 1));
        H.assign(max(H, grown.mul(0.6)));
      });
      // The box edges fade out, so no filter edge shows as a line.
      const box = smoothstep(float(0), 0.04, q.y).mul(smoothstep(float(1), 0.96, q.y)).mul(smoothstep(float(0), 0.02, q.x)).mul(smoothstep(float(1), 0.98, q.x));
      A.mulAssign(box);
      B.mulAssign(box);
    });
    return vec3(A, H, B);
  })();
  const lgT = max(lg.x, lg.x.add(lg.z));
  const lgBf = lg.z.div(max(lgT, 1e-4));
  badge.colorNode = Fn(() => {
    If(lgT.lessThan(0.004), () => { Discard(); });
    // The border is a darker, rougher metal.
    return vec4(mix(u.logoCol, u.logoCol.mul(u.edgeK), lgBf), lgT);
  })();
  badge.roughnessNode = mix(float(0.32), float(0.55), lgBf);
  // The border has no lacquer: its reflections stay dark.
  badge.clearcoatNode = float(0.6).mul(float(1).sub(lgBf));
  // The print stands a little proud of the glass: its edges bend the normal.
  const bumped = Fn(() => {
    const n = normalView;
    const sx = dFdx(positionView.negate()), sy = dFdy(positionView.negate());
    const dh = vec2(dFdx(lg.y), dFdy(lg.y)).mul(u.bump);
    const r1 = cross(sy, n), r2 = cross(n, sx);
    const det = dot(sx, r1);
    return normalize(abs(det).mul(n).sub(sign(det).mul(r1.mul(dh.x).add(r2.mul(dh.y)))));
  })();
  badge.normalNode = bumped;
  // The lacquer follows the raised print.
  badge.clearcoatNormalNode = bumped;
  // Bright studio light keeps the metal's hue: the colour scales, not to white.
  badge.outputNode = Fn(() => {
    const m = max(max(output.r, output.g), output.b);
    const k = select(m.greaterThan(0.9), float(0.9).div(m), float(1));
    return vec4(output.rgb.mul(k), output.a);
  })();

  /* ---------- lacing: foam left on the inner wall above the beer ---------- */
  const laceAt = Fn(([q]) => {
    const s = float(0).toVar();
    for (let i = 0; i < 6; i++) {
      const L = u.lace.element(i);
      const d = q.y.sub(L.x);
      If(L.y.greaterThanEqual(0.01).and(d.lessThanEqual(0.4)).and(d.greaterThanEqual(-2.6)), () => {
        // The lower edge hangs in scallops; a few drips run further down.
        const scal = abs(sin(q.x.mul(1.9).add(L.w))).mul(0.25).add(0.55).add(noise(vec2(q.x.mul(0.5), L.w)).mul(0.3));
        const drip = scal.add(smoothstep(0.72, 0.95, noise(vec2(q.x.mul(0.9), L.w.add(9)))).mul(smoothstep(float(0), 8, L.z)).mul(1.1));
        const band = smoothstep(drip.negate().sub(0.08), drip.negate().add(0.06), d).mul(smoothstep(0.14, 0, d.sub(noise(vec2(q.x.mul(0.8), L.w.add(3))).mul(0.1))));
        // A net of bubble walls; the films between them burst with age.
        const x = q.div(noise(q.mul(0.7).add(L.w)).mul(0.08).add(0.2)).add(L.w.mul(7));
        const F = voro(x);
        const net = float(1).sub(smoothstep(0.05, 0.16, F.y.sub(F.x)));
        const film = step(hash(floor(x.add(F.zw)).add(L.w)), float(0.7).sub(smoothstep(float(0), 30, L.z).mul(0.45))).mul(smoothstep(0.75, 0.35, F.x));
        // Large holes open where the sheet tore as the beer fell.
        const holes = smoothstep(0.42, 0.62, fbm(q.mul(vec2(0.55, 1.1)).add(L.w.mul(5))));
        s.assign(max(s, band.mul(L.y).mul(max(net, film.mul(0.6))).mul(float(1).sub(holes.mul(0.85)))));
      });
    }
    return s;
  });
  const lace = new MeshBasicNodeMaterial({ transparent: true, depthWrite: false, side: DoubleSide });
  lace.colorNode = Fn(() => {
    const vL = positionLocal;
    If(vL.y.lessThan(u.level.add(0.05)), () => { Discard(); });
    const rr = length(vL.xz), ang = atan(vL.x, vL.z);
    const la = laceAt(vec2(ang.mul(max(rr, 0.5)), vL.y)).mul(0.85);
    // The sheet: it leaves the jet's mark and widens as it runs down to the beer.
    const S = u.sheet;
    const da = abs(fract(ang.sub(S.x).div(6.2832).add(0.5)).sub(0.5)).mul(6.2832).mul(max(rr, 0.5));
    const run = max(S.y.sub(vL.y), 0), w = S.z.mul(run.mul(0.25).add(1));
    // Ripples stream down it, faster as it falls.
    const rip = noise(vec2(da.mul(2.2), vL.y.mul(2.6).add(room.time.mul(9)))).mul(0.6).add(noise(vec2(da.mul(5), vL.y.mul(6).add(room.time.mul(15)))).mul(0.4));
    const edge = smoothstep(w, w.mul(0.55).sub(0.05), da.add(rip.sub(0.5).mul(w).mul(0.35)));
    const sh = edge.mul(smoothstep(S.y.add(0.35), S.y.sub(0.1), vL.y)).mul(S.w).mul(0.8);
    If(la.add(sh).lessThan(0.004), () => { Discard(); });
    const n0 = normalWorldGeometry, v = normalize(cameraPosition.sub(positionWorld));
    const n = select(dot(n0, v).lessThan(0), n0.negate(), n0);
    const lc = u.foamCol.mul(max(dot(n, KEY), 0).mul(0.3).add(0.16)).add(room.lamp.mul(u.foamCol).mul(0.22));
    // Beer lit from behind by the lamp; the ripples catch the key.
    const sc = room.lamp.mul(u.beerTint).mul(rip.mul(0.7).add(0.45)).add(vec3(1, 0.95, 0.88).mul(smoothstep(0.62, 0.8, rip)).mul(0.25));
    const a = max(la, sh);
    return vec4(mix(lc, sc, sh.div(max(a, 1e-3))), a);
  })();

  // The glass's print for a beer; G gives the bowl's floor and height.
  function draw(b: { id: string }, G: { ybot: number; h: number; metal?: string | null }, current: () => string) {
    const L = LOGOS[b.id], c = canvas.getContext('2d') as CanvasRenderingContext2D;
    const mc = G.metal === 'gold' ? [1.0, 0.78, 0.36] : [0.86, 0.87, 0.9];
    u.metal.value.set(mc[0], mc[1], mc[2], G.metal ? 1 : 0);
    c.clearRect(0, 0, 1024, 512);
    if (!L) { u.logo.value.set(0, 1, 0); logoTex.needsUpdate = true; return { metal: false }; }
    c.fillStyle = c.strokeStyle = '#fff'; c.textAlign = 'center'; c.textBaseline = 'middle';
    if ('letterSpacing' in c) c.letterSpacing = b.id === 'averbode' ? '10px' : '0px';
    if (L.img) {
      // The artwork loads once; the print draws again when it arrives.
      if (!L.pic) { L.pic = new Image(); L.pic.onload = () => { if (current() === b.id) draw(b, G, current); }; L.pic.src = L.img; }
      // The art fits the canvas and keeps its shape.
      if (L.pic.complete && L.pic.naturalWidth) {
        const k = Math.min(1024 / L.pic.naturalWidth, 512 / L.pic.naturalHeight), w = L.pic.naturalWidth * k, h = L.pic.naturalHeight * k;
        c.drawImage(L.pic, 512 - w / 2, 256 - h / 2, w, h);
      }
    } else L.draw?.(c);
    logoTex.needsUpdate = true;
    u.logo.value.set(G.ybot + L.at * (G.h - G.ybot), L.w, L.metal ? 2 : L.rgb ? 3 : 1);
    u.logoCol.value.fromArray(hexLin(L.col));
    return { metal: !!L.metal };
  }
  return { print, badge, lace, u, logoTex, draw };
}
