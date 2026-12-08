// The flag's cloth in the wind (round 40, the owner: "make the mission flag always move in the wind; also make the wave
// move like this for the hand-sketched icons"). One cloth, drawn as a polyline that a travelling wave runs along, held
// still at the pole and freest at the far edge. Every phase has the same commands, so an SVG can morph between them.
//   cloth(phase, { x0, x1, top, bottom, amp, n }) → an SVG path, closed
import { INTERACTIONS } from '../../os/interactions.js';
const F = INTERACTIONS.flag;
export function cloth(phase, { x0 = 6, x1 = 19.5, top = 4.5, bottom = 13, amp = F.amp, n = 6 } = {}) {
  const r = (v) => Math.round(v * 100) / 100, w = x1 - x0, k = (Math.PI * 2 * F.wavelengths) / w;
  const at = (x, lag) => { const u = (x - x0) / w; return amp * Math.pow(u, 0.7) * Math.sin(k * (x - x0) - phase - lag); };
  const T = [], B = [];
  for (let i = 0; i <= n; i++) { const x = x0 + (w * i) / n, sq = 1 - 0.06 * ((x - x0) / w) * Math.cos(phase); T.push([x, top + at(x, 0)]); B.push([x, bottom * sq + top * (1 - sq) + at(x, 0.5)]); }
  // each edge as one smooth curve through its points (Catmull-Rom as cubic Béziers), the far edge straight
  const smooth = (P) => P.slice(1).map((p2, i) => { const p0 = P[Math.max(0, i - 1)], p1 = P[i], p3 = P[Math.min(P.length - 1, i + 2)];
    return `C${r(p1[0] + (p2[0] - p0[0]) / 6)} ${r(p1[1] + (p2[1] - p0[1]) / 6)} ${r(p2[0] - (p3[0] - p1[0]) / 6)} ${r(p2[1] - (p3[1] - p1[1]) / 6)} ${r(p2[0])} ${r(p2[1])}`; }).join('');
  B.reverse();
  return `M${r(T[0][0])} ${r(T[0][1])}${smooth(T)}L${r(B[0][0])} ${r(B[0][1])}${smooth(B)}Z`;
}
/** frames of the cloth over one period */
export const clothFrames = (frames, o) => Array.from({ length: frames }, (_, i) => cloth((i / frames) * Math.PI * 2, o));
/** the cloth as an SVG path that waves for ever (SMIL: it runs without any script, in every icon of a vector set) */
export const wavingPath = (o, attrs = '', dur = F.period) => { const f = clothFrames(F.phases, o); return `<path d="${f[0]}"${attrs}><animate attributeName="d" dur="${dur}s" repeatCount="indefinite" values="${[...f, f[0]].join(';')}"/></path>`; };
