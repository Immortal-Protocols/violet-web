//! Ironclad Chess, a landscape Open app. Keep the same legal-move code as Chess.
mod actors;
mod game;
mod ink;
mod menu;
mod motion;
#[allow(dead_code)]
#[path = "../../chess/src/rules.rs"]
mod rules;
mod sound;
mod stage;
#[cfg(test)]
mod tests;
#[allow(dead_code)]
#[path = "../../chess/src/think.rs"]
mod think;
use crate::{
    actors::Pose,
    game::Game,
    ink::{Page, FIELD, H, W},
    motion::{facing, index},
};
use std::{sync::mpsc::RecvTimeoutError, time::Instant};
use violet::{device, faceplate::feel, store::Journal, Canvas, Rect, Screen};

struct Theatre {
    floor: Page,
    company: Page,
    frame: Page,
    actor: Page,
    letter: menu::Type,
    floor_key: Option<(bool, bool)>,
    damage: Rect,
}
impl Theatre {
    fn new() -> Self {
        Self {
            floor: Page::new(W, H),
            company: Page::new(W, H),
            frame: Page::new(W, H),
            actor: actors::scratch(),
            letter: menu::Type::new(),
            floor_key: None,
            damage: FIELD,
        }
    }
    /// Cache the board and the standing company separately. No geometry, glyph
    /// allocation or memory copy outside the active area on a timer tick.
    fn draw(&mut self, g: &Game, cv: &mut Canvas, now: Instant, rebuild: bool) -> Rect {
        let key = (g.flip, g.colour);
        let new_floor = self.floor_key != Some(key);
        if new_floor {
            stage::carve(&mut self.floor, g.flip, g.colour);
            self.floor_key = Some(key)
        }
        let all = rebuild || new_floor;
        if all {
            self.company.restore(&self.floor, FIELD);
            menu::panel(&mut self.company, g);
            let board = g.displayed();
            for (i, &c) in board.iter().enumerate() {
                if c == b'.' || (g.drag.is_some() && Some(index(i, g.flip)) == g.selected) {
                    continue;
                }
                let mut f = stage::stand(i, c);
                if Some(index(i, g.flip)) == g.selected {
                    f.y -= 8
                }
                let view = if c.is_ascii_uppercase() != g.flip { -1 } else { 1 };
                actors::draw(
                    &mut self.company,
                    &mut self.actor,
                    c,
                    f,
                    facing(i),
                    Pose {
                        view,
                        colour: g.colour,
                        ..Default::default()
                    },
                );
            }
            self.letter.draw(g, &mut self.company);
        }
        let prev = if all { FIELD } else { self.damage };
        self.frame.restore(&self.company, prev);
        self.damage = if let Some(f) = &g.film {
            f.paint(&mut self.frame, &mut self.actor, f.seconds(now))
        } else if let (Some((x, y)), Some(i)) = (g.drag, g.selected) {
            actors::draw(
                &mut self.frame,
                &mut self.actor,
                g.pos.board[i],
                stage::Spot { x, y: y + 16, w: 148 },
                facing(index(i, g.flip)),
                Pose {
                    colour: g.colour,
                    ..Default::default()
                },
            )
        } else {
            Rect::new(0, 0, 0, 0)
        };
        // Keep the menu intact for a duel on the eighth rank.
        if self.damage.y0 < 58 && !self.damage.is_empty() {
            self.frame.restore(&self.company, Rect::new(0, 0, W, 58));
        }
        self.frame.present(cv, prev.union(self.damage), g.colour)
    }
}
fn main() {
    let mut screen = Screen::open().expect("display");
    let events = violet::events().expect("touch");
    let mut cv = screen.canvas();
    let mut journal = Journal::new("ironclad");
    let mut g = Game::decode(&journal.load_str("")).unwrap_or_default();
    let mut stage = None;
    let mut dirty = true;
    let mut active = true;
    let mut paused = None;
    let mut down = None;
    println!("ironclad: ready");
    loop {
        let now = Instant::now();
        if active {
            if let Some(f) = &mut g.film {
                let t = f.seconds(now);
                if !f.impact && t >= f.contact() {
                    f.impact = true;
                    if g.sound {
                        sound::note(f.a.battle())
                    }
                    feel::haptic(if f.a.battle() { "commit" } else { "tick" });
                }
                if t >= f.duration() {
                    g.film = None;
                    dirty = true
                }
            }
            dirty |= g.poll(now);
            if dirty || g.film.is_some() {
                let region = stage.get_or_insert_with(Theatre::new).draw(&g, &mut cv, now, dirty);
                screen.show(&cv, region);
                dirty = false
            }
            if g.save {
                journal.save_str(&g.encode());
                g.save = false;
            }
        }
        let event = if let Some(wait) = g.due(now).filter(|_| active) {
            match events.recv_timeout(wait) {
                Ok(e) => e,
                Err(RecvTimeoutError::Timeout) => continue,
                Err(_) => break,
            }
        } else {
            let Ok(e) = events.recv() else { break };
            e
        };
        if event.kind == device::LIFECYCLE {
            match event.value {
                device::FOCUS_GAINED => {
                    if let (Some(t), Some(f)) = (paused.take(), g.film.as_mut()) {
                        f.resume(Instant::now().saturating_duration_since(t))
                    }
                    active = true;
                    dirty = true;
                }
                device::FOCUS_LOST => {
                    active = false;
                    paused = Some(Instant::now());
                    down = None;
                    g.drag = None;
                }
                device::LOW_MEMORY => {
                    stage = None;
                    dirty = true
                }
                device::QUIT => break,
                _ => {}
            }
            continue;
        }
        if !active {
            continue;
        }
        let (x, y) = (event.y - 72, H - 1 - event.x);
        match event.kind {
            device::TOUCH_DOWN if FIELD.contains(x, y) => {
                down = Some((x, y, menu::draggable(&g, x, y), g.film.is_some()));
            }
            device::TOUCH_MOVE => {
                if let Some((a, b, Some(i), false)) = down {
                    if g.film.is_some() || g.thinking() {
                        continue;
                    }
                    if g.drag.is_none() && (a - x).abs() + (b - y).abs() > 16 {
                        g.choose(i);
                        dirty = true;
                        g.drag = Some((x, y))
                    }
                    if g.drag.is_some() {
                        g.drag = Some((x, y));
                        if !dirty {
                            if let Some(r) = &mut stage {
                                let area = r.draw(&g, &mut cv, Instant::now(), false);
                                screen.show(&cv, area);
                            }
                        }
                    }
                }
            }
            device::TOUCH_UP => {
                let Some((a, b, from, animating)) = down.take() else {
                    continue;
                };
                if animating != g.film.is_some() {
                    continue;
                }
                if g.drag.take().is_some() {
                    if let Some(i) = g.square(x, y).filter(|i| Some(*i) != from) {
                        g.place(i, Instant::now())
                    }
                } else if (a - x).abs() + (b - y).abs() < 42 && FIELD.contains(x, y) {
                    menu::tap(&mut g, x, y, Instant::now());
                    feel::haptic("tick");
                }
                dirty = true
            }
            _ => {}
        }
    }
}
