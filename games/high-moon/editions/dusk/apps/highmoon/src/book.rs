//! Content and persistent ledger. Slot pairs are mutually exclusive. Parts unlock across guns.
pub const DAY: u32 = 88 * 120;
pub const LAND: [&str; 3] = ["DRY CREEK", "BOOT HILL", "CRATER LAKE"];
pub const NAMES: [&str; 13] = [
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
pub const GUNS: [Gun; 5] = [
    Gun {
        name: "SIXPENCE",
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
        name: "SALT LICK",
        class: "SCATTERGUN",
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
        name: "CICADA",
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
        name: "LONG SUNDAY",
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
        name: "MOON MILK",
        class: "ALIEN PULSE",
        flavor: "STARLIGHT BURSTS ON CONTACT.",
        price: 210,
        dmg: 39.,
        gap: 0.49,
        reload: 1.38,
        cap: 7,
        spread: 0.046,
        pellets: 1,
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
    ("SLEIGHT OF HAND", "20% LESS RELOAD TIME", 6),
    ("BAD PENNY", "+9% CRITICAL CHANCE", 7),
    ("WIDE BRIM", "+1 BLOCK EACH WAVE", 3),
    ("GHOST LINE", "PIERCE AN EXTRA FOE", 3),
    ("COLD FRONT", "HITS CHILL FOES FOR LONGER", 3),
    ("SIDEKICK", "AN EXTRA SHOT AT HALF POWER", 3),
    ("PAYDAY", "EARN 35% MORE COINS", 4),
    ("MEDICINE SHOW", "HEAL TO FULL NOW", 99),
    ("LAST LAUGH", "LAST ROUND DOES +100% DAMAGE", 5),
    ("HOT COFFEE", "+1 HEAL AFTER EACH WAVE", 3),
    ("INK BLOT", "KILLS SPLASH DAMAGE NEARBY", 4),
    ("ECHO CHAMBER", "BOUNCE OFF ONE MORE WALL", 3),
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
}
impl Ticket {
    pub fn max(&self) -> i32 {
        5 + self.buffs[0] as i32
    }
    pub fn stat(&self) -> Gun {
        let mut g = GUNS[self.gun];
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
#[derive(Clone, Debug, PartialEq)]
pub struct Save {
    pub coins: u32,
    pub owned: u16,
    pub parts: u16,
    pub load: [u16; 5],
    pub equip: usize,
    pub best: u32,
    pub total: u32,
    pub bosses: u32,
    pub runs: u32,
    pub audio: bool,
    pub motion: bool,
    pub style: u8,
    pub high: u32,
    pub reward: u32,
    pub choosing: bool,
    pub ticket: Option<Ticket>,
}
impl Default for Save {
    fn default() -> Self {
        Self {
            coins: 20,
            owned: 1,
            parts: 1 << 2,
            load: [0; 5],
            equip: 0,
            best: 0,
            total: 0,
            bosses: 0,
            runs: 0,
            audio: true,
            motion: true,
            style: 2,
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
        a.extend(self.load.iter().map(|x| *x as u32));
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
        a.iter().map(u32::to_string).collect::<Vec<_>>().join(" ")
    }
    pub fn decode(raw: &str) -> Option<Self> {
        let mut a = raw
            .split_ascii_whitespace()
            .map(str::parse::<u32>)
            .collect::<Result<Vec<_>, _>>()
            .ok()?;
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
            || a[4] >= 5
            || a[2] > 31
            || a[3] > 255
            || a[2] & 1 == 0
            || a[2] & (1 << a[4]) == 0
        {
            return None;
        }
        let mut s = Self {
            choosing: a[0] == 5,
            style,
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
        if a.len() >= 43 {
            s.reward = a.get(43).copied().unwrap_or(0);
            if a[16] == 0 || a[16] > 10000000 || a[18] >= 5 || !valid(a[19]) || a[2] & (1 << a[18]) == 0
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
