# Pure-Python decoders for the meshoptimizer vertex (v0) and index (v0/v1) codecs.


def _unzig8(v):
    return ((-(v & 1)) ^ (v >> 1)) & 0xFF


def _bytes_group(data, p, out, o, bits):
    if bits == 0:
        for i in range(16):
            out[o + i] = 0
        return p
    if bits == 3:
        out[o:o + 16] = data[p:p + 16]
        return p + 16
    w = 2 if bits == 1 else 4
    nb = 16 * w // 8
    sentinel = (1 << w) - 1
    q = p + nb
    k = 0
    for j in range(nb):
        b = data[p + j]
        for s in range(8 - w, -1, -w):
            v = (b >> s) & sentinel
            if v == sentinel:
                v = data[q]
                q += 1
            out[o + k] = v
            k += 1
    return q


def _decode_bytes(data, p, out, n):
    hs = ((n // 16) + 3) // 4
    h = p
    p += hs
    for i in range(0, n, 16):
        g = i // 16
        bits = (data[h + g // 4] >> ((g % 4) * 2)) & 3
        p = _bytes_group(data, p, out, i, bits)
    return p


def decode_vertex(data, count, size):
    if data[0] & 0xF0 != 0xA0:
        raise ValueError('not a vertex buffer')
    tail = max(32, size)
    last = bytearray(data[len(data) - size:])
    block = min((8192 // size) & ~15, 256)
    out = bytearray(count * size)
    p = 1
    buf = bytearray(256)
    for off in range(0, count, block):
        n = min(block, count - off)
        na = (n + 15) & ~15
        for k in range(size):
            p = _decode_bytes(data, p, buf, na)
            v = last[k]
            base = off * size + k
            for i in range(n):
                v = (_unzig8(buf[i]) + v) & 0xFF
                out[base + i * size] = v
            last[k] = v
    if p != len(data) - tail:
        raise ValueError(f'vertex stream ended at {p}, expected {len(data) - tail}')
    return bytes(out)


def _vbyte(data, p):
    r, s = 0, 0
    while True:
        b = data[p]
        p += 1
        r |= (b & 127) << s
        s += 7
        if b < 128:
            return r, p


def decode_index(data, count):
    if data[0] & 0xF0 != 0xE0:
        raise ValueError('not an index buffer')
    ver = data[0] & 15
    fecmax = 13 if ver >= 1 else 15
    ef = [(0, 0)] * 16
    vf = [0] * 16
    eo = vo = 0
    nxt = last = 0
    code = 1
    p = 1 + count // 3
    aux = len(data) - 16
    out = []

    def pe(a, b):
        nonlocal eo
        ef[eo] = (a, b)
        eo = (eo + 1) & 15

    def pv(v, cond=True):
        nonlocal vo
        vf[vo] = v
        vo = (vo + (1 if cond else 0)) & 15

    def idx(p):
        nonlocal last
        v, p = _vbyte(data, p)
        last = (last + ((v >> 1) ^ -(v & 1))) & 0xFFFFFFFF
        return last, p

    for _ in range(count // 3):
        ct = data[code]
        code += 1
        if ct < 0xF0:
            a, b = ef[(eo - 1 - (ct >> 4)) & 15]
            fec = ct & 15
            if fec < fecmax:
                c = nxt if fec == 0 else vf[(vo - 1 - fec) & 15]
                if fec == 0:
                    nxt += 1
                out += (a, b, c)
                if fec == 0:
                    pv(c)
            else:
                if fec != 15:
                    last = (last + (fec - (fec ^ 3))) & 0xFFFFFFFF
                    c = last
                else:
                    c, p = idx(p)
                out += (a, b, c)
                pv(c)
            pe(c, b)
            pe(a, c)
        else:
            if ct < 0xFE:
                ca = data[aux + (ct & 15)]
                feb, fec = ca >> 4, ca & 15
                a = nxt
                nxt += 1
                b = nxt if feb == 0 else vf[(vo - feb) & 15]
                nxt += feb == 0
                c = nxt if fec == 0 else vf[(vo - fec) & 15]
                nxt += fec == 0
                out += (a, b, c)
                pv(a)
                pv(b, feb == 0)
                pv(c, fec == 0)
            else:
                ca = data[p]
                p += 1
                fea = 0 if ct == 0xFE else 15
                feb, fec = ca >> 4, ca & 15
                a = 0
                if fea == 0:
                    a = nxt
                    nxt += 1
                b = nxt if feb == 0 else vf[(vo - feb) & 15]
                nxt += feb == 0
                c = nxt if fec == 0 else vf[(vo - fec) & 15]
                nxt += fec == 0
                if fea == 15:
                    a, p = idx(p)
                if feb == 15:
                    b, p = idx(p)
                if fec == 15:
                    c, p = idx(p)
                out += (a, b, c)
                pv(a)
                pv(b, feb == 0 or feb == 15)
                pv(c, fec == 0 or fec == 15)
            pe(b, a)
            pe(c, b)
            pe(a, c)
    return out
