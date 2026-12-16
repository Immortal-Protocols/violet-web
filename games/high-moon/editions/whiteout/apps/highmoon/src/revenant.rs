//! The turned townsfolk share the rider's foot plant and fall. Their
//! dragged shoulders and irregular reach run on independent phases.
use crate::{
    boots,
    graphite::{smooth, P},
    ink::*,
    plant::BOOTS,
    range::*,
};
impl Fight {
    pub fn turned(&mut self, role: u8) {
        self.spawn(1);
        let e = self.foes.last_mut().unwrap();
        e.outlaw = role;
        e.max = [56., 38., 79.][role as usize - 4] * (1. + 0.074 * (self.t.wave - 1) as f32);
        e.hp = e.max;
        e.wait = 0.27;
        e.dir = (self.hero - e.p).unit();
    }
    pub(crate) fn shamble(&mut self, e: &mut Enemy, d: f32, dt: f32, pace: f32) {
        let k = e.outlaw as usize - 4;
        let rel = self.hero - e.p;
        let dir = rel.unit();
        let dist = rel.len();
        let seen = self.revealed(e.p) && e.p.on_screen(self.camera, -9.);
        let clear = self.terrain.trace(e.p, self.hero, 2.).is_none();
        let old = e.p;
        let reach = [101., 162., 124.][k];
        e.wait = (e.wait - dt).max(0.);
        if e.stagger > 0.07 && e.wind > 0. {
            e.wind = 0.;
            e.wait = 0.36
        }
        if e.dash > 0. {
            let stage = 1. - e.dash / 0.54;
            e.dash = (e.dash - dt).max(0.);
            let end = 1. - e.dash / 0.54;
            let thrust = [28., 84., 44.][k] * (smooth(0.05, 0.39, end) - smooth(0.05, 0.39, stage));
            e.p = self.terrain.slide(e.p + e.dir * thrust, 23.);
            if stage < 0.37 && end >= 0.37 {
                let delta = self.hero - e.p;
                let along = delta.0 * e.dir.0 + delta.1 * e.dir.1;
                if along > -18.
                    && delta.len() < [83., 81., 96.][k]
                    && self.terrain.trace(e.p, self.hero, 2.).is_none()
                {
                    self.hurt(16 + e.outlaw as usize, e.dir)
                }
            }
        } else if e.wind > 0. {
            e.wind = (e.wind - dt).max(0.);
            if e.wind == 0. {
                e.dash = 0.54;
                e.wait = 1.19;
                e.pattern += 1;
                self.cues.push(Cue::Foe)
            }
        } else if seen && clear && dist < reach && e.wait <= 0. && e.stagger <= 0. {
            e.dir = dir;
            e.charge = [0.58, 0.46, 0.84][k];
            e.wind = e.charge;
            self.cues.push(Cue::Rustle);
        } else {
            let field = &self.terrain;
            let direct = field.trace(e.p, self.hero, 22.).is_none();
            if direct || e.detour.is_some_and(|v| (e.p - v).len() < 11.) {
                e.detour = None
            }
            e.path_cooldown -= dt;
            if !direct && e.path_cooldown <= 0. {
                e.detour = field.waypoint(e.p, self.hero, 23.);
                e.path_cooldown = 0.37;
            }
            let mut walk = (e.detour.unwrap_or(self.hero) - e.p).unit();
            if direct && dist > 106. {
                let weave = match k {
                    0 => 0.15,
                    1 => 0.39,
                    _ => 0.08,
                };
                walk = walk + walk.normal() * (weave * (e.cycle * 0.56).sin());
            }
            let speed = [114., 157., 94.][k] * (if seen { 1. } else { 1.66 }) * pace * e.drag_factor();
            let step = (1. - 0.46 * e.cycle.cos() + 0.18 * (e.cycle * 2.).sin()).max(0.37);
            if dist > 51. || !clear {
                e.p = field.slide(e.p + walk * (dt * speed * step), 23.)
            }
            e.dir = if dist < 134. { dir } else { walk.unit() };
        }
        e.vel = (e.p - old) * (1. / d);
        e.step += ((e.vel.len() / 134.).min(1.) - e.step) * (d * 16.);
        e.cycle += dt * 1.35 + (e.p - old).len() * 0.076;
        e.soles.step(e.p + BOOTS, d);
    }
}

// These are the same pen, face shape and hats as the living riders.
// Art remains separate from the targeting and reach calculations.
pub fn hat(p: &mut Pen, role: u8) {
    match role {
        4 => crate::cast::sheriff(p, false),
        5 => crate::posse::brim(p, 2),
        _ => {
            p.shape(
                "-18 -7 -15 -13 Q -11 -24 2 -22 Q 16 -22 15 -10 23 -7 19 -4 -15 -5 Z",
                K,
                1.95,
            );
            p.stroke("-13 -11 Q -6 -13 5 -10 M -4 -18 -9 -15", 1.42, W);
            p.oval(7., -13., 5.5, 5., W, 1.6, K);
            p.dot(7., -13., 2.23, K);
        }
    }
}
fn face(p: &mut Pen, role: u8, jaw: f32, pain: f32, dead: f32) {
    if pain > 0.08 || dead > 0. {
        crate::cast::expression(p, false, pain, 0., 0., dead, (role - 4) as u32, 255);
        return;
    }
    p.shape(
        "-13 -1 C -13 -11 -8 -14 2 -14 Q 14 -13 13 1 C 13 10 9 13 0 13 Q -13 13 -13 -1 Z",
        W,
        2.35,
    );
    p.ink("-11 -3 -8 -1 -11 2 M -11 -1 -9 1", 1.18);
    p.oval(-3.1, 0.6, 3.25, 3.43, K, 0., K);
    p.oval(7.1, -0.1, 2.69, 3.11, K, 0., K);
    p.dot(-2.2, 0.76, 1.05, W);
    p.dot(8., -0.5, 0.9, W);
    p.ink("-6 2 -4 5 M 6 1 7 4", 1.15);
    let mut mouth = p.pose(2.8, 7., 1., (0.68 + jaw * 0.88).min(1.5), -0.09);
    mouth.solid("-6 1 Q -4 -4 6 -1 5 5 Q 0 6 -4 4 Z", K);
    mouth.stroke("-2 0 -2 1 M 2 -1 2 1 M 1 5 1 4", 1.18, W);
}
pub fn down(p: &mut Pen, role: u8, t: f32) {
    face(p, role, 0.68, (1. - t * 3.6).max(0.), (t * 3.5).min(1.))
}
pub fn draw(p: &mut Pen, e: &Enemy, t: f32) {
    let loc = e.p + BOOTS;
    let right = e.dir.side();
    let mut q = p.pose(loc.0, loc.1, boots::SIZE * right, boots::SIZE, 0.);
    q.cel = 1 + ((t * 12.) as u32 % 3) as u8;
    if e.flare > 0.019 {
        crate::action::glow(&mut q, 0., -58., 48., 0.60);
        q.wash = 4;
    }
    let p = &mut q;
    let v = e.dir.1;
    let front = e.dir.0.abs();
    let cycle = e.cycle;
    let lean = cycle.sin();
    let drag = (1. - cycle.cos()) * 0.5;
    let stagger = crate::fall::bump(1. - e.hit, 0., 0.18, 0.85);
    let strike = if e.dash > 0. { 1. - e.dash / 0.54 } else { 0. };
    let swipe = crate::fall::bump(strike, 0., 0.34, 0.95);
    let bow = e.aim()
        + if e.dash > 0. {
            1. - smooth(0., 0.3, strike)
        } else {
            0.
        };
    let collapse = e.wounds() as f32 * 2.4;
    let fold = drag * (3. + 3.5 * e.step) + collapse;
    let hip = (-4. + lean * 2.6, -43. + fold);
    let thorax = (
        hip.0 + (11. + lean * 2.) * (0.46 + front * 0.54) - 10. * bow + 12. * swipe - 14. * stagger,
        hip.1 - 28. + fold * 0.32 + swipe * 7. - stagger * 2.,
    );
    // The sound foot plants in world space. The other shin catches
    // under the hip and drags its toe through the dust.
    let lame = (e.id as usize) % 2;
    let feet = e.soles.joints(loc).map(|v| P(v.0 * right, v.1, v.2));
    for (i, sole) in feet.into_iter().enumerate() {
        let sign = if i == 0 { -1. } else { 1. };
        let stuck = i == lame;
        let root = P(hip.0, 0., -hip.1 / crate::graphite::UP);
        let foot = if stuck {
            P(
                sole.0 * 0.34 - 19. * front - 4. * drag + 3. * sign,
                sole.1 * 0.42 - 12. * v,
                sole.2 * 0.06,
            )
        } else {
            P(sole.0 * 0.66 + 8. * front, sole.1, sole.2)
        };
        let toe = foot.project(ZERO);
        let mut knee = boots::knee(root, foot, i, e.step, v).project(ZERO);
        if stuck {
            knee.0 = hip.0 - 7. + sign * 4. - drag * 5.;
            knee.1 = hip.1 * 0.37 + 4. * drag;
        }
        p.line(hip, (knee.0, knee.1), 2.65, K);
        p.l(knee.0, knee.1, toe.0, toe.1, 2.52, K);
        p.l(
            toe.0,
            toe.1,
            toe.0 + if stuck { -5. } else { 4. },
            toe.1 + 0.63,
            2.48,
            K,
        );
        if stuck && e.step > 0.45 && e.wind == 0. {
            p.l(
                toe.0 - 7.,
                toe.1 + 1.,
                toe.0 - 10. - drag * 8.,
                toe.1 + 1. - v * 3.,
                0.94,
                G,
            );
        }
    }
    p.quad(hip, (hip.0 - 3.8, hip.1 - 18.), thorax, 2.85, K);
    let mut body = p.at(thorax.0, thorax.1, 1.);
    let p = &mut body;
    for side in [-1., 1.] {
        // The far arm carries the reach. The near elbow catches up
        // a little later, then drops under the shoulders on impact.
        let sway = (cycle + 0.77 * side).cos();
        // Keep the wrists outside the face from front and rear. A step
        // stretches the reach while the injured shoulder lags behind.
        let open = side * (0.46 + 0.68 * v.abs() + 0.21 * bow);
        let shove = front * 0.94 + 0.09;
        let height = 7. * v - 9. - 5.2 * bow + 2.1 * sway + stagger * 22.;
        let elbow = V(
            shove * 19. + open * 13. - bow * 4. + swipe * 5.,
            height * 0.35 + side * 2. + 4. + 1.5 * sway,
        );
        let wrist = V(
            shove * (39. + swipe * 7.) + open * 24. - stagger * 8.,
            height + side * 5. + 3. * sway - swipe * 4.,
        );
        p.l(0., 0., elbow.0, elbow.1, 2.56, K);
        p.l(elbow.0, elbow.1, wrist.0, wrist.1, 2.42, K);
    }
    let neck = (6. - stagger * 14. + 4. * swipe, -13. - stagger * 8. + lean);
    p.line((0., 0.), neck, 2.7, K);
    let tilt = 0.19 + 0.11 * lean - 0.78 * stagger - 0.33 * bow;
    let mut head = p.pose(neck.0, neck.1, 1., 1., tilt);
    face(
        &mut head,
        e.outlaw,
        0.22 + bow + swipe + 0.23 * drag,
        e.hit,
        0.,
    );
    let air = (std::f32::consts::PI * smooth(0., 0.92, 1. - e.hit))
        .sin()
        .max(0.);
    let mut h = p.pose(
        neck.0 - 13. * air,
        neck.1 - 31. * air,
        1.,
        1.,
        tilt - 0.65 * air,
    );
    hat(&mut h, e.outlaw);
}
