// Light is collected in world space before the camera samples the lit floor.
// Keep reflected light separate from the white center of the moving beam.
use crate::{game::*, material::*, math::*, render::*, world::World};
#[derive(Clone, Copy, Default)]
pub struct Lux {
    pub direct: f32,
    pub spill: f32,
    pub heat: f32,
}
// Most of the phone is in shadow. Precompute the exact unlit ramp
// once, so the full lighting calculation only runs inside a beam or flash.
const AMBIENT: [u32; 256] = {
    let mut ramp = [0; 256];
    let mut i = 0;
    while i < 256 {
        let value = 14. + (i as f32 - 128.) * 0.29;
        ramp[i] = rgb(value as u32, value as u32, (value + 4.) as u32);
        i += 1;
    }
    ramp
};
impl View {
    fn pool(&mut self, p: V, diameter: f32, power: f32) {
        self.radiate(p, diameter, power, false)
    }
    fn radiate(&mut self, p: V, diameter: f32, power: f32, warm: bool) {
        let r = diameter * self.scale;
        if !self.on(p, r) || power < 0.01 {
            return;
        }
        let inv = 1. / (r * r);
        let left = (p.x - r).max(0.) as usize;
        let right = ((p.x + r + 1.) as usize).min(self.width);
        for y in (p.y - r).max(0.) as usize..((p.y + r + 1.) as usize).min(self.height) {
            let dy = (y as f32 - p.y).powi(2);
            for x in left..right {
                let a = (1. - (dy + (x as f32 - p.x).powi(2)) * inv).max(0.);
                let l = &mut self.lux[y * self.width + x];
                if warm {
                    l.heat += power * a * a * a;
                } else {
                    l.spill += power * a * a * a;
                }
            }
        }
    }
    fn lamp(&mut self, world: &World, beam: Beam, player: bool, power: f32) {
        let p = self.pos(beam.apex());
        let range = (beam.range + 8.) * self.scale;
        if !self.on(p, range) {
            return;
        }
        let dir = beam.face.rot(self.axis);
        let slope = beam.slope * 1.085;
        let side = dir.perp() * slope;
        let a = p + (dir - side) * range;
        let b = p + (dir + side) * range;
        let x0 = p.x.min(a.x).min(b.x).max(0.) as usize;
        let y0 = p.y.min(a.y).min(b.y).max(0.) as usize;
        let x1 = ((p.x.max(a.x).max(b.x) + 1.) as usize).min(self.width);
        let y1 = ((p.y.max(a.y).max(b.y) + 1.) as usize).min(self.height);
        if x1 <= x0 || y1 <= y0 {
            return;
        }
        // Sample the instantaneous shadow boundary, including hinged doors.
        const N: usize = 256;
        let mut depths = [0.; N + 1];
        // Clip the beam frustum against the level once, then reuse only
        // local geometry for every ray in the penumbra.
        let source = beam.apex();
        let far = beam.range + 8.;
        let edge = beam.face.perp() * slope;
        let a = source + (beam.face - edge) * far;
        let b = source + (beam.face + edge) * far;
        let lo = v(source.x.min(a.x).min(b.x), source.y.min(a.y).min(b.y));
        let hi = v(source.x.max(a.x).max(b.x), source.y.max(a.y).max(b.y));
        let walls: Vec<_> = world
            .walls
            .iter()
            .filter(|w| w.hi.x >= lo.x && w.hi.y >= lo.y && w.lo.x <= hi.x && w.lo.y <= hi.y)
            .collect();
        let drums: Vec<_> = world
            .rocks
            .iter()
            .filter(|r| {
                r.live
                    && r.p.x + r.radius >= lo.x
                    && r.p.y + r.radius >= lo.y
                    && r.p.x - r.radius <= hi.x
                    && r.p.y - r.radius <= hi.y
            })
            .collect();
        let doors: Vec<_> = world
            .doors
            .iter()
            .filter(|d| (source - d.pivot).len2() < (far + d.len).powi(2))
            .map(|d| (d.pivot, d.end() - d.pivot))
            .collect();
        for (j, dist) in depths.iter_mut().enumerate() {
            let ray = (beam.face + edge * (2. * j as f32 / N as f32 - 1.)).unit();
            let mut length = far;
            for w in &walls {
                length = w.ray(source, ray, length);
            }
            for r in &drums {
                length = length.min(ray_circle(source, ray, r.p, r.radius));
            }
            for &(p, arm) in &doors {
                length = crate::world::door_ray(source, ray, length, p, arm);
            }
            *dist = length * self.scale;
        }
        for y in y0..y1 {
            let offset = y * self.width;
            let v0 = v(x0 as f32, y as f32) - p;
            let mut along = v0.dot(dir);
            let mut side = v0.dot(dir.perp());
            for x in x0..x1 {
                let t = along;
                let q = side;
                along += dir.x;
                side -= dir.y;
                if t < 6. || t > range || q.abs() > t * slope {
                    continue;
                }
                let u = q / (t * slope);
                let sample = (0.5 + u * 0.5) * N as f32;
                let j = (sample as usize).min(N - 1);
                let radius = (t * t + q * q).sqrt();
                let delta = depths[j + 1] - depths[j];
                let reach = if delta.abs() > 8. + 0.17 * depths[j] {
                    depths[j + usize::from(sample - j as f32 >= 0.5)]
                } else {
                    depths[j] + delta * (sample - j as f32)
                };
                if radius > reach + 1.5 {
                    continue;
                }
                let penumbra = ease((1. - u.abs()) * (t * slope * 0.35).min(8.5));
                let edge = ease((reach - radius + 1.5) * 0.33);
                let taper = 1. - ease((radius / range - 0.62) * 2.64);
                let core = 1. - u * u;
                let glow = (0.40 + 0.60 * core * core + 0.6 * (1. - ease(radius / 75.)))
                    * penumbra
                    * edge
                    * taper
                    * (1. - 0.30 * radius / range);
                let lux = &mut self.lux[offset + x];
                if player {
                    lux.direct += glow * power;
                } else {
                    lux.spill += glow * power;
                }
            }
        }
    }
    pub fn light_scene(&mut self, g: &Game) {
        self.lux.resize(self.pixels.len(), Lux::default());
        self.lux.fill(Lux::default());
        self.pool(self.pos(g.world.exit + v(34., 0.)), 123., 1.5);
        if g.death == 0. {
            if g.player.beast {
                self.pool(self.pos(g.player.p), 75., 0.036);
            } else {
                let lamp = g.player.lamp(&g.world);
                self.lamp(&g.world, lamp, true, 0.70);
                self.pool(self.pos(g.player.p), 51., 0.034);
                self.pool(self.pos(lamp.tip), 18., 0.15);
            }
        }
        for t in &g.traces {
            if t.flash && t.age < 0.106 {
                let bounce = ease(1. - t.age / 0.106);
                self.radiate(self.pos(t.start), 97., bounce * bounce * 0.59, true);
            }
        }
        for b in &g.guards {
            if b.state == State::Gone || !self.on(self.pos(b.p), 280.) {
                continue;
            }
            let lamp = b.lamp(&g.world);
            let focus = b.warning();
            let power = if g.player.beast {
                0.34 + focus * 0.70
            } else {
                0.26 + focus * 0.54
            };
            self.lamp(&g.world, lamp, false, power);
            self.pool(self.pos(lamp.tip), 15. + focus * 11., 0.18 + focus * 0.63);
        }
        for shot in &g.incoming {
            self.radiate(
                self.pos(shot.p),
                if shot.fan { 14. } else { 20. },
                if shot.fan { 0.27 } else { 0.39 },
                true,
            );
        }
        for s in &g.splashes {
            if s.age < 0.20 {
                self.pool(self.pos(s.p), 58., 0.19 * ease(1. - s.age / 0.20));
            }
        }
        for f in &g.fires {
            self.radiate(self.pos(f.p), 188., 2.1 * ease(1. - f.age / 0.89), true);
        }
        // Integrate the small penumbra of each moving lamp before shading.
        // Occluding surfaces and figures remain sharp.
        let width = self.width;
        let bottom = self.lux.len() - width;
        for (i, c) in self.pixels.iter_mut().enumerate() {
            let mut l = self.lux[i];
            if i >= width && i < bottom {
                let a = self.lux[i - 1];
                let b = self.lux[i + 1];
                let u = self.lux[i - width];
                let d = self.lux[i + width];
                l.direct = l.direct * 0.36 + (a.direct + b.direct + u.direct + d.direct) * 0.16;
                l.spill = l.spill * 0.36 + (a.spill + b.spill + u.spill + d.spill) * 0.16;
            }
            if l.direct + l.spill + l.heat == 0. {
                *c = AMBIENT[(*c & 255) as usize];
                continue;
            }
            // Charcoal in the ambient, chalk white under a lamp. The ridges
            // in the pigment only catch enough light to read inside the cone.
            let pigment = (*c & 255) as f32 - 128.;
            let light = l.direct * 0.95 + l.spill;
            // Keep detail in the floor where multiple flashlights cross.
            let knee = if g.player.beast { 0.95 } else { 0.67 };
            let key = (light.min(knee) + (light - knee).max(0.) * 0.16).min(knee + 0.18);
            let shade = (1. - key).max(0.);
            let stone = 14. + pigment * (0.29 + key * 1.28) + key * 188.;
            let hot = l.heat;
            *c = rgb(
                (stone + hot * 215.).clamp(0., 255.) as u32,
                (stone + hot * 131.).clamp(0., 255.) as u32,
                (stone + 4. * shade + hot * 62.).clamp(0., 255.) as u32,
            );
        }
    }
    pub fn exposure(&self, p: V) -> f32 {
        if !self.on(p, 0.) {
            return 0.;
        }
        let l = self.lux[p.y as usize * self.width + p.x as usize];
        (l.direct * 1.5 + l.spill * 0.8 + l.heat * 0.96).min(1.)
    }
}
