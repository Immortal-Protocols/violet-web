//! Software sound. Felted strings, filtered grit and staggered stereo returns.
//! The same mixer is used by the native audio thread, Mac sink and replay exporter.
use crate::range::Cue;
use std::f32::consts::TAU;
const HZ: f32 = 48000.;
#[derive(Clone, Copy)]
struct Voice {
    pitch: f32,
    glide: f32,
    noise: f32,
    amp: f32,
    life: f32,
    age: f32,
    phase: f32,
    twang: f32,
    grit: f32,
    cut: f32,
    attack: f32,
}
pub struct Music {
    voices: Vec<Voice>,
    delay: [f32; 4800],
    at: usize,
    random: u32,
    low: f32,
    wind: f32,
    air: f32,
    ticks: u64,
    next: u64,
    beat: usize,
}
impl Music {
    pub fn new() -> Self {
        Self {
            voices: Vec::with_capacity(28),
            delay: [0.; 4800],
            at: 0,
            random: 23743273,
            low: 0.,
            wind: 0.,
            air: 0.,
            ticks: 0,
            next: 0,
            beat: 0,
        }
    }
    fn note(&mut self, pitch: f32, end: f32, noise: f32, amp: f32, life: f32, start: f32, twang: f32) {
        if self.voices.len() >= 38 {
            let i = self
                .voices
                .iter()
                .enumerate()
                .min_by(|(_, a), (_, b)| {
                    let power = |v: &Voice| v.amp * (1. - v.age.max(0.) / v.life).max(0.).powi(2);
                    power(a).total_cmp(&power(b))
                })
                .map(|(i, _)| i)
                .unwrap_or(0);
            self.voices.swap_remove(i);
        }
        self.voices.push(Voice {
            pitch,
            glide: (end - pitch) / life,
            noise,
            amp,
            life,
            age: -start,
            phase: 0.,
            twang,
            grit: 0.,
            cut: (pitch / 3400.).clamp(0.018, 0.84),
            attack: if life > 1.5 {
                2.5
            } else if life > 0.9 {
                20.
            } else {
                1800.
            },
        })
    }
    pub fn cue(&mut self, c: Cue) {
        use Cue::*;
        match c {
            Tap => {
                self.note(690., 604., 0.83, 0.092, 0.038, 0., 0.12);
                self.note(172., 150., 0.22, 0.068, 0.078, 0., 0.2)
            }
            Shot(i) => {
                let (body, len, breath) = [
                    (108., 0.235, 0.91),
                    (78., 0.378, 1.2),
                    (144., 0.119, 0.57),
                    (91., 0.373, 1.05),
                    (184., 0.248, 0.71),
                    (116., 0.098, 0.59),
                    (132., 0.166, 0.76),
                    (149., 0.16, 0.82),
                    (69., 0.47, 1.25),
                    (201., 0.31, 0.88),
                    (121., 0.26, 0.86),
                    (92., 0.095, 0.59),
                    (242., 0.33, 0.71),
                ][i];
                let n = 0.959 + ((self.random >> 16) & 255) as f32 * 0.00032;
                // The initial crack dies before the low body. No pitched sweep on the crack.
                self.note(2130. * n, 1840., 0.98, breath * 0.54, 0.029, 0., 0.);
                self.note(527. * n, 389., 0.97, 0.59 * breath, len * 0.88, 0.003, 0.11);
                self.note(body * n, 46., 0.26, 0.51 * breath, len, 0., 0.28);
                self.note(
                    body * 0.52,
                    36.,
                    0.22,
                    0.17 * breath,
                    len * 1.39,
                    0.009,
                    0.11,
                );
                if !matches!(i, 2 | 5 | 6) {
                    self.note(417. * n, 284., 0.988, 0.124, 0.53, 0.071, 0.);
                }
                if i >= 7 {
                    let (a, b, t) = [
                        (418., 187., 0.046),
                        (492., 482., 0.07),
                        (1730., 411., 0.02),
                        (784., 730., 0.03),
                        (862., 440., 0.026),
                        (201., 416., 0.045),
                    ][i - 7];
                    self.note(
                        a,
                        b,
                        if i == 7 || i == 11 { 0.74 } else { 0.12 },
                        0.147,
                        len * 1.1,
                        t,
                        0.34,
                    );
                }
                if i == 4 {
                    self.note(366., 340., 0.07, 0.085, 0.63, 0.008, 0.3)
                }
            }
            Reload => {
                for (t, f) in [(0., 843.), (0.077, 1384.), (0.16, 646.)] {
                    self.note(f, f * 0.96, 0.91, 0.14, 0.064, t, 0.23)
                }
            }
            Click => {
                self.note(1584., 1530., 0.95, 0.13, 0.046, 0., 0.2);
                self.note(362., 336., 0.68, 0.12, 0.084, 0.012, 0.3);
            }
            Gather => {
                self.note(384., 363., 0.72, 0.055, 0.12, 0., 0.23);
            }
            Hit | Crit => {
                let v = if c == Crit { 1.1 } else { 0.89 };
                let r = 0.92 + ((self.random >> 8) & 255) as f32 * 0.00068;
                // A dry nib crack, the compressing body and a later wet
                // doublet have separate envelopes so a hit cuts through fire.
                self.note(4880. * r, 730., 0.81, 0.42 * v, 0.019, 0., 0.25);
                self.note(720. * r, 107., 0.35, 0.38 * v, 0.035, 0.001, 0.41);
                self.note(208. * r, 47., 0.16, 0.56 * v, 0.113, 0.005, 0.24);
                self.note(2110. * r, 202., 0.83, 0.34 * v, 0.064, 0.016, 0.19);
                self.note(441. * r, 93., 0.56, 0.19 * v, 0.079, 0.059, 0.45);
                self.note(1280. * r, 704., 0.83, 0.17 * v, 0.041, 0.089, 0.14);
                if c == Crit {
                    self.note(1319., 1287., 0.07, 0.096, 0.31, 0.011, 0.12);
                    self.note(1975., 1961., 0.05, 0.075, 0.23, 0.029, 0.03);
                    self.note(91., 32., 0.08, 0.31, 0.27, 0.035, 0.18)
                }
            }
            Weight(which) => {
                match which {
                    0 => {
                        // overlapping chitin plates folding under the hit
                        for j in 0..3 {
                            self.note(
                                930. - j as f32 * 175.,
                                132.,
                                0.78,
                                0.34,
                                0.079,
                                0.031 * j as f32,
                                0.36,
                            )
                        }
                        self.note(121., 42., 0.16, 0.4, 0.26, 0.054, 0.19)
                    }
                    1 => {
                        self.note(211., 71., 0.58, 0.42, 0.104, 0., 0.24);
                        self.note(1762., 723., 0.98, 0.24, 0.043, 0.008, 0.05)
                    }
                    2 => {
                        self.note(169., 41., 0.14, 0.51, 0.165, 0.007, 0.3);
                        self.note(448., 92., 0.94, 0.3, 0.15, 0.034, 0.42)
                    }
                    _ => self.note(672., 84., 0.72, 0.24, 0.085, 0., 0.29),
                }
            }
            Groundfall => {
                self.note(104., 24., 0.22, 0.53, 0.43, 0., 0.2);
                self.note(392., 62., 0.97, 0.55, 0.31, 0.016, 0.);
                for j in 0..5 {
                    self.note(
                        856. - j as f32 * 94.,
                        143.,
                        0.86,
                        0.18,
                        0.093,
                        0.033 + j as f32 * 0.039,
                        0.31,
                    )
                }
            }
            Rupture(big) => {
                let v = if big { 1.19 } else { 0.94 };
                self.note(87., 31., 0.13, 0.38 * v, 0.36, 0.028, 0.28);
                self.note(810., 162., 0.99, 0.54 * v, 0.29, 0.039, 0.06);
                for j in 0..7 {
                    let n = crate::ink::rnd(self.random.rotate_right(j * 3) & 65535);
                    let a = j as f32 / 7.;
                    self.note(
                        1150. + 2230. * n,
                        336.,
                        0.975,
                        v * (0.24 - a * 0.17),
                        0.026 + n * 0.077,
                        0.052 + a * a * 0.31 + n * 0.026,
                        0.05,
                    );
                }
            }
            Block => self.note(1455., 472., 0.18, 0.24, 0.3, 0., 0.61),
            Damage => {
                self.note(139., 32., 0.2, 0.42, 0.48, 0., 0.53);
                self.note(199., 49., 0.14, 0.22, 0.43, 0.02, 0.25)
            }
            Rustle => {
                for j in 0..5 {
                    self.note(
                        111. + j as f32 * 31.,
                        373.,
                        0.87,
                        0.075,
                        0.15,
                        0.042 * j as f32,
                        0.42,
                    )
                }
            }
            Snare => {
                self.note(260., 48., 0.75, 0.22, 0.25, 0., 0.6);
                self.note(128., 62., 0.19, 0.26, 0.36, 0.04, 0.2);
                self.note(431., 140., 0.36, 0.075, 0.37, 0.095, 0.47)
            }
            Gulp => {
                self.note(146., 35., 0.32, 0.39, 0.4, 0., 0.33);
                self.note(230., 83., 0.11, 0.165, 0.18, 0.04, 0.48);
                self.note(79., 25., 0.21, 0.24, 0.43, 0.17, 0.58)
            }
            Alarm => {
                self.note(386., 484., 0.91, 0.152, 0.54, 0., 0.2);
                self.note(82., 108., 0.37, 0.099, 0.47, 0., 0.57)
            }
            Foe => self.note(470., 211., 0.94, 0.33, 0.28, 0., 0.52),
            Blast => {
                self.note(95., 26., 0.47, 0.41, 0.6, 0., 0.25);
                for i in 0..4 {
                    self.note(
                        957. - i as f32 * 61.,
                        141.,
                        0.83,
                        0.057,
                        0.13,
                        0.042 + i as f32 * 0.071,
                        0.06,
                    )
                }
            }
            Gift | Buy | Clear => {
                let base = if c == Clear { 146.832 } else { 293.665 };
                self.note(base, base * 0.998, 0.021, 0.122, 0.77, 0., 0.22);
                self.note(base * 1.5, base * 1.498, 0.009, 0.061, 0.97, 0.063, 0.24);
                self.note(1450., 1260., 0.97, 0.086, 0.087, 0., 0.);
            }
            Fail => self.note(176., 83., 0.15, 0.17, 0.21, 0., 0.56),
            Death | Boss => {
                self.note(55., 42., 0.18, 0.34, 2.64, 0., 0.52);
                self.note(110., 86., 0.36, 0.19, 2.1, 0.16, 0.6)
            }
            Step => {
                let f = 300. + (self.random % 174) as f32;
                self.note(f, f * 0.85, 0.99, 0.12, 0.114, 0., 0.);
                self.note(92., 63., 0.67, 0.05, 0.104, 0., 0.1)
            }
        }
    }
    fn music(&mut self, level: u8) {
        // A low, bowed open fifth under widely separated plucks, leaving room for footsteps.
        let f = [73.416, 73.416, 65.406, 55., 73.416, 73.416, 49., 55.][self.beat / 4 % 8];
        let step = self.beat % 4;
        if step == 0 {
            self.note(f, f * 0.996, 0.13, 0.068, 5.8, 0., 0.38);
            self.note(f * 1.504, f * 1.499, 0.09, 0.041, 5.2, 0.28, 0.28);
        }
        if self.beat % 7 == 1 || self.beat % 9 == 4 {
            let h = if self.beat % 7 == 1 { 293.665 } else { 220. };
            self.note(h, h * 0.998, 0.03, 0.048, 1.46, 0., 0.35);
            self.note(h * 2.008, h * 2., 0.04, 0.014, 1.12, 0.019, 0.11);
        }
        if level == 3 {
            for at in [0., 0.192] {
                self.note(63., 38., 0.24, 0.184, 0.315, at, 0.16)
            }
        }
        self.next = self.ticks + if level == 3 { 32348 } else { 51601 };
        self.beat += 1;
    }
    pub fn render(&mut self, data: &mut [i16], level: u8) {
        if level == 0 {
            data.fill(0);
            self.voices.clear();
            self.delay.fill(0.);
            return;
        }
        for pair in data.chunks_exact_mut(2) {
            if self.ticks >= self.next {
                self.music(level)
            }
            self.random ^= self.random << 13;
            self.random ^= self.random >> 17;
            self.random ^= self.random << 5;
            let white = self.random as i32 as f32 / 2147483648.;
            self.low += 0.39 * (white - self.low);
            self.wind += 0.014 * (self.low - self.wind);
            self.air += 0.003 * (self.wind - self.air);
            let mut s = (self.wind - self.air) * (0.065 + 0.033 * (self.ticks as f32 * 0.000019).sin());
            for v in &mut self.voices {
                v.age += 1. / HZ;
                if v.age < 0. || v.age >= v.life {
                    continue;
                }
                v.phase += TAU * (v.pitch + v.glide * v.age) / HZ;
                if v.phase >= TAU {
                    v.phase -= TAU
                }
                v.grit += v.cut * (white - v.grit);
                let wave = v.phase.sin() + v.twang * (v.phase * 2.003).sin();
                let fade = (1. - v.age / v.life).powi(2) * (v.age * v.attack).min(1.);
                s += v.amp * fade * (wave * (1. - v.noise) + v.grit * 1.88 * v.noise)
            }
            if self.ticks % 128 == 0 {
                self.voices.retain(|v| v.age < v.life)
            }
            let echo = self.delay[self.at];
            let early = self.delay[(self.at + 2689) % 4800];
            self.delay[self.at] = s + 0.21 * echo + 0.29 * early;
            self.at = (self.at + 1) % self.delay.len();
            self.ticks += 1;
            // Smooth peak limiting when a whole fan of pellets lands at once.
            let limit = |v: f32| (v * 25100. / (1. + 0.44 * v.abs())).clamp(-30500., 30500.) as i16;
            pair[0] = limit(s + echo * 0.145 + early * 0.06);
            pair[1] = limit(s + echo * 0.084 + early * 0.14);
        }
    }
}
pub struct Radio {
    tx: std::sync::mpsc::SyncSender<Cue>,
    mode: std::sync::Arc<std::sync::atomic::AtomicU8>,
}
use std::sync::atomic::Ordering::Relaxed;
impl Radio {
    pub fn start() -> Self {
        let (tx, rx) = std::sync::mpsc::sync_channel(32);
        let mode = std::sync::Arc::new(std::sync::atomic::AtomicU8::new(0));
        let active = mode.clone();
        let _ = std::thread::Builder::new()
            .name("telegraph".into())
            .spawn(move || {
                use std::time::{Duration, Instant};
                let mut music = Music::new();
                let mut data = [0i16; 1920];
                let mut wake = Instant::now();
                #[cfg(not(target_os = "macos"))]
                let mut out: Option<std::fs::File> = None;
                loop {
                    let level = active.load(Relaxed);
                    if level == 255 {
                        break;
                    }
                    while let Ok(c) = rx.try_recv() {
                        if level != 0 {
                            music.cue(c)
                        }
                    }
                    music.render(&mut data, level);
                    if level > 0 {
                        #[cfg(target_os = "macos")]
                        unsafe {
                            extern "C" {
                                fn moon_audio(p: *const i16, n: usize);
                            }
                            moon_audio(data.as_ptr(), data.len());
                        }
                        #[cfg(not(target_os = "macos"))]
                        {
                            use std::io::Write;
                            if out.is_none() {
                                out = std::fs::OpenOptions::new()
                                    .write(true)
                                    .open("/dev/violet/audio")
                                    .ok();
                                if out.is_none() {
                                    std::thread::sleep(Duration::from_millis(500));
                                    continue;
                                }
                            }
                            // The phone and host are both little-endian. The slice does not outlive this write.
                            let bytes = unsafe {
                                std::slice::from_raw_parts(data.as_ptr().cast::<u8>(), data.len() * 2)
                            };
                            if out.as_mut().unwrap().write_all(bytes).is_err() {
                                out = None
                            }
                        }
                    } else {
                        #[cfg(not(target_os = "macos"))]
                        {
                            out = None;
                        }
                    }
                    wake += Duration::from_millis(20);
                    let now = Instant::now();
                    if wake > now {
                        std::thread::sleep(wake - now)
                    } else if now.duration_since(wake).as_millis() > 45 {
                        wake = now
                    }
                }
            });
        Self { tx, mode }
    }
    pub fn set(&self, level: u8) {
        self.mode.store(level, Relaxed)
    }
    pub fn play(&self, c: Cue) {
        let _ = self.tx.try_send(c);
    }
}
impl Drop for Radio {
    fn drop(&mut self) {
        self.set(255)
    }
}
