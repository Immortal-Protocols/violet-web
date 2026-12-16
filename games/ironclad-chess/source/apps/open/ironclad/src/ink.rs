//! Indexed pixels. Zero denotes transparency in scratch space. All geometry is drawn at
//! panel resolution. Only the damaged region is turned into BGRA on presentation.
use violet::{Canvas, Rect};
pub const W: i32 = 1504;
pub const H: i32 = 720;
pub const FIELD: Rect = Rect::new(0, 0, W, H);
pub const B: u8 = 2;
pub const P: u8 = 1;
pub const BLACK: u32 = 0xff121110;
pub const PALETTE: [u32; 32] = [
    0xff0d101e, 0xfffff6d9, 0xff0b0b1c, 0xffded9bd, 0xff15172e, 0xff272a46, 0xff383853, 0xff494964, 0xff397284,
    0xff478a98, 0xff52a0a8, 0xff77c4c4, 0xff43213c, 0xffa42c45, 0xffe24e43, 0xffff9071, 0xff20205a, 0xff3837a1,
    0xff5960eb, 0xff9aabff, 0xff694031, 0xffb27136, 0xffffc14a, 0xffffec8a, 0xff34425c, 0xff667698, 0xffa6c2db,
    0xffe7f7fb, 0xff743c49, 0xffc27157, 0xfff2b680, 0xffffdec0,
];
pub const IVORY: u32 = 0xfffcfaf3;
pub struct Dice(pub u32);
impl Dice {
    pub fn next(&mut self, n: i32) -> i32 {
        self.0 = self.0.wrapping_mul(1664525).wrapping_add(1013904223);
        ((self.0 as u64 * n as u64) >> 32) as i32
    }
}
pub struct Page {
    pub w: i32,
    pub h: i32,
    pub data: Vec<u8>,
}
impl Page {
    pub fn new(w: i32, h: i32) -> Self {
        Self {
            w,
            h,
            data: vec![0; (w * h) as usize],
        }
    }
    pub fn dot(&mut self, x: i32, y: i32, c: u8) {
        if (x as u32) < self.w as u32 && (y as u32) < self.h as u32 {
            self.data[(y * self.w + x) as usize] = c;
        }
    }
    pub fn span(&mut self, x: i32, u: i32, y: i32, c: u8) {
        let (a, b) = (x.max(0), u.min(self.w - 1));
        if b >= a && (y as u32) < self.h as u32 {
            let k = y * self.w;
            self.data[(k + a) as usize..=(k + b) as usize].fill(c);
        }
    }
    pub fn rect(&mut self, x: i32, y: i32, w: i32, h: i32, c: u8) {
        for j in y.max(0)..(y + h).min(self.h) {
            self.span(x, x + w - 1, j, c)
        }
    }
    pub fn ellipse(&mut self, x: i32, y: i32, rx: i32, ry: i32, c: u8) {
        for i in -ry..=ry {
            let h = (i as f32) / (ry as f32 + 0.33);
            let d = ((1. - h * h).sqrt() * (rx as f32 + 0.4)) as i32;
            self.span(x - d, x + d, y + i, c);
        }
    }
    pub fn line(&mut self, mut x: i32, mut y: i32, a: i32, b: i32, t: i32, c: u8) {
        let (dx, dy) = ((x - a).abs(), -(y - b).abs());
        let (sx, sy) = ((a - x).signum(), (b - y).signum());
        let mut err = dx + dy;
        loop {
            match t {
                1 => self.dot(x, y, c),
                2 => {
                    self.span(x, x + 1, y, c);
                    self.span(x, x + 1, y + 1, c)
                }
                3 => {
                    self.dot(x, y - 1, c);
                    self.span(x - 1, x + 1, y, c);
                    self.dot(x, y + 1, c)
                }
                _ => self.ellipse(x, y, t / 2, t / 2, c),
            }
            if (x, y) == (a, b) {
                break;
            }
            let d = 2 * err;
            if d >= dy {
                err += dy;
                x += sx;
            }
            if d <= dx {
                err += dx;
                y += sy;
            }
        }
    }
    pub fn path(&mut self, v: &[(i32, i32)], t: i32, c: u8) {
        for z in v.windows(2) {
            self.line(z[0].0, z[0].1, z[1].0, z[1].1, t, c)
        }
    }
    // Even–odd scan conversion. The work array stays on the stack, including during combat.
    pub fn poly(&mut self, v: &[(i32, i32)], c: u8) {
        let mut ix = [0; 64];
        let top = v.iter().map(|p| p.1).min().unwrap().max(0);
        let end = v.iter().map(|p| p.1).max().unwrap().min(self.h);
        for y in top..end {
            let mut n = 0;
            let (mut u, mut w) = v[v.len() - 1];
            for &(x, h) in v {
                if (y >= h) != (y >= w) {
                    let left = x + (u - x) * (y - h) / (w - h);
                    let mut i = n;
                    while i > 0 && ix[i - 1] > left {
                        ix[i] = ix[i - 1];
                        i -= 1
                    }
                    ix[i] = left;
                    n += 1;
                }
                (u, w) = (x, h);
            }
            for a in ix[..n].chunks_exact(2) {
                self.span(a[0], a[1], y, c)
            }
        }
    }
    pub fn shape(&mut self, v: &[(i32, i32)], fill: u8, edge: u8, t: i32) {
        self.poly(v, fill);
        self.path(v, t, edge);
        let (x, y) = v[0];
        let (a, b) = v[v.len() - 1];
        self.line(x, y, a, b, t, edge)
    }
    pub fn restore(&mut self, base: &Self, r: Rect) {
        let r = r.intersect(FIELD);
        if r.is_empty() {
            return;
        }
        for y in r.y0..r.y1 {
            let k = (y * self.w + r.x0) as usize;
            self.data[k..k + r.width() as usize].copy_from_slice(&base.data[k..k + r.width() as usize])
        }
    }
    /// The panel's first 72 rows belong to Display. Keep the gesture strip clear too.
    pub fn present(&self, cv: &mut Canvas, r: Rect, colour: bool) -> Rect {
        let r = r.intersect(FIELD);
        for x in r.x0..r.x1 {
            let row = &mut cv.px[((x + 72) * H) as usize..((x + 73) * H) as usize];
            for y in r.y0..r.y1 {
                let n = self.data[(y * W + x) as usize];
                row[(H - 1 - y) as usize] = if colour {
                    PALETTE[n as usize]
                } else if n == B {
                    BLACK
                } else {
                    IVORY
                };
            }
        }
        Rect::new(H - r.y1, r.x0 + 72, H - r.y0, r.x1 + 72)
    }
}
