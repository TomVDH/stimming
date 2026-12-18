# Reads a Cities: Skylines II .Geometry file and prints its layout.
import struct, sys

# Unity VertexAttributeFormat byte sizes.
FMT = {0: 4, 1: 2, 2: 1, 3: 1, 4: 2, 5: 2, 6: 1, 7: 1, 8: 2, 9: 2, 10: 4, 11: 4}
NAMES = ['pos', 'nrm', 'tan', 'col'] + [f'uv{i}' for i in range(8)] + ['bw', 'bi']


def parse(d):
    ver, n, flags = struct.unpack_from('<HII', d, 0)
    o, meshes = 10, []
    for _ in range(n):
        fmts, dims = struct.unpack_from('<QI', d, o)
        sizes = struct.unpack_from('<14i', d, o + 12)
        idx_size, mflags, vc, ic, sc = struct.unpack_from('<iIiii', d, o + 68)
        attrs = []
        for a in range(14):
            f = (fmts >> (4 * a)) & 0xF
            if f == 0xF:
                continue
            dim = ((dims >> (2 * a)) & 3) + 1
            attrs.append((a, f, dim, sizes[a]))
        meshes.append(dict(attrs=attrs, idx_size=idx_size, flags=mflags, vc=vc, ic=ic, sc=sc))
        o += 88
    return ver, flags, meshes, o


if __name__ == '__main__':
    d = open(sys.argv[1], 'rb').read()
    ver, flags, meshes, o = parse(d)
    print('ver', ver, 'flags', flags, 'meshes', len(meshes), 'header end', o, 'file', len(d))
    for m in meshes:
        print(m['vc'], 'verts', m['ic'], 'idx', m['sc'], 'sub', 'idxbytes', m['idx_size'], 'flags', m['flags'],
              [(NAMES[a], f, dim, s, FMT[f] * dim * m['vc']) for a, f, dim, s in m['attrs']])
