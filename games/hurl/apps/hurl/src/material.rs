use crate::math::*;

// Each entry represents a sample of solid pigment. The strata have separate
// transfer curves for the floor and the rubble.
pub struct Stock {
    pub pixels: Vec<u32>,
    pub rough: Vec<f32>,
}
// One horizontal period exceeds even the widest viewport.
pub const STRIDE: usize = 1024;
pub const ROWS: usize = 512;
pub const AREA: usize = STRIDE * ROWS;
pub const fn rgb(r: u32, g: u32, b: u32) -> u32 {
    0xff000000 | (r << 16) | (g << 8) | b
}
pub fn tint(c: u32, n: i32) -> u32 {
    let ch = |s: u32| ((((c >> s) & 255) as i32 + n).clamp(0, 255)) as u32;
    rgb(ch(16), ch(8), ch(0))
}
#[inline]
pub fn mix(a: u32, b: u32, amt: u32) -> u32 {
    const M: u32 = 0x00ff00ff;
    let rest = 256 - amt;
    0xff000000
        | ((((a & M) * rest + (b & M) * amt) >> 8) & M)
        | ((((a & 0xff00) * rest + (b & 0xff00) * amt) >> 8) & 0xff00)
}
fn field(grid: &[f32], x: usize, y: usize, s: usize) -> f32 {
    let n = STRIDE / s;
    let ix = x / s;
    let iy = y / s;
    let at = |i: usize, j: usize| grid[(j % (ROWS / s)) * n + i % n];
    let fx = ease((x % s) as f32 / s as f32);
    let fy = ease((y % s) as f32 / s as f32);
    let a = at(ix, iy);
    let b = at(ix + 1, iy);
    let c = at(ix, iy + 1);
    let d = at(ix + 1, iy + 1);
    (a + (b - a) * fx) * (1. - fy) + (c + (d - c) * fx) * fy
}
impl Stock {
    pub fn new() -> Self {
        let mut rng = Rng(7159691);
        let grid: Vec<f32> = (0..AREA).map(|_| rng.range(-1., 1.)).collect();
        let mut pixels = vec![0; AREA * 2];
        let mut rough = vec![0.; 128 * 128];
        for y in 0..ROWS {
            for x in 0..STRIDE {
                let i = y * STRIDE + x;
                let n = |s| field(&grid, x, y, s);
                let large = n(64) * 0.67 + n(32) * 0.61 + n(16) * 0.56;
                let small = n(8) * 0.53 + n(4) * 0.37 + n(2) * 0.25 + n(1) * 0.33;
                // Two crossed brush directions. Bristles only catch the raised
                // ridges of a wash. The coordinate periods match the stock.
                let rake = field(&grid, x + 2 * y, 6 * y + x, 16);
                let swipe = field(&grid, 4 * x + y, 2 * y + STRIDE - x, 16);
                let grain = field(&grid, x, y * 4 + x, 4);
                let wash = large * 0.75 + small * 0.39;
                let pull = ease((wash + 0.28 * rake + grain * 0.14 - 0.19) * 4.);
                let ink = ease((-wash + swipe * 0.34 - 0.24) * 4.);
                let tooth = n(1) * 4.8 + n(2) * 2.3;
                let dry = pull * (10. + grain * 8. + rake * 4.) - ink * (11. + swipe * 5.);
                pixels[i] = tint(
                    0xff808080,
                    (wash * 6.1 + dry + small * 5. + tooth * 0.8).round() as i32,
                );
                let stone = ease((small + large * 0.5 + 0.13) * 2.2);
                pixels[i + AREA] = tint(
                    0xff1d1d24,
                    (stone * 16. + large * 2. + small * 3.6 + tooth * 1.54).round() as i32,
                );
                if x < 128 && y < 128 {
                    rough[y * 128 + x] = small * 0.85 + grid[i] * 0.37
                }
            }
        }
        // The original four-neighbour integration, applied once to the
        // pigment before lighting. Wrap the filter at the material boundary.
        // Keep the actor silhouettes and projected lights at native resolution.
        for layer in pixels.chunks_exact_mut(AREA) {
            let raw = layer.to_vec();
            for y in 0..ROWS {
                let line = y * STRIDE;
                for x in 0..STRIDE {
                    let i = line + x;
                    let a = mix(
                        raw[line + ((x + STRIDE - 1) & (STRIDE - 1))],
                        raw[line + ((x + 1) & (STRIDE - 1))],
                        128,
                    );
                    let b = mix(
                        raw[(i + AREA - STRIDE) & (AREA - 1)],
                        raw[(i + STRIDE) & (AREA - 1)],
                        128,
                    );
                    layer[i] = mix(raw[i], mix(a, b, 128), 136);
                }
            }
        }
        Self { pixels, rough }
    }
    #[inline(always)]
    pub fn noise(&self, x: i32, y: i32) -> f32 {
        self.rough[((y as usize & 127) << 7) + (x as usize & 127)]
    }

    // Sample continuous local coordinates on a moving surface. A patch
    // follows the material through a turn and never changes with the clock.
    #[inline(always)]
    pub fn tooth(&self, u: f32, v: f32) -> f32 {
        let x = u.floor();
        let y = v.floor();
        let (du, dv) = (u - x, v - y);
        let (x, y) = (x as i32, y as i32);
        let a = self.noise(x, y);
        let b = self.noise(x + 1, y);
        let c = self.noise(x, y + 1);
        let d = self.noise(x + 1, y + 1);
        let top = a + (b - a) * du;
        top + (c + (d - c) * du - top) * dv
    }
}
