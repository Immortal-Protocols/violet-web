//! Rehearsed in real time, not in frames. A missed refresh never extends a move.
use crate::actors::{self, Pose};
use crate::ink::*;
use crate::rules::{Move, Position};
use crate::stage::{stand, Spot};
use std::f32::consts::{PI, TAU};
use std::time::{Duration, Instant};
use violet::Rect;

#[derive(Clone, Copy, Debug)]
pub struct Action {
    pub from: usize,
    pub to: usize,
    pub hit: usize,
    pub actor: u8,
    pub other: u8,
    pub castle: Option<(usize, usize, u8)>,
}
impl Action {
    pub fn of(p: &Position, m: Move) -> Self {
        let hit = m.passing.unwrap_or(m.to);
        let a = p.board[m.from];
        let castle = if a.eq_ignore_ascii_case(&b'k') && m.from.abs_diff(m.to) == 2 {
            let (u, v) = if m.to > m.from {
                (m.from + 3, m.from + 1)
            } else {
                (m.from - 4, m.from - 1)
            };
            Some((u, v, p.board[u]))
        } else {
            None
        };
        Self {
            from: m.from,
            to: m.to,
            hit,
            actor: a,
            other: p.board[hit],
            castle,
        }
    }
    pub fn demo(n: usize) -> Self {
        let &(actor, other, from, to) = &[
            (b'N', b'p', 42, 27),
            (b'Q', b'r', 45, 27),
            (b'r', b'N', 26, 29),
            (b'B', b'q', 41, 27),
            (b'p', b'B', 19, 28),
            (b'K', b'n', 36, 27),
        ][n % 6];
        Self {
            actor,
            other,
            from,
            to,
            hit: to,
            castle: None,
        }
    }
    pub fn battle(self) -> bool {
        self.other != b'.'
    }
}
pub fn index(i: usize, flip: bool) -> usize {
    if flip {
        63 - i
    } else {
        i
    }
}
pub fn facing(i: usize) -> i32 {
    if i % 8 < 4 {
        1
    } else {
        -1
    }
}
fn ramp(a: f32, b: f32, x: f32) -> f32 {
    let t = ((x - a) / (b - a)).clamp(0., 1.);
    t * t * (3. - 2. * t)
}
fn pulse(a: f32, b: f32, c: f32, d: f32, t: f32) -> f32 {
    ramp(a, b, t) * (1. - ramp(c, d, t))
}
fn distance(a: Spot, b: Spot) -> f32 {
    ((a.x - b.x) as f32).hypot((a.y - b.y) as f32)
}
fn gait(a: Spot, b: Spot, u: f32, c: u8) -> Pose {
    let d = distance(a, b);
    let steps = (d / (a.w as f32 * 0.24)).round().clamp(2., 16.);
    let step = u * steps;
    let walk = pulse(0., 0.12, 0.88, 1., u).min(d / 36.);
    let lift = if c.eq_ignore_ascii_case(&b'n') {
        (PI * u).sin() * a.w as f32 * 0.22
    } else {
        0.
    };
    Pose {
        step,
        walk,
        lift,
        ..Pose::default()
    }
}
fn spark(p: &mut Page, x: i32, y: i32, r: i32, n: i32, spin: f32) {
    if r < 2 {
        return;
    }
    for j in 0..n {
        let a = spin + j as f32 * TAU / n as f32;
        let (dy, dx) = a.sin_cos();
        let d = if j % 2 == 0 { r } else { r * 2 / 3 } as f32;
        let (u, v) = (x + (d * dx) as i32, y + (d * dy) as i32);
        p.line(x, y, u, v, 4, P);
        p.line(x, y, u, v, 2, B);
    }
    p.ellipse(x, y, r / 4, r / 4, P);
}
pub struct Film {
    pub a: Action,
    pub start: Instant,
    pub preview: bool,
    pub impact: bool,
    pub colour: bool,
    src: Spot,
    dest: Spot,
    victim: Spot,
    close: Spot,
    side: i32,
    flip: bool,
    approach: f32,
    rate: f32,
}
impl Film {
    pub fn new(a: Action, flip: bool, preview: bool, fast: bool, colour: bool, now: Instant) -> Self {
        let place = |i, c| stand(index(i, flip), c);
        let (src, dest, victim) = (place(a.from, a.actor), place(a.to, a.actor), place(a.hit, a.other));
        let mut side = if src.x == victim.x {
            if src.x < 752 {
                -1
            } else {
                1
            }
        } else {
            (victim.x - src.x).signum()
        };
        if victim.x < 255 {
            side = -1
        }
        if victim.x > W - 255 {
            side = 1
        }
        let mut close = dest;
        if a.battle() {
            let gap = match a.actor.to_ascii_lowercase() {
                b'n' => 0.81,
                b'p' => 0.59,
                b'r' => 0.57,
                _ => 0.72,
            };
            close.x = victim.x - side * (victim.w as f32 * gap) as i32;
            close.y = victim.y;
            close.w = (dest.w + victim.w) / 2;
        }
        let approach = (0.47 + distance(src, close) / 410.).min(1.85);
        Self {
            a,
            src,
            dest,
            colour,
            victim,
            side,
            close,
            flip,
            preview,
            start: now,
            impact: false,
            approach,
            rate: if fast { 1.85 } else { 1. },
        }
    }
    pub fn seconds(&self, now: Instant) -> f32 {
        now.saturating_duration_since(self.start).as_secs_f32() * self.rate
    }
    pub fn duration(&self) -> f32 {
        self.approach + if self.a.battle() { 1.92 } else { 0. }
    }
    pub fn contact(&self) -> f32 {
        self.approach + if self.a.battle() { 0.86 } else { -0.06 }
    }
    pub fn resume(&mut self, d: Duration) {
        self.start += d
    }
    pub fn paint(&self, p: &mut Page, tmp: &mut Page, elapsed: f32) -> Rect {
        let a = self.a;
        let moving = ramp(0.10, self.approach, elapsed);
        let mut f = self.src.mix(self.close, moving);
        let mut q = gait(self.src, self.close, moving, a.actor);
        q.colour = self.colour;
        let view = |c: u8| if c.is_ascii_uppercase() != self.flip { -1 } else { 1 };
        if elapsed < 0.09 || (!a.battle() && moving > 0.97) {
            q.view = view(a.actor)
        }
        if !a.battle() {
            let mut r = actors::draw(p, tmp, a.actor, f, self.side, q);
            if let Some((i, j, c)) = a.castle {
                let l = stand(index(i, self.flip), c);
                let b = stand(index(j, self.flip), c);
                let u = ramp(0.20, 1., moving);
                let mut at = l.mix(b, u);
                at.y += ((u * PI).sin() * 22.) as i32;
                r = r.union(actors::draw(
                    p,
                    tmp,
                    c,
                    at,
                    (b.x - l.x).signum(),
                    Pose {
                        colour: self.colour,
                        ..gait(l, b, u, c)
                    },
                ))
            }
            return r;
        }
        // The defender turns, counters, then braces. Timing and reach depend on both actors.
        let t = elapsed - self.approach;
        let k = a.actor.to_ascii_lowercase();
        let loser = a.other.to_ascii_lowercase();
        let magic = k == b'q' || k == b'b';
        let hold = pulse(-0.1, 0.1, 0.32, 0.46, t);
        let load = pulse(0.26, 0.61, 0.67, 0.85, t);
        let blow = pulse(0.64, 0.86, 0.96, 1.29, t);
        let parry = pulse(-0.02, 0.19, 0.22, 0.42, t);
        let stagger = pulse(0.86, 0.95, 1.03, 1.29, t);
        let fall = ramp(0.96, 1.39, t);
        let finish = ramp(1.39, 1.92, t);
        let (reach, jump) = match k {
            b'n' => (31., 26.),
            b'r' => (45., 18.),
            b'p' => (21., 2.),
            b'k' => (27., 6.),
            b'b' => (4., 2.),
            _ => (2., 9.),
        };
        if finish > 0. {
            q = gait(self.close, self.dest, finish, a.actor);
            f = self.close.mix(self.dest, finish);
        }
        q.colour = self.colour;
        if finish > 0.93 {
            q.view = view(a.actor)
        }
        let d = self.side;
        f.x += d * ((blow * reach - hold * 9. - load * 11.) * f.w as f32 / 135.) as i32;
        q.lift += (PI * ramp(0.52, 0.96, t)).sin() * jump;
        q.ready = load;
        q.guard = hold;
        q.swing = blow;
        let mut v = self.victim;
        v.x += d * ((ramp(-0.24, 0.06, t) * 12. - parry * 12. + fall * 21. + stagger * 14.) as i32);
        let mut area = Rect::new(0, 0, 0, 0);
        if t < 1.54 {
            let mut b = Pose {
                colour: self.colour,
                view: if t < -0.29 { view(a.other) } else { 0 },
                guard: pulse(0.31, 0.53, 0.75, 0.96, t),
                swing: parry * if loser == b'n' { 0.74 } else { 0.57 },
                hit: stagger,
                fade: ramp(1.29, 1.54, t),
                ..Pose::default()
            };
            if magic {
                b.lift = fall * 86.;
                v.w = (v.w as f32 * (1. - fall * 0.87)) as i32;
                b.down = fall * 0.12;
            } else if loser == b'r' {
                v.w = (v.w as f32 * (1. - fall * 0.86)) as i32;
            } else {
                b.lift = (PI * fall).sin() * if k == b'n' { 45. } else { 20. };
                b.down = fall * (if loser == b'n' { 0.77 } else { 0.95 });
            }
            area = actors::draw(p, tmp, a.other, v, -d, b);
        }
        area = area.union(actors::draw(p, tmp, a.actor, f, d, q));
        let x = self.victim.x;
        let y = self.victim.y - 61;
        if (0.11..1.55).contains(&t) {
            area = area.union(Rect::new(x - 214, y - 150, x + 215, y + 123));
            if (0.11..0.34).contains(&t) {
                let s = (PI * ramp(0.11, 0.34, t)).sin();
                spark(p, x - 42 * d, y, (17. * s) as i32, 7, t)
            }
            if magic && (0.48..0.9).contains(&t) {
                for j in 0..10 {
                    let u = ramp(0.48, 0.86, t - j as f32 * 0.016);
                    let z = f.x + 25 * d + ((x - f.x - 25 * d) as f32 * u) as i32;
                    spark(
                        p,
                        z,
                        y - 20 - (46. * (PI * u).sin()) as i32,
                        14 - j,
                        if k == b'q' { 6 } else { 4 },
                        u * 5.,
                    );
                }
            }
            // Royal sigils, an expanding wave or a shower of loose stones,
            // each with its own recovery and timing.
            if k == b'k' && (0.82..1.32).contains(&t) {
                let s = ramp(0.82, 1.32, t);
                for i in 0..16 {
                    let a = i as f32 * TAU / 16.;
                    let u = x + (s * a.cos() * 100.) as i32;
                    let v = self.victim.y + (s * a.sin() * 25.) as i32;
                    p.rect(u, v, 6, 4, if self.colour { 22 } else { P });
                    p.rect(u + 2, v + 2, 3, 2, B)
                }
            }
            if magic && (0.93..1.51).contains(&t) {
                let u = ramp(0.93, 1.51, t);
                for j in 0..5 {
                    let phase = u * TAU * 1.3 + TAU * j as f32 / 5.;
                    let sx = x + (phase.cos() * 45. * (1. - u)) as i32;
                    let sy = y + (phase.sin() * 12. - u * 65.) as i32;
                    spark(p, sx, sy, (9. - u * 6.) as i32, if k == b'q' { 5 } else { 4 }, phase)
                }
            }
            let u = ramp(0.86, 1.5, t);
            if u > 0. {
                spark(p, x - 7 * d, y, (45. * (1. - ramp(0., 0.31, u))) as i32, 12, 0.23);
                let mut r = Dice(12);
                for j in 0..19 {
                    let dx = r.next(200) - 100;
                    let dy = r.next(60) + 32;
                    let (i, h) = (
                        x + (dx as f32 * u) as i32,
                        y - ((PI * u).sin() * dy as f32 - 58. * u * u) as i32,
                    );
                    if loser == b'r' || k == b'r' {
                        let n = (6. * (1. - u)) as i32 + 1;
                        p.rect(i - n, h - n, 2 * n, 2 * n, B);
                        p.rect(i - n + 1, h - n + 1, n, n, P)
                    } else if magic || j % 4 == 0 {
                        spark(p, i, h, (10. * (1. - u)) as i32, 4, 5. * u)
                    } else if u < 0.85 {
                        p.line(i, h, i + dx / 9, h - 3, 2, B)
                    }
                }
            }
        }
        area.intersect(FIELD)
    }
}
