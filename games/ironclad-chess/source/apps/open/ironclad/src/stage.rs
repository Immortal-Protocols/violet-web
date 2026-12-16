//! One unmoving camera. The same projection supplies the floor, feet and hit regions.
use crate::ink::*;
use crate::rules::Move;
#[derive(Copy, Clone, Debug)]
pub struct Spot {
    pub x: i32,
    pub y: i32,
    pub w: i32,
}
impl Spot {
    pub fn mix(self, b: Self, t: f32) -> Self {
        let f = |a: i32, b: i32| a + ((b - a) as f32 * t).round() as i32;
        Self {
            x: f(self.x, b.x),
            y: f(self.y, b.y),
            w: f(self.w, b.w),
        }
    }
}
fn point(file: f32, rank: f32) -> Spot {
    let k = rank / (11.4 - 0.425 * rank);
    let w = 120. + 36. * k;
    Spot {
        x: (752. + (file - 4.) * w).round() as i32,
        y: (178. + 474. * k).round() as i32,
        w: w.round() as i32,
    }
}
pub fn foot(i: usize) -> Spot {
    point((i % 8) as f32 + 0.5, (i / 8) as f32 + 0.77)
}
// Stagger the two starting ranks. Their feet remain inside the playable tiles.
pub fn stand(i: usize, c: u8) -> Spot {
    let mut f = foot(i);
    let toward = if i % 8 < 4 { 1 } else { -1 };
    let rank = i / 8;
    if c.eq_ignore_ascii_case(&b'p') {
        if rank == 1 || rank == 6 {
            f.x += toward * 28;
        }
        if rank == 1 {
            f.y += 3;
        }
    } else if rank == 0 || rank == 7 {
        f.x -= toward * 24;
        f.y += if rank == 0 { -11 } else { 7 };
    }
    f
}
pub fn center(i: usize) -> Spot {
    point((i % 8) as f32 + 0.5, (i / 8) as f32 + 0.5)
}
pub fn hit(x: i32, y: i32, pos: &[u8; 64], targets: &[Move]) -> Option<usize> {
    let mut cell = None;
    for j in 0..8 {
        let a = point(0., j as f32);
        let b = point(0., j as f32 + 1.);
        if (a.y..b.y).contains(&y) {
            let l = a.x + (b.x - a.x) * (y - a.y) / (b.y - a.y);
            if x >= l && x < W - l {
                cell = Some(j * 8 + ((x - l) * 8 / (W - 2 * l)) as usize);
            }
            break;
        }
    }
    if cell.is_some_and(|i| targets.iter().any(|m| m.to == i) || pos[i] != b'.') {
        return cell;
    }
    for i in (0..64).rev() {
        if pos[i] == b'.' {
            continue;
        }
        let f = stand(i, pos[i]);
        if (x - f.x).abs() < f.w / 5
            && y < f.y
            && y > f.y - f.w * if pos[i].eq_ignore_ascii_case(&b'p') { 5 } else { 8 } / 10
        {
            return Some(i);
        }
    }
    cell
}
fn cell(i: usize, d: i32) -> [(i32, i32); 4] {
    let x = (i % 8) as f32;
    let y = (i / 8) as f32;
    let a = point(x, y);
    let b = point(x + 1., y);
    let c = point(x + 1., y + 1.);
    let f = point(x, y + 1.);
    [
        (a.x + d, a.y + d),
        (b.x - d, a.y + d),
        (c.x - d, c.y - d),
        (f.x + d, f.y - d),
    ]
}
fn rule(p: &mut Page, i: usize, d: i32, c: u8, t: i32) {
    let [a, b, f, e] = cell(i, d);
    p.path(&[a, b, f, e, a], t, c)
}
pub fn mark(p: &mut Page, i: usize, capture: bool) {
    rule(p, i, 4, P, 5);
    rule(p, i, 4, B, 3);
    let m = center(i);
    for (x, y) in cell(i, 5) {
        let (sx, sy) = ((m.x - x).signum(), (m.y - y).signum());
        let a = if capture { 20 } else { 13 };
        p.shape(
            &[(x, y), (x + sx * a, y), (x, y + sy * a)],
            if capture { B } else { P },
            B,
            1,
        )
    }
}
pub fn target(p: &mut Page, i: usize) {
    let f = center(i);
    for (w, h, c) in [(15, 10, P), (12, 8, B), (6, 4, P)] {
        p.ellipse(f.x, f.y, w, h, c)
    }
}
fn backdrop(p: &mut Page) {
    // A restrained stippled stone surround with black inlaid corners.
    for y in 0..H / 2 {
        for x in 0..W / 2 {
            let d = (x - 376).abs();
            let a = 318 - (341 - y) * 70 / 250;
            let k = (d - a).max(73 - y).max(y - 339);
            let c = if k > 55 {
                if (x + y * 3) % 11 == 0 {
                    B
                } else {
                    P
                }
            } else if matches!(k, 55 | 54 | 51 | 48 | 47 | 4 | 1 | 0) {
                B
            } else if k > 6 {
                let f = (d * 80 / (a / 8).max(1) + 4) / 10;
                if (f + y / 12) % 2 == 0 && (x + y * 2) % 4 == 0 {
                    B
                } else {
                    P
                }
            } else {
                P
            };
            p.rect(x * 2, y * 2, 2, 2, c);
        }
    }
    for d in [-1, 1] {
        for (x0, y) in [(184, 129), (77, 676)] {
            let x = 752 + d * (752 - x0);
            p.shape(&[(x - 28, y), (x, y - 24), (x + 28, y), (x, y + 24)], P, B, 2);
            p.shape(&[(x - 20, y), (x, y - 17), (x + 20, y), (x, y + 17)], B, B, 2);
            p.path(&[(x - 10, y), (x, y - 9), (x + 10, y), (x, y + 9), (x - 10, y)], 2, P);
            p.ellipse(x, y, 3, 3, P)
        }
    }
    p.rect(0, 703, W, 17, B);
    for n in 0..94 {
        p.line(n * 16, 714, n * 16 + 9, 706, 2, P)
    }
    p.rect(0, 717, W, 2, P);
}
pub fn carve(p: &mut Page, flip: bool, colour: bool) {
    if colour {
        stone(p)
    } else {
        backdrop(p)
    }
    p.shape(
        &[(249, 155), (1255, 155), (1406, 682), (98, 682)],
        if colour { 5 } else { P },
        if colour { 22 } else { B },
        3,
    );
    p.shape(
        &[(255, 161), (1249, 161), (1398, 677), (106, 677)],
        if colour { 4 } else { P },
        if colour { 21 } else { B },
        2,
    );
    for i in 0..64 {
        let [(x, y), (a, _), (b, v), (u, _)] = cell(i, 0);
        let dark = (i + i / 8) % 2 != 0;
        for j in y..v {
            let l = x + (u - x) * (j - y) / (v - y);
            let e = a + (b - a) * (j - y) / (v - y);
            if colour {
                let tone = if dark { 4 } else { 9 };
                for q in l..=e {
                    let z = vein(q / 2 + (i as i32 % 5) * 31, j / 2);
                    let c = if j >= v - 2 || q >= e - 2 {
                        if dark {
                            2
                        } else {
                            8
                        }
                    } else if j < y + 2 || q <= l + 1 {
                        if dark {
                            6
                        } else {
                            11
                        }
                    } else if z.abs() < 0.11 {
                        tone + 1
                    } else if z > 0.93 {
                        if dark {
                            5
                        } else {
                            8
                        }
                    } else {
                        tone
                    };
                    p.dot(q, j, c)
                }
                continue;
            }
            p.span(l, e, j, if dark { B } else { P });
            if dark && j > y + 3 && j < v - 2 {
                let z = j / 2;
                for h in (l / 2 + 2..e / 2 - 1).filter(|h| (h + z).rem_euclid(5) == 0) {
                    if (h / 3 + z * 7).rem_euclid(9) > 1 {
                        p.span(h * 2, h * 2 + 1, j, P)
                    }
                }
            }
        }
        if !colour {
            rule(p, i, 0, B, 2)
        }
    }
    for i in 0..8 {
        let Spot { x, .. } = point(i as f32 + 0.5, 8.);
        let Spot { x: l, y, .. } = point(0., i as f32 + 0.5);
        let k = if flip { 7 - i } else { i };
        letter(p, k, x - 5, 656, colour);
        letter(p, 15 - k, l - 18, y - 8, colour);
        letter(p, 15 - k, W - l + 8, y - 8, colour);
    }
}
fn vein(x: i32, y: i32) -> f32 {
    let (x, y) = (x as f32, y as f32);
    (x * 0.054
        + y * 0.107
        + 0.8 * (x * 0.139 - y * 0.089).sin()
        + 0.35 * (x * 0.33 + y * 0.28).cos()
        + 0.12 * (x * 0.68 - y * 0.63).sin())
    .sin()
}
fn stone(p: &mut Page) {
    for j in 0..360 {
        for i in 0..752 {
            let d = (i - 376i32).abs();
            let a = 323 - (341 - j) * 71 / 250;
            let k = (d - a).max(67 - j).max(j - 342);
            let c = match k {
                0 | 3 | 33 | 36 => 21,
                1 | 34 => 23,
                2 | 35 => 22,
                4 | 32 | 37 => 2,
                5..=31 => {
                    if (d * 40 / a + j / 13) % 2 == 0 {
                        5
                    } else {
                        4
                    }
                }
                _ => {
                    if k > 37 && ((i + j) % 11 == 0) && (j % 3 == 0) {
                        4
                    } else {
                        2
                    }
                }
            };
            p.rect(2 * i, 2 * j, 2, 2, c);
        }
    }
    for d in [-1, 1] {
        for (x0, y) in [(214, 110), (75, 676)] {
            let x = 752 + d * (752 - x0);
            for (r, c) in [(23, 20), (20, 22), (16, 2), (12, 21), (8, 23), (5, 22)] {
                p.poly(&[(x - r, y), (x, y - r), (x + r, y), (x, y + r)], c)
            }
        }
    }
    p.rect(0, 690, W, 30, 2);
    for i in 0..82 {
        let x = 98 + 16 * i;
        p.rect(x, 690, 14, 12, 20);
        p.rect(x, 690, 10, 10, 21);
        p.rect(x, 690, 6, 7, 22)
    }
    p.rect(96, 702, 1312, 2, 22)
}
fn letter(p: &mut Page, k: usize, x: i32, y: i32, colour: bool) {
    let c = if colour { 23 } else { B };
    match k {
        0 => {
            p.path(&[(x + 0, y + 16), (x + 5, y + 0), (x + 11, y + 16)], 2, c);
            p.path(&[(x + 2, y + 10), (x + 9, y + 10)], 2, c);
        }
        1 => {
            p.path(
                &[
                    (x + 0, y + 16),
                    (x + 0, y + 0),
                    (x + 7, y + 0),
                    (x + 10, y + 3),
                    (x + 9, y + 6),
                    (x + 3, y + 8),
                    (x + 9, y + 9),
                    (x + 11, y + 12),
                    (x + 9, y + 15),
                    (x + 0, y + 16),
                ],
                2,
                c,
            );
        }
        2 => {
            p.path(
                &[
                    (x + 10, y + 3),
                    (x + 8, y + 0),
                    (x + 4, y + 0),
                    (x + 0, y + 5),
                    (x + 0, y + 11),
                    (x + 3, y + 16),
                    (x + 8, y + 16),
                    (x + 11, y + 13),
                ],
                2,
                c,
            );
        }
        3 => {
            p.path(
                &[
                    (x + 0, y + 16),
                    (x + 0, y + 0),
                    (x + 6, y + 0),
                    (x + 10, y + 4),
                    (x + 11, y + 10),
                    (x + 8, y + 15),
                    (x + 0, y + 16),
                ],
                2,
                c,
            );
        }
        4 => {
            p.path(
                &[(x + 10, y + 0), (x + 0, y + 0), (x + 0, y + 16), (x + 11, y + 16)],
                2,
                c,
            );
            p.path(&[(x + 0, y + 8), (x + 7, y + 8)], 2, c);
        }
        5 => {
            p.path(&[(x + 0, y + 16), (x + 0, y + 0), (x + 10, y + 0)], 2, c);
            p.path(&[(x + 0, y + 8), (x + 7, y + 8)], 2, c);
        }
        6 => {
            p.path(
                &[
                    (x + 10, y + 3),
                    (x + 6, y + 0),
                    (x + 2, y + 1),
                    (x + 0, y + 6),
                    (x + 0, y + 12),
                    (x + 3, y + 16),
                    (x + 10, y + 15),
                    (x + 10, y + 9),
                    (x + 6, y + 9),
                ],
                2,
                c,
            );
        }
        7 => {
            p.path(&[(x + 0, y + 0), (x + 0, y + 16)], 2, c);
            p.path(&[(x + 0, y + 8), (x + 10, y + 8)], 2, c);
            p.path(&[(x + 10, y + 0), (x + 10, y + 16)], 2, c);
        }
        8 => {
            p.path(&[(x + 1, y + 4), (x + 6, y + 0), (x + 6, y + 16)], 2, c);
            p.path(&[(x + 1, y + 16), (x + 10, y + 16)], 2, c);
        }
        9 => {
            p.path(
                &[
                    (x + 0, y + 3),
                    (x + 4, y + 0),
                    (x + 8, y + 0),
                    (x + 10, y + 4),
                    (x + 9, y + 7),
                    (x + 0, y + 16),
                    (x + 11, y + 16),
                ],
                2,
                c,
            );
        }
        10 => {
            p.path(
                &[
                    (x + 0, y + 1),
                    (x + 10, y + 0),
                    (x + 4, y + 7),
                    (x + 9, y + 8),
                    (x + 11, y + 12),
                    (x + 8, y + 16),
                    (x + 3, y + 16),
                    (x + 0, y + 14),
                ],
                2,
                c,
            );
        }
        11 => {
            p.path(
                &[(x + 8, y + 16), (x + 8, y + 0), (x + 0, y + 11), (x + 12, y + 11)],
                2,
                c,
            );
        }
        12 => {
            p.path(
                &[
                    (x + 10, y + 0),
                    (x + 1, y + 0),
                    (x + 0, y + 7),
                    (x + 6, y + 6),
                    (x + 10, y + 9),
                    (x + 10, y + 13),
                    (x + 7, y + 16),
                    (x + 2, y + 16),
                    (x + 0, y + 14),
                ],
                2,
                c,
            );
        }
        13 => {
            p.path(
                &[
                    (x + 9, y + 0),
                    (x + 5, y + 1),
                    (x + 1, y + 6),
                    (x + 0, y + 12),
                    (x + 3, y + 16),
                    (x + 8, y + 16),
                    (x + 11, y + 12),
                    (x + 9, y + 8),
                    (x + 5, y + 7),
                    (x + 0, y + 10),
                ],
                2,
                c,
            );
        }
        14 => {
            p.path(&[(x + 0, y + 1), (x + 11, y + 0), (x + 3, y + 16)], 2, c);
            p.path(&[(x + 3, y + 8), (x + 10, y + 8)], 2, c);
        }
        15 => {
            p.path(
                &[
                    (x + 4, y + 7),
                    (x + 1, y + 5),
                    (x + 1, y + 2),
                    (x + 5, y + 0),
                    (x + 9, y + 1),
                    (x + 10, y + 5),
                    (x + 0, y + 11),
                    (x + 1, y + 15),
                    (x + 5, y + 16),
                    (x + 10, y + 14),
                    (x + 10, y + 10),
                    (x + 4, y + 7),
                ],
                2,
                c,
            );
        }
        _ => {}
    }
}
