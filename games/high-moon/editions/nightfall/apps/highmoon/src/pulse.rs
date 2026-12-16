//! Flight and contact cels. Sample the path in simulation time, including
//! homing turns. A ricochet starts a new stroke at the wall.
use crate::{action::glow, graphite::smooth, ink::*, range::*};
const MILK: u32 = 0xffffffff;
const BLACK: u32 = 0xff07070a;
#[derive(Clone, Debug)]
pub struct Track {
    points: [V; 13],
    len: usize,
}
impl Default for Track {
    fn default() -> Self {
        Self {
            points: [ZERO; 13],
            len: 0,
        }
    }
}
impl Track {
    pub fn push(&mut self, p: V) {
        self.points.rotate_right(1);
        self.points[0] = p;
        self.len = (self.len + 1).min(self.points.len());
    }
    pub fn clear(&mut self) {
        self.len = 0
    }
}
// Seven ink families, with the nib, stroke length and cadence set per drawing.
const NIB: [f32; 13] = [
    4.4, 2.2, 3.1, 4.1, 6.6, 2.7, 3.5, 3., 5.7, 3.8, 4.5, 2.6, 3.5,
];
pub fn flight(p: &mut Pen, f: &Fight) {
    let id = f.t.gun;
    for s in &f.shots {
        let dist = (s.p - s.origin).len();
        if dist < 1. {
            continue;
        }
        let w = NIB[id] * if s.crit { 1.27 } else { 1. };
        let count = s
            .track
            .len
            .min([10, 5, 7, 13, 9, 6, 9, 8, 8, 13, 7, 5, 12][id]);
        let tick = (f.time * 28.) as u32;
        let phase = 0.53 * tick as f32 + 0.02 * s.origin.1;
        let mut last = s.p;
        for j in 0..count {
            let t = (j + 1) as f32 / count as f32;
            let a = 1. - t * 0.96;
            let b = s.track.points[j];
            let n = (last - b).unit().normal();
            let wob = (t * 11. - phase).sin()
                * t
                * match id {
                    4 | 12 => 5.,
                    7 | 10 => 2.1,
                    _ => 0.9,
                };
            let pt = b + n * wob;
            let line = |p: &mut Pen, offset: f32, w: f32, c: u32| {
                let v = last + n * offset;
                let z = pt + n * offset;
                p.l(v.0, v.1, z.0, z.1, w, c)
            };
            // Broken graphite on the lower edge keeps the white stroke readable on pale ground.
            if j % 4 != 3 {
                line(p, 0.6 + w * a * 0.39, w * a * 0.65 + 0.62, BLACK)
            }
            let ring = (j as u32 + tick) % 4;
            if !matches!(id, 2 | 5 | 11) || ring != 2 {
                line(p, 0., (a * w * 1.09).max(0.76), MILK)
            }
            match id {
                0 | 3 | 9 => {
                    if (j + 1) % 5 != 0 {
                        line(p, -3.2 - t * 2., 1.44 * a + 0.5, MILK)
                    }
                }
                1 | 6 | 7 => {
                    if ring == 0 {
                        line(p, 4.3, 1.25, MILK)
                    }
                }
                4 | 8 => {
                    if ring == 0 {
                        p.oval(pt.0, pt.1, w * a * 1.6, w * a * 1.6, 0, 1.2, MILK)
                    }
                }
                10 => {
                    if ring == 2 {
                        p.star(pt.0, pt.1, 4. * a, 4, 0.31, t, MILK, 0.)
                    }
                }
                12 => line(p, (t * 8. - phase).cos() * 6., 2.4 * a + 0.4, MILK),
                _ => (),
            }
            last = pt;
        }
        let mut q = p.pose(s.p.0, s.p.1, w / 4., w / 4., s.v.angle());
        glow(&mut q, 0., 0., if s.crit { 50. } else { 31. }, 0.63);
        match id {
            4 | 8 | 12 => {
                q.path("-18 0 Q -2 -12 5 -4 Q 13 5 1 6 -18 0 Z", MILK, 1.5, K);
                if id == 8 {
                    q.ring(0., 0., 10. + (phase * 1.4).sin() * 3., 1.7, K)
                } else {
                    q.dot(2., 0., 2.7, K)
                }
            }
            3 | 9 => q.path("-34 0 -8 -4 10 0 -8 4 Z", MILK, 1.35, K),
            7 | 10 => {
                let mut r = q.pose(0., 0., 1., 1., phase);
                r.path("-10 0 0 -6 10 0 0 6 Z", MILK, 1.4, K);
                r.dot(0., 0., 2.6, K)
            }
            _ => {
                q.solid("-21 -2 -5 -5 Q 5 -6 6 0 Q 5 6 -5 5 -21 2 Z", BLACK);
                q.solid("-19 0 -4 -3 Q 7 -1 1 2 -19 0 Z", MILK);
            }
        }
        if s.crit {
            q.star(-3., 0., 10., 4, 0.18, phase, MILK, 0.)
        }
    }
}
// Let an arriving stroke catch up with its leading point for a few frames.
pub fn wick(p: &mut Pen, z: &Fx, u: f32, id: usize, crit: bool) {
    let l = z.d.len().min(112.) * (1. - smooth(0., 0.81, u));
    if l < 1. {
        return;
    }
    let mut q = p.pose(0., 0., 1., 1., z.d.angle());
    let w = NIB[id] * (1. - u) * if crit { 0.91 } else { 0.61 };
    q.poly(
        &[(-l, 0.), (-9f32.min(l), -w), (0., 0.), (-17f32.min(l), w)],
        MILK,
        0.,
        0,
    )
}
// The bright part of the jet is caught between the lip and first frames
// of travel. Dry strokes curl apart before the hand finishes its return.
pub fn jet(p: &mut Pen, id: usize, t: f32) {
    if !(0.0..0.088).contains(&t) {
        return;
    }
    let u = t / 0.088;
    let frame = (u * 7.).min(6.99) as usize;
    let len = [
        61., 39., 57., 90., 40., 56., 66., 54., 45., 94., 48., 43., 59.,
    ][id]
        * [0.51, 0.9, 1., 0.85, 0.64, 0.42, 0.23][frame];
    let w = [4.6, 9., 3.9, 3., 7., 3.6, 5., 5.3, 8., 2.6, 6., 3., 7.][id] * (1. - u).sqrt();
    let mut q = p.pose(0., 0., len / 64., w / 5., 0.);
    q.cel = 1 + (frame % 3) as u8;
    q.solid(
        "0 -1 13 -6 20 -3 46 -4 34 -2 65 -1 43 1 51 3 23 2 17 5 0 1 Z",
        MILK,
    );
    for j in 0..if matches!(id, 1 | 7 | 8 | 12) { 4 } else { 2 } {
        let sign = if j % 2 == 0 { -1. } else { 1. };
        let start = (j * 3) as f32 + t * 57.;
        let end = len * (0.65 + 0.46 * rnd(frame as u32 + j * 43));
        let curl = (3. + w * (1. + j as f32 * 0.26)) * sign;
        p.quad(
            (start, 0.),
            (0.36 * end, curl * (1.1 + u)),
            (end, curl * (0.3 + u)),
            1.68 * (1. - u) + 0.4,
            MILK,
        );
    }
}
pub const MARKERS: [&str; 4] = ["INK", "RIPPLE", "TEAR", "FANG"];
// A white contact on the animal, then carbon breaking out the far side.
// Artist settings alter only this shape. Body response is selected separately.
pub fn contact(q: &mut Pen, z: &Fx, marker: u8, crit: bool) {
    let u = (z.time / 0.2).min(1.);
    if u >= 1. {
        return;
    }
    let m = if crit { 1.49 } else { 1.12 };
    let mut p = q.pose(0., 0., m, m, z.d.angle());
    let a = 1. - u;
    let r = 10. + 42. * (1. - a * a);
    glow(&mut p, 0., 0., 42. + r, 0.65 * a * a);
    match marker {
        1 => {
            for j in 0..2 {
                let radius = r * (1. + j as f32 * 0.45);
                for i in 0..3 {
                    let mut arc = p.pose(0., 0., 1., 0.83, i as f32 * 2.094 + u + j as f32);
                    crate::action::arc(
                        &mut arc,
                        radius,
                        0.1,
                        1.35,
                        4.6 * a,
                        if j == 1 { K } else { MILK },
                    )
                }
            }
        }
        2 => {
            for j in [-1., 1.] {
                let mut rip = p.pose(0., j * r * 0.48, a, a, j * 0.17);
                rip.solid("-39 0 -8 -2 9 -5 54 -3 16 0 21 2 -2 3 Z", BLACK);
                rip.stroke("-31 -3 9 -6 45 -4", 1.8, MILK)
            }
        }
        3 => {
            for i in 0..4 {
                let mut claw = p.pose(0., 0., 1., 1., 0.83 + 1.57 * i as f32);
                let mut tooth = claw.at(r, 0., a * 1.36);
                tooth.path("-15 0 7 -6 19 -5 5 -2 0 4 Z", BLACK, 1.4, MILK)
            }
        }
        _ => {
            // A dense wet nib with a white cutout survives the white body flash.
            let mut x = p.at(0., 0., a * (1. + 0.27 * (u * 5.).sin()));
            x.solid(
                "-16 3 -8 -3 -16 -12 -3 -9 3 -14 6 -8 27 -16 13 -2 24 6 7 8 1 16 -5 10 -19 11 Z",
                BLACK,
            );
            x.solid("-13 0 -4 -3 -1 -9 2 -3 16 -3 4 2 1 9 -3 3 Z", MILK);
            x.dot(-12., -16., 2.9, BLACK);
            x.dot(17., 12., 2.4, BLACK);
        }
    }
    if crit {
        p.star(0., 0., (a * a * 24.).max(0.1), 6, 0.39, 0.4 + u, MILK, 0.8)
    }
}
// Ballistic ink with a torn leading lip. A heavy strike is already open
// on the first held exposure. No second airborne burst at ground contact.
pub fn spray(p: &mut Pen, z: &Fx, kill: bool, big: bool) {
    let v = z.d.unit();
    let m = if kill {
        if big {
            1.43
        } else {
            1.13
        }
    } else if big {
        0.80
    } else {
        0.70
    };
    let seed = z.salt & 0xffff;
    // Keep a few wider flecks on the lit silhouette throughout its flash.
    // They run outwards and disappear into the main fan as it breaks apart.
    if !kill && z.time < 0.196 {
        let u = z.time / 0.196;
        for j in 0..7 {
            let a = v.angle() + (rnd(seed + j * 137) - 0.5) * 5.9;
            let tip = V::dir(a) * (12. + (14. + 30. * rnd(seed + j * 133)) * (u * 1.7 - u * u * 0.73));
            let w = (1.8 + 3.1 * rnd(seed + j + 50)) * (1. - smooth(0.31, 1., u));
            if w > 0.32 {
                p.dot(tip.0, tip.1, w, BLACK)
            }
        }
    }
    let count = if kill {
        if big {
            91
        } else {
            68
        }
    } else {
        19
    };
    let age = z.time;
    for i in 0..count {
        let n = seed + i * 71;
        let u = ((age + 0.029) / (m * (0.25 + 0.34 * rnd(n + 5)))).min(1.);
        if u >= 1. {
            continue;
        }
        let spread = if i % 3 == 0 {
            6.28
        } else if kill {
            2.83
        } else {
            1.87
        };
        let ray = V::dir(v.angle() + (rnd(n + 2) - 0.5) * spread);
        let speed = rnd(n + 11);
        let length = m * (40. + speed * speed * 134.);
        let t = |u: f32| {
            ray * (length * (0.073 + u * (1.85 - 0.92 * u)))
                + V(
                    0.,
                    m * u * (u * (92. + rnd(n) * 86.) - 94. - rnd(n + 3) * 98.),
                )
        };
        let tip = t(u);
        let tail = t((u - (0.062 + 0.105 * (1. - u))).max(0.));
        let radius = (1.36 + rnd(n + 9).powi(3) * 6.2) * m * (1. - smooth(0.53, 1., u));
        if radius < 0.34 {
            continue;
        }
        let normal = (tip - tail).unit().normal() * radius;
        let left = tip + normal;
        let right = tip - normal;
        let color = if i % 9 == 1 { 0xff29292c } else { BLACK };
        p.poly(
            &[(tail.0, tail.1), (left.0, left.1), (right.0, right.1)],
            color,
            0.,
            0,
        );
        p.dot(tip.0, tip.1, radius, color)
    }
}
