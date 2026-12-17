import test from 'node:test';
import assert from 'node:assert/strict';
import { vanLayout, vanPlans, VAN_TOWERS } from '../shared/megacity/vancouver.js';

test('every window of every tower looks into a room of its floor plan', () => {
  for (const kind of Object.keys(VAN_TOWERS)) for (const seed of [1, 2, 3]) {
    const L = vanLayout(kind, seed), P = vanPlans(L, seed);
    for (const face of L.faces) for (let f = 0; f < face.floors; f++) face.cols.forEach((col, i) => {
      const k = (f * L.cols + face.col0 + i) * 4;
      assert.ok(P[k] < col.at && col.at < P[k + 1] && P[k + 2] > 0, `${kind} ${seed} f${f} c${face.col0 + i}`);
      assert.ok(P[k + 3] >= 0 && P[k + 3] % 1024 < L.cols);
    });
  }
});

test('no doorway backs onto another windowed room or exterior air', () => {
  const ZC = [[0, 1], [1, 0], [0, -1], [-1, 0]];
  for (const kind of Object.keys(VAN_TOWERS)) for (const seed of [1, 2, 3]) {
    const L = vanLayout(kind, seed), P = vanPlans(L, seed);
    let doors = 0;
    for (const st of L.stacks) {
      const y0 = L.podiumH + st.f0 * 3;
      const X0 = st.cx - st.w / 2, X1 = st.cx + st.w / 2, Z0 = st.cz - st.d / 2, Z1 = st.cz + st.d / 2;
      const faces = L.faces.filter(f => !f.podium && Math.abs(f.origin.y - y0) < 0.01 && f.origin.x > X0 - 0.01 && f.origin.x < X1 + 0.01 && f.origin.z > Z0 - 0.01 && f.origin.z < Z1 + 0.01);
      const nooks = L.nooks.filter(n => Math.abs(n.y0 - y0) < 0.01 && n.x > X0 - 0.01 && n.x < X1 + 0.01 && n.z > Z0 - 0.01 && n.z < Z1 + 0.01)
        .map(n => [Math.min(n.x, n.x + n.sx * n.n), Math.min(n.z, n.z + n.sz * n.n), Math.max(n.x, n.x + n.sx * n.n), Math.max(n.z, n.z + n.sz * n.n)]);
      for (let f = 0; f < st.floors; f++) {
        // World room boxes seen through every window on this floor.
        const boxes = [];
        for (const face of faces) if (f < face.floors) face.cols.forEach((_, i) => {
          const k = (f * L.cols + face.col0 + i) * 4, u0 = P[k], u1 = P[k + 1], d = P[k + 2] % 32;
          const ax = face.origin.x + face.tangent.x * u0 - face.normal.x * d, az = face.origin.z + face.tangent.z * u0 - face.normal.z * d;
          const bx = face.origin.x + face.tangent.x * u1, bz = face.origin.z + face.tangent.z * u1;
          boxes.push([Math.min(ax, bx), Math.min(az, bz), Math.max(ax, bx), Math.max(az, bz)]);
        });
        const same = (a, b) => Math.abs(a[0] - b[0]) < 0.05 && Math.abs(a[1] - b[1]) < 0.05 && Math.abs(a[2] - b[2]) < 0.05 && Math.abs(a[3] - b[3]) < 0.05;
        let bi = 0;
        for (const face of faces) if (f < face.floors) {
          const turn = ((Math.round(face.rotY / (Math.PI / 2)) % 4) + 4) % 4;
          face.cols.forEach((_, i) => {
            const box = boxes[bi++], g = face.col0 + i, k = (f * L.cols + g) * 4;
            const u0 = P[k], u1 = P[k + 1], use = Math.floor((P[k + 2] % 256) / 32), d = P[k + 2] % 32;
            const rmDoor = Math.floor(P[k + 3] / 4194304), s = P.shell.subarray(k * 2, k * 2 + 8);
            // A wing shows the main part's doorway; its own windows check it.
            if (use < 1 || use > 5 || use === 3 || Math.floor(s[7] / 4) % 2) return;
            const F = (turn + s[7] % 4) % 4;
            const zc = ZC[F], xc = [zc[1], -zc[0]];
            const ua = box[0] * xc[0] + box[1] * xc[1], ub = box[2] * xc[0] + box[3] * xc[1];
            const va = box[0] * zc[0] + box[1] * zc[1], vb = box[2] * zc[0] + box[3] * zc[1];
            const rmX0 = Math.min(ua, ub) + 0.12, rmX1 = Math.max(ua, ub) - 0.12, vMin = Math.min(va, vb), W = rmX1 - rmX0;
            if (W <= 2.6) return;
            const dw = use === 1 ? Math.min(2, Math.max(0.9, W - 2.6)) : 0.9;
            const glassL = Math.floor(s[5] / 128) % 128 > 0, glassR = s[6] % 128 > 0;
            for (const s0 of [-1, 1]) {
              let sd = s0;
              if (sd < 0 && glassL && !glassR) sd = 1;
              if (sd > 0 && glassR && !glassL) sd = -1;
              if (rmDoor === 1 && !glassR) sd = 1;
              if (rmDoor === 2 && !glassL) sd = -1;
              const canDoor = rmDoor === 3 || (sd > 0 ? rmDoor === 1 : rmDoor === 2);
              if (!canDoor) continue;
              doors++;
              const e = sd < 0 ? rmX1 - 0.3 : rmX0 + 0.3 + dw;
              for (let t = 0; t <= 6; t++) {
                const u = (e - dw - 0.08) + (dw + 0.16) * t / 6, v = vMin - 0.15;
                const wx = xc[0] * u + zc[0] * v, wz = xc[1] * u + zc[1] * v;
                assert.ok(wx > X0 + 0.02 && wx < X1 - 0.02 && wz > Z0 + 0.02 && wz < Z1 - 0.02, `${kind} ${seed} f${f} c${g} leaves plate`);
                for (const n of nooks) assert.ok(!(wx > n[0] && wx < n[2] && wz > n[1] && wz < n[3]), `${kind} ${seed} f${f} c${g} enters nook`);
                for (const o of boxes) if (!same(o, box)) {
                  assert.ok(!(wx > o[0] + 0.02 && wx < o[2] - 0.02 && wz > o[1] + 0.02 && wz < o[3] - 0.02), `${kind} ${seed} f${f} c${g} doorway hits room [${o.map(v => v.toFixed(1))}]`);
                }
              }
            }
          });
        }
      }
    }
    assert.ok(doors > 0, `${kind} keeps blind-wall doorways`);
  }
});
