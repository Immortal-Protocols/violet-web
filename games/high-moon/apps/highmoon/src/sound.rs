//! Software sound. A feedback string, a tremolo whistle and brushed percussion.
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
}
pub struct Music {
    voices: Vec<Voice>,
    delay: [f32; 4800],
    at: usize,
    random: u32,
    low: f32,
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
            ticks: 0,
            next: 0,
            beat: 0,
        }
    }
    fn note(&mut self, pitch: f32, end: f32, noise: f32, amp: f32, life: f32, start: f32, twang: f32) {
        if self.voices.len() >= 24 {
            self.voices.remove(0);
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
        })
    }
    fn ping(&mut self, hz: f32, gain: f32, start: f32) {
        self.note(hz, hz * 0.995, 0.014, gain, 0.35, start, 0.36)
    }
    pub fn cue(&mut self, c: Cue) {
        use Cue::*;
        match c {
            Tap => self.note(618., 277., 0.21, 0.15, 0.068, 0., 0.08),
            Shot(i) => {
                let (tone, len) = [
                    (153., 0.16),
                    (104., 0.29),
                    (216., 0.097),
                    (121., 0.32),
                    (790., 0.23),
                ][i];
                self.note(
                    tone,
                    if i == 4 { 122. } else { 37. },
                    if i == 4 { 0.09 } else { 0.57 },
                    0.46,
                    len,
                    0.,
                    0.22,
                );
                // A dry leading click and a quieter echo in the flats.
                self.note(1610., 620., 0.83, 0.135, 0.022, 0., 0.02);
                if i != 2 {
                    self.note(tone * 0.72, 48., 0.48, 0.068, len * 0.79, 0.134, 0.11);
                }
                if i != 4 {
                    self.note(80., 35., 0.84, 0.17, len * 0.52, 0.003, 0.2)
                } else {
                    self.note(480., 1760., 0., 0.115, 0.17, 0.048, 0.)
                }
            }
            Reload => {
                for i in 0..3 {
                    self.note(
                        441. + i as f32 * 217.,
                        190.,
                        0.59,
                        0.12,
                        0.067,
                        i as f32 * 0.064,
                        0.,
                    )
                }
            }
            Click => self.note(1170., 330., 0.39, 0.17, 0.088, 0., 0.4),
            Hit => {
                self.note(286., 66., 0.56, 0.2, 0.092, 0., 0.31);
                self.note(91., 42., 0.16, 0.24, 0.146, 0.014, 0.07)
            }
            Crit => {
                self.note(210., 31., 0.4, 0.38, 0.24, 0., 0.04);
                self.note(1200., 636., 0.09, 0.076, 0.14, 0.028, 0.34)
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
            Alarm => self.note(171., 372., 0.33, 0.049, 0.29, 0., 0.21),
            Foe => self.note(338., 100., 0.21, 0.17, 0.26, 0., 0.42),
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
                for (i, v) in [440., 554., 659., 880.].iter().enumerate() {
                    self.ping(*v, 0.123, i as f32 * if c == Clear { 0.12 } else { 0.047 })
                }
            }
            Fail => self.note(176., 83., 0.15, 0.17, 0.21, 0., 0.56),
            Death | Boss => {
                for (i, v) in [293., 277., 220., 146.8].iter().enumerate() {
                    self.note(*v, *v - 5., 0., 0.16, 0.7, i as f32 * 0.225, 0.21)
                }
            }
            Step => self.note(112., 70., 0.72, 0.074, 0.088, 0., 0.),
        }
    }
    fn music(&mut self, level: u8) {
        let bass = [110., 110., 130.81, 98., 110., 146.83, 82.41, 110.];
        let bar = self.beat / 8 % 8;
        let sub = self.beat % 8;
        let f = bass[bar];
        if sub == 0 || sub == 4 {
            let hz = if sub == 0 { f } else { f * 1.5 };
            self.note(hz, hz * 0.98, 0.04, 0.091, 0.49, 0., 0.6)
        }
        if sub == 2 || sub == 6 {
            self.note(95., 41., 0.87, 0.054, 0.116, 0., 0.)
        }
        if sub == 3 || sub == 6 {
            self.note(f * 3., f * 2.994, 0., 0.047, 0.55, 0., 0.51);
            self.note(f * 4., f * 3.997, 0., 0.023, 0.35, 0.014, 0.4)
        }
        let melody = [
            440., 0., 659.25, 0., 587.33, 523.25, 0., 440., 392., 0., 329.63, 0., 293.66, 0., 329.63,
            0., 440., 0., 659.25, 880., 0., 783.99, 0., 659.25, 587.33, 0., 523.25, 0., 440., 0., 0.,
            0.,
        ];
        if bar < 4 || level == 3 {
            let hz = melody[self.beat % 32] * if level == 3 { 0.5 } else { 1. };
            if hz > 0. {
                self.note(hz * 1.013, hz * 0.991, 0.023, 0.042, 0.69, 0., 0.067)
            }
        }
        self.next = self.ticks
            + match level {
                3 => 8530,
                2 => 9975,
                _ => 12180,
            };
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
            let mut s = 0.;
            for v in &mut self.voices {
                v.age += 1. / HZ;
                if v.age < 0. || v.age >= v.life {
                    continue;
                }
                v.phase += TAU * (v.pitch + v.glide * v.age) / HZ;
                if v.phase >= TAU {
                    v.phase -= TAU
                }
                let wave = v.phase.sin() + v.twang * (v.phase * 2.).sin();
                let fade = (1. - v.age / v.life).powi(2) * (v.age * 1300.).min(1.);
                s += v.amp * fade * (wave * (1. - v.noise) + self.low * 1.7 * v.noise)
            }
            if self.ticks % 128 == 0 {
                self.voices.retain(|v| v.age < v.life)
            }
            let echo = self.delay[self.at];
            self.delay[self.at] = s + 0.18 * echo;
            self.at = (self.at + 1) % self.delay.len();
            self.ticks += 1;
            // Smooth peak limiting when a whole fan of pellets lands at once.
            let limit = |v: f32| (v * 25100. / (1. + 0.44 * v.abs())).clamp(-30500., 30500.) as i16;
            pair[0] = limit(s + echo * 0.16);
            pair[1] = limit(s + echo * 0.26);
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
