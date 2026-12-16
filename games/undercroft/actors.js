import { T, V, Form, group, clamp, smooth, mix, turn, PI, tau, cos, sin, abs, max, min } from './shapes.js'
import { material } from './render.js'
import { sculpt, Surface } from './portrait.js'
import { rig, articulate, shoulder } from './rig.js'

import { garment } from './cloth.js'

const boot = 0x382422,
  iron = 0x68605a,
  edge = 0x92908a,
  brass = 0xb78139,
  dark = 0x272126,
  red = 0x691d20

// Interpolate normals only on soft forms. Keep ridges on buckles and metalwork.
function piece(g, cat = 3) {
  let f = new Form()
  f.mat = cat
  f.finish = () => {
    let mesh = f.mesh(g, material),
      geo = mesh.geometry,
      points = geo.attributes.position.array,
      norms = geo.attributes.normal.array,
      ids = geo.attributes.kind.array
    let groups = new Map()
    for (let i = 0; i < points.length; i += 3) {
      if (ids[i / 3] === 5 || ids[i / 3] === 9) continue
      let key = points[i] + ',' + points[i + 1] + ',' + points[i + 2]
      let a = groups.get(key)
      if (!a) groups.set(key, (a = []))
      a.push(i)
    }
    let v = V()
    for (let a of groups.values()) {
      v.set(0, 0, 0)
      for (let i of a) {
        v.x += norms[i]
        v.y += norms[i + 1]
        v.z += norms[i + 2]
      }
      if (v.lengthSq() < 0.1) continue
      v.normalize()
      for (let i of a) v.toArray(norms, i)
    }
    return mesh
  }
  return f
}
function helm(g) {
  let f = piece(g, 5)
  f.loft(
    [
      [-0.17, 0.114, 0.13, 0, 0.024],
      [-0.13, 0.136, 0.156, 0, 0.02],
      [0.055, 0.143, 0.16],
      [0.13, 0.096, 0.102],
      [0.163, 0.022, 0.026],
    ],
    10,
    iron,
  )
  f.loft(
    [
      [-0.151, 0.125, 0.156, 0, 0.023],
      [-0.072, 0.147, 0.177, 0, 0.024],
      [-0.037, 0.149, 0.18, 0, 0.025],
    ],
    10,
    edge,
    5,
    (p, a) => (p[1] -= 0.024 * max(0, cos(a)) ** 6),
  )
  f.loft(
    [
      [-0.045, 0.148, 0.168, 0, 0.022],
      [0.009, 0.147, 0.168, 0, 0.022],
    ],
    12,
    0x121012,
    3,
  )
  f.loft(
    [
      [0.003, 0.155, 0.185, 0, 0.015],
      [0.025, 0.151, 0.171, 0, 0.015],
    ],
    12,
    brass,
  )
  f.rod([0, 0.023, 0.19], [0, -0.129, 0.199], 0.014, iron, 5)
  for (let s of [-1, 1]) {
    f.ball(s * 0.145, -0.031, 0.033, 0.023, 0.027, 0.027, brass)
    for (let i = 0; i < 4; i++) {
      let x = 0.038 + 0.023 * i
      f.rod([x * s, -0.119, 0.204 - x * 0.46], [x * s, -0.076, 0.213 - x * 0.46], 0.006, dark, 4)
    }
  }
  f.rod([0, 0.155, 0], [0, 0.202, 0], 0.039, brass, 7, 5, 0.025)
  f.loft(
    [
      [0.046, 0.011, 0.025, 0, -0.203],
      [0.154, 0.033, 0.077, 0, -0.152],
      [0.222, 0.046, 0.104, 0, -0.075],
      [0.265, 0.018, 0.068, 0, -0.054],
    ],
    7,
    red,
    3,
  )
  f.finish()
}
function lampHand(hand, guard) {
  let wick = group(hand, guard ? 0.033 : 0.035, guard ? -0.088 : -0.093, guard ? 0.016 : 0.001),
    f = piece(wick, 5),
    flame
  if (!guard) {
    f.loft(
      [
        [-0.042, 0.008],
        [-0.033, 0.019],
        [-0.026, 0.021],
        [-0.02, 0.013],
        [0.041, 0.012],
        [0.053, 0.018],
        [0.061, 0.018],
        [0.066, 0.014],
        [0.073, 0.02],
        [0.082, 0.055],
        [0.091, 0.071],
        [0.102, 0.076],
        [0.108, 0.077],
        [0.108, 0.069],
        [0.097, 0.061],
        [0.094, 0.031],
        [0.108, 0.029],
      ],
      28,
      0x9b6b34,
    )
    f.loft(
      [
        [0.101, 0.077],
        [0.104, 0.079],
        [0.108, 0.079],
        [0.109, 0.075],
      ],
      32,
      0xce9a58,
    )
    f.loft(
      [
        [0.106, 0.022],
        [0.128, 0.022],
        [0.133, 0.022],
        [0.214, 0.02],
        [0.237, 0.02],
        [0.243, 0.021],
        [0.246, 0.018],
        [0.232, 0.004],
      ],
      23,
      0xe4c290,
      4,
      (p, a, j) => {
        if (j >= 4) p[1] += 0.005 * cos(3 * a) + 0.003 * sin(a * 5)
      },
    )
    for (let i = 0; i < 4; i++) {
      const a = i * 1.83
      f.rod(
        [0.019 * sin(a), 0.24, 0.019 * cos(a)],
        [0.021 * sin(a), 0.179 + 0.014 * cos(a * 4), 0.021 * cos(a)],
        0.004,
        0xf5ddba,
        6,
        4,
        0.002,
      )
    }
    f.rod([0, 0.236, 0], [0, 0.268, 0], 0.004, dark)
    f.finish().layers.set(1)
    flame = group(wick, 0, 0.26, 0)
  } else {
    f.ring(0, -0.078, 0.001, 0.069, 0.074, 0.009, brass, 5)
    f.loft(
      [
        [-0.422, 0.108],
        [-0.398, 0.116],
        [-0.39, 0.097],
        [-0.207, 0.096],
        [-0.189, 0.119],
        [-0.171, 0.126],
        [-0.118, 0.042],
      ],
      8,
      boot,
      5,
    )
    f.loft(
      [
        [-0.402, 0.111],
        [-0.39, 0.118],
      ],
      8,
      brass,
    )
    for (let i = 0; i < 6; i++)
      f.rod(
        [0.114 * sin((i * tau) / 6), -0.388, 0.114 * cos((i * tau) / 6)],
        [0.116 * sin((i * tau) / 6), -0.173, 0.116 * cos((i * tau) / 6)],
        0.0095,
        boot,
        5,
      )
    f.finish().layers.set(1)
    flame = group(wick, 0, -0.389, 0)
  }
  f = piece(flame, 9)
  if (guard)
    f.loft(
      [
        [0, 0.103],
        [0.185, 0.103],
      ],
      8,
      0xaa3810,
    )
  else
    f.loft(
      [
        [0, 0.009],
        [0.022, 0.022],
        [0.04, 0.019],
        [0.067, 0.013, 0.012, 0.006],
        [0.112, 0.001, 0.001, -0.004],
      ],
      12,
      0xff951e,
    )
  f.finish().layers.set(1)
  return { wick, flame }
}
// A shaped wool shoulder cape. Pin the collar to the thorax, let
// each shoulder lift its side and let the two back panels follow a turn.
function mantle(model, id) {
  const surface = new Surface()
  const points = []
  const dye = [
    [0.55, 0.359, 0.241],
    [0.416, 0.264, 0.187],
    [0.574, 0.441, 0.31],
  ][id]
  const drop = [0.136, 0.097, 0.178][id]
  surface.grid(52, 10, (u, v, i, j) => {
    const y = v * v
    const a = 0.17 + (u - 0.5) * (tau - 0.093 - 0.089 * v)
    const s = sin(a),
      c = cos(a),
      back = max(0, -c)
    const fold = 0.009 * sin(9 * a + 0.81 * v) + 0.006 * cos(16 * a - 1.4 * v) + 0.004 * sin(a * 6 - v)
    const pleat = (0.5 + v) * fold
    const sx = 0.115 + 0.119 * smooth(v * 1.43) + pleat
    const sz = 0.128 + 0.049 * smooth(v * 1.56) + pleat
    const h =
      0.45 -
      0.12 * v +
      0.022 * sin(2 * a + 0.24) * v +
      y * (0.026 * abs(s) - drop * back * back - 0.049 * max(0, c) ** 2 + 0.006 * sin(7 * a))
    const pt = [sx * s, h, sz * c]
    const edge = i === 0 || i === 52 || j === 10
    const gain = (0.72 + 0.246 * v + fold * 14) * (edge ? 1.29 : 1)
    surface.pt(
      pt,
      dye.map((f) => f * gain),
      21,
    )
    points.push({ pt, s, c, y, back })
  })
  const cloth = surface.finish(model.spine, 'Shoulder mantle', false)
  const geo = cloth.geometry,
    pos = geo.attributes.position
  model.drape = (a, t) => {
    const strength = (1 - (a.fall || 0)) * (1 - (a.grip || 0))
    const phase = a.stride - 0.49,
      travel = strength * a.gait
    const shift = (a.afterTurn || 0) * strength
    const delay = (a.chestDrive || 0) * strength
    const sweep = sin(phase) * travel
    const billow = cos(2 * phase - 0.5) * travel
    for (let i = 0; i < points.length; i++) {
      const { pt, s, c, y, back } = points[i]
      const lift = s * travel * cos(phase - 0.23)
      const wing = y * (0.47 + 0.53 * back)
      pos.setXYZ(
        i,
        pt[0] + wing * (0.017 * sweep - 0.055 * shift * back + 0.008 * s * billow),
        pt[1] +
          wing * (0.015 * lift + 0.009 * billow + 0.012 * abs(shift) + 0.003 * strength * sin(t * 2.8 + c)),
        pt[2] + wing * (0.026 * lift + 0.036 * shift * s - 0.03 * back * delay + 0.009 * c * sweep),
      )
    }
    pos.needsUpdate = true
    geo.computeVertexNormals()
  }
}
function wardrobe(model, lantern, portrait) {
  const { guard, heavy, variant: id, root, spine, pelvis, limbs, head } = model
  const leather = 0x3a211c
  let locks, wick, flame
  const neck = piece(spine),
    sash = piece(pelvis)
  if (!guard) {
    sash.loft(
      [
        [0.116, 0.135, 0.111],
        [0.125, 0.141, 0.114],
        [0.153, 0.134, 0.107],
        [0.177, 0.135, 0.106],
        [0.181, 0.132, 0.104],
      ],
      56,
      0xd8cdbc,
      14,
      (p, a, j) => {
        p[1] += 0.009 * sin(a * 2) + 0.003 * sin(4 * a + j * 0.87)
        p[2] += 0.008 * cos(a)
      },
    )
    const ribbons = new Surface()
    for (let s of [-1, 1]) {
      ribbons.grid(
        14,
        24,
        (u, v) => {
          let a = tau * u,
            w = sin(PI * v),
            r = 0.006 + 0.011 * w
          ribbons.pt(
            [
              s * (0.008 + 0.057 * w + r * cos(a)),
              0.146 + 0.017 * sin(2 * v * PI) + r * sin(a),
              -0.122 - 0.027 * w + r * cos(a) * 0.48,
            ],
            [0.89, 0.854, 0.78],
            14,
          )
        },
        true,
      )
      ribbons.grid(8, 24, (u, v) => {
        let bent = sin(1.42 * PI * v),
          tint = 0.84 + 0.079 * sin(8 * u + 7 * v)
        ribbons.pt(
          [
            s * (0.011 + 0.063 * v + 0.029 * (u - 0.5) + 0.01 * bent),
            0.161 - v * (s > 0 ? 0.226 : 0.204) - 0.009 * u,
            -0.132 - 0.071 * v - 0.005 * sin(7 * u + 11 * v),
          ],
          [0.96 * tint, 0.925 * tint, 0.871 * tint],
          14,
        )
      })
    }
    ribbons.finish(pelvis, 'Tied linen', false)
    locks = sculpt(head, portrait)
    head.scale.set(1.073, 1.071, 1.057)
    head.position.y += 0.011
    head.position.z += 0.014
  } else {
    const shade = [0x82513b, 0x674432, 0x846346][id % 3]
    const hood = piece(head)
    hood.loft(
      [
        [-0.007, 0.08, 0.076, 0, -0.053],
        [0.064, 0.088, 0.109, 0, -0.024],
        [0.097, 0.079, 0.096, 0, -0.019],
        [0.131, 0.053, 0.062, 0, -0.025],
        [0.147, 0.007, 0.012, 0, -0.023],
      ],
      32,
      0x2c1915,
      3,
      (p, a, j) => {
        if (j === 0) p[1] += 0.084 * max(0, cos(a)) ** 2
      },
    )

    const eyes = group(head, 0, 0.038, 0.066)
    const iris = piece(eyes),
      brows = group(head, 0, 0.052, 0.066),
      brow = piece(brows)
    for (const s of [-1, 1]) {
      iris.ball(0.0288 * s, 0, -0.001, 0.0118, 0.0087, 0.0112, 0xa5917a)
      iris.ball(0.0288 * s, 0, 0.01, 0.0047, 0.0049, 0.002, 0x2b261a)
      brow.rod([s * 0.012, -0.002, 0.012], [s * 0.046, 0.002, -0.001], 0.004, 0x2c1a13, 8, 3, 0.002)
    }
    iris.finish()
    brow.finish()
    model.expression = (a, t) => {
      const e = a.mode === 'held' ? a.event : null
      const start = e ? t - e.entry : 0,
        h = e ? t - e.hit : 0
      const strain = e ? smooth(start / 0.093) * (1 - smooth((h - 0.021) / 0.32)) : 0
      const shut = e
        ? max(
            smooth((h - 0.053) / 0.179),
            0.92 * smooth(1 - abs(start - 0.084) / 0.083),
            0.37 * abs(a.scuffle),
          )
        : a.mode === 'down'
          ? 1
          : smooth(1 - abs(((t + id * 0.56) % 3.71) - 2.265) / 0.097)
      eyes.scale.y = max(0.061, 1 - shut)
      eyes.position.y = 0.038 - 0.0026 * shut
      eyes.position.x = 0.0021 * clamp((a.look || 0) * 2, -1, 1)
      brows.position.y = 0.052 + 0.004 * strain - 0.006 * shut
      brows.rotation.z = 0.113 * strain * (a.scuffle || 0)
    }
    if (heavy) {
      let helmet = group(head, 0, 0.01, 0)
      helmet.scale.setScalar(0.82)
      helm(helmet)
    } else if (id % 3 !== 1) {
      const cloth = new Surface()
      cloth.grid(62, 25, (u, v) => {
        const t = (u - 0.5) * 2
        const a = PI + t * (1.86 + 0.22 * v + 1.065 * smooth((v - 0.601) * 4))
        const drape = sin(a),
          w = cos(a)
        const cap = Math.sqrt(max(0, 1 - clamp((v - 0.625) / 0.375) ** 2))
        const fold = 0.007 * sin(9 * a + 0.66 * sin(v * 5)) + 0.004 * sin(19 * a + 6 * v)
        const r = (0.098 + 0.039 * (1 - v) ** 4 + fold) * cap
        const d = (0.128 + 0.019 * (1 - v) + fold) * cap
        let ink = (0.85 + fold * 13 + 0.122 * cos(a * 7 + v * 3)) * (0.5 + 0.5 * smooth(v * 5))
        if (abs(t) > 0.959) ink *= 1.5
        cloth.pt(
          [
            r * drape,
            0.323 * v - 0.159 + 0.013 * sin(4 * a) * cap * cap * max(0, 1 - 2 * v),
            d * w - 0.049 + 0.032 * abs(t) ** 4 * cap + 0.017 * sin(v * PI),
          ],
          [0.455 * ink, (id === 0 ? 0.254 : 0.335) * ink, (id === 0 ? 0.166 : 0.223) * ink],
          21,
        )
      })
      cloth.finish(head, 'Hood', false)
    } else {
      hood.loft(
        [
          [0.037, 0.086, 0.102, 0, -0.014],
          [0.084, 0.09, 0.109, 0, -0.005],
          [0.139, 0.057, 0.079, 0, -0.043],
          [0.152, 0.018, 0.03, 0, -0.048],
        ],
        30,
        0x36231a,
      )
      hood.loft(
        [
          [0.064, 0.089, 0.111],
          [0.074, 0.093, 0.115],
          [0.091, 0.094, 0.12],
          [0.098, 0.092, 0.115],
          [0.128, 0.091, 0.114, 0.009, -0.015],
          [0.158, 0.052, 0.086, 0.029, -0.019],
          [0.163, 0.007, 0.018, 0.032, -0.041],
        ],
        34,
        0x794239,
        21,
        (p, a, j) => {
          p[1] += 0.016 * sin(a) + 0.007 * sin(3 * a + j * 0.6)
        },
      )
    }
    // A cropped beard, darker under the jaw, and stray tufts at the
    // temple break the perfectly round silhouette below the hood.
    if (!heavy) {
      const hair = id === 1 ? 0x42251a : id === 2 ? 0x53362a : 0x301b15
      const chin = id === 2 ? -0.121 : id === 0 ? -0.093 : -0.081
      hood.loft(
        [
          [chin, 0.017, 0.02, 0, 0.043],
          [-0.073, 0.046, 0.046, 0, 0.029],
          [-0.053, 0.066, 0.055, 0, 0.015],
          [-0.027, 0.073, 0.063, 0, 0.007],
          [-0.012, 0.071, 0.059, 0, 0.003],
        ],
        30,
        hair,
        3,
        (p, a, j) => {
          p[1] += 0.016 * (1 - cos(a)) + 0.004 * sin(11 * a) - 0.017 * Math.max(cos(a), 0) ** 6
          p[2] += 0.006 * max(cos(a), 0) * cos(a * 9 + j * 0.31)
        },
      )
      for (const s of [-1, 1]) {
        hood.rod([0.068 * s, -0.034, 0.007], [0.073 * s, 0.058, 0.014], 0.012, hair, 7, 3, 0.016)
        hood.rod([s * 0.002, -0.023, 0.079], [s * 0.034, -0.038, 0.068], 0.006, hair, 7, 3, 0.009)
      }
    }
    hood.finish()
    neck.loft(
      [
        [0.328, 0.193, 0.149],
        [0.365, 0.208, 0.152],
        [0.394, 0.169, 0.145],
        [0.414, 0.15, 0.127],
        [0.439, 0.116, 0.125],
        [0.455, 0.111, 0.118],
        [0.471, 0.104, 0.098],
        [0.482, 0.091, 0.083],
      ],
      52,
      shade,
      21,
      (p, a, j) => {
        const r = 0.011 * sin(a * 9 + 0.65 * j) + 0.004 * sin(22 * a + j)
        p[1] -= 0.058 * max(0, cos(a)) ** 2 * (1 - j / 7) ** 2 + 0.014 * sin(a * 2 - j * 0.6)
        p[0] += sin(a) * r
        p[2] += cos(a) * r
      },
    )
    // A stitched collar and a worn clasp. The trim is attached to the
    // chest while the hood turns with the skull.
    neck.loft(
      [
        [0.383, 0.17, 0.149],
        [0.411, 0.155, 0.144],
        [0.428, 0.135, 0.132],
        [0.45, 0.119, 0.139],
        [0.465, 0.111, 0.118],
        [0.473, 0.109, 0.119],
      ],
      46,
      0x75513b,
      21,
      (p, a, j) => {
        p[1] += 0.013 * sin(3 * a + j * 0.54) - 0.043 * max(0, cos(a)) ** 3
        p[2] += 0.008 * sin(a * 9 + j * 0.6)
      },
    )
    if (!heavy) mantle(model, id)
    neck.ball(0.056, 0.354, 0.147, 0.021, 0.021, 0.008, 0xb99456, 5)
    neck.ball(0.056, 0.354, 0.155, 0.011, 0.011, 0.005, 0x543318, 5)
    for (let row = 0; row < 4; row++) {
      const y = 0.152 + 0.029 * row
      neck.rod([-0.016, y, 0.133], [0.014, y + 0.017, 0.143], 0.0026, 0x997453)
      neck.rod([0.014, y, 0.136], [-0.016, y + 0.017, 0.14], 0.0026, 0x876143)
    }
    if (heavy)
      neck.loft(
        [
          [0.073, 0.182, 0.141],
          [0.223, 0.213, 0.162],
          [0.335, 0.221, 0.178],
          [0.414, 0.197, 0.132],
        ],
        38,
        0x4a4a54,
        5,
      )
    neck.finish()
    sash.loft(
      [
        [0.061, 0.178, 0.133],
        [0.076, 0.188, 0.147],
        [0.129, 0.187, 0.15],
        [0.14, 0.169, 0.133],
      ],
      40,
      leather,
      3,
      (p, a) => (p[1] += 0.012 * sin(a)),
    )
    sash.block(0.021, 0.085, 0.147, 0.069, 0.045, 0.014, brass, 0.006, 5)
    sash.block(0.021, 0.085, 0.155, 0.046, 0.029, 0.011, boot)
    sash.loft(
      [
        [-0.028, 0.019, 0.018, -0.151, 0.106],
        [-0.011, 0.052, 0.039, -0.153, 0.106],
        [0.04, 0.061, 0.043, -0.158, 0.112],
        [0.091, 0.042, 0.031, -0.161, 0.103],
        [0.113, 0.026, 0.022, -0.155, 0.11],
      ],
      18,
      0x653b27,
      3,
      (p, a) => {
        p[1] += 0.009 * cos(a * 3)
      },
    )
    sash.rod([-0.16, 0.115, 0.132], [-0.173, 0.045, 0.148], 0.011, 0x452313, 7, 3, 0.014)
    sash.ball(-0.173, 0.045, 0.149, 0.009, 0.009, 0.005, brass, 5)
  }
  sash.finish()
  for (const l of limbs) {
    const { foot, hand, s, knee, elbow, lower } = l
    const shoe = piece(foot),
      trim = piece(elbow)
    const r = guard ? 1.054 : 0.958
    shoe.loft(
      [
        [-0.078, 0.048 * r, 0.118 * r, 0, 0.052],
        [-0.067, 0.051 * r, 0.125 * r, 0, 0.054],
        [-0.049, 0.05 * r, 0.121 * r, 0, 0.056],
        [-0.039, 0.049 * r, 0.119 * r, 0, 0.053],
        [-0.022, 0.045 * r, 0.091 * r, 0, 0.036],
        [0.004, 0.043 * r, 0.064 * r, 0, 0.009],
        [0.056, 0.043 * r, 0.049 * r, 0, -0.006],
      ],
      24,
      leather,
      3,
      (p, a, j) => {
        p[0] += 0.011 * cos(a) * s
        p[1] += 0.014 * max(0, cos(a)) ** 5 * (1 - j / 7)
      },
    )
    shoe.loft(
      [
        [-0.08, 0.05 * r, 0.124 * r, 0, 0.052],
        [-0.073, 0.052 * r, 0.127 * r, 0, 0.052],
        [-0.065, 0.051 * r, 0.123 * r, 0, 0.052],
      ],
      24,
      0x211716,
    )
    shoe.finish()
    if (guard) {
      let bootleg = piece(knee)
      bootleg.loft(
        [
          [-0.402, 0.048, 0.052],
          [-0.366, 0.053, 0.059],
          [-0.341, 0.052, 0.057],
          [-0.312, 0.049, 0.058],
          [-0.235, 0.062, 0.069],
          [-0.171, 0.067, 0.076],
          [-0.16, 0.073, 0.078],
          [-0.13, 0.072, 0.082],
          [-0.105, 0.062, 0.071],
        ],
        23,
        leather,
        3,
        (p, a, j) => {
          p[1] += 0.01 * sin(a * 3.1 + j * 0.57)
        },
      )
      bootleg.finish()
    }
    if (guard) {
      const w = 0.046
      trim.loft(
        [
          [-lower - 0.016, w * 0.92, w * 1.06],
          [-lower - 0.01, w, w * 1.13],
          [-lower + 0.008, w * 0.974, w * 1.12],
          [-lower + 0.043, w, w * 1.133],
          [-lower + 0.049, w * 0.92, w * 1.05],
        ],
        27,
        0x39261d,
        3,
        (p, a, j) => {
          p[1] += 0.003 * sin(5 * a + j * 0.7)
        },
      )
      trim.finish()
    }
    if (s < 0 && (!guard || lantern)) ({ wick, flame } = lampHand(hand, guard))
  }
  if (guard) root.scale.setScalar(heavy ? 1.082 : 1.038 + id * 0.012)
  Object.assign(model, { locks, wick, flame, smoke: guard ? null : wisp(wick) })
}
export function makeActor(
  parent,
  guard = false,
  heavy = false,
  variant = 0,
  lantern = false,
  portrait = false,
) {
  const model = rig(parent, guard, heavy, variant)
  wardrobe(model, lantern, portrait)
  const fabric = [0x805038, 0x71372e, 0x785d43][variant % 3]
  model.cloth = garment(
    model.pelvis,
    guard,
    guard ? (heavy ? 0x502125 : fabric) : 0xf4f2eb,
    guard ? 0x382322 : 0xcfc8b9,
  )
  return model
}
import { footwork, settleArm, cycle } from './motion.js'
import { hinge } from './rig.js'

// Express the whole performance in the pelvis frame, then solve the two
// hands in the moving rib cage. Keys run from planted heel to planted heel.
export function pose(a, t) {
  const m = a.model
  const { root, pelvis, spine, head, limbs, guard, wick, flame, cloth, locks } = m
  if (a.mode === 'down') t = a.restTime ??= t
  const k = a.stride || 0,
    v = a.gait || 0,
    crouch = a.duck || 0,
    hug = a.hug || 0
  const quiet = crouch * (1 - hug),
    run = a.run || 0,
    fall = a.fall || 0,
    load = a.grip || 0
  const grip = a.brace || 0,
    drop = sin(fall * PI),
    reach = a.reach || 0,
    toss = a.cast || 0
  const turn = a.twist || 0,
    stalk = a.stalk || 0,
    side = a.side || 1
  const blow = a.blow || 0,
    look = a.look || 0,
    notice = a.alert || 0
  const lamp = guard ? 1 : (a.carry ?? 1) * (1 - (a.stow || 0))
  const b = cycle(a, k, quiet)
  const walk = v * (1 - 0.73 * hug) * (1 - fall) * (1 - grip),
    still = (1 - v) * (1 - load) * (1 - fall) * (1 - hug)
  const pivot = a.pivot || 0,
    turnStep = a.pivotAngle || 0
  const drive = (a.drive || 0) * (1 - load) * (1 - fall)
  const bank = (a.bank || 0) * (1 - load) * (1 - hug) * (1 - fall)
  const anticipate = a.turnLead || 0
  // The sternum follows the loaded hip. Head compensation is partial,
  // leaving vertical travel in the eyes and a slight delay on direction changes.
  const breath = 0.55 * sin(t * 2.38 + 0.4) + 0.32 * sin(t * 2.17) + 0.13 * cos(t * 5.11)
  // Ease into a protective carriage even at full height. One elbow
  // keeps the fabric close, the free arm balances the passing foot.
  const poise = guard || a.caught ? 0 : (1 - grip) * (1 - hug) * (1 - fall) * (1 - reach) * (1 - toss)
  const caution = poise * (0.36 + 0.39 * v + 0.25 * (a.wary || 0))
  // The foot contacts are distance-driven. The ribcage, free arm and
  // folds trail them by different intervals, even after input ends.
  const flow = poise * (1 - 0.67 * quiet)
  const travel = flow * walk
  const follow = flow * (a.shoulderFlow ?? walk)
  const counter = flow * (a.chestTurn || 0)
  const trail = flow * (a.afterTurn || 0)
  const settle = flow * (a.chestDrive || 0)
  const pass = sin(k - 0.17)
  const crossing = cos(k - 0.34)
  const landing =
    a.landing && !a.act
      ? sin(PI * clamp(a.landing.age / 0.47)) * a.landing.s * (1 - smooth((a.landing.release || 0) / 0.14))
      : 0
  // Let the eyes start a patrol turn, then catch the change of bearing
  // with the chest. The hips carry the weight toward the supporting boot.
  const patrol = guard && !a.event && !fall ? 1 : 0
  const saunter = patrol * walk * (1 - 0.7 * run)
  const shoulderLag = patrol * (a.shoulderFlow || 0) * (1 - run)
  const scan = patrol * look
  const swivel = patrol * (a.chestTurn || 0)
  const balance = patrol * (a.transfer || 0)
  const clock = t + (guard ? 0.83 * a.variant + 1.31 * a.id : 0)
  const rest = still * (0.51 + 0.49 * sin(clock * 1.08 + 0.45)) * (1 - quiet)
  const pause = patrol * still * (sin(clock * 1.36 + 0.28) + 0.48 * sin(clock * 0.91))
  const check = patrol * clamp(abs(look) * 1.2 + 0.74 * notice)

  const lift = quiet * (1 - 0.62 * reach - 0.36 * toss)
  const crouchSink = 0.136 * lift + 0.038 * stalk + 0.078 * hug
  const hipShift =
    walk * (-(guard ? 0.035 : 0.029) * cos(k - 1.44) - 0.57 * (b[9] + b[22]) * 0.5 * (1 - 0.85 * quiet))
  const weightShift =
    hipShift +
    0.019 * landing +
    0.033 * balance +
    0.013 * pause +
    0.006 * saunter * sin(k - 0.42) -
    0.003 * travel * pass +
    0.018 * rest +
    0.026 * bank -
    0.042 * hug * v * sin(k - 0.28)
  const lean =
    0.025 +
    0.017 * patrol +
    0.046 * check +
    0.013 * saunter * sin(2 * k - 0.66) +
    0.041 * walk +
    0.084 * caution +
    0.289 * lift +
    0.049 * stalk +
    0.084 * drive +
    0.047 * settle -
    0.012 * travel * pass +
    0.154 * run +
    0.21 * toss +
    0.28 * reach -
    0.09 * hug +
    0.052 * blow +
    0.045 * notice +
    (a.lean || 0)
  const waistYaw =
    (b[1] * (guard ? 0.91 : 1.16) - (b[3] - 0.02) * 0.41) * walk -
    0.054 * saunter * cos(k - 0.31) +
    0.062 * scan -
    0.024 * pause -
    0.224 * turn +
    0.092 * counter -
    0.066 * trail +
    0.077 * rest +
    0.069 * quiet +
    0.05 * hug * side
  const waistRoll =
    b[2] * walk * (guard ? 0.32 : 0.495) -
    0.033 * saunter * sin(k - 0.32) +
    0.044 * balance -
    0.024 * pause -
    0.017 * caution * sin(k - 0.25) -
    0.021 * travel * sin(k - 0.61) -
    0.037 * rest +
    0.032 * bank +
    0.094 * fall
  const height =
    0.917 -
    crouchSink -
    0.019 * abs(drive) -
    0.013 * abs(landing) -
    0.017 * run -
    (a.sink || 0) -
    (0.036 - 0.012 * quiet) * walk -
    0.014 * caution +
    walk * (0.36 * b[0] - (0.012 + 0.011 * run) * cos(2 * k - 0.38)) -
    0.031 * reach -
    0.009 * abs(balance) -
    0.008 * saunter * cos(2 * k - 0.8) -
    0.018 * pivot -
    0.032 * hug * v * (1 + cos(2 * k)) +
    0.005 * travel * (cos(k * 2 - 0.38) - 0.47 * crossing)
  root.position.set(
    a.x + (a.nx || 0) * hug * (a.gapPad || 0),
    a.y || 0,
    a.z + (a.nz || 0) * hug * (a.gapPad || 0),
  )
  root.rotation.y = a.yaw
  pelvis.position.set(
    weightShift + (guard ? 0 : 0.017 * pivot * cos(turnStep)),
    mix(height, 0.17 + 0.053 * abs(a.roll || 0), fall) - 0.022 * drop - 0.026 * (a.impact || 0),
    -0.073 * lift -
      0.047 * (a.kneel || 0) -
      0.018 * drive +
      0.009 * walk * sin(k * 2 - 0.45) +
      0.003 * breath,
  )
  pelvis.rotation.set(
    1.54 * (0.71 * fall + 0.29 * smooth(fall)) + 0.019 * walk * sin(k * 2 - 0.81) + 0.064 * lift,
    waistYaw + (a.roll || 0),
    waistRoll,
  )
  const thorax =
    (b[3] * 1.46 - b[1] * 0.68) * walk -
    0.071 * saunter * cos(k - 0.71) +
    0.134 * scan +
    0.107 * swivel +
    0.049 * pause -
    0.107 * caution -
    0.05 * travel * cos(k - 0.66) +
    0.098 * counter +
    0.109 * (a.look || 0) -
    0.203 * quiet +
    0.33 * turn -
    0.117 * bank +
    0.202 * side * hug +
    0.18 * anticipate -
    0.151 * rest -
    0.32 * toss
  const arc =
    0.82 * walk * b[5] -
    0.021 * walk * cos(k * 2 - 0.36) +
    0.014 * travel * cos(k * 2 - 0.83) -
    0.018 * abs(landing) +
    0.014 * breath +
    0.015 * caution * sin(k - 1.28)
  const roll =
    (0.82 * b[4] - 0.35 * b[2]) * walk -
    0.04 * saunter * sin(k - 0.76) +
    0.023 * balance +
    0.02 * pause -
    0.064 * quiet +
    0.041 * rest -
    0.148 * bank -
    0.018 * walk * cos(k + 0.52) +
    0.058 * travel * sin(k - 0.64) +
    0.038 * trail
  spine.rotation.set(lean + arc + 0.024 * drop, thorax + (a.torque || 0), roll + (a.bend || 0), 'YXZ')
  const gaze =
    look +
    poise * (a.attention || 0) -
    0.099 * counter +
    0.032 * travel * sin(0.731 * k + 0.61) +
    0.441 * turn +
    0.34 * anticipate +
    0.155 * bank
  head.rotation.set(
    0.029 -
      0.68 * (lean + arc) +
      0.53 * walk * b[6] +
      0.035 * patrol +
      0.013 * saunter * sin(2 * k - 0.81) -
      0.047 * check +
      0.065 * caution +
      0.022 * travel * sin(2 * k - 0.34) +
      0.013 * breath +
      0.127 * blow -
      0.09 * fall +
      0.08 * quiet +
      (a.nod || 0) +
      0.43 * (a.lean || 0),
    gaze -
      0.736 * (waistYaw + thorax) +
      0.134 * side * hug +
      0.062 * quiet +
      0.036 * rest +
      0.032 * still * sin(t * 0.82),
    -0.74 * (waistRoll + roll) - 0.039 * still + 0.087 * turn - 0.18 * bank + 0.015 * sin(t * 1.56),
  )
  const event = guard ? a.mode === 'held' && a.event : a.act?.kind === 'sweep' && a.act.g.event
  const accent = event ? smooth(1 - abs(event.age - event.hit - 0.067) / 0.178) : 0
  if (event) {
    head.rotation.z +=
      event.sign * (guard ? -0.117 * accent + 0.13 * a.scuffle : 0.114 * load - 0.23 * accent)
  }
  if (m.expression) m.expression(a, event ? event.age : t)
  articulate(m)

  // Match the leading shoulder to the other actor's actual size and
  // rib rotation. Transfer the residual to the hips before solving the
  // planted legs. Nothing below this point changes a bone length.
  if (event && !guard) {
    const s = event.sign,
      u = event.age - event.entry,
      h = event.age - event.hit
    const sternum = event.g.model.spine
    const phase = smooth((u + 0.196) / 0.309) * (1 - smooth((h + 0.149) / 0.285))
    if (phase > 0) {
      const shoulder = m.chest.localToWorld(V(s * 0.161, 0.438 - 0.22539, 0.00619))
      const aim = sternum.localToWorld(V(s * (0.34 - 0.018 * a.scuffle), 0.399 + 0.019 * a.scuffle, -0.127))
      const diff = root.worldToLocal(aim).sub(root.worldToLocal(shoulder))
      diff.y = clamp(diff.y * 0.71, -0.042, 0.056)
      diff.clampLength(0, 0.156)
      pelvis.position.addScaledVector(diff, phase * 0.957)
    }
  }
  if (locks)
    locks(
      t,
      k,
      v,
      turn,
      -0.072 * lift - 0.063 * load + 0.023 * walk * sin(k * 2),
      0.14 * load + 0.713 * accent,
    )
  for (const l of limbs) {
    const { s, clav, arm, elbow, hand } = l
    const phase = k + (s > 0 ? PI : 0),
      i = s < 0 ? 9 : 22
    footwork(l, a, phase, height, v, crouch, hug, fall, drop)
    const light = s < 0 && wick && !a.lostLamp && fall < 0.02
    const carrying = light
      ? guard
        ? a.event
          ? 1 - smooth((a.event.age - a.event.entry + 0.012) / 0.213)
          : 1
        : lamp
      : 0
    const stride = cos(phase - 0.22),
      lead = sin(phase - 0.27)
    const reachY =
      -0.014 * walk * stride +
      0.012 * saunter * sin(phase - 0.84) +
      0.009 * s * balance +
      0.008 * breath +
      0.011 * travel * sin(phase - 0.86) +
      0.005 * travel * cos(k * 2 - 0.92)
    const level =
      b[i + 12] * walk * 0.63 +
      reachY * 0.32 +
      0.014 * quiet +
      0.023 * load +
      0.013 * notice +
      0.023 * carrying
    const slide =
      0.018 * caution -
      0.011 * saunter * cos(phase - 0.35) +
      0.016 * s * scan -
      0.022 * walk * stride -
      0.009 * travel * cos(phase - 0.54) +
      0.008 * quiet +
      0.019 * load +
      0.023 * carrying
    if (guard && event) {
      const w =
        smooth((event.age - event.entry + 0.06) / 0.224) *
        (1 - smooth((event.age - event.hit + 0.035) / 0.313))
      shoulder(l, level - w * (s === event.sign ? 0.058 : 0.019), slide - 0.018 * w)
    } else shoulder(l, level, slide)
    const len = l.upper + l.lower,
      wall = (1 + s * side) * 0.5

    // Relative wrist trajectories preserve the small differences between
    // successive left and right contacts in the source performance.
    const surge = 0.104 * run * stride + 0.047 * quiet * stride
    // A measured patrol has a shorter forward arc than a hurried
    // stride. Keep some swing in the trailing hand even under the cape.
    const amplitude = guard
      ? mix((s > 0 ? 0.49 : 0.53) - (a.heavy ? 0.075 : 0), 0.77, run)
      : s > 0
        ? 0.68
        : 0.92
    let fwd = 0.043 + 0.023 * rest + walk * (b[i + 8] * amplitude - surge) - 0.018 * drive
    let lateral =
      0.04 + walk * (0.017 + b[i + 6] * 0.56) + 0.011 * quiet + 0.042 * run + 0.017 * notice + 0.016 * grip
    let rise = 0.013 + walk * (0.029 + b[i + 7] * 0.51) + 0.086 * run + 0.027 * grip
    // An empty hand gathers a little of the dress. Both shoulders stay
    // relaxed while the candle is held forward and clear of the fabric.
    if (!guard) {
      const gather = (s > 0 ? 0.68 : 0.18) * poise
      const lag = cos(phase - 0.52)
      fwd =
        mix(fwd, 0.146 - 0.072 * lag * walk + 0.013 * breath, gather) +
        0.056 * caution +
        quiet * (s > 0 ? -0.051 : 0.112) +
        0.09 * toss -
        0.055 * reach
      rise +=
        0.097 * gather +
        0.051 * caution +
        0.043 * quiet +
        0.11 * reach +
        0.218 * toss -
        0.034 * gather * walk * lag +
        0.009 * gather * breath
      lateral += 0.018 * gather + 0.022 * reach + walk * 0.012 * sin(phase - 0.77)
      // Free arm extends behind the hip, bending as it comes through
      // the low point. The hand lags the shoulder at both reversals.
      const swing = cos(phase - 0.59)
      fwd +=
        follow * (-0.076 * swing - 0.065 + 0.014 * sin(2 * phase - 0.37)) - 0.051 * settle + 0.079 * s * trail
      rise += follow * (-0.022 - 0.021 * swing + 0.011 * sin(phase - 0.54)) + 0.033 * abs(trail)
      lateral += follow * (0.011 + 0.018 * sin(phase - 0.73)) - 0.039 * s * counter + 0.016 * s * trail
      fwd = mix(fwd, wall ? 0.374 : -0.137, hug)
      rise = mix(rise, wall ? 0.224 : 0.098, hug)
      lateral = mix(lateral, wall ? 0.052 : 0.13, hug)
    } else {
      // More wrist travel than elbow travel, with a different arc
      // for the lamp carrier and the unencumbered shoulder.
      const free = 1 - carrying
      const arc = cos(phase - 0.61)
      const drift = (a.afterTurn || 0) * patrol
      const settle = patrol * (a.chestDrive || 0)
      fwd +=
        0.068 * notice -
        0.033 * shoulderLag * arc -
        0.032 * settle +
        free * (0.078 * s * drift + 0.014 * pause - 0.021 * patrol)
      rise +=
        0.048 * notice +
        shoulderLag * (0.014 - 0.024 * arc + 0.009 * sin(2 * phase - 0.48)) +
        0.016 * abs(drift) +
        0.009 * free * pause
      lateral += 0.009 * shoulderLag * sin(phase - 0.84) - 0.021 * saunter - 0.029 * s * swivel
    }
    const pendulum = 0.013 * sin(t * 1.95) + 0.016 * walk * sin(k - 0.86)
    if (carrying) {
      fwd = mix(
        fwd,
        guard
          ? 0.209 -
              0.061 * walk * cos(phase - 0.68) +
              0.084 * notice +
              0.035 * check +
              0.024 * pause -
              0.034 * swivel
          : 0.317 -
              0.053 * travel * cos(phase - 0.61) -
              0.014 * settle +
              0.026 * counter -
              0.021 * quiet -
              0.082 * blow,
        carrying,
      )
      rise = mix(
        rise,
        guard
          ? 0.107 +
              0.103 * notice +
              0.017 * walk * sin(phase - 0.91) +
              0.042 * check +
              0.012 * pause +
              0.021 * abs(swivel)
          : 0.254 +
              0.056 * quiet +
              0.061 * hug +
              0.136 * blow +
              pendulum +
              0.022 * travel * cos(2 * k - 0.55) -
              0.012 * travel * crossing,
        carrying,
      )
      lateral = mix(
        lateral,
        guard
          ? 0.093 + 0.022 * walk * lead
          : 0.089 +
              0.025 * travel * sin(phase - 0.87) +
              0.043 * trail +
              0.039 * quiet -
              0.084 * blow +
              0.047 * hug,
        carrying,
      )
    }
    const target = V(s * lateral, -len + rise, fwd)
    // Remove the torso pitch from the passive arm. It hangs under gravity
    // even while the body leans or changes direction.
    const frame = m.chest.getWorldQuaternion(new T.Quaternion()).invert().multiply(root.quaternion)
    const slack = V(
      s * (0.263 + 0.052 * quiet - 0.087 * carrying),
      -0.19 - 1.07 * carrying,
      -1 + 0.132 * quiet + 0.442 * carrying,
    )
    const down = new T.Quaternion().slerp(frame, (1 - fall) * (0.79 - 0.32 * load) * (1 - hug * 0.4))
    target.applyQuaternion(down)
    slack.applyQuaternion(down)
    const q = clav.quaternion.clone().invert()
    arm.quaternion.identity()
    elbow.quaternion.identity()
    hinge(l, target.applyQuaternion(q), slack.applyQuaternion(q))
    hand.rotation.set(
      0.003 +
        0.063 * shoulderLag * cos(phase - 0.87) * (1 - carrying) +
        0.106 * walk * lead -
        0.145 * follow * cos(phase - 0.95) * (1 - carrying) -
        0.124 * caution +
        0.094 * quiet -
        0.161 * carrying,
      s * (0.161 - 0.3 * carrying + 0.08 * lead * walk + 0.071 * quiet),
      s * (0.113 + 0.079 * hug - 0.076 * carrying),
    )
    if (fall > 0) settleArm(a, l)
    if (light) {
      if (!guard) {
        wick.visible = lamp > 0.07 && !a.hidden
        wick.scale.setScalar(0.25 + 0.75 * smooth(lamp / 0.64))
        flame.rotation.z = 0.103 * sin(t * 11) + 0.14 * sin(t * 16)
        flame.rotation.x = -0.28 * v - 0.19 * hug + 0.73 * blow
        flame.scale.y =
          (1 + 0.21 * sin(t * 25) + 0.12 * sin(t * 31)) * (1 - 0.43 * crouch) * Math.sqrt(a.glow ?? 1)
      }
      flame.visible = !a.hidden && (a.glow ?? 1) > 0.028 && load < 0.85
    }
  }

  m.drape?.(a, t)
  cloth.step(a, t)
  if (!guard) {
    let smoke = a.model.smoke
    smoke.visible = a.smoke > 0 && !a.hidden
    if (smoke.visible) {
      smoke.material.uniforms.age.value = 1.115 - a.smoke
      smoke.material.uniforms.drift.value = v
    }
  }
  if (guard && wick && a.mode === 'down' && !a.lostLamp) wick.visible = false
  if (wick && !a.lostLamp) {
    let p = flame.getWorldPosition(V())
    a.light = p
    p.y += guard ? 0.098 : 0.041
    if (a.mode !== 'held') {
      const dx = p.x - a.x,
        dz = p.z - a.z,
        c = cos(a.yaw),
        s = sin(a.yaw)
      a.socket = { x: c * dx - s * dz, y: p.y, z: c * dz + s * dx }
    }
  }
}

// The wick exhales for a second. Trace through a small volume in the hand's
// frame so its profile follows the last tilt of the candle, even in a turn.
function wisp(wick) {
  const mat = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: { age: { value: 0 }, drift: { value: 0 } },
    vertexShader: `
 varying vec3 pos,dir;
 void main(){
   pos=position;dir=position-(inverse(modelMatrix)*vec4(cameraPosition,1.)).xyz;
   gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
 }`,
    fragmentShader: `
 varying vec3 pos,dir;
 uniform float age,drift;
 void main(){
  vec3 ray=normalize(dir);
  float density=0.;
  for(int i=0;i<19;i++){
   vec3 q=pos+ray*(float(i)+.5)*.068;
   q.y+=.5;
   float a=age-q.y*.91;
   if(q.y<0.||q.y>1.||a<0.)continue;
   vec2 center=vec2(sin(q.y*9.-age*5.),cos(q.y*12.-age*6.));
   vec2 p=q.xz-center*(.012+.058*q.y)-vec2(-.096,.16-drift*.35)*q.y;
   float r=.03+.137*q.y+.025*age;
   density+=exp(-dot(p,p)/(r*r))*smoothstep(0.,.1,a)*(1.-smoothstep(.1,.65,a))*(1.-q.y);
  }
  gl_FragColor=vec4(.54,.488,.432,min(.41,density*.21)*(1.-smoothstep(.88,1.21,age)));
 }`,
  })
  let w = new T.Mesh(new T.BoxGeometry(0.33, 0.475, 0.33), mat)
  w.layers.set(1)
  wick.add(w)
  w.position.y = 0.5
  w.visible = false
  return w
}
