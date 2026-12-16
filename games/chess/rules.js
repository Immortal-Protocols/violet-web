const VALUE = { p: 100, n: 320, b: 330, r: 500, q: 900, k: 20000 };
const START = 'rnbqkbnrpppppppp' + '.'.repeat(32) + 'PPPPPPPPRNBQKBNR'; // a8 … h1; capitals are white
const white = (c) => c !== '.' && c === c.toUpperCase(), side = (c) => (c === '.' ? 0 : white(c) ? 1 : -1);
const KNIGHT = [[1, 2], [2, 1], [2, -1], [1, -2], [-1, -2], [-2, -1], [-2, 1], [-1, 2]], KING = [[1, 0], [1, 1], [0, 1], [-1, 1], [-1, 0], [-1, -1], [0, -1], [1, -1]];
const LINES = { b: [[1, 1], [1, -1], [-1, 1], [-1, -1]], r: [[1, 0], [-1, 0], [0, 1], [0, -1]] }; LINES.q = [...LINES.b, ...LINES.r];

// ---------- the rules
/** Is the square attacked by the side `by` (1 white, -1 black)? */
function attacked(b, sq, by) {
  const x = sq % 8, y = sq >> 3, at = (i, j) => (i < 0 || j < 0 || i > 7 || j > 7 ? null : b[j * 8 + i]);
  const is = (c, t) => c && c !== '.' && side(c) === by && c.toLowerCase() === t;
  if (is(at(x - 1, y + by), 'p') || is(at(x + 1, y + by), 'p')) return true;
  if (KNIGHT.some(([dx, dy]) => is(at(x + dx, y + dy), 'n')) || KING.some(([dx, dy]) => is(at(x + dx, y + dy), 'k'))) return true;
  for (const t of ['b', 'r']) for (const [dx, dy] of LINES[t]) { for (let i = x + dx, j = y + dy; ; i += dx, j += dy) { const c = at(i, j); if (c === null) break; if (c === '.') continue; if (is(c, t) || is(c, 'q')) return true; break; } }
  return false;
}
/** Every move the side to play may make. A position is { b: 64 characters, turn, castle: 'KQkq', ep: square or -1 }. */
function moves(pos, legalOnly = true) {
  const { b, turn } = pos, out = [], add = (from, to, extra) => out.push({ from, to, ...extra });
  for (let from = 0; from < 64; from++) {
    const c = b[from]; if (side(c) !== turn) continue;
    const t = c.toLowerCase(), x = from % 8, y = from >> 3, at = (i, j) => (i < 0 || j < 0 || i > 7 || j > 7 ? null : j * 8 + i);
    if (t === 'p') {
      const dy = -turn, one = at(x, y + dy);
      if (one !== null && b[one] === '.') { add(from, one, (y + dy === 0 || y + dy === 7) ? { queen: true } : {}); const two = at(x, y + 2 * dy); if (y === (turn === 1 ? 6 : 1) && b[two] === '.') add(from, two, { double: true }); }
      for (const dx of [-1, 1]) { const to = at(x + dx, y + dy); if (to === null) continue; if (side(b[to]) === -turn) add(from, to, (y + dy === 0 || y + dy === 7) ? { queen: true } : {}); else if (to === pos.ep) add(from, to, { passing: true }); }
    } else if (t === 'n' || t === 'k') {
      for (const [dx, dy] of t === 'n' ? KNIGHT : KING) { const to = at(x + dx, y + dy); if (to !== null && side(b[to]) !== turn) add(from, to); }
      if (t === 'k' && !attacked(b, from, -turn)) { // castling: the squares between are empty and the king does not pass through check
        const row = turn === 1 ? 56 : 0, [ks, qs] = turn === 1 ? ['K', 'Q'] : ['k', 'q'];
        if (pos.castle.includes(ks) && b[row + 5] === '.' && b[row + 6] === '.' && !attacked(b, row + 5, -turn)) add(from, row + 6, { rook: [row + 7, row + 5] });
        if (pos.castle.includes(qs) && b[row + 1] === '.' && b[row + 2] === '.' && b[row + 3] === '.' && !attacked(b, row + 3, -turn)) add(from, row + 2, { rook: [row, row + 3] });
      }
    } else for (const [dx, dy] of LINES[t]) for (let i = x + dx, j = y + dy; ; i += dx, j += dy) { const to = at(i, j); if (to === null || side(b[to]) === turn) break; add(from, to); if (b[to] !== '.') break; }
  }
  if (!legalOnly) return out;
  return out.filter((m) => { const n = play(pos, m); return !attacked(n.b, n.b.indexOf(turn === 1 ? 'K' : 'k'), -turn); });
}
function play(pos, m) {
  const b = [...pos.b], c = b[m.from]; let castle = pos.castle;
  b[m.to] = m.queen ? (pos.turn === 1 ? (m.piece || 'q').toUpperCase() : (m.piece || 'q')) : c; b[m.from] = '.';
  if (m.passing) b[m.to + 8 * pos.turn] = '.';
  if (m.rook) { b[m.rook[1]] = b[m.rook[0]]; b[m.rook[0]] = '.'; }
  if (c === 'K') castle = castle.replace(/[KQ]/g, ''); if (c === 'k') castle = castle.replace(/[kq]/g, '');
  for (const [sq, r] of [[56, 'Q'], [63, 'K'], [0, 'q'], [7, 'k']]) if (m.from === sq || m.to === sq) castle = castle.replace(r, '');
  return { b: b.join(''), turn: -pos.turn, castle, ep: m.double ? (m.from + m.to) / 2 : -1 };
}
const inCheck = (pos) => attacked(pos.b, pos.b.indexOf(pos.turn === 1 ? 'K' : 'k'), -pos.turn);
// ---------- the phone as the other side
// It looks `depth` moves ahead (its own, yours, its own), each side taking the best it can find, and where the last
// of them takes a piece it looks on until the taking is done, so it does not stop in the middle of an exchange.
// What a position is worth to the side to move: its pieces (VALUE), each a little more where it stands well (a knight
// or bishop toward the middle, a pawn the further it has come, a king behind its pawns), minus the other side's.
const MID = [0, 1, 2, 3, 3, 2, 1, 0];
function worthOf(pos) {
  let v = 0;
  for (let i = 0; i < 64; i++) { const c = pos.b[i]; if (c === '.') continue; const s = side(c), t = c.toLowerCase(), x = i % 8, y = i >> 3, ahead = s === 1 ? 7 - y : y;
    let w = VALUE[t];
    if (t === 'p') w += ahead * ahead * 2 + (x > 1 && x < 6 ? ahead * 3 : 0); else if (t === 'n' || t === 'b') w += (MID[x] + MID[y]) * 6 - (ahead === 0 ? 12 : 0); else if (t === 'q') w += (MID[x] + MID[y]) * 2; else if (t === 'r') w += ahead === 6 ? 14 : 0; else if (t === 'k') w += ahead === 0 ? (x < 3 || x > 5 ? 22 : 0) : -18 * Math.min(ahead, 3);
    v += s * w; }
  return v * pos.turn;
}
const order = (pos, list) => list.map((m) => { const hit = pos.b[m.passing ? m.to + 8 * pos.turn : m.to]; return [hit === '.' ? (m.queen ? 800 : 0) : 10 * VALUE[hit.toLowerCase()] - VALUE[pos.b[m.from].toLowerCase()] / 10, m]; }).sort((a, b) => b[0] - a[0]).map((e) => e[1]);
function quiet(pos, alpha, beta, left) { // only the taking of pieces, until there is none or it is no use
  const stand = worthOf(pos); if (stand >= beta || !left) return stand; if (stand > alpha) alpha = stand;
  for (const m of order(pos, moves(pos, false).filter((m) => pos.b[m.to] !== '.' || m.passing || m.queen))) {
    if (pos.b[m.to].toLowerCase() === 'k') return 30000; const v = -quiet(play(pos, m), -beta, -alpha, left - 1);
    if (v >= beta) return v; if (v > alpha) alpha = v; }
  return alpha;
}
function search(pos, depth, alpha, beta) {
  if (!depth) return quiet(pos, alpha, beta, 4);
  let best = -29000 - depth, any = false; // (with no move of its own that does not lose the king, it is mated: the sooner, the worse)
  for (const m of order(pos, moves(pos, false))) {
    if (pos.b[m.to].toLowerCase() === 'k') return 30000; // (the side before left its king to be taken: that was no move)
    const v = -search(play(pos, m), depth - 1, -beta, -alpha); if (v > -29000) any = true;
    if (v > best) best = v; if (best > alpha) alpha = best; if (alpha >= beta) break; }
  return any || inCheck(pos) ? best : 0; // (no move and not in check: stalemate)
}
/** The move the phone makes in this position: the best it finds; among moves it thinks as good, not always the same one. */
function think(pos, depth = 3) {
  let best = null, top = -Infinity; const list = order(pos, moves(pos));
  for (const m of list) { const v = -search(play(pos, m.queen ? { ...m, piece: 'q' } : m), depth - 1, -30001, 30001) + Math.random() * 6; if (v > top) { top = v; best = m; } }
  return best && best.queen ? { ...best, piece: 'q' } : best;
}

export {START as board, moves, play as apply, inCheck as check, think as choose, attacked, worthOf as evaluate, order}
