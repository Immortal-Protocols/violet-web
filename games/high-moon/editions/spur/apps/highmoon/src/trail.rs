//! Landmarks persist in world space. A trail claim is (cell, local slot).
//! Ranch checkpoints retain visited caches. Extraction starts a fresh trail.
use crate::{
    graphite::{smooth, Model, FUR, HOLE, LAMP, P, REED, RIDGE, SOOT, Z},
    ink::*,
    plant::BOOTS,
    range::*,
};
use std::collections::BTreeSet;
type Id = (i32, i32, u8);
#[derive(Default)]
pub struct Bag {
    pub reveal: u8,
    pub from: V,
    pub coins: u32,
    pub guns: u16,
    pub parts: u16,
    pub opened: BTreeSet<Id>,
    pub owned: u16,
    pub fitted: u16,
    pub focus: u8,
    pub timer: f32,
    last: Option<Id>,
}
impl Bag {
    pub fn count(&self) -> u32 {
        self.guns.count_ones() + self.parts.count_ones()
    }
}
#[derive(Clone, Copy)]
pub struct Place {
    pub at: V,
    pub id: Id,
    pub kind: u8,
}
// Each landmark has one source of truth for depth, solidity and its map sign.
pub const HORN: V = V(0., -805.);
pub const GRAVES: V = V(701., 318.);
pub const RIBS: V = V(-675., -314.);
pub const SIGNS: [&str; 4] = ["CACHE", "LONGHORN", "NINE GRAVES", "WHALE FALL"];
fn district(i: i32, j: i32, mut emit: impl FnMut(Place)) {
    let origin = START + V(i as f32 * 1710., j as f32 * 2050.);
    let start = i == 0 && j == 0;
    let salt = noise((i as u32).wrapping_mul(1729) ^ (j as u32).wrapping_mul(859));
    let mut add = |offset: V, slot: u8, kind: u8| {
        emit(Place {
            at: origin + offset,
            id: (i, j, slot),
            kind,
        })
    };
    if start || salt % 3 == 1 {
        add(V(314., -9.), 0, 0);
    }
    for (n, delta) in [HORN, GRAVES, RIBS].iter().enumerate() {
        if !start && (salt % 5 == 0 || salt as usize % 3 != n) {
            continue;
        }
        let kind = if start {
            n as u8 + 1
        } else {
            ((i + 2 * j + n as i32).rem_euclid(3)) as u8 + 1
        };
        let mut at = *delta;
        if !start {
            if n == 1 {
                at.1 += 270.;
            }
            at = at + V((rnd(salt ^ 172) - 0.5) * 62., (rnd(salt ^ 53) - 0.5) * 96.);
        }
        add(at, n as u8 + 1, kind);
        match kind {
            1 => add(at + V(0., -169.), 10, 10),
            2 => {
                for (idx, (x, y)) in [
                    (-158., -88.),
                    (-120., -24.),
                    (-113., -136.),
                    (-64., -130.),
                    (10., -182.),
                    (84., -71.),
                    (124., -128.),
                    (158., -49.),
                    (139., 64.),
                ]
                .into_iter()
                .enumerate()
                {
                    add(at + V(x, y), 20 + idx as u8, 11 + (idx % 3) as u8)
                }
            }
            _ => add(at + V(0., -132.), 30, 14),
        }
    }
}
pub fn solids(i: i32, j: i32, hunters: bool, mut put: impl FnMut(V, f32, f32)) {
    // The fences mark an entrance. The solid part is the building itself.
    for at in crate::prairie::RANCH {
        let tile = at - START;
        if (tile.0 / 1710.).round() as i32 == i && (tile.1 / 2050.).round() as i32 == j {
            put(at - V(0., 78.), 116., 61.);
        }
    }
    district(i, j, |a| match a.kind {
        10 => put(a.at - V(0., 78.), 148., 72.),
        2 if hunters => put(a.at - V(0., 104.), 202., 119.),
        11..=13 if !hunters => put(a.at - V(0., 31.), 19., 34.),
        14 => put(a.at - V(0., 69.), 154., 49.),
        _ => {}
    });
}
pub fn near(pos: V, emit: impl FnMut(Place)) {
    survey(pos, 1, emit)
}
fn survey(pos: V, span: i32, mut emit: impl FnMut(Place)) {
    let d = pos - START;
    let x = (d.0 / 1710.).round() as i32;
    let y = (d.1 / 2050.).round() as i32;
    for i in x - span..=x + span {
        for j in y - span..=y + span {
            district(i, j, &mut emit);
        }
    }
}
pub fn closest(f: &Fight) -> (&'static str, V) {
    let p = f.hero + BOOTS;
    if f.bag.focus == 4 {
        let (i, at) = crate::prairie::nearest(p);
        return (crate::prairie::NAMES[i], at - p);
    }
    let mut best = V(90000., 0.);
    let mut fallback = ("CACHE", best);
    let mut name = "CACHE";
    survey(p, 3, |a| {
        let d = a.at - p;
        if a.kind >= 4 || f.bag.opened.contains(&a.id) {
            return;
        }
        if d.len() < fallback.1.len() {
            fallback = (SIGNS[a.kind as usize], d);
        }
        if (f.bag.focus == 0 || a.kind == f.bag.focus) && d.len() < best.len() {
            best = d;
            name = SIGNS[a.kind as usize];
        }
    });
    if best.0 == 90000. {
        fallback
    } else {
        (name, best)
    }
}
fn find(mask: u16, count: usize, start: usize) -> Option<usize> {
    (0..count)
        .map(|i| (i + start) % count)
        .find(|&i| mask & (1 << i) == 0)
}
pub fn scavenge(f: &mut Fight, dt: f32) {
    f.bag.timer = (f.bag.timer - dt).max(0.);
    let pos = f.hero + BOOTS;
    near(pos, |place| {
        if place.kind >= 10 || (place.at - pos).len() > 82. || !f.bag.opened.insert(place.id) {
            return;
        }
        let (x, y, z) = place.id;
        let roll = noise(
            f.t.seed
                ^ (x as u32).wrapping_mul(3923)
                ^ (y as u32).wrapping_mul(853)
                ^ (z as u32 * 73)
                ^ ((f.t.wave - 1) / 10),
        );
        let mut gold = 8 + roll % 13;
        let bag = &mut f.bag;
        // Distinct field rewards survive the walk back. Only gear and gold
        // go in the bag. A bone shrine restores one heart or grants a guard.
        if place.kind == 3 {
            if f.t.hp < f.t.max() {
                f.t.hp += 1;
            } else {
                f.shield = f.shield.saturating_add(1);
            }
        }

        bag.from = place.at;
        bag.reveal = 0;
        match place.kind {
            0 if roll % 5 != 0 && f.t.trinkets != 15 => {
                if let Some(j) = find(f.t.trinkets as u16, 4, (roll >> 12) as usize % 4) {
                    f.t.trinkets |= 1 << j;
                    bag.reveal = j as u8 + 1;
                    gold = 0;
                    f.g = f.t.stat();
                }
            }
            1 => {
                if let Some(i) = find(bag.guns | bag.owned | 1, 5, roll as usize % 5) {
                    bag.guns |= 1 << i;
                    bag.reveal = 5 + i as u8;
                } else {
                    gold += 28
                }
            }
            2 => {
                if let Some(i) = find(bag.parts | bag.fitted, 8, roll as usize % 8) {
                    bag.parts |= 1 << i;
                    bag.reveal = 12 + i as u8;
                } else {
                    gold += 19
                }
            }
            _ => gold += 12,
        }
        bag.coins += gold;
        f.t.cash += gold;

        bag.last = Some(place.id);
        bag.timer = 2.3;
        f.award(5);
        f.cues.push(Cue::Gift);
    })
}

// Tilted, broken surfaces built with the same volume brush as Gravebloom.
fn stone(m: &mut Model, x: P, y: P, w: f32, h: f32, mat: u8) {
    m.rod(x, y, w, h, mat);
    let side = P(-0.51, -0.38, 0.12);
    m.rod(x + side * w, y + side * h, w * 0.56, h * 0.53, FUR);
}
fn relic(m: &mut Model, k: u8, seed: u32, t: f32) {
    let o = P(0., 0., 0.);
    let x = P(1., 0., 0.);
    let y = P(0., 1., 0.);
    match k {
        10 => {
            // A wind-buried steer. Branches of the horns recede in depth.
            let brow = P(0., -14., 94.);
            m.rod(brow, P(-3., 58., 15.), 44., 17., RIDGE);
            m.brush(
                P(-46., -16., 83.),
                P(3., -28., 145.),
                P(47., -11., 80.),
                19.,
                36.,
                18.,
                FUR,
            );
            for d in [-1., 1.] {
                let a = P(d * 35., -7., 99.);
                let b = P(d * 112., -25., 119.);
                let c = P(d * 151., -41., 175. + d * 11.);
                m.brush(a, P(d * 83., -9., 81.), b, 22., 17., 11., FUR);
                m.brush(b, P(d * 145., -29., 136.), c, 12., 8., 0.4, SOOT);
                m.brush(
                    a + Z * 16.,
                    P(d * 82., -7., 92.),
                    b + Z * 8.,
                    3.,
                    1.,
                    0.5,
                    REED,
                );
                m.brush(b + Z * 7., P(d * 145., -29., 141.), c, 1.5, 0.8, 0.2, REED);
                let socket = P(31. * d, 22., 83.);
                m.rod(socket, socket + P(-10. * d, 3., -14.), 14., 10., HOLE);
                m.brush(
                    socket + Z * 14.,
                    socket + x * (d * 18.) + Z * 7.,
                    socket + x * (20. * d) - Z * 18.,
                    5.,
                    2.,
                    0.32,
                    REED,
                );
                m.brush(
                    socket + x * (d * 11.) - Z * 4.,
                    P(51. * d, 31., 52.),
                    P(d * 9., 52., 21.),
                    8.,
                    5.,
                    4.,
                    FUR,
                );
                m.rod(P(d * 11., 40., 59.), P(8. * d, 65., 12.), 7., 9., REED);
                m.rod(P(2. * d, 68., 36.), P(d * 3., 75., 9.), 4., 6., HOLE);
                for j in 0..11 {
                    let i = j as f32;
                    let pt = P(d * (25. + i * 6.), rnd(seed + j * 81) * 37., 1.);
                    m.rod(
                        pt,
                        pt + P(7. * d, 2., 7. + rnd(530 * j + seed) * 17.),
                        1.7,
                        0.18,
                        FUR,
                    );
                }
                for j in 0..5 {
                    let a = P(
                        d * (18. + j as f32 * 4.),
                        56. - j as f32 * 5.,
                        12. + j as f32 * 4.,
                    );
                    m.rod(a, a - Z * 8., 1.7, 0.9, REED);
                }
            }
            let _ = t;
        }
        11..=13 => {
            let top = P(rnd(seed) * 17. - 8., -3., 49. + rnd(seed + 31) * 26.);
            if k == 11 {
                stone(m, o, top, 6., 3., SOOT);
                let c = top * 0.71;
                m.rod(c - x * 18. - Z * 1., c + x * 19. + Z * 3., 4., 3., FUR);
                m.rod(o - x * 12., o + x * 13., 6., 9., SOOT);
            } else {
                let top = top * 0.71;
                for i in 0..5 {
                    let w = i as f32 - 2.;
                    stone(
                        m,
                        x * (w * 6.),
                        top + x * w * 6. - Z * w * w * 1.7,
                        6.,
                        5.,
                        if i == 0 { RIDGE } else { FUR },
                    );
                }
                let at = top * 0.66 + y * 6.;
                for j in 0..3 {
                    m.rod(
                        at - x * 8. - Z * j as f32 * 4.,
                        at + x * (9. - j as f32 * 3.) - Z * j as f32 * 4.,
                        0.83,
                        0.64,
                        REED,
                    );
                }
            }
            for i in 0..7 {
                let n = seed + i * 13;
                let a = x * (rnd(n) - 0.5) * 49. + y * 13.;
                m.rod(
                    a,
                    a + Z * (7. + 20. * rnd(n + 2)) + x * (rnd(n + 3) - 0.5) * 11.,
                    1.8,
                    0.14,
                    SOOT,
                );
            }
        }
        _ => {
            // Whale fall. Paired ribs curl away from a segmented spine.
            for i in 0..12 {
                let u = i as f32 / 11.;
                let at = x * (u * 241. - 128.) + y * (u * 66. - 33.) + Z * 6.;
                let h = (std::f32::consts::PI * u).sin() * (0.8 + 0.17 * rnd(seed + i * 53));
                m.rod(at, at + x * 20. + y * 3., 11., 7., FUR);
                for d in [-1., 1.] {
                    let rib = at + y * d * 62. + Z * (16. + h * 32.);
                    let tip =
                        at + y * d * 21. + Z * (26. + h * 87.) - x * (8. + rnd(seed + i * 7) * 33.);
                    if (i == 4 || i == 7) && d > 0. {
                        m.rod(at, rib, 8., 3., SOOT);
                        continue;
                    }
                    m.brush(at, rib - Z * 27., rib, 8., 7., 5., SOOT);
                    m.brush(rib, rib + Z * (29. + h * 53.), tip, 5., 4., 0.22, FUR);
                }
            }
            stone(m, x * 119. + Z * 9., x * 175. + y * 13., 29., 7., FUR);
            m.ball(P(136., 20., 25.), 9., HOLE);
            m.brush(
                P(109., 29., 5.),
                P(156., 72., 3.),
                P(187., 53., 2.),
                7.,
                4.,
                1.,
                RIDGE,
            );
            for i in 0..8 {
                let a = P(124. + i as f32 * 6., 51., 4.);
                m.rod(a, a + Z * (5. + rnd(seed + i) * 9.), 1.5, 0.12, FUR);
            }
        }
    }
}
// A coffin-sized lockbox, wrapped in black roots. Its lid rotates around
// one fixed hinge. The hot glint is the only bright mark at rest.
fn coffer(m: &mut Model, k: u8, open: f32) {
    let w = [28., 38., 34., 25.][k as usize];
    let x = P(1., 0., 0.);
    let y = P(0., 1., 0.);
    for i in 0..5 {
        let a = P(0., -10. + i as f32 * 5., 10.);
        m.rod(a - x * w, a + x * w, 9., 8., FUR);
    }
    let theta = open * 1.89;
    let lift = y * theta.cos() + Z * theta.sin();
    let up = Z * theta.cos() - y * theta.sin();
    let hinge = P(0., -13., 21.);
    for i in 0..7 {
        let u = i as f32 / 6.;
        let a = hinge + lift * (u * 26.) + up * ((u * std::f32::consts::PI).sin() * 6.);
        m.rod(
            a - x * w,
            a + x * w,
            4.,
            4.,
            if i == 2 { RIDGE } else { SOOT },
        );
    }
    for d in [-1., 1.] {
        let edge = x * (d * w * 0.68);
        let a = hinge + edge;
        m.rod(edge + y * 19., edge + y * 19. + Z * 18., 2., 2.2, REED);
        m.brush(
            a + up * 3.,
            a + lift * 15. + up * 17.,
            a + lift * 28. + up * 2.,
            2.6,
            2.,
            2.,
            RIDGE,
        );
        for j in 0..4 {
            let r = j as f32 * 7.;
            m.brush(
                edge + y * (r - 12.) + Z * 8.,
                x * (w * d * 1.37) + y * r,
                x * d * (w + 11. + r) + y * (r * 1.4),
                3.,
                1.9,
                0.12,
                FUR,
            );
        }
    }
    for d in [-1., 1.] {
        let b = x * d * w * 0.61 + y * 20.;
        m.rod(b, b + Z * 19., 1.8, 1.53, REED);
        for h in [4., 15.] {
            m.ball(b + y * 2. + Z * h, 1., REED);
        }
    }
    m.rod(P(-w, 20., 18.), P(w, 20., 18.), 0.8, 1.3, REED);
    let a = hinge + lift * 27.;
    m.rod(a, a - up * 8., 4., 3., REED);
    if open < 0.5 {
        m.ball(a + y * 6. - Z * 2., 2.6, LAMP);
    }
}
pub fn box_art(q: &mut Pen, kind: u8, open: f32) {
    let mut m = Model::new();
    coffer(&mut m, kind, open);
    m.shadow(q, 123, 0.);
    m.draw(q, 123, 0., false, 0.);
}
pub fn draw(p: &mut Pen, f: &Fight, place: Place) {
    let a = place.at;
    let mut q = p.at(a.0, a.1, if place.kind < 4 { 1.16 } else { 1. });
    let seed = noise((a.0 as i32 as u32) ^ a.1.to_bits()) & 0xffff;
    let mut m = Model::new();
    m.lean = (a - f.camera) * 0.000083;
    let k = place.kind;
    let elapsed = if f.bag.last == Some(place.id) {
        2.3 - f.bag.timer
    } else {
        3.
    };
    let got = f.bag.opened.contains(&place.id);
    if k >= 10 {
        relic(&mut m, k, seed, f.time);
    } else {
        coffer(&mut m, k, if got { smooth(0., 0.41, elapsed) } else { 0. });
    }
    m.shadow(&mut q, seed, 0.);
    m.draw(&mut q, seed, f.time, false, 0.);
    if k < 4 {
        let w = [28., 38., 34., 25.][k as usize];
        for d in [-1., 1.] {
            let x = w * d * 0.67;
            q.l(x, -5., x + 0.4, 8., 1.31, 0xff606572);
            q.dot(x, 3., 0.92, 0xffabb3ba);
        }
        q.l(-w, -5., w, -6., 1.1, 0xff484d54);
        if !got {
            q.l(-w * 0.73, -19., w * 0.46, -20., 1.22, 0xff5e6066);
        }
    }
    if k == 10 {
        q.stroke(
            "-2 -116 1 -101 -5 -91 -1 -88 -5 -71 M -33 -109 -18 -104 -17 -95 M 27 -91 20 -84 21 -79",
            1.1,
            0xff787971,
        );
        for j in 0..24 {
            let x = 80. * (rnd(seed + j) - 0.5);
            let y = 12. + 33. * rnd(seed + 156 * j);
            q.l(x, y, x - 7., y + 1.7, 1.05, 0xff52595c);
        }
    }
    if k < 4 && !got {
        let r = (0.5 + 0.5 * (f.time * 3. + k as f32).sin()).powi(4);
        q.star(0., -9., 4. + r * 12., 4, 0.16, 0.13, 0xffffffff, 0.);
    }
    if k < 4 && got && elapsed < 1.05 {
        let t = smooth(0.05, 1.05, elapsed);
        let away = f.hero - a;
        for i in 0..5 {
            let v = (t * 1.45 - i as f32 * 0.1).clamp(0., 1.);
            let m = away * v + V((rnd(i) - 0.5) * 60., -76.) * (v * std::f32::consts::PI).sin();
            q.star(m.0, m.1 - 17., (1. - v) * 9., 4, 0.32, v * 2., W, 1.);
        }
    }
}
pub fn chart(p: &mut Pen, f: &Fight, time: f32) {
    let pos = f.hero + BOOTS;
    let mut q = p.at(360., 685., 1.);
    let (name, goal) = closest(f);
    let zoom = (232. / goal.0.abs().max(goal.1.abs()).max(1.)).min(0.224);
    let plot = |d: V| d * zoom;
    let end = plot(goal);
    // Broken survey ticks, eddies and contours are tied to field positions.
    let graphite = 0xff929ba8;
    q.solid("-305 -331 304 -333 306 330 -308 331 Z", 0xffc3c9d1);
    for i in -3..=3 {
        let y = 96. * i as f32;
        q.l(-291., y, -278., y, 1.9, graphite);
        q.l(277., y, 290., y, 1.9, graphite);
        q.l(y, -319., y, -306., 1.9, graphite);
        q.l(y, 306., y, 319., 1.9, graphite);
    }
    for i in 0..21 {
        let a = V(rnd(i * 431) * 480. - 240., rnd(i * 97) * 548. - 274.);
        for j in 0..9 {
            let x = a.0 + rnd(i * 7 + j) * 33.;
            let y = a.1 + rnd(i * 17 + j) * 6.;
            q.l(x, y, x + 3., y - 4., 1.3, 0xff9ca4ae);
        }
    }
    for i in 0..8 {
        let d = pos - START;
        let x = (d.0 / 1710.).round() as i32 + (i % 3) - 1;
        let y = (d.1 / 2050.).round() as i32 + (i / 3) - 1;
        let v = plot(START + V(x as f32 * 1710. - 259., y as f32 * 2050. + 281.) - pos);
        for j in 0..4 {
            let r = 62. + j as f32 * 11.;
            let at = |n: u32| {
                let a = n as f32 * std::f32::consts::TAU / 40.;
                v + V(a.cos(), a.sin() * 0.53) * (r + 6. * (3. * a).sin() + 5. * (a * 4.5).cos())
            };
            for n in 0..40 {
                let a = at(n);
                let b = at(n + 1);
                if a.0.abs() < 259. && a.1.abs() < 291. {
                    q.l(a.0, a.1, b.0, b.1, 1.2, graphite);
                }
            }
        }
    }
    q.solid("-9 -272 0 -303 9 -272 0 -278 Z", K);
    q.ring(end.0, end.1, 37. + 2. * (time * 3.).sin(), 1.8, K);
    for i in 0..26 {
        let at = end * (i as f32 / 26.);
        if at.0.abs() < 270. && at.1.abs() < 296. {
            q.dot(at.0, at.1, 1.87, G);
        }
    }
    survey(pos, 3, |a| {
        let v = plot(a.at - pos);
        if a.kind >= 4 || v.0.abs() > 272. || v.1.abs() > 304. {
            return;
        }
        if v.len() < 20. && f.bag.opened.contains(&a.id) {
            return;
        }
        let mut mark = q.at(v.0, v.1, 0.92);
        if f.bag.opened.contains(&a.id) {
            mark.ink("-10 -10 10 10 M -10 10 10 -10", 3.2);
            return;
        }
        match a.kind {
            1 => {
                mark.solid("-30 -23 Q -18 -6 -8 -11 8 -11 Q 20 -7 30 -25 Q 30 -6 11 0 4 22 -4 22 -10 0 Q -27 -3 -30 -23 Z", K);
                mark.ink("-3 -6 0 15 4 -5", 2.);
                mark.dot(-6., -3., 2., W);
                mark.dot(6., -3., 2., W);
            }
            2 => {
                mark.ink("0 19 0 -24 M -13 -12 13 -12 M -22 16 -19 -8 M -25 1 -11 1 M 19 16 17 -10 M 9 -1 26 -2",4.);
            }
            3 => {
                for i in 0..5 {
                    let x = i as f32 * 10. - 20.;
                    mark.quad((x, 16.), (x - 16., 0.), (x, -14.), 3.4, K);
                }
            }
            _ => {
                mark.path("-18 -5 -15 -13 14 -13 18 -5 18 11 -18 11 Z", W, 2.7, K);
                mark.ink("-18 -3 18 -3 M 0 -4 0 2", 3.);
            }
        }
    });
    q.ring(0., 0., 14. + 2. * (time * 3.).sin(), 2., K);
    q.dot(0., 0., 7., K);
    q.word(0., -367., 22., 585., "N", G);
    q.word(
        0.,
        402.,
        31.,
        492.,
        &format!("{} / {} PACES", name, (goal.len() / 20.).ceil() as u32),
        K,
    );
    q.word(
        0.,
        467.,
        23.,
        520.,
        [
            "NEAREST FIND",
            "LOOK FOR GUNS",
            "LOOK FOR PARTS",
            "LOOK FOR HEALTH",
            "FIND A RANCH",
        ][f.bag.focus as usize],
        G,
    );
    for ranch in crate::prairie::RANCH {
        let v = plot(ranch - pos);
        if v.0.abs() < 283. && v.1.abs() < 310. {
            crate::prairie::house_icon(&mut q.at(v.0, v.1, 1.55));
        }
    }
    q.word(
        0.,
        552.,
        21.,
        575.,
        "HOUSE FOR SAFETY    /    X IS OPENED",
        G,
    );
}
pub fn vista(p: &mut Pen, t: f32, n: u32) {
    let mut m = Model::new();
    let i = n.saturating_sub(1) as usize % 3;
    match i {
        1 => {
            for j in 0..7 {
                let mut stone = Model::new();
                relic(&mut stone, 11 + j % 3, j as u32 + 31, t);
                let mut q = p.at(j as f32 * 83. - 248., (j as f32 * 5.).sin() * 52., 1.97);
                stone.shadow(&mut q, 323, 0.);
                stone.draw(&mut q, j as u32 + 82, t, false, 0.);
            }
        }
        _ => {
            relic(&mut m, if i == 0 { 10 } else { 14 }, 107, t);
            let mut q = p.at(0., 0., 1.79);
            m.shadow(&mut q, 717, 0.);
            m.draw(&mut q, 717, t, false, 0.);
        }
    }
}

pub const BONUS: [&str; 4] = [
    "SOCK  +12% SPEED",
    "HAT  +12% DAMAGE",
    "CIGAR  -16% RELOAD",
    "COIN  +25% GOLD",
];

// Knitted cuff, folded felt, burnt leaf and milled edge. Turn the solid
// through the light on the way up, then settle on a readable 3/4 view.
pub fn keepsake(p: &mut Pen, k: u8, angle: f32) {
    use crate::graphite::BONE;
    let mut m = Model::new();
    let (sn, cs) = angle.sin_cos();
    let x = P(cs, sn, 0.);
    let y = P(-sn, cs, 0.);
    let point = |a: f32, b: f32, z: f32| x * a + y * b + Z * z;
    match k {
        1 => {
            m.rod(point(-8., 0., 22.), point(-6., 0., -17.), 11., 10., BONE);
            m.rod(point(-6., 0., -17.), point(15., 0., -18.), 10., 8., BONE);
            m.ball(point(-6., 0., -17.), 10.6, RIDGE);
            m.ball(point(17., 0., -18.), 8.8, RIDGE);
            m.rod(point(4., 0., -17.), point(14., 0., -17.), 8.9, 8.1, BONE);
            for j in 0..4 {
                let h = 16. + j as f32 * 3.;
                let a = point(-7., 0., h);
                m.rod(
                    a - x * 4.,
                    a + x * 4.,
                    9.,
                    9.,
                    if j % 2 == 0 { SOOT } else { REED },
                );
            }
            for j in 0..5 {
                m.rod(
                    point(-14. + j as f32 * 3., 8., 11.),
                    point(-11. + j as f32 * 3., 9., -5.),
                    0.57,
                    0.36,
                    REED,
                );
            }
        }
        2 => {
            for j in 0..36 {
                let a = j as f32 * std::f32::consts::TAU / 36.;
                let r = point(31. * a.cos(), 20. * a.sin(), -7. + a.cos().powi(4) * 11.);
                m.brush(P(0., 0., -4.), r * 0.72 - Z * 6., r, 3., 3., 2.7, FUR);
            }
            m.rod(point(-6., 0., 1.), point(6., 0., 1.), 12., 12., SOOT);
            m.rod(point(-6., 0., 4.), point(6., 0., 4.), 12., 12., BONE);
            for d in [-1., 1.] {
                m.rod(
                    x * 8. * d + Z * 8.,
                    x * 7. * d + Z * (16. + d),
                    11.,
                    9.,
                    RIDGE,
                );
            }
            m.ball(y * 12. + Z * 4., 2.6, LAMP);
        }
        3 => {
            let v = (x + Z * 0.6).unit() * 1.14;
            m.rod(v * (-23.), v * 23., 5.8, 7.5, FUR);
            m.rod(v * (-11.), v * (-9.), 6.7, 6.8, BONE);
            m.rod(v * 21., v * 25., 7.7, 7.3, REED);
            m.rod(v * 25., v * 27., 5., 5., BONE);
            let a = v * 27.;
            m.brush(a, a + Z * 11. + x * 11., a + Z * 19., 2., 1.5, 0.41, REED);
            m.brush(
                a + Z * 19.,
                a + Z * 23. - x * 8.,
                a + Z * 31.,
                0.45,
                1.,
                0.2,
                REED,
            );
        }
        _ => {
            for j in 0..36 {
                let a = j as f32 * std::f32::consts::TAU / 36.;
                let v = x * a.cos() + Z * a.sin();
                m.rod(y * (-2.), v * 22. - y * 2., 4., 2.7, SOOT);
                m.rod(y * 1., v * 21. + y, 3.6, 2.5, BONE);
                m.ball(v * 18. + y * 3., 1., FUR);
            }
            for j in 0..5 {
                let a = j as f32 * std::f32::consts::TAU / 5.;
                m.rod(
                    y * 4.,
                    y * 4. + (x * a.sin() + Z * a.cos()) * 14.,
                    5.2,
                    0.52,
                    SOOT,
                );
            }
        }
    }
    m.draw(p, 811, angle, false, 0.);
}

pub fn reveal(p: &mut Pen, f: &Fight) {
    let b = &f.bag;
    if b.timer <= 0. {
        return;
    }
    let t = 2.3 - b.timer;
    let launch = smooth(0.11, 0.69, t);
    if launch < 0.03 {
        return;
    }
    let leave = smooth(1.8, 2.3, t);
    let travel = smooth(0.2, 1.57, t) * 0.94 + 0.06 * leave;
    let lift = launch * 246. + (launch * std::f32::consts::PI).sin() * 42. + (t * 6.).sin() * 5.;
    let v = b.from + (f.hero + BOOTS - b.from) * travel - V(0., lift * (1. - 0.84 * leave));
    let mut q = p.at(v.0, v.1, launch * (1. - leave * 0.94));
    let spin = 0.23 + (1. - smooth(0.12, 1.04, t)) * 6.283 + (t * 5.).sin() * 0.08;
    let k = b.reveal;
    for i in 0..7 {
        let a = i as f32 * 2.399 + t;
        let r = 59. + rnd(84 + i) * 20.;
        let h = 1.2 + 6. * (t * 5. + i as f32 * 5.).sin().max(0.);
        q.star(a.cos() * r, a.sin() * r, h, 4, 0.18, a, 0xfff6e4c0, 0.);
    }
    let name = match k {
        5..=11 => {
            let i = k as usize - 5;
            crate::cast::gun(
                &mut q.pose(-20., 0., 2., 2., -0.15 + spin.sin() * 0.24),
                i,
                0.,
                0,
            );
            crate::book::GUNS[i].name
        }
        12.. => {
            let i = k as usize - 12;
            crate::props::part(&mut q.pose(0., 0., 2., 2., spin), i);
            crate::book::PARTS[i].0
        }
        _ => {
            keepsake(&mut q.at(0., 0., 1.6), k, spin);
            if k == 0 {
                ""
            } else {
                BONUS[k as usize - 1]
            }
        }
    };
    if t > 0.5 && t < 1.97 && name != "" {
        let w = (name.len() as f32 * 8. + 14.).min(196.);
        for j in 0..4 {
            q.l(
                -w + j as f32 * 4.,
                -94. + 9. * j as f32,
                w - 9. + rnd(j) * 9.,
                -96. + 9. * j as f32,
                16.,
                K,
            );
        }
        q.word(0., -82., 23., w * 1.81, name, W);
    }
}
