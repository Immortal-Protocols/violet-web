//! The title drawing and spare props used on the intermission pages.
use crate::{cast::*, ink::*};
use violet::Canvas;
pub fn paper(c: &mut Canvas) {
    // Deckle grain with no image assets. Grain repeats after a long strip.
    let mut salt = 94117u32;
    for line in c.px.chunks_mut(720) {
        for v in line {
            salt = salt.wrapping_mul(1664525).wrapping_add(1013904223);
            let n = (salt >> 28) as u32;
            *v = 0xffc8ccd2 + n * 0x010101;
        }
    }
}
pub fn glint(p: &mut Pen, x: f32, y: f32, r: f32) {
    let mut g = p.at(x, y, r / 10.);
    g.solid(
        "-1 -14 Q 1 -2 10 0 Q 1 1 0 13 Q -1 1 -10 1 Q -2 -2 -1 -14 Z",
        K,
    )
}
pub fn skull(p: &mut Pen) {
    p.shape(
        "-16 -6 Q -39 2 -44 -21 Q -51 9 -17 5 17 5 Q 51 9 44 -21 Q 39 2 16 -6 Z",
        W,
        2.,
    );
    p.shape(
        "0 -14 Q -22 -16 -20 -3 -17 3 -18 9 -9 13 -5 27 4 26 9 13 19 8 17 4 21 -3 Q 20 -13 0 -14 Z",
        W,
        2.,
    );
    p.solid(
        "-14 -2 Q -6 -3 -6 8 Q -15 8 -14 -2 M 14 -2 Q 6 -3 6 8 Q 15 8 14 -2 M 0 15 -3 23 3 23 Z",
        K,
    );
    p.ink(
        "-3 -13 1 -9 -2 -5 3 -2 M -18 -6 -14 -9 M -13 11 -8 11 M 10 11 14 9 M -31 0 -30 3 M 32 -1 31 3",
        1.1,
    )
}
pub fn grass(p: &mut Pen, x: f32, y: f32, s: f32) {
    let mut g = p.at(x, y, s);
    g.ink(
        "-14 0 12 0 M -4 0 -11 -10 M 0 0 Q -3 -9 1 -15 M 3 0 Q 8 -12 14 -11 M 8 0 13 -4",
        1.7,
    )
}
#[cfg(all(target_os = "macos", feature = "proof"))]
pub fn board(p: &mut Pen, w: f32, h: f32) {
    let mut q = p.pose(0., 0., w / 600., h / 300., 0.);
    q.shape("-300 -149 Q -178 -154 -74 -151 Q 100 -146 300 -152 298 -74 306 -58 295 -36 302 51 294 72 305 93 300 150 Q 107 154 -28 149 Q -110 146 -297 152 -297 80 -305 57 -294 32 -300 -65 -292 -83 -303 -100 Z",W,6.1);
    q.ink("-278 -127 275 -128 277 124 -277 125 Z", 3.25);
    for d in [-1., 1.] {
        for v in [-1., 1.] {
            q.dot(d * 285., v * 133., 4.45, K)
        }
    }
}

// The two lines of the masthead are a drawing. Every stem has its own torn
// serif and worn second impression, cut out of the same frost as the field.
fn letter(p: &mut Pen, b: u8, c: u32) {
    let left = "0 1 33 0 31 6 26 8 24 91 31 94 32 100 -1 99 1 93 7 90 8 9 0 7 Z";
    let stem = |q: &mut Pen| q.solid(left, c);
    match b {
        b'H'=>{stem(p);stem(&mut p.at(37.,-1.,1.));p.solid("22 40 32 40 35 36 38 41 50 40 51 53 39 52 34 58 31 52 21 53 Z",c);}
        b'I'=>{stem(p);p.solid("2 46 14 39 29 45 16 57 Z",c);}
        b'G'=>{p.solid("61 -1 61 34 51 34 Q 44 5 33 11 C 17 15 18 86 32 90 39 94 44 88 44 76 44 59 33 55 33 48 69 47 69 54 61 58 61 101 51 94 C -18 133 -13 -23 47 3 Z",c);}
        b'M'=>{
            p.solid("0 0 29 1 42 53 56 1 82 0 81 7 76 10 76 89 84 94 83 99 52 100 52 93 59 89 59 35 41 99 37 98 19 36 19 88 26 93 26 100 -1 99 0 94 7 89 7 9 0 6 Z",c);
        }
        b'O'=>{
            p.solid("34 0 C -5 -2 -5 102 34 100 37 90 Q 20 89 21 46 Q 21 11 36 10 Z",c);
            p.solid("32 0 C 77 -4 76 104 32 100 31 90 Q 46 92 46 53 Q 47 9 33 10 Z",c);
        }
        _=>p.solid("0 0 26 0 50 56 49 10 42 7 42 1 70 0 69 6 63 10 62 102 51 99 19 31 20 90 27 94 27 100 -1 99 0 94 7 90 7 10 -1 6 Z",c)
    }
}
fn title(p: &mut Pen, night: bool) {
    let tint = if night { 0xffeff1f1 } else { 0xff0b0e13 };
    for (word, top, sx, sy) in [(b"HIGH", 171., 1.14, 1.09), (b"MOON", 302., 1.85, 1.62)] {
        let width = |ch: u8| match ch {
            b'I' => 32.,
            b'M' => 83.,
            _ => 68.,
        };
        let len = word.iter().map(|v| width(*v) + 5.).sum::<f32>() - 5.;
        let mut x = 360. - sx * len * 0.5;
        for (i, &v) in word.iter().enumerate() {
            let tilt = (rnd(v as u32 * 11 + i as u32) - 0.5) * 0.041;
            let mut q = p.pose(x, top + (i as f32 * 4.).sin() * 2., sx, sy, tilt);
            letter(
                &mut q.at(1.25, 1.33, 1.),
                v,
                if night { 0xff8e9398 } else { 0xff6c7177 },
            );
            letter(&mut q, v, tint);
            x += sx * (width(v) + 5.);
        }
    }
    for d in [-1., 1.] {
        let mut q = p.pose(360. + d * 222., 229., d, 1., 0.);
        q.solid("-55 1 -9 -2 0 -10 10 -2 56 0 9 3 0 9 -9 2 Z", tint);
        q.l(-32., 6., -11., 5., 1.13, tint);
    }
}
pub fn cover(p: &mut Pen, night: bool) {
    let mut salt = 6513u32;
    for (y, line) in p.c.px.chunks_exact_mut(720).enumerate().take(1010) {
        let v = y as f32;
        let fade = 1. - crate::graphite::smooth(694., 999., v);
        let tone: u32 = if night { 0xff1c2332 } else { 0xff979fac };
        for (x, k) in line.iter_mut().enumerate() {
            let x = x as f32;
            let inside = (x - 362.).powi(2) + (v - 720.).powi(2) < 226. * 226.;
            let col = if inside {
                if night {
                    0xffbec5d0
                } else {
                    0xffe5e6e4
                }
            } else {
                tone
            };
            salt = salt.wrapping_mul(1664525).wrapping_add(1013904223);
            let n = (salt >> 27) as i32 - 15;
            let ch = |s: u32| {
                let a = ((*k >> s) & 255) as f32;
                let b = ((col >> s) & 255) as f32;
                (((a + (b - a) * fade + n as f32 * 0.57) as u32).min(255)) << s
            };
            *k = 0xff000000 | ch(16) | ch(8) | ch(0);
        }
    }
    for i in 0..125 {
        let seed = 101 + i * 71;
        let x = rnd(seed) * 720.;
        let y = 518. + rnd(seed + 1) * 330.;
        let w = 14. + rnd(seed + 2) * 90.;
        if night && (x - 362.).powi(2) + (y - 720.).powi(2) > 241. * 241. {
            p.dot(x, y, 0.5 + 1.21 * rnd(seed + 11), 0xff8893a4);
        } else if i % 4 == 0 {
            p.l(
                x - w,
                y,
                x + 7.,
                y + 0.34,
                0.4 + 1.27 * rnd(seed + 3),
                0xffaab0bb,
            );
        }
    }
    for j in 0..3 {
        let mut horizon = [(0., 0.); 63];
        for i in 0..61 {
            let x = i as f32 * 12.;
            let base = 746. + j as f32 * 55.;
            let y = base + 27. * (x * 0.012 + j as f32 * 1.93).sin() + rnd(i as u32 * 4 + j) * 11.
                - (x - 360.).abs() * 0.27;
            horizon[i] = (x, y);
        }
        horizon[61] = (720., 899.);
        horizon[62] = (0., 899.);
        p.poly(
            &horizon,
            [0xff868d99, 0xff666e79, 0xff363c46][j as usize],
            0.,
            0,
        );
    }
    p.solid(
        "0 833 Q 77 848 132 847 C 297 889 514 844 720 827 720 951 0 949 Z",
        0xffcfd4db,
    );
    for i in 0..390 {
        let n = i * 339;
        let x = rnd(n) * 720.;
        let edge = (x - 360.).abs() / 360.;
        let y = 870. - edge * 34. + rnd(n + 2) * 13.;
        let h = rnd(n + 4) * 55. * edge * edge;
        p.l(
            x,
            y,
            x + 2. + h * 0.31,
            y - h,
            0.72 + rnd(n + 9) * 2.,
            0xff3a414a,
        );
        if i % 2 == 0 {
            p.l(
                x,
                903. + rnd(n + 3) * 69.,
                x + 24. * rnd(n + 12),
                903. + rnd(n + 3) * 69. - 1.5,
                1.1,
                0xff8a929e,
            );
        }
    }
    title(p, night);
}
pub fn moving_cover(p: &mut Pen, t: f32, id: usize, mods: u16) {
    use crate::range::V;
    let breath = (t * 0.87).sin() * 0.5 + 0.5;
    crate::dirt::cast(p, V(192., 932.), 2.12, 1, 52, 10., 0.87);
    crate::dirt::cast(p, V(480., 866.), 2.91, 1, 134, 0., 1.);
    actor(
        &mut p.pose(486., 868., -3.04, 3.04, 0.),
        &Actor {
            kind: 5,
            time: t,
            variation: 1,
            angle: 0.54 + 0.23 * breath,
            cycle: t * 2.14,
            run: 0.11,
            atk: breath * 0.25,
            ..Actor::default()
        },
    );
    actor(
        &mut p.at(193., 932., 2.13),
        &Actor {
            time: t,
            angle: -0.3 + breath * 0.17,
            weapon: id,
            mods,
            ..Actor::default()
        },
    );
}
