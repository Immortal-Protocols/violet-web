use super::*;
use crate::{
    game::Menu,
    motion::{Action, Film},
    rules::Position,
};
use std::time::Duration;

fn play(g: &mut Game, from: usize, to: usize) {
    let n = g.history.len();
    g.choose(from);
    g.place(to, Instant::now());
    assert_eq!(g.history.len(), n + 1);
    g.film = None;
}
fn local() -> Game {
    let mut g = Game::default();
    g.ai = 0;
    g
}
#[test]
fn touch_projection_and_rotation() {
    let mut g = local();
    for flip in [false, true] {
        g.flip = flip;
        for i in 0..64 {
            let f = stage::center(i);
            assert_eq!(g.square(f.x, f.y), Some(index(i, flip)), "tile {i}");
        }
        let f = stage::stand(index(52, flip), b'P');
        assert_eq!(g.square(f.x, f.y), Some(52));
        g.choose(52);
        let t = stage::center(index(36, flip));
        assert_eq!(g.square(t.x, t.y), Some(36));
        g.clear()
    }
}
#[test]
fn en_passant_and_replay_have_different_occupancy_from_the_destination() {
    let mut g = local();
    for (u, v) in [(52, 36), (8, 16), (36, 28), (11, 27), (28, 19)] {
        play(&mut g, u, v)
    }
    assert_eq!(g.pos.board[27], b'.');
    let s = g.encode();
    g.replay(Instant::now());
    assert_eq!(g.film.as_ref().unwrap().a.hit, 27);
    assert_eq!(g.encode(), s);
    let mut saved = Game::decode(&s).unwrap();
    assert_eq!(saved.pos.board, g.pos.board);
    saved.undo();
    assert_eq!(saved.pos.board[27], b'p');
    assert_eq!(saved.pos.board[28], b'P');
    assert!(Game::decode(&(s + "XXq")).is_none());
    assert!(Game::decode("I2220001???").is_none())
}
#[test]
fn castle_moves_the_tower_and_undo_restores_both() {
    let mut g = local();
    for (a, b) in [(52, 36), (12, 28), (62, 45), (1, 18), (61, 52), (6, 21), (60, 62)] {
        play(&mut g, a, b)
    }
    assert_eq!(g.history.last().unwrap().action.castle, Some((63, 61, b'R')));
    assert_eq!(g.pos.board[61], b'R');
    g.undo();
    assert_eq!(g.pos.board[63], b'R');
    assert_eq!(g.pos.board[60], b'K')
}
#[test]
fn all_promotion_choices_require_a_selection() {
    for &promote in b"qrbn" {
        let mut g = local();
        g.pos = Position::of_parts(
            "....k...P...................................................K...",
            1,
            "",
            None,
        );
        g.legal = g.pos.moves();
        g.choose(8);
        g.place(0, Instant::now());
        assert_eq!(g.menu, Menu::Promotion);
        assert_eq!(g.pos.board[8], b'P');
        g.promote(promote, Instant::now());
        assert_eq!(g.pos.board[0], promote.to_ascii_uppercase())
    }
}
#[test]
fn mate_and_reopening() {
    let mut g = local();
    for (a, b) in [(53, 45), (12, 28), (54, 38), (3, 39)] {
        play(&mut g, a, b)
    }
    assert_eq!(g.result, Some("Black wins"));
    assert_eq!(Game::decode(&g.encode()).unwrap().result, g.result);
    g.undo();
    assert_eq!(g.result, None);
}
#[test]
fn every_duel_in_both_orientations_stays_in_bounds() {
    let mut layer = Page::new(W, H);
    let mut tmp = actors::scratch();
    let now = Instant::now();
    for colour in [true, false] {
        for (u, v) in [(9, 0), (54, 63), (43, 28)] {
            for &actor in b"PNBRQK" {
                for &other in b"pnbrq" {
                    let a = Action {
                        from: u,
                        to: v,
                        hit: v,
                        actor,
                        other,
                        castle: None,
                    };
                    let f = Film::new(a, !colour, true, false, colour, now);
                    for dt in [-0.7, -0.2, 0.0, 0.38, 0.85, 0.98, 1.23, 1.55, 2.0] {
                        let r = f.paint(&mut layer, &mut tmp, f.contact() + dt);
                        assert_eq!(r, r.intersect(FIELD));
                        assert!(!r.is_empty());
                    }
                }
            }
        }
    }
}
#[test]
fn sleeping_and_partial_presentation() {
    let mut g = local();
    let now = Instant::now();
    assert!(g.due(now).is_none());
    let mut theatre = Theatre::new();
    let mut cv = Canvas::new(720, 1600);
    g.replay(now);
    for i in 0..20 {
        let at = now + Duration::from_millis(i * 120);
        let rect = theatre.draw(&g, &mut cv, at, i == 0);
        if i > 0 {
            assert!(rect.width() * rect.height() < W * H)
        }
        // A full repaint of the very same instant must make no difference.
        let mut fresh = Page::new(W, H);
        fresh.restore(&theatre.company, FIELD);
        let f = g.film.as_ref().unwrap();
        f.paint(&mut fresh, &mut theatre.actor, f.seconds(at));
        fresh.restore(&theatre.company, Rect::new(0, 0, W, 58));
        assert!(fresh.data == theatre.frame.data, "trailing pixels at frame {i}");
    }
}

#[test]
fn sound_emblem_changes_preference_without_opening_game_menu() {
    let mut game = Game::default();
    assert!(game.sound);
    menu::tap(&mut game, 31, 28, Instant::now());
    assert!(game.save && !game.sound && game.menu == Menu::None);
    menu::tap(&mut game, 31, 28, Instant::now());
    assert!(game.sound);
}
