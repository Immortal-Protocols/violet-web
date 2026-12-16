//! The last live joint positions are the first exposure of the fall.
//! Separate contact times for the hip, chest, jaw and each extremity let
//! weight transfer from one support to the next without squashing a drawing.
use crate::{
    graphite::*,
    ink::{rnd, Pen},
    range::*,
    rig::*,
    stride::{foot_origin, Trace},
};
use std::f32::consts::{PI, TAU};
#[derive(Clone, Copy)]
pub struct Fall {
    pub man: Option<(u8, V, crate::boots::Walk, f32)>,
    pub claimed: bool,
    pub critical: bool,
    pub at: V,
    pub scale: f32,
    pub initial: Body,
    pub push: P,
    pub age: f32,
    pub ground: usize,
}
pub fn bump(t: f32, a: f32, c: f32, b: f32) -> f32 {
    smooth(a, c, t) * (1. - smooth(c, b, t))
}
fn land(t: f32, begin: f32, end: f32) -> f32 {
    let u = ((t - begin) / (end - begin)).clamp(0., 1.);
    u * u * u * (10. + u * (-15. + 6. * u)) * 0.56 + u * u * (3. - 2. * u) * 0.44
}
fn impact(t: f32, d: f32) -> f32 {
    let k = (t - d).max(0.);
    (k * 21.).sin().powi(2) * (-k * 12.).exp()
}
impl Fall {
    pub fn start(e: &Enemy, push: V, clock: f32, ground: usize) -> Self {
        let mut b = live(e, clock);
        b.hit = 0.;
        b.eyes = 1.;
        let mut f = Self::new(foot_origin(e), e.scale(), b, push, ground);
        if e.outlaw != 0 {
            f.man = Some((e.outlaw, e.dir, e.soles, e.step));
        }
        f
    }
    pub fn new(at: V, scale: f32, b: Body, push: V, ground: usize) -> Self {
        let mut v = P::ground(push).unit();
        if v.length() < 0.2 {
            v = b.f * (-1.)
        }
        // Keep a slight roll across the camera even on perfectly vertical hits.
        if v.0.abs() < 0.4 {
            v = (v + P(if b.id % 2 == 0 { -0.51 } else { 0.51 }, 0., 0.)).unit()
        }
        Self {
            initial: b,
            at,
            scale,
            age: 0.,
            man: None,
            claimed: false,
            critical: false,
            push: v,
            ground,
        }
    }
    pub fn duration(&self) -> f32 {
        [1., 0.91, 0.78, 0.88, 1.13, 1., 0.93, 1.46, 1.37, 1.52][self.initial.k] * 0.84
    }
    pub fn large(&self) -> bool {
        self.scale >= 1.78 || self.initial.k >= 7 || self.initial.breed == Breed::Matron
    }
    pub fn contact(&self) -> f32 {
        if self.man.is_some() {
            return 0.64;
        }
        self.duration() * [0.57, 0.54, 0.5, 0.66, 0.8, 0.58, 0.58, 0.78, 0.48, 0.66][self.initial.k]
    }
    pub fn life(&self) -> f32 {
        self.duration() + 0.99
    }
    pub fn fade(&self) -> f32 {
        smooth(self.life() - 0.67, self.life(), self.age)
    }
    pub fn sample(&self, time: f32) -> Body {
        let t = (time / self.duration()).max(0.);
        let mut b = self.initial;
        let k = b.k;
        let push = self.push;
        let d = if b.id % 2 == 0 { -1. } else { 1. };
        let sideway = P(-push.1 * d, push.0 * d, 0.);
        let rest = |x: f32, y: f32, h: f32| push * x + sideway * y + Z * h;
        let kick = bump(t, 0., 0.16, 0.51);
        let release = smooth(0.03, 0.25, t);
        let mut hip = b.hip + push * (kick * 6.);
        let mut shoulder = b.chest + push * (kick * 17.) + Z * (kick * 3.);
        let mut head = b.head + push * (kick * 21.) + Z * (kick * 10.);
        let (hp, sp, h, elapse) = match k {
            // Raker loses its knees first. A late sideways neck whip
            // drags the long fingers through the dust.
            1 => (
                rest(12., 2., 8.),
                rest(45., 9., 11.),
                rest(65., 14., 6.),
                [0.44, 0.68, 0.77],
            ),
            // Hound tumbles over a planted wrist, back feet airborne.
            2 => {
                hip = hip + rest(16., -8., 34.) * bump(t, 0.07, 0.31, 0.66);
                head = head - Z * (bump(t, 0.09, 0.36, 0.49) * 20.);
                (
                    rest(52., -4., 9.),
                    rest(18., -4., 15.),
                    rest(6., -18., 7.),
                    [0.69, 0.5, 0.41],
                )
            }
            // The hook turns inside out. Opposing arms cross above the head.
            3 => {
                let spin = smooth(0.07, 0.76, t) * PI * d;
                b.f = P(
                    b.f.0 * spin.cos() - b.f.1 * spin.sin(),
                    b.f.1 * spin.cos() + b.f.0 * spin.sin(),
                    0.,
                );
                b.s = P(b.f.1, -b.f.0, 0.);
                shoulder = shoulder + sideway * (24. * bump(t, 0.1, 0.33, 0.65));
                (
                    rest(26., -4., 9.),
                    rest(21., 32., 12.),
                    rest(20., 52., 6.),
                    [0.59, 0.66, 0.74],
                )
            }
            // The ossuary folds its cage before its front ranks collapse.
            4 => {
                let hold = smooth(0.12, 0.37, t);
                shoulder = shoulder.mix(rest(9., 0., 49.), hold);
                head = head.mix(rest(4., -6., 42.), hold);
                (
                    rest(6., -6., 14.),
                    rest(-19., 6., 21.),
                    rest(-39., 12., 8.),
                    [0.51, 0.8, 0.86],
                )
            }
            // The low face strikes first, then the arch buckles in two.
            5 => {
                hip = hip + sideway * (17. * bump(t, 0.21, 0.53, 0.78));
                (
                    rest(29., 5., 12.),
                    rest(10., 3., 11.),
                    rest(-16., 0., 5.),
                    [0.78, 0.58, 0.34],
                )
            }
            // Carrion cartwheels on the near wing. Eclipse folds its
            // three pairs around the core like a closing iris.
            6 => {
                let climb = bump(t, 0., 0.21, 0.68);
                hip = hip + rest(17., -16., 15.) * climb;
                shoulder = shoulder + rest(20., 0., 19.) * climb;
                (
                    rest(61., -12., 8.),
                    rest(39., -4., 11.),
                    rest(22., 6., 6.),
                    [0.64, 0.58, 0.67],
                )
            }
            // Undertaker stays on one knee until the coat settles.
            7 => {
                shoulder = shoulder.mix(rest(9., 0., 65.), smooth(0.14, 0.36, t));
                head = head.mix(rest(-1., -4., 75.), smooth(0.17, 0.41, t));
                (
                    rest(18., 0., 9.),
                    rest(12., -37., 12.),
                    rest(15., -57., 8.),
                    [0.55, 0.78, 0.86],
                )
            }
            8 => {
                hip = hip + Z * (23. * bump(t, 0.12, 0.34, 0.58));
                (
                    rest(37., -5., 24.),
                    rest(7., 4., 15.),
                    rest(-13., 12., 11.),
                    [0.64, 0.48, 0.43],
                )
            }
            _ => {
                let climb = bump(t, 0., 0.23, 0.66);
                hip = hip + Z * (30. * climb);
                shoulder = shoulder + Z * (35. * climb);
                head = head + Z * (38. * climb);
                (
                    rest(28., 8., 10.),
                    rest(13., 8., 15.),
                    rest(5., -8., 10.),
                    [0.69, 0.66, 0.74],
                )
            }
        };
        let [a, c, j] = elapse;
        let fall = |t0: f32, end: f32| land(t, t0, end);
        b.hip = hip.mix(hp, fall(0.08, a)) + Z * (impact(t, a) * 9.);
        b.chest = shoulder.mix(sp, fall(if k == 7 || k == 4 { 0.46 } else { 0.16 }, c))
            + Z * (impact(t, c) * if k == 4 { 4. } else { 9. });
        b.head =
            head.mix(h, fall(if k == 7 || k == 4 { 0.51 } else { 0.14 }, j)) + Z * (impact(t, j) * 14.);
        b.gaze = b.gaze.mix(sideway, 0.87 * smooth(0.29, j, t)).unit();
        b.hit = (1. - smooth(0., 0.41, t)).max(0.);
        b.eyes = 1. - smooth(0.13, j - 0.06, t);
        b.open += kick * 0.96;

        b.curl = smooth(0.49, 0.97, t);
        b.wind *= 1. - release;
        b.drive *= 1. - release;
        b.t += t.min(1.12);
        b.beat += smooth(0., 0.67, t) * 1.38;
        let count = crate::stride::contacts(k);
        for i in 0..count {
            let mut l = self.initial.limbs[i];
            let sign = side(i);
            let lag = (i % 2) as f32 * 0.084 + 0.034 * rnd(b.id * 63 + i as u32);
            let twitch = bump(t, 0.78 + lag, 0.88 + lag, 1. + lag);
            let target;
            let finish: f32;
            {
                let n = i / 2;
                let reach = [0., 1.15, 0.77, 1.07, 1., 1., 1.12, 1.33, 1.26, 1.2][k];
                // Keep the planted leg on its own side as the mass turns.
                let foot = P(l.tip.0, l.tip.1, 0.).unit();
                let radial = (foot * 0.87
                    + (sideway * sign + push * ((n as f32 - 1.31) * 0.92)).unit() * 0.34)
                    .unit();
                let orig = self
                    .initial
                    .hip
                    .mix(self.initial.chest, 0.26 + n as f32 * 0.235);
                let start = b.hip.mix(b.chest, 0.26 + n as f32 * 0.235);
                l.base = l.base + start - orig;
                finish = 0.61 + 0.068 * n as f32 + lag;
                let flex = bump(t, 0.12 + lag, 0.42 + 0.07 * n as f32, finish);
                l.wrist = l.wrist + radial * (flex * 14.) + Z * (flex * 20.);
                l.tip = l.tip + Z * (flex * [0., 32., 12., 39., 28., 18., 47., 20., 54., 62.][k]);
                // Eight hooked shins curl toward the abdomen in sequence.
                let kick = if k == 8 { twitch * 14. } else { twitch * 8. };
                let centre = hp.mix(sp, 0.65);
                target = Limb {
                    base: l.base,
                    elbow: centre + radial * (23. * reach) + Z * (7. - n as f32 * 2.),
                    wrist: centre + radial * (45. * reach) - Z * 6. + Z * kick,
                    tip: if k == 8 {
                        centre + radial * 32. + Z * (12. + kick * 1.2)
                    } else {
                        centre + radial * 68. - Z * 9. + Z * kick
                    },
                };
            }
            let start = (finish - 0.54).max(0.07);
            // The upper arm takes the weight before the loose fingers follow.
            let mut end = l.mix(target, land(t, start, finish));
            end.elbow = l
                .elbow
                .mix(target.elbow, smooth(start - 0.045, finish - 0.065, t))
                .floor(2.9);
            end.tip = (l.tip.mix(target.tip, land(t, start + 0.06, finish + 0.045))
                + Z * (impact(t, finish + 0.045) * 8.))
                .floor(0.45);
            end.wrist = (end.wrist + Z * (impact(t, finish) * 8.)).floor(1.);
            let sweep = bump(t, start, finish - 0.136, finish + 0.08);
            let drag = (l.tip - target.tip) * 0.19 * sweep;
            end.tip = end.tip + P(drag.0, drag.1, 0.);
            end.wrist = end.wrist + sideway * (sweep * sign * 9.);
            end.elbow = end.elbow + push * (sweep * 7.);
            b.limbs[i] = end;
        }
        // Continuous sideways roll and residual slide shared by the torso
        // and planted legs. This is momentum left over after ground contact.
        let slide = push * (14. * smooth(0., 0.55, t) + 8. * smooth(0.42, 1.04, t))
            + sideway * (6. * bump(t, 0.13, 0.62, 1.));
        b.hip = b.hip + slide;
        b.chest = b.chest + slide;
        b.head = b.head + slide;
        for l in &mut b.limbs[..count] {
            l.base = l.base + slide;
            l.elbow = l.elbow + slide;
            l.wrist = l.wrist + slide * smooth(0.09, 0.59, t);
            l.tip = l.tip + slide * smooth(0.25, 0.91, t);
        }
        b
    }
}

// A single calligraphic exposure between the two extremal joints. The broad
// stroke tears into hairs at its trailing end. No translated duplicate actor.
pub fn sweep(p: &mut Pen, from: P, to: P, width: f32, seed: u32) {
    let a = from.project(ZERO);
    let b = to.project(ZERO);
    let delta = b - a;
    let distance = delta.len();
    if distance < 7. {
        return;
    }
    let n = delta.normal().unit();
    let bend = (rnd(seed) * 2. - 1.) * 0.14 * distance;
    let draw = |p: &mut Pen, offset: f32, length: f32, w: f32, c: u32| {
        let point = |x: f32, y: f32| {
            let v = b - delta * x + n * (offset + y + bend * 4. * x * (1. - x));
            (v.0, v.1)
        };
        p.poly(
            &[
                point(0., -w),
                point(length * 0.36, -w * 0.73),
                point(length * 0.74, -w * 0.32),
                point(length, 0.),
                point(length * 0.74, w * 0.22),
                point(length * 0.36, w * 0.49),
                point(0., w),
            ],
            c,
            0.,
            0,
        );
    };
    let r = width * (distance / 22.).min(1.);
    draw(p, 0., 0.8, r * 0.84, 0xff171619);
    for j in 0..9 {
        let n = seed.wrapping_add(j * 37);
        draw(
            p,
            (2. * rnd(n) - 1.) * r * 1.4,
            0.42 + rnd(n + 1) * 0.78,
            0.18 + 0.57 * rnd(n + 2),
            if j % 3 == 1 { 0xff524e4c } else { 0xff151314 },
        );
    }
}
pub fn stepping(p: &mut Pen, t: &Trace, ground: usize) {
    let fade = 1. - smooth(0.33, 1.58, t.age);
    let mut q = p.pose(t.foot.0, t.foot.1, t.weight, t.weight, t.dir.angle());
    let paper = crate::land::PAPER[ground];
    let c = crate::land::tint(paper, (-76. * fade) as i32);
    for j in 0..4 {
        let r = t.seed + j * 11;
        let off = (j as f32 - 1.5) * 1.87;
        let x = (rnd(r) - 0.5) * 5.;
        q.l(
            x - 6. * fade,
            off,
            x + 9. * fade,
            off * 1.36,
            fade * 1.66,
            c,
        );
    }
    if t.age < 0.27 {
        let u = t.age / 0.27;
        for j in 0..6 {
            let n = t.seed + j * 99;
            let v = V::dir(rnd(n) * TAU) * (u * (11. + rnd(n + 3) * 19.));
            let y = v.1 - t.dir.0 * 11. * (u * PI).sin();
            q.l(
                v.0,
                y,
                v.0 + 4. * (1. - u),
                y - 1.,
                1.93 * (1. - u),
                0xff5a5652,
            );
        }
    }
}
pub fn grounded(p: &mut Pen, b: &Body, ground: usize, fade: f32) {
    let col = crate::land::tint(crate::land::PAPER[ground], -121);
    for (i, l) in b.limbs[..crate::stride::contacts(b.k)].iter().enumerate() {
        let v = l.tip;
        let weight = (1. - smooth(2., 10., v.2)) * (1. - fade);
        if weight < 0.036 {
            continue;
        }
        let pos = v.flat();
        let mut r = p.pose(pos.0, pos.1, weight, weight, -0.31);
        let length = if b.k == 4 { 10. } else { 6. };
        for j in 0..8 {
            let n = b.id * 137 + i as u32 * 28 + j;
            let y = rnd(n) * 5. - 2.5;
            let x = rnd(n + 15) * length;
            r.l(
                -x - 1.,
                y,
                x + 5.,
                y - 0.3,
                0.8,
                if j % 4 == 0 { 0xff211f21 } else { col },
            );
        }
    }
}
impl Fall {
    pub fn paint(&self, p: &mut Pen, style: u8, lean: V) {
        let a = self.age;
        let b = &self.initial;
        let mut q = p.at(self.at.0, self.at.1, self.scale);
        let dir = self.push.flat().unit();
        let big = self.large();
        let size = if big {
            1.38
        } else if self.critical {
            1.14
        } else {
            1.
        };
        let contact = self.contact();
        let burst = contact * 0.8;
        let duration = self.duration();
        let dust = smooth(duration * 0.84, duration + if big { 0.69 } else { 0.41 }, a);
        if (big || self.man.is_some()) && a > contact {
            let age = a - contact;
            let source = if self.man.is_some() {
                self.outlaw_land()
            } else {
                self.sample(contact).chest.flat()
            };
            let left = 1. - smooth(0.48, 1.23, age);
            // A second thrown skirt radiates along the ground on contact.
            for i in 0..if big { 75 } else { 34 } {
                let n = (b.id.wrapping_mul(15001) & 65535) + i * 97;
                let t = (age / (0.16 + 0.26 * rnd(n))).min(1.);
                let u = V::dir(6.283 * rnd(n + 6));
                let r = 0.5 + 4. * rnd(n + 11).powi(2);
                let dist = t * (2. - t) * (45. + rnd(n + 12) * 87.) * if big { 1. } else { 0.71 };
                let x = source.0 + u.0 * dist;
                let y = source.1 + u.1 * dist * 0.36 - 4. * t * (1. - t) * rnd(n + 13).powi(3) * 35.;
                if left > rnd(n + 28) * 0.6 {
                    q.oval(
                        x,
                        y,
                        r * left * (1.6 + 1.6 * t),
                        r * left * 0.68,
                        0xff141415,
                        0.,
                        0,
                    );
                    if i % 2 == 0 && t < 0.91 {
                        q.l(x, y, x - 21. * u.0 * (1. - t), y + 5. * t, 1.45, 0xff141415)
                    }
                }
            }
        }
        if let Some((role, aim, feet, run)) = self.man {
            let fade = smooth(0.99, 1.58, a);
            if fade < 1. {
                crate::boots::tumble(p, self.at, dir, aim, a, feet, run, role, fade);
            }
            return;
        }
        if dust < 1. {
            let live = self.sample(a);
            let m = skin(&live, lean);
            m.shadow(&mut q, b.id, dust);
            crate::action::exposure(
                &mut q,
                &live,
                &m,
                style,
                if self.critical { 0.176 - a } else { 0.081 - a },
                self.critical,
                dust,
                dir,
            );
        }
        if a < burst * 0.49 {
            return;
        }
        let left = 1. - self.fade();
        let body = self.sample(burst);
        let b = &body;
        let count = crate::stride::contacts(b.k);
        // Moving origins retain the shape of the animal for the first
        // two frames. A sheet tears away, then breaks up into droplets.
        for i in 0..if big { 124 } else { 68 } {
            let n = (b.id.wrapping_mul(24713) & 0xffffff) + i * 63;
            let source = match i % 8 {
                0 => b.head,
                1 => b.hip,
                2 => b.limbs[i as usize % count].elbow,
                3 => b.limbs[(i as usize + 2) % count].wrist,
                _ => b.chest.mix(b.hip, rnd(n + 11)),
            };
            let v = source.project(lean);
            let start = burst + 0.11 * rnd(n + 6);
            if a < start {
                continue;
            }
            let speed = rnd(n + 2);
            let loft = rnd(n + 7);
            let t = ((a - start) / (0.228 + loft * 0.32 + 0.085 * speed)).min(1.);
            let spoke = V::dir(dir.angle() + (rnd(n + 3) - 0.5) * if i % 4 == 1 { 6.2 } else { 2.18 });
            let d = (11. + speed * speed * 156.) * size;
            let end = source.flat() * 0.81 + spoke * d;
            let r = smooth(0., 0.068, t) * (0.91 + (1. - speed) * rnd(n + 33).powi(3) * 5.6) * size;
            let c = if i % 9 == 0 { 0xff343438 } else { 0xff0a0a0d };
            let c = if t >= 1. {
                crate::land::tint(
                    crate::land::PAPER[self.ground],
                    -((162. - (i % 31) as f32) * left.sqrt()) as i32,
                )
            } else {
                c
            };
            if t < 1. {
                let flight = |u: f32| {
                    v + (end - v) * (u * (1.84 - 0.84 * u))
                        + V(0., -4. * u * (1. - u) * (loft * 72. + 10.) * size)
                };
                let here = flight(t);
                let trail = here - flight((t - 0.095).max(0.));
                let mut m = q.pose(here.0, here.1, 1., 1., trail.angle());
                let w = r * (1.15 - 0.48 * t);
                let mut g = m.pose(
                    0.,
                    0.,
                    w + trail.len().min(18.) * 0.56 * (1. - t * 0.74),
                    w,
                    0.,
                );
                g.solid(
                    "-1.5 0 Q -0.38 -0.38 -0.25 -0.91 Q 0.22 -1.26 0.32 -0.14 Q 0.38 1.21 -0.17 0.89 Z",
                    c,
                );
                if t < 0.44 && i % 3 == 0 {
                    m.dot(-trail.len() * 1.8, 1.4, w * 0.38, c)
                }
            } else {
                let k = (left * 1.48 - rnd(n + 19) * 0.49).clamp(0., 1.);
                if k < 0.065 {
                    continue;
                }
                let w = r * k * (1. + 0.42 * (-(a - start) * 5.).exp());
                q.oval(end.0, end.1, 1.89 * w, w * 0.43, c, 0., 0);
                if i % 3 == 1 {
                    q.l(
                        end.0 - 2.,
                        end.1 + 1.,
                        end.0 + w * 1.81,
                        end.1 - w * 0.31,
                        1.7 * k,
                        c,
                    )
                }
            }
        }
    }
}

// A thin second impression remains on the field after the body has
// dispersed. Its footprint follows the impulse and the landing position.
pub const DRY: f32 = 10.8;
#[derive(Clone, Copy)]
pub struct Stain {
    pub at: V,
    pub age: f32,
    seed: u32,
    dir: V,
    size: f32,
}
impl Fall {
    fn outlaw_land(&self) -> V {
        let d = self.push.flat().unit();
        (d + V(d.0.signum() * 0.86, 0.)).unit() * 36.
    }
    pub fn pool(&self) -> Stain {
        let b = self.sample(self.contact());
        Stain {
            at: self.at
                + (if self.man.is_some() {
                    self.outlaw_land()
                } else {
                    b.chest.mix(b.hip, 0.46).flat()
                }) * self.scale,
            age: 0.,
            seed: b.id * 41,
            dir: self.push.flat().unit(),
            size: self.scale * if self.large() { 1.16 } else { 0.96 },
        }
    }
}
impl Stain {
    pub fn paint(&self, p: &mut Pen) {
        let a = self.age;
        let opacity = (1. - smooth(1.1, DRY, a)) * smooth(0., 0.3, a);
        if opacity < 0.004 {
            return;
        }
        let spread = 0.33 + 0.57 * smooth(0., 0.81, a) + 0.31 * smooth(0.56, 5.2, a);
        let slope = V(self.dir.0, self.dir.1 * 0.46);
        let (cx, cy) = p.pt(self.at.0, self.at.1);
        let z = self.size * p.z;
        for i in 0..40 {
            let n = self.seed + i * 79;
            let along = rnd(n + 4) * 2. - 0.68;
            let centre =
                (slope * (along * 51.) + V::dir(TAU * rnd(n + 3)) * rnd(n + 8).powi(2) * 53.) * spread;
            let x = cx + centre.0 * z;
            let y = cy + centre.1 * z * 0.65;
            let r =
                z * (if i < 4 {
                    17.
                } else {
                    2.1 + 14. * rnd(n + 5).powi(3)
                }) * spread;
            let h = r * (0.24 + rnd(n + 6) * 0.38);
            let w = r * 1.38;
            let seed = (self.seed + i * 67).wrapping_mul(3557);
            let wet = opacity * (0.48 + 0.34 * rnd(n + 7));
            for j in ((y - h - 1.) as i32).max(0)..((y + h + 2.) as i32).min(p.c.h as i32) {
                let d = ((j as f32 - y) / h).powi(2);
                let row = (j as f32 - cy).round() as i32;
                let key = crate::ink::noise((row as u32).wrapping_mul(1787) ^ seed);
                for k in ((x - w - 1.) as i32).max(0)..((x + w + 2.) as i32).min(p.c.w as i32) {
                    let d = d + ((k as f32 - x) / w).powi(2);
                    let salt = crate::ink::noise(key ^ (k as f32 - cx).round() as i32 as u32);
                    let m = wet * (1.13 - d * 0.96 - (salt & 255) as f32 * 0.0013).clamp(0., 1.);
                    if m <= 0. {
                        continue;
                    }
                    let px = &mut p.c.px[j as usize * p.c.w + k as usize];
                    let b = 256 - (m * 249.) as u32;
                    *px = 0xff000000
                        | (((*px & 0xff00ff) * b >> 8) & 0xff00ff)
                        | (((*px & 0xff00) * b >> 8) & 0xff00);
                }
            }
        }
    }
}
