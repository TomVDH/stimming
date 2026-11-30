"""Bakes the fine heights beside the line: near.png, in the toy folder.

Reads raw/grid.npz, raw/route.npz (route.py) and the 4 m height squares.
near.png is 8192 x 192, packed as route.png: R * 256 + G = (metres above the eye + 500) * 10.
Texel (c, r) is route metre (c + 0.5) * L / 8192 at offset t = 4 r + 2 m.
"""
import numpy as np
from PIL import Image
from common import load, local
from frame import Frame, smooth
import dem

cfg, bake, raw, toy = load()
en, ll = local(cfg)
F = Frame(cfg, raw)
g = np.load(raw / 'grid.npz'); ss, s10, NS, L, b = g['ss'], g['s10'], g['pe'].shape[0], float(g['L']), float(g['b'])
r = np.load(raw / 'route.npz'); rel, rail = r['rel'], r['rail']
NS2, NT2 = 8192, 192
s2 = (np.arange(NS2) + 0.5) * L / NS2; t2 = 4 * np.arange(NT2) + 2.0
hN = np.full((NS2, NT2), np.nan, np.float32)
for c0 in range(0, NS2, 512):
    e, n = F.band(s2[c0:c0 + 512], t2)
    la, lo = ll(e.ravel(), n.ravel())
    hN[c0:c0 + 512] = dem.sample(cfg, raw, np.asarray(la), np.asarray(lo), 4).reshape(e.shape)
print(f'no data share {float(np.isnan(hN).mean()) * 100:.1f}%', flush=True)
# Heights relative to the eye, as route.py: 6 m above the smoothed rail level.
relN = hN - np.interp(s2, ss, rail)[:, None] - 6.0
# The real trackbed shows in the fine data at the line itself. Our eye rides 3 m above our track.
# Where the real track stands higher or lower than ours, the band moves to meet it, and eases back by its far edge.
trk = relN[:, 0] + 3.0
corr = np.interp(s2, s10, smooth(np.interp(s10, s2, np.clip(np.nan_to_num(trk), -10, 10)), 250))
print('real track above ours: p5/p50/p95', np.round(np.nanpercentile(trk, [5, 50, 95]), 2), 'correction', np.round(np.percentile(corr, [5, 50, 95]), 2))
wc = np.clip((t2 - 250) / 450, 0, 1); wc = 1 - wc * wc * (3 - 2 * wc)
# Where route.py set the rail on the real track, the band stays where the data puts it.
if 'tpw' in r.files: corr = corr * (1 - np.interp(s2, ss, r['tpw']))
relN = relN - corr[:, None] * wc[None, :]
# Where the fine data has a gap, the coarse map stands in.
iF = (s2 / (L / NS)) % NS; jF = (-8 + np.sqrt(64 + 4 * b * (t2 + 400))) / (2 * b)
i0 = np.floor(iF).astype(int) % NS; fi = (iF - np.floor(iF))[:, None]; j0f = np.floor(jF).astype(int); fj = (jF - j0f)[None, :]
old = (rel[i0][:, j0f] * (1 - fi) + rel[(i0 + 1) % NS][:, j0f] * fi) * (1 - fj) + (rel[i0][:, j0f + 1] * (1 - fi) + rel[(i0 + 1) % NS][:, j0f + 1] * fi) * fj
print('mean abs difference to the coarse map', round(float(np.nanmean(np.abs(relN - old))), 2), 'p95', round(float(np.nanpercentile(np.abs(relN - old), 95)), 2))
relN = np.where(np.isnan(relN), old, relN)
# Roads lie graded, not on every bump: a road takes its own heights smoothed, and its verge eases in over 6 m.
# roads.png (roads.py, which runs first) holds the metres to each road's edge, at twice our columns.
if (toy / 'roads.png').exists():
    from scipy.ndimage import gaussian_filter
    rp = np.asarray(Image.open(toy / 'roads.png')).astype(np.float32)
    rp = (rp[..., 0] if rp.ndim == 3 else rp) / 10 - 4
    h = rp.shape[0] // 2
    rd = np.concatenate([rp[:h], rp[h:]], 1).T
    rd = np.minimum(rd[0::2], rd[1::2])[:NS2]
    edge = np.full((NS2, NT2), 99.0, np.float32); edge[:, :min(h, NT2)] = rd[:, :min(h, NT2)]
    on = (edge < 0).astype(np.float32)
    sg = (3.0, 3.0)
    num = gaussian_filter(relN * on, sg, mode=('wrap', 'nearest')); den = gaussian_filter(on, sg, mode=('wrap', 'nearest'))
    graded = np.where(den > 1e-3, num / np.maximum(den, 1e-3), relN)
    wr = np.clip(1 - edge / 6.0, 0, 1)
    print(f'roads graded: {float(on.mean()) * 100:.1f}% of the band on a road; mean change {float(np.abs((graded - relN) * wr).sum() / max(wr.sum(), 1)):.2f} m', flush=True)
    relN = relN * (1 - wr) + graded * wr
# Cuttings and tunnels: nothing near the line rises above the sill.
relN = np.minimum(relN, (-3.0 + np.maximum(t2 - 25.0, 0) * 0.7)[None, :])
# The ride loops: the last 3 km ease back to the start.
K2 = int(3000 / (L / NS2))
for k in range(K2):
    w = (k + 1) / K2; w = w * w * (3 - 2 * w)
    relN[NS2 - K2 + k] = relN[NS2 - K2 + k] * (1 - w) + relN[0] * w
q2 = np.clip(np.round((relN + 500) * 10), 0, 65535).astype(np.uint16)
im2 = np.zeros((NT2, NS2, 3), np.uint8)
im2[..., 0] = (q2 >> 8).T; im2[..., 1] = (q2 & 255).T
Image.fromarray(im2).save(toy / 'near.png', optimize=True)
print(f'near.png {(toy / "near.png").stat().st_size / 1e6:.2f} MB')
