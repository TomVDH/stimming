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
