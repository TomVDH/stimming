// Car shapes for a Tokyo street: saloon, tall taxi, kei car, van and box truck.
// Each is a few tapered blocks and four wheels, nose along +z, ground at y 0.
// Vertex colour 1 takes the body paint; glass, tyres and bumpers stay dark.
import { BufferGeometry, CylinderGeometry, Float32BufferAttribute } from 'three';

export interface Kind {
  // Length and width in metres.
  len: number;
  wid: number;
  // Head and tail lamp height.
  lamp: number;
  // Share of the traffic, and the paints to pick from, sRGB.
  share: number;
  paint: number[];
  // A taxi has a roof sign at this height, else 0.
  sign: number;
}

const WHITE = 0xeeeeea, PEARL = 0xe2e1dc, SILVER = 0xb9bcc0, GREY = 0x8c9095, DARK = 0x3a3d42, BLACK = 0x16171a;
export const KINDS: Kind[] = [
  { len: 4.6, wid: 1.76, lamp: 0.72, share: 0.34, sign: 0, paint: [WHITE, PEARL, SILVER, GREY, DARK, BLACK, BLACK, 0x22314f, 0x6e1f22] },
  // The tall taxi: deep indigo most of all, some black, a rare yellow.
  { len: 4.4, wid: 1.7, lamp: 0.78, share: 0.26, sign: 1.78, paint: [0x1d2740, 0x1d2740, 0x1d2740, BLACK, BLACK, 0xc9a227] },
  { len: 3.4, wid: 1.48, lamp: 0.75, share: 0.15, sign: 0, paint: [WHITE, PEARL, SILVER, 0xa9c4d6, 0xd9cdb4, 0x8a9a7a] },
  { len: 4.7, wid: 1.7, lamp: 0.85, share: 0.15, sign: 0, paint: [WHITE, WHITE, SILVER, BLACK] },
  { len: 4.9, wid: 1.8, lamp: 0.9, share: 0.1, sign: 0, paint: [WHITE, WHITE, PEARL, 0xc9ccc8] },
];

// Shades: paint, glass, tyre, trim.
const P = 1, G = 0.1, T = 0.05, K = 0.18;

class Parts {
  p: number[] = [];
  c: number[] = [];
  // Four corners of a face, wound so the face looks out.
  private quad(a: number[], b: number[], c: number[], d: number[], s: number) {
    this.p.push(...a, ...b, ...c, ...a, ...c, ...d);
    for (let i = 0; i < 6; i++) this.c.push(s, s, s);
  }
  // A block from a bottom rectangle to a smaller top one.
  // w0, w1: widths; z0, z1 and t0, t1: bottom and top extent along the car.
  block(w0: number, w1: number, y0: number, y1: number, z0: number, z1: number, t0: number, t1: number, s: number) {
    const a = w0 / 2, b = w1 / 2;
    const B = [[-a, y0, z0], [a, y0, z0], [a, y0, z1], [-a, y0, z1]];
    const U = [[-b, y1, t0], [b, y1, t0], [b, y1, t1], [-b, y1, t1]];
    this.quad(U[0], U[3], U[2], U[1], s);
    this.quad(B[0], B[1], B[2], B[3], s);
    this.quad(B[3], B[2], U[2], U[3], s);
    this.quad(B[1], B[0], U[0], U[1], s);
    this.quad(B[2], B[1], U[1], U[2], s);
    this.quad(B[0], B[3], U[3], U[0], s);
  }
  // Four wheels at track half width x, axles at zf and zr.
  wheels(x: number, zf: number, zr: number, r: number) {
    const w = new CylinderGeometry(r, r, 0.22, 10).rotateZ(Math.PI / 2).toNonIndexed();
    const src = w.getAttribute('position').array as Float32Array;
    for (const [sx, sz] of [[x, zf], [-x, zf], [x, zr], [-x, zr]]) {
      for (let i = 0; i < src.length; i += 3) { this.p.push(src[i] + sx, src[i + 1] + r, src[i + 2] + sz); this.c.push(T, T, T); }
    }
    w.dispose();
  }
  geometry() {
    const g = new BufferGeometry();
    g.setAttribute('position', new Float32BufferAttribute(this.p, 3));
    g.setAttribute('color', new Float32BufferAttribute(this.c, 3));
    g.computeVertexNormals();
    return g;
  }
}

// Bumpers: dark trim across both ends.
function bumpers(t: Parts, k: Kind, y1: number) {
  const h = k.len / 2;
  t.block(k.wid - 0.04, k.wid - 0.04, 0.22, y1, h - 0.1, h + 0.03, h - 0.1, h + 0.03, K);
  t.block(k.wid - 0.04, k.wid - 0.04, 0.22, y1, -h - 0.03, -h + 0.1, -h - 0.03, -h + 0.1, K);
}

export function kindGeometry(i: number): BufferGeometry {
  const k = KINDS[i], t = new Parts(), h = k.len / 2, w = k.wid;
  if (i === 0) {
    // Saloon: long bonnet, raked glass, short boot.
    t.block(w, w - 0.06, 0.28, 0.78, -h, h, -h + 0.08, h - 0.12, P);
    t.block(w - 0.14, w - 0.46, 0.78, 1.38, -1.55, 1.0, -1.05, 0.42, G);
    t.block(w - 0.46, w - 0.5, 1.38, 1.44, -1.05, 0.42, -1.0, 0.38, P);
    bumpers(t, k, 0.46);
    t.wheels(w / 2 - 0.1, 1.4, -1.38, 0.31);
  } else if (i === 1) {
    // Tall taxi: short bonnet, upright glass, a high roof.
    t.block(w, w - 0.06, 0.3, 0.86, -h, h, -h + 0.06, h - 0.1, P);
    t.block(w - 0.1, w - 0.3, 0.86, 1.6, -1.95, 1.15, -1.85, 0.55, G);
    t.block(w - 0.3, w - 0.34, 1.6, 1.67, -1.85, 0.55, -1.8, 0.5, P);
    bumpers(t, k, 0.5);
    t.wheels(w / 2 - 0.1, 1.35, -1.35, 0.3);
  } else if (i === 2) {
    // Kei car: a short tall box.
    t.block(w, w - 0.04, 0.26, 0.8, -h, h, -h + 0.04, h - 0.1, P);
    t.block(w - 0.06, w - 0.14, 0.8, 1.58, -1.65, 0.95, -1.6, 0.35, G);
    t.block(w - 0.14, w - 0.16, 1.58, 1.65, -1.6, 0.35, -1.56, 0.32, P);
    bumpers(t, k, 0.45);
    t.wheels(w / 2 - 0.09, 1.12, -1.12, 0.27);
  } else if (i === 3) {
    // Van: flat nose, panel sides, glass only up front.
    t.block(w, w, 0.32, 0.98, -h, h, -h, h, P);
    t.block(w, w - 0.06, 0.98, 1.9, -h, 0.95, -h, 0.95, P);
    t.block(w - 0.04, w - 0.1, 0.98, 1.9, 0.95, h - 0.05, 0.95, h - 0.45, G);
    t.block(w - 0.06, w - 0.1, 1.9, 1.96, -h, h - 0.45, -h, h - 0.45, P);
    bumpers(t, k, 0.5);
    t.wheels(w / 2 - 0.1, 1.55, -1.5, 0.31);
  } else {
    // Box truck: a cab up front, a tall cargo box behind.
    t.block(w - 0.1, w - 0.1, 0.42, 1.12, h - 1.35, h, h - 1.35, h, P);
    t.block(w - 0.12, w - 0.2, 1.12, 1.92, h - 1.3, h - 0.02, h - 1.3, h - 0.3, G);
    t.block(w - 0.2, w - 0.22, 1.92, 2.0, h - 1.3, h - 0.3, h - 1.3, h - 0.32, P);
    t.block(w, w, 0.78, 2.5, -h, h - 1.45, -h, h - 1.45, P);
    t.block(w - 0.5, w - 0.5, 0.4, 0.78, -h + 0.2, h - 1.35, -h + 0.2, h - 1.35, T);
    bumpers(t, k, 0.6);
    t.wheels(w / 2 - 0.12, h - 0.85, -h + 1.0, 0.36);
  }
  return t.geometry();
}
