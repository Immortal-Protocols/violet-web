use crate::{game::*, math::*, render::*};

impl View {
    pub fn runner(&mut self, p: &Player, time: f32, lamp: Beam) {
        if p.beast {
            self.creature(p, time);
        } else {
            self.person(p, time, lamp);
        }
    }

    // The turned shoulder, narrow opening between the forearms and long
    // broken stroke of ivory are from the Ochre guard. Keep the light tip
    // on the simulated endpoint even when the body recoils or leans.
    pub fn guard(&mut self, g: &Guard, id: usize, time: f32, lamp: Beam) {
        let center = self.pos(g.p);
        let s = self.scale;
        let pace = (g.vel.len() / 105.).min(1.);
        let w = (g.stride * 1.1).sin() * pace;
        let flinch = ease(g.recoil / 0.13).max(ease(g.stun / 0.12));
        let aim = lamp.face.rot(self.axis);
        let heading = aim.rot(V::dir((time * 4.2 + id as f32).sin() * 0.026 + w * 0.09));
        let twist = if g.kind == 1 {
            -0.35
        } else {
            0.91 + 0.14 * (id as f32 * 2.1).sin()
        };
        let f = heading.rot(V::dir(twist)) * s;
        let n = f.perp();
        let d = heading * s;
        let p = d * 0.8 + d.perp() * 0.06 - f * (flinch * 3.7);
        let shape = 0.94;
        let ink = self.cream;
        let cloth = if g.kind == 1 { 0xff26252c } else { ink };
        let left = p + n * (9.2 * shape) - f * 2.8;
        let right = p - n * (9.2 * shape) - f * 2.5;
        let crown = p - f * (6.6 - 0.6 * w) + n * 0.55;
        let tip = self.pos(lamp.tip) - center;
        let offset = if g.kind == 1 {
            0.7
        } else {
            5.1 + (id as f32 * 1.8).sin() * 2.18
        };
        let hand = p
            + d * (14. - flinch * 4.).min((tip.len() / s - 4.).max(6.))
            + d.perp() * (offset * 0.46);
        let elbow = p + f * (1.1 + w * 1.1) + n * (10.52 * shape);
        let arm = p + f * 5.5 - n * (10.5 * shape);
        let exposure = self.exposure(center);
        let m = &mut self.figure;
        let base = m.bounds(center, tip, self.density, 23. * s, &self.stock, heading);
        m.fill = -0.025 + exposure * 0.041 + flinch * 0.034;
        m.key = v(-0.46, -0.65);
        let walk = g.vel.unit().rot(self.axis) * s;
        for side in [-1., 1.] {
            let thigh = p + n * (side * 4.3);
            let foot = thigh + walk * (side * w * 9.7);
            m.bone(thigh, foot, 7., 4., 3.6 * s, 2.55 * s, cloth);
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
        m.bone(elbow, hand + f * 1.5, 17., 20., 2.1 * s, 1.45 * s, ink);
        if g.wounds < 2 {
            m.bone(right, arm, 19., 17., 5.45 * s * shape, 3.4 * s, ink);
            m.bone(arm, hand - d * 1.9, 17., 20., 3.95 * s, 3.3 * s, ink);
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
        let head = p - f * 3.85 + n * 0.55;
        let side = d.perp();
        let visor = head + d * 5.;
        if g.kind == 0 {
            m.bone(
                visor - side * 2.55,
                visor + side * 2.55,
                34.,
                34.,
                3.1 * s,
                3.1 * s,
                0xff191622,
            );
            m.ball(head, 34., 6.25 * s, 0xffae9e86);
            m.ball(head - d * 0.55, 36., 5.8 * s, 0xff363442);
            m.bone(
                head - d * 3.3 - side * 2.2,
                head - d * 3.8 + side * 1.25,
                41.,
                41.,
                1.4 * s,
                0.85 * s,
                0xff615b5c,
            );
            m.bone(
                head + d * 3.8 - side * 4.,
                head + d * 3.8 + side * 4.,
                42.,
                42.,
                0.62 * s,
                0.88 * s,
                0xffc6b291,
            );
            m.ball(head + d * 3.4, 43., 1.03 * s, 0xffefe2c1);
        } else {
            m.bone(
                head - side * 1.65,
                head + side * 1.65,
                33.,
                33.,
                6.3 * s,
                6.3 * s,
                0xffe1d4b8,
            );
            m.ball(head - d * 0.45, 35., 5.8 * s, 0xff26232b);
            m.ball(head - d * 1.2, 38., 4.92 * s, 0xffaa9376);
            m.bone(
                head - d * 3.4,
                head + d * 0.5,
                43.,
                43.,
                1.2 * s,
                0.62 * s,
                0xff735e4f,
            );
        }
        let edge = 0xfffbf6df;
        m.bone(
            p - f * 2.7 + n * (if g.kind == 1 { 0.45 } else { 5.76 }),
            hand,
            31.,
            25.,
            1.5 * s,
            0.94 * s,
            if g.kind == 1 { edge } else { 0xff3f3b29 },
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
