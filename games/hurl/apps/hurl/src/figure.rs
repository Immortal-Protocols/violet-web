// Orthographic close-up of the articulated runner. Coordinates on the rig
// are relative to its drifting centre. Elevation is resolved per sample,
// so a raised arm crosses the chest, a knee passes under the hip, etc.
use crate::{game::*, material::*, math::*, render::*};

#[derive(Clone, Copy, Default)]
struct Sample {
    z: f32,
    coverage: u32,
    ink: u32,
    grain: f32,
}
pub struct Figure {
    samples: Vec<Sample>,
    origin: V,
    pub(super) key: V,
    density: usize,
    pitch: usize,
    rows: usize,
    pub(super) fill: f32,
}
impl Default for Figure {
    fn default() -> Self {
        Self {
            samples: vec![],
            density: 1,
            pitch: 0,
            rows: 0,
            origin: O,
            key: O,
            fill: 0.,
        }
    }
}
impl Figure {
    pub(super) fn bounds(
        &mut self,
        center: V,
        tip: V,
        density: usize,
        extent: f32,
        stock: &Stock,
        heading: V,
    ) -> V {
        let k = density as f32;
        let corner = v(
            (center.x + (-extent).min(tip.x - 8.)) * k,
            (center.y + (-extent).min(tip.y - 8.)) * k,
        );
        let base = v(corner.x.floor(), corner.y.floor());
        self.origin = center - base * (1. / k);
        self.pitch = ((self.origin.x + extent.max(tip.x + 8.)) * k).ceil() as usize;
        self.rows = ((self.origin.y + extent.max(tip.y + 8.)) * k).ceil() as usize;
        self.density = density;
        self.samples
            .resize(self.pitch * self.rows, Sample::default());
        // Local pigment deforms the surface before the depth test. It
        // turns with the character and stays stable between animation frames.
        let step = v(heading.x, -heading.y) * (1. / k);
        let origin = (v(0.5, 0.5) - self.origin * k).rot(step);
        for (y, row) in self.samples.chunks_exact_mut(self.pitch).enumerate() {
            let mut st = origin + step.perp() * y as f32;
            for px in row {
                let grain = stock.tooth(st.x * 1.3, st.y * 1.3) * 0.88
                    + stock.tooth(st.x * 2.75 + 33., st.y * 2.75 - 14.) * 0.39;
                *px = Sample {
                    grain,
                    ..Sample::default()
                };
                st += step;
            }
        }

        base
    }
    // The front surface of a sequence of overlapping round cross sections.
    // The normal also carries through the round caps at the ends of the bone.
    pub(super) fn bone(&mut self, a: V, b: V, za: f32, zb: f32, ra: f32, rb: f32, color: u32) {
        let delta = b - a;
        let inv = 1. / delta.len2().max(0.001);
        let rate = self.density as f32;
        let unit = 1. / rate;
        let pad = ra.max(rb) + 1.35 + 1.3 * unit;
        let a = a + self.origin;
        let b = a + delta;
        let x0 = ((a.x.min(b.x) - pad) * rate).max(0.) as usize;
        let x1 = (((a.x.max(b.x) + pad) * rate) as usize).min(self.pitch);
        for y in ((a.y.min(b.y) - pad) * rate).max(0.) as usize
            ..(((a.y.max(b.y) + pad) * rate) as usize).min(self.rows)
        {
            let py = (y as f32 + 0.5) * unit - a.y;
            for x in x0..x1 {
                let diff = v((x as f32 + 0.5) * unit - a.x, py);
                let t = (diff.dot(delta) * inv).clamp(0., 1.);
                let across = diff - delta * t;
                let px = &mut self.samples[y * self.pitch + x];
                let grain = px.grain;
                let radius = ra + (rb - ra) * t;
                let r = radius + grain * (0.14 * radius).min(0.56);
                let fringe = 0.56 + unit * 0.74;
                let depth = r * r - across.len2();
                if depth <= -r * fringe {
                    continue;
                }
                let coverage = ((0.5 + depth / (2. * r * fringe)).clamp(0., 1.) * 256.) as u32;
                let rise = depth.max(0.12 * r * unit).sqrt();
                let z = za + (zb - za) * t + rise;
                if px.z >= z {
                    continue;
                }
                // Compress the light range over the rounded bones. A small
                // change in tone at grazing angles replaces the bright rims.
                let hollow = (1. - rise / r) * 12.;
                let lamp = self.fill * 128. + across.dot(self.key) * 3.2 / r;
                let tooth =
                    grain * 10. + 6. * ease((grain - 0.16) * 3.) - 8. * ease((-grain - 0.12) * 3.);
                let ink = tint(color, (lamp + tooth - hollow) as i32);
                let (ink, coverage) = if coverage < 256 && px.z > 0. {
                    (mix(px.ink, ink, coverage), px.coverage.max(coverage))
                } else {
                    (ink, coverage)
                };
                *px = Sample {
                    z,
                    ink,
                    coverage,
                    grain,
                };
            }
        }
    }
    pub(super) fn ball(&mut self, p: V, z: f32, r: f32, c: u32) {
        self.bone(p, p, z, z, r, r, c)
    }
    pub(super) fn composite(
        &self,
        dst: &mut [u32],
        width: usize,
        base: V,
        face: V,
        head: V,
        size: f32,
        lux: &[crate::light::Lux],
        ambient: f32,
        elevation: V,
    ) {
        let k = self.density as f32;
        let unit = 1. / k;
        let shadow = -face * (5.8 * size) + v(-1.4, 2.3) - elevation;
        let opacity = (91. + elevation.len() * 2.6).min(136.);
        let x0 = base.x as i32;
        let y0 = base.y as i32;
        let rows = dst.len() / width;
        for y in 0..self.rows {
            let sy = y0 + y as i32;
            if sy < 0 || sy >= rows as i32 {
                continue;
            }
            for x in 0..self.pitch {
                let sx = x0 + x as i32;
                if sx < 0 || sx >= width as i32 {
                    continue;
                }
                let index = sy as usize * width + sx as usize;
                let ix = y * self.pitch + x;
                let point = v((x as f32 + 0.5) * unit, (y as f32 + 0.5) * unit) - self.origin;
                let floor = point - shadow;
                let side = floor.dot(face.perp());
                let front = floor.dot(face);
                let weight = (side * side * 0.0023 + front * front * 0.0040) / (size * size);
                let mut under = dst[index];
                if weight < 1. {
                    let density = ease((1. - weight) * 1.18);
                    under = mix(under, 0xff0a080b, (density * opacity) as u32);
                }
                let px = self.samples[ix];
                if px.z == 0. {
                    dst[index] = under;
                    continue;
                }
                let z = px.z;
                // Sample the local beam at each visible surface point. In
                // particular, a shoulder can emerge before the whole body.
                let light = lux[sy as usize / self.density * (width / self.density)
                    + sx as usize / self.density];
                let key = (light.direct * 1.62 + light.spill * 1.06 + light.heat).min(1.);
                let pigment = mix(
                    0xff080810,
                    px.ink,
                    ((ambient + (1. - ambient) * key) * 256.) as u32,
                );
                let mut ink = mix(under, pigment, px.coverage);
                if z > 0. && z < 31. {
                    let dist = (point - head + self.key * size * 2.35).len2();
                    let shade = ease(1. - dist / (144. * size * size));
                    ink = mix(ink, 0xff171110, (shade * 39.) as u32);
                }
                dst[index] = ink;
            }
        }
    }
}
impl View {
    pub fn person(&mut self, p: &Player, time: f32, lamp: Beam) {
        let s = self.scale;
        let center = self.pos(p.p);
        let face = lamp.face.rot(self.axis);
        let d = face * s;
        let n = d.perp();
        let tip = self.pos(lamp.tip) - center;
        let draw = (lamp.tip - p.p).len();
        let reach = (draw - 10.4).clamp(8.6, 15.6);
        let kick = ease(p.recoil);
        let reload = (p.reload / REFILL * std::f32::consts::PI).sin();
        let stride = p.stride.sin() * p.pace;
        let lift = (p.stride * 2.).cos() * p.pace;
        let breath = (time * 3.8).sin() * (1. - p.pace);
        let walk = p.hips.rot(self.axis);

        let ambient = self.exposure(center);
        let model = &mut self.figure;
        let offset = model.bounds(center, tip, self.density, 27. * s, &self.stock, face);
        model.key = (v(0.35, -0.58) + face * (0.34 + kick * 0.55)).clamp(1.);
        model.fill = -0.004 + 0.055 * ambient + kick * 0.06;
        let trouser = 0xff70614c;
        let shin = 0xff5d503d;
        // With a vertical camera the crown occludes the spine and hips.
        // Feet move on opposite sides of the ground contact, independent
        // of the upper body's aim. At rest both heels sit under the shoulders.
        let sway = stride * 0.85;
        let rib = -d * (kick * 1.35 - 0.32 * lift - 0.23 * breath) + n * sway;
        let hips = -d * 1.85 + n * (stride * 0.46);
        let step_dir = walk * s;
        let travel = walk.dot(face).abs();
        for side in [-1., 1.] {
            let phase = p.stride.sin() * side;
            let recovery = (side * p.stride.cos()).max(0.) * p.pace;
            let footfall = phase * (1.28 - 0.28 * phase * phase);
            let stride_len = (5.8 + 5.4 * travel) * p.pace;
            let leg = hips + n * side * 4.0;
            let foot = hips + n * side * (6.7 + 0.6 * recovery)
                - d * (1.25 + 2.3 * side * (1. - p.pace) - p.pace * 2.45)
                + step_dir * (stride_len * footfall);
            let knee = leg.to(foot, 0.38) + d * (2.2 + 2.4 * recovery) + n * (side * 1.45);
            let heel = foot - d * (1.25 + 0.45 * recovery);
            let toe = foot + d * 3.1 + n * side * 0.82;
            let z = 3.1 + recovery * 2.2;
            let boot = 0xff302723;
            model.bone(heel - d * 0.68, toe, z, z, 2.82 * s, 2.52 * s, 0xff1b1718);
            model.bone(heel, toe, z + 0.86, z + 0.71, 2.58 * s, 2.38 * s, boot);
            model.bone(knee, foot, 11., z + 1., 3.34 * s, 2.28 * s, shin);
            model.bone(leg, knee, 15., 11.2, 4.07 * s, 3.63 * s, trouser);
        }
        // The supporting arm leads as the shoulders rotate about the spine.
        let shoulders = rib - d * 0.35;
        let sleeve = self.cream;
        let skin = 0xffdda36e;
        let leather = 0xff342d28;
        let vest = 0xff292631;
        model.bone(hips, rib, 15., 19., 7.5 * s, 9.1 * s, trouser);
        model.bone(
            hips - n * 5.7,
            hips + n * 5.7,
            18.,
            18.,
            2.18 * s,
            2.18 * s,
            0xff241f1b,
        );
        let back = shoulders - d * 5.4;
        // Relaxed shoulders counter-rotate across the hips. Individual
        // elbows bend when the arms come in and extend on the next beat.
        for side in [-1., 1.] {
            let shoulder = shoulders + n * (side * 11.22) - d * (side * (stride * 1.35 + 1.27));
            let hand = d * (reach + side * 0.65 - 1.12 * kick - reload * 2.)
                + n * (side * (2.1 + reload * 4.85) - 1.3);
            let elbow = shoulder
                + d * (5.75 - 1.85 * side - kick * 1.9 + lift * 0.28)
                + n * side * (1.2 + kick * 1.65);
            let cuff = shoulder.to(elbow, 0.84);
            model.bone(shoulder, elbow, 22., 19., 5.4 * s, 3.48 * s, sleeve);
            model.bone(elbow, hand, 19.3, 22., 3.32 * s, 1.96 * s, skin);
            model.bone(cuff, elbow, 21.8, 21.1, 3.62 * s, 3.42 * s, sleeve);
            let wrist = hand.to(elbow, 0.20);
            model.bone(wrist, hand, 22., 22.4, 2.09 * s, 2.5 * s, 0xffdfa874);
            model.ball(hand, 22.8, 2.5 * s, 0xffdfa874);
            model.bone(
                hand - d * 1.4 - n * side * 0.9,
                hand + d * 1.45 - n * side * 0.9,
                24.1,
                24.45,
                1.19 * s,
                0.91 * s,
                0xffdfa874,
            );
        }
        model.bone(
            shoulders - n * 10.6 + d * 1.2,
            shoulders + n * 10.6 - d * 1.2,
            23.,
            23.,
            5.64 * s,
            5.64 * s,
            sleeve,
        );
        model.bone(
            back - n * 3.9,
            back + n * 3.9,
            22.6,
            22.6,
            5.32 * s,
            5.32 * s,
            vest,
        );
        model.bone(
            shoulders - n * 5.4,
            shoulders + n * 5.4,
            24.2,
            24.2,
            5.56 * s,
            5.56 * s,
            vest,
        );
        for side in [-1., 1.] {
            let strap = shoulders + n * (side * 8.5) - d * (side * 1.0);
            model.bone(
                back - d * 0.72 + n * (side * 5.77),
                strap + d * 2.18,
                25.6,
                26.95,
                1.87 * s,
                1.47 * s,
                leather,
            );
            model.bone(
                strap - d * 1.35,
                strap + d * 0.24,
                28.,
                28.,
                0.93 * s,
                0.93 * s,
                0xffa3906d,
            );
            model.bone(
                strap - d * 1.21,
                strap + d * 0.12,
                28.6,
                28.6,
                0.58 * s,
                0.58 * s,
                0xff5b5040,
            );
        }
        // Open collar, neck, face, and the uneven hairline on the crown.
        let head = rib + d * (1.15 + 0.32 * lift + 0.21 * breath) + n * (0.33 + stride * 0.33);
        model.bone(
            head - d * 5. - n * 3.6,
            head - d * 5. + n * 3.6,
            28.,
            28.,
            3.3 * s,
            3.3 * s,
            sleeve,
        );
        model.ball(head - d * 2., 29., 4.9 * s, skin);
        model.ball(head + d * 1.95, 31.2, 5.81 * s, 0xffebb587);
        for side in [-1., 1.] {
            model.ball(
                head + n * side * 6.36 + d * 0.65,
                32.3,
                1.61 * s,
                0xffe3a073,
            );
        }
        model.ball(head + d * 7.05, 32.4, 1.64 * s, 0xffe6aa77);
        {
            let crown = head - d * 0.86;
            model.ball(crown, 34.6, 6.65 * s, 0xff261d1a);
            // Tapering overlapping locks follow the curve of the crown.
            for j in -3i32..=3 {
                let lane = j as f32;
                let width = 1.66 - 0.07 * lane.abs();
                let l = lane * 1.34;
                let run = (29. - l * l).max(0.).sqrt();
                let height = 41.2 - l * l * 0.087;
                let root = crown - d * (run * 0.66) + n * (l - 0.74);
                let bend = crown + d * (0.5 + 0.38 * lane - 0.13 * lane * lane) + n * (l - 0.11);
                let fringe = crown + d * (run + 0.42 - lane * 0.19) + n * (l + 1.04);
                let ink = tint(0xff291e19, if j % 2 == 0 { 2 } else { 5 });
                model.bone(
                    root,
                    bend,
                    height - 2.15,
                    height - 1.25,
                    0.94 * s,
                    width * s,
                    ink,
                );
                model.bone(
                    bend,
                    fringe,
                    height - 1.20,
                    height - 3.12,
                    width * s,
                    0.94 * s,
                    ink,
                );
            }
        }
        // The projected tip also anchors the light, including during a turn.
        let gun = p.gun;
        {
            // Compact two-hand pose, with a distinct light on the free wrist.
            let wrist = d * (draw - 11.1).max(6.) + n * (0.9 + reload * 3.6);
            let nose = tip - d * (draw * 0.25).min(6.35);
            let body = match gun {
                Gun::Whisper => 0xff373842,
                Gun::Fan => 0xff71352a,
                Gun::Lance => 0xff5d594b,
            };
            model.bone(wrist, nose, 25.1, 25.1, 2.28 * s, 2.11 * s, 0xff17171b);
            model.bone(wrist, nose, 26.3, 26.5, 1.74 * s, 1.54 * s, body);
            model.bone(
                wrist - n * 1.24,
                nose - n * 1.08,
                27.1,
                27.35,
                0.46 * s,
                0.43 * s,
                0xff635c59,
            );
            model.bone(
                nose + d * 0.45,
                tip,
                26.4,
                26.4,
                1.5 * s,
                1.43 * s,
                0xff15151b,
            );
            model.bone(
                nose + d * 0.78 - n * 0.64,
                tip - n * 0.58,
                27.59,
                27.59,
                0.28 * s,
                0.32 * s,
                0xff393640,
            );
            let lamp_end = d * (draw - 6.7).max(5.) - n * (3.7 + reload * 4.8);
            model.bone(
                lamp_end - d * 4.4,
                lamp_end,
                25.4,
                25.5,
                1.57 * s,
                2.08 * s,
                0xff292a31,
            );
            model.ball(lamp_end + d * 0.6, 26.1, 1.8 * s, 0xffdfebf4);
            model.ball(lamp_end + d * 1.3, 27.2, 1.24 * s, 0xffffffff);
        }
        model.composite(
            &mut self.pixels,
            self.width * self.density,
            offset,
            face,
            head,
            s,
            &self.lux,
            0.68,
            O,
        );
    }
}

impl View {
    // The hands and feet are planted by the physics step. Shoulders
    // move over the leading knuckle and the pelvis follows the spine.
    pub fn creature(&mut self, p: &Player, time: f32) {
        let action = p.leap;
        let lift = action.lift;
        let compression = action.curl;
        let swiping = action.slice;
        let swing = if swiping > 0. {
            (swiping * std::f32::consts::PI).sin()
        } else {
            0.
        };
        let shadow = self.pos(p.p);
        let pace = p.pace.clamp(0., 1.);
        let stride = p.stride;
        let pulse = (stride + 0.38).sin() * pace;
        let coil = (0.5 + 0.5 * (stride * 2. - 1.2).cos()) * pace;
        let bound = (0.5 + 0.5 * (stride * 2. + 0.7).cos()) * pace;
        let wall = action.wall.map_or(O, |w| w.normal.rot(self.axis));
        let brace = action.brace;
        let handhold = action.grip;
        let extension = action.reach;
        let breath = (time * 3.3).sin() * (1. - pace);
        let torque = if action.paired {
            0.
        } else {
            action.hand * (swiping * 2. - 1.) * swing
        };
        let forward = p.face.rot(self.axis);
        let roll = -0.092 * pulse + action.lean * 0.27 + torque * 0.68;
        let axis = forward.rot(V::dir(roll));
        let hipdir = p.hips.rot(self.axis);
        let flex = axis.perp().dot(hipdir) * pace;
        let trail = axis.turn(hipdir, 0.45 + 0.31 * lift + 0.35 * pace);
        // The cast shadow stays on the floor. Most of the readable
        // height is in the outstretched spine and the folding hind legs.
        let height = (v(-1.65, -8.9) * lift + v(0., -0.88) * bound) * self.scale;
        // Sink towards the stone at impact, then unfold around fixed
        // contacts as the torso turns back out into the room.
        let contact = if action.bound.is_some() {
            (1.8 - 3.8 * action.crush) * self.scale
        } else {
            1.4
        };
        let center = shadow + height + wall * (brace * contact);
        let anchor = action
            .wall
            .filter(|_| action.bound.is_some() && brace > 0.)
            .map(|w| {
                let correction = (self.pos(w.plant) - shadow).clamp(10. * self.scale);
                shadow - center - wall * (17.5 * self.scale) + correction
            });
        let fac = self.scale * (1. + lift * 0.099 - compression * 0.028 + bound * 0.014);
        let s = fac * 0.89;
        let d = axis * s;
        let n = d.perp();
        let rump = trail * s;
        let waist = -rump * (13.4 + extension * 4.6 - compression * 3.9 - coil * 2.2 + bound * 1.9)
            + n * (1.81 * pulse - 4.8 * flex - action.lean * 3.5);
        let shoulder = d
            * (2.45 + 1.53 * bound - coil * 1.7 + 0.49 * breath + extension * 4.3
                - compression * 5.3
                + swing * 3.54
                + action.crush * 2.8)
            + n * (torque * 5.7 - pulse * 1.9 + flex * 1.6 + action.lean * 2.3);
        let angle = |phase: f32| {
            let travel = ease((1. - phase) * 1.42);
            if action.paired {
                1.16 - 1.07 * travel
            } else if action.attack == Attack::Hook {
                -0.95 + 2.33 * travel
            } else if action.attack == Attack::Pass {
                1.43 - 2.92 * travel
            } else {
                1.22 - 2.44 * travel
            }
        };
        let ambient = self.exposure(center);
        // Very short trails follow the actual three fingertips. Sample
        // recent orientations, with a separate turning radius per claw.
        if swiping > 0.19 && swiping < 0.91 {
            for side in [-1., 1.] {
                if !action.paired && side != action.hand {
                    continue;
                }
                for j in [-1., 0., 1.] {
                    let mut last = None;
                    for t in (0..=10).rev() {
                        let f = t as f32 * 0.1;
                        let phase = (swiping + f * 0.236).min(1.);
                        let past = angle(phase) * side;
                        let heading = axis.rot(V::dir(past));
                        let tip = center
                            + shoulder
                            + heading * s * (31.1 + 2.25 * j)
                            + heading.perp() * j * s;
                        if let Some(prior) = last {
                            let power = ease((swiping - 0.19) / 0.26);
                            let color = mix(0xff616576, 0xfffffdf0, ((1. - f) * 241.) as u32);
                            self.volume(
                                prior,
                                tip,
                                0.12 + 0.59 * power * (1. - f),
                                0.19 + 0.62 * power * (1. - f),
                                color,
                                0.35,
                            );
                        }
                        last = Some(tip);
                    }
                }
            }
        }
        let planted = p.paws.map(|paw| self.pos(paw.at) - center);
        let m = &mut self.figure;
        let base = m.bounds(center, O, self.density, 46. * fac, &self.stock, axis);
        m.key = v(-0.56, -0.82);
        m.fill = 0.01 * ambient + lift * 0.018;
        // Cold shadows beneath chalk-white shoulder tufts and dark pads.
        let hide = 0xffdfdfe0;
        let mane = 0xfff7f6ef;
        let shade = 0xff7e828d;
        let leather = 0xff51535c;
        let ivory = 0xfffffbed;
        m.bone(waist, shoulder, 10., 15., 7.9 * s, 11.8 * s, shade);
        for side in [-1., 1.] {
            let j = usize::from(side > 0.);
            let hand = p.paws[j];
            let foot = p.paws[j + 2];
            let fore = hand.weight * (1. - extension) * (1. - handhold);
            let hind = foot.weight * (1. - extension) * (1. - handhold);
            let up = foot.up * hind;
            let raised = hand.up * fore;
            let palm = planted[j];
            let sole = planted[j + 2];
            let front = (palm.dot(axis) / s - 12.).clamp(-15., 15.) * fore;
            let back = (sole.dot(trail) / s + 16.).clamp(-13., 13.) * hind;
            let wallside = (-wall.dot(axis.perp()) * side * 2.).clamp(0., 1.) * brace;
            let hip = waist + rump.perp() * side * 3.36;
            let knee = hip
                + rump.perp() * side * (6.75 - lift * 1.62 + up * 1.91)
                + rump * (2.35 + back * 0.31 + compression * 3.6 + up * 4.2);
            let mut heel = rump.perp() * side * (6.41 + up * 3.)
                - rump
                    * (17.75 - back - 4.4 * up + extension * 8.7
                        - compression * 5.
                        - handhold * 5.);
            // The shins tuck on descent. One rear foot pushes off the wall.
            heel = heel.to(sole + rump * (up * 2.1), hind);
            let edge = if axis.dot(wall.perp()) > 0. {
                wall.perp()
            } else {
                -wall.perp()
            };
            let toe = anchor.map_or(-wall * 14.3 - axis * 10. - height, |pin| {
                pin + (wall * 0.64 - edge * 10.2) * self.scale
            });
            heel = heel.to(toe, wallside);
            m.bone(heel, knee, 4. + up * 4., 7.8, 3.1 * s, 5.3 * s, leather);
            m.bone(
                waist + n * side * 2.9,
                knee,
                9.4,
                9.,
                5.4 * s,
                4.8 * s,
                hide,
            );
            for j in [-1., 0., 1.] {
                m.bone(
                    heel + n * 1.64 * j,
                    heel - rump * 3.7 + rump.perp() * 2.1 * j,
                    5.,
                    4.,
                    1.22 * s,
                    0.84 * s,
                    0xffb0b1bb,
                );
            }
            let joint = shoulder + n * side * (11.5 + breath * 0.37 - compression * 1.1)
                - d * (torque * side * 4. - front * 0.26);
            let arm = (action.paired || side == action.hand) && swiping > 0.;
            let tuck = handhold;
            let stem = joint
                + n * side * (6.8 + raised * 3.5 + compression * 2.1 - extension * 5.5)
                + d * (0.65 + front * 0.52 + extension * 9.6 - raised * 3.6 - tuck * 1.45);
            let mut grip = n
                * side
                * (17.6 - compression * 3.7 - extension * 7.7 - tuck * 6.3 + raised * 1.35)
                + d * (14.65 + front + extension * 14.2 - compression * 7.3 + tuck * 2.7
                    - raised * 5.5);
            grip = grip.to(palm - d * raised * 1.95, fore);
            let catch = anchor.map_or(-wall * 16.8 + edge * 7.8 - height, |pin| {
                pin + (edge * 8.2 - wall * 1.65) * self.scale
            });
            grip = grip.to(catch, wallside);
            let swipe_angle = angle(swiping) * side;
            let sweep = axis.rot(V::dir(swipe_angle));
            let arc = if arm { swing.sqrt() } else { 0. };
            let wrist = grip.to(shoulder + sweep * 24. * s, arc);
            let elbow = stem.to(joint + sweep * (11. * s) + n * side * 1.25, arc);
            let z = 5. + raised * 10. + extension * 12. + arc * 32. + tuck * 9. + wallside * 12.;
            m.bone(joint, elbow, 16., 13. + arc * 13., 7.4 * s, 5.6 * s, hide);
            m.bone(elbow, wrist, 13. + arc * 13., z, 5.94 * s, 4.7 * s, shade);
            m.bone(
                elbow.to(wrist, 0.14),
                wrist,
                15. + arc * 14.,
                z + 1.8,
                5.12 * s,
                3.36 * s,
                hide,
            );
            m.ball(wrist, z + 2.2, 4.91 * s, leather);
            let fingers = d
                .rot(V::dir(-side * (0.42 + tuck * 0.34)))
                .to(sweep * s, arc)
                .to(
                    if anchor.is_some() {
                        (edge - wall * 0.32).unit() * s
                    } else {
                        edge * s
                    },
                    wallside,
                );
            for j in [-1., 0., 1.] {
                let heading = fingers.rot(V::dir(0.18 * j));
                let base = wrist + fingers.perp() * j * 2.44;
                let knuckle = base + heading * 3.7;
                let fang = knuckle + heading * (3.74 - j.abs() * 0.7);
                m.bone(
                    base,
                    knuckle,
                    z + 4.,
                    z + 3.,
                    1.83 * s,
                    1.43 * s,
                    0xffacaeb9,
                );
                m.bone(knuckle, fang, z + 3., z + 2.4, 1.22 * s, 0.64 * s, ivory);
                m.bone(
                    fang,
                    fang + heading * 1.33 - heading.perp() * side * 0.83,
                    z + 2.45,
                    z + 1.6,
                    0.71 * s,
                    0.18 * s,
                    ivory,
                );
            }
            m.bone(
                shoulder + n * (side * 2.),
                joint,
                18.6,
                19.7,
                7.3 * s,
                7.6 * s,
                mane,
            );
            m.bone(
                joint - d * 2.,
                waist + n * side * 5.,
                20.3,
                13.8,
                5.5 * s,
                3.62 * s,
                hide,
            );
            for j in 0..3 {
                let a = joint + n * side * (j as f32 - 1.) * 3.2 - d * (j as f32 * 0.65);
                let b = a - d * (8.7 - j as f32 * 1.57) + n * (side * 1.54);
                m.bone(
                    a,
                    b,
                    23.,
                    17.,
                    2.94 * s,
                    0.36 * s,
                    if j == 1 { ivory } else { hide },
                );
            }
        }
        m.bone(waist, shoulder - d * 3., 15., 22., 4. * s, 7. * s, hide);
        m.bone(
            waist - d * 2.,
            shoulder - d * 2.,
            17.2,
            23.6,
            1.9 * s,
            3.2 * s,
            mane,
        );
        let h = shoulder + d * (7.1 + breath * 0.5 - lift * 0.7 + action.crush * 1.85)
            - n * (torque * 2.4 + axis.perp().dot(trail) * 2.5 + roll * 4.9);
        m.ball(h, 24., 8.1 * s, leather);
        m.bone(
            h - d * 1.2,
            h - d * 9.,
            27.5,
            25.4,
            6.8 * s,
            2.46 * s,
            0xffb7b8c0,
        );
        // Broken, swept locks run back from the brow. They are volumes
        // on the same rig as the crown and lift with it during a pounce.
        for side in [-1., 1.] {
            for i in 0..4 {
                let f = i as f32;
                let a = h + n * side * (1. + f * 1.34) + d * (2.7 - f * 0.57);
                let b = a - d * (8.4 - 1.01 * f + breath * 0.26) + n * side * (1.18 + 0.48 * f);
                m.bone(
                    a,
                    b,
                    30.,
                    28. - 0.27 * f,
                    2.04 * s,
                    0.28 * s,
                    if i % 2 == 0 { mane } else { hide },
                );
            }
        }
        m.ball(h + d * 5.4, 28., 4.97 * s, 0xff45444e);
        for side in [-1., 1.] {
            let eye = h + d * 5.8 + n * 4.15 * side;
            m.ball(h + n * 7.43 * side, 25.4, 2.16 * s, shade);
            m.bone(
                eye - n * side * 0.95,
                eye + n * side * 0.89 - d * 0.49,
                32.,
                32.,
                0.93 * s,
                0.78 * s,
                0xff16151c,
            );
            m.bone(
                h + d * 4.12 + n * side * 1.27,
                h + d * 1.44 + n * side * 6.,
                31.6,
                30.,
                1.63 * s,
                2.38 * s,
                0xfff1f0e9,
            );
            m.ball(h + d * 8.12 + n * 1.17 * side, 32.6, 0.89 * s, 0xff100f17);
            m.bone(
                h + d * 8.15 + n * side * 3.66,
                h + d * 11.1 + n * side * 2.65,
                29.,
                27.,
                1.1 * s,
                0.18 * s,
                ivory,
            );
        }
        m.composite(
            &mut self.pixels,
            self.width * self.density,
            base,
            axis,
            h,
            s,
            &self.lux,
            0.825,
            center - shadow,
        );
    }
}
