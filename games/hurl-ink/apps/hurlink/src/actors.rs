use crate::{game::*, math::*, render::*};

impl View {
    pub fn runner(&mut self, p: &Player, time: f32, lamp: Beam) {
        if p.beast {
            self.creature(p, time);
        } else {
            self.person(p, time, lamp);
        }
    }

    // Keep the light tip on the simulated endpoint even when the
    // shoulders recoil or the hood turns toward the player.
    pub fn guard(&mut self, g: &Guard, id: usize, time: f32, world: &crate::world::World) {
        let lamp = g.lamp(world);
        let center = self.pos(g.p);
        let s = self.scale;
        let pace = (g.vel.len() / 105.).min(1.);
        let w = (g.stride * 1.1).sin() * pace;
        let age = g.hit_age;
        let gone = g.state == State::Gone;
        let fall = if gone {
            ease((age - 0.022) / 0.102)
        } else {
            0.
        };
        let snap = g.stagger();
        // A small counter-rotation brings the shoulders back over the feet.
        // Let the hood and cuffs arrive a frame behind the chest.
        let catch = if gone {
            0.
        } else {
            ease((age - 0.091) / 0.046) * (1. - ease((age - 0.137) / 0.053))
        };
        let follow = ease(age / 0.048) * (1. - ease((age - 0.064) / 0.109));
        let kick = snap - 0.19 * catch;
        let flinch = ease(g.recoil / 0.13).max(snap);
        let aim = lamp.face.rot(self.axis);
        let rest = aim.rot(V::dir((time * 4.2 + id as f32).sin() * 0.026 + w * 0.09));
        let turn = g.turn * (kick * 0.61 + follow * 0.14 + fall * 0.67);
        let heading = rest.rot(V::dir(turn));
        let twist = if g.kind == 1 {
            -0.35
        } else {
            0.91 + 0.14 * (id as f32 * 2.1).sin()
        };
        let f = heading.rot(V::dir(twist)) * s;
        let n = f.perp();
        let d = heading * s;
        let impact = g.shove.unit().rot(self.axis) * s;
        let throw = impact * (kick * 7.8 + fall * 3.8) + impact.perp() * (turn * 3.1);
        // Keep the shoulders out of the masonry. A diagonal hit can still
        // slide along the wall, even with no space behind the guard.
        let throw = if throw.len2() > 0.001 {
            let world_offset = throw.rot(v(self.axis.x, -self.axis.y)) * (1. / s);
            let clipped = world.resolve(g.p + world_offset, 10.);
            (clipped - g.p).rot(self.axis) * s
        } else {
            O
        };
        let p = d * 0.8 + d.perp() * 0.06 - f * (ease(g.recoil / 0.13) * 2.1) + throw;
        let shape = 0.94;
        let ink = if g.kind == 1 { 0xffffbf20 } else { 0xffffdb32 };
        let cloth = if g.kind == 1 { 0xffe6a11b } else { 0xfff3c02b };
        let left = p + n * (9.2 * shape) - f * (2.8 + turn * 2.4);
        let right = p - n * (9.2 * shape) - f * (2.5 - turn * 2.4);
        let crown = p - f * (6.6 - 0.6 * w) + n * 0.55;
        let tip = (self.pos(lamp.tip) - center).to(p + d * 10., fall);
        let offset = if g.kind == 1 {
            0.7
        } else {
            5.1 + (id as f32 * 1.8).sin() * 2.18
        };
        // The hands lag behind the centre of mass and stay near the lamp.
        let hand = (p - throw * (0.50 * (1. - fall)))
            + d * (14. - flinch * 3.).min((tip.len() / s - 4.).max(6.))
            + d.perp() * (offset * 0.46 - g.turn * 3. * follow);
        let elbow = p + f * (1.1 + w * 1.1 - turn * 4.) + n * (10.52 * shape + follow * 4.);
        let arm = p + f * (5.5 + turn * 3.) - n * (10.5 * shape + follow * 3.2);
        let exposure = self.exposure(center);
        let m = &mut self.figure;
        let base = m.bounds(
            center,
            tip,
            self.density,
            (23. + 16. * (kick.abs() + fall).min(1.) + follow * 5.) * s,
            &self.stock,
            heading,
        );
        m.fall = fall;
        if gone {
            m.opacity = 1. - ease((age - 0.095) / (REACTION_TIME - 0.095));
        }
        m.fill = -0.025 + exposure * 0.041 + flinch * 0.034;
        m.key = v(-0.46, -0.65);
        let walk = g.vel.unit().rot(self.axis) * s;
        let hips = rest.rot(V::dir(twist + turn * 0.19)).perp() * s;
        let planted = if age < REACTION_TIME {
            (g.plant - g.p).clamp(9.).rot(self.axis) * s
        } else {
            O
        };
        let pelvis = p - throw * 0.68;
        // Anchor the far boot first. The second foot makes a short
        // catching step as the hips take the weight of the impact.
        for side in [-1., 1.] {
            // On the final hit the detached boots already have their own motion.
            if gone {
                break;
            }
            let lead = side * g.turn > 0.;
            let release = ease((age - if lead { 0.036 } else { 0.073 }) / 0.103);
            let thigh = pelvis + hips * (side * 4.3);
            let foot = thigh
                + walk * (side * w * 9.7)
                + (planted - throw * 0.32) * (1. - release)
                + hips * (side * (if lead { 3.8 } else { 1.7 }) * follow)
                - impact * (if lead { 1.4 } else { 4.8 }) * follow;
            if snap > 0. || follow > 0. {
                let knee = thigh.to(foot, 0.44) + hips * (side * 2.2 * follow) + d * (3.2 * follow);
                m.bone(thigh, knee, 9., 7., 4.2 * s, 3.8 * s, cloth);
                m.bone(knee, foot, 7., 4., 3.8 * s, 3.12 * s, cloth);
            } else {
                m.bone(thigh, foot, 7., 4., 4.1 * s, 3.12 * s, cloth);
            }
            m.bone(
                foot - d * 1.7,
                foot + d * 3.,
                5.,
                5.,
                2.78 * s,
                2.46 * s,
                0xff221f18,
            );
        }
        if snap > 0. || follow > 0. {
            m.bone(pelvis, p - f * 2., 11., 17., 6.7 * s, 7.4 * s, cloth);
        }
        m.bone(
            left,
            crown,
            19.,
            20.,
            6.35 * s * shape,
            6.55 * s * shape,
            cloth,
        );
        m.bone(
            right,
            crown,
            19.,
            20.,
            6.2 * s * shape,
            6.65 * s * shape,
            cloth,
        );
        m.bone(
            left,
            right,
            19.,
            19.,
            4.68 * s * shape,
            5.2 * s * shape,
            cloth,
        );
        if g.kind == 1 {
            m.bone(
                left - f * 4.,
                right - f * 4.,
                19.,
                19.,
                5. * s,
                5. * s,
                cloth,
            );
            m.bone(
                p - n * 3. - f * 5.,
                p + n * 3. - f * 5.,
                22.,
                22.,
                6.2 * s,
                6.2 * s,
                ink,
            );
        }
        m.bone(left, elbow, 19., 17., 5.95 * s * shape, 4.3 * s, ink);
        m.bone(elbow, hand + f * 1.5, 17., 20., 3.16 * s, 2.3 * s, ink);
        if g.wounds < SLEEVE_HIT {
            m.bone(right, arm, 19., 17., 5.45 * s * shape, 3.4 * s, ink);
            m.bone(arm, hand - d * 1.9, 17., 20., 3.95 * s, 3.3 * s, ink);
        }
        // Puckered seams track the two shoulder joints independently.
        for (joint, lower, sign) in [(left, elbow, 1.), (right, arm, -1.)] {
            if sign < 0. && g.wounds >= SLEEVE_HIT {
                continue;
            }
            let fore = (lower - joint).unit() * s;
            let outer = fore.perp() * sign;
            let end = joint.to(lower, 0.42);
            m.bone(
                joint - fore * 2.73 + outer * 2.71,
                joint + outer * 3.5,
                24.35,
                24.,
                0.36 * s,
                0.22 * s,
                0xff594117,
            );
            m.bone(
                joint + outer * 3.5,
                end + outer * 2.97,
                24.,
                23.8,
                0.22 * s,
                0.31 * s,
                0xff996112,
            );
            m.bone(
                end + outer * 2.77,
                end - outer * 0.6 - fore * 0.85,
                23.86,
                24.8,
                0.48 * s,
                0.18 * s,
                0xff272331,
            );
            m.bone(
                end + fore * 0.68 + outer * 1.6,
                end + fore * 0.45 - outer * 1.12,
                24.29,
                24.24,
                0.31 * s,
                0.13 * s,
                0xfffff1a0,
            );
        }
        m.ball(p - f * 4., 27., 4.93 * s, ink);
        if g.wounds > 0 {
            m.bone(
                right - f * 2.,
                right + f * (1. + flinch * 2.),
                24.,
                24.,
                2.24 * s,
                3.93 * s,
                self.red,
            );
            m.ball(right + n * 3.5 - f * 3., 25., 1.36 * s, self.red);
        }
        // The crown stays over the spine while the visor tracks the lamp.
        // Short overlapping volumes keep the worn brim above the collar.
        let head = p - f * 3.85
            + n * 0.55
            + impact * (4.5 * follow - 1.9 * snap + 3.8 * fall)
            + n * (g.turn * follow * 2.1);
        let d = d.rot(V::dir(g.turn * (0.44 * follow - 0.21 * snap + 0.33 * fall)));
        let side = d.perp();
        // Sealed hood, welded collar and the rubber lip of the faceplate.
        m.bone(
            head - side * 4.6 - d * 2.,
            head + side * 4.6 - d * 2.,
            31.,
            31.,
            4.45 * s,
            4.45 * s,
            0xff493619,
        );
        m.ball(head - d * 0.76, 35., 7.72 * s, cloth);
        m.ball(head - d * 1.1, 36.6, 7.2 * s, ink);
        m.bone(
            head - d * 5.4 - side * 2.1,
            head - d * 5.85 + side * 2.3,
            43.,
            43.,
            0.42 * s,
            0.22 * s,
            0xfffff8af,
        );
        let brow = head + d * 2.85;
        m.bone(
            brow - side * 3.88,
            brow + side * 3.88,
            41.,
            41.,
            3.7 * s,
            3.7 * s,
            0xff4c3217,
        );
        m.bone(
            brow - side * 3.55,
            brow + side * 3.55,
            42.,
            42.,
            3.22 * s,
            3.22 * s,
            0xff101827,
        );
        m.bone(
            brow - side * 3.32 - d * 0.83,
            brow + side * 2.38 - d * 0.83,
            45.2,
            45.3,
            0.52 * s,
            0.25 * s,
            0xff9dbac0,
        );
        m.ball(brow - side * 3.42 - d * 0.95, 45.7, 0.68 * s, 0xfffff8d2);
        let valve = brow + d * 3.58;
        m.ball(valve, 42., 2.21 * s, 0xff161b24);
        m.bone(
            valve - side * 1.06,
            valve + side * 1.06,
            44.2,
            44.2,
            0.49 * s,
            0.49 * s,
            0xffb39b61,
        );
        for sign in [-1., 1.] {
            let seal = head + side * (sign * 5.6);
            m.bone(
                seal - d * 3.22,
                seal + d * 0.44,
                42.,
                42.,
                0.36 * s,
                0.63 * s,
                0xff664813,
            );
            m.bone(
                seal - d * 3.32 - side * sign * 0.68,
                seal - d * 1.18 - side * sign * 0.53,
                42.4,
                42.4,
                0.4 * s,
                0.17 * s,
                0xffffefa3,
            );
            // Ribbed cuffs at the gauntlets.
            if sign > 0. || g.wounds < SLEEVE_HIT {
                let fore = if sign > 0. { elbow } else { arm };
                let cuff = fore.to(hand, 0.64);
                let dir = (hand - fore).unit() * s;
                m.bone(
                    cuff - dir * 0.51,
                    cuff + dir * 0.6,
                    21.,
                    21.,
                    2.69 * s,
                    2.53 * s,
                    0xff493819,
                );
                m.bone(cuff, hand, 21.5, 22., 2.11 * s, 2.2 * s, 0xff232126);
            }
        }
        let d = heading * s;
        let edge = 0xff0f1522;
        m.bone(
            p - f * 2.7 + n * (if g.kind == 1 { 0.45 } else { 5.76 }),
            hand,
            31.,
            25.,
            1.5 * s,
            0.94 * s,
            if g.kind == 1 { edge } else { 0xff1f334d },
        );
        m.bone(hand - d * 5.35, tip, 28., 25., 1.28 * s, 0.59 * s, edge);
        m.composite(
            &mut self.pixels,
            self.width * self.density,
            base,
            heading,
            crown,
            s,
            &self.lux,
            0.22,
            O,
        );
    }
}
