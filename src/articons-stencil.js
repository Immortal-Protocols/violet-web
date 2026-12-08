// (round 185, the owner: "the stencil ones have slightly weird spacing … like these" (Messages, Camera, Clock, Calendar), and the Dots game
// "just make it a spaceship icon in each of the styles") Faceplate drew stencil pieces for thirteen pictures (STEN in art.js); the others were
// its row-by-row fallback (fat strokes along the bitmap's runs: the beaded look). Here the rest are drawn by the same rule as STEN: pieces of
// one width (2 on a 24 grid, round ends), level, upright or at 45°, broken wherever they would meet.
const G = 2;   // the break at a corner
const rect = (x0, y0, x1, y1) => [[x0 + G, y0, x1 - G, y0], [x1, y0 + G, x1, y1 - G], [x0 + G, y1, x1 - G, y1], [x0, y0 + G, x0, y1 - G]];
// an eight-sided ring with level, upright and 45° sides, each side short of the corners by a break
const ring = (cx, cy, r) => { const v = Array.from({ length: 8 }, (_, k) => { const a = ((22.5 + 45 * k) * Math.PI) / 180; return [cx + r * Math.cos(a), cy + r * Math.sin(a)]; }), b = 0.75;
  return v.map(([ax, ay], k) => { const [bx, by] = v[(k + 1) % 8], dx = bx - ax, dy = by - ay, l = Math.hypot(dx, dy), u = Math.min(0.45, b / l); return [ax + dx * u, ay + dy * u, bx - dx * u, by - dy * u]; }); };
const dot = (x, y) => [x, y, x, y];
const rays = (cx, cy, r0, r1, n = 8, off = 0) => Array.from({ length: n }, (_, k) => { const a = ((off + (360 / n) * k) * Math.PI) / 180, c = Math.cos(a), s = Math.sin(a); return [cx + c * r0, cy + s * r0, cx + c * r1, cy + s * r1]; });
export const SHIP = [[11, 4, 9, 6], [13, 4, 15, 6], [9, 8.5, 9, 15.5], [15, 8.5, 15, 15.5], dot(12, 10.5), [8.2, 17.6, 6, 19.8], [15.8, 17.6, 18, 19.8], [10.5, 18, 13.5, 18], [12, 20.6, 12, 21.6]];
export const SITE_STEN = {
  weather: [...ring(12, 12, 4.4), ...rays(12, 12, 7.6, 10, 8, 0)],
  messages: [[6, 5, 18, 5], [20, 7, 20, 15], [10, 17, 18, 17], [4, 7, 4, 15], [5, 20.5, 7.6, 17.9], dot(8.5, 11), dot(12, 11), dot(15.5, 11)],
  camera: [...rect(3, 7, 21, 19), [9, 4.5, 15, 4.5], ...ring(12, 13, 3.8)],
  clock: [...ring(12, 12, 9), [12, 7, 12, 11.5], [13.6, 13.6, 15.8, 15.8]],
  calendar: [...rect(4, 5, 20, 20), [6.5, 9.5, 17.5, 9.5], [8, 2.5, 8, 3], [16, 2.5, 16, 3], [14, 15.5, 16, 15.5]],
  dice: [...rect(3, 3, 21, 21), dot(8, 8), dot(16, 8), dot(12, 12), dot(8, 16), dot(16, 16)],
  missions: [[6, 4, 6, 21], [8.5, 4, 17.5, 4], [19.5, 6, 19.5, 10], [8.5, 12, 17.5, 12], [4, 21, 8, 21]],
  moonlander: [[10, 4.5, 14, 4.5], ...rect(7, 7.5, 17, 14), [8.4, 16, 5.6, 18.8], [15.6, 16, 18.4, 18.8], [3, 20.5, 6.4, 20.5], [17.6, 20.5, 21, 20.5], [11, 17, 13, 17]],
  hypernova: [...ring(12, 12, 3.2), [12, 2.5, 12, 6], [12, 18, 12, 21.5], [2.5, 12, 6, 12], [18, 12, 21.5, 12], [6, 6, 7.6, 7.6], [18, 6, 16.4, 7.6], [6, 18, 7.6, 16.4], [18, 18, 16.4, 16.4]],
  orbit: [...ring(12, 12, 3.4), [6, 7.5, 18, 7.5], [6, 16.5, 18, 16.5], [3.2, 10.6, 4.6, 9.2], [3.2, 13.4, 4.6, 14.8], [20.8, 10.6, 19.4, 9.2], [20.8, 13.4, 19.4, 14.8]],
  stack: [[8.5, 5, 15.5, 5], [6, 11, 18, 11], [3.5, 17, 20.5, 17], [3.5, 20.5, 20.5, 20.5]],
  bastion: [[5, 3, 5, 6], [10, 3, 10, 6], [14, 3, 14, 6], [19, 3, 19, 6], [5, 9, 19, 9], [5, 11, 5, 20], [19, 11, 19, 20], [10, 14, 10, 20], [14, 14, 14, 20], [11.5, 12.5, 12.5, 12.5]],
  skybreak: [[12, 3.5, 7, 8.5], [12, 3.5, 17, 8.5], [5, 12, 5, 19], [19, 12, 19, 19], [9, 14, 9, 20], [15, 14, 15, 20], [11, 11, 13, 11]],
  violetcity: [[9, 3, 15, 3], [9, 5, 9, 21], [15, 5, 15, 21], [3, 10, 6, 10], [3, 12, 3, 21], [18, 7, 21, 7], [21, 9, 21, 21], [11.5, 8, 12.5, 8], [11.5, 12, 12.5, 12], [11.5, 16, 12.5, 16]],
  scorekeeper: [[5, 6, 9, 6], [5, 18, 9, 18], [3, 8, 3, 16], [11, 8, 11, 16], [15, 8, 17.5, 5.5], [17.5, 5.5, 17.5, 18.5], [15, 18.5, 20, 18.5]],
  dots: SHIP,
};
// the spaceship for the slit and the marker: a bitmap of sixteen and a path on a hundred, drawn through Faceplate's own slit and rough
export const SHIP_ROWS = ['................', '.......##.......', '......####......', '......####......', '.....######.....', '.....##..##.....', '.....##..##.....', '.....######.....', '.....######.....', '....########....', '...##########...', '..###.####.###..', '..##..####..##..', '......#..#......', '.......##.......', '................'];
export const SHIP_PATH = { d: 'M50 9 C41 20 37 33 37 58 L63 58 C63 33 59 20 50 9 Z M37 48 L24 68 L37 64 M63 48 L76 68 L63 64 M45 58 L45 68 M55 58 L55 68', dots: [[50, 34, 6], [50, 80, 3]] };
