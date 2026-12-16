//! Sparse grass and cold watercolour paper. Only world data goes into the
//! cached patches. Crossing a patch boundary cannot change a mark or a blade.
use crate::{ink::*, range::*};
use violet::Canvas;
pub const PAPER: [u32; 8] = [
    0xffaaa9ac, 0xffa8a8ab, 0xffa1a1a3, 0xffababaf, 0xffa5a5a8, 0xffa2a2a6, 0xffaeadaf, 0xffa8a8aa,
];
const T: i32 = 384;
pub fn field(seed: u32, wave: u32) -> usize {
    // The step is coprime to eight. Every ride visits all eight sheets.
    ((seed & 7).wrapping_add((wave - 1).wrapping_mul(1 + 2 * ((seed >> 11) & 3))) & 7) as usize
}
fn key(x: i32, y: i32, seed: u32) -> u32 {
    noise((x as u32).wrapping_mul(73856093) ^ (y as u32).wrapping_mul(19349663) ^ seed) & 0xffffff
}
fn value(x: f32, y: f32, seed: u32) -> f32 {
    let u = x.floor() as i32;
    let v = y.floor() as i32;
    let fx = x - u as f32;
    let fy = y - v as f32;
    let a = fx * fx * (3. - 2. * fx);
    let b = fy * fy * (3. - 2. * fy);
    let n = |i, j| (key(u + i, v + j, seed) & 65535) as f32 / 65535. - 0.5;
    (n(0, 0) * (1. - a) + n(1, 0) * a) * (1. - b) + (n(0, 1) * (1. - a) + n(1, 1) * a) * b
}
pub fn tint(c: u32, d: i32) -> u32 {
    let ch = |s: u32| ((((c >> s) & 255) as i32 + d).clamp(0, 255) as u32) << s;
    0xff000000 | ch(16) | ch(8) | ch(0)
}
const SIDE: usize = (T / 8 + 1) as usize;
fn tone(c: &mut Canvas, k: usize, ox: i32, oy: i32, seed: u32) {
    let mut height = [0f32; SIDE * SIDE];
    for y in 0..SIDE {
        for x in 0..SIDE {
            let a = (ox + x as i32 * 8) as f32;
            let b = (oy + y as i32 * 8) as f32;
            let h = value(a / 445., b / 399., seed) * 1.17
                + value(a / 314., b / 85., seed ^ 532) * 0.41
                + value(a / 55., b / 38., seed ^ 85) * 0.12;
            height[y * SIDE + x] = h
        }
    }
    let pal = PAPER[k];
    let mut lut = [0u32; 256];
    for (i, v) in lut.iter_mut().enumerate() {
        *v = tint(pal, i as i32 - 128)
    }
    for (y, line) in c.px.chunks_exact_mut(T as usize).enumerate() {
        let j = y / 8 * SIDE;
        let v = (y % 8) as f32 * 0.125;
        let mut salt = key(ox, oy + y as i32, seed);
        for (i, span) in line.chunks_exact_mut(8).enumerate() {
            let a = height[j + i] * (1. - v) + height[j + SIDE + i] * v;
            let b = height[j + i + 1] * (1. - v) + height[j + SIDE + i + 1] * v;
            for (x, pix) in span.iter_mut().enumerate() {
                salt = salt.wrapping_mul(1664525).wrapping_add(1013904223);
                let grain = (salt >> 24) as i32 + ((salt >> 9) & 255) as i32 - 255;
                let f = a + (b - a) * x as f32 * 0.125;
                let d = 128 + (f * 29.) as i32 + grain / 8;
                *pix = lut[d.clamp(0, 255) as usize]
            }
        }
    }
}
#[derive(Default)]
pub struct Atlas {
    under: Vec<u32>,
    night_paper: Wash,
    cells: Vec<((i32, i32), Canvas)>,
    theme: Option<(usize, u32)>,
}
impl Atlas {
    pub fn paint(&mut self, c: &mut Canvas, f: &Fight, motion: bool) {
        let offset = crate::dirt::offset(f, motion);
        let seed = f.t.seed ^ f.t.wave.wrapping_mul(31337);
        self.blit(c, f.ground, seed, -offset.0 as i32, -offset.1 as i32);
        let mut frame = Pen::new(c);
        let mut field = frame.at(offset.0, offset.1, ZOOM);
        crate::prairie::rail(&mut field, f);
        wind(&mut field, f);
        crate::homestead::fields(&mut field, f);
        let stones = crate::monument::prepare(&mut field, f, motion);
        let night = f.dark();
        if night > 0. {
            // Include permanent buildings in both paper passes. Their own
            // hatching must never print through the roof in the dark.
            for (id, a) in crate::prairie::RANCH.iter().enumerate() {
                if a.on_screen(f.camera, 735.) {
                    crate::homestead::pump(&mut field, f, id);
                    crate::homestead::cabin(&mut field, f, id)
                }
            }
            for site in &stones {
                site.surface(&mut field)
            }
            self.under.clear();
            self.under.extend_from_slice(&c.px)
        }
        crate::action::compose(&mut Pen::new(c), f, motion, &stones);
        if night > 0. {
            veil_cached(c, &self.under, f, offset, &mut self.night_paper)
        }
        crate::plant::close(c, &mut self.under, f, offset, motion);
    }
    pub fn blit(&mut self, c: &mut Canvas, k: usize, seed: u32, x: i32, y: i32) {
        if self.theme != Some((k, seed)) {
            self.cells.clear();
            self.theme = Some((k, seed))
        }
        let a = x.div_euclid(T);
        let b = y.div_euclid(T);
        let dx = (x + 719).div_euclid(T);
        let dy = (y + 1599).div_euclid(T);
        self.cells
            .retain(|((u, v), _)| *u >= a && *v >= b && *u <= dx && *v <= dy);
        for j in b..=dy {
            for i in a..=dx {
                let id = (i, j);
                let slot = if let Some(n) = self.cells.iter().position(|(loc, _)| *loc == id) {
                    n
                } else {
                    let mut tile = Canvas::new(T as _, T as _);
                    tone(&mut tile, k, i * T, j * T, seed);
                    let mut q = Pen::new(&mut tile);
                    let mut p = q.at((-i * T) as f32, (-j * T) as f32, 1.);
                    relief(&mut p, k, i * T, j * T, seed);
                    self.cells.push((id, tile));
                    self.cells.len() - 1
                };
                let tile = &self.cells[slot].1;
                let left = i * T - x;
                let top = j * T - y;
                let u = left.max(0);
                let w = ((left + T).min(720) - u) as usize;
                for v in top.max(0)..(top + T).min(1600) {
                    let start = (v * 720 + u) as usize;
                    let off = ((v - top) * T + u - left) as usize;
                    c.px[start..start + w].copy_from_slice(&tile.px[off..off + w])
                }
            }
        }
    }
}
fn relief(p: &mut Pen, k: usize, ox: i32, oy: i32, seed: u32) {
    let base = PAPER[k];
    // Rows of interrupted graphite hatching, painted in loose tapering drifts.
    for j in (oy - 147).div_euclid(203)..=(oy + T + 147).div_euclid(203) {
        for i in (ox - 200).div_euclid(260)..=(ox + T + 200).div_euclid(260) {
            let n = key(i, j, seed);
            if n % 4 == 0 {
                continue;
            }
            let x = (i * 260) as f32 + rnd(n) * 203.;
            let y = (j * 203) as f32 + rnd(n + 1) * 174.;
            let w = 83. + rnd(n + 3) * 134.;
            let theta = (rnd(n + 4) - 0.52) * 0.48;
            let v = 3. + rnd(n + 12) * 19.;
            let col = tint(base, -(43 + (rnd(n + 22) * 51.) as i32));
            let mut q = p.pose(x, y, 1., 1., theta);
            for b in 0..(v * w / 29.) as u32 {
                let h = n + 15 + b * 7;
                let u = rnd(h) * 2. - 1.;
                let l = 1. - u.abs() * 0.76;
                let x = w * u * 0.62;
                let y = v * (rnd(h + 1) * 2. - 1.) * l + 3.3 * (x / 24.).sin();
                let size = 3.1 + (5. + rnd(h + 2) * 21.) * l;
                let tilt = (rnd(h + 3) * 0.74 + 0.05) * size;
                let c = if b % 4 == 0 { tint(base, -26) } else { col };
                q.poly(
                    &[(x - 1.32, y), (x + tilt, y - size), (x + 1.04, y - 1.)],
                    c,
                    0.,
                    0,
                );
                if b % 9 == 0 {
                    q.l(x - 4., y + 2., x - 7., y - size * 0.51, 1.24, col)
                }
            }
        }
    }
    for j in (oy - 50).div_euclid(110)..=(oy + T + 50).div_euclid(110) {
        for i in (ox - 50).div_euclid(110)..=(ox + T + 50).div_euclid(110) {
            let n = key(i, j, seed ^ 551);
            let x = (i * 110) as f32 + rnd(n) * 105.;
            let y = (j * 110) as f32 + rnd(n + 2) * 106.;
            for b in 0..n % 5 {
                let dx = x + 31. * rnd(n + b * 8);
                let dy = y - 16. * rnd(n + b * 8 + 3);
                p.l(
                    dx,
                    dy,
                    dx + rnd(n + b + 4) * 6.,
                    dy - 1.42,
                    0.89 + rnd(n + b + 35),
                    tint(base, -68),
                )
            }
        }
    }
}
pub fn wind(p: &mut Pen, f: &Fight) {
    let a = (f.camera.0 / 205.).floor() as i32;
    let b = (f.camera.1 / 205.).floor() as i32;
    for j in b - 6..=b + 6 {
        for i in a - 4..=a + 4 {
            let n = key(i, j, f.t.seed ^ 150);
            if n % 7 == 1 {
                continue;
            }
            let root = V(
                i as f32 * 205. + rnd(n) * 178.,
                j as f32 * 205. + rnd(n + 71) * 172.,
            );
            if !root.on_screen(f.camera, 78.) {
                continue;
            }
            let v = root - f.hero - crate::plant::BOOTS;
            let bend = (1. - v.len() / 89.).max(0.) * v.0.signum();
            let phase = f.time * 2.45 - root.0 * 0.015 + root.1 * 0.006;
            let gust = phase.sin() * 0.53 + (phase * 1.73 - 1.2).sin() * 0.18 + 0.17;
            let scale = 0.55 + 0.66 * rnd(n + 41);
            let count = 8 + n % 12;
            for k in 0..count {
                let h = n + 27 * k;
                let off = rnd(h + 21) - 0.5;
                let x = root.0 + off * 78. * scale;
                let y = root.1 - off * 9. + 6. * rnd(h + 43);
                let height = (16. + rnd(h + 27) * 26.) * scale * (1. - off.abs() * 0.77);
                let lean = gust + 0.71 * off + 0.13 * (phase * 2.3 + k as f32 * 0.66).sin() + bend;
                let tip = (x + lean * height, y - height * (1. - lean.abs() * 0.18));
                let center = (x + lean * height * 0.16, y - height * 0.57);
                let c = tint(PAPER[f.ground], -(36 + (h % 73) as i32));
                p.quad((x, y), center, tip, 1.42, c);
                if k % 3 == 0 {
                    p.quad((x - 1., y), center, (tip.0 + 1., tip.1 + 3.), 1.15, c);
                    p.l(tip.0, tip.1, tip.0 + lean * 4.4, tip.1 - 2.8, 2.3, c)
                }
            }
        }
    }
}
fn edge(v: f32) -> f32 {
    use crate::graphite::smooth;
    0.50 * smooth(0.932, 1.047, v) + 0.35 * smooth(0.75, 1.17, v) + 0.15 * smooth(0.32, 1.51, v)
}
fn mix(a: u32, b: u32, t: u32) -> u32 {
    let rb = 0xff00ff;
    let gr = 0x00ff00;
    let c = 256 - t;
    0xff000000
        | ((((a & rb) * c + (b & rb) * t) >> 8) & rb)
        | ((((a & gr) * c + (b & gr) * t) >> 8) & gr)
}
#[derive(Default)]
struct Wash {
    ground: Option<usize>,
    levels: Vec<u32>,
}
// Most pixels on a sheet differ from their base colour by a single grey
// offset. Tabulate their exact ink mix by tone and light distance. Dynamic
// ink, objects and shadows keep the full foreground / background treatment.
const BANDS: usize = 448;
fn paper_levels(cache: &mut Wash, ground: usize, dusk: &[u32; 256], wash: &[u32; 256]) {
    if cache.ground == Some(ground) {
        return;
    }
    cache.ground = Some(ground);
    cache.levels.resize((BANDS + 1) * 256, 0);
    let paper = PAPER[ground];
    for g in 0..256 {
        let tone = tint(paper, g as i32 - ((paper >> 8) & 255) as i32);
        let moon = mix(tone, wash[g], 224);
        let grain = ((g % 17) as f32 - 8.) * 0.0035;
        for i in 0..=BANDS {
            let soft = edge(0.16 + i as f32 / 320. + grain);
            cache.levels[i * 256 + g] = mix(moon, dusk[g], (soft * 256.) as u32);
        }
    }
}
#[cfg(test)]
pub fn veil(c: &mut Canvas, under: &[u32], f: &Fight, offset: V) {
    veil_cached(c, under, f, offset, &mut Wash::default())
}
fn veil_cached(c: &mut Canvas, under: &[u32], f: &Fight, offset: V, cache: &mut Wash) {
    let intensity = f.dark();
    let middle = f.hero * ZOOM + offset;
    let r = f.light_radius() * ZOOM * (1. + (1. - intensity) * 1.58);
    let a = (intensity * 256.) as u32;
    let mut xx = [0f32; 720];
    let t = f.time;
    for (i, v) in xx.iter_mut().enumerate() {
        let dx = (i as f32 - middle.0) / r;
        *v = dx * dx
            + 0.048 * (dx * 11. + t * 0.69).sin()
            + 0.019 * (dx * 35. - t * 0.48).cos()
            + 0.009 * (dx * 85. + t * 0.28).sin()
            + 0.003 * (dx * 278.).sin()
    }
    let mut dusk = [0u32; 256];
    let mut wash = [0u32; 256];
    for i in 0..256 {
        let k = i as i32;
        dusk[i] = tint(0xff2f2f31, ((k - 166) * 3) / 4);
        wash[i] = tint(0xffc7c7ca, ((k - 166) as f32 * 1.21) as i32)
    }
    let mut shades = [0u32; 256];
    let fast = a == 256;
    if fast {
        paper_levels(cache, f.ground, &dusk, &wash);
        let paper = PAPER[f.ground];
        for (g, value) in shades.iter_mut().enumerate() {
            *value = tint(paper, g as i32 - ((paper >> 8) & 255) as i32);
        }
    }
    for (j, row) in c.px.chunks_exact_mut(720).enumerate() {
        let dy = (j as f32 - middle.1) * 0.86 / r;
        let yy = dy * dy
            + 0.031 * (dy * 9. + t * 0.47).sin()
            + 0.019 * (dy * 25. + t * 0.6).sin()
            + 0.012 * (dy * 64. - t * 0.5).sin()
            + 0.005 * (dy * 221.).cos();
        let base = &under[j * 720..(j + 1) * 720];
        for (i, pix) in row.iter_mut().enumerate() {
            let v = xx[i] + yy;
            let g = (base[i] >> 8 & 255) as usize;
            if fast && *pix == base[i] && *pix == shades[g] {
                let band = (((v - 0.16) * 320. + 0.5) as usize).min(BANDS);
                *pix = cache.levels[band * 256 + g];
                continue;
            }
            let lit = (*pix >> 8 & 255) as usize;
            let moon = mix(*pix, wash[lit], a * 7 / 8);
            if v < 0.19 {
                *pix = moon;
                continue;
            }
            // A wide shoulder, then carbon silhouettes past the edge.
            let trace = (g as i32 - lit as i32).max(0) as u32;
            let ghost = tint(dusk[g], -((trace * 52 / 255).min(39) as i32));
            let outside = if a == 256 { ghost } else { mix(*pix, ghost, a) };
            if v >= 1.55 {
                *pix = outside;
                continue;
            }
            let grain = ((g % 17) as f32 - 8.) * 0.0035;
            let soft = edge(v + grain);
            *pix = mix(moon, outside, (soft * 256.) as u32);
        }
    }
}
