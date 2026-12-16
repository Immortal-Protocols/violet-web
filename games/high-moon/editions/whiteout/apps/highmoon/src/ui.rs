//! One coordinate system for the printed controls and their touch areas.
use crate::dusk::{self, stroke, BONE, EMBER, FOG, PITCH};
use crate::{action::*, book::*, cast::*, game::*, ink::*, props::*, range::*, world};
use std::f32::consts::PI;
use violet::Canvas;
use Key as B;
pub struct Page {
    demo: Option<(Fight, u32)>,
    back: crate::land::Atlas,
    stock: Option<(i32, Vec<u32>)>,
}
impl Page {
    pub fn new() -> Self {
        Self {
            back: Default::default(),
            stock: None,
            demo: None,
        }
    }
    pub fn release(&mut self) {
        self.stock = None;
        self.demo = None;
        self.back = Default::default()
    }
    pub fn draw(&mut self, c: &mut Canvas, g: &mut Game) {
        let key = match g.scene {
            Scene::Cover => 0,
            Scene::Play => 1 + g.f.ground as i32,
            Scene::Store => -3,
            Scene::Journal => -4,
            Scene::Arrival => -5,
            Scene::Options => -6,
            Scene::Abandon | Scene::Over => -7,
            Scene::Pause => -8,
            Scene::Pack if g.bag_page == 0 => -9,
            _ => -1,
        };
        if key > 0 {
            self.stock = None;
            self.back.paint(c, &g.f, g.save.motion);
        } else {
            let night = g
                .save
                .ticket
                .as_ref()
                .map_or(g.night_start, |t| (32 * 120..81 * 120).contains(&t.clock));
            let code = if key == 0 && night { -2 } else { key };
            if let Some((_, buf)) = self.stock.as_ref().filter(|(k, _)| *k == code) {
                c.px.copy_from_slice(buf);
            } else {
                dusk::plate(c, code);
                self.stock = Some((code, c.px.to_vec()));
            }
        }
        g.buttons.clear();
        let mut p = Pen::new(c);
        if g.scene != Scene::Play {
            p.script = true;
            if !matches!(g.scene, Scene::Cover | Scene::Store) {
                p.wash = 4;
            }
        }
        let mut ui = Ui { g };
        ui.draw(&mut p);
        if ui.g.scene == Scene::Options {
            range_study(&mut self.demo, &mut p, ui.g);
        } else {
            self.demo = None
        }

        if let Some((s, left)) = ui.g.banner {
            let u = (left * 6.).min(1.).min((1.2 - left) * 12. + 0.15);
            let y = if ui.g.scene == Scene::Store {
                1275.
            } else {
                1514.
            };
            let mut q = p.at(360., y, u);
            q.wash = 0;
            q.solid("-236 -36 234 -38 235 37 -234 37 Z", PITCH);
            q.word(0., 0., 27., 375., s, W)
        }
        if ui.g.error {
            p.wash = 0;
            p.word(
                360.,
                1526.,
                22.,
                622.,
                "SAVE FAILED / THIS SESSION ONLY",
                EMBER,
            )
        }
        // These plates stay monochrome except for the chosen contact pigment.
        let colour = (g.scene == Scene::Play && g.save.print.dye != 0) || g.scene == Scene::Options;
        for pixel in c.px.iter_mut() {
            if colour && crate::pulse::pigment(*pixel) {
                continue;
            }
            let g = (((*pixel >> 16) & 255) + 2 * ((*pixel >> 8) & 255) + (*pixel & 255)) >> 2;
            *pixel = 0xff000000 + g * 0x10101 + (255 - g).min(2);
        }
    }
}
// Dry marks trail beyond the brush, leaving the main label clear.
pub(crate) fn swipe(p: &mut Pen, width: f32, height: f32) {
    let mut q = p.pose(0., 0., width / 400., height / 96., -0.014);
    q.wash = 0;
    q.solid("-197 -33 -145 -41 -20 -39 124 -43 199 -38 185 -22 196 -19 182 -13 192 -4 187 9 201 16 185 20 195 32 128 39 55 37 -88 40 -194 34 -181 24 -198 11 -185 6 -190 -11 -176 -16 Z",BONE);
    for i in 0..44 {
        let y = rnd(141 + i) * 83. - 41.;
        let d = if i % 2 == 0 { -1. } else { 1. };
        let x = d * (180. + rnd(i + 55) * 31.);
        q.l(
            x,
            y,
            d * (143. + rnd(i) * 32.),
            y - 3.,
            0.85 + 2.5 * rnd(i + 216),
            if i % 7 == 0 { 0xff96969a } else { BONE },
        )
    }
    for j in [-1., 1.] {
        stroke(&mut q, (-194., j * 44.), (217., j * 38.), 0.1, 2.7, FOG);
        stroke(&mut q, (-161., j * 37.), (154., j * 43.), 2.4, 0.4, BONE)
    }
}
fn panel(p: &mut Pen, w: f32, h: f32, dark: bool) {
    if dark {
        swipe(p, w, h);
        p.wash = 0;
    }
}
fn phase_icon(p: &mut Pen, night: bool, c: u32) {
    if night {
        p.solid("3 -23 Q -29 -3 17 15 C 0 35 -30 16 -25 -7 Q -21 -25 3 -23 Z M 14 -19 16 -12 23 -10 16 -8 14 0 12 -8 6 -10 12 -12 Z",c)
    } else {
        p.oval(0., 0., 12., 13., 0, 3.6, c);
        for i in 0..10 {
            let v = V::dir(i as f32 * 0.628);
            p.l(v.0 * 19., v.1 * 19., v.0 * 26., v.1 * 26., 3.4, c)
        }
    }
}
fn rule(p: &mut Pen, x0: f32, x1: f32, y: f32) {
    let m = (x0 + x1) * 0.5;
    for d in [-1., 1.] {
        stroke(
            p,
            (m, y),
            (m + d * (x1 - x0) * 0.48, y - 0.6),
            1.75,
            0.02,
            0xff626978,
        );
    }
}
fn big(p: &mut Pen, y: f32, s: &str, max: f32) {
    p.text(360., y, 56., max, s, K, 0., 1.57);
}
fn strip(p: &mut Pen, y: f32, s: &str) {
    p.word(360., y, 26., 461., s, 0xff414856);
}
fn drop_in(t: f32) -> f32 {
    let u = 1. - (t * 3.8).clamp(0., 1.);
    1. - u * u * (2.68 * u - 1.68)
}
fn health(p: &mut Pen, x: f32, y: f32, t: &Ticket, w: f32, pulse: f32) {
    let sc = (w / (t.max() as f32 * 47.)).min(1.16);
    for i in 0..t.max() {
        let mut q = p.pose(
            x + (i as f32 + 0.5) * sc * 47.,
            y,
            sc,
            sc,
            if i % 2 == 0 { -0.06 } else { 0.04 },
        );
        heart(
            &mut q.at(0., 0., if t.hp == i { 1. + pulse * 0.29 } else { 1. }),
            i < t.hp,
        )
    }
}
pub(crate) struct Ui<'a> {
    pub(crate) g: &'a mut Game,
}
impl Ui<'_> {
    pub(crate) fn zone(&mut self, k: Key, x: f32, y: f32, w: f32, h: f32) -> f32 {
        let g = &mut self.g;
        g.buttons.push(Button {
            key: k,
            origin: V(x, y),
            size: V(w, h.max(120.)),
        });
        if g.pressed == Some(k) {
            0.94
        } else if let Some((a, left)) = g.pulse {
            if a == k {
                1. + 0.043 * (left * 9.52).sin()
            } else {
                1.
            }
        } else {
            1.
        }
    }
    fn btn(&mut self, p: &mut Pen, k: Key, x: f32, y: f32, w: f32, s: &str, dark: bool) {
        let sc = self.zone(k, x, y, w + 13., 122.);
        let mut q = p.at(x, y, sc);
        if dark {
            panel(
                &mut q,
                w.min((s.len() as f32 * 23. + 122.).max(175.)),
                89.,
                true,
            )
        }
        q.word(
            0.,
            0.,
            if dark { 39. } else { 29. },
            w - 49.,
            s,
            if dark { K } else { G },
        )
    }
    pub(crate) fn round(&mut self, p: &mut Pen, k: Key, x: f32, y: f32, d: f32) {
        let sc = self.zone(k, x, y, 120., 122.);
        let mut q = p.at(x, y, sc);
        let col = if q.wash == 4 { K } else { BONE };
        let mut v = q.pose(0., 0., d, 1., 0.);
        stroke(&mut v, (-19., 0.), (19., 0.), 1.5, 4., col);
        stroke(&mut v, (18., 0.), (4., -14.), 5., 0.3, col);
        stroke(&mut v, (18., 0.), (5., 15.), 4.5, 0.3, col);
    }
    fn title(&mut self, p: &mut Pen, s: &str) {
        self.round(p, B::Back, 77., 148., -1.);
        p.text(361., 148., 41., 350., s, K, 0., 1.72);
        rule(p, 41., 678., 229.)
    }
    fn draw(&mut self, p: &mut Pen) {
        use Scene::*;
        match self.g.scene {
            Cover => self.cover(p),
            Riders => self.riders(p),
            Ranch => self.ranch(p),
            Guide => self.guide(p),
            Store => self.store(p),

            Journal => self.journal(p),
            Play => self.battle(p),
            Choice => self.choice(p),
            Pause => self.pause(p),
            Options => self.options(p),
            Abandon => self.abandon(p),
            Over => self.over(p),
            Arrival => self.arrival(p),
            Pack => self.pack(p),
        }
    }
    fn cover(&mut self, p: &mut Pen) {
        let t = if self.g.save.motion { self.g.t } else { 0. };
        dusk::still(p, t);
        let ticket = self.g.save.ticket.as_ref().map(|t| t.wave);
        if ticket.is_none() {
            let sc = self.zone(B::Roster, 360., 104., 321., 121.);
            let mut tag = p.at(360., 104., sc);
            tag.word(
                0.,
                0.,
                27.,
                183.,
                crate::posse::NAMES[self.g.save.rider as usize],
                BONE,
            );
            for d in [-1., 1.] {
                tag.stroke(
                    if d > 0. {
                        "113 -9 123 0 113 9"
                    } else {
                        "-113 -9 -123 0 -113 9"
                    },
                    2.6,
                    FOG,
                );
            }
            for (x, night, name) in [(131., false, "DAY"), (324., true, "NIGHT")] {
                let sc = self.zone(B::Sky(night), x, 1058., 191., 127.);
                let on = !self.g.save.horror && night == self.g.night_start;
                let col = if on { EMBER } else { 0xff939693 };
                let mut q = p.at(x, 1060., sc);
                phase_icon(
                    &mut q.at(if night { -63. } else { -49. }, 0., 0.62),
                    night,
                    col,
                );
                q.word(18., 0., 29., 121., name, col);
                if on {
                    stroke(&mut q, (-55., 27.), (72., 24.), 3., 0.4, BONE);
                }
            }
            let sc = self.zone(B::Dread, 557., 1058., 236., 127.);
            let mut q = p.at(552., 1060., sc);
            let color = if self.g.save.horror {
                EMBER
            } else {
                0xff959596
            };
            q.word(25., 0., 27., 157., "NIGHTMARE", color);
            q.stroke("-101 0 Q -86 -18 -71 0 Q -86 15 -101 0", 2., color);
            q.oval(-86., 0., 3., 7., color, 0., 0);
            if self.g.save.horror {
                stroke(&mut q, (-64., 27.), (71., 24.), 3., 0.4, BONE)
            }
            for x in [251., 465.] {
                p.l(x, 1051., x - 1., 1070., 1., 0xff727370);
            }
        } else if let Some(n) = ticket {
            p.word(360., 1060., 25., 442., &format!("WAVE {n}"), EMBER);
        }
        let sc = self.zone(B::Ride, 360., 1200., 620., 146.);
        let mut q = p.at(360., 1197., sc);
        let s = if ticket.is_some() {
            "RESUME"
        } else {
            "RIDE OUT"
        };
        swipe(&mut q, 432., 117.);
        q.text(0., 0., 57., 301., s, PITCH, 0., 1.92);
        for (x, k, s) in [(208., B::Shop, "ARMORY"), (507., B::Journal, "FIELD GUIDE")] {
            let sc = self.zone(k, x, 1363., 291., 140.);
            p.word(x, 1363., 31. * sc, 250., s, FOG);
        }
        p.star(343., 1363., 5., 4, 0.45, 0., 0xff8e7763, 0.);
        let s = self.zone(B::Options, 83., 102., 128., 122.);
        let mut dial = p.at(83., 102., s * 0.85);
        for j in 0..3 {
            let x = [9., -8., 4.][j];
            let y = j as f32 * 13. - 13.;
            dial.l(-19., y, 19., y, 2.2, FOG);
            dial.dot(x, y, 5., FOG);
            dial.dot(x, y, 2., PITCH);
        }
        let sc = self.zone(B::Toggle, 639., 102., 121., 121.);
        let mut q = p.at(639., 102., sc * 0.89);
        q.wash = 4;
        audio(&mut q, self.g.save.audio);
    }
    fn riders(&mut self, p: &mut Pen) {
        self.title(p, "CHOOSE A RIDER");
        for (i, name) in crate::posse::NAMES.iter().enumerate() {
            let y = 392. + i as f32 * 313.;
            let sc = self.zone(B::Choose(i as u8), 360., y, 642., 302.);
            let on = self.g.save.rider == i as u8;
            let mut q = p.pose(143., y + 103., sc * 1.91, sc * 1.91, 0.);
            q.wash = 4;
            actor(
                &mut q,
                &Actor {
                    time: self.g.t + i as f32,
                    angle: -0.29,
                    costume: crate::posse::dress(i as u8),
                    weapon: self.g.save.equip,
                    ..Default::default()
                },
            );
            p.left(298., y - 57., 39., 257., name, K);
            if on {
                p.star(606., y - 57., 19., 5, 0.49, 0.1, K, 0.)
            }
            p.left(
                298.,
                y + 12.,
                24.,
                346.,
                [
                    "THE ORIGINAL RIDER",
                    "RUN THEN STOP FOR",
                    "START EACH WAVE",
                    "EVERY THIRD SHOT",
                ][i],
                G,
            );
            p.left(
                298.,
                y + 53.,
                24.,
                346.,
                [
                    "NO EXTRA POWER",
                    "A CRITICAL FIRST SHOT",
                    "WITH A SHIELD",
                    "JUMPS TO A NEARBY FOE",
                ][i],
                G,
            );
            if i < 3 {
                rule(p, 68., 652., y + 146.)
            }
        }
    }
    fn guide(&mut self, p: &mut Pen) {
        self.title(p, "HOW TO PLAY");
        let t = self.g.t;
        for (i, (name, l1, l2)) in [
            ("MOVE", "DRAG ANYWHERE.", "CHANGE COURSE AS YOU GO."),
            ("LET GO", "STAND STILL TO FIRE", "AT THE NEAREST FOE."),
            ("RELOAD", "RUN OR TAP TO TOP UP.", "EMPTY? YOU AUTO RELOAD."),
        ]
        .iter()
        .enumerate()
        {
            let y = 385. + i as f32 * 257.;
            let mut q = p.at(150., y, 1.);
            shadow(&mut q, 0., 78., 61.);
            let run = if i == 1 { 0. } else { 1. };
            let f = (t * 1.17).fract();
            actor(
                &mut q.at(0., 76., 1.52),
                &Actor {
                    time: t,
                    run,
                    cycle: (t * 13.).floor() * 0.8,
                    angle: 0.,
                    recoil: if i == 1 { (1. - f * 5.).max(0.) } else { 0. },
                    reload: if i == 2 { f } else { 0. },
                    ..Actor::default()
                },
            );
            if i == 2 {
                arc(&mut q, 91., -PI, PI * f, 4., K)
            }
            p.left(296., y - 58., 38., 352., name, K);
            p.left(296., y + 6., 27., 379., l1, K);
            p.left(296., y + 51., 27., 379., l2, K);
            p.dash((57., y + 126.), (664., y + 124.), 19., 2.2, G)
        }
        p.word(
            360.,
            1119.,
            28.,
            626.,
            "HEARTS PAUSE. RADAR OPENS THE MAP.",
            K,
        );
        p.word(360., 1187., 27., 620., "CROSS FRESH INK FOR EXTRA XP.", K);
        p.word(
            360.,
            1256.,
            24.,
            621.,
            "BANK GOLD EACH WAVE. SAVE AT A RANCH.",
            K,
        );
        self.btn(
            p,
            B::GuideNext,
            360.,
            1371.,
            568.,
            if self.g.from_help {
                "GOT IT"
            } else {
                "RIDE OUT"
            },
            true,
        )
    }
    fn ranch(&mut self, p: &mut Pen) {
        let id = self.g.ranch;
        crate::prairie::horizon(p, id, if self.g.save.motion { self.g.t } else { 0. });
        p.word(
            360.,
            145.,
            26.,
            469.,
            &format!("SHELTER   /   WAVE {}", self.g.f.t.wave),
            G,
        );
        p.text(
            360.,
            226.,
            55.,
            605.,
            crate::prairie::NAMES[id],
            K,
            0.,
            1.65,
        );
        let b = &self.g.f.bag;
        let has = b.coins + b.count() > 0;
        p.word(
            360.,
            827.,
            31.,
            635.,
            &format!(
                "{} GOLD IN BAG    /    {} BANKED",
                b.coins, self.g.save.coins
            ),
            K,
        );
        if has {
            self.btn(p, B::Deposit, 360., 945., 552., "BANK LOOT", true)
        } else {
            p.word(360., 944., 27., 583., "SADDLEBAG EMPTY", G)
        }
        rule(p, 80., 640., 1014.);
        self.btn(p, B::Shop, 360., 1091., 560., "ARMORY", false);
        self.btn(
            p,
            B::Rest,
            360.,
            1210.,
            599.,
            "BANK AND SAVE TO MENU",
            false,
        );
        self.btn(p, B::Ride, 360., 1381., 560., "RIDE OUT", true);
        p.word(
            360.,
            1466.,
            21.,
            598.,
            "LEAVE SHELTER AND RESUME THE FIGHT",
            G,
        );
    }
    fn store(&mut self, p: &mut Pen) {
        crate::bench::show(self, p)
    }
    fn journal(&mut self, p: &mut Pen) {
        self.title(p, "FIELD GUIDE");
        let t = self.g.t;
        let page = self.g.info.max(1);
        let k = match page {
            11 => 1,
            12 => 2,
            13 => 4,
            14 => 6,
            15 => 5,
            16 => 2,
            _ => page,
        };

        let mut q = p.at(360. + self.g.flip.powi(3) * 100., 624., 1.);
        q.wash = 0;
        if k == 10 {
            crate::plant::specimen(&mut q.at(0., -81., 1.92), t);
        } else {
            shadow(&mut q, 0., 0., 85.);
            actor(
                &mut q.at(0., 0., if k >= 7 { 1.94 } else { 2.21 }),
                &Actor {
                    kind: k,
                    variation: match page {
                        11 => 2,
                        12 => 4,
                        13..=16 => page as u32 + 78,
                        _ => 1,
                    },
                    time: t,
                    atk: if t % 3.1 < 1.34 {
                        (t % 3.1 / 1.34).powf(1.4)
                    } else {
                        0.
                    },
                    lunge: if (1.34..2.04).contains(&(t % 3.1)) {
                        ((t % 3.1 - 1.34) / 0.7).max(0.001)
                    } else {
                        0.
                    },
                    run: 0.2,
                    angle: 1.02 + 0.76 * (t * 0.87).sin(),
                    cycle: t * 6.,
                    ..Actor::default()
                },
            );
        }
        self.round(p, B::Left, 83., 541., -1.);
        self.round(p, B::Right, 637., 541., 1.);
        p.word(360., 764., 44., 485., NAMES[page], K);
        p.word(
            360.,
            838.,
            26.,
            601.,
            [
                "",
                "ONE HOOK FOLLOWS THE OTHER.",
                "STEP BACK BEFORE THE PINCERS CLOSE.",
                "IT REACHES WIDE. IT HOOKS SIDEWAYS.",
                "DODGE THE OVERHEAD SCYTHES.",
                "TWO BITES. KEEP MOVING AFTER ONE.",
                "THE BELL SWINGS OUT BEFORE IT BITES.",
                "WATCH THE FRONT PAIR FOR A SWEEP.",
                "MOVE TWICE. THE SECOND HOOK IS LATE.",
                "EXPECT A SWEEP AFTER THE FIRST CUT.",
                "BACK AWAY WHEN THE PETALS OPEN.",
                "TINY, FAST, AND SHORT OF REACH.",
                "ITS SECOND BLADE FOLLOWS LATE.",
                "KILL HER TO BREAK THE PACK.",
                "WHEN IT FOLDS, STEP SIDEWAYS.",
                "AT NIGHT IT WAITS IN STONE SHADOWS.",
                "MOVE BEFORE THE SILK SETS.",
            ][page],
            K,
        );
        p.word(
            360.,
            910.,
            23.,
            536.,
            &format!(
                "{}  /  {} OF 16",
                if k == 10 {
                    "TRAP"
                } else if k >= 7 {
                    "BOSS"
                } else if matches!(k, 3 | 5) {
                    "NIGHT"
                } else {
                    "HUNTER"
                },
                page
            ),
            G,
        );
        rule(p, 62., 662., 981.);
        let s = &self.g.save;
        for (i, (s, v)) in [
            ("BEST WAVE", s.best),
            ("RIDES", s.runs),
            ("KILLS", s.total),
            ("BOSSES", s.bosses),
        ]
        .iter()
        .enumerate()
        {
            let x = 127. + i as f32 * 154.;
            p.word(x, 1051., 22., 126., s, G);
            p.word(x, 1113., 40., 135., &v.to_string(), K)
        }
        rule(p, 62., 662., 1184.);
        self.btn(p, B::Help, 360., 1292., 542., "HOW TO PLAY", true);
        self.btn(p, B::Options, 360., 1422., 542., "SETTINGS", false)
    }

    fn battle(&mut self, p: &mut Pen) {
        let f = &self.g.f;
        crate::action::reload_mark(p, f, self.g.save.motion);
        let y = if cfg!(target_os = "macos") { 58. } else { 104. };
        // Below the health row, clear of the pause and map targets.
        {
            let mut mark = p.at(66., y + 127., 1.12);
            mark.wash = if f.dark() > 0.54 { 3 } else { 0 };
            audio(&mut mark, self.g.save.audio);
        }
        p.wash = if f.dark() > 0.54 { 3 } else { 0 };
        p.script = true;
        health(p, 23., y, &f.t, 396., f.hurt);
        let pulse = if self.g.save.motion {
            ((f.combo - 1.95) / 0.23).clamp(0., 1.)
        } else {
            0.
        };
        let score = format!("{:05}", f.t.score);
        for d in [-1.5, 1.5] {
            p.word(597. + d, y, 30. + 4. * pulse, 192., &score, W)
        }
        p.word(597., y, 30. + 4. * pulse, 192., &score, K);
        let wave = format!(
            "WAVE {}    /    {} LEFT",
            f.t.wave,
            f.pending + f.foes.len() as u32
        );
        for d in [-1.3, 1.3] {
            p.left(29. + d, y + 50., 22., 284., &wave, W)
        }
        p.left(29., y + 50., 22., 284., &wave, K);
        p.wash = 0;
        if f.caught.is_none() {
            crate::prairie::compass(p, f, y + 119.);
            if self.g.shelter().is_some() {
                let mut q = p.pose(360., 1372., 1., 1., -0.015);
                q.wash = 0;
                q.solid("-167 -31 Q -26 -40 165 -35 160 -23 174 -21 163 28 Q 36 39 -168 33 -161 20 -174 22 Z",PITCH);
                q.l(-153., 36., 151., 31., 2., PITCH);
                q.stroke("-142 0 -123 -18 -105 -1 M -136 -4 -136 13 -111 13 -111 -6 M -126 13 -126 2 -120 2 -120 13",3.,BONE);
                q.word(24., 0., 25., 225., "ENTER RANCH", BONE);
            }
        }
    }
    fn choice(&mut self, p: &mut Pen) {
        let wave = self.g.f.t.wave;
        strip(p, 170., &format!("WAVE {wave} CLEAR"));
        big(p, 293., "CHOOSE A PERK", 564.);
        let f = &self.g.f;
        health(p, 109., 411., &f.t, 265., 0.);
        coin(&mut p.at(474., 411., 1.32));
        let sum = f.bag.coins.to_string();
        p.left(510., 411., 29., 113., &sum, K);
        for i in 0..3 {
            let index = self.g.hand[i];
            let (name, details, _) = if index < 20 {
                CARDS[index]
            } else {
                (
                    "GOLD RUSH",
                    ["15 EXTRA COINS", "25 EXTRA COINS", "35 EXTRA COINS"][index - 20],
                    0,
                )
            };
            let y = 609. + i as f32 * 253.;
            let scale = self.zone(B::Pick(i), 360., y, 634., 226.)
                * if self.g.save.motion {
                    drop_in(self.g.age - 0.065 * i as f32)
                } else {
                    1.
                };
            if scale < 0.01 {
                continue;
            }
            let mut q = p.at(360., y, scale);
            rule(&mut q, -302., 305., 108.);
            q.ink("273 -17 291 -1 274 16", 3.6);
            let t = if self.g.save.motion {
                self.g.age + i as f32 * 0.27
            } else {
                0.
            };
            trick(&mut q.at(-211., 0., 1.), index, t);
            q.left(-111., -33., 35., 338., name, K);
            q.left(-111., 38., 25., 352., details, K);
            if index < 20 && self.g.f.t.buffs[index] > 0 {
                q.left(
                    -108.,
                    -77.,
                    15.,
                    202.,
                    &format!("RANK {}", self.g.f.t.buffs[index] + 1),
                    G,
                )
            }
        }
        let next = if wave % 5 == 0 {
            format!("NEXT STOP / {}", LAND[(wave / 5 % 3) as usize])
        } else if wave % 5 == 4 {
            format!("SHOWDOWN / {}", NAMES[7 + (wave / 5 % 3) as usize])
        } else {
            format!("NEXT UP / WAVE {}", wave + 1)
        };
        p.word(360., 1318., 27., 581., &next, K);
        if self.g.can_bank() {
            self.btn(p, B::Pack, 93., 1432., 126., "BAG", false);
            if self.g.f.bag.coins > 0 {
                self.btn(p, B::Deposit, 278., 1432., 236., "BANK GOLD", false)
            } else {
                p.word(278., 1432., 23., 182., "BANKED", G);
            }
            self.btn(p, B::Camp, 546., 1432., 283., "BANK + RETURN", true);
        } else {
            self.btn(p, B::Pack, 172., 1432., 284., "SADDLEBAG", false);
            if self.g.f.bag.coins > 0 {
                self.btn(p, B::Deposit, 496., 1432., 346., "BANK GOLD", true)
            } else {
                p.word(496., 1432., 26., 319., "GOLD BANKED", G);
            }
        }
    }
    fn pause(&mut self, p: &mut Pen) {
        let f = &self.g.f;
        let t = &f.t;
        strip(
            p,
            135.,
            &format!("{}   /   WAVE {}", LAND[f.region()], t.wave),
        );
        big(p, 239., "PAUSED", 414.);
        let count = f.bag.count();
        let cash = f.bag.coins;

        let hand = if self.g.save.motion { self.g.t } else { 0. };
        p.wash = 0;
        crate::dirt::cast(p, V(360., 583.), 2.77, 1, 52, 0., 1.);
        actor(
            &mut p.at(343., 582., 2.7),
            &Actor {
                time: hand,
                weapon: t.gun,
                mods: t.mods,
                angle: 0.12,
                ..Actor::default()
            },
        );
        p.wash = 4;
        let w = (t.max() as f32 * 46.).min(311.);
        health(p, 360. - w / 2., 654., t, w, 0.);
        let sc = self.zone(B::Continue, 360., 781., 594., 154.);
        p.wash = 0;
        let mut button = p.at(360., 784., sc);
        swipe(&mut button, 354., 94.);
        button.text(0., 0., 44., 227., "RESUME", PITCH, 0., 1.83);
        p.wash = 4;
        let (target, dist) = crate::trail::closest(&self.g.f);
        for (i, (key, label, note)) in [
            (
                B::Pack,
                "SADDLEBAG",
                match (cash, count) {
                    (0, 0) => "EMPTY".to_string(),
                    (g, 0) => format!("{g} GOLD"),
                    (g, 1) => format!("{g} GOLD   /   1 ITEM"),
                    (g, n) => format!("{g} GOLD   /   {n} ITEMS"),
                },
            ),
            (
                B::Atlas,
                "MAP",
                format!(
                    "{}   /   {} PACES",
                    target,
                    (dist.len() / 20.).ceil() as i32
                ),
            ),
            (B::Options, "SETTINGS", String::new()),
        ]
        .iter()
        .enumerate()
        {
            let y = 947. + i as f32 * 131.;
            let sc = self.zone(*key, 360., y, 623., 125.);
            p.left(89., y, 32. * sc, 231., label, K);
            p.text(580., y, 23., 266., note, 0xff424853, 1., 1.36);
            p.at(632., y, 1.).ink("-9 -14 6 0 -8 13", 3.6);
            rule(p, 68., 653., y + 62.);
        }
        let sc = self.zone(B::Abandon, 360., 1391., 550., 131.);
        p.wash = 0;
        p.word(360., 1374., 31. * sc, 466., "END RIDE", EMBER);
        p.wash = 4;
        p.word(
            360.,
            1443.,
            21.,
            600.,
            "BANK GOLD AT WAVE END OR AT A RANCH",
            G,
        );
    }
    fn options(&mut self, p: &mut Pen) {
        self.title(p, "SETTINGS");
        let tab = self.g.effects;
        let pref = self.g.save.print;
        let marker = self.g.save.marker;
        let style = self.g.save.style;
        let muzzle = self.g.save.muzzle;
        // The brush strip above the controls is the actual single-shot simulation.
        let mut row =
            |p: &mut Pen, y: f32, items: &[&str], active: u8, kind: fn(u8) -> B, start: u8| {
                let w = 622. / items.len() as f32;
                for (j, label) in items.iter().enumerate() {
                    let i = j as u8 + start;
                    let x = 49. + (j as f32 + 0.5) * w;
                    let on = i == active;
                    let sc = self.zone(kind(i), x, y, w - 3., 113.);
                    let mut q = p.at(x, y, sc);
                    panel(&mut q, w - 11., 74., on);
                    q.word(
                        0.,
                        0.,
                        if items.len() == 2 { 32. } else { 27. },
                        w - 27.,
                        label,
                        if on { K } else { G },
                    );
                }
            };
        row(p, 298., &["HITS", "SHOTS"], tab, B::Effects, 0);
        if tab == 0 {
            p.word(360., 698., 26., 490., "SPLASH COLOUR", G);
            row(
                p,
                818.,
                &["BLACK", "OXBLOOD", "SCARLET", "PLUM"],
                pref.dye,
                B::Dye,
                0,
            );
            for i in 0..4 {
                let mut q = p.at(126.75 + i as f32 * 155.5, 754., 1.);
                q.wash = 0;
                let (base, lip) = crate::pulse::PIGMENT[i];
                q.path(
                    "-35 -3 -19 -4 -25 -7 18 -5 34 -8 22 -3 39 -1 9 3 21 5 -26 6 -13 2 -37 3 Z",
                    base,
                    if i == 0 { 1.1 } else { 0. },
                    G,
                );
                q.stroke("-24 1 9 -1 27 -3", 2.8, lip);
            }
            p.word(360., 922., 26., 420., "HIT MARK", G);
            row(p, 995., &crate::pulse::MARKERS, marker, B::Marker, 0);
            p.word(360., 1100., 26., 420., "BODY REACTION", G);
            row(p, 1181., &["BUCKLE", "ECHO", "FLASH"], style, B::Ink, 0);
        } else {
            p.word(360., 674., 24., 500., "MUZZLE FLASH", G);
            for k in 0..3 {
                row(
                    p,
                    741. + k as f32 * 113.,
                    &FLAMES[k * 4..k * 4 + 4],
                    muzzle,
                    B::Flame,
                    k as u8 * 4,
                )
            }
            p.word(360., 1059., 24., 490., "HOLD", G);
            row(
                p,
                1127.,
                &["QUICK", "LONG", "LINGER"],
                pref.hold,
                B::Hold,
                0,
            );
            p.word(360., 1214., 24., 490., "TRAIL", G);
            row(
                p,
                1283.,
                &["BY GUN", "COMET", "SPLIT", "CHALK", "DASH"],
                pref.trail,
                B::Tail,
                0,
            );
        }
        if tab == 0 {
            rule(p, 70., 650., 1250.);
            for (i, (k, name, on)) in [
                (B::Toggle, "SOUND", self.g.save.audio),
                (B::Motion, "SHAKE", self.g.save.motion),
            ]
            .into_iter()
            .enumerate()
            {
                let x = 196. + 328. * i as f32;
                let sc = self.zone(k, x, 1320., 300., 116.);
                let mut q = p.at(x, 1320., sc);
                q.left(-119., 0., 27., 125., name, K);
                let mut v = q.at(74., 0., 1.);
                panel(&mut v, 108., 65., on);
                v.word(
                    0.,
                    0.,
                    25.,
                    80.,
                    if on { "ON" } else { "OFF" },
                    if on { K } else { G },
                )
            }
        }
        self.btn(p, B::Back, 360., 1455., 539., "DONE", true)
    }
    fn arrival(&mut self, p: &mut Pen) {
        let f = &self.g.f;
        let level = (f.t.wave - 1) / 5 + 1;
        strip(p, 166., "NEXT STOP");
        big(p, 293., LAND[f.region()], 459.);
        p.wash = 0;
        crate::stop::scene(p, self.g.age, level);
        p.wash = 4;
        self.btn(p, B::Continue, 360., 1400., 562., "RIDE ON", true)
    }
    fn pack(&mut self, p: &mut Pen) {
        self.title(
            p,
            ["SADDLEBAG", "LOADOUT", "TRAIL MAP"][self.g.bag_page as usize],
        );
        if self.g.bag_page == 2 {
            for (pos, key) in crate::trail::chart(p, &self.g.f, self.g.t) {
                self.g.buttons.push(crate::game::Button {
                    origin: pos,
                    key,
                    size: V(84., 86.),
                });
            }
            self.round(p, B::Left, 81., 1114., -1.);
            self.round(p, B::Right, 639., 1114., 1.);
            if self.g.pack_origin == Scene::Pause {
                self.btn(p, B::Map, 201., 1430., 336., "SADDLEBAG", false);
                self.btn(p, B::Continue, 539., 1430., 283., "RESUME", true);
            } else {
                self.btn(p, B::Map, 360., 1430., 504., "SADDLEBAG", true);
            }
            return;
        }
        if self.g.bag_page == 0 {
            self.loot(p);
            self.btn(p, B::Gear, 149., 1430., 220., "GEAR", false);
            self.btn(p, B::Map, 371., 1430., 180., "MAP", false);
            self.btn(p, B::Back, 570., 1430., 180., "BACK", true);
            return;
        }
        let t = &self.g.f.t;
        let stat = t.stat();
        p.word(360., 312., 35., 595., stat.name, K);
        p.word(
            360.,
            385.,
            23.,
            594.,
            &format!(
                "{:.0} HIT / {} SHOTS / {:.2} S RELOAD",
                stat.dmg, stat.cap, stat.reload
            ),
            G,
        );
        let mut x = 0;
        for i in 0..8 {
            if t.mods & (1 << i) != 0 {
                let pos = 130. + x as f32 * 155.;
                part(&mut p.at(pos, 483., 1.22), i);
                p.word(pos, 545., 21., 137., PARTS[i].0, K);
                x += 1
            }
        }
        if x == 0 {
            p.word(360., 492., 27., 550., "NO ATTACHMENTS", G)
        }
        rule(p, 57., 666., 602.);
        p.word(360., 674., 32., 503., "TRAIL PERKS", K);

        let mut count = 0;
        for i in 0..20 {
            if t.buffs[i] == 0 {
                continue;
            }
            let x = 61. + (count % 2) as f32 * 322.;
            let y = 754. + (count / 2) as f32 * 63.;
            perk(&mut p.at(x + 16., y, 0.79), i, self.g.t);
            p.left(x + 53., y, 22., 193., CARDS[i].0, K);
            p.word(x + 267., y, 22., 39., &t.buffs[i].to_string(), G);
            count += 1
        }
        if count == 0 {
            p.word(360., 970., 26., 557., "CLEAR A WAVE TO PICK A PERK.", G)
        }
        self.btn(p, B::Gear, 360., 1430., 504., "SADDLEBAG", true)
    }
    fn loot(&mut self, p: &mut Pen) {
        let f = &self.g.f;
        let b = &f.bag;
        let mut purse = p.at(168., 353., 2.);
        purse.wash = 0;
        crate::trail::keepsake(&mut purse, 0, 0.35);

        p.left(291., 311., 39., 361., &format!("{} GOLD", b.coins), K);
        p.left(
            292.,
            392.,
            25.,
            345.,
            &match b.opened.len() {
                0 => "NO CACHES OPENED".to_string(),
                1 => "1 CACHE OPENED".to_string(),
                n => format!("{n} CACHES OPENED"),
            },
            G,
        );
        rule(p, 54., 666., 470.);
        let mut n = 0;
        for i in 0usize..GUNS.len() + PARTS.len() {
            let part_id = i.saturating_sub(GUNS.len());
            let name = if i < GUNS.len() {
                if b.guns & (1 << i) == 0 {
                    continue;
                }
                GUNS[i].name
            } else {
                if b.parts & (1 << part_id) == 0 {
                    continue;
                }
                PARTS[part_id].0
            };
            let x = 95. + (n % 2) as f32 * 317.;
            let y = 507. + (n / 2) as f32 * 36.;
            if i < GUNS.len() {
                gun(&mut p.at(x - 11., y, 1.13), i, 0., 0)
            } else {
                part(&mut p.at(x, y, 0.86), part_id)
            }
            p.left(x + 52., y, 23., 177., name, K);
            n += 1;
        }
        if n == 0 && f.t.trinkets > 0 {
            p.word(360., 517., 22., 387., "KEEPSAKES FOR THIS RIDE", G)
        }
        let mut j = 0;
        for i in 0..4 {
            if f.t.trinkets & (1 << i) != 0 {
                let x = 84. + (j % 2) as f32 * 324.;
                let y = if n < 9 {
                    628. + (j / 2) as f32 * 177. + ((n + 1) / 2) as f32 * 33.
                } else {
                    876. + (j / 2) as f32 * 57.
                };
                crate::trail::keepsake(
                    &mut p.at(x, y, if n < 9 { 0.98 } else { 0.62 }),
                    i + 1,
                    0.52,
                );
                p.left(x + 52., y, 23., 210., crate::trail::BONUS[i as usize], K);
                j += 1;
            }
        }
        if n == 0 && j == 0 {
            p.star(360., 685., 13., 4, 0.27, 0., K, 0.);
            for d in [-1., 1.] {
                stroke(
                    p,
                    (360. + d * 28., 685.),
                    (360. + d * 142., 685.),
                    1.31,
                    0.02,
                    G,
                );
            }
            p.word(360., 785., 28., 570., "NO GEAR FOUND YET", K);
            p.word(360., 857., 24., 614., "USE THE MAP TO FIND GEAR.", G);
        }
        p.word(
            360.,
            992.,
            21.,
            615.,
            &format!(
                "{} XP   /   +{}% DAMAGE   /   {} FINDS",
                f.t.xp,
                (f.t.xp / 50).min(40) * 5,
                f.t.trinkets.count_ones()
            ),
            G,
        );
        rule(p, 54., 666., 1036.);
        let (name, v) = crate::trail::closest(f);
        let mut compass = p.pose(100., 1114., 1., 1., v.angle());
        compass.ring(0., 0., 34., 2.5, K);
        compass.solid("-25 0 -4 -9 -4 9 Z", G);
        compass.solid("-5 -10 29 0 -5 10 2 0 Z", K);
        p.left(
            171.,
            1116.,
            28.,
            478.,
            &format!("{name} / {} PACES", (v.len() / 20.).ceil() as i32),
            K,
        );
        let _w = if self.g.pack_origin == Scene::Choice && f.done == 0. {
            f.t.wave / 10 * 10 + 10
        } else {
            f.t.wave.div_ceil(10) * 10
        };
        p.word(
            360.,
            1227.,
            27.,
            621.,
            "BANK GOLD AT WAVE END. SAVE AT A RANCH.",
            K,
        );
        p.word(
            360.,
            1294.,
            22.,
            625.,
            "LEAVING EARLY COSTS EVERYTHING IN THIS BAG.",
            G,
        );
    }
    fn abandon(&mut self, p: &mut Pen) {
        strip(p, 164., "RETURN TO THE MENU");
        crate::trail::box_art(&mut p.at(360., 565., 4.19), 0, 0.69);
        big(p, 784., "END RIDE?", 364.);
        p.word(
            360.,
            901.,
            27.,
            616.,
            &match (self.g.f.bag.coins, self.g.f.bag.count()) {
                (0, 0) => "YOUR SADDLEBAG IS EMPTY.".to_string(),
                (g, 0) => format!("LEAVE {g} GOLD BEHIND?"),
                (g, 1) => format!("LEAVE {g} GOLD AND 1 ITEM BEHIND?"),
                (g, n) => format!("LEAVE {g} GOLD AND {n} ITEMS BEHIND?"),
            },
            K,
        );
        p.word(360., 961., 27., 578., "BANKED GEAR AND GOLD ARE SAFE.", G);
        self.btn(p, B::Back, 360., 1178., 526., "GO BACK", true);
        self.btn(p, B::End, 360., 1347., 526., "END RIDE", false)
    }
    fn over(&mut self, p: &mut Pen) {
        let t = self.g.age;
        let f = &self.g.f;
        strip(p, 183., "END OF THE TRAIL");
        p.dot(360., 499., 175., 0xffeceef0);
        let mut q = p.at(360., 684., 2.6 * drop_in(t).max(0.01));
        q.shape("-43 0 -43 -68 C -42 -121 44 -120 43 -69 42 0 Z", W, 2.);
        q.word(0., -59., 18., 54., "R.I.P.", K);
        q.ink(
            "-31 -33 32 -33 M -25 -28 22 -28 M -60 0 60 0 M -46 6 17 6",
            1.7,
        );
        hat(&mut q.pose(-27., -89., 0.82, 0.82, -0.41), false);
        world::grass(p, 207., 690., 2.6);
        world::grass(p, 514., 692., 2.3);

        big(p, 830., &format!("WAVE {}", f.t.wave), 370.);
        p.word(
            360.,
            921.,
            25.,
            612.,
            &format!("DONE IN BY {}", NAMES[f.last]),
            K,
        );
        p.word(
            360.,
            976.,
            22.,
            464.,
            &format!("BEST SCORE  {}", self.g.save.high),
            G,
        );
        rule(p, 60., 659., 1005.);
        for (i, (s, v)) in [
            ("KILLS", f.t.kills),
            ("LOST GOLD", self.g.lost),
            ("SCORE", f.t.score),
        ]
        .iter()
        .enumerate()
        {
            let x = 160. + i as f32 * 200.;
            p.word(x, 1053., 24., 150., s, G);
            p.word(x, 1124., 41., 157., &v.to_string(), K)
        }
        self.btn(p, B::Start, 360., 1273., 542., "RIDE AGAIN", true);
        self.btn(p, B::Camp, 360., 1418., 542., "MAIN MENU", false)
    }
}

// This miniature runs the game simulation in isolation at half speed.
// Switching tabs or revisiting the controls cannot touch the live ticket.
fn range_study(demo: &mut Option<(Fight, u32)>, p: &mut Pen, g: &Game) {
    let tick = ((g.age * 61.) as u32) % 123;
    let (muzzle, style) = (g.save.muzzle, g.save.style);
    if demo.as_ref().is_none_or(|(f, n)| {
        tick < *n
            || f.style != style
            || f.muzzle != muzzle
            || f.marker != g.save.marker
            || f.print != g.save.print
            || f.t.gun != g.save.equip
    }) {
        let mut ticket = Save::default().fresh(1008);
        ticket.gun = g.save.equip;
        let mut f = Fight::new(ticket);
        f.marker = g.save.marker;
        f.print = g.save.print;
        f.next = 200.;
        f.cool = 0.27;
        f.g.gap = 5.;
        f.spawn(2);
        let e = &mut f.foes[0];
        e.p = START + V(350., -24.);
        e.dir = V(-1., 0.);
        e.born = 0.;
        e.hp = 500.;
        e.max = 500.;
        e.wait = 20.;
        e.breed = Breed::Common;
        f.style = style;
        f.muzzle = muzzle;
        *demo = Some((f, 0))
    }
    let (f, n) = demo.as_mut().unwrap();
    for _ in *n..tick {
        f.update(ZERO)
    }
    *n = tick;
    let mut q = p.at(360., 501., 0.895);
    q.wash = 0;
    // A rubbed charcoal strip, with a few bent grasses at the lip.
    q.solid("-316 -46 Q -308 -115 -261 -124 -93 -130 135 -146 250 -152 305 -120 342 -7 316 116 205 136 39 129 -149 143 -291 130 -331 79 Z",0xff939396);
    for i in 0..267 {
        let y = i as f32 - 137.;
        let e = 1. - (y / 155.).powi(4) * 0.19;
        let v = 132 + (rnd(i + 2) * 14.) as u32;
        q.l(
            -(286. + rnd(i + 4) * 64.) * e,
            y + 9.,
            (296. + rnd(i + 9) * 60.) * e,
            y - 9.,
            1.4 + rnd(i + 99) * 1.6,
            0xff000000 + 0x010101 * v,
        );
    }
    for i in 0..1860 {
        let x = (rnd(i * 7) - 0.5) * 628.;
        let y = (rnd(i * 7 + 23) - 0.5) * 241.;
        q.l(
            x,
            y,
            x + 1. + rnd(i + 64) * 3.,
            y - 1.,
            0.82,
            if i % 2 == 1 { 0xffaaaaad } else { 0xff747477 },
        );
    }
    for (x, y) in [
        (-271., 11.),
        (231., -90.),
        (-51., 95.),
        (-92., -99.),
        (277., 63.),
    ] {
        for j in 0..11 {
            let a = x + j as f32 * 3.4;
            let b = (rnd(j * 47) - 0.35) * 16.;
            q.quad(
                (a, y),
                (a + 2., y - 6.),
                (a + b, y - 5. - rnd(j + 9) * 17.),
                1.5,
                0xff404046,
            )
        }
    }
    let mut q = q.at(-147. - START.0 * 0.90, -2. - START.1 * 0.90, 0.90);
    crate::boots::cast(&mut q, f, 1.);
    crate::action::hero(&mut q, f);
    let e = &f.foes[0];
    let b = crate::rig::live(e, f.time);
    let src = crate::stride::foot_origin(e);
    let mesh = crate::rig::skin(&b, ZERO);
    let mut w = q.at(src.0, src.1, e.scale());
    mesh.shadow(&mut w, b.id, 0.);
    foe(&mut q, e, &b, &mesh, f.style);
    crate::pulse::flight(&mut q, f);
    for z in &f.fx {
        crate::action::effect(&mut q, z, f.marker, f.print.dye);
    }
}
