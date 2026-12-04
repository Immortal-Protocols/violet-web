# The head as cuts across it (seen from above, nose up), one sheet of tiles for the opening of the site:
#   python3 -I tools/headatlas.py <site-packages with PIL> research/brain/volume.gray public/scan/head.jpg
# The scan is 99 slices from ear to ear, each 256 x 256 (1 mm in the slice, 2 mm between slices). A cut across is built
# from one row of every slice, brought to true proportion, enlarged with a soft kernel, and cleaned: the two halves of
# the study are brought to one brightness, the scan's own noise round the head is taken out, thin stray pieces (what is
# left of the scalp) are removed and the outline is let fall off softly instead of ending in a hard cut.
import sys; sys.path.append(sys.argv[1])
from PIL import Image, ImageFilter, ImageChops, ImageEnhance
src, out = sys.argv[2], sys.argv[3]
b = open(src, 'rb').read(); N, S = 99, 256
GRID, TILE, LEVELS = 8, 512, 64
R0, R1 = 47.0, 160.0                       # from the crown down to the eyes and the cerebellum (below that the scan is cut)
MID, EXTRA = 55.5, 12                       # the study ends a little short at one ear: the other side's outermost slices stand in, mirrored
ORDER = list(range(N)) + [int(2 * MID - k) for k in range(N, N + EXTRA)]
WIDE = int(round(len(ORDER) * 1.55 * 2))    # 1.55 mm between slices, 2 px per mm
def row(r):                                # one row of every slice: an image 256 wide (front to back), 99 tall (ear to ear)
    data = bytearray()
    for k in ORDER:
        g = 1.17 if k <= 55 else 1.0
        seg = b[k * S * S + r * S: k * S * S + (r + 1) * S]
        data += bytes(min(255, int(v * g)) for v in seg) if g != 1.0 else seg
    return Image.frombytes('L', (S, len(ORDER)), bytes(data))
cache = {}
def level(rf, strong=0.0):
    r0 = int(rf); f = rf - r0
    for r in (r0, r0 + 1):
        if r not in cache: cache[r] = row(r)
    im = Image.blend(cache[r0], cache[r0 + 1], f)
    im = im.transpose(Image.Transpose.TRANSPOSE)                      # 99 wide (ear to ear), 256 tall (nose at the top)
    im = im.filter(ImageFilter.GaussianBlur(0.6))
    big = im.resize((WIDE, 512), Image.Resampling.BICUBIC)            # true proportion, 2 px per mm
    # the head's own shape: what is bright enough, opened (thin pieces go), then let fall off softly
    t = big.point(lambda v: 255 if v > 26 else 0); m = t.filter(ImageFilter.MinFilter(9)).filter(ImageFilter.MaxFilter(13))
    if strong > 0: m = Image.blend(m, t.filter(ImageFilter.MinFilter(21)).filter(ImageFilter.MaxFilter(27)), strong)   # above the eyes: what is left of the scalp goes, the brain stays
    m = m.filter(ImageFilter.GaussianBlur(5))
    m = m.point(lambda v: min(255, int(max(0, v - 40) * 1.6)))
    big = big.point(lambda v: max(0, int((v - 9) * 1.06)))            # the scan's noise floor
    big = ImageChops.multiply(big, m)
    big = big.filter(ImageFilter.UnsharpMask(radius=2.2, percent=70, threshold=2))
    big = ImageEnhance.Contrast(big).enhance(1.12)
    tile = Image.new('L', (TILE, TILE), 0); tile.paste(big, ((TILE - WIDE) // 2, 0)); return tile
sheet = Image.new('L', (GRID * TILE, GRID * TILE), 0)
for i in range(LEVELS):
    sheet.paste(level(R0 + (R1 - R0) * i / (LEVELS - 1), max(0.0, min(1.0, (35 - i) / 5.0))), ((i % GRID) * TILE, (i // GRID) * TILE))
sheet.save(out, quality=84, optimize=True)
prev = Image.new('L', (4 * 512, 2 * 512), 0)
for j, i in enumerate([0, 9, 18, 27, 36, 45, 54, 63]): prev.paste(sheet.crop(((i % GRID) * TILE, (i // GRID) * TILE, (i % GRID + 1) * TILE, (i // GRID + 1) * TILE)), ((j % 4) * 512, (j // 4) * 512))
prev.save('research/brain/levels.jpg', quality=85); print('written', out)
