//! The three shelters and the last telegraph line. Locations are in boot space.
use crate::{
    dusk::{stroke, BONE, EMBER, FOG, PITCH},
    ink::*,
    plant::BOOTS,
    range::*,
};
pub const RANCH: [V; 3] = [V(360., 1744.), V(1460., 384.), V(-763., 1028.)];
pub const NAMES: [&str; 3] = ["SUNDOWN RANCH", "THE NARROWS", "CROW HOUSE"];
pub fn nearest(p: V) -> (usize, V) {
    RANCH
        .into_iter()
        .enumerate()
        .min_by(|a, b| (a.1 - p).len().total_cmp(&(b.1 - p).len()))
        .unwrap()
}
pub fn gate(p: V) -> Option<usize> {
    let (i, at) = nearest(p);
    let v = p - at;
    ((v.0 / 188.).powi(2) + ((v.1 + 9.) / 194.).powi(2) < 1.).then_some(i)
}
pub fn house_icon(p: &mut Pen) {
    p.path(
        "-10 8 -10 -3 -14 -3 0 -15 15 -4 10 -4 10 8 Z",
        EMBER,
        2.7,
        PITCH,
    );
    p.solid("-3 8 -3 -1 3 -1 3 8 Z", PITCH)
}
pub fn compass(p: &mut Pen, f: &Fight, y: f32) {
    let pos = f.hero + BOOTS;
    let mut q = p.at(622., y, 1.);
    q.wash = 0;
    q.dot(0., 0., 71., 0xff181a1f);
    q.ring(0., 0., 68., 1.3, 0xff898985);
    for j in 0..16 {
        let v = V::dir(j as f32 * 0.392699);
        let r = if j % 4 == 0 { 57. } else { 63. };
        q.l(v.0 * r, v.1 * r, v.0 * 67., v.1 * 67., 1.5, FOG);
    }
    let plot = |d: V| d * 0.041;
    crate::trail::near(pos, |a| {
        if a.kind > 3 || f.bag.opened.contains(&a.id) {
            return;
        }
        let d = plot(a.at - pos);
        if d.len() < 60. {
            q.oval(d.0, d.1, 3.1, 2.55, FOG, 0., FOG);
        }
    });
    for e in &f.foes {
        let d = plot(e.p - pos);
        if d.len() < 49. && f.revealed(e.p) && e.active() {
            q.dot(d.0, d.1, if e.k >= 7 { 5.2 } else { 2.9 }, 0xffde7562);
        }
    }
    let closest = nearest(pos).0;
    for (i, r) in RANCH.into_iter().enumerate() {
        let mut v = plot(r - pos);
        if v.len() > 55. {
            if i != closest {
                continue;
            }
            v = v.unit() * 55.;
        }
        house_icon(&mut q.at(v.0, v.1, 0.72))
    }
    q.dot(0., 0., 5.8, BONE);
    q.l(0., 0., f.aim.0 * 10., f.aim.1 * 10., 2.1, BONE);
}
// Wind pump, bent vanes, a chain of wire and a dry porch. The same drawing is
// seen over the grass and behind the shelter menu.
pub fn house(p: &mut Pen, id: usize, t: f32) {
    let dark = 0xff101115;
    let board = 0xff242629;
    let lead = 0xff606268;
    p.cel = 1 + (t * 6.) as u8 % 3;
    let mut mill = p.at(
        if id == 1 { -145. } else { 149. },
        -56.,
        if id == 2 { 0.78 } else { 1. },
    );
    mill.stroke("-27 3 0 -178 22 0 M -4 -143 10 -85 -17 -45 18 -17 M 12 -74 -10 -94 M 3 -162 39 -175 41 -153 14 -160",3.7,dark);
    mill.solid("24 -169 46 -179 45 -155 27 -160 Z", dark);
    let mut wheel = mill.at(0., -166., 1.);
    wheel.ring(0., 0., 39., 1.2, dark);
    for j in 0..15 {
        if (id == 2 && j % 4 == 0) || j == 3 {
            continue;
        }
        let mut r = wheel.pose(
            0.,
            0.,
            1.,
            1.,
            j as f32 * 0.41888 + t * 0.32 + 0.16 * (t * 0.87).sin(),
        );
        r.l(0., 0., 43., 0., 1.1, dark);
        r.path("18 -1 47 -5 48 6 22 3 Z", board, 1.1, dark);
        r.l(27., 0., 45., -2., 1., lead);
    }
    wheel.dot(0., 0., 5., PITCH);
    p.solid(
        "-119 -32 -117 -90 -46 -134 33 -130 117 -95 115 -32 -65 -7 Z",
        dark,
    );
    p.path(
        "-111 -35 -112 -90 -61 -135 -15 -83 -16 -14 -64 -9 Z",
        board,
        3.,
        PITCH,
    );
    for j in 0..18 {
        let x = j as f32 * 5. - 108.;
        let y = -95. - (46. - (x + 62.).abs()) * 0.75;
        p.l(x, y, x - 1., -36. + rnd(27 * j) * 9., 1.1, 0xff414248);
    }
    p.path(
        "-132 -84 -64 -154 47 -144 128 -87 -6 -76 -65 -134 Z",
        dark,
        2.,
        PITCH,
    );
    for j in 0..15 {
        let x = j as f32 * 7.2;
        stroke(
            p,
            (-61. + x, -149. + x * 0.071),
            (-4. + x * 1.06, -82. - x * 0.1),
            1.45,
            0.38,
            if j % 3 == 0 { lead } else { board },
        );
    }
    p.stroke(
        "-131 -84 -65 -151 -5 -78 128 -88 M -73 -82 -47 -81 -46 -53 -72 -53 Z",
        2.,
        0xff828487,
    );
    p.solid(
        "42 -132 42 -170 39 -170 40 -177 58 -176 59 -170 56 -169 57 -128 Z",
        PITCH,
    );
    for j in 0..6 {
        let a = (t * 0.22 + j as f32 / 6.).fract();
        let x = 48. - a * 69. + (9. * a + t).sin() * 6.;
        stroke(
            p,
            (x, -171. - a * 67.),
            (x - 14., -191. - a * 66.),
            3. * (1. - a),
            0.,
            lead,
        );
    }
    p.solid(
        "-58 -55 113 -77 140 -61 -47 -33 Z M -55 -14 139 -39 141 -29 -53 -4 Z",
        dark,
    );
    p.stroke("-51 -36 128 -59 M -49 -11 135 -36 M -45 -36 -45 -11 M -8 -40 -8 -15 M 75 -53 75 -28 M 126 -59 126 -34",3.,0xff47474b);
    for (i, (x, y)) in [(-60., -68.), (-91., -43.), (60., -38.), (94., -43.)]
        .into_iter()
        .enumerate()
    {
        let mut w = p.at(x, y, if i == 0 { 1. } else { 0.74 });
        w.path(
            "-9 -11 9 -12 9 11 -9 12 Z",
            if id == i { 0xff443f38 } else { EMBER },
            2.4,
            dark,
        );
        w.stroke("-10 0 11 0 M 0 -12 0 11", 2.1, dark);
    }
    p.path("12 -19 12 -41 36 -44 36 -21 Z", EMBER, 2., PITCH);
    p.solid("13 -40 29 -35 29 -14 12 -18 Z", dark);
    p.solid("33 -22 37 -21 68 0 27 -8 Z", 0xffda995d);
    for d in [-1., 1.] {
        for j in 0..5 {
            let x = d * (61. + j as f32 * 39.);
            let y = 9. - j as f32 * 3.;
            p.l(x, y, x + d * (rnd(j * 21) * 6.), y - 31., 5., PITCH);
            if j != 4 {
                for h in [-21., -10.] {
                    p.l(x, y + h, x + 39. * d, y + h - 3., 3.2, PITCH)
                }
            }
            for k in 0..8 {
                let a = x + 17. * rnd(j * 8 + k);
                stroke(
                    p,
                    (a, y + 4.),
                    (a + 7., y - rnd(37 * k + j) * 18.),
                    1.9,
                    0.,
                    dark,
                );
            }
        }
    }
    for j in 0..22 {
        let x = rnd(j * 17) * 205. - 100.;
        let y = rnd(j * 27) * 14. - 10.;
        p.l(x, y, x + 31., y - 4., 1.6, board)
    }
}
pub fn horizon(p: &mut Pen, id: usize, t: f32) {
    p.wash = 0;
    p.dot(335., 480., 204., 0xffc9c7bb);
    for layer in 0..3 {
        for j in 0..165 {
            let x = j as f32 * 4.5;
            let y = 515.
                + layer as f32 * 51.
                + 38. * (x * 0.012 + layer as f32 * 4.).sin()
                + rnd(j * 91) * 8.;
            let color = [0xff87888a, 0xff54575a, 0xff2f3136][layer];
            p.l(x, y, x, 679., 5.4, color);
            if j % 11 == 0 {
                p.l(x, y, x - 1., y - 19., 1.5, color)
            }
        }
    }
    p.solid("0 678 720 676 720 782 0 782 Z", PITCH);
    house(&mut p.at(360., 712., 1.46), id, t);
    for j in 0..144 {
        let x = rnd(j * 17) * 720.;
        let y = 675. + rnd(j * 34) * 44.;
        stroke(
            p,
            (x, y),
            (
                x + 8. + (t + x).sin() * 5.,
                y - 12. - rnd(75 * j) * 53. * ((x - 360.).abs() / 360.),
            ),
            2.6,
            0.,
            PITCH,
        )
    }
    p.wash = 4;
}
pub fn rail(p: &mut Pen, f: &Fight) {
    // Parallel iron rails on a shallow diagonal run through the three ranch districts.
    let z = f.camera - START;
    let c = ((z.1 - z.0 * 0.19 - 612.) / 2180.).round() as i32;
    for r in c - 1..=c + 1 {
        let y = START.1 + 612. + r as f32 * 2180.;
        let at = |x: f32| y + (x - START.0) * 0.19;
        if (at(f.camera.0) - f.camera.1).abs() > 1490. {
            continue;
        }
        let j = (f.camera.0 / 37.) as i32;
        for k in j - 31..=j + 17 {
            let x = k as f32 * 37.;
            let h = at(x);
            let seed = noise(k as u32) & 65535;
            if seed % 19 != 0 {
                let s = rnd(seed) * 6.;
                p.l(x + 8., h - 37., x - 6. + s, h + 36., 8., 0xff606269);
                p.l(x + 6., h - 33., x - 7. + s, h + 29., 2., 0xff44474a);
            }
            for a in [-21., 21.] {
                p.l(x, h + a, x + 38., h + a + 7.2, 3.5, 0xff38383e);
                p.l(x, h + a - 1.6, x + 38., h + a + 5.6, 1.2, 0xffc8c6bd);
            }
            if k.rem_euclid(14) == 0 {
                let mut v = p.at(x, h - 77., 1.);
                let end = if (noise((k + 14) as u32) & 65535) % 5 == 0 {
                    561.
                } else {
                    524.
                };
                let lean = if seed % 5 == 0 { 43. } else { 6. };
                v.l(0., 0., lean, -163., 6.8, PITCH);
                v.l(0., 0., 101., -42., 4., 0xff777a80);
                for dy in [0., 19.] {
                    v.l(lean - 27., -157. + dy, lean + 26., -158. + dy, 4.2, PITCH);
                    v.quad(
                        (lean, -157. + dy),
                        (251., -52. + dy),
                        (end, -58.58 + dy),
                        1.58,
                        0xff414348,
                    );
                }
            }
        }
    }
}
