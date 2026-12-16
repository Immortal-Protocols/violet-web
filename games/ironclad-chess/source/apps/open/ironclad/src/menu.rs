//! Touch menus are in board coordinates. One font raster at half resolution
//! keeps every letter aligned with the same two-pixel grid as the characters.
use crate::{
    game::{name, Game, Menu},
    ink::*,
    motion::index,
    rules::side,
};
use std::time::Instant;
use violet::{Canvas, Fonts};
pub struct Type {
    font: Fonts,
    line: Canvas,
}
impl Type {
    pub fn new() -> Self {
        Self {
            font: Fonts::regular_and_bold(),
            line: Canvas::new(320, 24),
        }
    }
    fn label(&mut self, p: &mut Page, x: i32, y: i32, text: &str, c: u8) {
        let f = self.font.bold(15.);
        self.line.px.fill(0xff000000);
        let width = f.width(text).min(318);
        f.draw(&mut self.line, text, 0, 17, 0xffffffff);
        for j in 0..23 {
            for i in 0..width + 1 {
                if self.line.px[(j * 320 + i) as usize] & 255 > 109 {
                    p.rect(x + 2 * i, y + 2 * j, 2, 2, c)
                }
            }
        }
    }
    pub fn draw(&mut self, g: &Game, p: &mut Page) {
        let (bg, ink, gold) = if g.colour { (2, 1, 22) } else { (P, B, B) };
        p.rect(0, 0, W, 58, bg);
        p.rect(0, 56, W, 2, gold);
        // Hand-cut sound mark on the same two-pixel grid as the labels.
        // Reserve the emblem's slot, leaving room for long board positions.
        let cone = [
            0x100,0x180,0x1c0,0x160,0x130,0x11e,0x112,0x113,
            0x112,0x11f,0x130,0x160,0x1c0,0x180,0x100,
        ];
        let waves = if g.sound {
            [8,16,32,34,68,68,72,72,72,68,68,34,32,16,8]
        } else {
            [0,0,0,65,34,20,8,8,20,34,65,0,0,0,0]
        };
        for (j, row) in cone.iter().enumerate() {
            let mark = *row | (waves[j] << 11);
            for x in 0..18 {
                if mark & (1 << x) != 0 {
                    p.rect(14 + 2 * x, 12 + 2 * j as i32, 2, 2, gold)
                }
            }
        }
        self.label(p, 64, 6, "Ironclad", gold);
        for (x, w, txt, menu) in [
            (214, 124, "Game", Menu::Game),
            (338, 124, "Board", Menu::Board),
            (462, 116, "Level", Menu::Level),
            (578, 110, "Undo", Menu::None),
            (
                688,
                130,
                if g.film.is_some() {
                    "Skip"
                } else if g.history.iter().any(|m| m.action.battle()) {
                    "Replay"
                } else {
                    "Duel"
                },
                Menu::None,
            ),
        ] {
            let open = menu != Menu::None && g.menu == menu;
            if open {
                p.rect(x, 0, w, 56, ink)
            }
            self.label(p, x + 16, 6, txt, if open { bg } else { ink })
        }
        let team = if g.pos.turn > 0 { "White" } else { "Black" };
        let state = if let Some(f) = &g.film {
            if f.preview {
                "Duel replay".into()
            } else {
                format!(
                    "{}  {}  {}",
                    name(f.a.from),
                    if f.a.battle() { "x" } else { "-" },
                    name(f.a.to)
                )
            }
        } else if let Some(s) = g.result {
            s.into()
        } else if g.thinking() {
            "Violet thinking".into()
        } else if g.pos.check(g.pos.turn) {
            format!("{} in check", team)
        } else if let Some(i) = g.selected {
            format!("{}   {} moves", name(i), g.targets.len())
        } else {
            format!("{} to move", team)
        };
        self.label(p, 872, 6, if g.ai == 0 { "Two players" } else { "vs Violet" }, ink);
        p.rect(1098, 14, 2, 30, gold);
        p.rect(1136, 18, 20, 20, gold);
        p.rect(
            1138,
            20,
            16,
            16,
            if g.colour {
                if g.pos.turn > 0 {
                    14
                } else {
                    18
                }
            } else if g.pos.turn > 0 {
                P
            } else {
                B
            },
        );
        self.label(p, 1174, 6, &state, ink);
        let (x, w, items) = options(g);
        if items.is_empty() {
            return;
        }
        let h = items.len() as i32 * 64;
        p.rect(x + 8, 66, w, h, B);
        p.rect(x, 58, w, h, gold);
        p.rect(x + 3, 58, w - 6, h - 3, bg);
        for (i, (txt, on)) in items.iter().enumerate() {
            let y = 58 + 64 * i as i32;
            if *on {
                p.path(&[(x + 12, y + 31), (x + 20, y + 38), (x + 34, y + 20)], 3, gold)
            }
            self.label(p, x + 46, y + 10, txt, ink)
        }
    }
}
fn options(g: &Game) -> (i32, i32, Vec<(&'static str, bool)>) {
    match g.menu {
        Menu::None => (0, 0, vec![]),
        Menu::Game => (
            214,
            362,
            vec![
                ("New game", false),
                ("Play as White", g.ai < 0),
                ("Play as Black", g.ai > 0),
                ("Two players", g.ai == 0),
                ("Show a duel", false),
            ],
        ),
        Menu::Board => (
            338,
            360,
            vec![
                ("Turn board", g.flip),
                ("Color", g.colour),
                ("Show moves", g.hints),
                ("Fast animation", g.fast),
                ("Sound", g.sound),
            ],
        ),
        Menu::Level => (
            462,
            278,
            vec![
                ("Page", g.level == 1),
                ("Squire", g.level == 2),
                ("Knight", g.level == 3),
            ],
        ),
        Menu::Restart => (214, 344, vec![("Start over", false), ("Cancel", false)]),
        Menu::Promotion => (
            602,
            300,
            vec![("Queen", false), ("Rook", false), ("Bishop", false), ("Knight", false)],
        ),
    }
}
pub fn tap(g: &mut Game, x: i32, y: i32, now: Instant) {
    if x >= 0 && x < 62 && y >= 0 && y < 58 {
        g.sound = !g.sound;
        g.save = true;
        return;
    }
    if g.film.is_some() {
        g.film = None;
        return;
    }
    if g.menu != Menu::None {
        let (l, w, items) = options(g);
        if x >= l && x < l + w && y >= 58 && y < 58 + items.len() as i32 * 64 {
            let m = g.menu;
            g.menu = Menu::None;
            let i = ((y - 58) / 64) as usize;
            match m {
                Menu::Game => match i {
                    0 => {
                        if !g.history.is_empty() {
                            g.menu = Menu::Restart
                        } else {
                            g.restart()
                        }
                    }
                    1..=3 => {
                        g.ai = [0, -1, 1, 0][i];
                        g.flip = g.ai > 0;
                        g.cancel_search();
                        g.save = true
                    }
                    _ => g.replay(now),
                },
                Menu::Restart => {
                    if i == 0 {
                        g.restart()
                    }
                }
                Menu::Board => {
                    match i {
                        0 => g.flip = !g.flip,
                        1 => g.colour = !g.colour,
                        2 => g.hints = !g.hints,
                        3 => g.fast = !g.fast,
                        _ => g.sound = !g.sound,
                    }
                    g.save = true;
                }
                Menu::Level => {
                    g.level = i as u8 + 1;
                    g.cancel_search();
                    g.save = true
                }
                Menu::Promotion => g.promote(b"qrbn"[i], now),
                _ => {}
            }
            return;
        }
        g.clear();
        return;
    }
    if y < 62 {
        g.clear();
        match x {
            ..338 => g.menu = Menu::Game,
            338..462 => g.menu = Menu::Board,
            462..578 => g.menu = Menu::Level,
            578..688 => g.undo(),
            688..818 => g.replay(now),
            _ => g.menu = Menu::Game,
        }
    } else if let Some(i) = g.square(x, y) {
        g.place(i, now)
    } else {
        g.clear()
    }
}
pub fn draggable(g: &Game, x: i32, y: i32) -> Option<usize> {
    if y < 62 || g.menu != Menu::None || g.thinking() || g.film.is_some() || g.result.is_some() {
        return None;
    }
    let i = g.square(x, y)?;
    (side(g.pos.board[i]) == g.pos.turn).then_some(i)
}
pub fn panel(p: &mut Page, g: &Game) {
    if g.film.is_some() {
        return;
    }
    if let Some(i) = g.selected {
        crate::stage::mark(p, index(i, g.flip), false)
    }
    if g.hints {
        for m in &g.targets {
            let i = index(m.to, g.flip);
            if g.pos.board[m.to] != b'.' || m.passing.is_some() {
                crate::stage::mark(p, i, true)
            } else {
                crate::stage::target(p, i)
            }
        }
    }
    if let Some(h) = g.history.last() {
        for i in [h.action.from, h.action.to] {
            let f = crate::stage::foot(index(i, g.flip));
            let y = f.y + 8;
            p.rect(f.x - 24, y, 48, 6, P);
            p.rect(f.x - 22, y + 1, 44, 4, if g.colour { 21 } else { B });
        }
    }
}
