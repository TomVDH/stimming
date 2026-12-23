/* ---------- surface: a smooth skin with crisp cuts ---------- */
// Each cell face is split S x S, so edges can round.
import { lerp } from './util.ts';
import { game } from './state.ts';
import { at3, bond, chatAx, chatPitch, co, COORD, DIM, exposure, owner, STRIDE } from './bar.ts';
import { NC, NX, NY, NZ, OX, OZ, SY, SZ, type Vec3 } from './values.ts';
export const S = 3, LX = NX * S + 1, LY = NY * S + 1, LXY = LX * LY, NL = LXY * (NZ * S + 1), LM = [1, LX, LXY];
// The bar's skin is a rounded box.
// RAD is its edge radius in cells.
export const RAD = 2.25, GD = 0.12, HX = OX - RAD, HY = NY / 2 - RAD, HZ = OZ - RAD;
export const lGen = new Int32Array(NL), lDone = new Int32Array(NL), lMask = new Uint16Array(NL);
export const lPos = new Float32Array(NL * 3), lThin = new Float32Array(NL), lAo = new Float32Array(NL);
export const vGen = new Int32Array(NL * 7), vAt = new Int32Array(NL * 7);
export const faceBuf = new Int32Array(NC * 6), corner = new Int32Array((S + 1) * (S + 1));
export const NRM = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]];
// Looks for a cut across plane b beside a lattice point.
// Returns 0 none, 1 a piece's edge, 2 an inner score.
export function severedNear(a: number, b: number, lu: number, lv: number, ch: number) {
  const u = (a + 1) % 3, v = (a + 2) % 3;
  const u0 = Math.floor(lu / S), v0 = Math.floor(lv / S);
  const u1 = lu % S ? u0 : u0 - 1, v1 = lv % S ? v0 : v0 - 1;
  let best = 0;
  for (let cu = u1; cu <= u0; cu++) for (let cv = v1; cv <= v0; cv++) {
    if (cu < 0 || cu >= DIM[u] || cv < 0 || cv >= DIM[v]) continue;
    co[a] = b - 1; co[u] = cu; co[v] = cv;
    const lo = at3(), ol = owner[lo] === ch, oh = owner[lo + STRIDE[a]] === ch;
    if ((!ol && !oh) || !bond[a][lo]) continue;
    if (ol && oh) return 2;
    best = 1;
  }
  return best;
}
// Smooth 3D value noise, zero to one.
export function hash3(x: number, y: number, z: number) {
  let h = (Math.imul(x, 73856093) ^ Math.imul(y, 19349663) ^ Math.imul(z, 83492791)) >>> 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177) >>> 0;
  return ((h ^ (h >>> 16)) & 0xffff) / 0xffff;
}
export function noise3(x: number, y: number, z: number) {
  const xi = Math.floor(x), yi = Math.floor(y), zi = Math.floor(z);
  const s = (t: number) => t * t * (3 - 2 * t), u = s(x - xi), v = s(y - yi), w = s(z - zi);
  const c = (i: number, j: number, k: number) => hash3(xi + i, yi + j, zi + k);
  return lerp(lerp(lerp(c(0, 0, 0), c(1, 0, 0), u), lerp(c(0, 1, 0), c(1, 1, 0), u), v), lerp(lerp(c(0, 0, 1), c(1, 0, 1), u), lerp(c(0, 1, 1), c(1, 1, 1), u), v), w);
}
// Points past the rounded skin slide onto it.
// Axes set in lock stay put.
// nrm, when given, gets the skin normal.
export const SK: Vec3 = [0, 0, 0];
export function skin(P: Vec3, lock: number, nrm: Vec3 | null) {
  let x = P[0], y = P[1], z = P[2], moved = false;
  for (let it = 0; it < 6; it++) {
    const py = y - NY / 2;
    const qx = Math.max(Math.abs(x) - HX, 0), qy = Math.max(Math.abs(py) - HY, 0), qz = Math.max(Math.abs(z) - HZ, 0);
    const len = Math.hypot(qx, qy, qz), sd = len - RAD;
    if (sd <= 1e-4) break;
    const gx = lock & 1 ? 0 : (qx / len) * Math.sign(x), gy = lock & 2 ? 0 : (qy / len) * Math.sign(py), gz = lock & 4 ? 0 : (qz / len) * Math.sign(z);
    const g2 = gx * gx + gy * gy + gz * gz;
    if (g2 < 1e-6) break;
    x -= (gx * sd) / g2; y -= (gy * sd) / g2; z -= (gz * sd) / g2;
    moved = true;
  }
  P[0] = x; P[1] = y; P[2] = z;
  if (nrm && moved) {
    const py = y - NY / 2;
    const qx = Math.max(Math.abs(x) - HX, 0) * Math.sign(x), qy = Math.max(Math.abs(py) - HY, 0) * Math.sign(py), qz = Math.max(Math.abs(z) - HZ, 0) * Math.sign(z);
    const l = Math.hypot(qx, qy, qz);
    if (l > 1e-6) { nrm[0] = qx / l; nrm[1] = qy / l; nrm[2] = qz / l; }
  }
  return moved;
}

// Position, thinness and shading of one lattice point.
export function lattice(L: number, ch: number) {
  lDone[L] = game.gen;
  const lx = L % LX, ly = ((L / LX) | 0) % LY, lz = (L / LXY) | 0;
  const mask = lMask[L], cm = mask >> 6, all = (mask | cm) & 63;
  let x = lx / S - OX, y = ly / S, z = lz / S - OZ;
  // Points on cut planes stay on their plane.
  SK[0] = x; SK[1] = y; SK[2] = z;
  const edge = skin(SK, (cm & 3 ? 1 : 0) | (cm & 12 ? 2 : 0) | (cm & 48 ? 4 : 0), null);
  x = SK[0]; y = SK[1]; z = SK[2];
  let nx = 0, ny = 0, nz = 0;
  for (let d = 0; d < 6; d++) if (all & (1 << d)) { nx += NRM[d][0]; ny += NRM[d][1]; nz += NRM[d][2]; }
  const nl = Math.hypot(nx, ny, nz);
  // The old skin is worn: shallow dips, a little deeper on the edges.
  // Cut faces stay flat and fresh.
  if (!cm && nl > 0) {
    const w = (edge ? 0.05 : 0.02) * noise3(x * 0.6, y * 0.6, z * 0.6) ** 2;
    x -= (nx / nl) * w; y -= (ny / nl) * w; z -= (nz / nl) * w;
  }
  // Thickness inward sets how much light shines through.
  let thick = 9;
  if (nl > 0) {
    const ix = -nx / nl, iy = -ny / nl, iz = -nz / nl;
    for (let t = 0.5; t < 9; t += 0.5) {
      const ci = Math.floor(x + OX + ix * t), cj = Math.floor(y + iy * t), ck = Math.floor(z + OZ + iz * t);
      if (ci < 0 || ci >= NX || cj < 0 || cj >= NY || ck < 0 || ck >= NZ || owner[ci + SY * cj + SZ * ck] !== ch) { thick = t; break; }
    }
  }
  lThin[L] = Math.exp(-thick / 3.3);
  // Cut edges get a soft bevel.
  // Scores get a dark hairline groove.
  const lc = [lx, ly, lz];
  let gx = 0, gy = 0, gz = 0, ao = 1;
  for (let a = 0; a < 3; a++) {
    const m = lc[a] % S;
    let b, k;
    if (m === 0) { b = lc[a] / S; k = 1; }
    else if (m === 1) { b = (lc[a] - 1) / S; k = 0.3; }
    else if (m === S - 1) { b = (lc[a] + 1) / S; k = 0.3; }
    else continue;
    if (b <= 0 || b >= DIM[a]) continue;
    const kind = severedNear(a, b, lc[(a + 1) % 3], lc[(a + 2) % 3], ch);
    if (!kind) continue;
    let dx = 0, dy = 0, dz = 0;
    for (let d = 0; d < 6; d++) if ((all & (1 << d)) && d >> 1 !== a) { dx -= NRM[d][0]; dy -= NRM[d][1]; dz -= NRM[d][2]; }
    const dl = Math.hypot(dx, dy, dz);
    if (!dl) continue;
    const g = (GD * k) / dl;
    gx += dx * g; gy += dy * g; gz += dz * g;
    if (kind === 2) ao *= k === 1 ? 0.5 : 0.9;
  }
  const gl = Math.hypot(gx, gy, gz);
  if (gl > GD * 1.2) { const s = (GD * 1.2) / gl; gx *= s; gy *= s; gz *= s; }
  lPos[L * 3] = x + gx;
  lPos[L * 3 + 1] = y + gy;
  lPos[L * 3 + 2] = z + gz;
  lAo[L] = ao;
}
// One mesh per piece; shared vertices keep the skin smooth.
// Cut faces get their own vertices, so cut edges stay crisp.
export function buildGeometry(ch: number, cells: number[], bottom: boolean) {
  game.gen++;
  let nf = 0;
  for (const id of cells) for (let d = 0; d < 6; d++) {
    if (!bottom && d === 3 && COORD[1][id] === 0) continue;
    const e = exposure(id, d, ch);
    if (!e) continue;
    faceBuf[nf++] = (id << 4) | (d << 1) | (e - 1);
    const a = d >> 1, u = (a + 1) % 3, v = (a + 2) % 3, bit = e === 1 ? 1 << d : 64 << d;
    const base = (COORD[a][id] + (d & 1 ? 0 : 1)) * S * LM[a] + COORD[u][id] * S * LM[u] + COORD[v][id] * S * LM[v];
    for (let sv = 0; sv <= S; sv++) for (let su = 0; su <= S; su++) {
      const L = base + su * LM[u] + sv * LM[v];
      if (lGen[L] !== game.gen) { lGen[L] = game.gen; lMask[L] = 0; }
      lMask[L] |= bit;
    }
  }
  const maxV = nf * (S + 1) * (S + 1), maxI = nf * S * S * 6;
  if (maxV > game.vCap) { game.vCap = maxV; game.vPos = new Float32Array(game.vCap * 3); game.vSoap = new Float32Array(game.vCap * 3); game.vChat = new Float32Array(game.vCap * 2); }
  if (maxI > game.iCap) { game.iCap = maxI; game.vIdx = new Uint32Array(game.iCap); }
  let nv = 0, ni = 0;
  for (let f = 0; f < nf; f++) {
    const fb = faceBuf[f], id = fb >> 4, d = (fb >> 1) & 7, isCut = fb & 1, grp = isCut ? 1 + d : 0;
    const a = d >> 1, u = (a + 1) % 3, v = (a + 2) % 3;
    const base = (COORD[a][id] + (d & 1 ? 0 : 1)) * S * LM[a] + COORD[u][id] * S * LM[u] + COORD[v][id] * S * LM[v];
    // A blade cut carries chatter: its axis and the plane's ridge pitch.
    const plane = COORD[a][id] + (d & 1 ? 0 : 1), ax = isCut ? chatAx[a][d & 1 ? id - STRIDE[a] : id] - 1 : -1;
    const pitch = ax >= 0 ? chatPitch[a][plane] || 0.3 : 0;
    for (let sv = 0; sv <= S; sv++) for (let su = 0; su <= S; su++) {
      const L = base + su * LM[u] + sv * LM[v], key = L * 7 + grp;
      if (vGen[key] !== game.gen) {
        vGen[key] = game.gen;
        vAt[key] = nv;
        if (lDone[L] !== game.gen) lattice(L, ch);
        game.vPos[nv * 3] = lPos[L * 3];
        game.vPos[nv * 3 + 1] = lPos[L * 3 + 1];
        game.vPos[nv * 3 + 2] = lPos[L * 3 + 2];
        game.vSoap[nv * 3] = isCut;
        game.vSoap[nv * 3 + 1] = lThin[L];
        game.vSoap[nv * 3 + 2] = lAo[L];
        // Ridge phase runs along the stroke axis, in ridges.
        const along = ax === u ? COORD[u][id] * S + su : COORD[v][id] * S + sv;
        game.vChat[nv * 2] = pitch ? along / S / pitch + 0.37 * plane : 0;
        game.vChat[nv * 2 + 1] = pitch;
        nv++;
      }
      corner[sv * (S + 1) + su] = vAt[key];
    }
    for (let sv = 0; sv < S; sv++) for (let su = 0; su < S; su++) {
      const p0 = corner[sv * (S + 1) + su], p1 = corner[sv * (S + 1) + su + 1];
      const p2 = corner[(sv + 1) * (S + 1) + su + 1], p3 = corner[(sv + 1) * (S + 1) + su];
      if (d & 1) { game.vIdx[ni++] = p0; game.vIdx[ni++] = p2; game.vIdx[ni++] = p1; game.vIdx[ni++] = p0; game.vIdx[ni++] = p3; game.vIdx[ni++] = p2; }
      else { game.vIdx[ni++] = p0; game.vIdx[ni++] = p1; game.vIdx[ni++] = p2; game.vIdx[ni++] = p0; game.vIdx[ni++] = p2; game.vIdx[ni++] = p3; }
    }
  }
  // Area-weighted normals.
  const pos = game.vPos.slice(0, nv * 3), nrm = new Float32Array(nv * 3);
  for (let i = 0; i < ni; i += 3) {
    const a = game.vIdx[i] * 3, b = game.vIdx[i + 1] * 3, c = game.vIdx[i + 2] * 3;
    const ux = pos[b] - pos[a], uy = pos[b + 1] - pos[a + 1], uz = pos[b + 2] - pos[a + 2];
    const wx = pos[c] - pos[a], wy = pos[c + 1] - pos[a + 1], wz = pos[c + 2] - pos[a + 2];
    const cx = uy * wz - uz * wy, cy = uz * wx - ux * wz, cz = ux * wy - uy * wx;
    nrm[a] += cx; nrm[a + 1] += cy; nrm[a + 2] += cz;
    nrm[b] += cx; nrm[b + 1] += cy; nrm[b + 2] += cz;
    nrm[c] += cx; nrm[c + 1] += cy; nrm[c + 2] += cz;
  }
  for (let i = 0; i < nv * 3; i += 3) {
    const l = Math.hypot(nrm[i], nrm[i + 1], nrm[i + 2]) || 1;
    nrm[i] /= l; nrm[i + 1] /= l; nrm[i + 2] /= l;
  }
  const g = new game.THREE.BufferGeometry();
  g.setAttribute('position', new game.THREE.BufferAttribute(pos, 3));
  g.setAttribute('normal', new game.THREE.BufferAttribute(nrm, 3));
  g.setAttribute('aSoap', new game.THREE.BufferAttribute(game.vSoap.slice(0, nv * 3), 3));
  g.setAttribute('aChat', new game.THREE.BufferAttribute(game.vChat.slice(0, nv * 2), 2));
  // Pieces sit in the bar's frame, so rest is the position.
  g.setAttribute('aRest', g.attributes.position);
  g.setIndex(new game.THREE.BufferAttribute(nv < 65536 ? Uint16Array.from(game.vIdx.subarray(0, ni)) : game.vIdx.slice(0, ni), 1));
  g.computeBoundingSphere();
  return g;
}
