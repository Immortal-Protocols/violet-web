// Editable sprite layers. All measurements are pixels relative to the feet.
// Local +x is the actor's leading hand. The turn is reflected after drawing.
import { Ink, R } from '../src/pixels'
import type { PieceSymbol as Role, Color } from '../lib/chess.js'
import { cast, anchor, type Pose } from './cast'
export function sprite(role: Role, side: Color, a: Pose) {
  const s = new Ink(anchor.w, anchor.h, 2)
  s.ox = anchor.x
  s.oy = anchor.y
  const D = +(side === 'b'),
    L = 1 - D,
    b = a.back,
    g = a.gesture,
    e = a.action
  const c = cast[role],
    robe = 'qkb'.includes(role),
    royal = 'qk'.includes(role)
  const depth = (m: number) => R(m * e)
  const lean = depth(
    {
      look: 2,
      brace: -3,
      offer: 2,
      point: 3,
      lift: -1,
      bow: 6,
      squat: -1,
      puff: 1,
      fall: -9,
      shrug: 0,
      dash: 5,
      wave: 0,
      salute: 1,
      hide: -2,
      lean: -5,
      reach: 5,
      jump: -2,
      idle: 0,
    }[g],
  )
  const crouch = depth(
    {
      look: -1,
      brace: 4,
      offer: 0,
      point: -2,
      lift: -2,
      bow: 5,
      squat: 8,
      puff: -2,
      fall: 12,
      shrug: 0,
      dash: 4,
      wave: 0,
      salute: 1,
      hide: 7,
      lean: 2,
      reach: 2,
      jump: -3,
      idle: 0,
    }[g],
  )
  const x = R(lean * 0.45),
    y = R(-c.hip + a.lift + crouch * 0.67),
    sh = -c.shoulder + a.lift + crouch
  const metal = (u: number, v: number, w: number, h: number) => {
    s.oval(u, v, w, h, D, 1)
    if (D) {
      s.line(u - w + 1, v, u - w + 2, v - 2, 0)
      if (h > 2) s.line(u - 1, v - h + 1, u + 1, v - h + 1, 0)
    }
    s.line(u - 1, v + h - 1, u + 2, v + h - 1, 1)
  }
  // Legs are solved between a moving hip and world-locked toes.
  for (const i of [-1, 1]) {
    const j = i === 1 ? 2 : 0
    const fx = i * c.stance + R(a.feet[j]) * a.face,
      fy = R(a.feet[j + 1])
    const hx = x + i * 3,
      ky = R((fy + y) / 2) - 1,
      kx = R((fx + hx) / 2) + 1 + R(crouch * 0.27)
    s.poly([hx - 2, y - 2, hx + 2, y - 2, kx + 2, ky, fx + 1, fy - 1, fx - 2, fy - 1, kx - 2, ky], 1)
    s.line(hx - 1, y, kx - 1, ky, 0)
    s.poly([fx - 3, fy - 5, fx + 2, fy - 5, fx + 2, fy - 3, fx + 4, fy - 2, fx + 4, fy, fx - 3, fy], D)
    s.line(fx - 2, fy - 4, fx + 1, fy - 4, 0)
    s.line(fx - 2, fy - 1, fx + 3, fy - 1, 1)
    s.put(fx - 2, fy - 2, 0)
  }
  if (robe || role === 'n') {
    const w = c.spread,
      flap = R(a.walk * 2),
      hem = role === 'n' ? y + 4 : -3 + a.lift
    s.poly(
      [
        lean - 6,
        sh - 2,
        lean + 6,
        sh - 2,
        x + w - 1,
        hem - 5,
        x + w + 1,
        hem - 1,
        x + 3,
        hem + 1,
        x - 3,
        hem + 1,
        x - w - 1 + flap,
        hem,
        x - w + flap,
        hem - 6,
      ],
      D,
    )
    s.path([x - w + 1 + flap, hem - 2, x - 2, hem - 1, x + 3, hem - 1, x + w - 1, hem - 3], L)
    for (let i of [-1, 1]) {
      s.line(lean + 4 * i, sh + 2, x + (w - 2) * i, hem - 4, L)
      s.line(x + i * 3, hem - 7, x + i * 4, hem - 3, L)
    }
    if (b && role === 'k') {
      for (let j = 0; j < 3; j++)
        for (let i = -1; i <= 1; i++) {
          let u = x + i * 5 + (j % 2) * 2
          s.put(u, sh + 7 + 4 * j, L)
          s.box(u - 1, sh + 8 + 4 * j, 3, 1, L)
        }
    }
  }
  // Jacket, belt, mantle.
  if (!robe || !b) {
    const w = role === 'r' ? 10 : role === 'p' ? 6 : 7
    s.poly(
      [
        lean - w,
        sh,
        lean + w,
        sh,
        x + w - 1,
        y - 1,
        x + w,
        y + 3,
        x,
        y + 4,
        x - w,
        y + 3,
        x - w + 1,
        y - 1,
      ],
      D,
    )
    s.line(x - w + 2, y - 1, x + w - 2, y - 1, L)
    if (role === 'r') {
      s.line(x - w + 1, y - 6, x + w - 1, y - 6, L)
      s.line(x - 4, y - 9, x - 4, y - 6, L)
      s.line(x + 2, y - 6, x + 2, y - 1, L)
      s.line(x - 1, y - 1, x - 1, y + 3, L)
    } else {
      s.box(x - w + 1, y, w * 2 - 1, 2, 1)
      s.frame(x - 2, y - 1, 5, 4)
      s.box(x - 1, y, 3, 2, 0)
      s.put(x, y)
      if (!b && royal) s.path([lean - 4, sh + 1, x, y - 2, lean + 4, sh + 1], L)
    }
    s.line(x - w + 2, y - 3, x - w + 2, y - 2, L)
  }
  if (role !== 'r') {
    const w = royal ? 10 : 7
    s.poly(
      [
        lean - w + 2,
        sh - 3,
        lean + w - 2,
        sh - 3,
        lean + w,
        sh + 1,
        lean + 3,
        sh + 4,
        lean - 3,
        sh + 4,
        lean - w,
        sh + 1,
      ],
      role === 'k' ? 0 : L,
    )
    s.path([lean - w + 1, sh, lean - 3, sh + 2, lean + 2, sh + 2, lean + w - 1, sh], role === 'k' ? 1 : D)
    if (royal || role === 'b') s.oval(lean, sh + 3, 2, 2, 0, 1)
  }
  // Shoulders, upper arms, elbows, and gauntlets are independent of the head.
  const hands: number[][] = []
  for (const i of [-1, 1]) {
    const shoulder = lean + i * (role === 'r' ? 10 : 7),
      reach = i === 1
    let u = lean + i * (c.spread + 1) + R(a.walk * 3 * i),
      v = y + R(2 * a.walk * i)
    if (reach && (royal || role === 'b')) {
      u += 2
      v -= 3
    }
    if (role === 'n') v -= 3
    const move = (du: number, dv: number) => {
      u += depth(lean + i * du - u)
      v += depth(sh + dv - v)
    }
    if (g === 'shrug') move(15, -3)
    if (g === 'jump' || g === 'fall') move(16, -7)
    if (g === 'hide') move(7, -4)
    if (g === 'lean' || g === 'brace') move(10, 1)
    if (g === 'lift' || (g === 'wave' && reach)) move(13, -11)
    if (g === 'salute' && reach) move(10, -7)
    if (g === 'bow') move(reach ? 4 : 10, 4)
    if (g === 'dash') move(reach ? 12 : 16, reach ? 1 : 5)
    if (g === 'reach') move(reach ? 17 : 6, 2)
    if (g === 'puff') move(12, 5)
    if ((g === 'offer' || g === 'point') && reach) move(17, g === 'point' ? -4 : 1)
    const ku = R((shoulder + u) / 2) + i * 2,
      kv = R((sh + v) / 2) + 3
    // Sweep a square nib around the full elbow path, including the joint.
    for (let w = 2; w >= 1; w--) {
      const col = w === 2 ? 1 : D
      for (let j = -w; j <= w; j++)
        for (let k = -w; k <= w; k++) {
          if (w === 2 && Math.abs(k) + Math.abs(j) === 4) continue
          s.line(shoulder + j, sh + k, ku + j, kv + k, col)
          s.line(ku + j, kv + k, u + j, v + k, col)
        }
    }
    metal(shoulder, sh + 1, role === 'r' ? 5 : 4, 4)
    if (role === 'r') s.line(shoulder - 3, sh + 2, shoulder + 3, sh + 2, L)
    hands.push([u, v])
  }
  let hx = lean + R(c.tilt * (b ? 0.5 : 1)),
    hy = -c.chin + a.lift + crouch + (g === 'bow' ? depth(3) : 0)
  if (g === 'look' || g === 'lean') hx += depth(g === 'lean' ? -2 : 2)
  // Heads have local coordinates with (0,0) just under the chin.
  const baseX = s.ox,
    baseY = s.oy
  s.ox += hx
  s.oy += hy
  const expression = g === 'jump' || g === 'look' || g === 'shrug' || g === 'lean' || g === 'fall'
  function face(w: number, h: number, mask = false) {
    s.poly(
      [-w, -h + 3, -w + 3, -h, w - 3, -h, w, -h + 3, w, -4, w - 2, -1, 3, 0, -3, 0, -w + 2, -2, -w, -5],
      b ? D : mask ? 1 : 0,
    )
    if (b) {
      s.line(-w + 2, -h + 4, -w + 2, -4, L)
      s.line(-w + 3, -2, 3, -1, L)
      return
    }
    const m = mask ? 0 : 1,
      turn = g === 'look' ? 3 : g === 'idle' ? 0 : 2
    for (let i of [-1, 1]) {
      const ex = Math.min(w - 3, turn + i * 3)
      if (a.blink || g === 'bow' || g === 'hide') s.line(ex - 1, -5, ex + 1, -5, m)
      else s.box(ex, role === 'n' ? -7 : role === 'p' ? -5 : -6, 2, expression ? 3 : 2, m)
      if (g === 'brace' || g === 'dash' || g === 'point') s.line(ex + 2 * i, -8, ex, -7, m)
    }
    if (!mask) {
      if (expression) s.box(turn, role === 'p' ? -2 : -3, 2, role === 'p' ? 1 : 2)
      else if (role === 'k') {
        s.stamp(-5, -4, ['   xx xx   ', ' xxxxxxxxx ', 'xxxx   xxxx', 'x         x'])
      } else s.line(turn - 1, -2, turn + 1, -2)
    }
  }
  if (role === 'p') {
    face(7, 11)
    // Kettle hat with an off-centre, knotted tassel.
    s.oval(-2, -16, 3, 3, D, 1)
    s.line(-3, -17, -2, -18, 0)
    s.poly([-9, -8, -8, -12, -5, -15, 2, -15, 6, -13, 8, -9, 9, -8, 9, -7, -9, -7], D)
    s.path([-7, -10, -6, -12, -4, -13, -1, -13], L)
    s.line(4, -13, 6, -10, L)
    s.line(6, -12, 7, -10, L)
    s.box(-10, -9, 21, 3)
    s.line(-9, -8, 8, -8, 0)
    s.line(-7, -9, -4, -9, D ? 0 : 1)
    s.box(-9, -6, 3, 4)
    s.line(-8, -6, -8, -4, 0)
    if (b) {
      s.box(-6, -6, 13, 4, D)
      s.line(-6, -6, 6, -6, 1)
      s.line(-5, -5, 3, -5, L)
      s.put(-5, -3, L)
      s.put(4, -3, L)
    }
  } else if (role === 'r') {
    face(10, 15, true)
    s.poly(
      [
        -12, -10, -12, -18, -7, -18, -7, -15, -3, -15, -3, -18, 3, -18, 3, -15, 7, -15, 7, -18, 12, -18, 12,
        -10, 10, -8, -10, -8,
      ],
      D,
    )
    s.line(-11, -11, 11, -11, L)
    s.line(-6, -14, -6, -11, L)
    s.line(6, -14, 6, -11, L)
    s.line(1, -10, 1, -9, L)
    for (let i of [-10, 0, 10]) s.line(i - 1, -17, i + 1, -17, 0)
    s.box(-9, -3, 19, 3)
    s.line(-8, -2, 8, -2, 0)
    if (b) {
      s.line(-9, -5, 9, -5, L)
      s.line(-4, -7, -4, -5, L)
      s.line(4, -5, 4, -3, L)
    }
  } else if (role === 'n') {
    // Fan plume and hinged visor, visible in both directions.
    const t = R(a.walk * 2)
    s.poly(
      [
        0,
        -13,
        -2,
        -18,
        -6,
        -20,
        -12,
        -19,
        -15,
        -17 + t,
        -18,
        -12 + t,
        -18,
        -19 + t,
        -14,
        -23 + t,
        -7,
        -24,
        -3,
        -23,
        1,
        -20,
        2,
        -14,
      ],
      L,
    )
    s.path([-16, -18 + t, -13, -21 + t, -8, -22, -4, -21, -1, -18], D)
    s.box(-2, -18, 5, 4)
    s.line(-1, -17, 1, -17, 0)
    face(9, 16, true)
    s.poly([-10, -10, -8, -14, -4, -16, 4, -16, 8, -14, 10, -10, 8, -8, -8, -8], D)
    s.path([-7, -12, -4, -14, 0, -14], 0)
    s.line(3, -14, 6, -11, L)
    if (!b) {
      s.poly([-6, -5, 4, -4, 10, -6, 10, -2, 5, 1, -5, 0], D)
      for (let i = -3; i < 9; i += 3) s.line(i, -3, i, -1, L)
      s.line(-5, -9, 10, -9, 0)
    } else {
      s.line(-8, -8, 8, -8, L)
      s.path([-7, -6, -5, -3, 5, -3, 7, -6], L)
    }
    s.oval(-8, -6, 3, 3, D, 1)
    s.put(-8, -6, L)
  } else if (role === 'b') {
    face(7, 12)
    s.poly([-8, -7, -8, -15, -6, -18, -1, -24, 1, -24, 7, -18, 8, -14, 8, -7], D)
    s.line(-7, -9, 7, -9, L)
    s.path([-6, -11, -6, -15, 0, -22], L)
    s.line(6, -18, -1, -12, L)
    s.line(6, -17, 0, -12, L)
    if (!b) s.poly([-7, -3, -3, -1, 3, -1, 7, -4, 6, 0, 1, 5, -2, 5, -6, 1], 0)
    else {
      s.line(-3, -7, -4, 2, L)
      s.line(3, -7, 4, 2, L)
    }
  } else {
    // Hair, hollow coronet and the king's cross.
    if (role === 'q')
      s.poly([-9, -10, -8, -14, 7, -14, 9, -10, 9, -4, 12, 3, 6, 5, 2, 2, -3, 3, -7, 5, -12, 4, -9, -3], L)
    face(8, 14)
    if (role === 'q') {
      if (b) {
        s.poly([-8, -10, 8, -10, 8, -4, 6, 1, 2, 4, -2, 4, -7, 1], L)
        s.path([-6, -8, -5, -3, -3, 0], D)
        s.path([5, -7, 4, -2, 2, 1], D)
        s.line(-1, -7, 0, -2, D)
      } else {
        s.poly([-8, -4, -8, -12, 8, -12, 8, -6, 3, -8, 0, -10, -4, -7], L)
        s.line(-7, -7, -4, -9, D)
      }
      s.poly([-9, -10, -11, -19, -6, -16, -4, -21, 0, -16, 5, -21, 6, -16, 11, -19, 9, -10], D)
      for (let u of [-10, 10, -4, 5]) s.oval(u, Math.abs(u) > 5 ? -19 : -21, 1, 1)
    } else {
      if (!b) s.poly([-8, -3, -4, 0, 4, 0, 8, -3, 7, 1, 3, 4, -4, 4, -7, 1], 0)
      s.oval(0, -14, 10, 7, D, 1)
      s.path([-7, -15, -5, -18, -2, -19], L)
      s.path([5, -18, 7, -16, 7, -12], L)
      s.box(-1, -26, 3, 13)
      s.box(-4, -24, 9, 3)
      s.line(0, -25, 0, -15, 0)
      s.line(-3, -23, 3, -23, 0)
    }
    s.box(-10, -14, 21, 5)
    s.box(-9, -13, 19, 3, 0)
    for (let i of [-7, -4, 4, 7]) s.put(i, -12)
    s.poly([-2, -12, 0, -14, 2, -12, 0, -10], 1)
  }
  s.ox = baseX
  s.oy = baseY
  for (let j = 0; j < 2; j++) {
    const [u, v] = hands[j]
    const show = !['fall', 'jump', 'shrug', 'hide', 'bow'].includes(g)
    if (show && j === 1 && (role === 'b' || royal)) {
      const f = g === 'point' || g === 'offer' ? depth(5) : 0
      let ty = v - (role === 'b' ? 17 : 11) + f
      s.line(u, v + 7, u + f, ty)
      s.line(u + 1, v + 7, u + 1 + f, ty)
      s.line(u, v + 5, u + f, ty, 0)
      if (role === 'b') {
        s.stamp(u + f - 1, ty - 7, [
          '  xxxx ',
          ' xoooox',
          'xoxxxxox',
          'xox  xox',
          'xox xxox',
          'xox xxx ',
          'xox     ',
          'xox     ',
        ])
      } else if (role === 'q') {
        s.stamp(
          u + f - 4,
          ty - 5,
          [
            ' xx   xx ',
            'xoox xoxx',
            'xoooxooox',
            'xooooooox',
            ' xooooox ',
            '  xooox  ',
            '   xox   ',
            '    x    ',
          ],
          1,
          D,
        )
        s.line(u + f - 2, ty - 3, u + f - 1, ty - 3, 0)
      } else {
        s.oval(u + f, ty, 4, 4, L, 1)
        s.line(u + f - 3, ty, u + f + 3, ty, D)
        s.line(u + f, ty - 3, u + f, ty + 3, D)
      }
    }
    metal(u, v, role === 'r' ? 5 : 3, role === 'r' ? 5 : 3)
    if (role === 'r') for (let k = -2; k <= 2; k += 2) s.line(u + k, v + 1, u + k, v + 3, L)
    if (j === 1 && role === 'p' && (g === 'point' || g === 'offer' || g === 'reach'))
      s.box(u + 2, v - 2, 4, 2)
    if (j === 0 && role === 'n' && show) {
      s.poly([u - 7, v - 4, u, v - 6, u + 7, v - 4, u + 6, v + 4, u, v + 10, u - 6, v + 4], D)
      s.path([u - 6, v - 3, u, v - 5, u + 6, v - 3, u + 5, v + 3, u, v + 8, u - 5, v + 3, u - 6, v - 3], L)
      s.box(u - 1, v - 3, 3, 9, L)
      s.box(u - 4, v - 1, 9, 3, L)
    }
  }
  return s
}
