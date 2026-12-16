//! Poses and the separate runs of drawings used at contact, smoke, and recovery.
use crate::{cast::*, ink::*, range::*};
use std::f32::consts::TAU;
pub fn coin(p: &mut Pen) {
    p.oval(-1., 2., 15., 15., K, 2., K);
    p.oval(1., -1., 14.8, 14.7, W, 2.5, K);
    p.ring(1., -1., 11., 1.1, K);
    p.star(1., 0., 9., 5, 0.44, -1.55, K, 0.);
    p.ink("-11 10 -11 13 M -6 15 -6 12 M 0 16 0 14", 0.8)
}
pub fn heart(p: &mut Pen, filled: bool) {
    let path =
        "0 -6 C -7 -22 -24 -15 -18 -2 Q -16 4 -1 17 C 3 13 20 0 18 -9 Q 17 -17 9 -15 Q 4 -14 0 -6 Z";
    p.stroke(path, 5.1, W);
    p.shape(path, if filled { K } else { 0 }, 2.3);
    if filled {
        p.stroke(
            "-14 -3 Q -16 -10 -10 -11 M -11 1 -10 2 M 4 10 13 -1",
            1.27,
            W,
        );
        p.ink("-18 -8 -19 -4 M -14 5 -3 16 M 2 15 11 6", 0.9)
    } else {
        p.ink("-14 -2 -10 -6 M -11 1 -7 -3 M 6 -13 0 -3 5 -1 -1 6", 1.28)
    }
}
pub fn arc(p: &mut Pen, r: f32, from: f32, len: f32, w: f32, c: u32) {
    let n = (r * len.abs() / 7.).ceil().clamp(1., 90.) as i32;
    let mut u = V::dir(from) * r;
    for i in 1..=n {
        let v = V::dir(from + len * i as f32 / n as f32) * r;
        p.l(u.0, u.1, v.0, v.1, w, c);
        u = v
    }
}
pub fn shadow(p: &mut Pen, x: f32, y: f32, r: f32) {
    p.oval(x, y, r * 0.79, 3.2, MID_STROKE, 0., K);
}
const MID_STROKE: u32 = 0xffb9b6ae;
use crate::dirt;
pub(crate) fn foe(p: &mut Pen, e: &Enemy, b: &crate::rig::Body, m: &crate::graphite::Model, style: u8) {
    let s = e.scale();
    let sweep = (e.wind > 0. && e.sweep()) || (e.dash > 0. && e.k >= 7 && e.pattern % 3 == 2);
    let u = if e.dash > 0. {
        1. - e.dash / e.span()
    } else {
        0.
    };
    if e.wind > 0. && (e.travel > 0. || e.breed == Breed::Weaver) {
        let a = e.aim();
        let pos = e.p + e.dir * e.travel.max(0.) + crate::plant::BOOTS;
        if e.travel > 0. {
            let mut q = p.at(pos.0, pos.1, 1.);
            for j in 0..15 {
                arc(
                    &mut q,
                    e.radius() + 24. + 23. * (1. - a),
                    j as f32 * 0.419,
                    0.05 + a * 0.23,
                    0.9 + a,
                    0xff53413d,
                );
            }
        } else {
            for side in [-1., 1.] {
                let tip = pos + e.dir * (a * 164.) + e.dir.normal() * side * 17.;
                p.l(pos.0, pos.1 - 39., tip.0, tip.1 - 18., 1.2, 0xff696777);
            }
        }
    }
    if sweep {
        // The inner broken ring gathers before the planted sweep. Its radius
        // follows the contact test, including the short forward step.
        let r = e.radius() + 127.;
        let mut ground = p.at(e.p.0, e.p.1, 1.);
        for i in 0..27 {
            let a = i as f32 * TAU / 27. + u * 0.36;
            let n = (e.id * 90 + i) & 0xfff;
            let amt = if e.wind > 0. { e.aim() } else { 1. - u };
            if rnd(n) < amt * 1.3 {
                arc(
                    &mut ground,
                    r * (0.89 + 0.11 * amt) - rnd(n + 9) * 9.,
                    a,
                    0.16 * amt,
                    1.15 + rnd(n + 3),
                    0xff4c4844,
                );
            }
        }
        if (0.12..0.88).contains(&u) {
            for j in 0..7 {
                let angle = u * 6.24 + j as f32 * 0.91;
                arc(
                    &mut ground,
                    r - 22. + rnd(j + 3) * 18.,
                    angle,
                    0.84,
                    4.7 * (1. - u),
                    K,
                );
                arc(
                    &mut ground,
                    r - 24. + rnd(j + 3) * 18.,
                    angle,
                    0.48,
                    1.96 * (1. - u),
                    W,
                );
            }
        }
    }
    // A rake writes its own tapered ribbon from the last 75 ms of claw
    // motion. Stopped claws leave no mark. Each strand has a split nib.
    if e.samples >= 3 && (0.06..0.88).contains(&u) {
        for i in 0..2 {
            let span = (e.cuts[0][i] - e.cuts[e.samples - 1][i]).len();
            if span < 13. {
                continue;
            }
            let radius = (span * 0.062).min(9.);
            for j in 1..e.samples {
                let a = e.cuts[j - 1][i];
                let z = e.cuts[j][i];
                let n = (z - a).unit().normal();
                let v = j as f32 / e.samples as f32;
                let r = radius * (1. - v * v);
                let t = n * r;
                let pt = |x: V| (x.0, x.1);
                p.poly(
                    &[pt(a - t), pt(a + t), pt(z + t * 0.82), pt(z - t * 0.88)],
                    K,
                    0.,
                    0,
                );
                p.line(pt(a + t * 0.37), pt(z + t * 0.32), r * 0.42, W);
                if j > 1 {
                    p.line(pt(a - t * 1.65), pt(z - t * 1.56), r * 0.23, K);
                }
            }
        }
    }
    let mut q = p.at(e.p.0, e.p.1 + s * FEET, s);
    if e.dash > 0. && (0.05..0.72).contains(&u) || (style != 2 && e.hit > 0.61) {
        let force = if e.hit > 0.61 {
            e.impulse * (e.hit * 28.)
        } else {
            e.vel * 0.092
        };
        let drag = crate::graphite::P::ground(force * (1. / s));
        for (j, v) in [
            b.head,
            b.limbs[crate::stride::contacts(e.k) - 2].tip,
            b.limbs[crate::stride::contacts(e.k) - 1].tip,
        ]
        .into_iter()
        .enumerate()
        {
            crate::fall::sweep(
                &mut q,
                v - drag,
                v,
                if j == 0 { 4. } else { 2.3 },
                e.id * 71 + j as u32,
            );
        }
    }
    let emergence = crate::graphite::smooth(0.12, 0.55, e.born);
    m.draw(&mut q, b.id, b.t, e.flare > 0. && style == 2, emergence);
    if style == 2 && e.flare > 0. && e.critical {
        bones(&mut q, b, m.lean);
    }
}
pub(crate) fn bones(q: &mut Pen, b: &crate::rig::Body, lean: V) {
    use crate::graphite::P;
    let at = |v: P| {
        let s = v.project(lean);
        (s.0, s.1)
    };
    let c = 0xff373538;
    for l in &b.limbs[..crate::stride::contacts(b.k)] {
        let mut pt = l.base;
        for z in [l.elbow, l.wrist, l.tip] {
            q.line(at(pt.mix(z, 0.06)), at(pt.mix(z, 0.95)), 1.12, c);
            let v = at(pt);
            q.dot(v.0, v.1, 1.48, c);
            pt = z;
        }
    }
    q.line(at(b.hip), at(b.chest), 3., c);
    q.line(at(b.chest), at(b.head), 2.3, c);
    for i in 0..6 {
        let v = b.hip.mix(b.chest, (i as f32 + 1.) / 7.);
        for sign in [-1., 1.] {
            let reach = sign * (6. + (i as f32 * 0.54).sin() * 6.);
            q.quad(
                at(v),
                at(v + b.s * reach + b.f * 2.),
                at(v + b.s * reach - b.f * 4. - crate::graphite::Z * 6.),
                1.54,
                c,
            )
        }
    }
    let v = at(b.head);
    q.oval(v.0, v.1, 5., 6., c, 0., c);
    for side in [-2., 2.] {
        q.dot(v.0 + side, v.1, 1.4, W);
    }
}
fn facing(f: &Fight) -> f32 {
    if f.hurt > 0.43 && f.impact.0.abs() > 0.21 {
        -f.impact.side()
    } else {
        f.hand()
    }
}
fn hero(p: &mut Pen, f: &Fight) {
    let side = facing(f);
    let s = crate::boots::SIZE;
    let mut q = p.pose(f.hero.0, f.hero.1 + FEET * s, side * s, s, 0.);
    actor(
        &mut q,
        &Actor {
            time: f.time,
            variation: f.wounds,
            boots: Some(crate::boots::local(f, side)),
            cycle: f.gait,
            run: f.run,
            angle: f.aim.1.atan2(f.aim.0 * side),
            recoil: f.recoil,
            reload: if f.reload > 0. {
                1. - f.reload / f.g.reload
            } else {
                0.
            },
            hit: f.hurt,
            weapon: f.t.gun,
            mods: f.t.mods,
            ..Actor::default()
        },
    );
}
#[cfg(test)]
pub fn draw_world(p: &mut Pen, f: &Fight, motion: bool) {
    compose(p, f, motion, &[])
}
pub fn compose(p: &mut Pen, f: &Fight, motion: bool, stones: &[crate::monument::Stone]) {
    let o = dirt::offset(f, motion);
    let mut q = p.at(o.0, o.1, ZOOM);
    let p = &mut q;

    for fx in &f.fx {
        if matches!(fx.a, Art::Dust | Art::Print | Art::Boom(_)) {
            effect(p, fx, f.style)
        }
    }

    for nest in &f.nests {
        let span = crate::graphite::smooth(0., 0.27, nest.age)
            * (1. - crate::graphite::smooth(2.77, 3.2, nest.age));
        if span < 0.02 {
            continue;
        }
        let mut q = p.at(nest.at.0, nest.at.1, span);
        for i in 0..10 {
            let a = i as f32 * TAU / 10. + 0.09;
            let r = 74. + rnd(i) * 11.;
            q.l(0., 0., r * a.cos(), r * a.sin(), 1.8, 0xff484651);
            for j in 1..5 {
                let r = j as f32 * 18.;
                let b = a + TAU / 10.;
                let x = r * 0.83 * ((a + b) * 0.5).cos();
                let y = r * 0.83 * ((a + b) * 0.5).sin();
                let color = if j == 4 { K } else { 0xff5c5863 };
                q.l(r * a.cos(), r * a.sin(), x, y, 1.3, color);
                q.l(x, y, r * b.cos(), r * b.sin(), 1.3, color);
            }
        }
    }
    for trace in &f.traces {
        if trace.foot.on_screen(f.camera, 60.) {
            crate::fall::stepping(p, trace, f.ground)
        }
    }
    for fall in &f.falls {
        if fall.at.on_screen(f.camera, 325.) {
            fall.paint(p, f.style, (fall.at - f.camera) * 0.000073)
        }
    }
    enum Layer {
        Stone(usize),
        Ranch(usize),
        Place(crate::trail::Place),
        Flower(usize),
        Foe(usize),
        Rider,
    }
    let mut layers = Vec::with_capacity(stones.len() + f.foes.len() + 3);
    let mut actors = Vec::with_capacity(f.foes.len());
    crate::trail::near(f.camera, |site| {
        if site.at.on_screen(f.camera, 360.) {
            layers.push((site.at.1, Layer::Place(site)))
        }
    });
    for (i, site) in crate::prairie::RANCH.into_iter().enumerate() {
        if site.on_screen(f.camera, 325.) {
            layers.push((site.1, Layer::Ranch(i)))
        }
    }
    for (index, site) in stones.iter().enumerate() {
        layers.push((site.at.1, Layer::Stone(index)))
    }
    for (index, root) in f.patch.roots.iter().enumerate() {
        if root.at.on_screen(f.camera, 158.) && !f.caught.is_some_and(|c| c.root.at == root.at) {
            layers.push((root.at.1, Layer::Flower(index)))
        }
    }
    for e in &f.foes {
        if e.lurk > 0. || !e.p.on_screen(f.camera, 316.) {
            continue;
        }
        let pos = crate::stride::foot_origin(e);
        let b = crate::rig::live(e, f.time);
        let mesh = crate::rig::skin(&b, (pos - f.camera) * 0.000073);
        let fade = crate::graphite::smooth(0.12, 0.55, e.born);
        let mut q = p.at(pos.0, pos.1, e.scale());
        mesh.shadow(&mut q, b.id, fade);
        crate::fall::grounded(&mut q, &b, f.ground, fade);
        layers.push((pos.1, Layer::Foe(actors.len())));
        actors.push((e, b, mesh));
    }
    let v = f.hero + crate::plant::BOOTS;
    if f.caught.is_none() {
        if f.dead == 0. {
            crate::boots::cast(p, f, facing(f))
        }
        // Lift the rider to the front for contact frames only. He stays
        // readable when the attacker's body covers the hit location.
        let contact = f.foes.iter().any(|e| (e.p - f.hero).len() < 92.);
        layers.push((if contact { v.1 + 265. } else { v.1 }, Layer::Rider))
    }
    layers.sort_unstable_by(|a, b| a.0.total_cmp(&b.0));
    for (_, layer) in layers {
        match layer {
            Layer::Place(place) => crate::trail::draw(p, f, place),
            Layer::Ranch(i) => {
                let a = crate::prairie::RANCH[i];
                crate::prairie::house(&mut p.at(a.0, a.1, 1.), i, f.time)
            }
            Layer::Stone(i) => stones[i].surface(p),
            Layer::Flower(i) => crate::plant::field(p, f, f.patch.roots[i]),
            Layer::Foe(i) => {
                let (e, b, m) = &actors[i];
                foe(p, e, b, m, f.style)
            }
            Layer::Rider => {
                if f.dead > 0. {
                    crate::boots::down(p, f)
                } else {
                    hero(p, f)
                }
            }
        }
    }
    missiles(p, f);
    crate::trail::reveal(p, f);
    for fx in &f.fx {
        if let Art::Boom(r) = fx.a {
            let mut q = p.at(fx.p.0, fx.p.1, 1.);
            splinters(&mut q, fx.time / fx.life, r, fx.salt & 0xffffff)
        } else if !matches!(fx.a, Art::Dust | Art::Print) {
            effect(p, fx, f.style)
        }
    }
}

// One dry line with a dense leading edge. The taper cannot extend past
// the muzzle on the frame the shot is born.
fn missiles(p: &mut Pen, f: &Fight) {
    for s in &f.shots {
        let id = f.t.gun;
        let mut q = p.pose(s.p.0, s.p.1, 1., 1., s.v.angle());
        let length =
            [106f32, 48., 65., 152., 97., 76., 92.][id].min(((2.1 - s.life) * s.v.len() + 1.).max(1.));
        let r = [6.7, 3.1, 4.7, 5.8, 8.1, 4.6, 5.7][id] * if s.crit { 1.31 } else { 1. };
        q.poly(
            &[
                (-length, 0.1),
                (-length * 0.29, -r * 0.42),
                (-11., -r),
                (0., -r * 0.6),
                (1., 0.),
                (-1., r * 0.73),
                (-13., r * 0.88),
            ],
            K,
            0.,
            0,
        );
        if length > 12. {
            let tail = length * 0.82;
            q.poly(
                &[(-tail, 0.), (-13., -r * 0.52), (-1., 0.), (-14., r * 0.45)],
                W,
                0.,
                0,
            );
            if id == 0 || id == 3 {
                q.l(-length * 0.96, 3.9, -tail * 0.42, 2.7, 0.93, 0xff514e4b);
            }
            if id == 1 {
                q.dot(-2., 0., 1.24, K);
            }
            if id == 2 {
                q.l(-tail, -2.6, -tail * 0.6, -2.3, 1., K);
            }
            if id == 4 {
                q.star(-6., 0., 6., 4, 0.42, 0., W, 1.1);
            }
            q.l(-8., -0.63, -3., -0.62, 0.85, 0xffd5cbb1);
            if id == 4 {
                q.stroke(
                    "-43 -3 Q -30 -9 -17 -4 Q -10 -1 -3 0 M -27 4 -11 3",
                    1.19,
                    K,
                )
            }
            if s.crit || id == 3 {
                q.l(-length * 0.92, -3., -length * 0.32, -4.2, 0.79, K)
            }
        }
    }
}
fn brush(p: &mut Pen, x: f32, y: f32, len: f32, w: f32, r: f32, c: u32) {
    let mut q = p.pose(x, y, 1., 1., r);
    q.poly(
        &[
            (0., 0.),
            (len * 0.11, -w * 0.77),
            (len * 0.42, -w * 0.65),
            (len, 0.),
            (len * 0.27, w),
            (len * 0.08, w * 0.74),
        ],
        c,
        0.,
        0,
    )
}
fn blast(p: &mut Pen, u: f32, r: f32, n: u32) {
    let a = (u * 15.) as usize;
    let x = [
        0.24, 0.65, 0.9, 1.04, 1., 0.92, 0.76, 0.61, 0.47, 0.32, 0.19, 0.12, 0.05, 0., 0., 0.,
    ][a.min(15)];
    // A base that splits, then a column of brush marks that peels apart.
    if a < 5 {
        let mut q = p.pose(0., 0., x * r / 100., x * r / 100., 0.);
        q.solid("-92 6 -24 -2 -67 -31 -19 -13 -52 -79 -9 -28 -12 -119 11 -54 23 -69 20 -24 85 -82 38 -12 92 -17 53 1 90 21 2 12 -41 24 -32 16 Z",K);
        q.solid(
            "-63 9 -16 0 -25 -14 -7 -6 -9 -62 5 -18 9 -34 13 -10 51 -45 28 -4 65 1 31 7 56 15 0 9 Z",
            W,
        )
    }
    for j in 0..13 {
        let s = n + j * 6;
        let d = (rnd(s) - 0.5) * 1.8;
        let px = d * r * (1. - (1. - u).powi(4));
        let py = -r * (0.6 + 0.9 * rnd(s + 1)) * (1. - d.abs() * 0.8) * u;
        let size = (0.12 + rnd(s + 2) * 0.27) * x * r;
        if size > 1. {
            let mut q = p.pose(px, py, size * 0.1, size * 0.1, d);
            q.solid(
                "-8 7 -7 0 -10 -1 -5 -7 -3 -13 -1 -9 6 -15 5 -8 10 -11 7 -2 9 2 5 8 3 6 0 11 Z",
                K,
            );
            q.stroke("-6 -2 -4 -6 M -2 -8 0 -9 M 5 4 3 6", 0.65, W)
        }
    }
    if u < 0.61 {
        let mut q = p.pose(0., 7., 1., 0.48, 0.);
        for j in 0..5 {
            arc(
                &mut q,
                r * (u * 1.47 + 0.31),
                j as f32 * 1.23,
                0.77,
                4. * (1. - u),
                if j % 2 == 0 { K } else { W },
            )
        }
    }
}
fn splinters(p: &mut Pen, u: f32, r: f32, n: u32) {
    for j in 0..17 {
        let s = n + j * 6;
        let d = (rnd(s) - 0.5) * 1.8;
        let dx = (rnd(s + 3) - 0.5) * r * 2.7 * u;
        let dy = -r * (0.6 + rnd(s + 4)) * 4. * u * (1. - u);
        brush(
            p,
            dx,
            dy,
            4. + 17. * (1. - u),
            0.44 + 3.1 * (1. - u),
            d + u * 5.,
            if j % 4 == 0 { W } else { K },
        )
    }
}
pub fn strike(p: &mut Pen, u: f32, heavy: bool, n: u32, style: u8) {
    let power = if heavy { 1.24 } else { 0.87 };
    let f = 1. - u;
    let surge = 1. - f.powi(3);
    let mut q = p.pose(0., 0., power, power, (rnd(n) - 0.5) * 0.36);
    match style {
        1 => {
            for k in [-1., 1.] {
                let mut r = q.pose(0., 0., 1., 1., k * 0.84 + 0.21);
                let len = 29. + surge * 54.;
                let pos = (surge - 0.68) * len;
                brush(&mut r, pos, -0.4, len * f, 4.8 * f, 0., W);
                brush(&mut r, pos - 7., -3.9, len * f * 0.72, 1.7 * f, -0.02, K);
                brush(&mut r, pos + 14., 2.8, len * f * 0.82, 1.1 * f, 0.06, K);
            }
        }
        2 => {
            // Dry charcoal flecks move away from the contact. Nothing crosses the white exposure.
            for j in 0..if heavy { 13 } else { 6 } {
                let v = V::dir((rnd(n + j) - 0.5) * 2.4) * (surge * (17. + rnd(n + j * 83) * 45.));
                q.dot(v.0, v.1 + u * u * 21., (1. + 1.8 * rnd(n + j * 5)) * f, K);
            }
            return;
        }
        _ => {
            if u < 0.19 {
                q.solid("-31 1 1 -4 46 0 0 5 Z M -8 -12 10 9 -4 1 Z", W)
            }
            for j in 0..21 {
                let salt = n + j * 13;
                let angle = (rnd(salt) - 0.5) * 2.71;
                let d = V::dir(angle) * (8. + rnd(salt + 3) * 88.) * surge;
                let y = d.1 + u * u * 41.;
                let size = rnd(salt + 4) * 3.8 + 0.61;
                q.dot(d.0, y, size * f, K);
                if j % 3 == 1 {
                    brush(&mut q, d.0, y, size * f * 5., size * f, angle + u * 0.8, K)
                }
            }
        }
    }
    for j in 0..if heavy { 12 } else { 7 } {
        let a = (rnd(n + 4 * j) - 0.5) * 4.2;
        let v = V::dir(a) * ((12. + rnd(n + 4 * j + 1) * 80.) * surge);
        brush(
            &mut q,
            v.0,
            v.1 + u * u * 19.,
            (6. + rnd(n + 4 * j + 2) * 22.) * f,
            1.88 * f,
            a,
            if j % 4 == 0 { W } else { K },
        );
    }
}
fn effect(p: &mut Pen, z: &Fx, style: u8) {
    let n = z.salt & 0xffffff;
    let u = (z.time / z.life).clamp(0., 1.);
    let a = z.d.angle();
    let mut q = p.at(z.p.0, z.p.1, 1.);
    let p = &mut q;
    match z.a {
        Art::Chip => {
            for i in 0..8 {
                let v = V::dir(a + 1.91 * (rnd(n + i) - 0.5)) * (u * (21. + 31. * rnd(n + i + 8)));
                brush(
                    p,
                    v.0,
                    v.1 + u * u * 31.,
                    9. * (1. - u),
                    2.65 * (1. - u),
                    a + u * i as f32,
                    if i % 3 == 1 { G } else { K },
                );
            }
        }
        Art::Print => {
            let mut q = p.pose(0., 0., 1., 1., a);
            let c = if u < 0.68 { 0xff655f4c } else { 0xff9b978b };
            q.l(-5., -1., -3., -1., 2., c);
            q.l(0., 0., 5., 0., 2.15, c);
            q.l(-1., 2., 4., 2., 0.92, c)
        }
        Art::Dust => {
            for i in 0..5 {
                let s = n + i * 4;
                let x = (rnd(s) - 0.5) * 40. * u + z.d.0 * u;
                let y = z.d.1 * u - rnd(s + 1) * 43. * (1. - u) * u;
                p.l(
                    x,
                    y,
                    x + 6. * (1. - u),
                    y - 2.,
                    1.7 * (1. - u),
                    if i % 3 == 1 { W } else { G },
                )
            }
        }
        Art::Casing(id) => {
            let dx = if z.d.0 < 0. { -1. } else { 1. };
            let x = u * dx * (31. + rnd(n) * 44.);
            let y = if u < 0.79 {
                u * (284. * u - 146.)
            } else {
                62. - 9. * ((u - 0.79) * 14.96).sin()
            };
            shell(
                &mut p.pose(x, y, 0.57, 0.57, u * dx * 13. + rnd(n + 1) * 3.),
                id,
                false,
            )
        }
        Art::Impact(_, critical) => {
            strike(&mut p.pose(0., 0., 1., 1., a), u, critical, n, style);
            if critical {
                let r = (1. - crate::graphite::smooth(0.57, 1., u)) * (0.81 + 0.25 * (u * 4.).sin());
                let mut m = p.at(0., -55. - 61. * u, r);
                m.path("0 -20 15 0 0 20 -15 0 Z", crate::dusk::EMBER, 2.4, K);
                m.solid("0 -11 5 0 0 11 -5 0 Z", K);
            }
        }
        Art::Harvest => {
            for j in 0..5 {
                let r = (u * 1.45 - j as f32 * 0.09).clamp(0., 1.);
                let v = z.d * r;
                let lift = (r * 3.14159).sin();
                p.dot(
                    v.0 + (j as f32 - 2.) * 7. * lift,
                    v.1 - lift * 87.,
                    4. * lift,
                    crate::dusk::EMBER,
                );
            }
        }
        Art::Boom(r) => blast(p, u, r, n),
        Art::Slash => {
            let mut q = p.pose(0., 0., 1., 1., a - 0.48);
            for i in -1..2 {
                let h = i as f32;
                let v = -71. + 116. * u + h * 8.;
                brush(
                    &mut q,
                    v,
                    h * 13.,
                    124. * (1. - u),
                    4.7 * (1. - u),
                    h * 0.08,
                    K,
                );
                brush(
                    &mut q,
                    v - 3.,
                    h * 13. - 2.,
                    119. * (1. - u),
                    2.7 * (1. - u),
                    h * 0.08,
                    W,
                )
            }
        }
        Art::Shield | Art::Ring | Art::Heal => {
            let r = match z.a {
                Art::Ring => 24.,
                Art::Heal => 39.,
                _ => 62.,
            };
            for i in 0..7 {
                let t = i as f32 * 0.879 + 0.27 * u;
                let d = V::dir(t) * r * (0.35 + u);
                brush(p, d.0, d.1, 15. * (1. - u), 2.2 * (1. - u), t + 0.84, W)
            }
        }
    }
}

// A single dry arc closes under the boots. Outside a reload the field stays clean.
pub fn reload_mark(p: &mut Pen, f: &Fight, motion: bool) {
    if f.reload <= 0. || f.dead > 0. || f.done > 0. {
        return;
    }
    let v = f.hero * ZOOM + dirt::offset(f, motion);
    let u = (1. - f.reload / f.g.reload).clamp(0., 1.);
    let mut r = p.pose(v.0, v.1 + 68., 1., 0.45, -0.045);
    let angle = 2.83 - u * 2.54;
    arc(&mut r, 39., 0.29, 2.54, 3.4, 0xff817e72);
    arc(&mut r, 39., angle, 2.83 - angle, 6., K);
    let tip = V::dir(angle) * 39.;
    r.dot(tip.0, tip.1, 4.7, K);
    if u > 0.85 {
        r.l(tip.0 - 2., tip.1, tip.0 + 7., tip.1 - 11., 1.86, K)
    }
}
