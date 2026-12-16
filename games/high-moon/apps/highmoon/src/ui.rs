//! One coordinate system for the printed controls and their touch areas.
use crate::{action::*, book::*, cast::*, game::*, ink::*, props::*, range::*, world};
use std::f32::consts::PI;
use violet::Canvas;
use Key as B;
pub struct Page {
    back: crate::land::Atlas,
    stock: Option<(i32, Vec<u32>)>,
}
impl Page {
    pub fn new() -> Self {
        Self {
            back: Default::default(),
            stock: None,
        }
    }
    pub fn release(&mut self) {
        self.stock = None;
        self.back = Default::default()
    }
    pub fn draw(&mut self, c: &mut Canvas, g: &mut Game) {
        let key = match g.scene {
            Scene::Cover => 0,
            Scene::Play => 1 + g.f.ground as i32,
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
                world::paper(c);
                if key == 0 {
                    world::cover(&mut Pen::new(c), night);
                }
                self.stock = Some((code, c.px.to_vec()));
            }
        }
        g.buttons.clear();
        let mut p = Pen::new(c);
        let mut ui = Ui { g };
        ui.draw(&mut p);

        if let Some((s, left)) = ui.g.banner {
            let u = (left * 6.).min(1.).min((1.2 - left) * 12. + 0.15);
            let y = if ui.g.scene == Scene::Parts {
                1276.
            } else {
                1514.
            };
            let mut q = p.at(360., y, u);
            panel(&mut q, 435., 74., true);
            q.word(0., 0., 27., 375., s, W)
        }
        if ui.g.error {
            p.word(360., 1526., 22., 622., "SAVE FAILED / THIS SESSION ONLY", K)
        }
    }
}
fn panel(p: &mut Pen, w: f32, h: f32, dark: bool) {
    let x = w * 0.5;
    if dark {
        // Dry side strokes leave the smallest paper holes at the ends.
        for i in 0..48 {
            let a = i as f32 / 47.;
            let y = (a - 0.5) * h;
            let edge = 5. + (2. * a - 1.).abs().powi(6) * 11.;
            let left = -x + rnd(i * 41) * edge;
            let right = x - rnd(i * 31 + 9) * edge;
            p.l(left, y + 2.4 * (a * 6.).cos(), right, y - 1.7, 4.3, K);
            if i % 4 == 1 {
                p.l(
                    left - 3.,
                    y - 1.,
                    left + 11. + rnd(i) * 27.,
                    y - 2.,
                    1.1,
                    0xff303137,
                );
            }
        }
    } else {
        p.l(-x + 16., h * 0.46, x - 11., h * 0.46, 1.4, 0xff636974);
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
    p.l(x0, y, x1, y + 0.5, 1.92, 0xff626978);
    p.l(x0 + 19., y + 2., x0 + (x1 - x0) * 0.22, y, 0.88, 0xff414650);
}
fn big(p: &mut Pen, y: f32, s: &str, max: f32) {
    p.text(360., y, 56., max, s, K, 0., 1.57);
}
fn strip(p: &mut Pen, y: f32, s: &str) {
    p.word(360., y, 26., 461., s, 0xff414856);
}
fn meter(p: &mut Pen, x: f32, y: f32, w: f32, h: f32, share: f32) {
    p.l(x, y, x + w, y, h + 5., K);
    p.l(x, y, x + w, y, h, W);
    if share > 0. {
        p.l(x, y, x + w * share.min(1.), y, h - 2., K)
    }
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
struct Ui<'a> {
    g: &'a mut Game,
}
impl Ui<'_> {
    fn zone(&mut self, k: Key, x: f32, y: f32, w: f32, h: f32) -> f32 {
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
        panel(&mut q, w, 96., dark);
        q.word(0., 0., 34., w - 55., s, if dark { W } else { K })
    }
    fn round(&mut self, p: &mut Pen, k: Key, x: f32, y: f32, d: f32) {
        let sc = self.zone(k, x, y, 120., 122.);
        let mut q = p.at(x, y, sc);
        arrow(&mut q, d);
    }
    fn wallet(&mut self, p: &mut Pen, x: f32, y: f32) {
        coin(&mut p.at(x, y, 1.28));
        p.left(
            x + 30.,
            y,
            29.,
            (696. - x - 30.).min(145.),
            &self.g.save.coins.to_string(),
            K,
        )
    }
    fn title(&mut self, p: &mut Pen, s: &str) {
        self.round(p, B::Back, 77., 148., -1.);
        p.text(361., 148., 41., 350., s, K, 0., 1.72);
        if matches!(self.g.scene, Scene::Store | Scene::Parts) {
            self.wallet(p, 569., 148.);
        }
        rule(p, 41., 678., 229.)
    }
    fn sound(&mut self, p: &mut Pen, x: f32, y: f32) {
        let sc = self.zone(B::Toggle, x, y, 118., 121.);
        audio(&mut p.at(x, y, sc * 1.14), self.g.save.audio)
    }
    fn draw(&mut self, p: &mut Pen) {
        use Scene::*;
        match self.g.scene {
            Cover => self.cover(p),
            Guide => self.guide(p),
            Store => self.store(p),
            Parts => self.parts(p),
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
        let id = self.g.save.equip;
        let t = self.g.t;
        world::moving_cover(
            p,
            if self.g.save.motion {
                (t * 16.).floor() / 16.
            } else {
                2.
            },
            id,
            self.g.save.load[id],
        );
        let night = self.g.save.ticket.as_ref().map_or(self.g.night_start, |t| {
            (32 * 120..81 * 120).contains(&t.clock)
        });
        if night {
            p.wash = 3;
        }
        let sc = self.zone(B::Help, 102., 111., 143., 120.);
        p.word(102., 111., 23. * sc, 107., "HELP", K);
        self.sound(p, 612., 111.);
        p.wash = 0;
        if let Some(t) = self.g.save.ticket.as_ref() {
            p.word(
                360.,
                1064.,
                28.,
                502.,
                &format!(
                    "{}  /  {}",
                    LAND[(t.wave as usize - 1) / 5 % 3],
                    GUNS[self.g.save.equip].name
                ),
                K,
            )
        } else {
            for (x, night, label) in [(245., false, "DAY"), (469., true, "NIGHT")] {
                let sc = self.zone(B::Sky(night), x, 1060., 218., 120.);
                let on = night == self.g.night_start;
                let c = if on { K } else { 0xff535966 };
                let mut q = p.at(x, 1059., sc);
                phase_icon(&mut q.at(-61., 0., 0.85), night, c);
                q.word(19., 0., 26., 103., label, c);
                if on {
                    q.ink("-83 39 Q 0 33 86 35 M -43 43 53 39", 2.4)
                }
            }
        }
        let s = if let Some(ref t) = self.g.save.ticket {
            if self.g.save.choosing {
                format!("RESUME / WAVE {}", t.wave)
            } else {
                format!("RESUME / WAVE {}", t.wave)
            }
        } else {
            "RIDE OUT".to_string()
        };
        let sc = self.zone(B::Ride, 360., 1200., 618., 159.);
        let mut q = p.at(359., 1196., sc);
        panel(&mut q, 522., 106., true);
        q.word(0., 0., 42., 432., &s, W);
        for (x, key, label) in [(205., B::Shop, "ARMORY"), (515., B::Journal, "FIELD GUIDE")] {
            let scale = self.zone(key, x, 1359., 295., 126.);
            p.word(x, 1359., 30. * scale, 259., label, K);
        }
        p.l(360., 1331., 360., 1381., 1.72, G);
        let weapon = GUNS[id].name;
        let s = if self.g.save.best > 0 {
            format!("{}   /   BEST WAVE {}", weapon, self.g.save.best)
        } else {
            format!("EQUIPPED   /   {}", weapon)
        };
        p.word(360., 1481., 22., 553., &s, 0xff454d59);
    }
    fn guide(&mut self, p: &mut Pen) {
        self.title(p, "TRAIL RULES");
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
        p.word(360., 1119., 28., 626., "TAP THE HEARTS TO PAUSE.", K);
        p.word(360., 1187., 27., 620., "WALK UP TO A CACHE TO LOOT IT.", K);
        p.word(360., 1256., 24., 621., "BANK YOUR BAG EVERY TENTH WAVE.", K);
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
    fn store(&mut self, p: &mut Pen) {
        self.title(p, "ARMORY");
        let id = self.g.sel;
        let gun_id = GUNS[id];
        let equipped = self.g.save.equip == id;
        let owned = self.g.save.owned & (1 << id) != 0;
        let label = if equipped {
            "EQUIPPED"
        } else if owned {
            "OWNED"
        } else {
            "FOR SALE"
        };
        p.word(
            360.,
            292.,
            25.,
            536.,
            &format!("{}   /   {}", gun_id.class, label),
            0xff454954,
        );
        let size = [9.8, 7.6, 8.8, 6.4, 9.4][id];
        let centre = [9., 9., 9., 10., 10.][id];
        let mut q = p.pose(360. + self.g.flip * 58., 460., size, size, -0.18);
        gun(&mut q.at(-centre, 0., 1.), id, 0., self.g.save.load[id]);
        self.round(p, B::Left, 70., 469., -1.);
        self.round(p, B::Right, 650., 469., 1.);
        big(p, 654., gun_id.name, 567.);
        p.word(360., 735., 25., 597., gun_id.flavor, G);
        for i in 0..5 {
            let x = 112. + 124. * i as f32;
            let z = self.zone(B::Select(i), x, 882., 122., 162.);
            let r = [2., 1.65, 1.88, 1.37, 2.02][i] * z;
            gun(
                &mut p.pose(x - r * 8., 864., r, r, -0.23),
                i,
                0.,
                self.g.save.load[i],
            );
            if id == i {
                p.solid(
                    &format!(
                        "{} 921 {} 918 {} 924 {} 927 Z",
                        x - 47.,
                        x + 45.,
                        x + 29.,
                        x - 42.
                    ),
                    K,
                );
            }
            if self.g.save.equip == i {
                p.ink(
                    &format!("{} 804 {} 811 {} 796", x - 8., x - 1., x + 12.),
                    3.,
                );
            }
        }
        rule(p, 57., 663., 970.);
        let mut t = self.g.save.fresh(1);
        t.gun = id;
        t.mods = self.g.save.load[id];
        let g = t.stat();
        for (i, (tag, value)) in [
            (
                "DAMAGE",
                if g.pellets > 1 {
                    format!("{:.0} X {}", g.dmg, g.pellets)
                } else {
                    format!("{:.0}", g.dmg)
                },
            ),
            ("SHOTS", g.cap.to_string()),
            ("RELOAD", format!("{:.2} S", g.reload)),
            ("PER SEC", format!("{:.1}", 1. / g.gap)),
        ]
        .iter()
        .enumerate()
        {
            let x = 135. + i as f32 * 151.;
            p.word(x, 1041., 21., 137., tag, G);
            p.word(x, 1112., 33., 128., value, K);
        }
        let action = if equipped {
            "ATTACHMENTS".to_string()
        } else if owned {
            "EQUIP".to_string()
        } else {
            format!("BUY AND EQUIP   /   {} GOLD", g.price)
        };
        self.btn(p, B::Buy, 360., 1251., 593., &action, true);
        self.btn(p, B::Back, 360., 1416., 388., "MAIN MENU", false);
    }
    fn parts(&mut self, p: &mut Pen) {
        self.title(p, "ATTACHMENTS");
        let eq = self.g.save.equip;
        let load = self.g.save.load[eq];
        let slot = self.g.slot;
        let spend = points(load);
        let size = [5., 4.4, 4.8, 3.7, 5.][eq];
        gun(&mut p.pose(140., 355., size, size, -0.27), eq, 0., load);
        p.left(334., 314., 36., 334., GUNS[eq].name, K);
        p.left(
            334.,
            390.,
            25.,
            321.,
            &format!("{} POINTS LEFT", 100 - spend),
            G,
        );
        meter(p, 61., 465., 598., 12., spend as f32 / 100.);
        for i in 0..4 {
            let x = 130. + i as f32 * 153.;
            let sc = self.zone(B::Slot(i), x, 591., 151., 171.);
            let mut q = p.at(x, 588., sc);
            if i == slot {
                q.ink("-61 67 Q -6 63 62 65 M -37 70 43 68", 2.4);
            }
            let pair = (load >> (i * 2)) & 3;
            let n = i * 2 + if pair == 2 { 1 } else { 0 };
            part(&mut q.at(0., -22., 1.06), n);
            q.word(0., 31., 23., 134., SLOTS[i], K);
            if pair > 0 {
                q.ink("28 -28 36 -21 47 -36", 3.3);
            }
        }
        p.word(360., 734., 23., 583., "CHOOSE ONE PER SLOT", G);
        for j in 0..2 {
            let i = slot * 2 + j;
            let partdata = &PARTS[i];
            let fitted = load & (1 << i) != 0;
            let own = self.g.save.parts & (1 << i) != 0;
            let next = points(switch(load, i));
            let y = 887. + 231. * j as f32;
            rule(p, 56., 664., y - 103.);
            part(&mut p.at(105., y, 1.43), i);
            p.left(176., y - 48., 30., 263., partdata.0, K);
            p.left(176., y + 7., 22., 274., partdata.1, 0xff393e48);
            p.left(
                176.,
                y + 60.,
                21.,
                261.,
                &format!("{} POINTS", partdata.3),
                G,
            );
            let a = if fitted {
                "REMOVE".to_string()
            } else if next > 100 {
                "OVER LIMIT".to_string()
            } else if own {
                "FIT".to_string()
            } else {
                format!("BUY  {} G", partdata.2)
            };
            let z = self.zone(B::Part(i), 552., y, 228., 155.);
            let mut q = p.at(553., y, z);
            panel(&mut q, 195., 81., !fitted && next <= 100);
            q.word(
                0.,
                0.,
                25.,
                171.,
                &a,
                if fitted || next > 100 { K } else { W },
            );
        }
        if self.g.banner.is_none() {
            p.word(360., 1285., 21., 598., "BUY ONCE. FIT TO ANY GUN.", G);
        }
        self.btn(p, B::Back, 360., 1413., 513., "DONE", true);
    }
    fn journal(&mut self, p: &mut Pen) {
        self.title(p, "FIELD GUIDE");
        let t = self.g.t;
        let page = self.g.info.max(1);
        let k = match page {
            11 => 1,
            12 => 2,
            _ => page,
        };
        strip(p, 323., "THE WANTED LIST");
        let mut q = p.at(360. + self.g.flip.powi(3) * 100., 624., 1.);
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
            ][page],
            K,
        );
        p.word(
            360.,
            910.,
            23.,
            536.,
            &format!(
                "{}  /  {} OF 12",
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
        if f.dark() > 0.55 {
            p.wash = 3
        }
        health(p, 23., y, &f.t, 396., f.hurt);
        let pulse = if self.g.save.motion {
            ((f.combo - 1.95) / 0.23).clamp(0., 1.)
        } else {
            0.
        };
        p.word(
            597.,
            y,
            30. + 4. * pulse,
            192.,
            &format!("{:05}", f.t.score),
            K,
        );
        p.wash = 0;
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
            self.btn(p, B::Pack, 167., 1432., 262., "BAG", false);
            self.btn(p, B::Camp, 482., 1432., 356., "BANK + RETURN", true);
        } else {
            self.btn(p, B::Pack, 172., 1432., 284., "SADDLEBAG", false);
            p.word(
                494.,
                1431.,
                24.,
                302.,
                &format!("BANK AFTER WAVE {}", (wave / 10 + 1) * 10),
                G,
            );
        }
    }
    fn pause(&mut self, p: &mut Pen) {
        let f = &self.g.f;
        let t = &f.t;
        strip(p, 133., "RIDE PAUSED");
        big(p, 255., &format!("WAVE {}", t.wave), 494.);
        p.word(360., 351., 26., 584., &stage_title(f), 0xff454b55);
        let count = f.bag.count();
        let cash = f.bag.coins;
        let next = t.wave.div_ceil(10) * 10;
        let hand = if self.g.save.motion { self.g.t } else { 0. };
        crate::dirt::cast(p, V(201., 658.), 2.1, 1, 46, 0., 1.);
        actor(
            &mut p.at(196., 655., 2.07),
            &Actor {
                time: hand,
                weapon: t.gun,
                mods: t.mods,
                angle: 0.11,
                ..Actor::default()
            },
        );
        p.left(369., 471., 32., 287., f.g.name, K);
        p.left(370., 542., 25., 283., &format!("{} POINTS", t.score), G);
        health(p, 356., 610., t, 276., 0.);
        self.btn(p, B::Continue, 360., 783., 575., "RESUME", true);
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
            (B::Options, "SETTINGS", "SOUND, SHAKE, HITS".to_string()),
        ]
        .iter()
        .enumerate()
        {
            let y = 947. + i as f32 * 131.;
            let sc = self.zone(*key, 360., y, 623., 125.);
            p.left(74., y, 31. * sc, 240., label, K);
            p.text(580., y, 21., 249., note, 0xff424853, 1., 1.36);
            p.at(632., y, 1.).ink("-9 -14 6 0 -8 13", 3.6);
            rule(p, 68., 653., y + 62.);
        }
        let sc = self.zone(B::Abandon, 360., 1391., 550., 131.);
        p.word(360., 1374., 31. * sc, 466., "END RIDE", K);
        p.word(
            360.,
            1443.,
            21.,
            600.,
            &format!("LOOT IS AT RISK UNTIL WAVE {next} IS CLEAR"),
            G,
        );
    }
    fn options(&mut self, p: &mut Pen) {
        self.title(p, "SETTINGS");
        for (i, (key, name, on)) in [
            (B::Toggle, "SOUND", self.g.save.audio),
            (B::Motion, "CAMERA SHAKE", self.g.save.motion),
        ]
        .into_iter()
        .enumerate()
        {
            let y = 360. + i as f32 * 170.;
            let sc = self.zone(key, 360., y, 620., 149.);
            p.left(77., y, 31., 370., name, K);
            let mut q = p.at(558., y, sc);
            panel(&mut q, 164., 77., on);
            q.word(
                0.,
                0.,
                27.,
                129.,
                if on { "ON" } else { "OFF" },
                if on { W } else { K },
            );
            rule(p, 70., 650., y + 84.);
        }
        p.word(360., 737., 33., 573., "HIT EFFECT", K);
        let u = (self.g.t * 0.65).fract();
        let style = self.g.save.style;
        actor(
            &mut p.at(361., 1077., 2.33),
            &Actor {
                kind: 5,
                variation: 1,
                angle: 1.28,
                time: self.g.t,
                hit: (1. - u * 3.4).max(0.),
                style,
                ..Actor::default()
            },
        );
        if u < 0.26 {
            strike(&mut p.at(373., 931., 1.4), u / 0.26, true, 375, style);
        }
        for i in 0..3 {
            let x = 160. + 200. * i as f32;
            let sc = self.zone(B::Ink(i), x, 1202., 194., 129.);
            let mut q = p.at(x, 1202., sc);
            panel(&mut q, 184., 82., style == i);
            q.word(
                0.,
                0.,
                29.,
                150.,
                ["INK", "CUT", "FLASH"][i as usize],
                if style == i { W } else { K },
            );
        }
        self.btn(p, B::Back, 360., 1406., 539., "DONE", true);
    }
    fn arrival(&mut self, p: &mut Pen) {
        let f = &self.g.f;
        let level = (f.t.wave - 1) / 5 + 1;
        strip(p, 166., "NEXT STOP");
        big(p, 293., LAND[f.region()], 459.);
        crate::stop::scene(p, self.g.age, level);
        self.btn(p, B::Continue, 360., 1400., 562., "RIDE ON", true)
    }
    fn pack(&mut self, p: &mut Pen) {
        self.title(
            p,
            ["SADDLEBAG", "LOADOUT", "TRAIL MAP"][self.g.bag_page as usize],
        );
        if self.g.bag_page == 2 {
            crate::trail::chart(p, &self.g.f, self.g.t);
            self.round(p, B::Left, 81., 1114., -1.);
            self.round(p, B::Right, 639., 1114., 1.);
            self.btn(p, B::Map, 360., 1430., 504., "SADDLEBAG", true);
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
        crate::trail::box_art(&mut p.at(169., 419., 2.06), 0, 0.91);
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
        for i in 0usize..13 {
            let part_id = i.saturating_sub(5usize);
            let name = if i < 5 {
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
            let y = 542. + (n / 2) as f32 * 82.;
            if i < 5 {
                gun(&mut p.at(x - 11., y, 1.13), i, 0., 0)
            } else {
                part(&mut p.at(x, y, 0.86), part_id)
            }
            p.left(x + 52., y, 23., 177., name, K);
            n += 1;
        }
        if n == 0 {
            crate::trail::box_art(&mut p.at(355., 694., 1.55), 2, 0.);
            p.word(360., 785., 28., 570., "NO GEAR FOUND YET", K);
            p.word(360., 857., 24., 614., "USE THE MAP TO FIND GEAR.", G);
        }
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
        let w = if self.g.pack_origin == Scene::Choice && f.done == 0. {
            f.t.wave / 10 * 10 + 10
        } else {
            f.t.wave.div_ceil(10) * 10
        };
        p.word(
            360.,
            1227.,
            27.,
            621.,
            &format!("BANK AND RETURN AFTER WAVE {w}"),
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
