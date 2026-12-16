//! Only committed moves are journalled. A replay can never change a turn.
use crate::{
    motion::{index, Action, Film},
    rules::{side, Move, Position},
    stage, think,
};
use std::{
    sync::mpsc,
    time::{Duration, Instant},
};
#[derive(Clone, Copy, PartialEq, Eq, Debug)]
pub enum Menu {
    None,
    Game,
    Board,
    Level,
    Restart,
    Promotion,
}
#[derive(Clone)]
pub struct Ply {
    pub before: Position,
    pub action: Action,
    pub promote: u8,
}
pub struct Game {
    pub pos: Position,
    pub history: Vec<Ply>,
    pub legal: Vec<Move>,
    pub selected: Option<usize>,
    pub targets: Vec<Move>,
    pub drag: Option<(i32, i32)>,
    pub menu: Menu,
    pub film: Option<Film>,
    pub colour: bool,
    pub flip: bool,
    pub hints: bool,
    pub fast: bool,
    pub sound: bool,
    pub ai: i8,
    pub level: u8,
    pub save: bool,
    pub result: Option<&'static str>,
    pub demo: usize,
    pending: Option<Move>,
    reply: Option<(Instant, mpsc::Receiver<Option<Move>>)>,
}
const ABC: &[u8] = b"abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789-_";
pub fn name(i: usize) -> String {
    format!("{}{}", (b'a' + (i % 8) as u8) as char, 8 - i / 8)
}
impl Default for Game {
    fn default() -> Self {
        let pos = Position::default();
        Self {
            legal: pos.moves(),
            pos,
            history: vec![],
            selected: None,
            targets: vec![],
            drag: None,
            menu: Menu::None,
            film: None,
            colour: true,
            flip: false,
            hints: true,
            fast: false,
            sound: false,
            ai: -1,
            level: 3,
            save: false,
            result: None,
            demo: 0,
            pending: None,
            reply: None,
        }
    }
}
impl Game {
    pub fn encode(&self) -> String {
        let mut s = format!(
            "I{}{}{}{}{}{}{}",
            if self.colour { 3 } else { 2 },
            self.ai + 1,
            self.level,
            self.flip as u8,
            self.hints as u8,
            self.fast as u8,
            self.sound as u8
        );
        for h in &self.history {
            s.push(ABC[h.action.from] as char);
            s.push(ABC[h.action.to] as char);
            s.push(h.promote as char)
        }
        s
    }
    pub fn decode(s: &str) -> Option<Self> {
        let b = s.as_bytes();
        if !(s.starts_with("I2") || s.starts_with("I3"))
            || b.len() < 8
            || (b.len() - 8) % 3 != 0
            || b.len() > 32768
        {
            return None;
        }
        if !(b'0'..=b'2').contains(&b[2])
            || !(b'1'..=b'3').contains(&b[3])
            || b[4..8].iter().any(|c| !b"01".contains(c))
        {
            return None;
        }
        let mut g = Self {
            colour: b[1] == b'3',
            ai: (b[2] - b'0') as i8 - 1,
            level: b[3] - b'0',
            flip: b[4] == b'1',
            hints: b[5] == b'1',
            fast: b[6] == b'1',
            sound: b[7] == b'1',
            ..Self::default()
        };
        for v in b[8..].chunks_exact(3) {
            let m = g
                .legal
                .iter()
                .find(|m| ABC[m.from] == v[0] && ABC[m.to] == v[1])
                .copied()?;
            if !b"qrbn".contains(&v[2]) || g.result.is_some() {
                return None;
            }
            g.commit(m, v[2])
        }
        g.save = false;
        Some(g)
    }
    pub fn cancel_search(&mut self) {
        self.reply = None
    }
    pub fn clear(&mut self) {
        self.drag = None;
        self.selected = None;
        self.targets.clear();
        self.menu = Menu::None;
        self.pending = None
    }
    fn outcome(&mut self) {
        self.legal = self.pos.moves();
        self.result = if self.legal.is_empty() {
            Some(if self.pos.check(self.pos.turn) {
                if self.pos.turn > 0 {
                    "Black wins"
                } else {
                    "White wins"
                }
            } else {
                "Stalemate"
            })
        } else if self
            .pos
            .board
            .iter()
            .filter(|&&c| c != b'.' && !c.eq_ignore_ascii_case(&b'k'))
            .all(|c| b"BbNn".contains(c))
            && self.pos.board.iter().filter(|&&c| c != b'.').count() <= 3
        {
            Some("Draw by material")
        } else {
            None
        };
    }
    fn commit(&mut self, m: Move, promote: u8) {
        self.history.push(Ply {
            before: self.pos.clone(),
            action: Action::of(&self.pos, m),
            promote,
        });
        self.pos = self.pos.play(m, promote);
        self.clear();
        self.reply = None;
        self.outcome();
        self.save = true;
    }
    fn play(&mut self, m: Move, c: u8, now: Instant) {
        let a = Action::of(&self.pos, m);
        self.commit(m, c);
        self.film = Some(Film::new(a, self.flip, false, self.fast, self.colour, now))
    }
    pub fn undo(&mut self) {
        self.clear();
        self.reply = None;
        self.film = None;
        while let Some(last) = self.history.pop() {
            self.pos = last.before;
            if self.pos.turn != self.ai {
                break;
            }
        }
        self.outcome();
        self.save = true
    }
    pub fn thinking(&self) -> bool {
        self.ai == self.pos.turn && self.result.is_none() && self.film.is_none()
    }
    pub fn poll(&mut self, now: Instant) -> bool {
        if self.menu != Menu::None || !self.thinking() {
            return false;
        }
        if self.reply.is_none() {
            let pos = self.pos.clone();
            let depth = i32::from(self.level).min(think::DEPTH);
            let (tx, rx) = mpsc::sync_channel(1);
            let seed = self
                .history
                .iter()
                .fold(92341u64, |s, m| s.wrapping_mul(241) + m.action.to as u64);
            let _ = std::thread::Builder::new().name("ironclad-ai".into()).spawn(move || {
                let mut chance = think::Chance::new(seed);
                let best = think::think(&pos, depth, &mut || chance.next());
                let _ = tx.send(best);
            });
            self.reply = Some((now + Duration::from_millis(360), rx));
        }
        let (at, rx) = self.reply.as_ref().unwrap();
        if now < *at {
            return false;
        }
        let m = match rx.try_recv() {
            Ok(Some(m)) => m,
            Err(mpsc::TryRecvError::Empty) => return false,
            _ => self.legal[0],
        };
        self.play(m, b'q', now);
        true
    }
    pub fn due(&self, now: Instant) -> Option<Duration> {
        if self.film.is_some() {
            return Some(Duration::from_millis(55).saturating_sub(now.elapsed()));
        }
        if self.menu == Menu::None && self.thinking() {
            return Some(self.reply.as_ref().map_or(Duration::ZERO, |(t, _)| {
                t.saturating_duration_since(now).max(Duration::from_millis(25))
            }));
        }
        None
    }
    pub fn replay(&mut self, now: Instant) {
        self.clear();
        let a = self
            .history
            .iter()
            .rev()
            .find(|h| h.action.battle())
            .map(|h| h.action)
            .unwrap_or_else(|| {
                let a = Action::demo(self.demo);
                self.demo += 1;
                a
            });
        self.film = Some(Film::new(a, self.flip, true, self.fast, self.colour, now))
    }
    pub fn displayed(&self) -> [u8; 64] {
        let mut b = self.pos.board;
        if let Some(f) = &self.film {
            if f.preview {
                if let Some(h) = self.history.iter().rev().find(|h| h.action.battle()) {
                    b = h.before.board
                } else {
                    b = Position::default().board;
                }
            }
            b[f.a.to] = b'.';
            b[f.a.from] = b'.';
            b[f.a.hit] = b'.';
            if let Some((u, v, _)) = f.a.castle {
                b[u] = b'.';
                b[v] = b'.'
            }
        }
        if self.flip {
            b.reverse()
        }
        b
    }
    pub fn square(&self, x: i32, y: i32) -> Option<usize> {
        let mut board = self.pos.board;
        if self.flip {
            board.reverse()
        }
        let mut moves = self.targets.clone();
        if self.flip {
            for m in &mut moves {
                m.to = 63 - m.to
            }
        }
        stage::hit(x, y, &board, &moves).map(|i| index(i, self.flip))
    }
    pub fn choose(&mut self, i: usize) {
        self.clear();
        self.selected = Some(i);
        self.targets.extend(self.legal.iter().filter(|m| m.from == i).copied())
    }
    pub fn place(&mut self, i: usize, now: Instant) {
        if self.thinking() || self.result.is_some() {
            return;
        }
        if let Some(&m) = self.targets.iter().find(|m| m.to == i) {
            if m.promote {
                self.drag = None;
                self.pending = Some(m);
                self.menu = Menu::Promotion
            } else {
                self.play(m, b'q', now)
            }
        } else if self.selected != Some(i) && side(self.pos.board[i]) == self.pos.turn {
            self.choose(i)
        } else {
            self.clear()
        }
    }
    pub fn restart(&mut self) {
        self.history.clear();
        self.pos = Position::default();
        self.undo();
    }
    pub fn promote(&mut self, c: u8, now: Instant) {
        if let Some(m) = self.pending.take() {
            self.play(m, c, now)
        }
    }
}
