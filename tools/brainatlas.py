# Reads the slices of the Stanford "MRbrain" scan (8-bit TIFF, one file per slice; public domain, source: University of
# North Carolina) and writes them as one sheet of raw grey bytes: python3 -I tools/brainatlas.py <folder of tif> <out.gray>
# (A small TIFF reader of its own, so that nothing but this file reads the downloaded data.)
import sys, os, struct
src, out = sys.argv[1], sys.argv[2]
def read(path):
    b = open(path, 'rb').read(); e = '<' if b[:2] == b'II' else '>'
    off = struct.unpack(e + 'I', b[4:8])[0]; n = struct.unpack(e + 'H', b[off:off + 2])[0]; tags = {}
    for i in range(n):
        t, typ, cnt, val = struct.unpack(e + 'HHI4s', b[off + 2 + i * 12: off + 14 + i * 12])
        size = {1: 1, 2: 1, 3: 2, 4: 4, 5: 8}.get(typ, 1)
        if size * cnt <= 4: raw = val[:size * cnt]
        else: p = struct.unpack(e + 'I', val)[0]; raw = b[p:p + size * cnt]
        fmt = {1: 'B', 3: 'H', 4: 'I'}.get(typ)
        tags[t] = list(struct.unpack(e + fmt * cnt, raw)) if fmt else raw
    w, h = tags[256][0], tags[257][0]; comp = tags.get(259, [1])[0]; bits = tags.get(258, [8])[0]
    assert comp == 1 and bits == 8, (comp, bits)
    data = b''.join(b[o:o + c] for o, c in zip(tags[273], tags[279]))
    return w, h, data[:w * h], tags.get(262, [1])[0]
files = sorted(f for f in os.listdir(src) if f.endswith('.tif'))
first = read(os.path.join(src, files[0])); w, h = first[0], first[1]
print(len(files), 'slices of', w, 'x', h, 'photometric', first[3])
with open(out, 'wb') as o:
    for f in files:
        ww, hh, d, _ = read(os.path.join(src, f)); assert (ww, hh) == (w, h); o.write(d)
