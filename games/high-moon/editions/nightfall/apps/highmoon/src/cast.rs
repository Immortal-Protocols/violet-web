//! Articulated paper actors. Feet are the anchor. All poses face right in model space.
use crate::ink::*;
use std::f32::consts::{PI, TAU};
pub fn gun(p: &mut Pen, id: usize, load: f32, mods: u16) {
    let t = (load * PI).sin();
    match id {
        7..=12 => charm(p, id, t, false),
        5 => {
            p.solid(
                "-16 -4 4 -8 26 -7 29 -5 39 -5 39 -1 25 1 17 4 2 5 -3 11 -7 11 -6 2 -16 6 Z",
                K,
            );
            p.stroke("-10 -2 24 -4 M 28 -3 36 -3 M 14 -1 21 -1", 1., W);
            p.oval(9., 4. + t * 6., 7., 6., K, 1., W);
            p.ring(9., 4. + t * 6., 3.8, 1., W);
            p.ink("0 -6 5 -11 14 -10 19 -6", 1.5);
        }
        6 => {
            p.solid(
                "-10 -6 15 -8 22 -11 31 -9 32 -2 24 -1 20 3 1 4 -4 11 -8 8 -4 0 Z",
                K,
            );
            p.stroke("3 -5 28 -6 M 15 -2 28 -3 M -6 -4 1 -3", 1., W);
            for j in 0..3 {
                p.dot(4. + 4. * j as f32, 0. + t * 3., 1.45, W)
            }
            p.ink("4 2 Q 9 12 16 2 M 3 -7 Q 13 -15 24 -9", 1.37);
        }
        0 => {
            p.solid("-9 10 Q -9 3 -5 -2 -8 -7 -4 -8 -2 -6 8 -7 11 -6 24 -6 26 -9 28 -8 28 0 11 1 Q 7 5 0 3 -3 11 -7 12 Z",K);
            p.stroke("-7 8 Q -6 3 -3 1 M 10 -4 26 -4 M 13 -2 22 -2", 1.05, W);
            p.ink("0 3 Q 7 11 10 1 M 13 1 23 1", 1.2);
            let mut med = p.pose(3., -1. + t * 3.8, 1., 1., t * TAU);
            med.path("-4 -5 5 -5 6 2 Q 0 5 -5 3 Z", K, 1., W);
            med.stroke("-2 -3 -2 1 M 1 -3 1 1 M 4 -3 4 1", 1., W);
        }
        1 => {
            p.shape(
                "-17 2 -8 -2 1 -3 4 -6 34 -6 35 -2 8 0 4 3 -6 2 -15 8 Z",
                W,
                1.8,
            );
            p.solid(
                "-16 2 -7 -2 -3 -2 -4 2 -15 8 Z M 7 -4 35 -4 35 -2 7 0 Z M 31 -6 33 -8 34 -6 Z",
                K,
            );
            p.ink("-2 3 C -4 11 9 8 5 2 M 3 -6 3 2 M 5 -5 5 1", 1.35);
            p.stroke("-14 4 -8 1 M -10 4 -7 3", 0.73, W);
            p.ink("30 -6 30 -2 M 32 -6 32 -2 M -4 0 0 0", 0.79);
            p.solid("7 -7 29 -7 26 -3 7 -4 Z M -17 2 -14 1 -13 8 -16 9 Z", K);
            p.stroke("9 -5 24 -5 M 28 -5 32 -5", 0.94, W);
            let mut q = p.at(19. - t * 9., 0., 1.);
            q.shape("-6 -2 7 -2 7 1 -6 2 Z", W, 1.35);
            for i in 0..5 {
                q.l(-4. + i as f32 * 2., -1., -4. + i as f32 * 2., 1., 0.7, K)
            }
        }
        2 => {
            p.shape(
                "-13 -2 -4 -3 -4 -6 19 -6 20 -3 30 -3 30 1 18 1 15 4 4 4 0 10 -5 9 -3 2 -13 5 Z",
                W,
                1.6,
            );
            p.solid(
                "18 -3 30 -3 30 1 18 0 Z M 27 -6 31 -6 31 3 27 3 Z M -5 8 -3 2 2 3 0 10 Z",
                K,
            );
            p.ink("0 -3 5 -3 M 9 -3 9 1 M 12 -3 12 1 M 15 -3 15 1", 1.1);
            p.shape("-3 -5 Q -7 -15 6 -11 18 -6 Z", W, 1.5);
            p.ink("0 -9 6 -7 M -1 -7 2 -6", 0.83);
            p.dot(9., 5. + t * 6., 7., K);
            p.ring(9., 5. + t * 6., 3.6, 1., W);
            p.dot(9., 5. + t * 6., 1., W);
            let mut rotor = p.pose(9., 5. + t * 6., 1., 1., t * TAU);
            for i in 0..6 {
                rotor
                    .pose(0., 0., 1., 1., i as f32 * TAU / 6.)
                    .solid("1 -1 6 0 2 1 Z", W);
            }
            p.solid("0 -6 Q 6 -13 16 -5 Z", K);
            p.stroke("3 -7 9 -7", 0.8, W);
            p.ink("24 -3 24 1 M 19 -2 21 -2 M -12 1 -8 -1", 0.9);
        }
        3 => {
            p.shape(
                "-22 1 -13 -2 0 -4 21 -4 23 -2 43 -2 43 0 21 0 17 2 -7 2 -21 8 Z",
                W,
                1.65,
            );
            p.solid(
                "-21 1 -8 -3 -5 2 -21 8 Z M 7 -3 22 -3 22 2 6 2 Z M 38 -4 40 -4 40 1 38 0 Z",
                K,
            );
            p.ink("-4 2 Q 2 11 6 2 M 3 -4 3 -8 M 11 -4 11 -8", 1.4);
            p.shape("-3 -11 11 -10 15 -12 15 -6 -3 -7 Z", W, 1.45);
            p.l(1., -2., -2. - t * 5., -6. - t, 1.45, K);
            p.dot(-2. - t * 5., -6. - t, 1.65, K);
            p.stroke("-19 5 -13 1 M 9 -1 17 -1", 0.84, W);
            p.ink("-1 -11 -1 -7 M 12 -10 12 -6 M 31 -2 31 0 M 41 -3 41 0", 1.1);
            p.ink("-16 6 Q 6 17 20 2", 0.93);
            p.shape("25 -3 37 -6 42 -4 43 -1 38 1 24 1 Z", K, 0.8);
            p.stroke("29 -2 39 -3 M 35 0 41 -1", 0.92, W);
            p.solid(
                "-6 -11 16 -12 16 -6 -4 -7 Z M 16 -4 34 -5 39 -3 36 -1 16 2 Z",
                K,
            );
            p.stroke("-1 -9 4 -9 M 11 -9 14 -9 M 19 -2 33 -3", 1., W);
            p.dot(7., -9., 1.4, W);
        }
        _ => {
            p.shape(
                "-6 1 C -11 -10 10 -11 16 -4 21 -8 20 4 16 1 Q 11 5 2 4 -1 11 -6 10 -2 3 Z",
                W,
                1.7,
            );
            p.ink("-5 -4 Q 1 -8 10 -4 M 6 -2 Q 9 0 13 -2 M -4 2 0 3", 1.2);
            p.dot(1., -2., 3., K);
            p.star(1., -2., 2.5, 4, 0.27, 0., W, 0.);
            p.l(21., -2., 30., -2., 2., K);
            for i in 0..3 {
                let x = 20. + i as f32 * 3.;
                p.oval(x, -2., 1.4, 6. - i as f32 + t * 3., W, 1.2, K)
            }
            p.dot(30., -2., 2.6, K);
            p.ink("2 4 Q 8 13 15 2 M 15 -4 16 2", 1.);
            p.dot(30., -2., 1., W);
            p.oval(2., -7. - t * 4., 6., 6., W, 1.55, K);
            p.solid("-2 -8 Q 3 -5 6 -8 Q 2 1 -2 -8 Z", K);
            p.solid("-2 -5 Q 3 -16 16 -6 14 -2 Q 4 2 -2 -5 Z", K);
            p.oval(7., -5. - t * 4., 5., 4., W, 1., K);
            p.oval(8., -5. - t * 4., 2., 3.6, K, 0., K);
            p.ink("12 -6 Q 18 -14 29 -9 M 10 2 Q 16 9 27 5", 1.8);
        }
    }
    if mods & 3 != 0 {
        let y = if id == 3 { -14. } else { -9. };
        p.oval(7., y, 4.3, 3., W, 1.3, K);
        if mods & 1 != 0 {
            p.dot(8., y, 1.6, K)
        } else {
            p.star(7., y, 2.9, 4, 0.41, 0., K, 0.)
        }
    }
    if mods & 12 != 0 {
        p.l(-2., 3., -10., 8., 1., K);
        if mods & 8 != 0 {
            p.star(-11., 9., 3.8, 7, 0.5, load * TAU, K, 0.)
        } else {
            p.shape("-13 7 -9 8 -11 14 -14 11 Z", W, 1.1)
        }
    }
    if mods & 16 != 0 {
        p.shape("8 3 14 3 14 8 9 9 Z", S, 1.4)
    }
    if mods & 32 != 0 {
        p.ink("8 2 11 5 14 2 M 9 6 11 8 13 6", 1.35)
    }
    if mods & 64 != 0 {
        p.shape("5 -3 10 -2 10 2 5 1 Z", W, 1.1);
        p.dot(7., -1., 0.8, K)
    }
    if mods & 128 != 0 {
        p.star(7., 0., 3.5, 6, 0.31, 0., W, 1.)
    }
}
pub fn shell(p: &mut Pen, id: usize, full: bool) {
    let c = if full { K } else { G };
    let f = if full { K } else { W };
    let (body, tip) = match id {
        7 => ("-4 6 -4 -4 4 -4 4 6 Z", "-4 -4 -2 -9 0 -4 2 -9 4 -4 Z"),
        8 => ("-4 5 -6 -4 6 -4 4 5 Z", "-5 -4 Q 0 -13 5 -4 Z"),
        9 => ("-2 7 -2 -3 2 -3 2 7 Z", "-2 -3 0 -13 2 -3 Z"),
        10 => ("0 -9 -5 -2 -3 5 3 5 5 -2 Z", "0 -5 -2 -1 0 3 2 -1 Z"),
        11 => ("-4 5 -4 -5 4 -5 4 5 Z", "-4 -5 4 -5 4 -2 -4 -2 Z"),
        12 => ("0 7 Q -9 -2 1 -9 Q 9 -1 0 7 Z", "0 4 -1 -2 3 -3 Z"),
        0 => ("-4 6 -4 -3 4 -3 4 6 Z", "-4 -3 Q 0 -11 4 -3 Z"),
        1 => ("-5 7 -5 -8 5 -8 5 7 Z", "-5 2 5 2 5 6 -5 6 Z"),
        2 => ("-3 5 -3 -2 3 -2 3 5 Z", "-3 -2 Q 0 -9 3 -2 Z"),
        3 => ("-3 8 -3 -3 -2 -5 2 -5 3 -3 3 8 Z", "-2 -5 0 -10 2 -5 Z"),
        5 => ("-3 6 -3 -6 3 -6 3 6 Z", "-3 -5 0 -8 3 -5 Z"),
        6 => ("-5 5 -4 -4 3 -4 5 5 Z", "-4 -4 0 -10 3 -4 Z"),
        _ => ("0 -9 5 -3 3 6 0 9 -3 6 -5 -3 Z", "0 -6 2 -1 0 5 -2 -1 Z"),
    };
    p.path(body, f, 1.5, c);
    p.path(tip, W, 1.3, c);
    if id != 4 {
        p.l(-3., 4., 3., 4., 1.2, W);
        p.l(-4., 7., 4., 7., 1.8, c)
    }
    if full && id < 4 {
        p.l(-1.6, -1., -1.6, 2., 0.9, W)
    }
}
// The brim sits on a single stroke. The larger version appears in the perk illustrations.
pub fn hat(p: &mut Pen, white: bool) {
    let (c, band) = if white { (W, K) } else { (K, W) };
    p.shape(
        "-21 -9 C -20 -24 -16 -36 -11 -35 Q -8 -36 -3 -28 C 2 -21 6 -37 12 -36 Q 20 -36 21 -9 Z",
        c,
        3.,
    );
    p.path(
        "-20 -16 Q 1 -15 20 -17 20 -10 Q 4 -8 -20 -10 Z",
        band,
        1.,
        K,
    );
    p.ink("-39 -17 Q -38 -8 -22 -9 Q 7 -8 21 -10 Q 37 -9 38 -18", 3.);
}
const WHITE: u32 = 0xffffffff;
pub fn sheriff(p: &mut Pen, black: bool) {
    p.shape(
        "-12.5 -6 C -13 -12 -10 -23 -6 -23.4 Q -4 -24 0 -22 Q 1 -21 6 -23.7 C 10 -25 13 -16 13 -7 Z",
        if black { K } else { WHITE },
        2.25,
    );
    p.path(
        "-12 -11 Q 0 -11 12 -11 12 -6 -12 -6 Z",
        if black { W } else { K },
        0.,
        0,
    );
    p.ink("-25 -12 Q -16 -5 -1 -5.5 Q 16 -4 25 -12", 2.45);
    let c = if black { W } else { K };
    p.stroke(
        "-1 -20 3 -17 7 -19 4 -15 6 -13 2 -15 0 -13 1 -16 -1 -18 3 -18 3 -20",
        1.14,
        c,
    )
}
pub fn head(p: &mut Pen, kind: usize, blink: bool, hurt: bool, wind: f32) {
    if kind == 0 {
        expression(p, blink, if hurt { 0.7 } else { 0. }, 0., wind, 0., 0, 0)
    } else {
        crate::shade::skull(&mut p.at(0., 0., 1.4), true, hurt as u8 as f32, 0., blink)
    }
}
// Sequence starting at impact. Neck stretch peaks before the brim is airborne.
// The second settling pose compresses the shoulders before the eyes open.
const NECK: [f32; 11] = [2., 8., 11., 10., 7., 3., 0., -2., -0.5, 0., 0.];
const BRIM: [f32; 11] = [0., 1., 5., 12., 17., 18., 15., 9., 1., -1., 1.];
const TURN: [f32; 11] = [
    -0.17, -0.49, -0.65, -0.54, -0.33, -0.17, 0.04, 0.17, 0.11, -0.04, 0.,
];
fn index(h: f32) -> usize {
    (((1. - h) * 11.) as usize).min(10)
}
fn expression(
    p: &mut Pen,
    blink: bool,
    h: f32,
    kick: f32,
    wind: f32,
    dead: f32,
    variant: u32,
    costume: u8,
) {
    let i = index(h);
    let gasp = h > 0. && (2..6).contains(&i);
    let pain = h > 0. && (i < 2 || (6..9).contains(&i));
    let jaw = if gasp {
        4.
    } else if pain {
        1.5
    } else {
        0.
    };
    let mut q = p.pose(0., -0.3, 1., 1. + jaw * 0.062, 0.);
    q.shape(
        "-13 -1 C -13 -11 -8 -14 2 -14 Q 14 -13 13 1 C 13 10 9 13 0 13 Q -13 13 -13 -1 Z",
        WHITE,
        2.35,
    );
    if dead > 0.24 {
        p.ink(
            "-4 -2 0 3 M 0 -2 -4 3 M 5 -2 10 3 M 6 3 10 -2 M 1 9 Q 4 6 8 9",
            1.96,
        )
    } else {
        if gasp && variant % 3 == 2 {
            p.ink("-6 -1 -2 1 -5 3 M 10 -2 6 1 11 2", 2.);
            p.shape("-5 9 Q 0 6 9 8 8 13 Q 0 10 -4 13 Z", W, 1.7);
            p.ink("-1 9 0 11 M 4 8 4 11 M -17 -2 -21 -9", 1.);
        } else if gasp && variant % 3 == 0 {
            p.ink("-7 -1 -2 2 -6 3 M 5 -4 10 -5", 1.74);
            p.oval(7., 0., 2.64, 3.41, W, 1.18, K);
            p.dot(8., 0., 1.23, K);
            p.oval(-0.5, 10., 3.1, 3.7, K, 0., K);
        } else if gasp {
            for x in [-2., 7.] {
                p.oval(x, 0., 3.1, 3.83, WHITE, 1.31, K);
                p.dot(x + 0.43, -1.03, 1.08, K)
            }
            p.oval(3.6, 10., 4., 4.7, K, 0., 0);
            p.stroke("1 8 Q 4 7 6 8 M 3 13 5 12", 1., W);
            p.ink("-19 6 -24 6 M -18 1 -23 -2 M 16 6 20 8", 1.04)
        } else {
            if pain {
                p.ink("-5 -2 1 0 -4 2 M 10 -2 5 0 9 2", 2.04)
            } else if kick > 0.18 {
                p.ink("-6 -4 Q -3 -3 1 -1 M -5 1 0 0 -4 -1 M 6 -1 11 -4", 1.51);
                p.dot(8.4, 0.33, 1.53, K);
            } else if blink {
                p.ink("-3 0 1 0 M 6 0 10 -1", 1.8)
            } else {
                p.dot(0., 0., 1.69, K);
                p.dot(8., -0.33, 1.6, K);
                if kick > 0. || wind > 0.83 {
                    p.ink("-4 -4 1 -2 M 6 -2 10 -4", 1.38)
                }
            }
            if kick > 0.23 && !pain {
                if kick > 0.68 {
                    p.shape("-2 6 Q 3 4 8 6 7 8 0 8 Z", WHITE, 1.22);
                } else {
                    p.ink("1 7 Q 5 6 9 7", 1.8)
                }
            } else if pain {
                p.shape("-1 9 Q 2 6 9 8 9 11 0 11 Z", WHITE, 1.27);
                p.ink("2 9 2 11 M 6 8 6 10", 0.93)
            } else if h > 0. {
                p.oval(4., 9., 2., 1.75, K, 0., 0)
            } else {
                p.ink("-1 7 Q 2 5.6 6.6 7.1", 1.78)
            }
        }

        if h > 0.25 {
            let x = -17. - i as f32 * 1.62;
            p.oval(x, -4. - i as f32, 1.8, 1.13, W, 1., K);
            p.l(x + 1., -7., x + 6., -5., 1., K)
        }
    }
    let lift = if h > 0. {
        BRIM[i]
    } else {
        kick * 1.35 + wind.abs() * 0.31
    };
    let mut hat = p.pose(
        -lift * 0.27,
        -lift,
        1.,
        1.,
        wind * 0.036 - lift * 0.023 + dead * 0.51,
    );
    crate::posse::brim(&mut hat, costume);
}

pub fn fallen_face(p: &mut Pen, t: f32, costume: u8) {
    expression(
        p,
        false,
        (1. - t * 3.8).max(0.),
        0.,
        0.,
        (t * 3.7).min(1.),
        0,
        costume,
    );
}
pub struct Actor {
    pub costume: u8,
    pub boots: Option<[crate::graphite::P; 2]>,
    pub style: u8,
    pub kind: usize,
    pub time: f32,
    pub cycle: f32,
    pub run: f32,
    pub atk: f32,
    pub angle: f32,
    pub recoil: f32,
    pub reload: f32,
    pub hit: f32,
    pub dead: f32,
    pub lunge: f32,
    pub variation: u32,
    pub weapon: usize,
    pub mods: u16,
}
impl Default for Actor {
    fn default() -> Self {
        Self {
            style: 0,
            costume: 0,
            boots: None,
            kind: 0,
            time: 0.,
            cycle: 0.,
            run: 0.,
            atk: 0.,
            angle: -0.44,
            recoil: 0.,
            reload: 0.,
            hit: 0.,
            dead: 0.,
            lunge: 0.,
            variation: 0,
            weapon: 0,
            mods: 0,
        }
    }
}
pub fn actor(p: &mut Pen, a: &Actor) {
    let k = a.kind;
    if k != 0 {
        crate::rig::specimen(p, a);
        return;
    }
    let t = a.time;
    p.cel = 1 + ((t * 10.) as u32 % 3) as u8;
    let run = a.run;
    let view = a.angle.sin();
    let stride_scale = 1. - view.abs() * 0.64; // Contact, compression, passing and extension drawn twice, one for each foot.
    let u = a.cycle.rem_euclid(TAU) * 12. / TAU;
    let frame = u as usize % 12;
    let sample = |table: [f32; 12]| {
        let x = u.fract();
        let [a, b, c, d] = [11, 0, 1, 2].map(|i| table[(frame + i) % 12]);
        b + 0.5 * x * (c - a + x * (2. * a - 5. * b + 4. * c - d + x * (3. * (b - c) + d - a)))
    };
    let s = sample([
        0.86, 1., 0.77, 0.38, -0.09, -0.59, -0.86, -1., -0.77, -0.38, 0.09, 0.59,
    ]);
    let lift: f32 = sample([
        0.32, 0., -0.2, -0.74, -1., -0.83, -0.32, 0., 0.20, 0.74, 1., 0.83,
    ]);
    let kick = impulse(a.recoil)
        * [
            0.63, 0.94, 0.34, 0.71, 0.38, 0.24, 0.44, 0.58, 1.05, 0.74, 0.53, 0.28, 0.46,
        ][a.weapon];
    let hurt = a.hit;
    let atk = a.atk;
    let fall = a.dead;
    let step = index(hurt);
    let snap = if hurt > 0. { NECK[step] } else { 0. };
    let bob = run * (-2.5 * lift.abs() + 1.5) + (t * 3.).sin() * 0.9 + atk * 3.;
    let tilt = run * 0.18 * stride_scale
        - hurt * 0.12
        - snap * 0.018
        - kick * 0.085 * a.angle.cos()
        - fall * 0.61;
    let brace = impulse((a.recoil + 0.13).min(1.)) * (a.recoil * 8.).min(1.);
    let hip = (-2. - brace * 0.51, -39. + bob - snap * 0.33 + brace * 0.6);
    let chest = (
        1. + tilt * 30.,
        -69. + bob + fall * 7. + brace * 0.56 - kick * view * 1.6,
    );
    if let Some(feet) = a.boots {
        crate::boots::legs(p, hip, feet, run, view);
    } else {
        for d in [-1., 1.] {
            // Contact, passing, and flight. Feet hit the ground before the body settles.
            let stride = run * s * d;
            let up = (lift * d).max(0.) * run;
            let foot = (
                hip.0
                    + d * (21. - run * 18.)
                    + stride * 30. * stride_scale
                    + d * view.abs() * run * 8.
                    + fall * d * 19.,
                -0.8 + view * stride * 10. - up * 17. - fall * 11. - snap * (0.45 + 0.3 * d),
            );
            let knee = (
                (foot.0 + hip.0) * 0.5 + 1. + d * 4. * (1. - run) + up * 12. * stride_scale + atk * 6.,
                (hip.1 + foot.1) * 0.5 - up * 4.,
            );
            p.line(hip, knee, 2.55, K);
            p.line(knee, foot, 2.4, K);
        }
    }
    let waist = (hip.0 + tilt * 11. + 0.3, (hip.1 + chest.1) * 0.5);
    p.line(hip, waist, 2.65, K);
    p.line(waist, chest, 2.63, K);
    let mut q = p.at(chest.0, chest.1, 1.);
    let gunner = fall == 0.;
    let swing = run * s * 14. * stride_scale;
    // Draw in, hold the hand close for two quick beats, then snap back out.
    let ease = |t: f32| {
        let v = t.clamp(0., 1.);
        v * v * (3. - 2. * v)
    };
    let load = ease((a.reload - 0.06) / 0.25) * (1. - ease((a.reload - 0.72) / 0.27));
    let flick = load * (a.reload * TAU * 2.).sin();
    // Individual reload silhouettes: flip, rack, drum drop, long lever, pulse swell.
    let lift = match a.weapon {
        0 => -load * 1.13 + flick * 0.27,
        1 => -load * 0.67,
        2 => -load * 1.03,
        3 => -load * 1.38,
        _ => load * (a.reload * TAU).cos() * 0.61,
    };
    if gunner {
        let elbow = (
            -11. - swing * 0.54 + load * 20. - snap * 0.82 + 6. * kick,
            14. - load * 2. - snap * 0.9,
        );
        let hand = (
            -15. + load * 34. - swing * (1. - load) - snap * 1.28,
            27. - load * 13. - snap * 1.74 + flick * 3. - kick * 9.,
        );
        if matches!(a.weapon, 0 | 4) && view > -0.41 {
            q.line((0., 0.), elbow, 2.45, K);
            q.line(elbow, hand, 2.42, K)
        }
    } else {
        q.ink("0 0 16 9 29 7 M 1 0 -13 12 -18 27", 2.34)
    }
    let blink = (t * 1.3).rem_euclid(4.6) < 0.14;
    let head = (
        tilt * 9. + 1. - (-a.angle).clamp(0., 1.) * 3.,
        -14. - kick * 1.5 - snap,
    );
    q.line((0., 2.), head, 2.58, K);
    let mut h = q.pose(
        head.0,
        head.1,
        1.,
        1.,
        tilt * 0.61 + run * s * 0.07 + view * 0.155 - kick * 0.052 + TURN[step],
    );
    if view < -0.46 && hurt < 0.12 {
        h.shape(
            "-13 0 C -13 -18 13 -19 13 0 Q 12 13 0 13 Q -13 13 -13 0 Z",
            WHITE,
            2.35,
        );
        h.solid("-13 0 Q -6 -9 13 -4 9 2 7 -2 4 5 2 2 -5 7 -4 4 -11 6 Z", K);
        if a.costume > 0 {
            crate::posse::brim(&mut h, a.costume)
        } else {
            h.shape(
                "-13 -7 Q -10 -25 -5 -23 -1 -21 5 -24 Q 12 -24 13 -7 Z",
                WHITE,
                2.37,
            );
            h.solid("-12 -11 12 -11 13 -6 -12 -5 Z", K);
            h.ink("-24 -12 Q -14 -4 0 -6 Q 19 -5 25 -12", 2.5);
        }
        if view > -0.9 {
            h.dot(10., 2., 1.32, K);
            h.ink("10 7 13 6", 1.45)
        }
        h.ink("-12 1 -10 6 -6 4 M -4 3 -3 6", 1.6);
        h.stroke("-8 -17 Q -7 -21 -4 -20", 1.1, G);
    } else {
        expression(
            &mut h,
            blink,
            hurt,
            kick,
            (t * 5.).sin() + run,
            fall,
            a.variation,
            a.costume,
        );
    }
    if a.costume > 0 {
        crate::posse::collar(&mut q, a.costume, t, s, run);
    }
    if gunner {
        let id = a.weapon;
        let arm_run = if a.recoil > 0.59 { 0. } else { run };
        let aim = a.angle * (1. - arm_run) * (1. - load) + arm_run * (0.52 + s * 0.16 + view * 0.4);
        let ang = aim - hurt * 0.92 - kick * 0.253 + load * 0.83 + lift;
        let (sn, cs) = ang.sin_cos();
        let high = (-aim.sin()).max(0.);
        let (hx, hy) = grasp(id, aim);
        let hand = (
            hx - load * 9. - kick * cs * 5.4,
            hy + load * 7. - kick * sn * 5.4 + arm_run * 2.,
        );
        let elbow = (
            hand.0 * 0.47 - 2. + 4. * high,
            (hand.1 + 4.) * 0.5 + 4. + kick * 4.8 + high * 2.,
        );
        q.line((0., 0.), elbow, 2.55, K);
        q.line(elbow, hand, 2.49, K);
        if !matches!(id, 0 | 4) || view <= -0.41 {
            let d = if matches!(id, 0 | 4) { 2. } else { 10. };
            let support = (hand.0 + d * cs, hand.1 + d * sn);
            let bend = (support.0 * 0.38, support.1 * 0.5 + 12. - load * 9.);
            q.line((0., 0.), bend, 2.4, K);
            q.line(bend, support, 2.42, K)
        }
        firing(
            &mut q.pose(
                hand.0 + 3. * cs + 3. * sn,
                hand.1 + 3. * sn - 3. * cs,
                1.,
                1.,
                ang,
            ),
            id,
            a.reload,
            a.mods,
            a.recoil,
            a.style,
        );
        if load > 0.2 {
            let u = (a.reload - 0.08).max(0.);
            let mut guide = q.pose(hand.0 + 2., hand.1, 1., 1., ang);
            if u < 0.37 {
                guide.stroke("9 5 Q 17 6 20 2 M 16 8 20 6", 0.94, K)
            } else if u > 0.59 {
                guide.ink("5 6 9 10 M 9 4 15 6", 1.)
            }
        }
        if a.reload > 0.13 && a.reload < 0.8 {
            let frame = (((a.reload - 0.13) / 0.67) * if id == 0 { 2. } else { 1. }).fract() * 7.;
            let frame = frame as usize;
            let pos = [
                (-15., 19.),
                (-10., 18.),
                (-6., 14.),
                (-1., 10.),
                (1., 8.),
                (4., 5.),
                (3., 2.),
            ][frame];
            let sc = if frame == 6 { 0.38 } else { 0.59 };
            shell(
                &mut q.pose(
                    hand.0 + pos.0,
                    hand.1 + pos.1,
                    sc,
                    sc,
                    ang + frame as f32 * 0.28,
                ),
                id,
                true,
            )
        }
        let mut palm = q.pose(hand.0, hand.1, 1., 1., ang);
        palm.path(
            "-3 3 Q -5 1 -3 -2 -1 -4 3 -4 Q 6 -3 4 1 2 3 -3 3 Z",
            WHITE,
            1.36,
            K,
        );
        palm.ink("1 -2 4 -2 M 1 0 4 0", 0.82);
        if !matches!(id, 0 | 4) && load < 0.4 {
            palm.oval(10., 0.3, 3.5, 2.5, WHITE, 1.32, K);
            palm.ink("10 -1 10 1", 0.78);
        }
        {
            q.l(hand.0 - 2., hand.1, hand.0 - 1., hand.1 - 0.3, 0.65, W)
        }
    }
}

// All muzzle art is in the local space of the held drawing. The first
// exposure is on the aim line. The second snaps up, the last one settles.
pub const SOCKET: [Pt; 13] = [
    (28., -3.),
    (35., -4.),
    (31., -1.),
    (43., -1.),
    (30., -2.),
    (39., -3.),
    (32., -4.),
    (34., -4.),
    (34., -3.),
    (48., -3.),
    (31., -4.),
    (40., -4.),
    (36., -2.),
];
pub fn grasp(id: usize, a: f32) -> Pt {
    let depth = a.sin().abs();
    let reach = if matches!(id, 0 | 4) { 27. } else { 19.5 };
    let high = (-a.sin()).max(0.);
    (
        reach * a.cos() + 2. + depth.powi(3) * (12. + 11. * high),
        6. + a.sin() * (reach - 11. * high),
    )
}
pub fn impulse(r: f32) -> f32 {
    let u = (1. - r).clamp(0., 1.) * 8.;
    let k = u.min(7.) as usize;
    let a = [0., 0.24, 0.91, 1., 0.61, 0.18, -0.097, -0.032, 0.];
    a[k] + (a[k + 1] - a[k]) * (u - k as f32)
}
pub const FLAMES: [&str; 10] = [
    "BLOOM", "FORK", "CROWN", "EMBER", "SNAP", "FAN", "HALO", "WRAITH", "RIFT", "BY GUN",
];
pub fn firing(p: &mut Pen, id: usize, load: f32, mods: u16, flash: f32, kind: u8) {
    // The top plane rolls toward the viewer with the wrist. The far
    // edge is hatched and the lit rim sweeps toward the front on recovery.
    let (x, y) = SOCKET[id];
    let roll = impulse(flash);
    let depth = 1.5 + roll * 1.8 + (load * PI).sin().abs() * 2.;
    let back = if matches!(id, 0 | 4) { -6. } else { -10. };
    let top = y - 2.7;
    p.poly(
        &[
            (back, top),
            (back + depth, top - depth),
            (x + depth, top - depth),
            (x, top + 1.),
        ],
        0xff686870,
        1.1,
        K,
    );
    for j in 0..5 {
        let k = back + 2. + j as f32 * 3.;
        p.l(k, top, k + depth, top - depth, 0.93, K);
    }
    gun(p, id, load, mods);
    let glint = x * (0.36 + 0.42 * roll);
    p.l(glint, top - 0.29, glint + 5., top - 0.62, 1.16, W);
    p.oval(x, y, 1.76 + roll * 1.2, 3.03, 0xff636365, 0.96, K);
    p.oval(x + 0.18, y, 0.94 + roll * 0.76, 1.95, K, 0., 0);
    let kind = if kind == 9 {
        [5, 2, 3, 8, 7, 4, 1, 1, 6, 8, 2, 3, 7][id]
    } else {
        kind
    };
    crate::pulse::jet(&mut p.at(x, y, 1.), id, (1. - flash) / 6.9);
    let w = [
        1.04, 1.27, 0.9, 1.21, 1.13, 0.85, 0.98, 1.12, 1.27, 1.05, 0.96, 0.91, 1.11,
    ][id];
    if flash > 0.1 {
        flame(
            &mut p.at(x, y, w * if kind < 5 { 1.36 } else { 1. }),
            kind,
            (1. - flash) / 6.9,
        )
    }
}
// Draw each shape in barrel space. A two-frame filament leaves the lip.
// The rest of the exposure blooms, tears and curls in place.
pub fn flame(p: &mut Pen, kind: u8, t: f32) {
    if kind >= 5 {
        flourish(p, kind, t);
        return;
    }
    let i = kind as usize;
    let life = [0.079, 0.068, 0.073, 0.082, 0.049][i];
    if t < 0. || t >= life {
        return;
    }
    let u = t / life;
    let fire = 0xffffffff;
    let core = (1. - u * u).max(0.);
    let k = if u < 0.22 {
        0.78 + u
    } else {
        1. - (u - 0.22) * 0.96
    };
    let stretch = 1. + 0.18 * (u * 5.).sin();
    crate::action::glow(p, 8., 0., [44., 39., 58., 36., 29.][i] * k, 0.65 * core);
    if t < 0.034 {
        let span = [65., 76., 53., 46., 83.][i] * (1. - (t / 0.034).powi(2));
        let mut h = p.pose(0., 0., span / 70., 1., 0.);
        h.solid("0 -0.82 27 -1.2 70 0 36 0.65 0 0.97 Z", fire)
    }
    let mut q = p.pose(0., 0., k * stretch, k * (1. + 0.19 * (u * 7.).sin()), 0.);
    match i {
        0 => {
            q.solid("0 -2 Q 6 -2 9 -7 8 -13 16 -7 Q 20 -7 27 -12 24 -5 Q 31 -2 36 0 25 3 29 8 Q 18 5 17 7 11 14 10 8 Q 7 4 0 2 Z",fire);
            q.solid("3 -4 1 -10 6 -6 Z M 21 8 26 14 21 12 Z", fire);
        }
        1 => {
            q.solid("0 -1.65 Q 10 -4 12 -11 16 -6 Q 21 -11 33 -13 Q 23 -7 19 -2 12 0 Q 22 1 28 6 39 12 Q 22 9 13 6 11 10 6 4 0 1.6 Z",fire);
            q.stroke("22 -2 Q 28 -1 35 -5 M 7 6 9 13", 1.32, fire);
        }
        2 => {
            q.solid("0 -2 7 -5 3 -14 12 -9 16 -21 19 -9 32 -16 24 -5 40 -3 30 1 38 8 21 5 27 17 15 9 12 20 10 8 1 13 6 4 0 2 Z",fire);
            q.solid("4 -19 8 -16 8 -12 Z M 27 9 36 16 30 14 Z", fire);
        }
        3 => {
            q.solid(
                "0 -1.6 Q 10 -5 8 -9 Q 14 -5 16 -6 Q 25 -4 22 0 Q 24 7 15 6 10 10 Q 10 4 0 2 Z",
                fire,
            );
            for n in 0..10 {
                let a = (rnd(115 + n) - 0.5) * 1.5;
                let dist = 18. + rnd(n + 21) * 14. + u * 25.;
                let mut d = q.pose(dist * a.cos(), dist * a.sin(), 1., 1., a);
                d.solid("-5 0 1 -1.4 3 0 0 1 Z", fire);
            }
        }
        _ => {
            q.solid(
                "0 -1.8 6 -3 3 -14 11 -4 25 -8 17 -1 32 1 14 3 11 11 8 4 0 1.8 Z",
                fire,
            );
        }
    }
    if u > 0.42 && i != 4 {
        let mut d = p.pose(7. + 14. * u, -4. - 9. * u, core, core, -0.45);
        d.stroke("0 0 Q 3 -6 9 -3 Q 14 0 17 -5", 1.35, 0xffeeedf1)
    }
}

// Four distinct sets of marks. The base is pinned even when the blast lifts.
fn flourish(p: &mut Pen, kind: u8, t: f32) {
    let life = match kind {
        5 => 0.108,
        6 => 0.126,
        7 => 0.129,
        _ => 0.097,
    };
    if t < 0. || t >= life {
        return;
    }
    let u = t / life;
    let snap = (1. - (u * 2.7).min(1.)).powi(2);
    let flare = (0.87 + 0.21 * (u * 6.).sin()) * (1. - crate::graphite::smooth(0.42, 1., u));
    let w = 0xffffffff;
    let a = 0xff111116;
    crate::action::glow(p, 15., 0., (88. + 26. * u) * flare, 0.79 * (1. - u * u));
    if snap > 0.01 {
        p.solid("0 -2 23 -2 73 0 12 1 Z", w)
    }
    let mut q = p.at(0., 0., flare.max(0.016));
    match kind {
        5 => {
            // A broad white palm opening into torn brush tips.
            q.solid("0 -3 Q 14 -6 8 -30 21 -16 21 -41 34 -17 59 -34 42 -10 72 -7 53 2 65 17 37 11 42 32 22 17 13 29 9 10 0 3 Z",w);
            for j in 0..9 {
                let angle = (j as f32 - 4.) * (0.234 + 0.12 * u);
                let r = 23. + rnd(j + 67) * 24. + u * 54.;
                let mut k = q.pose(r * angle.cos(), r * angle.sin(), 1., 1., angle);
                k.solid("-6 0 2 -2 16 -1 5 2 Z", w);
            }
            q.stroke(
                "25 -19 20 -8 M 34 7 47 11 M 35 -9 48 -21 M 18 12 24 19",
                1.47,
                0xffadadb4,
            );
        }
        6 => {
            // A rolling, hollow shock front. The outer half breaks away first.
            q.solid("0 -3 13 -5 21 -20 20 -6 52 0 22 5 23 17 14 6 0 3 Z", w);
            for j in 0..2 {
                let mut k = p.pose(18. + u * 39. - j as f32 * 13., 0., 0.52, 1., -0.053);
                let r = 13. + (1. - (1. - u).powi(3)) * 36. - j as f32 * 9.;
                crate::action::arc(
                    &mut k,
                    r,
                    -2.24 + u,
                    4.52 - 1.8 * u,
                    (9. - 4. * j as f32) * flare,
                    w,
                );
                crate::action::arc(&mut k, r + 6., -1.48 + u, 1.62, 2. * flare, w);
                crate::action::arc(&mut k, r, 2.84, 0.95, 3. * flare, w);
            }
        }
        7 => {
            // A broad smoke tongue. A white coil peels off the top.
            let mut k = q.pose(0., 0., 1., 1., -u * 0.51);
            k.solid("0 -3 C 19 0 8 -27 34 -24 Q 26 -20 23 -9 C 45 -9 35 -37 63 -37 Q 48 -26 57 -18 Q 71 -4 76 -19 Q 77 6 56 3 C 33 4 39 29 14 22 Q 26 15 19 11 Q 13 5 0 3 Z",w);
            k.stroke(
                "9 0 C 33 10 42 -10 49 -17 M 33 10 Q 37 4 50 1",
                2.3,
                0xffb4b4c0,
            );
            let mut s = p.pose(46. + 23. * u, -21. - 37. * u, flare, flare, -u * 3.);
            s.stroke("-17 5 C 2 20 16 -18 -3 -15 C -20 -15 -10 5 0 -4", 3.5, w);
            s.dot(17., -9., 3., w);
        }
        _ => {
            // A black ink print with a paper-white lightning fracture.
            q.solid("1 -2 14 -11 9 -33 25 -17 45 -47 38 -18 76 -27 51 -5 69 15 44 10 51 29 29 13 16 39 16 13 1 3 Z",a);
            q.solid(
                "-2 -3 19 -4 31 -22 28 -6 57 -14 40 -1 58 9 31 4 21 23 22 5 0 3 Z",
                w,
            );
            q.stroke("0 0 19 0 33 -10 30 -3 59 -9 M 20 4 32 15", 1.64, w);
            q.solid(
                "39 15 49 36 42 30 Z M 30 -29 36 -47 31 -40 Z M 59 -15 85 -25 64 -13 Z",
                a,
            );
        }
    }
}

// The same six talismans are drawn at two scales. Close up the etching
// follows the contours, in play only the silhouette and motif remain.
pub fn charm(p: &mut Pen, id: usize, t: f32, detail: bool) {
    let silver = if detail { 0xffd1d0c7 } else { W };
    let (body,line)=match id {
        7=>("-13 5 -9 -6 2 -5 6 -10 34 -10 34 -5 14 -4 34 -3 34 2 16 1 11 6 3 3 -3 13 -7 11 -4 2 Z","-10 1 -6 -4 3 -3 M 11 -8 32 -8 M 14 -1 31 0 M 1 3 -4 10"),
        8=>("-16 6 -16 -4 -6 -4 5 -10 17 -9 Q 29 -9 32 -15 35 -14 35 8 32 9 Q 22 0 13 4 2 4 -5 12 -8 8 -5 2 Z","-14 3 -12 -2 -4 -2 M 18 -7 Q 26 -6 31 -10 M 17 1 Q 26 0 31 5 M 32 -13 32 7"),
        9=>("-20 8 -20 -2 -11 -4 6 -6 10 -9 22 -8 24 -6 43 -5 48 -7 48 -1 24 -1 19 1 2 3 -2 9 -5 7 -4 2 Z","-18 5 -14 -1 7 -4 M 24 -4 46 -3 M 1 1 19 -1"),
        10=>("-12 -7 -4 -5 5 -8 23 -7 31 -11 31 1 13 1 6 5 1 4 -5 14 -12 10 -7 1 Z","-10 -5 -3 -2 M -7 9 -3 2 M 12 -5 29 -6 M 13 -2 28 -3"),
        11=>("-17 4 -15 -7 -6 -4 1 -9 13 -10 18 -7 34 -8 40 -6 40 -1 12 2 8 6 -1 3 -5 12 -8 11 -7 2 Z","-14 1 -12 -4 -6 -2 M 1 -6 12 -7 M 15 -4 38 -4 M 18 -2 31 -2"),
        _=>("-16 5 Q -13 -9 3 -5 Q 10 -15 22 -10 Q 29 -8 36 -15 Q 36 -5 27 -3 36 -1 Q 32 8 18 4 7 6 0 2 -7 12 -9 8 -5 1 Z","-14 2 Q -8 -5 0 -3 M 16 -7 Q 26 -4 33 -10 M 17 2 Q 26 4 33 0"),
    };
    p.path(
        body,
        K,
        if detail { 0.32 } else { 0.85 },
        if detail { silver } else { K },
    );
    p.stroke(line, if detail { 0.47 } else { 1.05 }, silver);
    let mut q = p.pose(8., -2. + t * 4., 1., 1., t * 1.6);
    match id {
        7 => {
            q.oval(0., 0., 6., 5., K, 0.85, silver);
            q.solid("-4 -1 Q 0 -5 4 1 Q -1 4 -4 -1 Z", silver);
            q.dot(0., 0., 1.28, K)
        }
        8 => {
            q.path("-4 1 -3 -3 Q 0 -9 4 -2 5 2 -5 2 Z", K, 0.98, silver);
            q.dot(0., 4., 1.32, silver)
        }
        9 => {
            q.stroke("-2 -3 3 -11 6 -12 9 -5 15 -2 M 5 -10 13 -5", 0.96, silver);
            q.stroke("3 3 Q 14 11 15 1", 1.38, if detail { silver } else { K })
        }
        10 => {
            q.star(-3., 0., 5.4, 4, 0.36, 0., silver, 0.);
            q.dot(-3., 0., 1., K);
            q.path("5 4 8 8 5 13 2 8 Z", K, 0.73, silver)
        }
        11 => {
            q.oval(2., 7., 7., 7., K, 0.73, silver);
            for j in 0..8 {
                let r = j as f32 * TAU / 8.;
                q.dot(2. + 4.6 * r.cos(), 7. + 4.6 * r.sin(), 0.86, silver)
            }
            q.ring(2., 7., 2., 0.8, silver)
        }
        _ => {
            q.oval(1., -1., 6., 7., K, 0.87, silver);
            q.stroke("-1 -5 Q -4 2 2 3 M 3 -4 4 -2", 1., silver);
            q.dot(0., 0., 1., silver)
        }
    }
    if detail {
        for j in 0..19 {
            let x = 12. + j as f32 * 0.67;
            let r = rnd(j * 73);
            p.l(x, -4., x + r * 1.32, -4. - r * 1.8, 0.117, silver)
        }
        for j in 0..9 {
            let x = -8. + j as f32 * 0.61;
            p.l(x, -1., x - 1.3, 0.28, 0.12, silver)
        }
        p.stroke("-5 4 Q 5 12 11 4", 0.39, silver);
    }
}
