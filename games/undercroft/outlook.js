import { Form, PI, tau, sin, cos, max, rng } from './shapes.js'
import { material } from './render.js'
export function outlook(room) {
  // The portcullis opens straight onto the stone causeway, in the same space as the stairs.
  let f = new Form(),
    r = rng(398),
    earth = 0x7b6656,
    slate = 0x524749,
    z0 = -room.h
  f.block(0, 3, -48, 105, 72, 2, 0xffce93, 0, 11)
  for (let j = 0; j < 35; j++) {
    let z = z0 - 0.29 - j * 0.54
    for (let i = 0; i < 6; i++)
      f.block(
        (i - 2.5) * 0.51,
        0.762,
        z,
        0.5,
        0.29,
        0.53,
        i % 3 === 1 ? earth : 0x8e7965,
        0.024,
        0,
        0.018,
      )
    for (let s of [-1, 1]) {
      f.block(s * 1.435, 0.08, z, 0.36, 2.51, 0.54, slate, 0.026)
      f.block(s * 1.435, 1.38, z, 0.454, 0.176, 0.546, earth, 0.024)
      if (j % 4 < 2) f.block(s * 1.435, 1.61, z, 0.359, 0.434, 0.531, slate, 0.029)
    }
  }
  for (let s of [-1, 1]) {
    for (let j = 0; j < 6; j++) {
      let x = s * (2.7 + j * 2.98),
        z = z0 - 1.53 - j * 0.26
      f.block(x, 1.53, z, 3, 0.996, 0.9, earth, 0.03)
      for (let i = 0; i < 4; i++)
        f.block(x + s * (i - 1.5) * 0.75, 2.13, z, 0.51, 0.551, 0.91, slate, 0.03)
    }
    for (let j = 0; j < 32; j++) {
      let x = s * (2.53 + r() * 22),
        z = z0 - 5 - r() * 21,
        y = 1 + r() * 2.35
      f.rod([x, -4, z], [x, y, z], 0.14, 0x261d19, 6, 1, 0.063)
      for (let i = 0; i < 8; i++) {
        let radius = (1.22 - 0.119 * i) * (0.89 + r() * 0.31),
          v = y - 3.25 + i * 0.672
        for (let a = 0; a < 9; a++) {
          let k = (tau * a) / 9 + i * 0.61,
            len = radius * (0.82 + 0.34 * r()),
            dx = sin(k) * len,
            dz = cos(k) * len
          let p0 = [x + dx, v - r() * 0.44, z + dz],
            p1 = [x + dx * 0.45 - dz * 0.4, v - 0.13, z + dz * 0.45 + dx * 0.4],
            p2 = [x + dx * 0.47 + dz * 0.43, v + 0.051, z + dz * 0.47 - dx * 0.43],
            p3 = [x + dx * 0.11, v + 0.53 + r() * 0.59, z + dz * 0.11]
          let c = [0.14 + r() * 0.03, 0.134, 0.118]
          f.face(p0, p1, p3, c)
          f.face(p2, p0, p3, c)
          f.face(p1, p2, p3, c)
        }
      }
    }
    for (let i = 0; i < 4; i++) {
      let x = s * (4.74 + r() * 10),
        z = -26 - r() * 9,
        y = 4.68 + r() * 4
      f.rod([x, -3, z], [x, y, z], 1.19, earth, 12, 0, 1.12)
      f.rod([x, y - 0.29, z], [x, y + 0.102, z], 1.29, slate, 12)
      for (let j = 0; j < 12; j++) {
        let k = (tau * j) / 12
        f.block(x + 1.17 * sin(k), y - 0.66, z + 1.17 * cos(k), 0.22, 0.75, 0.157, slate, 0.021, 0, 0, k)
        f.block(x + 1.13 * sin(k), y - 1.36, z + 1.13 * cos(k), 0.136, 0.46, 0.1, 0x120e10, 0, 0, 0, k)
      }
      f.rod([x, y + 0.08, z], [x, y + 3.72, z], 1.49, 0x2d2522, 12, 0, 0.048)
      f.rod([x, y + 3.63, z], [x, y + 4.83, z], 0.038, 0x261f1c, 5, 2)
    }
  }
  for (let i = -33; i <= 33; i++) {
    let x = i * 1.21,
      z = -34 - r() * 9,
      y = 3.96 + 1.44 * sin(i * 0.25) + 0.96 * sin(i * 0.51) + r() * 1.44
    f.rod([x, -8, z], [x, y, z], 28.62, 0x524553, 8, 0, 0.052)
  }
  f.mesh(room.root, material)
}
