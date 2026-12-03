# Contact sheets of a reference's scroll pictures: python3 tools/sheet.py <name> [per_sheet] [cols]
import sys, glob, os
from PIL import Image
name = sys.argv[1]; per = int(sys.argv[2]) if len(sys.argv) > 2 else 6; cols = int(sys.argv[3]) if len(sys.argv) > 3 else 2
root = os.path.join(os.path.dirname(__file__), '..', 'research', 'refs', name)
shots = sorted(f for f in glob.glob(os.path.join(root, '[0-9][0-9].jpg')))
w = 1440 // cols
for s in range(0, len(shots), per):
    ims = [Image.open(f) for f in shots[s:s + per]]
    h = int(ims[0].height * w / ims[0].width); rows = -(-len(ims) // cols)
    sheet = Image.new('RGB', (cols * w + (cols - 1) * 6, rows * h + (rows - 1) * 6), (255, 0, 80))
    for i, im in enumerate(ims):
        sheet.paste(im.resize((w, h), Image.LANCZOS), ((i % cols) * (w + 6), (i // cols) * (h + 6)))
    sheet.save(os.path.join(root, 'sheet-%d.jpg' % (s // per)), quality=72)
print(name, len(shots))
