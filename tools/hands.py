# Put the system's own screen on the handset in a picture where the screen is plain green:
#   python3 tools/hands.py <green picture> <screen.png> <out.jpg> [mono]
# The green is found, its four corners taken, the screen bent to them, and the green that spilled onto fingers taken out.
import sys
from PIL import Image, ImageFilter, ImageChops, ImageOps

src, scr, out = sys.argv[1], sys.argv[2], sys.argv[3]; mono = len(sys.argv) > 4
im = Image.open(src).convert('RGB'); W, H = im.size
r, g, b = im.split()
# green where g is high and well above red and blue
m = Image.eval(ImageChops.subtract(g, ImageChops.lighter(r, b)), lambda v: 255 if v > 60 else 0)
m = m.filter(ImageFilter.MinFilter(5)).filter(ImageFilter.MaxFilter(5))
small = m.resize((W // 4, H // 4), Image.NEAREST); px = small.load(); sw, sh = small.size
pts = [(x, y) for y in range(sh) for x in range(sw) if px[x, y]]
if len(pts) < 200: sys.exit('no green screen found in ' + src)
tl = min(pts, key=lambda p: p[0] + p[1]); br = max(pts, key=lambda p: p[0] + p[1]); tr = max(pts, key=lambda p: p[0] - p[1]); bl = min(pts, key=lambda p: p[0] - p[1])
quad = [(x * 4 + 2, y * 4 + 2) for x, y in (tl, tr, br, bl)]
cx = sum(p[0] for p in quad) / 4; cy = sum(p[1] for p in quad) / 4
quad = [(cx + (x - cx) * 1.035, cy + (y - cy) * 1.022) for x, y in quad]   # the corners are round: the true ones lie a little further out
s = Image.open(scr).convert('RGB'); w, h = s.size
def coeffs(dst, srcp):   # the eight numbers that carry a point of the picture back to a point of the screen
    A = []
    for (x, y), (u, v) in zip(dst, srcp): A.append([x, y, 1, 0, 0, 0, -u * x, -u * y, u]); A.append([0, 0, 0, x, y, 1, -v * x, -v * y, v])
    n = 8
    for i in range(n):
        p = max(range(i, n), key=lambda k: abs(A[k][i])); A[i], A[p] = A[p], A[i]
        for k in range(n):
            if k != i:
                f = A[k][i] / A[i][i]
                for j in range(i, n + 1): A[k][j] -= f * A[i][j]
    return [A[i][n] / A[i][i] for i in range(n)]
warped = s.transform((W, H), Image.PERSPECTIVE, coeffs(quad, [(0, 0), (w, 0), (w, h), (0, h)]), Image.BICUBIC)
alpha = m.filter(ImageFilter.MaxFilter(3)).filter(ImageFilter.GaussianBlur(1.4))
# green spill: wherever green still leads outside the screen, bring it down to the other two
lead = ImageChops.lighter(r, b); g2 = ImageChops.darker(g, Image.eval(lead, lambda v: min(255, int(v * 1.04) + 2)))
base = Image.merge('RGB', (r, g2, b))
# the screen is a lamp: a little of its light is kept, and a soft sheen from the picture's own light laid over it
res = Image.composite(warped, base, alpha)
if mono: res = Image.blend(res, ImageOps.grayscale(res).convert('RGB'), 0.86)
res.thumbnail((1500, 1900), Image.LANCZOS); res.save(out, quality=86)
print(out, res.size, 'corners', [(int(x), int(y)) for x, y in quad])
