# Decodes the meshes of a CS2 .Geometry file.
import sys, os, re, struct, zipfile
sys.path.insert(0, os.path.dirname(__file__))
import geo, meshopt
from compression import zstd


def read_attr(raw, fmt, dim, n):
    if fmt == 0:
        return list(struct.iter_unpack(f'<{dim}f', raw))
    if fmt == 1:
        return list(struct.iter_unpack(f'<{dim}e', raw))
    if fmt == 2:
        return [tuple(c / 255 for c in raw[i * dim:(i + 1) * dim]) for i in range(n)]
    return None


def meshes(d):
    ver, flags, ms, o = geo.parse(d)
    o += sum(m['sc'] for m in ms) * 40
    idx = []
    for m in ms:
        b = d[o:o + m['idx_size']]
        o += m['idx_size']
        idx.append(meshopt.decode_index(zstd.decompress(b) if flags & 1 else b, m['ic']))
    data = [dict() for _ in ms]
    for a in range(14):
        for mi, m in enumerate(ms):
            for aa, f, dim, s in m['attrs']:
                if aa != a:
                    continue
                b = d[o:o + s]
                o += s
                b = zstd.decompress(b) if flags & 1 else b
                size = geo.FMT[f] * dim
                pad = (size + 3) & ~3
                raw = meshopt.decode_vertex(b, m['vc'], pad) if flags & 2 else b
                if pad != size:
                    raw = b''.join(raw[i * pad:i * pad + size] for i in range(m['vc']))
                data[mi][a] = read_attr(raw, f, dim, m['vc'])
    assert o == len(d)
    return [(idx[i], data[i]) for i in range(len(ms))]
