// (violet-site round 221) the owner's Christmas tree, copied as is from Faceplate (src/icons/flag.js, 8 Dec): it is the OS's own drawing
/** (8 Dec, the owner: "an icon of a Christmas tree flowing in the wind, in the rough marker style") the tree on 100: a star, three
 *  tiers, a trunk. The wind bends it from the trunk up (more the higher), and the tips of its tiers flutter a little behind. */
export function treeFrames(frames = 10) {
  const r = (v) => Math.round(v * 10) / 10, out = [];
  const L = [[50, 17], [33, 39], [42, 38], [25, 61], [36, 60], [15, 84]], R = L.map(([x, y]) => [100 - x, y]).reverse(), base = [[22, 77], [78, 77]];
  for (let i = 0; i < frames; i++) {
    const ph = (i / frames) * Math.PI * 2, w = Math.sin(ph), bend = (y) => 8 * w * ((84 - y) / 67) ** 1.6 + 2.4;
    const tip = (x, y, k) => [x + bend(y) + 1.6 * Math.sin(ph * 2 + y * 0.18 + k), y + 0.8 * Math.cos(ph + y * 0.1)];
    const pts = [...L.map(([x, y], k) => (k % 2 ? [x + bend(y), y] : tip(x, y, k))), ...R.map(([x, y], k) => (k % 2 === 0 && k < 5 ? tip(x, y, k + 3) : [x + bend(y), y]))];
    const tree = `M${pts.map(([x, y]) => `${r(x)} ${r(y)}`).join('L')}Z`;
    const sx = 50 + bend(6), sy = 9 + 0.6 * Math.cos(ph);
    const star = `M${r(sx)} ${r(sy - 6)}L${r(sx + 1.8)} ${r(sy - 1.2)}L${r(sx + 6)} ${r(sy - 1)}L${r(sx + 2.6)} ${r(sy + 1.8)}L${r(sx + 3.8)} ${r(sy + 6.4)}L${r(sx)} ${r(sy + 3.6)}L${r(sx - 3.8)} ${r(sy + 6.4)}L${r(sx - 2.6)} ${r(sy + 1.8)}L${r(sx - 6)} ${r(sy - 1)}L${r(sx - 1.8)} ${r(sy - 1.2)}Z`;
    const g = (y0) => { const a = [31, y0], b = [69, y0 - 6]; return `M${r(a[0] + bend(y0))} ${r(a[1])}Q${r(50 + bend(y0 + 3))} ${r(y0 + 6)} ${r(b[0] + bend(y0 - 5))} ${r(b[1])}`; }; // a garland swung across each tier
    // a bauble hangs where the garland dips: a circle of four curves (the rough hands move every number of a path, so no arcs)
    const ball = (x, y) => { const X = x + bend(y), Y = y + 2.4, q = 2.4, k = q * 0.55; return `M${r(X - q)} ${r(Y)}C${r(X - q)} ${r(Y - k)} ${r(X - k)} ${r(Y - q)} ${r(X)} ${r(Y - q)}C${r(X + k)} ${r(Y - q)} ${r(X + q)} ${r(Y - k)} ${r(X + q)} ${r(Y)}C${r(X + q)} ${r(Y + k)} ${r(X + k)} ${r(Y + q)} ${r(X)} ${r(Y + q)}C${r(X - k)} ${r(Y + q)} ${r(X - q)} ${r(Y + k)} ${r(X - q)} ${r(Y)}`; };
    out.push(`${star} ${tree} ${g(50)} ${g(73)} ${ball(42, 53)} ${ball(58, 76)} ${ball(52, 31)} M46 84L46 94L54 94L54 84`);
  }
  return out;
}
