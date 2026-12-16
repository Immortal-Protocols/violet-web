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
    exposure(
        &mut q, b, m, style, e.flare, e.critical, emergence, e.impulse,
    );
}
pub fn exposure(
    q: &mut Pen,
    b: &crate::rig::Body,
    m: &crate::graphite::Model,
    style: u8,
    flash: f32,
    crit: bool,
    fade: f32,
    axis: V,
) {
    let bright = flash > 0.;
    if bright && style == 1 {
        let d = axis * (-13. - 9. * (flash * 32.).sin());
        m.draw(&mut q.at(d.0, d.1, 1.), b.id, b.t, true, fade);
    }
    let white =
        bright && (style == 0 && flash > 0.052 || style == 2 || (style == 1 && flash < 0.032) || crit);
    m.draw(q, b.id, b.t, white, fade);
    if crit && flash > 0.046 && flash < 0.172 {
        bones(q, b, m.lean);
    }
}
// Only the inner carapace prints through the second exposure. Its curves
// follow the posed spine and the first joint of each leg.
pub(crate) fn bones(q: &mut Pen, b: &crate::rig::Body, lean: V) {
    use crate::graphite::{P, Z};
    let at = |v: P| {
        let s = v.project(lean);
        (s.0, s.1)
    };
    let c = 0xff56565b;
    let s = b.s;
    let back = b.hip.mix(b.chest, 0.14);
    for i in 0..7 {
        let t = i as f32 * 0.129;
        let v = back.mix(b.chest, t);
        let end = v.mix(b.chest, 0.085 / (1. - t));
        q.line(at(v), at(end), 2.9, c);
        for side in [-1., 1.] {
            let a = (t * 2.97).sin();
            let tip = s * (side * (4.6 + 6.3 * a));
            q.quad(
                at(v),
                at(v + tip * 1.64 + b.f * 3. + Z * 3.),
                at(v + tip - Z * (3.7 + 4. * a) - b.f * 2.),
                1.68,
                c,
            )
        }
    }
    for l in &b.limbs[..crate::stride::contacts(b.k)] {
        let a = l.base.mix(l.elbow, 0.14);
        q.line(at(a), at(l.elbow.mix(a, 0.12)), 1.6, c);
        q.line(
            at(l.elbow.mix(a, 0.07)),
            at(l.elbow.mix(l.wrist, 0.52)),
            1.13,
            0xff838388,
        );
    }
}
fn facing(f: &Fight) -> f32 {
    if f.hurt > 0.43 && f.impact.0.abs() > 0.21 {
        -f.impact.side()
    } else {
        f.hand()
    }
}
pub(crate) fn hero(p: &mut Pen, f: &Fight) {
    let side = facing(f);
    let s = crate::boots::SIZE;
    let mut q = p.pose(f.hero.0, f.hero.1 + FEET * s, side * s, s, 0.);
    actor(
        &mut q,
        &Actor {
            time: f.time,
            variation: f.wounds,
            costume: crate::posse::dress(f.rider),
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
            style: f.muzzle,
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
        silk(p, f, nest)
    }
    for trace in &f.traces {
        if trace.foot.on_screen(f.camera, 60.) {
            crate::fall::stepping(p, trace, f.ground)
        }
    }
    for s in &f.stains {
        if s.at.on_screen(f.camera, 330.) {
            s.paint(p)
        }
    }
    for fall in &f.falls {
        if fall.at.on_screen(f.camera, 325.) {
            fall.paint(p, f.style, (fall.at - f.camera) * 0.000073)
        }
    }
    enum Layer {
        Town(crate::homestead::Lot),
        Shale(V, f32, u32),
        Corn(V, f32, u32),
        Stone(usize),
        Ranch(usize),
        Pump(usize),
        Pole(i32, i32),
        Fence(V, f32),
        Place(crate::trail::Place),
        Flower(usize),
        Foe(usize),
        Gang(usize),
        Rider,
    }
    let mut layers = Vec::with_capacity(stones.len() + f.foes.len() + 3);
    let mut actors = Vec::with_capacity(f.foes.len());
    crate::homestead::outcrops(f.camera, |at, r, id| {
        layers.push((at.1, Layer::Shale(at, r, id)))
    });
    crate::homestead::maize(f.camera, |at, s, id| {
        layers.push((at.1, Layer::Corn(at, s, id)))
    });
    crate::trail::near(f.camera, |site| {
        if site.at.on_screen(f.camera, 360.) {
            layers.push((site.at.1, Layer::Place(site)))
        }
    });
    crate::homestead::visible(f.camera, |lot| layers.push((lot.at.1, Layer::Town(lot))));
    for (i, site) in crate::prairie::RANCH.into_iter().enumerate() {
        if site.on_screen(f.camera, 735.) {
            layers.push((site.1, Layer::Ranch(i)));
            layers.push((site.1 - 34., Layer::Pump(i)));
            for (at, side) in crate::homestead::yard(i) {
                layers.push((at.1, Layer::Fence(at, side)))
            }
        }
    }
    crate::homestead::poles(f.camera, |i, j| {
        let pos = crate::homestead::post(i, j);
        if (pos.0 - f.camera.0).abs() < HALF_X + 1650. && (pos.1 - f.camera.1).abs() < HALF_Y + 590. {
            layers.push((pos.1, Layer::Pole(i, j)))
        }
    });
    for (index, site) in stones.iter().enumerate() {
        layers.push((site.at.1, Layer::Stone(index)))
    }
    for (index, root) in f.patch.roots.iter().enumerate() {
        if root.at.on_screen(f.camera, 158.) && !f.caught.is_some_and(|c| c.root.at == root.at) {
            layers.push((root.at.1, Layer::Flower(index)))
        }
    }
    for (i, e) in f.foes.iter().enumerate() {
        if e.lurk > 0. || !e.p.on_screen(f.camera, 316.) {
            continue;
        }
        if e.outlaw > 0 {
            let feet = e.p + crate::plant::BOOTS;
            crate::dirt::cast(p, feet, 1.14, f.ground, e.id, e.step, 0.78);
            layers.push((feet.1, Layer::Gang(i)));
            continue;
        }
        let pos = crate::stride::foot_origin(e);
        let b = crate::rig::live(e, f.time);
        let mesh = crate::rig::skin(&b, (pos - f.camera) * 0.000073);
        let fade = crate::graphite::smooth(0.12, 0.55, e.born);
        let mut q = p.at(pos.0, pos.1, e.scale());
        let axis = crate::land::cast_axis(f, pos) * 0.64;
        let dark = f.dark();
        mesh.shadow_axis(
            &mut q,
            b.id,
            fade,
            V(0.48, -0.199) * (1. - dark) + axis * dark,
        );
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
            Layer::Town(lot) => crate::homestead::building(p, f, lot),
            Layer::Ranch(i) => crate::homestead::cabin(p, f, i),
            Layer::Pump(i) => crate::homestead::pump(p, f, i),
            Layer::Fence(at, side) => crate::homestead::fence(p, f, at, side),
            Layer::Pole(i, j) => crate::homestead::pole(p, f, i, j),
            Layer::Shale(at, r, id) => crate::homestead::boulder(p, f, at, r, id),
            Layer::Corn(at, s, id) => crate::homestead::row(p, f, at, s, id),
            Layer::Stone(i) => stones[i].surface(p),
            Layer::Flower(i) => crate::plant::field(p, f, f.patch.roots[i]),
            Layer::Gang(i) => crate::posse::outlaw(p, &f.foes[i], f.time),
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
    crate::posse::shots(p, f);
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

// Lift the underlying paper. Keep the grain visible in the penumbra.
pub fn glow(p: &mut Pen, x: f32, y: f32, r: f32, power: f32) {
    let (x, y) = p.pt(x, y);
    let r = r * p.z;
    if r < 0.95 || power < 0.006 {
        return;
    }
    let clip = p.c.clip();
    let inv = 1. / (r * r);
    for j in ((y - r) as i32).max(clip.y0)..((y + r + 1.) as i32).min(clip.y1) {
        let v = 1. - (j as f32 - y).powi(2) * inv;
        for i in ((x - r) as i32).max(clip.x0)..((x + r + 1.) as i32).min(clip.x1) {
            let u = v - (i as f32 - x).powi(2) * inv;
            if u <= 0. {
                continue;
            }
            let t = &mut p.c.px[j as usize * p.c.w + i as usize];
            let g = (*t >> 8) & 255;
            let k = g + ((255 - g) as f32 * power * u * u * u) as u32;
            *t = 0xff000000 + k * 0x10101;
        }
    }
}
fn missiles(p: &mut Pen, f: &Fight) {
    // Discrete lead, a tiny catch of light and a dry fleck. The light at
    // the shooter never travels with these. No exposure across the path.
    for s in &f.shots {
        if (s.p - s.origin).len() < 6. {
            continue;
        }
        let size = if f.t.gun == 1 {
            0.72
        } else if s.crit {
            1.16
        } else {
            1.
        };
        let mut q = p.pose(s.p.0, s.p.1, size, size, s.v.angle());
        let d = ((s.p - s.origin).len() / 39.).min(1.);
        q.solid("-20 -2 -8 -4 Q 2 -4 4 0 Q 1 5 -7 4 -19 2 Z", K);
        q.solid("-16 -1 -4 -3 Q 2 -3 2 0 Q 0 2 -4 2 Z", 0xffffffff);
        q.l(-14., 2., -19. - 17. * d, 2.6, 1.55, K);
        q.l(-18., -1., -19. - 10. * d, -2., 1.7, W);
        if s.crit {
            q.l(-8., -6., -26., -7., 1.5, K);
            glow(&mut q, 1., 0., 25., 0.51)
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
    let mag = if heavy { 1.49 } else { 1.12 };
    for i in 0..if heavy { 9 } else { 5 } {
        let m = n + 1023 + i * 19;
        let flight = (u * 1.04).min(1.);
        let h = 33. + 32. * rnd(m + 1);
        let a = (rnd(m) - 0.5) * 1.8;
        let pt = |t: f32| V::dir(a) * (h * mag * t * (1.8 - 0.8 * t)) + V(0., -t * (1. - t) * 65.);
        let end = pt(flight);
        let tail = pt((flight - 0.09).max(0.));
        let r = (1.6 + 2.4 * rnd(m + 4)) * (1. - flight * flight);
        if r > 0.36 {
            p.l(tail.0, tail.1, end.0, end.1, r, K);
            p.dot(end.0, end.1, r * 0.8, K)
        }
    }
    let t = (u * 1.26).min(1.);
    let a = 1. - t;
    let ink = style == 0;
    if t < 0.61 {
        glow(
            p,
            0.,
            0.,
            mag * (54. + t * 102.),
            (0.56 - t) * if ink { 0.46 } else { 1. },
        );
        let r = mag * (1. - t / 0.61) * (7. + 15. * (8. * t).sin().max(0.));
        p.oval(0., 0., r, r * 0.79, 0xffffffff, 0., 0);
    }
    for i in 0..if ink {
        36
    } else if heavy {
        24
    } else {
        13
    } {
        let k = n + 71 * i;
        let rot = (rnd(k) - 0.5) * if i % 5 == 1 { 6.1 } else { 2.62 };
        let d = (7. + (1. - a * a) * (27. + rnd(k + 1) * 68.)) * mag;
        let sz = (1.1 + 3.25 * rnd(k + 3)) * a * mag;
        let mut q = p.pose(d * rot.cos(), d * rot.sin(), sz, sz, rot);
        q.solid(
            "-2 0 -0.15 -0.84 Q 1 -1 1 0 Q 1 1 0 0.75 Z",
            if ink || i % 3 != 0 { K } else { 0xffffffff },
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
        Art::Impact(_, critical) => strike(&mut p.pose(0., 0., 1., 1., a), u, critical, n, style),
        Art::Wake(id, crit) => {
            if u < 0.44 {
                let size = if crit {
                    6.
                } else if id == 1 {
                    1.9
                } else {
                    3.3
                };
                p.dot(0., 0., size * (1. - u), 0xfffcfcfc)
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

// A knot caught on tufts and pulled taut towards the rider's boots.
fn silk(p: &mut Pen, f: &Fight, nest: &Nest) {
    let t = nest.age;
    let knot = nest.at;
    let feet = f.hero + crate::plant::BOOTS;
    let (black, slate, white) = (0xff1a191e, 0xff535157, 0xffeeeef0);
    let seed = noise(knot.0.to_bits() ^ knot.1.to_bits()) & 65535;
    let smooth = crate::graphite::smooth;
    if t < 0.26 {
        let from = nest.from;
        let end = from + (knot - from) * smooth(0., 0.17, t);
        let a = from + (end - from) * smooth(0.12, 0.25, t);
        for i in 0..3 {
            let mid = (a + end) * 0.5 + V(0., (rnd(seed + i) * 45. - 53.) * (1. - t * 3.6));
            p.quad(
                (a.0, a.1),
                (mid.0, mid.1),
                (end.0, end.1),
                1.52,
                if i == 0 { white } else { black },
            );
        }
    }
    if t < 0.11 {
        return;
    }
    let reach = smooth(0.11, 0.26, t) * (1. - smooth(2.97, 3.19, t));
    let pull =
        (feet - knot) * (0.69 * (1. - smooth(56., 96., (feet - knot).len())) * smooth(0.23, 0.32, t));
    let mut q = p.at(knot.0, knot.1, 1.);
    let mut pins = [ZERO; 9];
    for (i, v) in pins.iter_mut().enumerate() {
        let n = seed + i as u32 * 79;
        let a = i as f32 * 0.698 + 0.46 * rnd(n);
        *v = V::dir(a) * ((57. + rnd(n + 8) * 28.) * reach);
    }
    for i in 0..9 {
        let n = seed + i as u32 * 21;
        let a = pins[i];
        let b = pins[(i + 3 + (n % 3) as usize) % 9];
        let c = V(13. * (rnd(n) - 0.5), 11. * (rnd(n + 1) - 0.5)) + pull * reach;
        let d = (a + c) * 0.5 + V(2., 4. + 4. * (t * 11. + i as f32).cos());
        let tone = if i % 3 == 0 { white } else { black };
        q.quad((a.0, a.1), (d.0, d.1), (c.0, c.1), 1.42, tone);
        let start = a * 0.72 + c * 0.28;
        let to = b * (0.35 + rnd(n + 5) * 0.55) + c * 0.3;
        q.quad(
            (start.0, start.1),
            (c.0 * 1.12, c.1 + 23. * reach),
            (to.0, to.1),
            0.98,
            slate,
        );
        q.l(a.0, a.1, a.0 + 4., a.1 - 7. * rnd(n + 6), 1.8, black);
        q.dot(d.0, d.1, 1.3 * reach, white);
    }
}
