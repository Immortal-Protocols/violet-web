//! The menu state machine, one-finger controls and wave checkpoint boundary.
use crate::{book::*, ink::noise, range::*};
#[derive(Clone, Copy, Debug, Eq, PartialEq)]
pub enum Scene {
    Cover,
    Riders,
    Ranch,
    Guide,
    Store,
    Journal,
    Play,
    Pause,
    Options,
    Abandon,
    Choice,
    Over,
    Arrival,
    Pack,
}
#[derive(Clone, Copy, Debug, Eq, PartialEq)]
pub enum Key {
    Ride,
    Roster,
    Choose(u8),
    Deposit,
    Rest,
    Sky(bool),
    Dread,
    Marker(u8),
    Effects(u8),
    Dye(u8),
    Tail(u8),
    Hold(u8),
    Try(usize),
    Start,
    Shop,
    Help,
    Journal,
    Back,
    Toggle,
    Motion,
    Ink(u8),
    Flame(u8),
    Left,
    Right,
    Buy,
    Part(usize),
    Slot(usize),
    Pause,
    Reload,
    Continue,
    Camp,
    Options,
    Abandon,
    End,
    Pick(usize),
    GuideNext,
    Pack,
    Gear,
    Map,
    Pin(i32, i32, u8),
    Atlas,
}
pub struct Button {
    pub origin: V,
    pub size: V,
    pub key: Key,
}
impl Button {
    pub fn inside(&self, p: V) -> bool {
        let d = p - self.origin;
        d.0.abs() < self.size.0 * 0.5 && d.1.abs() < self.size.1 * 0.5
    }
}
pub struct Game {
    pub save: Save,
    pub scene: Scene,
    pub f: Fight,
    pub hand: [usize; 3],
    pub t: f32,
    pub age: f32,
    pub sel: usize,
    pub slot: usize,
    pub info: usize,
    pub preview: Option<usize>,
    pub drag_part: Option<(usize, V, V)>,
    pub snap: Option<(usize, V, f32)>,
    pub swipe: Option<V>,
    pub touch: Option<V>,
    pub stick: V,
    pub dragged: bool,
    pub dir: V,
    pub keys: V,
    pub pressed: Option<Key>,
    pub buttons: Vec<Button>,
    pub banner: Option<(&'static str, f32)>,
    pub dirty: bool,
    pub error: bool,
    pub seed: u32,
    pub cues: Vec<Cue>,
    pub carry: f32,
    pub flip: f32,
    pub pulse: Option<(Key, f32)>,
    pub return_to: Scene,
    pub pack_origin: Scene,
    pub bag_page: u8,
    pub lost: u32,
    pub from_help: bool,
    pub night_start: bool,
    pub effects: u8,
    pub ranch: usize,
    pub sheltered: bool,
    pub ranch_lock: bool,
}
impl Game {
    pub fn new(save: Save, seed: u32) -> Self {
        let f = Fight::new(save.fresh(seed));
        let sel = save.equip;
        Self {
            save,
            scene: Scene::Cover,
            f,
            hand: [0; 3],
            t: 0.,
            age: 0.,
            sel,
            slot: 1,
            preview: None,
            drag_part: None,
            snap: None,
            info: 0,
            swipe: None,
            touch: None,
            dragged: false,
            stick: ZERO,
            dir: ZERO,
            keys: ZERO,
            pressed: None,
            buttons: vec![],
            banner: None,
            dirty: false,
            error: false,
            seed,
            cues: vec![],
            carry: 0.,
            flip: 0.,
            pulse: None,
            return_to: Scene::Cover,
            from_help: false,
            pack_origin: Scene::Pause,
            bag_page: 0,
            lost: 0,
            night_start: false,
            effects: 0,
            ranch: 0,
            sheltered: false,
            ranch_lock: false,
        }
    }
    pub fn message(&mut self, s: &'static str) {
        self.banner = Some((s, 1.2))
    }
    pub fn reset_touch(&mut self) {
        self.pressed = None;
        self.drag_part = None;
        self.swipe = None;
        self.touch = None;
        self.dir = ZERO;
        self.keys = ZERO
    }
    pub fn goto(&mut self, s: Scene) {
        self.scene = s;
        self.snap = None;
        self.preview = None;
        self.buttons.clear();
        self.reset_touch();
        self.age = 0.;
        self.banner = None;
        self.pulse = None;
        self.carry = 0.;
        self.flip = 0.;
    }
    pub fn hit(&self, p: V) -> Option<Key> {
        // A thumb can cover two adjacent seals. Resolve those by distance,
        // leaving the normal paint order alone for other interactions.
        if self.scene == Scene::Pack && self.bag_page == 2 {
            if let Some(place) = self
                .buttons
                .iter()
                .filter(|b| matches!(b.key, Key::Pin(..)) && b.inside(p))
                .min_by(|a, b| (a.origin - p).len().total_cmp(&(b.origin - p).len()))
            {
                return Some(place.key);
            }
        }
        if self.scene == Scene::Store {
            if let Some(seal) = self
                .buttons
                .iter()
                .filter(|b| matches!(b.key, Key::Slot(_)) && b.inside(p))
                .min_by(|a, b| (a.origin - p).len().total_cmp(&(b.origin - p).len()))
            {
                return Some(seal.key);
            }
        }
        self.buttons
            .iter()
            .rev()
            .find(|k| k.inside(p))
            .map(|b| b.key)
    }
    pub fn down(&mut self, p: V) {
        if self.scene == Scene::Play {
            self.pressed = None;
            self.dragged = false;
            self.touch = Some(p);
            self.stick = p;
            self.dir = ZERO;
            return;
        }
        if p.1 > 1488. || self.age < 0.1 {
            return;
        }
        self.pressed = self.hit(p);
        if let Some(Key::Try(i)) = self.pressed {
            self.drag_part = Some((i, p, p));
            return;
        }
        if matches!(self.scene, Scene::Store | Scene::Journal) && p.1 > 247. && p.1 < 980. {
            self.swipe = Some(p)
        }
    }
    pub fn drag(&mut self, p: V) {
        if let Some((i, start, _)) = self.drag_part {
            self.drag_part = Some((i, start, p));
            return;
        }
        if let Some(start) = self.swipe {
            let v = p - start;
            if v.0.abs() > 98. && v.0.abs() > v.1.abs() * 1.32 {
                self.pressed = None;
                self.swipe = None;
                self.act(if v.0 < 0. { Key::Right } else { Key::Left });
                return;
            }
        }
        if self.touch.is_some() {
            let diff = p - self.stick;
            let len = diff.len();
            if len > 6. {
                self.dragged = true
            }
            if len > 76. {
                self.stick = p - diff.unit() * 76.
            }
            self.dir = diff.unit() * ((len - 6.) / 57.).clamp(0., 1.);
        } else if self.pressed.is_some() && self.hit(p) != self.pressed {
            self.pressed = None
        }
    }
    pub fn up(&mut self, p: V) {
        if let Some((i, start, last)) = self.drag_part.take() {
            self.pressed = None;
            let point = if p == ZERO { last } else { p };
            let tap = (point - start).len() < 20.;
            let drop = crate::bench::accepts(point, self.slot);
            if tap || drop {
                let bit = 1 << i;
                if !tap
                    && self.save.parts & bit != 0
                    && self.save.load[self.sel] & bit == 0
                    && points(switch(self.save.load[self.sel], i)) <= 100
                {
                    self.act(Key::Part(i));
                } else {
                    self.act(Key::Try(i));
                }
                self.snap = Some((i, point, 0.));
            }
            return;
        }
        if self.scene == Scene::Play {
            if let Some(first) = self.touch.take() {
                let tip = if p == ZERO { first } else { p };
                let tap = !self.dragged
                    && (tip - first).len() < 10.
                    && self.dir.len() <= 0.001
                    && (self.stick - first).len() < 1.;
                let y = if cfg!(target_os = "macos") { 58. } else { 104. };
                // Only a stationary release in the icon may switch sound.
                if tap && (first.0 - 66.).abs() < 52. && (first.1 - y - 127.).abs() < 52. {
                    self.dir = ZERO;
                    self.act(Key::Toggle);
                    return;
                }
                if tap
                    && (first.1 - y).abs() < 58.
                    && first.0 < (self.f.t.max() as f32 * 54.52 + 39.).min(438.)
                {
                    self.blur();
                } else if tap
                    && (first - V(622., y + 119.)).len() < 83.
                    && self.f.done == 0.
                    && self.f.dead == 0.
                {
                    self.pack_origin = Scene::Pause;
                    self.bag_page = 2;
                    self.goto(Scene::Pack);
                } else if tap {
                    if let Some(j) = self
                        .shelter()
                        .filter(|_| (first.0 - 360.).abs() < 179. && (first.1 - 1372.).abs() < 61.)
                    {
                        self.enter_yard(j)
                    } else {
                        self.f.start_reload()
                    }
                }
            }
            self.dir = ZERO;
            return;
        }

        self.dir = ZERO;
        self.touch = None;
        self.swipe = None;
        if let Some(k) = self.pressed.take() {
            if self.hit(p) == Some(k) || (p.0 == 0. && p.1 == 0.) {
                self.act(k)
            }
        }
    }
    pub fn blur(&mut self) {
        self.reset_touch();
        if self.scene == Scene::Play && self.f.done == 0. && self.f.dead == 0. {
            self.goto(Scene::Pause)
        }
    }
    fn start(&mut self) {
        self.ranch_lock = false;
        self.sheltered = false;
        self.save.runs = self.save.runs.saturating_add(1);
        self.seed = noise(self.seed ^ self.save.runs ^ self.t.to_bits());
        let mut t = self.save.fresh(self.seed);
        if self.night_start {
            t.clock = 40 * 120
        }
        self.save.ticket = None;
        self.save.choosing = false;
        self.lost = 0;
        self.enter(t);
        self.dirty = true;
    }
    fn enter(&mut self, t: Ticket) {
        self.f = Fight::new(t);
        self.f.bag.owned = self.save.owned;
        self.f.bag.fitted = self.save.parts;
        self.f.rider = self.save.rider;
        if self.f.rider == 2 {
            self.f.shield = self.f.shield.saturating_add(1)
        }
        self.f.style = self.save.style;
        self.f.muzzle = self.save.muzzle;
        self.f.marker = self.save.marker;
        self.f.print = self.save.print;
        self.f.horror = self.save.horror;
        self.goto(Scene::Play)
    }
    fn resume(&mut self) {
        if let Some(mut t) = self.save.ticket.take() {
            let choice = self.save.choosing;
            if choice && t.wave % 10 == 0 {
                t.gun = self.save.equip;
                t.mods = self.save.load[t.gun];
            }
            let stop = std::mem::take(&mut t.stop);
            self.enter(t);
            if !choice && stop.ranch > 0 {
                self.ranch = stop.ranch as usize - 1;
                self.ranch_lock = false;
                let f = &mut self.f;
                f.hero = crate::prairie::RANCH[self.ranch] + V(0., 176.) - crate::plant::BOOTS;
                f.camera = f.hero;
                f.terrain.refresh(f.hero, &f.t, f.ground);
                f.settle_roots();
                f.shield = stop.shield;
                f.bag.opened.extend(stop.opened);
                f.pending = stop.left;
                f.frags = stop.count;
                f.spawned = stop.count;
                f.next = 0.37;
                f.hunt.build(f.hero, &f.t, f.ground, true);
                for [kind, breed, id, hp, max, call, injury, pattern] in stop.pack {
                    f.spawn(kind as usize);
                    let e = f.foes.last_mut().unwrap();
                    e.id = id;
                    e.hp = f32::from_bits(hp);
                    e.max = f32::from_bits(max);
                    e.injured = injury as usize;
                    e.brood_call = call as u8;
                    e.pattern = pattern;
                    e.outlaw = breed.saturating_sub(4) as u8;
                    e.breed = match breed {
                        1 => Breed::Matron,
                        2 => Breed::Hopper,
                        3 => Breed::Shade,
                        4 => Breed::Weaver,
                        _ => Breed::Common,
                    };
                }
                self.sheltered = true;
                self.goto(Scene::Ranch)
            }
            self.save.choosing = false;
            self.dirty = true;
            if choice {
                self.hand = draft(&self.f.t);
                self.goto(Scene::Choice);
            }
        }
    }
    pub fn can_bank(&self) -> bool {
        self.scene == Scene::Choice && self.f.t.wave % 10 == 0 && self.f.done > 0.
    }
    fn bank(&mut self) {
        if !self.can_bank() {
            return;
        }
        let bag = std::mem::take(&mut self.f.bag);
        let s = &mut self.save;
        s.coins = s.coins.saturating_add(bag.coins);
        s.parts |= bag.parts;
        s.owned |= bag.guns;
        s.ticket = Some(self.f.t.clone());
        s.choosing = true;
        s.reward = 0;
        self.dirty = true;
        self.goto(Scene::Cover);
        self.cues.push(Cue::Gift);
        self.message("SADDLEBAG BANKED");
    }
    fn deposit(&mut self, gear: bool) {
        let b = &mut self.f.bag;
        self.save.coins = self.save.coins.saturating_add(std::mem::take(&mut b.coins));
        if gear {
            self.save.parts |= std::mem::take(&mut b.parts);
            self.save.owned |= std::mem::take(&mut b.guns);
            b.owned = self.save.owned;
            b.fitted = self.save.parts;
        }
        self.cues.push(Cue::Gift);
        self.dirty = true;
    }
    fn rest(&mut self) {
        self.deposit(true);
        let f = &self.f;
        let mut t = f.t.clone();
        t.stop = Stop {
            ranch: self.ranch as u8 + 1,
            left: f.pending,
            pack: f
                .foes
                .iter()
                .filter(|e| e.hp > 0.)
                .map(|e| {
                    [
                        e.k as u32,
                        if e.outlaw > 0 {
                            4 + e.outlaw as u32
                        } else {
                            e.breed as u32
                        },
                        e.id,
                        e.hp.to_bits(),
                        e.max.to_bits(),
                        e.brood_call as u32,
                        e.injured as u32,
                        e.pattern,
                    ]
                })
                .collect(),
            count: f.frags,
            shield: f.shield,
            opened: f.bag.opened.iter().copied().collect(),
        };
        self.save.ticket = Some(t);
        self.save.choosing = false;
        self.sheltered = false;
        self.goto(Scene::Cover);
        self.message("RIDE SAVED")
    }
    pub fn shelter(&self) -> Option<usize> {
        let f = &self.f;
        if f.dead > 0. || f.done > 0. || f.caught.is_some() {
            return None;
        }
        crate::prairie::pasture(f.hero + crate::plant::BOOTS)
    }
    fn enter_yard(&mut self, j: usize) {
        self.ranch = j;
        self.sheltered = true;
        self.goto(Scene::Ranch);
        self.cues.push(Cue::Clear);
    }
    fn ride_out(&mut self) {
        self.sheltered = false;
        self.ranch_lock = true;
        let f = &mut self.f;
        let gun = self.save.equip;
        f.t.gun = gun;
        f.t.mods = self.save.load[gun];
        f.g = f.t.stat();
        f.bag.owned = self.save.owned;
        f.bag.fitted = self.save.parts;
        f.ammo = f.g.cap;
        f.reload = 0.;
        f.recoil = 0.;
        f.flash_age = 10.;
        f.cool = 0.;
        f.velocity = ZERO;
        f.push = ZERO;
        f.run = 0.;
        self.goto(Scene::Play);
    }
    fn settle(&mut self, won: bool) {
        let s = &mut self.save;
        s.high = s.high.max(self.f.t.score);

        s.total = s.total.saturating_add(self.f.frags);
        if won {
            s.best = s.best.max(self.f.t.wave);
            if self.f.boss != 0 {
                s.bosses = s.bosses.saturating_add(1)
            }
            self.hand = draft(&self.f.t);
            self.goto(Scene::Choice)
        } else {
            s.ticket = None;
            s.choosing = false;
            self.lost = self.f.bag.coins;
            self.f.bag = Default::default();
            self.goto(Scene::Over)
        }
        self.dirty = true
    }
    fn pick(&mut self, i: usize) {
        let card = self.hand[i];
        let mut t = self.f.t.clone();
        if card < 20 {
            t.pick(card)
        } else {
            let gold = [15, 25, 35][card - 20];
            t.cash += gold;
            self.f.bag.coins += gold
        }
        t.wave += 1;
        self.cues.push(Cue::Gift);
        let position = self.f.hero;
        let bag = std::mem::take(&mut self.f.bag);
        let stains = std::mem::take(&mut self.f.stains);
        let remains = std::mem::take(&mut self.f.falls);
        self.enter(t);
        self.f.falls = remains;
        self.f.stains = stains;
        self.f.bag = bag;
        self.f.terrain.refresh(position, &self.f.t, self.f.ground);
        self.f.hero = self.f.terrain.rider(position);
        self.f.camera = self.f.hero;
        self.f.settle_roots();
        if self.f.t.wave % 5 == 1 {
            self.goto(Scene::Arrival)
        }
    }
    pub fn act(&mut self, k: Key) {
        use Key::*;
        use Scene as S;
        self.cues.push(Cue::Tap);
        self.pulse = Some((k, 0.33));
        match k {
            Options => {
                self.return_to = self.scene;
                self.goto(S::Options);
            }
            Atlas => {
                self.pack_origin = self.scene;
                self.bag_page = 2;
                self.goto(S::Pack);
            }
            Sky(night) => {
                self.night_start = night;
                self.save.horror = false;
                self.dirty = true;
            }
            Dread => {
                self.night_start = false;
                self.save.horror = true;
                self.dirty = true;
            }
            Effects(page) => {
                self.effects = page % 2;
                self.age = 0.22;
            }
            Dye(_) | Tail(_) | Hold(_) => {
                match k {
                    Dye(v) => self.save.print.dye = v % 4,
                    Tail(v) => self.save.print.trail = v % 5,
                    Hold(v) => self.save.print.hold = v % 3,
                    _ => unreachable!(),
                }
                self.f.print = self.save.print;
                self.age = if matches!(k, Dye(_)) { 0.45 } else { 0.19 };
                self.dirty = true;
            }
            Marker(v) => {
                self.save.marker = v % 4;
                self.f.marker = v % 4;
                self.age = 0.19;
                self.dirty = true;
            }
            Try(i) => {
                if self.sel == self.save.equip && i / 2 == self.slot && i < 8 {
                    self.preview = Some(i);
                    self.banner = None;
                }
            }
            Deposit => {
                if self.scene == S::Ranch {
                    self.deposit(true)
                } else if self.scene == S::Choice && self.f.bag.coins > 0 {
                    self.deposit(false)
                }
            }
            Rest => {
                if self.scene == S::Ranch {
                    self.rest()
                }
            }
            Ride if self.scene == S::Ranch => self.ride_out(),
            Ride => {
                if self.save.ticket.is_some() {
                    self.resume()
                } else {
                    self.start()
                }
            }
            Start => self.start(),
            Shop => {
                self.sel = self.save.equip;
                self.slot = 1;
                self.goto(S::Store)
            }

            Journal => {
                self.info = 1;
                self.goto(S::Journal)
            }
            Help => {
                self.from_help = true;
                self.return_to = self.scene;
                self.goto(S::Guide)
            }
            Back => match self.scene {
                S::Store if self.sheltered => self.goto(S::Ranch),
                S::Ranch => self.ride_out(),
                S::Options => self.goto(self.return_to),
                S::Guide if self.from_help => self.goto(self.return_to),
                S::Journal => self.goto(S::Cover),

                S::Pack if self.bag_page != 0 => self.bag_page = 0,
                S::Abandon | S::Pack => self.goto(self.pack_origin),
                S::Play => self.blur(),
                S::Pause => self.goto(S::Play),
                S::Choice => {
                    self.pack_origin = S::Choice;
                    self.goto(S::Abandon)
                }
                _ => self.goto(S::Cover),
            },
            GuideNext => {
                if self.from_help {
                    self.goto(self.return_to)
                } else {
                    self.start()
                }
            }
            Roster => {
                if self.save.ticket.is_none() && self.scene == S::Cover {
                    self.goto(S::Riders)
                }
            }
            Choose(n) => {
                if n < 4 && self.scene == S::Riders {
                    self.save.rider = n;
                    self.dirty = true;
                    self.goto(S::Cover)
                }
            }
            Toggle => {
                self.save.audio = !self.save.audio;
                self.dirty = true
            }
            Flame(i) => {
                self.f.muzzle = i % 12;
                self.save.muzzle = self.f.muzzle;
                self.dirty = true;
                self.age = 0.17;
            }
            Ink(i) => {
                self.age = 0.17;
                self.f.style = i % 3;
                self.save.style = self.f.style;
                self.dirty = true
            }
            Motion => {
                self.save.motion = !self.save.motion;
                self.dirty = true
            }
            Left | Right => {
                let inc = if k == Left { -1i32 } else { 1 };
                self.flip = inc as f32;
                if self.scene == S::Pack && self.bag_page == 2 {
                    self.f.bag.pin = None;
                    self.f.bag.focus = (self.f.bag.focus as i32 + inc)
                        .rem_euclid(5 + crate::homestead::TOWNS.len() as i32)
                        as u8;
                } else if self.scene == S::Journal {
                    self.info = (self.info as i32 - 1 + inc).rem_euclid(16) as usize + 1
                } else {
                    self.preview = None;
                    self.drag_part = None;
                    self.snap = None;
                    self.banner = None;
                    self.pressed = None;
                    self.sel = (self.sel as i32 + inc).rem_euclid(GUNS.len() as i32) as usize
                }
            }
            Buy => {
                if self.save.equip == self.sel {
                    return;
                }
                if self.save.buy(self.sel) {
                    self.preview = None;
                    self.slot = 1;
                    self.dirty = true;
                    self.cues.push(Cue::Buy);
                    self.flip = 0.28;
                    self.banner = None;
                } else {
                    self.cues.push(Cue::Fail);
                    self.message("NEED MORE COINS")
                }
            }
            Slot(i) => {
                self.slot = i.min(3);
                self.preview = None;
                self.snap = None;
                self.banner = None;
            }
            Part(i) if self.sel != self.save.equip || i >= 8 => {}
            Part(i) => match self.save.fit(i) {
                Ok(on) => {
                    self.dirty = true;
                    self.cues.push(Cue::Buy);
                    self.preview = None;
                    self.banner = None;
                    self.snap = if on {
                        Some((i, V(if i % 2 == 0 { 196. } else { 524. }, 1058.), 0.))
                    } else {
                        None
                    };
                    self.pulse = Some((Key::Slot(i / 2), 0.33));
                }
                Err(s) => {
                    self.cues.push(Cue::Fail);
                    self.message(s)
                }
            },
            Pause => self.blur(),
            Pack => {
                self.pack_origin = self.scene;
                self.bag_page = 0;
                self.goto(S::Pack)
            }
            Gear => self.bag_page = if self.bag_page == 1 { 0 } else { 1 },
            Pin(x, y, id) => {
                self.f.bag.pin = Some((V(x as f32, y as f32), id));
                self.f.bag.focus = if id >= 10 { id - 5 } else { id.min(4) };
            }
            Map => self.bag_page = if self.bag_page == 2 { 0 } else { 2 },
            Reload => self.f.start_reload(),
            Continue => self.goto(S::Play),
            Camp => {
                if self.scene == S::Over {
                    self.goto(S::Cover)
                } else {
                    self.bank()
                }
            }
            Abandon => {
                self.pack_origin = self.scene;
                self.goto(S::Abandon)
            }
            End => {
                self.f.bag = Default::default();
                self.save.ticket = None;
                self.save.choosing = false;
                self.dirty = true;
                self.goto(S::Cover)
            }
            Pick(i) => {
                if self.scene == S::Choice && self.age > 0.33 {
                    self.pick(i)
                }
            }
        }
    }
    pub fn update(&mut self, dt: f32) {
        let dt = dt.clamp(0., 0.12);
        self.t += dt;
        self.age += dt;
        if let Some((i, at, t)) = self.snap {
            self.snap = if t + dt < 0.32 && self.save.motion {
                Some((i, at, t + dt))
            } else {
                None
            };
        }
        if let Some((s, left)) = self.banner {
            self.banner = if left > dt {
                Some((s, left - dt))
            } else {
                None
            }
        }
        if let Some((k, left)) = self.pulse {
            self.pulse = if left > dt {
                Some((k, left - dt))
            } else {
                None
            }
        }
        self.flip = self.flip.signum() * (self.flip.abs() - dt * 4.).max(0.);
        if self.scene == Scene::Play {
            self.carry += dt;
            let input = if self.keys.len() > 0. {
                self.keys.unit()
            } else {
                self.dir
            };
            while self.carry >= STEP {
                self.f.update(input);
                self.carry -= STEP;
                let f = &self.f;
                if f.dead == 0. && f.done == 0. && f.caught.is_none() {
                    let feet = f.hero + crate::plant::BOOTS;
                    if self.ranch_lock {
                        if (feet - crate::prairie::RANCH[self.ranch]).len() > 242. {
                            self.ranch_lock = false;
                        }
                    } else if let Some(j) = crate::prairie::gate(feet) {
                        self.enter_yard(j);
                        break;
                    }
                }
            }
            self.cues.append(&mut self.f.cues);
            if self.f.done
                > if self.f.boss > 0 {
                    1.95
                } else if self.f.falls.iter().any(|d| d.large() && d.age < 1.04) {
                    1.1
                } else {
                    0.83
                }
            {
                self.settle(true)
            } else if self.f.dead > 1.47 {
                self.settle(false)
            }
        }
    }
}
