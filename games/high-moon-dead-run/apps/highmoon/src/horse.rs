//! Bracken. World-space hoof strikes and an articulated ink drawing.
use crate::{graphite::smooth, ink::*, plant::BOOTS, range::*};
use std::f32::consts::{PI, TAU};
// Journal keys above the district and tunnel slots persist through ranch saves.
pub const LOST: (i32, i32, u8) = (0, 0, 201);
const ASH: u32 = 0xff2e2d30;
const EBONY: u32 = 0xff0d0c10;
const MOON: u32 = 0xffedecea;
const HIDE: u32 = 0xff48474b;
const GREY: u32 = 0xff95959a;
fn mix(a: V, b: V, t: f32) -> V {
    a + (b - a) * t
}
fn bump(t: f32, start: f32, peak: f32, end: f32) -> f32 {
    smooth(start, peak, t) * (1. - smooth(peak, end, t))
}

#[derive(Default, Clone, Copy, Debug)]
struct Hoof {
    ground: V,
    lift: f32,
    fold: f32,
    planted: bool,
}
#[derive(Clone, Copy, Debug)]
pub struct Horse {
    pub at: V,
    pub mounted: bool,
    pub high: f32,
    pub coming: bool,
    pub away: f32,
    pub energy: f32,
    pub bolt: f32,
    pub lost: f32,
    pub throw: f32,
    pub threat: f32,
    pub spin: f32,
    pub flee: V,
    pub grave: V,
    pub killer: u32,
    pub spent: bool,
    heading: f32,
    phase: f32,
    pace: f32,
    beat: f32,
    panic: f32,
    rest: f32,
    hooves: [Hoof; 4],
    side: f32,
    delay: f32,
}
impl Horse {
    pub fn new(at: V) -> Self {
        let mut h = Self {
            at,
            mounted: false,
            high: 0.,
            energy: 1.,
            bolt: 0.,
            lost: 0.,
            throw: 0.,
            threat: 0.,
            spin: 0.,
            flee: ZERO,
            grave: ZERO,
            killer: 0,
            spent: false,
            heading: 0.09,
            phase: 0.,
            pace: 0.,
            beat: 0.,
            panic: 0.,
            rest: 0.,
            hooves: Default::default(),
            away: 0.,
            side: 1.,
            coming: false,
            delay: 0.,
        };
        for i in 0..4 {
            h.hooves[i].ground = h.resting(i)
        }
        h
    }
    pub fn lean(&self) -> f32 {
        -self.side
            * (self.rear() * 0.19 - self.pace * (0.12 + self.bounce() * 0.008)
                + 0.17 * (PI * self.high).sin())
    }
    fn along(&self) -> V {
        V(self.heading.cos(), self.heading.sin() * 0.61)
    }
    fn across(&self) -> V {
        V(-self.heading.sin(), self.heading.cos() * 0.61)
    }
    fn offset(&self, x: f32, z: f32, h: f32) -> V {
        self.along() * x + self.across() * z - V(0., h)
    }
    fn resting(&self, i: usize) -> V {
        self.at
            + self.offset(
                [-50., -37., 38., 49.][i],
                if i % 2 == 0 { -16. } else { 16. },
                0.,
            )
    }
    pub fn aboard(&self) -> bool {
        self.mounted || self.high > 0.
    }
    pub fn visible(&self, f: &Fight) -> bool {
        !f.below
            && (!f.bag.opened.contains(&LOST) || self.lost > 0.)
            && self.at.on_screen(f.camera, 245.)
    }
    pub fn command(&self, f: &Fight) -> &'static str {
        if self.bolt > 0. {
            "BOLTED"
        } else if self.mounted {
            "DISMOUNT"
        } else if self.coming {
            "COMING"
        } else if (self.at - f.hero - BOOTS).len() > 258. {
            "CALL HORSE"
        } else {
            "MOUNT"
        }
    }
    pub fn rear(&self) -> f32 {
        let u = 1. - self.panic;
        bump(u, 0.08, 0.396, 0.86) - 0.11 * bump(u, 0., 0.09, 0.21) - 0.075 * bump(u, 0.78, 0.885, 1.)
    }
    pub fn startle(&mut self) -> bool {
        if self.rest > 0. {
            return false;
        }
        self.rest = 3.45;
        self.panic = 1.;
        true
    }
    pub fn rate(&self) -> f32 {
        let charge = if self.spent {
            0.
        } else {
            smooth(0., 0.28, self.energy)
        };
        let k = self.high;
        1. + k * ((0.83 + charge * 0.50) * (1. - self.rear().max(0.) * 0.83) - 1.)
    }
    pub fn gait(&self) -> f32 {
        self.phase * TAU
    }
    fn bounce(&self) -> f32 {
        let trot = (self.gait() * 2. - 1.).cos() * 4.;
        let big = (self.gait() - 0.38).sin() * 7. + (self.gait() * 2.).sin() * 1.9;
        self.pace * (trot + (big - trot) * self.beat)
    }
    fn seat(&self) -> V {
        self.offset(
            -3. - self.rear() * 13.,
            0.,
            106. + self.bounce() + self.rear() * 35.,
        )
    }
    pub fn handhold(&self, side: f32) -> Pt {
        let dir = self.along();
        (side * (dir.0 * 14. - self.lean() * 28.), 14. + dir.1 * 14.)
    }
    pub fn rider_offset(&self) -> V {
        (self.seat() + V(0., 39. * crate::boots::SIZE - 5.)) * smooth(0., 1., self.high)
            + V(-8. * self.side, -21.) * (self.high * PI).sin()
    }
    pub(crate) fn advance(&mut self, goal: V, d: f32, cues: &mut Vec<Cue>, audible: bool) {
        let delta = goal - self.at;
        let speed = (delta.len() / d).min(630.);
        let local = V(delta.0, delta.1 / 0.61);
        self.pace += ((speed / 228.).min(1.) - self.pace) * (d * 15.).min(1.);
        self.beat += (smooth(235., 450., speed) - self.beat) * (d * 8.).min(1.);
        if speed > 9. {
            let turn = (local.angle() - self.heading + PI).rem_euclid(TAU) - PI;
            let turn = if turn.abs() > 2.86 && self.spin.abs() > 0.26 {
                turn.abs().copysign(self.spin)
            } else {
                turn
            };
            self.spin += ((turn * 7.6).clamp(-5.65, 5.65) - self.spin) * (d * 15.).min(1.);
            self.heading += self.spin * d;
            if self.heading.cos().abs() > 0.12 {
                self.side = self.heading.cos().signum()
            }
        }
        if speed <= 9. {
            self.spin *= 1. - d * 14.;
        }
        let stride = 172. + 74. * self.beat;
        let step = (0.36 * local.len() + 0.64 * delta.len()).min(d * 660.) / stride;
        self.phase = (self.phase + step).fract();
        self.at = goal;
        for i in 0..4 {
            // Four independent beats become three as the diagonal pair comes together.
            let shift = [0., 0.5, 0.75, 0.25][i] + [0., -0.31, 0.44, 0.17][i] * self.beat;
            let u = (self.phase - shift).rem_euclid(1.);
            let stance = 0.51 - 0.17 * self.beat;
            let swing = ((u - stance) / (1. - stance)).clamp(0., 1.);
            let norm = self.resting(i);
            let toe = norm + self.along() * (self.pace * stance * stride * 0.5);
            let h = &mut self.hooves[i];
            let contact = u < stance;
            if contact && !h.planted && speed > 82. && audible {
                cues.push(Cue::Hoof(i as u8));
            }
            if !contact {
                let a = smooth(stance, 1., u - step);
                let b = smooth(stance, 1., u);
                h.ground = mix(
                    h.ground,
                    toe,
                    ((b - a) / (1. - a).max(0.00001)).clamp(0., 1.),
                );
            }
            if contact && !h.planted && self.pace > 0.36 {
                h.ground = toe
            }
            h.planted = contact;
            let stretch = (norm - h.ground).len();
            if stretch > 50. {
                h.ground = mix(norm, h.ground, 50. / stretch)
            }
            if speed < 42. {
                h.ground = mix(h.ground, norm, (d * 13.).min(1.))
            }
            h.fold = self.pace * bump(swing, 0., 0.33, 0.95);
            h.lift = self.pace
                * bump(swing, 0., if i < 2 { 0.47 } else { 0.36 }, 1.)
                * (19. + 18. * self.beat);
        }
    }
}
impl Fight {
    pub fn stable(&mut self) {
        let h = self.horse;
        self.horse = Horse::new(self.horse_spot(192.) + BOOTS);
        self.horse.energy = h.energy;
        self.horse.bolt = h.bolt;
        self.horse.spent = h.spent;
    }
    fn horse_spot(&self, d: f32) -> V {
        let mut best = self.hero;
        let mut error = f32::MAX;
        for angle in [3.04f32, 0.05, 2.47, 0.76, -0.91, 1.56, -2.5, 0.] {
            let goal = self.hero + V::dir(angle) * d;
            let at = self.terrain.slide(goal, 68.);
            let cost = (at - goal).len()
                + if self.terrain.trace(self.hero, at, 15.).is_some() {
                    500.
                } else {
                    0.
                };
            if cost < error {
                best = at;
                error = cost
            }
            if cost < 0.1 {
                break;
            }
        }
        best
    }
    pub fn horse_ready(&self) -> bool {
        !self.bag.opened.contains(&LOST)
            && !self.below
            && self.dead <= 0.
            && self.done <= 0.
            && self.caught.is_none()
    }
    pub fn saddle(&mut self) {
        if !self.horse_ready() || self.horse.bolt > 0. || self.horse.coming || self.horse.delay > 0. {
            return;
        }
        if self.horse.mounted {
            self.horse.mounted = false;
            self.horse.away = 1.37;
            self.horse.delay = 0.65;
            self.cues.push(Cue::Rustle);
        } else {
            let dist = (self.horse.at - self.hero - BOOTS).len();
            if dist > 940.
                || self
                    .terrain
                    .trace(self.horse.at - BOOTS, self.hero, 9.)
                    .is_some()
            {
                let h = self.horse;
                self.horse = Horse::new(self.horse_spot(685.) + BOOTS);
                self.horse.energy = h.energy;
                self.horse.spent = h.spent;
            }
            self.horse.away = 0.;
            self.horse.coming = true;
            self.cues.push(Cue::Nicker)
        }
    }
    pub fn unseat(&mut self, at: V, killer: u32, lost: bool) {
        let h = &mut self.horse;
        let dir = (h.at - at).unit();
        h.flee = if dir.len() < 0.4 { V(-1., 0.) } else { dir };
        h.mounted = false;
        h.high = 0.;
        h.coming = false;
        h.away = 0.;
        h.throw = 0.6;
        self.velocity = ZERO;
        self.push = h.flee * 660.;
        self.safe = self.safe.max(1.4);
        self.cool = self.cool.max(0.45);
        if lost {
            self.bag.opened.insert(LOST);
            h.lost = 2.55;
            h.grave = at;
            h.killer = killer;
            h.panic = 0.;
            self.cues.push(Cue::Snare);
        } else {
            h.bolt = 8.;
        }
        self.cues.push(Cue::Nicker);
    }
    pub(crate) fn mount_step(&mut self, d: f32) {
        if self.below {
            return;
        }
        self.horse.throw = (self.horse.throw - d).max(0.);
        if self.bag.opened.contains(&LOST) {
            let h = &mut self.horse;
            if h.lost > 0. {
                for cut in [2.17, 1.66, 1.13, 0.68] {
                    if h.lost > cut && h.lost - d <= cut {
                        self.cues.push(Cue::Gulp);
                        self.cues
                            .push(Cue::Rupture(false, (h.at - self.hero).bearing()));
                    }
                }
                h.lost = (h.lost - d).max(0.);
                let step = (h.grave - h.at) * (4. * d).min(1.);
                h.at = h.at + step;
                for shoe in &mut h.hooves {
                    shoe.ground = shoe.ground + step;
                }
            }
            return;
        }
        let target = self.hero + BOOTS;
        let mut nearest = (f32::MAX, ZERO, 0, 0);
        if (self.horse.at - target).len() < 670. {
            for e in &self.foes {
                if !e.active() || e.lurk > 0. || e.outlaw != 0 {
                    continue;
                }
                let v = e.p + BOOTS;
                let gap = (v - self.horse.at).len() - e.radius() * 0.5;
                if gap > 268. || self.terrain.trace(self.horse.at - BOOTS, e.p, 4.).is_some() {
                    continue;
                }
                if gap < 107. {
                    nearest.3 += 1;
                }
                if gap < nearest.0 {
                    nearest = (gap, v, e.id, nearest.3);
                }
            }
        }
        let (dist, at_risk, id, count) = nearest;
        if dist < 245. && self.horse.startle() {
            self.cues.push(Cue::Nicker);
        }
        if self.horse.mounted {
            let close = dist < 106.;
            self.horse.threat = (self.horse.threat + d * if close { 1. } else { -1.65 }).max(0.);
            if close && (count >= 2 || dist < 42. && self.horse.pace > 0.46) {
                self.unseat(at_risk, id, true);
                return;
            }
            if close && (self.horse.threat > 0.19 || dist < 66.) {
                self.unseat(at_risk, id, false);
                return;
            }
        } else {
            self.horse.threat = 0.;
        }

        let horse = &mut self.horse;
        horse.delay = (horse.delay - d).max(0.);
        horse.rest = (horse.rest - d).max(0.);
        horse.panic = (horse.panic - d).max(0.);
        let mut at = horse.at;
        if horse.bolt > 0. {
            horse.bolt = (horse.bolt - d).max(0.);
            if horse.bolt > 5.65 {
                let go = horse.flee
                    * (396. * d * smooth(5.65, 6.22, horse.bolt) * smooth(0., 0.41, 8. - horse.bolt));
                at = self.terrain.rider(at + go - BOOTS) + BOOTS;
                if (at - horse.at).len() < go.len() * 0.2 {
                    horse.flee = horse.flee.normal()
                }
            }
        }
        if horse.coming {
            let delta = target - at;
            let reach = (delta.len() * 4.5).clamp(155., 592.) * d;
            if delta.len() < 9. {
                horse.mounted = true;
                horse.coming = false;
                self.cues.push(Cue::Rustle);
            } else {
                at = self.terrain.rider(at - BOOTS + delta.unit() * reach) + BOOTS;
                if (at - horse.at).len() < reach * 0.08 || delta.len() > 980. {
                    horse.coming = false;
                }
            }
        }
        if horse.mounted {
            at = target;
            horse.high = (horse.high + d * 1.81).min(1.);
        } else {
            horse.high = (horse.high - d * 2.5).max(0.);
            if horse.away > 0. && horse.high == 0. {
                let speed = 148. * smooth(0., 0.35, horse.away);
                at = self.terrain.rider(at - BOOTS + horse.along() * speed * d) + BOOTS;
                horse.away -= d;
            }
        }
        let noise = (target - at).len() < 635.;
        let drain = horse.mounted && self.velocity.len() > 262. && !horse.spent;
        horse.energy = (horse.energy
            + d * if drain {
                -0.137
            } else if horse.mounted && self.velocity.len() > 100. {
                0.066
            } else {
                0.216
            })
        .clamp(0., 1.);
        if horse.energy <= 0.001 {
            horse.spent = true
        }
        if horse.energy >= 0.66 {
            horse.spent = false
        }
        horse.advance(at, d, &mut self.cues, noise);
        if horse.mounted && horse.pace > 0.64 && self.t.clock % 13 == 0 {
            let hoof = horse.hooves[(self.t.clock as usize / 13) % 4].ground;
            self.fx(Art::Dust, hoof, self.velocity.unit() * (-25.), 0.38)
        }
    }
}
fn pt(v: V) -> Pt {
    (v.0, v.1)
}
fn at<'p>(p: &'p mut Pen, a: V) -> Pen<'p> {
    p.at(a.0, a.1, 1.)
}
fn bar(q: &mut Pen, a: V, b: V, r: f32, s: f32, c: u32) {
    let n = (b - a).unit().normal();
    q.poly(
        &[pt(a + n * r), pt(b + n * s), pt(b - n * s), pt(a - n * r)],
        c,
        0.,
        c,
    );
    q.dot(a.0, a.1, r, c);
    q.dot(b.0, b.1, s, c)
}
fn tufts(q: &mut Pen, a: V, b: V, c: V, w: f32, tone: u32) {
    let mut prev = a;
    for i in 1..=7 {
        let u = i as f32 / 7.;
        let n = mix(mix(a, b, u), mix(b, c, u), u);
        bar(q, prev, n, w * (1.1 - u), w * (1. - u) + 0.19, tone);
        prev = n;
    }
}
impl Horse {
    pub fn shadow(&self, p: &mut Pen) {
        if self.lost > 0. {
            return;
        }
        let mut q = p.at(self.at.0, self.at.1, 1.);
        let body = self.along();
        for i in 0..15u32 {
            let w = i as f32 - 7.;
            let d = V(19., 5.) + self.across() * w * 3.15;
            let body = body * (1. - w * w * 0.009) + V(0.04, -0.025 + rnd(i + 458) * 0.058);
            q.line(
                pt(d - body * (49. + rnd(i) * 19.)),
                pt(d + body * (52. + rnd(i + 44) * 30.)),
                1.15 + rnd(i + 82) * 2.,
                if i % 3 == 0 { 0xff505052 } else { 0xff737376 },
            );
        }
        for (i, h) in self.hooves.iter().enumerate() {
            let toe = h.ground - self.at;
            if h.lift < 5. && (i < 2 || self.rear() < 0.02) {
                q.l(toe.0 - 6., toe.1, toe.0 + 10., toe.1 - 1., 3.2, 0xff454349);
            }
        }
    }
    fn leg(&self, q: &mut Pen, i: usize, root: V, far: bool) {
        let front = i >= 2;
        let hoof = self.hooves[i];
        let rear = self.rear();
        let up = if front {
            rear * (if i == 2 { 74. } else { 88. })
        } else {
            0.
        };
        let raised = hoof.lift * (1. - rear)
            + up
            + if front {
                rear * (self.panic * 16. + i as f32 * 3.).sin() * 14.
            } else {
                0.
            };
        let z = if i % 2 == 0 { -12. } else { 12. };
        let h = root + self.offset(if front { 4. } else { -2. }, z, 0.);
        let hoofpos =
            hoof.ground - self.at + self.offset(-rear * if front { 12. } else { 0. }, 0., raised);
        let bend = (hoof.fold + up / 96.).min(1.);
        let wrist = hoofpos + self.offset(-4. + bend * 8., 0., 11. + 4. * bend);
        // Front carpus folds forward. Hock trails the stifle on the hind leg.
        let knee = if front {
            mix(h, wrist, 0.55) + self.offset(1. + bend * 25., 0., 10. * bend)
        } else {
            mix(h, wrist, 0.58) + self.offset(-13. - bend * 11., 0., 4. * bend)
        };
        let upper = mix(h, knee, 0.54) + self.offset(if front { -5. } else { 15. + bend * 6. }, 0., 0.);
        let col = if far { EBONY } else { ASH };
        let links = [
            (h, upper, if front { 13. } else { 17. }, 10.),
            (upper, knee, 10., 5.2),
            (knee, wrist, 4.36, 3.2),
            (wrist, hoofpos - V(0., 4.), 3.8, 3.6),
        ];
        for line in [true, false] {
            for (j, (a, b, r, s)) in links.iter().enumerate() {
                let edge = if line { 1.25 } else { 0. };
                bar(
                    q,
                    *a,
                    *b,
                    *r + edge,
                    *s + edge,
                    if line {
                        K
                    } else if (i == 1 || i == 2) && j == 3 {
                        MOON
                    } else {
                        col
                    },
                )
            }
        }
        if !far {
            q.line(
                pt(mix(knee, wrist, 0.16) + V(-1., 0.)),
                pt(wrist - V(1., 1.)),
                1.1,
                GREY,
            );
            q.line(pt(upper), pt(mix(upper, knee, 0.65)), 1.24, GREY)
        }
        let mut shoe = q.pose(
            hoofpos.0,
            hoofpos.1,
            self.side,
            1.,
            bend * 0.85 * self.heading.cos(),
        );
        shoe.path("-5 -5 -1 -8 4 -6 9 0 -6 0 Z", EBONY, 1.25, K);
        shoe.stroke("-3 -4 2 -5", 0.95, GREY);
    }
    pub fn paint(&self, p: &mut Pen, t: f32) {
        if self.lost <= 0. {
            self.sketch(p, t);
            return;
        }
        let u = 2.55 - self.lost;
        let fall = smooth(0., 0.65, u);
        let mut down = *self;
        down.pace = 0.38 * (1. - fall);
        for (j, h) in down.hooves.iter_mut().enumerate() {
            // Falling is drawn in grave space. Preserve local stance on the first frame.
            h.ground = mix(h.ground - self.at, self.resting(j) - self.at, fall);
            let flail = (u * 19. + j as f32 * 2.).sin() * (1. - smooth(0.65, 1.56, u));
            h.lift = h.lift * (1. - fall) + fall * (66. + flail * 24.);
            h.fold = fall * (0.86 + flail * 0.2)
        }
        let at = self.at;
        let mut q = p.at(at.0, at.1, 1.);
        let sink = smooth(1.25, 2.55, u);
        q.oval(0., -4., 7. + fall * 86., 6. + fall * 16., 0xff460815, 0., 0);
        let k = 1. - 0.84 * sink;
        let r = -self.side * (fall * 0.51 + 0.054 * (u * 21.).sin());
        down.at = ZERO;
        down.sketch(&mut q.pose(0., fall * 49. + sink * 22., k, k, r), t);
        for d in [-1., 1.] {
            for j in 0..6 {
                let reach = fall * (0.6 + 0.4 * (u * 7. + j as f32).sin().abs());
                let a = V(d * (61. + j as f32 * 4.), 0.);
                let b = V(d * (72. + j as f32 * 7.), -66. * reach);
                let c = V(d * (21. + j as f32 * 4.), -44. * reach);
                tufts(&mut q, a, b, c, 10., K);
                q.l(c.0, c.1, c.0 - 4. * d, c.1 + 5., 2., W)
            }
        }
        crate::hunger::shed(&mut q, V(0., -21.), u * 0.57, self.killer);
    }
    fn sketch(&self, p: &mut Pen, t: f32) {
        let q = &mut p.at(self.at.0, self.at.1, 1.);
        q.cel = 1 + ((t * 10.) as u32 % 3) as u8;
        let b = self.bounce();
        let rear = self.rear();
        let halfturn = self.heading.cos();
        let bank = self.spin * 0.62 * self.pace;
        let bob = (t * 2.58).sin() * (1. - self.pace);
        let chest = self.offset(39. - rear * 27., bank, 80. + b + rear * 54. + bob);
        let rump = self.offset(
            -43. - rear * 4.,
            0.,
            83. + b * 0.7 + rear * 8. + self.pace * 4. * self.gait().cos(),
        );
        let far = if self.side > 0. { 0 } else { 1 };
        let tail = |q: &mut Pen| {
            let root = rump + self.offset(-19., 0., 11.);
            let swish =
                (t * 3.08).sin() * 10. + (t * 1.7).sin() * 11. + self.pace * self.gait().sin() * 8.;
            let mid = root + self.offset(-22. - self.pace * 21., swish * 0.43, -13. + self.pace * 8.);
            let end = root
                + self.offset(
                    -21. - self.pace * 54.,
                    swish,
                    -71. + self.pace * 36. + b * 1.3,
                );
            for i in 0..10 {
                let u = i as f32;
                let tip = end + self.offset(u - 6., u * 1.55 - 7., rnd(924 + i) * 17. - 8.);
                let k = mid + V((t * 4.4 - u * 0.15).sin() * 4. - u * 0.48, 1.7 * u);
                tufts(
                    q,
                    root,
                    k,
                    tip,
                    if i < 8 { 6.4 } else { 1.1 },
                    if i == 8 { GREY } else { EBONY },
                );
            }
        };
        if self.heading.sin() >= 0. {
            tail(q)
        }
        self.leg(q, far, rump, true);
        self.leg(q, far + 2, chest, true);
        let graze = if self.aboard() || self.panic > 0. || self.coming || self.lost > 0. {
            0.
        } else {
            bump(t % 9.3, 3.8, 5.65, 8.1) * (1. - self.pace)
        };
        let lift = rear * 12. + self.pace * 5. * (self.gait() - 0.47).sin() + bob * 2. - graze * 65.;
        let poll = chest
            + self.offset(
                29. + self.pace * 14. + graze * 26. - rear * 29.,
                (t * 1.6).sin() * 3. + bank * 2.6 + rear * (t * 17.).sin() * 3.,
                54. + lift,
            );
        let muzzle = poll
            + self.offset(
                25. + 8. * self.pace + rear * 11. - graze * 17.,
                0.,
                -32. + self.pace * 8. + rear * 20. - graze * 5.,
            );
        let crown = poll + self.offset(-6., 0., 6.);
        let neck = mix(chest, crown, 0.53) + self.offset(-5., 0., 4.);
        let head = |p: &mut Pen| {
            let links = [
                (chest, neck, 24., 19.),
                (neck, poll, 19., 12.),
                (poll, muzzle, 14.2, 9.),
            ];
            for (a, b, r, s) in links {
                bar(p, a, b, r + 1.42, s + 1.42, EBONY);
            }
            for (a, b, r, s) in links {
                bar(p, a, b, r, s, HIDE);
            }
            // A single plane down the throat, narrow marks around the jaw.
            let out = V(halfturn, 0.);
            tufts(
                p,
                neck + out * 11.,
                chest + out * 19. + V(0., -12.),
                chest + out * 5. + V(0., 17.),
                8.,
                ASH,
            );
            for j in 0..12 {
                let a = mix(chest, poll, rnd(j + 212) * 0.63 + 0.12);
                let offset = out * (rnd(j + 7) * 14. - 9.);
                p.line(
                    pt(a + offset),
                    pt(a + offset + V(6. * halfturn, -8.)),
                    0.74,
                    if j % 5 == 0 { GREY } else { ASH },
                );
            }
            tufts(
                p,
                poll + V(0., 7.),
                mix(poll, muzzle, 0.46) + V(0., 9.),
                muzzle,
                4.7,
                ASH,
            );
            // The mane lags a little further down the neck.
            for i in 0..15 {
                let u = i as f32 / 15.;
                let wave = (self.gait() - u * 3.2).sin() * self.pace * 6.;
                let a = mix(mix(crown, neck, u), mix(neck, chest, u), u)
                    + self.offset(-10. - u * 6., -3. * self.side, 4.);
                let e = a + self.offset(
                    -14. - rnd(113 + i) * 11. - self.pace * 13.,
                    4. * self.side,
                    -23. + rnd(31 + i) * 8. + wave + self.pace * 12.,
                );
                tufts(
                    p,
                    a,
                    a + self.offset(-19., 0., 4. + wave * 0.48),
                    e,
                    5.3,
                    EBONY,
                );
                if i % 3 == 0 {
                    p.line(pt(a), pt(mix(a, e, 0.72)), 1., GREY);
                }
            }
            let dir = (muzzle - poll).unit();
            let across = dir.normal() * (-halfturn / halfturn.abs().max(0.36));
            for d in [-1., 1.] {
                let root = poll + self.offset(-4., d * 8., 7.);
                let e = (t * 4.8 + d).sin() * 1.8
                    + rear * 7.
                    + bump((t + d * 0.315).rem_euclid(3.57), 0., 0.135, 0.39) * 12.;
                let mut ear = p.pose(
                    root.0,
                    root.1,
                    d,
                    1.,
                    d * (0.19 + 0.036 * e) - halfturn * rear * 0.78,
                );
                ear.path("-4 1 -5 -10 0 -24 Q 7 -14 4 0 Z", ASH, 2.1, EBONY);
                ear.ink("0 -15 1 -5", 1.65);
            }
            let front = smooth(-0.91, -0.45, self.heading.sin());
            if front > 0. {
                let blaze = poll + across * (8. * self.heading.cos().abs());
                let lip = muzzle + across * 4.;
                tufts(
                    p,
                    blaze - dir * 8.,
                    mix(blaze, lip, 0.5) - across * 1.4,
                    lip,
                    5.1 * front,
                    MOON,
                );
                let nose = muzzle + across * 1.6;
                at(p, nose).oval(0., 0., 7.8, 6.8, ASH, 1.6, K);
                for d in [-1., 1.] {
                    if d * self.heading.cos() < -0.5 {
                        continue;
                    }
                    let eye = poll + dir * 4. + self.across() * d * 10. + V(0., 4.);
                    let blink = bump((t + 0.33) % 3.7, 0., 0.061, 0.13);
                    let mut eye = at(p, eye);
                    eye.oval(
                        0.,
                        0.,
                        3.8,
                        0.6 + 2.28 * (1. - blink) + rear,
                        EBONY,
                        0.72,
                        K,
                    );
                    eye.dot(0.9, -0.6, (1. - blink) * (1.12 + rear), MOON);
                    at(p, nose + self.across() * d * 4.).dot(0., 0., 1.83, EBONY);
                }
                let bit = mix(poll, muzzle, 0.81);
                p.line(pt(bit - across * 10.), pt(bit + across * 10.), 3.4, EBONY);
                p.line(pt(bit - across * 9.), pt(bit + across * 9.), 0.96, MOON);
                p.line(
                    pt(poll - dir * 10. - across * 9.),
                    pt(bit - across * 8.),
                    1.86,
                    K,
                );
            }
        };
        let behind = self.heading.sin() < -0.22;
        if behind {
            head(q)
        }
        // Draw the rib cage and shoulder as one rounded volume with a tucked
        // flank. Depth orders the withers against the haunches when turning.
        use crate::graphite::{Model, DEPTH, FUR, P, REED, RIDGE, UP};
        let point = |a: V, height: f32| P(a.0, (a.1 + height) / DEPTH, height / UP);
        let c = point(chest, 80. + b + rear * 54. + bob);
        let r = point(
            rump,
            83. + b * 0.7 + rear * 8. + self.pace * 4. * self.gait().cos(),
        );
        let mut body = Model::new();
        let mut last = r;
        let mut radius = 26.;
        for i in 1..=10 {
            let u = i as f32 * 0.1;
            let next = r.mix(c, u) + P(0., 0., -7. * bump(u, 0.08, 0.69, 1.));
            let rad = 27.5 + 6.9 * bump(u, 0.32, 0.71, 1.) - 1.8 * bump(u, 0., 0.31, 0.57);
            body.rod(last, next, radius, rad, FUR);
            last = next;
            radius = rad;
        }
        for side in [-1., 1.] {
            let lateral = P(-self.heading.sin(), halfturn, 0.) * side;
            let a = r + lateral * 10.;
            let z = c + lateral * 10.;
            body.rod(a + P(0., 0., 6.), a + P(0., 0., -9.), 20., 15., RIDGE);
            body.rod(z + P(0., 0., 10.), z + P(0., 0., -11.), 17., 14., FUR);
            for j in 0..7 {
                let base = r.mix(c, 0.39 + j as f32 * 0.038) + lateral * (22. + j as f32 * 1.12);
                body.brush(
                    base + P(0., 0., 8.),
                    base + lateral * 2.,
                    base + P(1., 0., -14.),
                    0.4,
                    0.95,
                    0.15,
                    REED,
                )
            }
        }
        body.draw(q, 139, t, false, 1.);
        // A few highlights trace the ribs and make the belly read under the saddle.
        for j in 0..22 {
            let u = 0.16 + j as f32 * 0.028;
            let rib = mix(rump, chest, u) + V(0., 18. + bump(u, 0.13, 0.68, 1.) * 10.);
            let end = rib + V(halfturn * (3. + rnd(j) * 4.), -6. - rnd(844 + j) * 8.);
            q.line(pt(rib), pt(end), 0.95, if j % 6 == 0 { GREY } else { HIDE });
        }
        self.leg(q, 1 - far, rump, false);
        self.leg(q, 3 - far, chest, false);
        for v in [rump, chest] {
            // Broken dry strokes pool around the lower planes of the two haunches.
            for j in 0..13u32 {
                let a = 0.42 + j as f32 * 0.176;
                let r = V::dir(a);
                let k = if j % 4 == 0 { GREY } else { ASH };
                let origin = v + r * (15. + rnd(152 + j) * 6.);
                let end = v + r * (21. + rnd(219 + j) * 3.) + V(-2., 0.);
                q.line(pt(origin), pt(end), 0.95, k);
            }
            let mut hatch = q.pose(v.0, v.1, 1., 1., -0.15);
            hatch.stroke(
                "-20 -4 Q -20 -20 -3 -22 M -17 -5 -15 -10 M -14 -9 -12 -14 M 11 4 8 15 M 16 1 13 12",
                1.26,
                GREY,
            );
            hatch.ink("-14 17 -9 23 M -8 16 -5 21 M 1 19 2 22", 0.86);
        }
        if !behind {
            head(q)
        }
        let saddle = self.seat();
        let mut blanket = q.pose(
            saddle.0,
            saddle.1,
            0.76 + 0.24 * halfturn.abs(),
            0.68 + 0.32 * halfturn.abs(),
            -rear * 0.49 * halfturn + 0.10 * self.heading.sin() * halfturn,
        );
        blanket.path("-24 -3 19 0 24 30 19 37 -26 33 Z", EBONY, 1.82, K);
        blanket.stroke(
            "-23 26 19 31 M -22 23 18 28 M -18 9 -17 18 M 12 6 14 18",
            1.24,
            MOON,
        );
        blanket.path("-22 -6 Q 0 3 19 -5 21 3 -22 4 Z", K, 1.6, MOON);
        if !self.aboard() {
            blanket.stroke("2 4 4 29 10 38 -2 37 4 29", 1.6, GREY)
        }
        let bit = mix(muzzle, poll, 0.20);
        let tie = if self.aboard() {
            saddle + self.offset(15., 0., 14.)
        } else {
            saddle + V(0., 2.)
        };
        q.quad(
            pt(tie),
            pt(mix(tie, bit, 0.55) + V(0., 41. - self.pace * 21.)),
            pt(bit),
            1.8,
            K,
        );
        q.quad(
            pt(tie),
            pt(mix(tie, bit, 0.55) + V(0., 48. - self.pace * 24.)),
            pt(bit),
            1.,
            K,
        );
        if self.heading.sin() < 0. {
            tail(q)
        }
        if self.aboard() {
            let hip = self.rider_offset() - V(0., 39. * crate::boots::SIZE);
            for d in [1., -1.] {
                if d < 0. && self.heading.cos().abs() > 0.59 && self.high > 0.69 {
                    continue;
                }
                let hip = hip + self.across() * (d * self.side * 7. * self.high);
                let lean = if d > 0. {
                    self.high
                } else {
                    smooth(0.15, 0.90, self.high)
                };
                let tuck = if d > 0. {
                    bump(lean, 0., 0.26, 0.82)
                } else {
                    bump(lean, 0.25, 0.65, 0.90)
                };
                let knee = mix(
                    hip + V(d * 13., 26.),
                    hip + self.offset(18., d * self.side * 9., -17.)
                        + V(0., self.pace * 2. * self.gait().sin()),
                    lean,
                ) + self.offset(5. * tuck, 0., 10. * tuck);
                let boot = mix(
                    hip + V(24. * d, 51.),
                    knee + self.offset(-11. + self.pace * 4., d * self.side * 5., -22.),
                    lean,
                ) + self.offset(-13. * tuck, 0., 14. * tuck);
                for (w, col) in [(5.9, MOON), (3.7, K)] {
                    q.line(pt(hip), pt(knee), w, col);
                    q.line(pt(knee), pt(boot), w, col);
                }
                bar(q, boot, boot + self.along() * 8., 2.8, 2.2, EBONY);
            }
        }
    }
}
