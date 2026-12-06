// The turned piece: a mesh rebuilt from the profile where a cut touched it.
import {
  BufferAttribute, BufferGeometry, CircleGeometry, DoubleSide, Mesh, MeshStandardMaterial,
} from 'three';
import { clean, makeProfile, refill, stationX } from './profile.ts';
import { LEN, R0, spinning } from './scene/world.ts';

// Stations along the axis and segments round it.
const N = 360;
const S = 72;
// Stations each side that set a normal.
const SPAN = 3;
export const profile = makeProfile(N, LEN, R0, 0.05);

const pos = new Float32Array(N * (S + 1) * 3);
const nrm = new Float32Array(N * (S + 1) * 3);
const col = new Float32Array(N * (S + 1) * 3);
const idx = new Uint32Array((N - 1) * S * 6);
const cos = new Float32Array(S + 1), sin = new Float32Array(S + 1);
for (let j = 0; j <= S; j++) { cos[j] = Math.cos(j / S * Math.PI * 2); sin[j] = Math.sin(j / S * Math.PI * 2); }
for (let i = 0, k = 0; i < N - 1; i++) {
  for (let j = 0; j < S; j++) {
    const a = i * (S + 1) + j, b = a + S + 1;
    idx.set([a, a + 1, b, b, a + 1, b + 1], k);
    k += 6;
  }
}
// A pencil line along the blank shows the spin until the grain comes.
for (let i = 0; i < N; i++) {
  for (let j = 0; j <= S; j++) {
    const g = j <= 1 || j === S ? 0.08 : 0.42;
    col.set([g, g, g * 0.97], (i * (S + 1) + j) * 3);
  }
}

const geo = new BufferGeometry();
const aPos = new BufferAttribute(pos, 3), aNrm = new BufferAttribute(nrm, 3);
geo.setAttribute('position', aPos);
geo.setAttribute('normal', aNrm);
geo.setAttribute('color', new BufferAttribute(col, 3));
geo.setIndex(new BufferAttribute(idx, 1));
const wood = new MeshStandardMaterial({ vertexColors: true, roughness: 0.8, metalness: 0 });
const body = new Mesh(geo, wood);
// The mesh never leaves the view; culling would cost a bounds pass each cut.
body.frustumCulled = false;
spinning.add(body);

// The two end faces.
const endMat = new MeshStandardMaterial({ color: 0x9a968f, roughness: 0.85, side: DoubleSide });
const endL = new Mesh(new CircleGeometry(1, S), endMat);
const endR = new Mesh(new CircleGeometry(1, S), endMat);
endL.rotation.y = -Math.PI / 2;
endR.rotation.y = Math.PI / 2;
endL.position.x = -LEN / 2;
endR.position.x = LEN / 2;
spinning.add(endL, endR);

// Writes the rings the last cuts touched, and the normals beside them.
export function rebuild() {
  const p = profile;
  if (p.hi < p.lo) return;
  const a = Math.max(0, p.lo - SPAN), b = Math.min(N - 1, p.hi + SPAN);
  const dx = LEN / (N - 1);
  for (let i = a; i <= b; i++) {
    const x = stationX(p, i), r = p.r[i];
    // The slope spans a few stations, so the shading does not show each one.
    const i0 = Math.max(0, i - SPAN), i1 = Math.min(N - 1, i + SPAN);
    const slope = (p.r[i1] - p.r[i0]) / ((i1 - i0) * dx);
    const k = 1 / Math.sqrt(1 + slope * slope);
    for (let j = 0; j <= S; j++) {
      const o = (i * (S + 1) + j) * 3;
      pos[o] = x; pos[o + 1] = r * cos[j]; pos[o + 2] = r * sin[j];
      nrm[o] = -slope * k; nrm[o + 1] = cos[j] * k; nrm[o + 2] = sin[j] * k;
    }
  }
  const from = a * (S + 1) * 3, count = (b - a + 1) * (S + 1) * 3;
  aPos.clearUpdateRanges(); aPos.addUpdateRange(from, count); aPos.needsUpdate = true;
  aNrm.clearUpdateRanges(); aNrm.addUpdateRange(from, count); aNrm.needsUpdate = true;
  endL.scale.setScalar(p.r[0]);
  endR.scale.setScalar(p.r[N - 1]);
  clean(p);
}

export function newBlank() {
  refill(profile, R0);
  rebuild();
}
rebuild();
