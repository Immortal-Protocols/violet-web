//! Dusk. Everything on the title plate is traced from pen paths and noise fields.
//! The distant light, wind and ground are cached. The animal is drawn in front.
use crate::{graphite::smooth, ink::*, land::tint};
use std::f32::consts::TAU;
use violet::Canvas;
pub const BONE: u32 = 0xffe4e4e6;
pub const FOG: u32 = 0xffb8b8bc;
pub const EMBER: u32 = 0xfffafafc;
pub const PITCH: u32 = 0xff090b0d;

pub fn stroke(p: &mut Pen, a: Pt, b: Pt, r: f32, s: f32, c: u32) {
    let x = b.0 - a.0;
    let y = b.1 - a.1;
    let u = 0.5 / (x * x + y * y).sqrt().max(0.01);
    let n = (-y * u, x * u);
    p.poly(
        &[
            (a.0 + n.0 * r, a.1 + n.1 * r),
            (b.0 + n.0 * s, b.1 + n.1 * s),
            (b.0 - n.0 * s, b.1 - n.1 * s),
            (a.0 - n.0 * r, a.1 - n.1 * r),
        ],
        c,
        0.,
        0,
    );
}
fn quill(p: &mut Pen, a: Pt, b: Pt, r: f32, s: f32, c: u32, n: u32) {
    let delta = (b.0 - a.0, b.1 - a.1);
    let h = (delta.0 * delta.0 + delta.1 * delta.1).sqrt().max(1.);
    let along = |t: f32, d: f32| {
        (
            a.0 + delta.0 * t - delta.1 / h * d,
            a.1 + delta.1 * t + delta.0 / h * d,
        )
    };
    stroke(p, a, b, r, s, c);
    for i in 0..(if h > 19. { 4 } else { 1 }) {
        let k = n + 291 * i;
        let f = if i % 2 == 1 { 1. } else { -1. };
        let t = rnd(k + 2) * 0.65 - 0.12;
        stroke(
            p,
            along(t, f * (r + (s - r) * t) * (0.48 + rnd(k + 13) * 0.29)),
            along(
                0.71 + rnd(k + 24) * 0.54,
                f * s * (0.37 + 0.32 * rnd(k + 4)),
            ),
            0.6 + 0.55 * rnd(k + 3),
            0.07,
            c,
        )
    }
}
pub use crate::brush::letters;
fn fog(x: f32, y: f32, k: u32) -> f32 {
    let i = x.floor() as i32;
    let j = y.floor() as i32;
    let v = |a: i32, b: i32| {
        rnd(k
            .wrapping_add((i + a) as u32 * 89)
            .wrapping_add(((j + b) as u32).wrapping_mul(15691)))
    };
    let t = smooth(0., 1., x - x.floor());
    let u = smooth(0., 1., y - y.floor());
    ((1. - t) * v(0, 0) + t * v(1, 0)) * (1. - u) + ((1. - t) * v(0, 1) + t * v(1, 1)) * u - 0.5
}
pub fn plate(c: &mut Canvas, key: i32) {
    let eclipse = key == -10;
    let cover = key == 0 || key == -2 || eclipse;
    let night = key == -2;
    let (cy, r, bright) = match key {
        0 => (647., 222., 163.),
        -2 => (594., 190., 96.),
        -10 => (613., 235., 145.),
        -3 => (541., 335., 116.),
        -4 => (535., 270., 166.),
        -5 => (811., 281., 143.),
        -6 => (500., 180., 66.),
        -7 => (590., 223., 140.),
        -8 => (478., 183., 134.),
        -9 => (415., 275., 30.),
        _ => (650., 550., 15.),
    };
    // Sample pigments on a coarse lattice and apply grain at native resolution.
    let mut cloud = [0f32; 91 * 201];
    for (i, v) in cloud.iter_mut().enumerate() {
        let x = (i % 91) as f32 * 8.;
        let y = (i / 91) as f32 * 8.;
        *v = fog(x / 179., y / 122., 33) * 0.83
            + fog(x / 91., y / 36., 8) * 0.43
            + fog(x / 51., y / 12., 19) * 0.26
            + fog(x / 20., y / 7., 843) * 0.13;
    }
    let mut salt = 41733u32;
    for (j, row) in c.px.chunks_exact_mut(720).enumerate() {
        let y = j as f32;
        let fy = (j % 8) as f32 / 8.;
        let dy = (y - cy) / r;
        let light = if cover {
            smooth(300., 540., y) * (1. - smooth(831., 999., y))
        } else {
            1.
        };
        for (i, pix) in row.iter_mut().enumerate() {
            let idx = (j / 8) * 91 + i / 8;
            let f = (i % 8) as f32 / 8.;
            let a = cloud[idx] * (1. - f) + cloud[idx + 1] * f;
            let b = cloud[idx + 91] * (1. - f) + cloud[idx + 92] * f;
            let ink = a + (b - a) * fy;
            let dx = (i as f32 - if key == -8 { 166. } else { 360. }) / r;
            let d = (dx * dx + dy * dy).sqrt();
            salt = salt.wrapping_mul(1664525).wrapping_add(1013904223);
            let grit = ((salt >> 22) as i32 + ((salt >> 8) & 1023) as i32 - 1024) as f32 / 1024.;
            let haze = if cover {
                (1. - smooth(0.27, 1.95, d + ink * 0.11)) * 0.72 + smooth(641., 910., y) * 0.75
            } else {
                1. - smooth(0.10, 1.19, d + ink * 0.13)
            };
            let halo = if cover {
                1. - smooth(0.987, 1.008, d + 0.004 * grit + 0.006 * ink)
            } else {
                0.
            };
            let val = (haze * bright * light * (1. + ink * 0.41)
                + halo * (if night { 82. } else { 123. }) * (1. + ink * 0.17))
                .max(0.);
            let val = if eclipse {
                let ring = (d - 0.96 + 0.029 * ink + 0.008 * grit).abs();
                let flare = 1. - smooth(0.01, 0.22, ring);
                (24. + 113. * smooth(0.78, 1.22, d)
                    + 130. * flare
                    + 88. * smooth(620., 810., y)
                    + 68. * ink)
                    * light
                    * (1. - halo * 0.68)
                    + 184. * (1. - smooth(0., 0.045, ring))
            } else if night {
                let bite = 1.
                    - smooth(
                        0.87,
                        0.892,
                        ((dx + 0.42).powi(2) + (dy + 0.31).powi(2)).sqrt() + ink * 0.016,
                    );
                val * 0.48 + halo * (168. - bite * 210.)
            } else {
                if cover {
                    val + light * (77. + ink * 68.)
                } else {
                    val
                }
            };
            let wind = if cover {
                ink * 13. * smooth(311., 600., y) * (1. - smooth(810., 1027., y))
            } else {
                ink * 13.
            };
            let level = (val + wind + (9. + val.min(160.) * 0.114) * grit) as i32;
            let t = (val * 0.042) as i32;
            *pix = if night {
                tint(0xff090c10 + (light * 25.) as u32 * 0x000102, level)
            } else if eclipse {
                tint(0xff090a0c, level)
            } else if cover {
                let hue = light * (1. - halo * 0.33);
                tint(
                    0xff0e0d0e + (hue * 38.) as u32 * 0x020100,
                    level - (hue * 34.) as i32,
                )
            } else {
                tint(0xff0c0e10 + (t as u32) * 0x010000, level)
            };
        }
    }
    let mut p = Pen::new(c);
    if cover {
        for j in 0..if night { 382 } else { 0 } {
            let x = 720. * rnd(j + 5);
            let y = 54. + 744. * rnd(17 * j + 21);
            if (x - 360.).hypot(y - cy) > r + 10. && !(117.0..333.).contains(&y) {
                p.dot(
                    x,
                    y,
                    rnd(j + 38) * 1.4 + 0.3,
                    tint(0xff9a9c94, -((j * 87 % 112) as i32)),
                )
            }
        }
        // eroded ridgeline and a sagging line of abandoned telegraph poles
        for i in 0..4 {
            let col = if eclipse {
                [0xffb7b8b8, 0xff77767b, 0xff333335, PITCH]
            } else if night {
                [0xff3c4a5a, 0xff2a343f, 0xff1a212b, PITCH]
            } else {
                [0xff997552, 0xff664938, 0xff362a23, PITCH]
            }[i as usize];
            let mut line = vec![(-6., 1034.)];
            for j in 0..185 {
                let x = j as f32 * 4.;
                let d = ((x - 360.) / 360.).abs();
                let y = 814. + 46. * i as f32 - (98. - i as f32 * 12.) * d
                    + fog(x / 111., i as f32, 56) * 55.
                    + fog(x / 23., i as f32, 819) * 10.
                    + rnd(i * 99 + j) * 4.;
                line.push((x, y));
            }
            line.push((742., 1034.));
            p.poly(&line, col, 0., 0);
            if i == 0 {
                let mut prev = (-32., 571.);
                for (x, y, h) in [
                    (31., 781., 143.),
                    (124., 798., 91.),
                    (196., 836., 74.),
                    (238., 848., 50.),
                    (262., 844., 34.),
                ] {
                    let mut q = p.pose(x, y, h / 100., h / 100., -0.115);
                    q.solid("-3 10 -1 -101 1 -101 4 10 Z M -17 -92 18 -93 18 -90 -17 -90 Z M -14 -83 15 -84 15 -82 -13 -81 Z",0xff383d40);
                    let pt = q.pt(15., -92.);
                    p.quad(
                        prev,
                        ((prev.0 + pt.0) / 2., pt.1 + 14.),
                        pt,
                        1.5,
                        0xff393c3e,
                    );
                    prev = pt;
                }
            }
        }
        p.solid("0 925 Q 314 854 720 920 720 1037 0 1037 Z", PITCH);
        for i in 0..1800 {
            let x = rnd(i + 333) * 735. - 8.;
            let z = ((x - 360.) / 360.).abs();
            let y = 901. - z * 34. + rnd(i * 23) * 50.;
            let h = (5. + z.powi(3) * 132.) * rnd(i * 347);
            let u = rnd(i * 13) * h * 0.45;
            let c = if i % 13 == 0 { 0xff303437 } else { PITCH };
            stroke(
                &mut p,
                (x, y),
                (x + u - 4., y - h),
                rnd(i * 3) * 4.3 + 0.43,
                0.,
                c,
            );
            if i % 9 == 0 {
                stroke(
                    &mut p,
                    (x + u - 5., y - h),
                    (x + u - 2., y - h * 1.12),
                    2.6,
                    0.,
                    c,
                );
            }
        }
        for y in 949..1070 {
            let f = smooth(949., 1068., y as f32);
            for x in 0..720 {
                let px = &mut p.c.px[y * 720 + x];
                *px = tint(
                    PITCH,
                    (((*px & 255) as f32 - 13.) * f + f * 3. + (rnd((x + y * 720) as u32) - 0.5) * 7.)
                        as i32,
                )
            }
        }
    } else {
        for i in 0..190 {
            let x = rnd(i * 173) * 720.;
            let y = rnd(i * 719) * 1600.;
            if !(56.0..660.).contains(&x) {
                stroke(
                    &mut p,
                    (x, y),
                    (x + 6., y - 4. - rnd(i * 761) * 30.),
                    0.74,
                    0.1,
                    0xff383b3a,
                )
            }
        }
    }
}
fn leg(p: &mut Pen, a: Pt, b: Pt, w: f32, v: f32, n: u32) {
    let mid = (
        (a.0 + b.0) * 0.5 + (rnd(n) * 2. - 1.) * 7.,
        (a.1 + b.1) * 0.5 + 4.,
    );
    let u = 0.41 * (w + v);
    quill(p, a, mid, w, u, PITCH, n);
    quill(p, mid, b, u, v, PITCH, n + 58);
    p.dot(mid.0, mid.1, u * 0.52, PITCH);
    p.dot(a.0, a.1, w * 0.56, PITCH);
    for j in 0..8 {
        let k = n + j * 81;
        let f = rnd(k) * 0.9;
        let m = if f < 0.5 { mid } else { b };
        let from = if f < 0.5 { a } else { mid };
        let s = (f * 2.).fract();
        let x = from.0 + (m.0 - from.0) * s;
        let y = from.1 + (m.1 - from.1) * s;
        let g = (w + (v - w) * f) * (0.3 + 0.45 * rnd(k + 81));
        let side = if j % 2 == 0 { 1. } else { -1. };
        stroke(
            p,
            (x, y),
            (x + side * (g + rnd(k + 9) * 9.), y + 7. + rnd(k + 3) * 23.),
            1. + rnd(k + 2) * 2.,
            0.,
            PITCH,
        );
    }
}
pub fn spectre(p: &mut Pen, t: f32) {
    // Rigid ground tips, high raking knees, independently hanging fangs.
    let drift = 7. * (t * 0.71).sin();
    let breath = 9. * (t * 1.08).sin();
    let base = (365. + drift, 583. + breath);
    for i in 0..4 {
        for d in [-1., 1.] {
            let u = i as f32 + 4. * d;
            let r = (t * 0.94 + u).cos();
            let kx = [254., 202., 157., 93.][i];
            let ky = [48., -44., -115., -161.][i];
            let knee = (base.0 + kx * d + r * 8., base.1 + ky + r * 8. + u * 4.4);
            let shin = (
                base.0 + d * [305., 259., 187., 131.][i],
                base.1 + [69., 89., 100., 107.][i] + u * 4.,
            );
            let tip = (
                360. + d * [361., 289., 226., 163.][i],
                893. - d * 4. - i as f32 * 6.,
            );
            let root = (base.0 + 23. * d, base.1 - 23. + i as f32 * 9.);
            let bend = (
                base.0 + d * [142., 88., 67., 51.][i],
                base.1 + [61., 23., -11., -49.][i] + r * 8.,
            );
            let n = i as u32 * 992 + (if d < 0. { 56 } else { 832 });
            leg(p, root, bend, 24., 13., n);
            leg(p, bend, knee, 14., 9., n + 3);
            leg(p, knee, shin, 12., 6., n + 6);
            let ankle = (tip.0 + (3. - i as f32) * d * 6., tip.1 - 28. - 3. * u);
            leg(p, shin, ankle, 7.7, 2.8, n + 9);
            leg(p, ankle, tip, 3.2, 0.32, n + 13);
            for v in 0..6 {
                let x = tip.0 + rnd(n + v) * 19. - 9.;
                stroke(
                    p,
                    (x, tip.1 + 3.),
                    (x + 7., tip.1 - 9. - rnd(5 * v + n) * 24.),
                    1.55,
                    0.,
                    PITCH,
                );
            }
            stroke(p, knee, (knee.0 + 3. * d, knee.1 - 14.), 6., 0., PITCH);
        }
    }
    let mut q = p.pose(
        base.0,
        base.1,
        1.,
        1. + 0.035 * (t * 1.08).cos(),
        0.04 + drift * 0.011,
    );
    q.solid("-52 -8 Q -85 -50 -55 -123 C -36 -180 22 -164 49 -115 Q 83 -62 48 -5 38 28 20 76 2 102 -22 74 -39 25 Z",PITCH);
    for i in 0..330 {
        let a = rnd(i * 71) * TAU;
        let (s, c) = a.sin_cos();
        let h = rnd(i + 584);
        let pt = (c * 58., s * 82. - 70.);
        let v = (c * (65. + 11. * h), s * (89. + h * 14.) - 60.);
        stroke(&mut q, pt, v, 1. + h * 2.5, 0., PITCH);
        if i % 4 == 0 {
            q.dot(v.0, v.1, h * 1.3, PITCH)
        }
    }
    for d in [-1., 1.] {
        for i in 0..5 {
            let j = i as f32;
            let x = (53. - j * 5.) * d;
            let y = -30. + j * 19.;
            stroke(
                &mut q,
                (17. * d, y - 10.),
                (x + d * 12., y + 19.),
                15. - j * 2.,
                0.1,
                PITCH,
            );
        }
        let mut f = q.pose(d * 17., 58., d, 1., 0.12 * (1.6 * t + d).sin());
        f.solid("0 -8 Q 32 8 21 42 13 55 Q 22 31 -5 16 Z", PITCH);
        stroke(&mut f, (12., 6.), (6., 73.), 3.8, 0., PITCH);
    }
    for i in 0..28 {
        let u = i as f32 / 28.;
        let x = -45. + u * 90.;
        let h = 28. + rnd(i * 153) * 82.;
        stroke(
            &mut q,
            (x, 2.),
            (x + 9. * (0.3 * i as f32 + t).sin(), h),
            2.65,
            0.,
            PITCH,
        );
    }
    let blink = 0.07 + 0.93 * smooth(0.0, 0.09, (t % 6.4 - 3.1).abs());
    for d in [-1., 1.] {
        let mut eye = q.pose(11. * d, 60., 1., blink, -d * 0.27);
        eye.oval(0., 0., 5.8, 7.9, 0xfffff6d9, 0., 0);
    }
}
pub fn still(p: &mut Pen, t: f32) {
    spectre(p, t);
    // Wind takes the loose charcoal horizontally across the lower legs.
    for i in 0..60u32 {
        let y = 736. + rnd(i * 31 + 17) * 114.;
        let x = (rnd(739 * i) + t * 0.014).fract() * 920. - 100.;
        let n = rnd(413 * i) * 121. + 15.;
        let c = if y > 802. { 0xff4c5050 } else { 0xffb5b6b3 };
        if (x - 365.).abs() > 76. {
            stroke(p, (x, y), (x + n, y - 3.), 0.52, 0., c);
        }
    }
    let mut q = p.at(340., 895., 1.28);
    // Lone rider in the long grass, coat and loose scarf moving against the wind.
    let wind = (t * 2.).sin();
    q.solid("-9 -66 Q -19 -64 -25 -37 -21 -35 -15 -48 -14 -21 -9 -24 -8 -1 -13 1 0 0 1 -24 8 -1 14 -1 10 -28 15 -30 10 -51 18 -42 23 -44 Q 16 -59 7 -66 8 -78 -9 -80 Z",PITCH);
    q.solid(
        "-14 -77 -9 -92 -2 -89 6 -93 13 -77 Q 32 -82 27 -78 C 24 -71 -26 -69 -30 -80 Z",
        PITCH,
    );
    q.stroke("-9 -81 Q 2 -79 10 -81", 1.8, 0xff969185);
    stroke(
        &mut q,
        (-5., -62.),
        (-28., -41. + wind * 4.),
        10.,
        2.,
        PITCH,
    );
    stroke(
        &mut q,
        (-25., -43. + wind * 4.),
        (-44., -48. + wind * 7.),
        5.,
        0.,
        PITCH,
    );
    let fx = 22. + wind * 1.8;
    q.l(20., -44., fx, -36., 1.6, PITCH);
    q.solid("14 -35 29 -35 26 -23 17 -22 Z", PITCH);
    for r in (1..25).rev() {
        let h = r as f32 / 25.;
        let x = fx + wind;
        let y = -30.;
        let (w, v) = q.pt(x, y);
        let rr = r as i32;
        for k in -rr..=rr {
            let j = ((rr * rr - k * k) as f32).sqrt().floor() as i32;
            for off in [j, -j] {
                q.c.blend(
                    w as i32 + k,
                    v as i32 + off,
                    0xffffa252,
                    0.6 * (1. - h).powf(1.6),
                );
            }
        }
    }
    q.dot(fx, -30., 3.4 + 0.5 * (t * 9.).sin(), 0xffffd6a6);
    for j in 0..69 {
        let u = (rnd(j * 41) + t * (0.04 + 0.037 * rnd(j + 81))).fract();
        let x = u * 744. - 12.;
        let y = 453. + rnd(j + 354) * 449. + 7. * (t + j as f32).sin();
        if (x - 360.).hypot(y - 661.) > 229. {
            p.l(x, y, x + 4., y - 2., 1.5, 0xff9b9c96)
        }
    }
}
