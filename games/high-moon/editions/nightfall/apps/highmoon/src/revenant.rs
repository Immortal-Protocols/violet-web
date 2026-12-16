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

pub fn face(p: &mut Pen, role: u8, jaw: f32, blink: bool) {
    let shade = 0xff36363c;
    // Hair, veil, or the battered lamp on the miner's cap.
    if role == 5 {
        p.path(
            "-13 -8 Q -29 6 -24 30 -19 25 -16 32 -4 14 13 24 11 0 Z",
            0xffbdbdc1,
            1.6,
            K,
        );
        p.ink("-13 2 -19 22 M -18 6 -21 19", 1.3)
    }
    p.path(
        "-13 -2 Q -14 -16 0 -14 Q 15 -15 14 1 10 3 12 8 4 13 -6 11 -11 5 Z",
        W,
        2.4,
        K,
    );
    match role {
        4 => {
            p.solid(
                "-16 -1 -13 -14 -16 -22 -10 -17 -7 -23 -4 -14 8 -17 15 -8 2 -10 -7 -6 Z",
                K,
            );
            p.ink("-8 -9 -4 -7 -7 -4 M -9 -7 -5 -8", 1.1)
        }
        5 => {
            p.ink("-16 -8 Q -8 -23 14 -8 M -13 -5 -16 13", 2.4);
            for i in 0..4 {
                p.star(
                    -13. + i as f32 * 5.,
                    -11. - (i as f32).sin() * 3.,
                    4.,
                    5,
                    0.65,
                    i as f32,
                    W,
                    1.15,
                )
            }
        }
        _ => {
            p.shape("-16 -7 -12 -17 -4 -19 10 -18 15 -10 21 -6 8 -6 Z", K, 1.6);
            p.oval(5., -12., 5., 5., W, 1.65, K);
            p.dot(5., -12., 2.4, shade);
            p.stroke("-11 -10 -3 -11", 1.2, W);
        }
    }
    p.solid(
        "-9 -3 -2 -5 2 -2 0 3 -3 2 -4 7 -5 3 -9 1 Z M 5 -3 11 -4 12 0 9 2 6 1 Z",
        K,
    );
    if !blink {
        p.dot(-3.8, -0.9, 1.13, W);
        p.dot(9., -1., 0.95, W)
    }
    let mut mouth = p.pose(4., 6., 1., 0.54 + jaw * 0.84, -0.16);
    mouth.path("-7 -1 7 -2 5 6 1 8 -5 5 Z", K, 1., K);
    mouth.stroke("-3 -1 -3 1 M 1 -1 1 1 M 4 -1 4 1 M 0 6 0 5", 1., W)
}
pub fn draw(p: &mut Pen, e: &Enemy, t: f32) {
    let loc = e.p + BOOTS;
    let right = e.dir.side();
    let mut q = p.pose(loc.0, loc.1, boots::SIZE * right, boots::SIZE, 0.);
    q.cel = 1 + ((t * 12.) as u8 % 3);
    if e.flare > 0.022 {
        q.wash = 4
    }
    let p = &mut q;
    let wave = (e.cycle + t * 1.8).sin();
    let bow = e.aim();
    let rake = if e.dash > 0. {
        crate::fall::bump(1. - e.dash / 0.54, 0., 0.31, 1.)
    } else {
        0.
    };
    let shock = e.hit * e.hit;
    let bend = if e.outlaw == 6 { 7. } else { 0. } + e.wounds() as f32 * 2.9;
    let hip = (-2. + wave * 1.7, -39. + e.step * wave * 2.5 + bend * 0.56);
    let chest = (
        6. + 3. * wave - 9. * bow + 13. * rake - 12. * shock,
        -68. + wave * 2. + bend + 7. * rake - 3. * bow,
    );
    let feet = e.soles.joints(loc).map(|v| P(v.0 * right, v.1, v.2));
    boots::legs(p, hip, feet, e.step, e.dir.1);
    p.quad(hip, (hip.0 - 6., hip.1 - 21.), chest, 2.92, K);
    let mut torso = p.at(chest.0, chest.1, 1.);
    let p = &mut torso;
    match e.outlaw {
        4 => p.solid("-5 -2 7 -1 4 9 -5 13 -9 4 Z", K),
        5 => p.path("-5 2 2 2 6 28 -5 25 -6 32 -18 25 Z", W, 1.65, K),
        _ => {
            p.shape("-8 0 4 -3 9 8 -1 21 -13 26 -14 19 Z", K, 1.5);
            p.stroke("-6 1 -7 13 M -2 6 3 7", 1.1, W)
        }
    }
    for side in [-1., 1.] {
        let v = e.dir.1;
        let droop = if side > 0. && e.outlaw == 4 { 0.72 } else { 0. };
        let lift = (0.73 + 0.13 * wave * side + 0.15 * bow + 0.37 * rake - droop).clamp(0., 1.);
        let angle = v * 1.16 + (1. - lift) * 1.62 + side * (0.34 + bow * 0.83) * (1. - rake);
        let elbow = V(side * 4., 3.) + V::dir(angle + 0.38 - bow * 0.91) * 19.;
        let wrist = elbow + V::dir(angle - 0.23) * (17. + rake * 5.);
        p.line((0., 2.), (elbow.0, elbow.1), 2.59, K);
        p.line((elbow.0, elbow.1), (wrist.0, wrist.1), 2.43, K);
        let mut hand = p.pose(wrist.0, wrist.1, 1., 1., angle);
        hand.ink("-1 0 5 -1 8 2 M 2 0 6 1 6 4 M 2 -1 3 -4", 1.59);
    }
    let mut q = p.pose(
        6. - shock * 12.,
        -13. - shock * 7.,
        1.,
        1.,
        0.19 + wave * 0.14 - shock * 0.71 - 0.54 * bow,
    );
    face(&mut q, e.outlaw, 0.31 + bow + rake + shock, shock > 0.6);
}
