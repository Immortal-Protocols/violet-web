# The land of the Earth as rows of dots along the parallels, for the globe on the site: python3 tools/landdots.py <land.json> <out.json>
# Reads Natural Earth's land at 1:110 million (public domain) as rings of longitude and latitude, keeps the points of an
# even grid that lie on land, and writes them as [lat, lon, lat, lon, …] in tenths of a degree.
import sys, json, math
src, out = sys.argv[1], sys.argv[2]
rings = json.load(open(src))['land']
def inside(a, lon, lat):
    ins = False; n = len(a); j = n - 2
    for i in range(0, n, 2):
        x1, y1, x2, y2 = a[i], a[i + 1], a[j], a[j + 1]
        if (y1 > lat) != (y2 > lat) and lon < (x2 - x1) * (lat - y1) / (y2 - y1) + x1: ins = not ins
        j = i
    return ins
boxes = [(min(r[0::2]), max(r[0::2]), min(r[1::2]), max(r[1::2])) for r in rings]
STEP = 2.0; pts = []
lat = -86.0; row = 0
while lat <= 86:
    n = max(1, round(360 * math.cos(math.radians(lat)) / STEP))
    for i in range(n):
        lon = -180 + (i + (0.5 if row % 2 else 0)) * 360 / n
        if lon > 180: lon -= 360
        for r, b in zip(rings, boxes):
            if b[0] <= lon <= b[1] and b[2] <= lat <= b[3] and inside(r, lon, lat): pts += [round(lat * 10), round(lon * 10)]; break
    lat += STEP; row += 1
json.dump(pts, open(out, 'w'), separators=(',', ':')); print(len(pts) // 2, 'dots')
