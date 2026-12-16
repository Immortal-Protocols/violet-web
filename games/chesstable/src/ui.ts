import type { Game, Menu } from './game'
import { roles, cast } from '../art/cast'
import { scripts } from '../art/scenes'
import { Ink, R, W } from './pixels'
import { label, width } from '../art/font'
import { field, standing } from './render'
import { colour } from './chess'
import type { Square } from '../lib/chess.js'
const icon: Record<string, string[]> = {
  logo: [
    '     xx     ',
    '  x xxxx x  ',
    ' xx  xx  xx ',
    ' xxxxxxxxxx ',
    '  x      x  ',
    '  xxxxxxxx  ',
    '   xxxxxx   ',
    '   xxxxxx   ',
    '  xxxxxxxx  ',
    ' x        x ',
    'xxxxxxxxxxxx',
  ],
  undo: [
    '    x      ',
    '   xx      ',
    '  xxxxxxx  ',
    ' xxxxxxxxx ',
    '  x     xxx',
    '   x     xx',
    '         xx',
    '        xx ',
    '     xxxx  ',
  ],
  clip: [
    'xxxxxxxxxxx',
    'x x     x x',
    'xxx  x  xxx',
    'x x  xx x x',
    'xxx  xxx xx',
    'x x  xx x x',
    'xxx  x  xxx',
    'x x     x x',
    'xxxxxxxxxxx',
  ],
  audio: [
    '    x   x  ',
    '   xx    x ',
    '  xxx x   x',
    'xxxxx  x  x',
    'xxxxx  x  x',
    'xxxxx  x  x',
    '  xxx x   x',
    '   xx    x ',
    '    x   x  ',
  ],
  mute: [
    '    x      ',
    '   xx      ',
    '  xxx x   x',
    'xxxxx  x x ',
    'xxxxx   x  ',
    'xxxxx  x x ',
    '  xxx x   x',
    '   xx      ',
    '    x      ',
  ],
  fast: [
    'x    x    ',
    'xx   xx   ',
    'xxx  xxx  ',
    'xxxx xxxx ',
    'xxxxxxxxxx',
    'xxxx xxxx ',
    'xxx  xxx  ',
    'xx   xx   ',
    'x    x    ',
  ],
  skip: [
    'xx      xx',
    'xxx     xx',
    'xxxxx   xx',
    'xxxxxx  xx',
    'xxxxxxxxxx',
    'xxxxxx  xx',
    'xxxxx   xx',
    'xxx     xx',
    'xx      xx',
  ],
  play: ['xx     ', 'xxx    ', 'xxxxx  ', 'xxxxxx ', 'xxxxxxx', 'xxxxxx ', 'xxxxx  ', 'xxx    ', 'xx     '],
  pause: [
    'xxx  xxx',
    'xxx  xxx',
    'xxx  xxx',
    'xxx  xxx',
    'xxx  xxx',
    'xxx  xxx',
    'xxx  xxx',
    'xxx  xxx',
    'xxx  xxx',
  ],
  people: [
    '  xxx   xxx  ',
    ' xxxxx xxxxx ',
    ' xxxxx xxxxx ',
    '  xxx   xxx  ',
    '             ',
    ' xxxxx xxxxx ',
    'xxxxxxx xxxxx',
    'xxxxxxx xxxxx',
    'xxxxxxx xxxxx',
  ],
  cpu: [
    'xxxxxxxxxxxxx',
    'x           x',
    'x  xx   xx  x',
    'x           x',
    'x   xxxxx   x',
    'x           x',
    'xxxxxxxxxxxxx',
    '     xxx     ',
    '  xxxxxxxxx  ',
  ],
  pawn: [
    '    xxx    ',
    '   xxxxx   ',
    '   xxxxx   ',
    '    xxx    ',
    '  xxxxxxx  ',
    '    xxx    ',
    '   xxxxx   ',
    '   xxxxx   ',
    '  xxxxxxx  ',
    ' xxxxxxxxx ',
    ' xxxxxxxxx ',
  ],
}
function symbol(p: Ink, x: number, y: number, id: string, c = 1) {
  const rows = icon[id]
  p.stamp(x, y - Math.floor(rows.length / 2), rows, c)
}
export function view(a: Game) {
  const m = a.match,
    h = m.history,
    last = h.at(-1),
    pb = a.playback,
    d = a.demo
  const frame = pb?.scene.frames[pb.frame]
  const marks: Parameters<typeof field>[1] = []
  if (!pb) {
    if (last && !a.selected) marks.push([last.from, 'last'], [last.to, 'last'])
    if (a.hover) marks.push([a.hover, 'hover'])
    if (a.selected) {
      marks.push([a.selected, 'source'])
      for (const move of a.legal) marks.push([move.to, move.captured ? 'take' : 'move'])
    }
    if (m.check) marks.push([m.check, 'check'])
  }
  const p = field(frame?.actors || m.roster.map(standing), marks, pb ? undefined : a.hits)
  a.buttons = []
  function button(
    id: string,
    title: string,
    x: number,
    y: number,
    w: number,
    h: number,
    fn: () => void,
    options: {
      ico?: string
      active?: boolean
      off?: boolean
      drop?: boolean
      b?: number
      align?: boolean
      text?: string
    } = {},
  ) {
    const { ico, active, off, drop, align, b = 1, text = title } = options
    const inv = !!active || (!off && a.hot === id),
      c = inv ? 0 : 1
    const mid = y + Math.floor(h / 2)
    if (inv) p.box(x, y, w, h)
    const size = (ico ? icon[ico][0].length + (text ? 5 : 0) : 0) + width(text, b) + (drop ? 11 : 0)
    let u = align ? x + 8 : x + R((w - size) / 2)
    if (ico) {
      symbol(p, u, mid, ico, c)
      u += icon[ico][0].length + 5
    }
    label(p, u, mid - 4, text, c, b)
    if (drop) p.stamp(u + width(text, b) + 5, mid - 2, ['xxxxx', ' xxx ', '  x  '], c)
    if (off) for (let i = 0; i < w; i++) for (let j = i % 2; j < h; j += 2) p.put(x + i, y + j, 0)
    a.buttons.push({ id, label: title, x, y, w, h, fn, off: !!off })
  }
  const menu = (id: Menu, t: string, x: number, w: number, ico?: string) =>
    button(id, t, x, 0, w, 20, () => a.toggle(id), { active: a.menu === id, drop: true, ico })
  const rule = (x: number) => p.line(x, 4, x, 15)
  const split = (x: number) => p.line(x, 331, x, 342)
  const slot = (x: number, s: string, ico: string) => {
    symbol(p, x, 337, ico)
    label(p, x + 19, 333, s, 1, 1)
  }
  if (!d) {
    symbol(p, 9, 10, 'logo')
    menu('new', 'New game', 27, 75)
    button('undo', 'Undo', 103, 0, 55, 20, () => a.undo(), { ico: 'undo', off: !h.length && !pb })
    menu('moves', 'Moves', 160, 59)
    rule(222)
    button('encounter', 'Encounters', 227, 0, 98, 20, () => a.encounter(), { ico: 'clip' })
  } else {
    button('back', '< Game', 0, 0, 57, 20, () => a.closeDemo())
    rule(59)
    menu('side', colour(a.side), 62, 65)
    menu('attacker', cast[a.attacker].name, 128, 70)
    label(p, 205, 6, 'takes')
    menu('defender', cast[a.defender].name, 238, 72)
  }
  rule(368)
  button('sound', a.muted ? 'Muted' : 'Sound', 373, 0, 60, 20, () => a.key('m'), {
    ico: a.muted ? 'mute' : 'audio',
  })
  button('fast', 'Fast', 436, 0, 54, 20, () => a.key('f'), { ico: 'fast', active: a.fast })
  button('skip', 'Skip', 492, 0, 54, 20, () => a.skip(), { ico: 'skip', off: !pb })
  rule(549)
  button('help', 'Help', 552, 0, 24, 20, () => a.toggle('help'), { text: '?', active: a.menu === 'help' })
  p.box(0, 326, W, 22, 0)
  if (d) {
    const max = d.scene.frames.length - 1
    button('pause', d.paused ? 'Play' : 'Pause', 0, 326, 55, 22, () => a.pause(), {
      ico: d.paused ? 'play' : 'pause',
    })
    button('prev', 'Previous frame', 57, 326, 22, 22, () => a.scrub(d.frame - 1), {
      text: '<',
      off: !d.frame,
    })
    button('next', 'Next frame', 79, 326, 22, 22, () => a.scrub(d.frame + 1), {
      text: '>',
      off: d.frame >= max,
    })
    button('again', 'Replay', 102, 326, 63, 22, () => a.encounter(), { ico: 'undo' })
    split(166)
    label(p, 176, 333, d.scene.title, 1, 1)
    label(p, 371, 333, frame!.phase, 1, 0, 'right')
    p.frame(384, 334, 109, 6)
    p.box(386, 336, R((105 * d.frame) / max), 2)
    p.box(384 + R((105 * d.frame) / max), 332, 4, 10)
    label(p, 566, 333, d.frame + 1 + ' / ' + (max + 1), 1, 0, 'right')
    for (let i = 0; i < 109; i++)
      a.buttons.push({
        id: 'seek' + i,
        label: 'Seek',
        x: 384 + i,
        y: 327,
        w: 1,
        h: 20,
        fn: () => a.scrub(R((i * max) / 108)),
        off: false,
      })
  } else {
    const turn = m.board.turn(),
      u = a.hover,
      hot = u && m.board.get(u)
    const title = a.live
      ? colour(turn) + ' · ' + a.live.move!.san
      : m.cpu
        ? colour(turn) + ' is thinking'
        : m.state
    if (turn === 'w') {
      symbol(p, 10, 337, 'pawn')
      p.box(14, 333, 3, 2, 0)
      p.box(14, 338, 3, 2, 0)
      p.line(13, 341, 17, 341, 0)
    } else symbol(p, 10, 337, 'pawn')
    label(p, 27, 333, title, 1, 1)
    const n = h.length + Number(!!pb)
    const info =
      a.invalid > 0
        ? a.selected && !a.legal.length
          ? 'No legal moves'
          : a.selected
            ? 'Illegal move'
            : colour(turn) + ' to move'
        : a.selected
          ? cast[m.board.get(a.selected)!.type].name +
            ' on ' +
            a.selected +
            '  ·  ' +
            new Set(a.legal.map((m) => m.to)).size +
            ' legal'
          : !pb && u
            ? (hot ? colour(hot.color) + ' ' + cast[hot.type].name + '  ·  ' : '') + u
            : n
              ? 'Move ' +
                Math.ceil(n / 2) +
                '   ' +
                (a.live?.move || last)!.from +
                ' > ' +
                (a.live?.move || last)!.to
              : 'Move 1'
    label(p, 296, 333, info, 1, 0, 'center')
    const players = m.engine ? 'Computer as ' + colour(m.engine) : 'Two players'
    slot(565 - width(players, 1) - 19, players, m.engine ? 'cpu' : 'people')
  }
  if (!a.menu) return p
  // Popovers consume clicks and pause the timeline without touching the match.
  a.buttons = a.buttons.filter((b) => b.y === 0)
  function pane(x: number, y: number, w: number, h: number) {
    p.box(x + 3, y + 3, w, h)
    p.box(x, y, w, h, 0)
    p.frame(x, y, w, h)
    p.frame(x + 2, y + 2, w - 4, h - 4)
    a.buttons.push({ id: 'panel', label: '', x, y, w, h, fn: () => {}, off: true })
  }
  const item = (x: number, y: number, w: number, text: string, fn: () => void) =>
    button(text, text, x + 4, y + 4, w - 8, 19, fn, { align: true })
  switch (a.menu) {
    case 'new':
      pane(27, 19, 144, 65)
      item(27, 19, 144, 'Two players', () => a.reset(null))
      item(27, 38, 144, 'Play as White vs CPU', () => a.reset('b'))
      item(27, 57, 144, 'Play as Black vs CPU', () => a.reset('w'))
      break
    case 'promo':
      pane(187, 132, 202, 63)
      label(p, 288, 144, 'Promote pawn', 1, 1, 'center')
      a.choices
        .slice()
        .sort((x, y) => 'qrbn'.indexOf(x.promotion!) - 'qrbn'.indexOf(y.promotion!))
        .forEach((m, i) => {
          button('promote' + m.promotion, cast[m.promotion!].name, 192 + i * 48, 160, 48, 23, () =>
            a.start(m),
          )
        })
      break
    case 'attacker':
    case 'defender':
    case 'side': {
      const k = a.menu,
        x = k === 'attacker' ? 128 : k === 'side' ? 62 : 238
      const opts =
        k === 'side'
          ? ['White', 'Black']
          : roles.slice(0, k === 'attacker' ? 6 : 5).map((r) => cast[r].name)
      pane(x, 19, 81, 8 + opts.length * 19)
      opts.forEach((name, i) =>
        item(x, 19 + i * 19, 81, name, () => {
          if (k === 'side') a.side = i ? 'b' : 'w'
          else a[k] = roles[i]
          a.encounter()
        }),
      )
      break
    }
    case 'moves': {
      const n = Math.min(12, Math.ceil(h.length / 2) - a.page * 12),
        x = 160,
        y = 19
      const height = Math.max(1, n) * 13 + 56
      pane(x, y, 143, height)
      label(p, x + 32, y + 10, 'White', 1, 1)
      label(p, x + 85, y + 10, 'Black', 1, 1)
      p.line(x + 6, y + 22, x + 136, y + 22)
      if (!n) label(p, x + 72, y + 28, 'No moves yet', 1, 0, 'center')
      for (let i = 0; i < n; i++) {
        const index = a.page * 12 + i,
          r = y + 28 + i * 13
        label(p, x + 25, r, index + 1 + '.', 1, 0, 'right')
        label(p, x + 32, r, h[2 * index].san)
        label(p, x + 85, r, h[2 * index + 1]?.san || '')
      }
      button('earlier', '<', x + 5, y + height - 21, 28, 16, () => a.page--, { off: a.page === 0 })
      button('later', '>', x + 110, y + height - 21, 28, 16, () => a.page++, {
        off: h.length <= (a.page + 1) * 24,
      })
      button('close', 'Close', x + 41, y + height - 21, 60, 16, () => a.toggle('moves'))
      break
    }
    case 'help':
      pane(127, 70, 322, 201)
      label(p, 288, 83, 'Chesstable  v0.1', 1, 1, 'center')
      p.line(137, 98, 438, 98)
      ;[
        'Select a figure, then a marked destination.',
        'Dots show moves. Crosses show captures.',
        'Hold Shift to target the square under a figure.',
        'Arrow keys and Enter move the board cursor.',
        'U undoes your last turn. M toggles sound.',
        'F changes speed. S skips the current scene.',
        'E opens Encounters. Space pauses the preview.',
        'Left and right step a frame. R replays.',
        'Escape closes a menu or returns to your game.',
      ].forEach((s, i) => label(p, 143, 108 + i * 15, s))
      button('done', 'Back', 252, 243, 72, 20, () => a.toggle('help'), { active: true })
      break
  }
  return p
}
