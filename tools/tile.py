# One sheet of the stills in a folder: python3 tools/tile.py <dir> <cols> <cell width>
import sys, glob, os
from PIL import Image
d, cols, w = sys.argv[1], int(sys.argv[2]), int(sys.argv[3])
fs = sorted(glob.glob(os.path.join(d, '[0-9]*.jpg'))); ims = [Image.open(f) for f in fs]
h = int(ims[0].height * w / ims[0].width); rows = -(-len(ims) // cols)
sheet = Image.new('RGB', (cols * w + (cols - 1) * 4, rows * h + (rows - 1) * 4), (255, 0, 80))
for i, im in enumerate(ims): sheet.paste(im.resize((w, h), Image.LANCZOS), ((i % cols) * (w + 4), (i // cols) * (h + 4)))
sheet.save(os.path.join(d, 'sheet.jpg'), quality=78); print(d, len(ims), sheet.size)
