//! Content and persistent ledger. Slot pairs are mutually exclusive. Parts unlock across guns.
pub const DAY: u32 = 88 * 120;
pub const LAND: [&str; 3] = ["DRY CREEK", "BOOT HILL", "CRATER LAKE"];
pub const NAMES: [&str; 23] = [
    "THE KID",
    "SPINDLE",
    "TRAPJAW",
    "NEEDLE",
    "OSSUARY",
    "CROOKBACK",
    "THE BELL",
    "THE HEARSE",
    "THE WIDOW",
    "THE ECLIPSE",
    "GRAVEBLOOM",
    "GLASS TICK",
    "CLEAVER",
    "BROOD MOTHER",
    "SKIPJACK",
    "SILT SHADE",
    "LACE WIDOW",
    "THE JACKAL",
    "SISTER BELL",
    "OLD SMOKE",
    "THE SEXTON",
    "THE BRIDE",
    "THE MINER",
];
#[derive(Clone, Copy, Debug)]
pub struct Gun {
    pub name: &'static str,
    pub class: &'static str,
    pub flavor: &'static str,
    pub price: u32,
    pub dmg: f32,
    pub gap: f32,
    pub reload: f32,
    pub cap: i32,
    pub spread: f32,
    pub pellets: i32,
    pub pierce: i32,
}
pub const GUNS: [Gun; 13] = [
    Gun {
        name: "PEACEMAKER",
        class: "REVOLVER",
        flavor: "EVERY SIXTH SHOT IS A CRITICAL HIT",
        price: 0,
        dmg: 25.,
        gap: 0.345,
        reload: 1.12,
        cap: 6,
        spread: 0.032,
        pellets: 1,
        pierce: 0,
    },
    Gun {
        name: "COACH GUN",
        class: "DOUBLE BARREL",
        flavor: "A FAN OF SIX. SENDS FOES FLYING.",
        price: 60,
        dmg: 14.,
        gap: 0.56,
        reload: 1.14,
        cap: 4,
        spread: 0.168,
        pellets: 6,
        pierce: 0,
    },
    Gun {
        name: "TOMMY GUN",
        class: "RAPID FIRE",
        flavor: "LONG BURSTS. A SWARM OF TINY STINGS.",
        price: 100,
        dmg: 10.,
        gap: 0.103,
        reload: 1.48,
        cap: 20,
        spread: 0.082,
        pellets: 1,
        pierce: 0,
    },
    Gun {
        name: "BUFFALO RIFLE",
        class: "SHARPSHOOTER",
        flavor: "ONE LINE THROUGH FOUR FOES.",
        price: 145,
        dmg: 86.,
        gap: 0.74,
        reload: 1.18,
        cap: 4,
        spread: 0.009,
        pellets: 1,
        pierce: 3,
    },
    Gun {
        name: "MAGNUM",
        class: "HEAVY REVOLVER",
        flavor: "A HEAVY HIT WITH A WIDE BURST.",
        price: 210,
        dmg: 39.,
        gap: 0.49,
        reload: 1.38,
        cap: 7,
        spread: 0.046,
        pellets: 1,
        pierce: 0,
    },
    Gun {
        name: "GATLING",
        class: "MACHINE GUN",
        flavor: "A CONTINUOUS STREAM OF BLACK IRON.",
        price: 0,
        dmg: 7.7,
        gap: 0.067,
        reload: 1.65,
        cap: 40,
        spread: 0.063,
        pellets: 1,
        pierce: 0,
    },
    Gun {
        name: "CARBINE",
        class: "BURST FIRE",
        flavor: "THREE BEATS. THE THIRD PASSES THROUGH.",
        price: 0,
        dmg: 16.,
        gap: 0.445,
        reload: 1.16,
        cap: 18,
        spread: 0.024,
        pellets: 1,
        pierce: 0,
    },
    Gun {
        name: "DERRINGER",
        class: "POCKET PISTOL",
        flavor: "TWO SHOTS WITH EVERY BEAT",
        price: 0,
        dmg: 17.,
        gap: 0.34,
        reload: 1.24,
        cap: 8,
        spread: 0.047,
        pellets: 2,
        pierce: 0,
    },
    Gun {
        name: "BLUNDERBUSS",
        class: "SCATTERGUN",
        flavor: "A RING OF DAMAGE ON CONTACT",
        price: 95,
        dmg: 42.,
        gap: 0.62,
        reload: 1.53,
        cap: 5,
        spread: 0.022,
        pellets: 1,
        pierce: 0,
    },
    Gun {
        name: "REPEATER",
        class: "LEVER ACTION",
        flavor: "GAINS POWER AS IT PASSES THROUGH",
        price: 125,
        dmg: 36.,
        gap: 0.42,
        reload: 1.39,
        cap: 7,
        spread: 0.014,
        pellets: 1,
        pierce: 4,
    },
    Gun {
        name: "AUTOMATIC",
        class: "PISTOL",
        flavor: "JUMPS BETWEEN THREE TARGETS",
        price: 150,
        dmg: 25.,
        gap: 0.32,
        reload: 1.23,
        cap: 9,
        spread: 0.028,
        pellets: 1,
        pierce: 0,
    },
    Gun {
        name: "DRUM GUN",
        class: "RAPID FIRE",
        flavor: "FIRES FASTER WITH EACH EMPTY SLOT",
        price: 190,
        dmg: 11.6,
        gap: 0.137,
        reload: 1.64,
        cap: 26,
        spread: 0.051,
        pellets: 1,
        pierce: 0,
    },
    Gun {
        name: "TRIPLE BARREL",
        class: "SHOTGUN",
        flavor: "THREE SHOTS CURVE TOWARD THE PACK",
        price: 235,
        dmg: 21.,
        gap: 0.49,
        reload: 1.32,
        cap: 6,
        spread: 0.48,
        pellets: 3,
        pierce: 0,
    },
];
pub const SLOTS: [&str; 4] = ["EYE", "CHARM", "POUCH", "RUNE"];
pub struct Part(pub &'static str, pub &'static str, pub u32, pub i32);
pub const PARTS: [Part; 8] = [
    Part("OWL EYE", "60% TIGHTER AIM", 15, 15),
    Part("EVIL EYE", "+18% CRIT CHANCE", 55, 35),
    Part("LUCKY TOOTH", "+22% DAMAGE", 50, 35),
    Part("SPUR", "20% FASTER FIRE", 40, 30),
    Part("DEEP POCKET", "+50% CAPACITY", 45, 30),
    Part("QUICK DRAW", "35% LESS RELOAD TIME", 35, 25),
    Part("GHOST INK", "PIERCE ONE MORE FOE", 65, 40),
    Part("FROSTBITE", "SLOW FOES ON HIT", 40, 25),
];
pub fn points(mask: u16) -> i32 {
    PARTS
        .iter()
        .enumerate()
        .filter(|(i, _)| mask & (1 << i) != 0)
        .map(|(_, p)| p.3)
        .sum()
}
pub fn switch(mask: u16, i: usize) -> u16 {
    if mask & (1 << i) != 0 {
        mask & !(1 << i)
    } else {
        (mask & !(1 << (i ^ 1))) | (1 << i)
    }
}
pub const CARDS: [(&str, &str, u8); 20] = [
    ("HARDTACK", "+1 MAX HEART AND HEAL TWO", 8),
    ("HOT HEELS", "RUN 14% FASTER", 5),
    ("BLACK POWDER", "+22% DAMAGE", 99),
    ("LITTLE LIGHTNING", "FIRE 18% FASTER", 12),
    ("QUICK RELOAD", "RELOAD 25% FASTER", 6),
    ("BAD PENNY", "+9% CRITICAL CHANCE", 7),
    ("WIDE BRIM", "+1 BLOCK EACH WAVE", 3),
    ("PIERCING", "PASS THROUGH ONE MORE FOE", 3),
    ("COLD FRONT", "HITS CHILL FOES FOR LONGER", 3),
    ("DOUBLE SHOT", "ADD A FULL POWER SHOT", 3),
    ("PAYDAY", "EARN 35% MORE COINS", 4),
    ("MEDICINE SHOW", "HEAL TO FULL NOW", 99),
    ("LAST LAUGH", "LAST ROUND DOES +100% DAMAGE", 5),
    ("HOT COFFEE", "+1 HEAL AFTER EACH WAVE", 3),
    ("INK BLOT", "KILLS SPLASH DAMAGE NEARBY", 4),
    ("CHAIN SHOT", "JUMP TO THE NEXT FOE", 3),
    ("BIG POCKETS", "+30% CAPACITY", 6),
    ("SPITE", "HURT ALL FOES WHEN HIT", 5),
    ("SILVER LINING", "STAY INVULNERABLE LONGER", 4),
    ("STOLEN TIME", "FOES TAKE 14% LONGER TO STRIKE", 4),
];
#[derive(Clone, Debug, PartialEq)]
pub struct Ticket {
    pub wave: u32,
    pub hp: i32,
    pub gun: usize,
    pub mods: u16,
    pub buffs: [u8; 20],
    pub kills: u32,
    pub cash: u32,
    pub seed: u32,
    pub clock: u32,
    pub score: u32,
    pub xp: u32,
    pub trinkets: u8,
    pub stop: Stop,
}
#[derive(Clone, Default, Debug, PartialEq)]
pub struct Stop {
    pub ranch: u8,
    pub left: u32,
    // A ranch may interrupt the two boss calls. The living pack regroups
    // offstage on restore, but keeps its wounds, lineage and attack phase.
    pub pack: Vec<[u32; 8]>,
    pub count: u32,
    pub shield: u8,
    pub opened: Vec<(i32, i32, u8)>,
}
impl Ticket {
    pub fn max(&self) -> i32 {
        5 + self.buffs[0] as i32
    }
    pub fn stat(&self) -> Gun {
        let mut g = GUNS[self.gun];
        g.dmg *= 1. + (self.xp / 50).min(40) as f32 * 0.05;
        if self.trinkets & 2 != 0 {
            g.dmg *= 1.12;
        }
        if self.trinkets & 4 != 0 {
            g.reload *= 0.84;
        }
        let b = self.buffs;
        let m = self.mods;
        g.dmg *= (1. + b[2] as f32 * 0.22) * if m & 4 != 0 { 1.22 } else { 1. };
        g.reload *= 0.80f32.powi(b[4] as i32) * if m & 32 != 0 { 0.65 } else { 1. };
        g.cap = (g.cap as f32 * (1. + 0.3 * b[16] as f32 + if m & 16 != 0 { 0.50 } else { 0. })).round()
            as i32;
        g.gap /= (1. + b[3] as f32 * 0.18) * if m & 8 != 0 { 1.2 } else { 1. };
        if m & 1 != 0 {
            g.spread *= 0.4
        }
        g.pierce += b[7] as i32 + if m & 64 != 0 { 1 } else { 0 };
        g
    }
    pub fn pick(&mut self, i: usize) {
        if i != 11 {
            self.buffs[i] = (self.buffs[i] + 1).min(CARDS[i].2)
        }
        if i == 0 {
            self.hp = (self.hp + 2).min(self.max())
        }
        if i == 11 {
            self.hp = self.max()
        }
    }
}
#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub struct Print {
    pub dye: u8,
    pub trail: u8,
    pub hold: u8,
}
impl Default for Print {
    fn default() -> Self {
        Self {
            dye: 0,
            trail: 0,
            hold: 1,
        }
    }
}
#[derive(Clone, Debug, PartialEq)]
pub struct Save {
    pub coins: u32,
    pub owned: u16,
    pub parts: u16,
    pub load: [u16; GUNS.len()],
    pub equip: usize,
    pub best: u32,
    pub total: u32,
    pub bosses: u32,
    pub runs: u32,
    pub audio: bool,
    pub motion: bool,
    pub style: u8,
    pub muzzle: u8,
    pub marker: u8,
    pub print: Print,
    pub horror: bool,
    pub rider: u8,
    pub high: u32,
    pub reward: u32,
    pub choosing: bool,
    pub ticket: Option<Ticket>,
}
impl Default for Save {
    fn default() -> Self {
        Self {
            coins: 20,
            owned: 97,
            parts: 1 << 2,
            load: [0; GUNS.len()],
            equip: 0,
            best: 0,
            total: 0,
            bosses: 0,
            runs: 0,
            audio: true,
            motion: true,
            style: 2,
            muzzle: 9,
            marker: 0,
            print: Print::default(),
            horror: false,
            rider: 0,
            high: 0,
            reward: 0,
            choosing: false,
            ticket: None,
        }
    }
}
impl Save {
    pub fn fresh(&self, seed: u32) -> Ticket {
        Ticket {
            wave: 1,
            hp: 5,
            gun: self.equip,
            mods: self.load[self.equip],
            buffs: [0; 20],
            kills: 0,
            cash: 0,
            seed,
            clock: 0,
            score: 0,
            xp: 0,
            trinkets: 0,
            stop: Stop::default(),
        }
    }
    pub fn buy(&mut self, i: usize) -> bool {
        if self.owned & (1 << i) == 0 {
            if self.coins < GUNS[i].price {
                return false;
            }
            self.coins -= GUNS[i].price;
            self.owned |= 1 << i
        }
        self.equip = i;
        true
    }
    pub fn fit(&mut self, i: usize) -> Result<bool, &'static str> {
        let load = &mut self.load[self.equip];
        let next = switch(*load, i);
        if points(next) > 100 {
            return Err("OVER 100 POINTS");
        }
        if self.parts & (1 << i) == 0 {
            if self.coins < PARTS[i].2 {
                return Err("NEED MORE COINS");
            }
            self.coins -= PARTS[i].2;
            self.parts |= 1 << i
        }
        *load = next;
        Ok(next & (1 << i) != 0)
    }
    pub fn encode(&self) -> String {
        let mut a = vec![
            if self.choosing { 7 } else { 6 },
            self.coins,
            self.owned as u32,
            self.parts as u32,
            self.equip as u32,
            self.best,
            self.total,
            self.bosses,
            self.runs,
            self.audio as u32,
            self.motion as u32,
        ];
        a.extend(self.load[..5].iter().map(|x| *x as u32));
        if let Some(t) = &self.ticket {
            a.extend([
                t.wave,
                t.hp as u32,
                t.gun as u32,
                t.mods as u32,
                t.kills,
                t.cash,
                t.seed,
            ]);
            a.extend(t.buffs.iter().map(|x| *x as u32));
            a.push(self.reward);
            a.push(t.clock)
        }
        a.extend([
            self.style as u32,
            self.high,
            self.ticket.as_ref().map_or(0, |t| t.score),
        ]);
        // Keep the 1.8 body readable and append a versioned ride record.
        a[0] += 2;
        a.extend([self.load[5] as u32, self.load[6] as u32]);
        if let Some(t) = &self.ticket {
            let p = &t.stop;
            a.extend([
                t.xp,
                t.trinkets as u32,
                p.ranch as u32,
                p.left,
                p.count,
                p.shield as u32,
                p.opened.len() as u32,
            ]);
            for &(x, y, k) in &p.opened {
                a.extend([x as u32, y as u32, k as u32])
            }
            a.push(p.pack.len() as u32);
            for row in &p.pack {
                a.extend(row)
            }
        }
        a[0] += 2;
        a.push(self.muzzle as u32);
        // Append-only so all earlier checkpoint layouts still open.
        a[0] += 2;
        a.extend(self.load[7..].iter().map(|&x| x as u32));
        a.push(self.rider as u32);
        a[0] += 2;
        a.push(self.marker as u32 + 4 * u32::from(self.horror));
        a[0] += 2;
        a.push((self.print.dye + 4 * self.print.trail + 20 * self.print.hold) as u32);
        a.iter().map(u32::to_string).collect::<Vec<_>>().join(" ")
    }
    pub fn decode(raw: &str) -> Option<Self> {
        let mut a = raw
            .split_ascii_whitespace()
            .map(str::parse::<u32>)
            .collect::<Result<Vec<_>, _>>()
            .ok()?;
        let mut print = Print::default();
        if matches!(a.first(), Some(16 | 17)) {
            let v = a.pop()?;
            if v >= 60 || a.is_empty() {
                return None;
            }
            print = Print {
                dye: (v % 4) as u8,
                trail: (v / 4 % 5) as u8,
                hold: (v / 20) as u8,
            };
            a[0] -= 2;
        }
        let (marker, horror) = if matches!(a.first(), Some(14 | 15)) {
            let options = a.pop()?;
            if options > 7 || a.is_empty() {
                return None;
            }
            a[0] -= 2;
            ((options & 3) as u8, options > 3)
        } else {
            (0, false)
        };
        let mut rider = 0;
        let mut extra = vec![];
        if matches!(a.first(), Some(12 | 13)) {
            if a.len() < 29 {
                return None;
            }
            let v = a.pop()?;
            if v > 3 {
                return None;
            }
            rider = v as u8;
            extra = a.split_off(a.len() - 6);
            a[0] -= 2;
        }
        let muzzle = if matches!(a.first(), Some(10 | 11)) {
            let n = a.pop()?;
            if n > 11 {
                return None;
            }
            a[0] -= 2;
            n as u8
        } else {
            0
        };
        let modern = matches!(a.first(), Some(8 | 9));
        let mut ext = vec![0; 9];
        let mut pack = vec![];
        if modern {
            let at = match a.len() {
                21 => 19,
                57.. => 48,
                _ => return None,
            };
            ext = a.split_off(at);
            a[0] -= 2;
            if at == 48 {
                if ext[3] > 15
                    || ext[4] as usize > crate::prairie::RANCH.len()
                    || ext[5] > 64
                    || ext[6] > 512
                    || ext[7] > 255
                    || ext[8] > 8192
                {
                    return None;
                }
                let end = 9 + ext[8] as usize * 3;
                let size = *ext.get(end)? as usize;
                if size > 64 || ext.len() != end + 1 + size * 8 {
                    return None;
                }
                for r in ext[end + 1..].chunks_exact(8) {
                    let hp = f32::from_bits(r[3]);
                    let max = f32::from_bits(r[4]);
                    if !(1..=9).contains(&r[0])
                        || r[1] > 10
                        || r[2] > 1024
                        || !(0. < hp && hp <= max && max.is_finite())
                        || r[5] > 2
                        || r[6] > 2
                        || r[7] > 1_000_000
                    {
                        return None;
                    }
                    pack.push(r.try_into().ok()?);
                }
                ext.truncate(end);
            }
        }
        let (style, high, score) = if matches!(a.first(), Some(6 | 7)) {
            if !matches!(a.len(), 19 | 48) {
                return None;
            }
            let score = a.pop()?;
            let high = a.pop()?;
            let style = a.pop()?;
            if style > 2 {
                return None;
            }
            a[0] -= 2;
            (style as u8, high, score)
        } else {
            (0, 0, 0)
        };
        if !matches!(a.len(), 16 | 43 | 44 | 45)
            || !(4..=5).contains(&a[0])
            || (a[0] == 5 && a.len() < 43)
            || a[4] as usize >= GUNS.len()
            || a[2] >= 1 << GUNS.len()
            || a[3] > 255
            || a[2] & 1 == 0
            || a[2] & (1 << a[4]) == 0
        {
            return None;
        }
        let mut s = Self {
            choosing: a[0] == 5,
            style,
            muzzle,
            marker,
            print,
            horror,
            rider,
            high,
            coins: a[1],
            owned: a[2] as u16,
            parts: a[3] as u16,
            equip: a[4] as usize,
            best: a[5],
            total: a[6],
            bosses: a[7],
            runs: a[8],
            audio: a[9] != 0,
            motion: a[10] != 0,
            ..Self::default()
        };
        let valid = |x: u32| x & !a[3] == 0 && (x & (x >> 1) & 85) == 0 && points(x as u16) <= 100;
        for i in 0..5 {
            if !valid(a[11 + i]) {
                return None;
            }
            s.load[i] = a[11 + i] as u16
        }
        for (i, x) in extra.into_iter().enumerate() {
            if !valid(x) {
                return None;
            }
            s.load[i + 7] = x as u16;
        }
        if !modern {
            s.owned |= 96;
        }
        for i in 0..2 {
            if !valid(ext[i]) {
                return None;
            }
            s.load[5 + i] = ext[i] as u16;
        }
        if a.len() >= 43 {
            s.reward = a.get(43).copied().unwrap_or(0);
            if a[16] == 0
                || a[16] > 10000000
                || a[18] as usize >= GUNS.len()
                || !valid(a[19])
                || a[2] & (1 << a[18]) == 0
            {
                return None;
            }
            let mut t = Ticket {
                wave: a[16],
                hp: a[17] as i32,
                gun: a[18] as usize,
                mods: a[19] as u16,
                kills: a[20],
                cash: a[21],
                seed: a[22],
                score,
                xp: ext[2],
                trinkets: ext[3] as u8,
                stop: Stop {
                    pack,
                    ranch: ext[4] as u8,
                    left: ext[5],
                    count: ext[6],
                    shield: ext[7] as u8,
                    opened: ext[9..]
                        .chunks_exact(3)
                        .map(|v| (v[0] as i32, v[1] as i32, v[2] as u8))
                        .collect(),
                },
                clock: a.get(44).copied().unwrap_or(0) % DAY,
                buffs: [0; 20],
            };
            for i in 0..20 {
                if a[23 + i] > CARDS[i].2 as u32 {
                    return None;
                }
                t.buffs[i] = a[23 + i] as u8
            }
            if t.hp <= 0 || t.hp > t.max() {
                return None;
            }
            s.ticket = Some(t);
        }
        Some(s)
    }
}
