//! Short mono cues. The device opens only for the lifetime of a cue.
use std::{
    f32::consts::TAU,
    io::Write,
    os::fd::AsRawFd,
    time::{Duration, Instant},
};
pub fn note(duel: bool) {
    let _ = std::thread::Builder::new().spawn(move || {
        let Ok(mut out) = std::fs::OpenOptions::new().write(true).open("/dev/violet/audio") else {
            return;
        };
        let config = [48000u32, 1, 1, 0];
        // AUDIO_IOC_CONFIG consumes the four u32s during the call.
        if unsafe { libc::ioctl(out.as_raw_fd(), 0x5610 as _, config.as_ptr()) } < 0 {
            return;
        }
        let mut due = Instant::now();
        let mut buf = [0u8; 1920];
        for j in 0..if duel { 14 } else { 5 } {
            for (i, pair) in buf.chunks_exact_mut(2).enumerate() {
                let t = (960 * j + i) as f32 / 48000.;
                let a = TAU * t;
                let s = if duel {
                    ((a * 885.).sin() + 0.48 * (a * 2031.).sin() + 0.3 * (a * 2537.).sin()) * (-19. * t).exp()
                } else {
                    ((a * 212.).sin() + 0.44 * (a * 438.).sin()) * (-53. * t).exp()
                };
                pair.copy_from_slice(&((s * 5300.) as i16).to_le_bytes());
            }
            if out.write_all(&buf).is_err() {
                return;
            }
            due += Duration::from_millis(20);
            std::thread::sleep(due.saturating_duration_since(Instant::now()));
        }
    });
}
