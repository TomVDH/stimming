"""Places any (route metre, offset) in local metres, as the land map does.

frame.band(ss, tt) returns east and north for every s in ss and t in tt (an len(ss) x len(tt) grid).
Near offsets follow the track; far ones follow a gentler frame, blending from 300 m to 4 km out (grid.py's rule).
"""
import numpy as np

def smooth(a, sig):
    k = int(sig * 3 / 10); w = np.exp(-np.arange(-k, k + 1) ** 2 / (2 * (sig / 10) ** 2)); w /= w.sum()
    return np.convolve(np.pad(a, k, mode='edge'), w, 'valid')

class Frame:
    def __init__(self, cfg, raw):
        g = np.load(raw / 'grid.npz')
        self.s10, self.E10, self.N10, self.L = g['s10'], g['E10'], g['N10'], float(g['L'])
        side = 1.0 if cfg.get('side', 'left') == 'left' else -1.0
        def frame(sig):
            e, n = smooth(self.E10, sig), smooth(self.N10, sig); de, dn = np.gradient(e), np.gradient(n); m = np.hypot(de, dn)
            return e, n, side * -dn / m, side * de / m
        self.FR = [frame(250), frame(3500)]

    def band(self, ss, tt):
        ss, tt = np.asarray(ss, float), np.asarray(tt, float)
        (eN, nN, lxN, lyN), (eF, nF, lxF, lyF) = [[np.interp(ss, self.s10, a) for a in f] for f in self.FR]
        eT, nT = np.interp(ss, self.s10, self.E10), np.interp(ss, self.s10, self.N10)
        wF = np.clip((tt - 300) / 3700, 0, 1); wF = wF * wF * (3 - 2 * wF)
        lx = lxN[:, None] * (1 - wF) + lxF[:, None] * wF; ly = lyN[:, None] * (1 - wF) + lyF[:, None] * wF
        m = np.hypot(lx, ly)
        return eT[:, None] * (1 - wF) + eF[:, None] * wF + lx / m * tt, nT[:, None] * (1 - wF) + nF[:, None] * wF + ly / m * tt


def to_route(raw, cx, cy, tmax=6000):
    """Route metre s, offset t and the fit error in metres for points (cx, cy) in local metres, by Newton steps on the route grid."""
    g = np.load(raw / 'grid.npz'); pe, pn, tj, ss = g['pe'], g['pn'], g['tj'], g['ss']
    NS, NT = pe.shape
    cx, cy = np.asarray(cx, float), np.asarray(cy, float)
    def fwd(i, j):
        i = np.clip(i, 0, NS - 1.001); j = np.clip(j, 0, NT - 1.001)
        i0 = np.floor(i).astype(int); j0 = np.floor(j).astype(int); fi = i - i0; fj = j - j0
        f = lambda A: A[i0, j0] * (1 - fi) * (1 - fj) + A[i0 + 1, j0] * fi * (1 - fj) + A[i0, j0 + 1] * (1 - fi) * fj + A[i0 + 1, j0 + 1] * fi * fj
        return f(pe), f(pn)
    from scipy.spatial import cKDTree
    jmax = int(np.searchsorted(tj, tmax)) + 1
    si, sj = np.meshgrid(np.arange(0, NS, 8), np.arange(0, jmax, 4), indexing='ij')
    _, m = cKDTree(np.stack([pe[si, sj].ravel(), pn[si, sj].ravel()], 1)).query(np.stack([cx, cy], 1))
    I = si.ravel()[m].astype(float); J = sj.ravel()[m].astype(float)
    for _ in range(8):
        e0, n0 = fwd(I, J); e1, n1 = fwd(I + 0.5, J); e2, n2 = fwd(I, J + 0.5)
        a11, a21, a12, a22 = (e1 - e0) / 0.5, (n1 - n0) / 0.5, (e2 - e0) / 0.5, (n2 - n0) / 0.5
        det = a11 * a22 - a12 * a21; det = np.where(np.abs(det) < 1e-9, 1e-9, det)
        rx, ry = cx - e0, cy - n0
        I = I + (a22 * rx - a12 * ry) / det; J = J + (-a21 * rx + a11 * ry) / det
    e0, n0 = fwd(I, J)
    return np.interp(I, np.arange(NS), ss), np.interp(J, np.arange(NT), tj), np.hypot(e0 - cx, n0 - cy)
