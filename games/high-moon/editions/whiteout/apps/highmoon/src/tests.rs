use super::*;
use crate::{book::*, game::*, range::*, sound::Music};

fn fresh(wave: u32, id: usize) -> Fight {
    let mut t = Save::default().fresh(32467);
    t.wave = wave;
    t.gun = id;
    Fight::new(t)
}
// Ensure there is a live, visible target in release-to-fire input tests.
// Opening waves can now have a gap between visitors.
fn expose(f: &mut Fight) {
    f.spawn(1);
    let e = f.foes.last_mut().unwrap();
    e.born = 0.;
    for i in 0..8 {
        let p = f.hero + V::dir(i as f32 * 0.785398) * 185.;
        if f.terrain.trace(f.hero, p, 16.).is_none() && f.terrain.slide(p, 40.) == p {
            e.p = p;
            return;
        }
    }
    panic!("No room to place a target")
}
fn still(n: u32, f: &mut Fight) {
    for _ in 0..n {
        f.update(ZERO)
    }
}
#[test]
fn moving_never_fires_even_after_an_automatic_reload() {
    for gun in 0..GUNS.len() {
        let mut f = fresh(1, gun);
        still(420, &mut f);
        assert!(f.fired > 0);
        let shots = f.fired;
        for _ in 0..285 {
            f.update(V(1., 0.))
        }
        assert_eq!(shots, f.fired);
        assert_eq!(f.ammo, f.g.cap);
        assert!(f.hero.0 > 720.);
        expose(&mut f);
        still(135, &mut f);
        assert!(f.fired > shots);
    }
}
#[test]
fn empty_and_manual_reload_obey_timers() {
    let mut f = fresh(5, 0);
    f.ammo = 2;
    f.start_reload();
    let old = f.reload;
    still(40, &mut f);
    f.start_reload();
    assert!(f.reload < old);
    still(97, &mut f);
    assert_eq!(f.reload, 0.);
    assert_eq!(f.ammo + f.fired as i32, 6);
    for _ in 0..450 {
        f.update(ZERO);
        if f.ammo == 0 {
            break;
        }
    }
    assert_eq!(f.fired, 6);
    assert!(f.reload > 0.);
    for _ in 0..200 {
        f.update(V(-1., 0.))
    }
    assert_eq!(f.fired, 6);
    assert_eq!(f.ammo, 6)
}
#[test]
fn loadouts_are_independent_and_cannot_overspend() {
    let mut s = Save::default();
    assert!(!s.buy(3));
    assert!(s.fit(3).is_err());
    assert_eq!(s, Save::default());
    s.coins = 750 + GUNS[7..].iter().map(|g| g.price).sum::<u32>();
    assert_eq!(s.fit(0), Ok(true));
    assert_eq!(s.fit(1), Ok(true));
    assert_eq!(s.load[0], 2);
    assert_eq!(s.fit(2), Ok(true));
    assert_eq!(s.fit(4), Ok(true));
    assert_eq!(points(s.load[0]), 100);
    let prior = s.clone();
    assert_eq!(s.fit(7), Err("OVER 100 POINTS"));
    assert_eq!(prior, s);
    assert!(s.buy(1));
    let before = s.coins;
    s.fit(0).unwrap();
    assert_eq!(s.coins, before);
    assert_eq!(s.load[1], 1);
    assert_eq!(s.load[0], 22);
    for id in 0..GUNS.len() {
        assert!(s.buy(id));
        for mask in 0u16..256 {
            if (mask & (mask >> 1) & 85) != 0 || points(mask) > 100 {
                continue;
            }
            let mut t = s.fresh(0);
            t.mods = mask;
            let g = t.stat();
            assert!(g.dmg > 0. && g.reload > 0. && g.cap > 0 && g.gap > 0.);
            if mask & 1 != 0 {
                assert!(g.spread < GUNS[id].spread)
            }
            if mask & 4 != 0 {
                assert!(g.dmg > GUNS[id].dmg)
            }
            if mask & 8 != 0 {
                assert!(g.gap < GUNS[id].gap)
            }
            if mask & 16 != 0 {
                assert!(g.cap > GUNS[id].cap)
            }
            if mask & 32 != 0 {
                assert!(g.reload < GUNS[id].reload)
            }
            if mask & 64 != 0 {
                assert!(g.pierce > GUNS[id].pierce)
            }
        }
    }
}
#[test]
fn saves_are_small_and_reject_corruption() {
    let mut s = Save::default();
    s.coins = 10000;
    assert!(s.buy(4));
    s.fit(7).unwrap();
    let mut t = s.fresh(9182);
    t.pick(0);
    t.pick(6);
    s.ticket = Some(t);
    let a = s.encode();
    assert_eq!(Save::decode(&a), Some(s.clone()));
    assert!(a.len() < 4096);
    for text in [
        "",
        "nope",
        "1 2 3",
        "4 20 1 0 0 0 0 0 0 1 1 7 0 0 0 0",
        "5 20 1 0 0 0 0 0 0 1 1 0 0 0 0 0",
    ] {
        assert!(Save::decode(text).is_none())
    }
    let dir = std::env::temp_dir().join(format!("highmoon-{}", std::process::id()));
    std::fs::create_dir_all(&dir).unwrap();
    let path = dir.join("highmoon");
    persist(&path, &s).unwrap();
    let prev = s.clone();
    s.coins += 2;
    persist(&path, &s).unwrap();
    assert_eq!(read(&path), Some(s));
    assert_eq!(read(&path.with_extension("bak")), Some(prev));
    std::fs::remove_file(&path).unwrap();
    std::fs::remove_file(path.with_extension("bak")).unwrap();
    std::fs::remove_dir(dir).unwrap()
}
#[test]
fn saddlebag_carries_through_choices_and_drops_on_death_or_abandon() {
    let mut g = Game::new(Save::default(), 12);
    let bank = g.save.coins;
    g.act(Key::Start);
    for _ in 0..1800 {
        g.update(0.02);
        if g.scene != Scene::Play {
            break;
        }
    }
    assert_eq!(g.scene, Scene::Choice);
    assert_eq!(g.save.coins, bank);
    assert!(g.save.ticket.is_none());
    let risk = g.f.bag.coins;
    assert!(risk > 0);
    g.act(Key::Camp);
    assert_eq!(g.scene, Scene::Choice);
    g.age = 1.;
    g.act(Key::Pick(0));
    assert_eq!(g.f.t.wave, 2);
    assert_eq!(g.f.bag.coins, risk);
    assert_eq!(g.f.t.max(), 6);
    g.act(Key::Pause);
    let t = g.f.time;
    for _ in 0..60 {
        g.update(0.1)
    }
    assert_eq!(g.f.time, t);
    g.act(Key::Camp);
    assert_eq!(g.scene, Scene::Pause);
    g.act(Key::Continue);
    g.f.t.hp = 0;
    for _ in 0..190 {
        g.update(0.01)
    }
    assert_eq!(g.scene, Scene::Over);
    assert_eq!(g.save.coins, bank);
    assert_eq!(g.lost, risk);
    assert_eq!(g.f.bag.coins, 0);
    g.act(Key::Start);
    assert_eq!(g.f.t.max(), 5);
    g.f.bag.guns = 4;
    g.f.bag.coins = 53;
    g.act(Key::Pause);
    g.act(Key::Abandon);
    g.act(Key::End);
    assert_eq!(g.scene, Scene::Cover);
    assert!(g.save.ticket.is_none());
    assert_eq!(g.save.coins, bank);
    assert_eq!(g.save.owned, 97);
    assert_eq!(g.f.bag.count(), 0);
}
#[test]
fn looting_routes_claim_once_then_extract_on_ten() {
    let mut g = Game::new(Save::default(), 932);
    g.act(Key::Ride);
    let bank = g.save.coins;
    for shift in [V(314., -9.), trail::HORN, trail::GRAVES] {
        g.f.hero = START + shift - plant::BOOTS;
        g.f.terrain.refresh(g.f.hero, &g.f.t, g.f.ground);
        assert_eq!(g.f.terrain.rider(g.f.hero), g.f.hero);
        trail::scavenge(&mut g.f, STEP);
        let paid = g.f.bag.coins;
        trail::scavenge(&mut g.f, STEP);
        assert_eq!(paid, g.f.bag.coins);
    }
    assert_eq!(g.f.bag.opened.len(), 3);
    let (guns, parts, gold) = (g.f.bag.guns, g.f.bag.parts, g.f.bag.coins);
    assert!(guns > 1 && parts > 0 && gold > 0);
    assert_eq!(g.save.coins, bank);
    assert_eq!(g.save.owned, 97);
    g.f.done = 2.1;
    g.f.t.wave = 9;
    g.update(STEP);
    g.act(Key::Camp);
    assert!(g.save.ticket.is_none());
    g.age = 1.;
    g.act(Key::Pick(0));
    assert_eq!(g.f.t.wave, 10);
    assert_eq!(g.f.bag.opened.len(), 3);
    trail::scavenge(&mut g.f, STEP);
    assert_eq!(gold, g.f.bag.coins);
    g.act(Key::Pause);
    g.act(Key::Camp);
    assert_eq!(g.scene, Scene::Pause);
    g.act(Key::Continue);
    g.f.done = 2.1;
    g.update(STEP);
    assert!(g.can_bank());
    let hand = g.hand;
    let mut c = Canvas::new(720, 1600);
    let mut page = Page::new();
    g.age = 1.;
    page.draw(&mut c, &mut g);
    let tap = V(482., 1432.);
    g.down(tap);
    g.up(tap);
    assert_eq!(g.scene, Scene::Cover);
    assert_eq!(g.save.owned, guns | 97);
    assert_eq!(g.save.parts, parts | 4);
    let s = Save::decode(&g.save.encode()).unwrap();
    let mut g = Game::new(s, 12);
    g.save.equip = guns.trailing_zeros() as usize;
    g.act(Key::Ride);
    assert_eq!(g.scene, Scene::Choice);
    assert_eq!(hand, g.hand);
    assert_eq!(g.f.bag.coins, 0);
    assert_eq!(g.save.coins, bank + gold);
    assert!(!g.can_bank());
    assert!(g.save.ticket.is_none());
    g.age = 1.;
    g.act(Key::Pick(0));
    g.act(Key::Continue);
    assert_eq!(g.f.t.wave, 11);
    assert_eq!(g.f.t.gun, g.save.equip);
    assert_eq!(g.save.coins, bank + gold);
}
#[test]
fn monuments_and_cache_access_share_geometry() {
    for where_to in [trail::HORN, trail::GRAVES, trail::RIBS] {
        let mut f = fresh(1, 0);
        let p = START + where_to;
        let boot = p - plant::BOOTS;
        f.terrain.refresh(boot, &f.t, f.ground);
        assert_eq!(f.terrain.rider(boot), boot);
        assert!(f
            .terrain
            .trace(p + V(0., 190.), p - V(0., 280.), 2.)
            .is_some());
        trail::scavenge(&mut f, STEP);
        assert!(f.bag.opened.is_empty());
        f.hero = boot;
        trail::scavenge(&mut f, STEP);
        assert_eq!(f.bag.opened.len(), 1);
    }
}
#[test]
fn all_bosses_and_regions_repeat() {
    for i in 1..35 {
        let f = fresh(i * 5, 0);
        assert_eq!(f.boss, 7 + ((i - 1) % 3) as usize);
        assert_eq!(f.boss - 7, f.region());
        let mut f = fresh(i * 5, 0);
        f.t.hp = 1000;
        for _ in 0..3800 {
            f.update(V(0.02, 0.))
        }
        assert!(f.foes.iter().any(|e| e.k == f.boss && e.pattern > 2));
        assert_eq!(f.fired, 0);
        assert!(f.t.hp < 1000)
    }
}
#[test]
fn cards_are_unique_and_legal() {
    for n in 0..128 {
        let mut t = Save::default().fresh(n);
        for wave in 1..=600 {
            t.wave = wave;
            let hand = draft(&t);
            assert!(hand[0] != hand[1] && hand[0] != hand[2] && hand[1] != hand[2]);
            for k in hand {
                if k < 20 {
                    assert!(t.buffs[k] < CARDS[k].2)
                }
            }
            let which = hand[n as usize % 3];
            if which < 20 {
                t.pick(which)
            }
        }
    }
}
#[test]
fn synthesized_cues_are_bounded() {
    let mut m = Music::new();
    let mut s = [0; 1920];
    for k in 0..5 {
        m.cue(Cue::Shot(k));
        m.render(&mut s, 2);
        assert!(s.iter().any(|&v| v != 0));
        assert!(s.iter().all(|&v| v.abs_diff(0) < 32767))
    }
    m.render(&mut s, 0);
    assert!(s.iter().all(|&v| v == 0));
}
#[test]
fn tap_navigation_and_drag() {
    let mut g = Game::new(Save::default(), 748);
    let mut c = Canvas::new(720, 1600);
    let mut page = Page::new();
    for (x, y, scene) in [
        (196., 1384., Scene::Store),
        (521., 389., Scene::Store),
        (196., 1060., Scene::Store),
        (360., 1286., Scene::Store),
        (80., 147., Scene::Cover),
        (360., 1195., Scene::Play),
    ] {
        g.age = 2.;
        page.draw(&mut c, &mut g);
        let p = V(x, y);
        g.down(p);
        g.up(p);
        assert_eq!(g.scene, scene)
    }
    assert_eq!(g.save.coins, 5);
    g.age = 1.;
    page.draw(&mut c, &mut g);
    g.down(V(360., 1342.));
    g.drag(V(446., 1342.));
    for _ in 0..110 {
        g.update(1. / 60.)
    }
    assert_eq!(g.f.fired, 0);
    assert!(g.f.hero.0 > 619.);
    expose(&mut g.f);
    g.up(ZERO);
    for _ in 0..50 {
        g.update(1. / 60.)
    }
    assert!(g.f.fired > 0);
    g.blur();
    assert_eq!(g.scene, Scene::Pause)
}
#[test]
fn render_every_pose_and_symbol() {
    let mut c = Canvas::new(720, 1600);
    let mut p = ink::Pen::new(&mut c);
    for k in 0..10 {
        for i in 0..8 {
            let t = i as f32 * 0.125;
            cast::actor(
                &mut p.at(311., 1104., 1.3),
                &cast::Actor {
                    costume: 0,
                    boots: None,
                    style: 0,
                    kind: k,
                    hold: 1,
                    flash_age: t,
                    weapon: k % 5,
                    mods: 85,
                    angle: -1.42,
                    hit: t,
                    dead: t,
                    cycle: t * 8.,
                    atk: t,
                    run: 1.,
                    time: t,
                    reload: t,
                    recoil: t,
                    lunge: t,
                    variation: 1,
                },
            );
        }
    }
    for i in 0..23 {
        for n in 0..24 {
            props::trick(&mut p.at(111., 310., 1.), i, n as f32 * 0.1);
        }
        props::perk(&mut p.at(355., 802., 1.3), i, 0.5)
    }
    for i in 0..8 {
        props::part(&mut p.at(502., 852., 1.4), i)
    }
    for n in 0..3 {
        dirt::cast(&mut p, START, 1., n % 2, 12, 1., 1.)
    }
}
#[test]
fn simulate_stationary_campaign() {
    for id in 0..GUNS.len() {
        let mut wave = vec![];
        for seed in 1..=24 {
            let mut t = Save::default().fresh(seed);
            t.gun = id;
            for _ in 0..40 {
                let mut f = Fight::new(t);
                still(120 * 120, &mut f);
                if f.done <= 0. && f.t.hp > 0 {
                    eprintln!(
                        "blocked {} wave {} at {:?} {:?}",
                        seed,
                        f.t.wave,
                        f.hero,
                        f.foes
                            .iter()
                            .map(|e| (e.k, e.p, e.vel, e.hp, e.max, e.breed, e.lurk, e.injured))
                            .collect::<Vec<_>>()
                    );
                }
                t = f.t;
                if t.hp <= 0 {
                    break;
                }
                assert!(f.done > 0.);
                let cards = draft(&t);
                let k = if t.hp < 3 && cards.contains(&11) {
                    11
                } else {
                    *[6, 13, 9, 2, 0, 3, 14, 4, 5, 16, 1]
                        .iter()
                        .find(|i| cards.contains(i))
                        .unwrap_or(&cards[0])
                };
                t.pick(k);
                t.wave += 1
            }
            wave.push(t.wave)
        }
        wave.sort();
        println!("{} stationary loss waves {:?}", GUNS[id].name, wave);
        assert!(wave[0] > 1)
    }
}

// A simple timed strafe policy. No privileged health, speed or attack changes.
#[test]
fn trail_run() {
    for id in 0..GUNS.len() {
        let mut outcomes = vec![];
        for seed in 0..16 {
            let mut t = Save::default().fresh(631 + seed);
            t.gun = id;
            for _ in 0..31 {
                let mut f = Fight::new(t);
                let mut input = ZERO;
                for i in 0..120 * 150 {
                    if f.t.hp <= 0 || f.done > 0. {
                        break;
                    }
                    if i % 12 == 0 {
                        input = crate::rider::decide(&f);
                    }
                    f.update(input)
                }
                t = f.t;
                if t.hp <= 0 || f.done <= 0. {
                    break;
                }
                let cards = draft(&t);
                let k = if t.hp < 3 && cards.contains(&11) {
                    11
                } else {
                    *[6, 13, 9, 2, 14, 3, 4, 0, 5, 16, 12]
                        .iter()
                        .find(|i| cards.contains(i))
                        .unwrap_or(&cards[0])
                };
                t.pick(k);
                t.wave += 1
            }
            outcomes.push(t.wave)
        }
        outcomes.sort();
        println!("{} active loss waves {:?}", GUNS[id].name, outcomes);
        assert!(outcomes[14] > 5)
    }
}

#[test]
fn every_legal_attachment_set_can_complete_a_live_wave() {
    let mut combinations = 0;
    for gun in 0..GUNS.len() {
        for mask in 0..=255u16 {
            if (mask & (mask >> 1) & 85) != 0 || points(mask) > 100 {
                continue;
            }
            let mut ticket = Save::default().fresh(501 + mask as u32);
            ticket.gun = gun;
            ticket.mods = mask;
            let mut f = Fight::new(ticket);
            let mut direction = ZERO;
            for step in 0..120 * 75 {
                if step % 12 == 0 {
                    direction = crate::rider::decide(&f);
                }
                f.update(direction);
                if f.done > 0. || f.dead > 0. {
                    break;
                }
            }
            assert!(
                f.done > 0.,
                "gun={gun} mask={mask} at {:?} hp={} foes {:?}",
                f.hero,
                f.t.hp,
                f.foes
                    .iter()
                    .map(|e| (e.k, e.p, e.vel, e.hp, e.max, e.breed, e.lurk, e.injured))
                    .collect::<Vec<_>>()
            );
            combinations += 1
        }
    }
    println!("{combinations} legal builds completed Dry Creek wave one.");
    assert!(combinations > 200)
}

#[test]
fn first_boss_to_second_region_keeps_loot_at_risk() {
    let mut g = Game::new(Save::default(), 931);
    g.act(Key::Start);
    g.f = Fight::new(Ticket {
        wave: 5,
        hp: 2,
        ..g.save.fresh(6)
    });
    g.f.pending = 0;
    g.f.spawn(7);
    g.f.foes[0].hp = 0.;
    for _ in 0..180 {
        g.update(STEP)
    }
    assert_eq!(g.scene, Scene::Play);
    assert!(!g.f.falls.is_empty());
    for _ in 0..78 {
        g.update(STEP)
    }
    assert_eq!(g.scene, Scene::Choice);
    assert_eq!(g.f.t.hp, 4);
    assert_eq!(g.save.bosses, 1);
    let bank = g.save.coins;
    assert!(g.save.ticket.is_none());
    assert!(g.f.bag.coins > 0);
    g.age = 1.;
    g.act(Key::Pick(2));
    assert_eq!(g.scene, Scene::Arrival);
    assert_eq!(g.save.coins, bank);
    g.act(Key::Continue);
    assert_eq!(g.f.t.wave, 6);
    assert_eq!(g.f.region(), 1)
}

#[test]
fn moving_past_old_corner_never_auto_fires() {
    let mut f = fresh(2, 0);
    for _ in 0..240 {
        f.update(V(1., -1.))
    }
    assert_eq!(f.fired, 0);
    assert!(f.hero.0 > 720. && f.hero.1 < 420.);
    expose(&mut f);
    f.update(ZERO);
    assert_eq!(f.fired, 1)
}

#[test]
fn double_pass_letters_and_drawings_animate_without_bitmap_assets() {
    let mut g = Game::new(Save::default(), 999);
    let mut c = Canvas::new(720, 1600);
    let mut page = Page::new();
    g.t = 0.6;
    page.draw(&mut c, &mut g);
    let before = c.px.to_vec();
    g.t = 3.2;
    page.draw(&mut c, &mut g);
    for y in 180..335 {
        let a = 720 * y + 130..720 * y + 590;
        assert!(c.px[a.clone()] == before[a]);
    }
    let area = 720 * 453..720 * 975;
    let changed = before[area.clone()]
        .iter()
        .zip(&c.px[area])
        .filter(|(a, b)| a != b)
        .count();
    assert!(changed > 2200);
    let mut glyphs = Canvas::new(88, 95);
    for ch in "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789!'.,-?/%+".chars() {
        glyphs.px.fill(ink::W);
        ink::Pen::new(&mut glyphs).word(44., 49., 62., 70., &ch.to_string(), ink::K);
        assert!(
            glyphs.px.iter().any(|p| *p == ink::K),
            "missing stroke {ch}"
        );
    }
}

#[test]
fn muted_profile_and_swipe_shop_survive_relaunch() {
    let mut g = Game::new(Save::default(), 777);
    let mut page = Page::new();
    let mut c = Canvas::new(720, 1600);
    g.age = 1.;
    page.draw(&mut c, &mut g);
    let sound = V(636., 101.);
    g.down(sound);
    g.up(sound);
    assert!(!g.save.audio);
    g.save.coins = 100;
    g.act(Key::Shop);
    g.age = 1.;
    page.draw(&mut c, &mut g);
    g.down(V(470., 480.));
    g.drag(V(188., 468.));
    g.up(V(188., 468.));
    assert_eq!(g.sel, 1);
    g.act(Key::Buy);
    g.act(Key::Buy);
    assert_eq!(g.scene, Scene::Store);
    g.act(Key::Part(0));
    let s = Save::decode(&g.save.encode()).unwrap();
    assert!(!s.audio);
    assert_eq!((s.equip, s.load[1], s.load[0]), (1, 1, 0));
    assert_eq!(s.coins, 100 - GUNS[1].price - PARTS[0].2)
}

#[test]
fn fully_upgraded_rides_keep_three_spendable_choices() {
    let mut t = Save::default().fresh(11);
    t.wave = 486;
    for i in 0..20 {
        if i != 11 {
            t.buffs[i] = CARDS[i].2
        }
    }
    t.hp = t.max();
    assert_eq!(draft(&t), [20, 21, 22]);
    t.hp -= 1;
    let mut options = draft(&t);
    options.sort_unstable();
    assert_eq!(options, [11, 21, 22]);
}

#[test]
fn burst_impacts_are_readable_on_all_three_bosses() {
    for w in [5, 10, 15] {
        let mut f = fresh(w, 1);
        let mut hit = false;
        for _ in 0..350 {
            f.update(ZERO);
            let mut count = 0;
            for fx in &f.fx {
                if let Art::Impact(n, _) = fx.a {
                    count += 1;
                    hit |= n > 0;
                }
            }
            assert!(count <= 1);
            if hit {
                break;
            }
        }
        assert!(hit)
    }
}

#[test]
fn every_arrival_and_each_knockout_can_be_drawn() {
    let mut c = Canvas::new(720, 1600);
    let mut p = ink::Pen::new(&mut c);
    for n in 2..=4 {
        for t in [0., 0.66, 1.25, 2.5, 3.14, 4.1, 12.] {
            stop::scene(&mut p, t, n);
        }
    }
    let mut f = fresh(5, 0);
    for k in 1..=9 {
        f.spawn(k);
        let mut e = f.foes.pop().unwrap();
        e.p = V(90. + k as f32 * 52., 720.);
        f.falls.push(fall::Fall::start(&e, V(-1., 0.), 1.4, 1));
    }
    for i in 0..18 {
        f.dead = i as f32 / 12.;
        for z in &mut f.falls {
            z.age = f.dead
        }
        action::draw_world(&mut p, &f, true);
    }
}

#[test]
fn touch_starts_at_any_height_and_only_a_tap_on_the_hearts_pauses() {
    for x in [1., 123., 360., 718.] {
        for y in [3., 110., 745., 1553., 1599.] {
            let mut g = Game::new(Save::default(), 744);
            g.act(Key::Ride);
            assert_eq!(g.scene, Scene::Play);
            let at = V(x, y);
            let d = V(if x < 360. { 1. } else { -1. }, 0.);
            g.down(at);
            assert_eq!(g.dir, ZERO);
            g.drag(at + d * 68.);
            g.update(0.092);
            assert!(g.f.velocity.0 * d.0 > 280.);
            g.drag(at);
            g.up(at);
            assert_eq!(g.dir, ZERO);
            assert_eq!(g.scene, Scene::Play);
            g.down(V(87., 106.));
            g.up(ZERO);
            assert_eq!(g.scene, Scene::Pause);
        }
    }
}
#[test]
fn camera_crosses_many_old_screens_and_enemies_keep_up() {
    let mut f = fresh(1, 0);
    for _ in 0..1200 {
        f.update(V(-1., 0.))
    }
    assert!(f.camera.0 < -2230.);
    assert!((f.hero - f.camera).len() < 90.);
    assert_eq!(f.fired, 0);
    assert!(f.foes.iter().all(|e| e.p.on_screen(f.camera, 400.)));
    let at = f.hero;
    for _ in 0..30 {
        f.update(ZERO)
    }
    assert_eq!(f.hero, at);
    assert!(f.fired > 0);
    assert!((f.camera - f.hero).len() < 11.)
}
#[test]
fn underfoot_grain_stays_fixed_across_tile_and_origin_seams() {
    let mut c = Canvas::new(720, 1600);
    let mut atlas = land::Atlas::default();
    for k in 0..8 {
        atlas.blit(&mut c, k, 0x3456, -359, 18);
        let here = c.px.to_vec();
        atlas.blit(&mut c, k, 0x3456, -343, 7);
        for row in 0..1589 {
            assert!(
                here[720 * row + 16..720 * row + 720] == c.px[720 * (row + 11)..720 * (row + 11) + 704]
            );
        }
        atlas.blit(&mut c, k, 0x3456, -1358, 1193);
        atlas.blit(&mut c, k, 0x3456, -359, 18);
        assert!(here == c.px[..]);
    }
}
#[test]
fn first_boss_changes_light_and_keeps_the_world_position() {
    let mut g = Game::new(Save::default(), 75);
    g.act(Key::Ride);
    assert_eq!(g.f.ground, land::field(g.f.t.seed, 1));
    let mut t = g.save.fresh(375);
    t.wave = 5;
    g.f = Fight::new(t);
    g.f.hero = V(-1621., 3103.);
    g.f.done = 1.94;
    g.update(0.03);
    assert_eq!(g.scene, Scene::Choice);
    g.age = 0.9;
    g.act(Key::Pick(0));
    assert_eq!(g.scene, Scene::Arrival);
    g.act(Key::Continue);
    assert_eq!(g.scene, Scene::Play);
    assert_eq!(g.f.ground, land::field(375, 6));
    assert_eq!(g.f.hero, V(-1621., 3103.));
    assert_eq!(g.f.camera, g.f.hero)
}
#[test]
fn every_attack_and_fall_can_be_drawn() {
    let mut c = Canvas::new(720, 1600);
    let mut p = ink::Pen::new(&mut c);
    for wave in [4, 5, 10, 15] {
        let mut f = fresh(wave, 0);
        let mut saw_hit = false;
        for n in 0..3450 {
            f.update(ZERO);
            if n % 13 == 0 || f.hurt > 0.95 {
                action::draw_world(&mut p, &f, true);
                saw_hit |= f.hurt > 0.
            }
            if f.done > 0.2 || f.dead > 1.4 {
                break;
            }
        }
        assert!(saw_hit, "wave {}", wave)
    }
}

#[test]
fn night_shrinks_and_dawn_resets_without_resetting_between_waves() {
    let mut f = fresh(3, 0);
    f.t.clock = 120 * 40;
    assert_eq!(f.dark(), 1.);
    let r = f.light_radius();
    let probe = f.hero + V(0., 600.);
    assert!(f.revealed(probe));
    f.t.clock = 120 * 74;
    assert!(!f.revealed(probe));
    assert!((0.76..0.79).contains(&(f.light_radius() / r)));
    f.t.clock = DAY - 1;
    f.update(ZERO);
    assert_eq!(f.t.clock, 0);
    assert_eq!(f.dark(), 0.);
    assert!(f.revealed(probe));
    let mut g = Game::new(Save::default(), 127);
    g.act(Key::Sky(true));
    g.act(Key::Ride);
    assert_eq!(g.f.dark(), 1.);
    let mut s = g.save.clone();
    s.choosing = true;
    s.ticket = Some(g.f.t.clone());
    s.ticket.as_mut().unwrap().clock = 120 * 34;
    let encoded = s.encode();
    let mut next = Game::new(Save::decode(&encoded).unwrap(), 128);
    next.act(Key::Ride);
    next.age = 1.;
    next.act(Key::Pick(1));
    assert_eq!(next.f.t.wave, 2);
    assert_eq!(next.f.t.clock, 120 * 34);
    // A save produced before the light cycle still opens in daylight.
    let mut fields = encoded.split_whitespace().take(44).collect::<Vec<_>>();
    fields[0] = "5";
    let old = fields.join(" ");
    let v11 = old.as_str();
    assert_eq!(Save::decode(v11).unwrap().ticket.unwrap().clock, 0)
}
#[test]
fn a_hidden_foe_neither_attacks_nor_draws_fire() {
    let mut f = fresh(1, 0);
    f.t.clock = 120 * 52;
    f.pending = 0;
    f.spawn(3);
    let e = &mut f.foes[0];
    e.p = f.hero + V(0., -834.);
    e.born = 0.;
    e.wait = 0.;
    e.connected = false;
    still(3, &mut f);
    assert_eq!(f.foes[0].wind, 0.);
    assert_eq!(f.fired, 0);
    assert_eq!(f.target, None);
    f.foes[0].p = f.hero + V(220., 0.);
    f.foes[0].wind = STEP;
    still(1, &mut f);
    assert_eq!(f.fired, 1);
    assert!(f.foes[0].dash > 0.);
}
#[test]
fn night_mask_leaves_faint_silhouettes_and_moves_with_the_kid() {
    let mut f = fresh(1, 0);
    f.t.clock = 51 * 120;
    let mut atlas = land::Atlas::default();
    let mut c = Canvas::new(720, 1600);
    atlas.paint(&mut c, &f, true);
    let clean = c.px.to_vec();
    f.spawn(1);
    f.foes[0].p = f.hero + V(0., -885.);
    f.foes[0].born = 0.;
    atlas.paint(&mut c, &f, true);
    let changed =
        c.px.iter()
            .zip(&clean)
            .map(|(a, b)| (a & 255).abs_diff(b & 255))
            .collect::<Vec<_>>();
    assert!(changed.iter().filter(|v| **v > 2).count() > 120);
    assert!(*changed.iter().max().unwrap() < 44);
    let old = clean[277 * 720 + 360] & 255;
    f.hero.1 -= 203.;
    atlas.paint(&mut c, &f, true);
    assert!(
        (c.px[277 * 720 + 360] & 255) > old + 90,
        "light before {} and after {}",
        old,
        c.px[277 * 720 + 360] & 255
    );
    f.foes[0].p = f.hero + V(0., -176.);
    atlas.paint(&mut c, &f, true);
    assert!(
        c.px[384 * 720..565 * 720]
            .iter()
            .filter(|p| (**p & 255) < 80)
            .count()
            > 260
    )
}
#[test]
fn reload_only_marks_the_ground_and_fills_monotonically() {
    let mut f = fresh(1, 0);
    let mut c = Canvas::new(720, 1600);
    let mut count = |f: &Fight| {
        c.px.fill(ink::W);
        action::reload_mark(&mut ink::Pen::new(&mut c), f, true);
        assert!(c.px[..720 * 831].iter().all(|x| *x == ink::W));
        c.px.iter().filter(|x| **x & 255 < 95).count()
    };
    assert_eq!(count(&f), 0);
    f.ammo = 2;
    f.start_reload();
    let a = count(&f);
    f.reload = f.g.reload * 0.51;
    let b = count(&f);
    f.reload = f.g.reload * 0.02;
    let c = count(&f);
    assert!(a > 0 && b > a && c > b);
}
#[test]
fn all_nine_creatures_commit_to_contact() {
    for k in 1..=9 {
        let mut f = fresh(4, 0);
        f.cool = 60.;
        f.pending = 0;
        f.spawn(k);
        let e = &mut f.foes[0];
        e.p = f.hero + V(-117., 0.);
        e.born = 0.;
        e.wait = 0.;
        assert!(e.scale() > 1.34);
        let mut t = false;
        let mut dash = false;
        for _ in 0..240 {
            f.update(ZERO);
            let e = &f.foes[0];
            t |= e.wind > 0.;
            dash |= e.dash > 0.;
            assert!(f.shots.is_empty())
        }
        assert!(t && dash, "{k} did not attack");
        assert!(f.t.hp < 5, "{k} never made contact");
    }
}
#[test]
fn pen_shadows_transfer_weight_and_the_stone_has_parallax() {
    let mut c = Canvas::new(720, 1600);
    let mut f = fresh(1, 0);
    f.ground = 0;
    let draw = |c: &mut Canvas, f: &Fight| {
        c.px.fill(ink::W);
        let mut p = ink::Pen::new(c);
        let offset = dirt::offset(f, false);
        monument::draw(&mut p.at(offset.0, offset.1, ZOOM), f, false);
        c.px.to_vec()
    };
    let a = draw(&mut c, &f);
    f.camera.0 += 60.;
    let b = draw(&mut c, &f);
    let diff = a
        .chunks_exact(720)
        .zip(b.chunks_exact(720))
        .map(|(a, b)| {
            a[48..]
                .iter()
                .zip(&b[..672])
                .filter(|(a, b)| a != b)
                .count()
        })
        .sum::<usize>();
    assert!(diff > 780);
    let mut shadow = |stride, time| {
        c.px.fill(ink::W);
        dirt::shadow_pose(
            &mut ink::Pen::new(&mut c),
            V(200., 330.),
            1.6,
            0,
            15,
            stride,
            1.,
            time,
            false,
        );
        c.px[260 * 720..380 * 720].to_vec()
    };
    assert!(shadow(0., 0.) != shadow(0., 0.25));
    assert!(shadow(0., 0.) != shadow(12., 0.));
}
#[test]
fn sky_and_each_shop_drawing_are_live_touch_targets() {
    let mut g = Game::new(Save::default(), 1010);
    let mut page = Page::new();
    let mut c = Canvas::new(720, 1600);
    let mut tap = |g: &mut Game, p: V| {
        g.age = 1.;
        page.draw(&mut c, g);
        g.down(p);
        g.up(p)
    };
    tap(&mut g, V(324., 1060.));
    assert!(g.night_start);
    tap(&mut g, V(198., 1360.));
    for i in (1..GUNS.len()).chain([0]) {
        tap(&mut g, V(642., 260.));
        assert_eq!(i, g.sel)
    }
    tap(&mut g, V(78., 148.));
    tap(&mut g, V(360., 1200.));
    assert_eq!(g.f.dark(), 1.);
    assert_eq!(g.scene, Scene::Play)
}

#[test]
fn quiet_opening_gathers_into_a_pack_and_night_changes_the_cast() {
    for night in [false, true] {
        let mut f = fresh(1, 0);
        if night {
            f.t.clock = 40 * 120
        }
        f.cool = 80.;
        still(172, &mut f);
        assert_eq!(f.foes.len(), 1);
        assert_eq!(f.foes[0].k, if night { 3 } else { 1 });
        assert!(f.foes[0].hp > f.g.dmg * 2.);
        still(459, &mut f);
        assert_eq!(f.foes.len(), 6);
        assert_eq!(f.foes.iter().any(|e| e.k == 5), night)
    }
}
#[test]
fn same_hunter_moves_faster_at_night() {
    let distance = |clock| {
        let mut f = fresh(1, 0);
        f.pending = 0;
        f.t.clock = clock;
        f.spawn(1);
        let start = f.hero + V(343., 0.);
        f.foes[0].p = start;
        f.foes[0].born = 0.;
        f.cool = 99.;
        still(43, &mut f);
        (start - f.foes[0].p).len()
    };
    assert!(distance(6000) > distance(0) * 1.12)
}
#[test]
fn sixteen_second_twilight_and_graded_paper_edge() {
    let mut f = fresh(1, 0);
    let mut prev = 0.;
    for sec in 24..=40 {
        f.t.clock = sec * 120;
        let a = f.dark();
        assert!(a >= prev && a - prev < 0.095);
        prev = a;
    }
    assert_eq!(prev, 1.);
    let mut c = Canvas::new(720, 1600);
    c.px.fill(0xffb8b8b8);
    let under = c.px.to_vec();
    land::veil(&mut c, &under, &f, dirt::offset(&f, false));
    let tones = (50..750)
        .map(|y| c.px[720 * y + 360] & 255)
        .collect::<std::collections::HashSet<_>>();
    assert!(tones.len() > 80);
}
#[test]
fn every_actor_has_eight_views_at_the_same_stride() {
    let mut c = Canvas::new(352, 352);
    for kind in 0..10 {
        let mut seen = std::collections::HashSet::new();
        for j in 0..8 {
            let dir = V::dir(j as f32 * std::f32::consts::FRAC_PI_4);
            c.px.fill(ink::W);
            cast::actor(
                &mut ink::Pen::new(&mut c).pose(172., 266., dir.side() * 1.7, 1.7, 0.),
                &cast::Actor {
                    angle: dir.local_angle(),
                    kind,
                    cycle: 0.84,
                    run: 1.,
                    time: 1.2,
                    ..Default::default()
                },
            );
            let hash =
                c.px.iter()
                    .fold(0u64, |a, &b| a.wrapping_mul(31).wrapping_add(b as u64));
            assert!(seen.insert(hash), "view {j} repeated for {kind}")
        }
    }
}
#[test]
fn hits_are_selectable_without_unpausing_and_score_survives_camp() {
    let mut g = Game::new(Save::default(), 392);
    g.act(Key::Ride);
    g.f.pending = 0;
    expose(&mut g.f);
    g.f.foes[0].hp = 1.;
    let mut c = Canvas::new(720, 1600);
    let mut page = Page::new();
    g.act(Key::Pause);
    g.act(Key::Options);
    for (x, i) in [(160., 0), (360., 1), (560., 2)] {
        g.age = 2.;
        page.draw(&mut c, &mut g);
        let pos = V(x, 1202.);
        g.down(pos);
        g.up(pos);
        assert_eq!(g.f.style, i);
        assert_eq!(g.save.style, i);
        assert_eq!(g.scene, Scene::Options);
    }
    g.act(Key::Back);
    assert_eq!(g.scene, Scene::Pause);
    g.act(Key::Continue);
    for _ in 0..300 {
        g.update(STEP)
    }
    assert_eq!(g.scene, Scene::Choice);
    assert!(g.f.t.score >= 100);
    g.f.t.wave = 10;
    g.act(Key::Camp);
    let saved = Save::decode(&g.save.encode()).unwrap();
    assert_eq!(saved.style, 2);
    assert_eq!(saved.high, g.f.t.score);
    let mut resumed = Game::new(saved, 193);
    resumed.act(Key::Ride);
    assert_eq!(resumed.f.t.score, g.f.t.score);
    assert_eq!(resumed.f.style, 2);
    let old = Save::decode("4 20 1 0 0 0 0 0 0 1 1 0 0 0 0 0").unwrap();
    assert_eq!(old.style, 0);
    assert_eq!(old.high, 0)
}

fn near_flower() -> Fight {
    let mut f = fresh(1, 0);
    f.next = 100.;
    f.hero = f.patch.roots[4].at - plant::BOOTS - V(0., 80.);
    f.camera = f.hero;
    f
}
#[test]
fn roots_are_reachable_clear_of_monuments_and_stationary_across_seams() {
    for n in 0..128 {
        let mut t = Save::default().fresh(ink::noise(n));
        t.wave = n + 1;
        let mut f = Fight::new(t);
        let root = f.patch.roots[4].at;
        assert!((root - START - plant::BOOTS).len() > 350.);
        assert!(root.on_screen(START, -125.));
        assert!(f.terrain.trace(START, root - plant::BOOTS, 74.).is_none());
        assert_eq!(f.terrain.slide(root, 146.), root);
        f.hero = START + V(879., 1050.);
        f.settle_roots();
        assert_eq!(root, f.patch.roots[0].at);
        f.hero = START;
        f.settle_roots();
        assert_eq!(root, f.patch.roots[4].at);
    }
}
#[test]
fn opening_sounds_once_and_backing_away_cancels_it() {
    let mut f = near_flower();
    still(32, &mut f);
    assert!(f.patch.roots[4].warning > 0.4 && f.caught.is_none());
    for _ in 0..94 {
        f.update(V(0., -1.))
    }
    assert!(f.caught.is_none() && f.dead == 0.);
    assert_eq!(f.patch.roots[4].warning, 0.);
    assert_eq!(f.cues.iter().filter(|c| **c == Cue::Rustle).count(), 1)
}
#[test]
fn a_shield_saves_the_rider_and_the_plant_rearms_only_after_exit() {
    let mut f = near_flower();
    f.shield = 2;
    let hp = f.t.hp;
    still(300, &mut f);
    assert!(f.caught.is_none() && f.patch.roots[4].resting);
    assert_eq!((f.shield, f.t.hp), (1, hp));
    f.hero = START;
    still(4, &mut f);
    assert!(!f.patch.roots[4].resting);
    f.hero = f.patch.roots[4].at - plant::BOOTS;
    still(76, &mut f);
    assert_eq!(f.shield, 0);
    assert!(f.caught.is_none())
}
#[test]
fn a_new_wave_does_not_arm_a_bloom_under_the_rider() {
    let mut f = near_flower();
    f.settle_roots();
    still(301, &mut f);
    assert!(f.caught.is_none() && f.patch.roots[4].resting);
    f.hero = START;
    still(2, &mut f);
    assert!(!f.patch.roots[4].resting);
}
#[test]
fn full_swallow_locks_fire_and_movement_and_loses_unbanked_loot() {
    let mut g = Game::new(Save::default(), 411);
    g.act(Key::Ride);
    let v = g.f.patch.roots[4].at - plant::BOOTS - START;
    g.down(V(360., 930.));
    g.drag(V(360., 930.) + v.unit() * 149.);
    for _ in 0..340 {
        g.update(STEP);
        if g.f.caught.is_some() {
            break;
        }
    }
    assert!(g.f.caught.is_some());
    let fired = g.f.fired;
    let coins = g.save.coins;
    g.f.bag.coins += 37;
    assert_eq!(g.f.reload, 0.);
    g.f.ammo = 0;
    g.f.start_reload();
    assert_eq!(g.f.reload, 0.);
    for _ in 0..128 {
        g.update(STEP)
    }
    let before = g.f.caught.unwrap().age;
    g.blur();
    g.update(0.1);
    assert_eq!(before, g.f.caught.unwrap().age);
    g.act(Key::Continue);
    for _ in 0..160 {
        g.update(STEP)
    }
    assert_eq!(g.f.dead, 0.);
    assert!(g.f.t.hp > 0);
    for _ in 0..62 {
        g.update(STEP)
    }
    assert_eq!(g.f.fired, fired);
    assert!(g.f.dead > 0. && g.f.foes.len() < 3);
    assert_eq!(g.f.last, 10);
    assert!(g.f.caught.is_some() && g.f.falls.is_empty());
    for _ in 0..210 {
        g.update(STEP)
    }
    assert_eq!(g.scene, Scene::Over);
    assert_eq!(g.save.coins, coins);
    assert_eq!(g.cues.iter().filter(|c| **c == Cue::Death).count(), 1);
    assert!(g.save.ticket.is_none())
}
#[test]
fn only_the_coal_tooth_boils_on_a_fixed_drawing() {
    let mut c = Canvas::new(320, 320);
    let mut cel = |n| {
        c.px.fill(ink::W);
        use crate::graphite::*;
        let mut m = Model::new();
        m.rod(Z * 25., Z * 46., 23., 23., SOOT);
        let front = P(0., UP, DEPTH) * 23. + Z * 35.64;
        m.ball(front, 3., LAMP);
        m.draw(
            &mut ink::Pen::new(&mut c).at(160., 190., 1.6),
            91,
            n as f32 * 0.1,
            false,
            0.,
        );
        c.px.to_vec()
    };
    let a = cel(46);
    let b = cel(47);
    assert_eq!(a, cel(46));
    assert_eq!(a[142 * 320 + 173], b[142 * 320 + 173]);
    assert!((a[142 * 320 + 160] & 255) > 220);
    assert!((a[142 * 320 + 173] & 255) < 25);
    let changed = a.iter().zip(&b).filter(|(x, y)| x != y).count();
    assert!(changed > 210 && changed < 6500, "{changed}")
}
#[test]
fn night_and_day_show_different_kicking_poses_before_the_last_toe_disappears() {
    for night in [false, true] {
        let mut f = near_flower();
        if night {
            f.t.clock = 49 * 120;
        }
        let mut atlas = land::Atlas::default();
        let mut c = Canvas::new(720, 1600);
        let mut legs = vec![];
        for step in 0..440 {
            f.update(ZERO);
            if [209, 222, 245, 260, 389].contains(&step) {
                atlas.paint(&mut c, &f, true);
                let black: Vec<_> = (425..751)
                    .flat_map(|_| 280..440)
                    .enumerate()
                    .filter_map(|(n, x)| {
                        let pixel = c.px[(425 + n / 160) * 720 + x];
                        if pixel & 255 < 55 {
                            Some(n)
                        } else {
                            None
                        }
                    })
                    .collect();
                legs.push(black);
            }
        }
        assert!(legs[..4].iter().all(|v| v.len() > 120));
        assert!(legs[..4].windows(2).all(|a| a[0] != a[1]));
        assert_eq!(legs[4].len(), 0)
    }
}
#[test]
fn field_guide_wraps_through_the_new_broods_and_trap() {
    let mut g = Game::new(Save::default(), 33);
    g.act(Key::Journal);
    g.act(Key::Left);
    assert_eq!(g.info, 16);
    for _ in 0..4 {
        g.act(Key::Left);
    }
    assert_eq!(g.info, 12);
    g.act(Key::Left);
    g.act(Key::Left);
    assert_eq!(NAMES[g.info], "GRAVEBLOOM");
    g.act(Key::Right);
    g.act(Key::Right);
    let mut page = Page::new();
    let mut c = Canvas::new(720, 1600);
    page.draw(&mut c, &mut g);
    g.act(Key::Right);
    for _ in 0..4 {
        g.act(Key::Right);
    }
    assert_eq!(g.info, 1);
}

#[test]
fn grounded_paws_hold_the_same_point_through_a_curved_approach() {
    for k in [1, 2, 3, 4, 5, 7, 8] {
        let mut f = fresh(1, 0);
        f.spawn(k);
        let mut e = f.foes.pop().unwrap();
        e.wind = 0.;
        e.dash = 0.;
        e.recoil = 0.;
        let terrain = monument::Terrain::default();
        let mut paths = vec![];
        let n = stride::contacts(k);
        let mut lifted = [false; 8];
        for i in 0..420 {
            let yaw = i as f32 * 0.006;
            e.dir = V::dir(yaw);
            e.p = e.p + e.dir * (STEP * 106.);
            let last = e.motion;
            stride::advance(&mut e, STEP, &mut paths, &terrain);
            let mut stable = 0;
            for j in 0..n {
                let a = last.feet[j];
                let b = e.motion.feet[j];
                if last.ready && a.z == 0. && b.z == 0. {
                    assert!(
                        (a.spot - b.spot).len() < 0.001,
                        "{k} contact {j} slipped at {i}"
                    );
                    stable += 1;
                }
                if b.z > 3. {
                    lifted[j] = true
                }
                let origin = stride::foot_origin(&e);
                let local = graphite::P::ground((b.spot - origin) * (1. / e.scale()));
                assert!(local.length() < 136., "{k} out of reach at {i}");
            }
            if last.ready {
                assert!(stable >= n / 2)
            }
        }
        assert!(lifted[..n].iter().all(|v| *v));
        assert!(paths.len() > 5);
    }
}
#[test]
fn boots_place_prints_at_the_touchdown_point_and_rest_when_stopped() {
    let mut f = fresh(1, 0);
    f.pending = 1;
    f.next = 100.;
    let mut prints = 0;
    for _ in 0..85 {
        f.update(V(1., 0.));
        for x in
            f.fx.iter()
                .filter(|a| matches!(a.a, Art::Print) && a.time == 0.)
        {
            assert!(f.boots.feet.contains(&x.p));
            prints += 1
        }
    }
    assert!(prints >= 3);
    for _ in 0..66 {
        f.update(ZERO)
    }
    for v in f.boots.joints(f.hero + plant::BOOTS) {
        assert!(v.2 < 0.01 && (v.0.abs() - 20.).abs() < 0.5)
    }
}
#[test]
fn depth_buffer_resolves_front_and_back_independently_of_draw_order() {
    use graphite::*;
    let mut c = Canvas::new(120, 120);
    let view = P(0., UP, DEPTH);
    for behind in [true, false] {
        for reverse in [true, false] {
            let mut m = Model::new();
            let centre = Z * 40.;
            let light = centre + view * (if behind { -31. } else { 31. });
            if reverse {
                m.ball(light, 7., LAMP)
            }
            m.ball(centre, 16., SOOT);
            if !reverse {
                m.ball(light, 7., LAMP)
            }
            c.px.fill(ink::W);
            m.draw(
                &mut ink::Pen::new(&mut c).at(60., 94., 1.),
                0,
                0.,
                false,
                0.,
            );
            assert_eq!((c.px[60 * 120 + 60] & 255) > 180, !behind)
        }
    }
}
#[test]
fn all_nine_falls_inherit_the_live_pose_and_come_to_rest() {
    let mut signatures = std::collections::HashSet::new();
    for k in 1..=9 {
        let mut f = fresh(2, 0);
        f.spawn(k);
        let mut e = f.foes.pop().unwrap();
        e.dir = V(0.67, 0.74);
        e.born = 0.;
        e.dash = e.span() * 0.63;
        let live = rig::live(&e, 1.352);
        let d = fall::Fall::start(&e, V(0.66, -0.33), 1.352, 1);
        let start = d.sample(0.);
        assert!((start.head - live.head).length() < 0.01);
        assert!((start.hip - live.hip).length() < 0.01);
        assert!((start.chest - live.chest).length() < 0.01);
        for (a, b) in start.limbs.iter().zip(live.limbs) {
            assert!(
                (a.tip - b.tip).length() < 0.01,
                "{k} tip {:?} -> {:?}",
                b.tip,
                a.tip
            );
            assert!((a.wrist - b.wrist).length() < 0.01);
        }
        let mut prev = start;
        let mut signature = Vec::new();
        for i in 1..=190 {
            let b = d.sample(i as f32 * d.duration() / 120.);
            assert!(b.hip.2 >= 0. && b.chest.2 >= 0. && b.head.2 >= 0.);
            for l in b.limbs {
                assert!(l.tip.2 >= 0. && l.tip.length().is_finite());
            }
            assert!(
                (b.head - prev.head).length() < 14.,
                "{k} head popped on step {i}"
            );
            if i % 20 == 0 {
                signature.push((b.hip.2 as i32, b.chest.2 as i32, b.head.2 as i32))
            }
            prev = b;
        }
        assert!(signatures.insert(signature));
        let end = d.sample(d.life());
        assert!(end.head.2 <= 13. && end.chest.2 < 23. && end.eyes < 0.01);
        assert!((prev.head - end.head).length() < 0.1);
        assert!((prev.limbs[2].tip - end.limbs[2].tip).length() < 0.1);
    }
}
#[test]
fn rear_feet_stay_in_place_through_a_planted_rake() {
    for k in 1..=9 {
        let mut f = fresh(1, 0);
        f.spawn(k);
        let mut e = f.foes.pop().unwrap();
        e.dir = V(0., 1.);
        stride::advance(&mut e, STEP, &mut f.traces, &f.terrain);
        let feet = e.motion.feet;
        let n = stride::contacts(k);
        let mut max = 0f32;
        for i in 0..=96 {
            e.dash = e.span() * (1. - i as f32 / 96.);
            stride::advance(&mut e, STEP, &mut f.traces, &f.terrain);
            let pose = rig::live(&e, i as f32 / 96.);
            for j in 0..n - 2 {
                assert_eq!(feet[j].spot, e.motion.feet[j].spot);
            }
            let v = pose.limbs[n - 1].tip;
            max = max.max(v.2);
        }
        assert!(max > 48.);
    }
}
#[test]
fn silhouettes_spawn_outside_all_four_edges() {
    for n in 1..=20 {
        let mut f = fresh(n, 0);
        for k in 1..=9 {
            f.spawn(k);
            let e = f.foes.last().unwrap();
            assert!(!e.p.on_screen(f.camera, if k >= 7 { 270. } else { 210. }));
            assert!(e.active());
        }
    }
}
#[test]
fn map_and_loadout_are_live_pause_views_in_both_directions() {
    let mut g = Game::new(Save::default(), 39);
    g.act(Key::Ride);
    g.act(Key::Pause);
    let before = g.f.t.clock;
    let mut p = Page::new();
    let mut c = Canvas::new(720, 1600);
    for (x, y, scene, bag) in [
        (360., 948., Scene::Pack, 0),
        (365., 1430., Scene::Pack, 2),
        (353., 1430., Scene::Pack, 0),
        (138., 1430., Scene::Pack, 1),
        (77., 148., Scene::Pack, 0),
        (574., 1430., Scene::Pause, 0),
    ] {
        g.update(0.12);
        p.draw(&mut c, &mut g);
        let pt = V(x, y);
        g.down(pt);
        g.up(pt);
        assert_eq!((g.scene, g.bag_page), (scene, bag));
        assert_eq!(before, g.f.t.clock);
    }
}
#[test]
fn every_spider_has_front_contacts_and_an_offset_step() {
    for k in 1..=9 {
        let n = stride::contacts(k);
        assert_eq!(
            n,
            match k {
                1 | 2 | 5 => 6,
                _ => 8,
            }
        );
        let mut f = fresh(1, 0);
        f.spawn(k);
        let e = &mut f.foes[0];
        e.p = START;
        e.dir = V(1., 0.);
        let mut split = false;
        for _ in 0..120 {
            e.p.0 += 0.83;
            stride::advance(e, STEP, &mut f.traces, &f.terrain);
            let high = e.motion.feet[..n].iter().filter(|v| v.z > 0.15).count();
            assert!(high <= n / 2);
            split |= high > 0 && high < n / 2;
        }
        assert!(split, "no rolling transfer for {k}");
    }
}
#[test]
fn both_other_plants_have_working_jaws() {
    for kind in [1, 2] {
        let mut f = fresh(1, 0);
        let root = *f.patch.roots.iter().find(|r| r.kind == kind).unwrap();
        f.hero = root.at - plant::BOOTS;
        f.terrain.refresh(f.hero, &f.t, f.ground);
        f.next = 20.;
        for _ in 0..75 {
            f.update(ZERO)
        }
        assert_eq!(f.caught.unwrap().root.kind, kind);
        for _ in 0..345 {
            f.update(ZERO)
        }
        assert_eq!(f.last, 10);
        assert!(f.dead > 0.);
    }
}
#[test]
fn night_cache_tracks_ground_changes_and_preserves_the_ink() {
    let mut f = fresh(3, 0);
    f.t.clock = 49 * 120;
    let mut cache = land::Atlas::default();
    let mut c = Canvas::new(720, 1600);
    f.spawn(5);
    f.foes[0].p = f.hero + V(36., -241.);
    f.foes[0].born = 0.;
    f.foes[0].hit = 1.;
    for ground in [3, 0, 5, 2, 7, 1, 4, 6, 3] {
        f.ground = ground;
        cache.paint(&mut c, &f, true);
        let mut next = Canvas::new(720, 1600);
        land::Atlas::default().paint(&mut next, &f, true);
        assert!(
            c.px[..] == next.px[..],
            "stale wash after switching to {ground}"
        );
    }
}

#[test]
fn field_map_tracks_the_three_rewards_and_the_next_unopened_site() {
    let mut g = Game::new(Save::default(), 99);
    g.act(Key::Ride);
    g.act(Key::Pause);
    g.act(Key::Atlas);
    assert_eq!(g.bag_page, 2);
    assert_eq!(trail::closest(&g.f).0, "CACHE");
    for (i, name) in ["LONGHORN", "NINE GRAVES", "WHALE FALL"].iter().enumerate() {
        g.act(Key::Right);
        let (target, d) = trail::closest(&g.f);
        assert_eq!(*name, target);
        let goal = g.f.hero + d;
        g.f.hero = goal;
        g.f.terrain.refresh(goal, &g.f.t, g.f.ground);
        assert_eq!(g.f.terrain.rider(goal), goal);
        let prev = g.f.bag.coins;
        trail::scavenge(&mut g.f, STEP);
        assert!(g.f.bag.coins > prev, "{name}");
        match i {
            0 => assert!(g.f.bag.guns > 0),
            1 => assert!(g.f.bag.parts > 0),
            _ => assert_eq!(g.f.shield, 1),
        }
        assert!(trail::closest(&g.f).1.len() > 150.);
    }
    g.act(Key::Back);
    g.act(Key::Back);
    assert_eq!(g.scene, Scene::Pause);
}
#[test]
fn slot_taps_only_preview_and_purchases_need_a_separate_touch() {
    let mut g = Game::new(Save::default(), 119);
    let mut page = Page::new();
    let mut c = Canvas::new(720, 1600);
    g.act(Key::Shop);
    g.act(Key::Buy);
    let coins = g.save.coins;
    for i in [3, 2, 1, 0] {
        g.age = 1.;
        page.draw(&mut c, &mut g);
        let tap = [V(521., 389.), V(157., 783.), V(529., 783.), V(174., 389.)][i];
        g.down(tap);
        g.up(tap);
        assert_eq!(g.slot, i);
        assert_eq!(coins, g.save.coins);
        assert_eq!(g.save.load[0], 0);
    }
    g.age = 1.;
    page.draw(&mut c, &mut g);
    g.down(V(196., 1060.));
    g.up(V(196., 1060.));
    assert_eq!(g.save.coins, coins);
    for _ in 0..2 {
        page.draw(&mut c, &mut g);
        g.down(V(360., 1286.));
        g.up(V(360., 1286.));
    }
    assert_eq!(g.save.coins, coins - PARTS[0].2);
    assert_eq!(g.save.load[0], 0);
}
#[test]
fn all_landmarks_allow_an_approach_from_behind_cover() {
    for place in [trail::HORN, trail::GRAVES, trail::RIBS] {
        let mut f = fresh(1, 0);
        f.hero = START + place - plant::BOOTS;
        f.camera = f.hero;
        f.settle_roots();
        f.pending = 0;
        f.spawn(2);
        f.foes[0].p = f.hero - V(0., 450.);
        for _ in 0..120 * 21 {
            f.update(ZERO);
            if f.done > 0. {
                break;
            }
        }
        assert!(
            f.done > 0.,
            "foe failed to round {:?}, position {:?}",
            place,
            f.foes.first().map(|e| e.p)
        );
    }
}
#[test]
fn the_two_small_broods_have_distinct_scales_and_live_cut_windows() {
    for (kind, id) in [(1, 3), (2, 4)] {
        let mut f = fresh(1, 0);
        f.spawn(kind);
        let e = &mut f.foes[0];
        let large = e.scale();
        e.id = id;
        assert!(e.scale() < large * 0.73);
        assert_ne!(rig::brood(e.k, e.id), 0);
        let mut contacts = 0;
        for n in 1..=100 {
            let phase = n as f32 / 100.;
            e.dash = e.span() * (1. - phase);
            let tips = rig::claws(e, phase);
            for j in 0..2 {
                if rig::cutting(e, j, phase)
                    && (tips[j] - e.p).len() > rig::reach(kind, id) * e.scale() * 0.82
                {
                    contacts += 1;
                }
            }
        }
        assert!(contacts >= 10, "{kind}");
    }
}

#[test]
fn drags_pay_nothing_and_only_a_valid_owned_drop_equips() {
    let mut g = Game::new(Save::default(), 37);
    let mut page = Page::new();
    let mut c = Canvas::new(720, 1600);
    g.act(Key::Shop);
    g.age = 1.;
    page.draw(&mut c, &mut g);
    let drag = |g: &mut Game, x: f32, end: V| {
        g.down(V(x, 1056.));
        g.drag(end);
        g.up(ZERO);
    };
    drag(&mut g, 196., V(695., 755.));
    assert_eq!(g.save.load[0], 0);
    drag(&mut g, 196., V(320., 595.));
    assert_eq!(g.save.load[0], 4);
    assert_eq!(g.save.coins, 20);
    g.act(Key::Slot(0));
    page.draw(&mut c, &mut g);
    drag(&mut g, 196., V(361., 555.));
    assert_eq!(g.preview, Some(0));
    assert_eq!(g.save.coins, 20);
    assert_eq!(g.save.load[0], 4);
    g.act(Key::Right);
    assert!(g.preview.is_none());
    g.act(Key::Part(0));
    assert_eq!(g.save.coins, 20);
}

#[test]
fn each_illustration_has_four_distinct_tappable_seals() {
    let mut g = Game::new(Save::default(), 91);
    let mut page = Page::new();
    let mut c = Canvas::new(720, 1600);
    g.save.owned = (1 << GUNS.len()) - 1;
    for id in 0..GUNS.len() {
        g.save.equip = id;
        g.act(Key::Shop);
        g.age = 1.;
        page.draw(&mut c, &mut g);
        for i in 0..4 {
            let marker = g
                .buttons
                .iter()
                .rev()
                .find(|b| b.key == Key::Slot(i))
                .unwrap()
                .origin;
            for off in [ZERO, V(-28., 0.), V(28., 0.), V(0., -26.), V(0., 26.)] {
                assert_eq!(g.hit(marker + off), Some(Key::Slot(i)), "{id} {i}");
            }
            g.down(marker);
            g.up(marker);
            assert_eq!(g.slot, i);
        }
        assert_eq!(g.save.coins, 20);
        assert_eq!(g.save.load[id], 0);
    }
}
#[test]
fn an_over_budget_drop_keeps_the_previous_seal_and_shows_the_preview() {
    let mut g = Game::new(Save::default(), 91);
    let mut page = Page::new();
    let mut c = Canvas::new(720, 1600);
    g.save.parts = 255;
    g.save.load[0] = 0xa9;
    g.act(Key::Shop);
    g.act(Key::Slot(0));
    g.age = 1.;
    page.draw(&mut c, &mut g);
    g.down(V(524., 1060.));
    g.drag(V(340., 570.));
    g.up(ZERO);
    page.draw(&mut c, &mut g);
    assert_eq!(g.preview, Some(1));
    assert_eq!(g.save.load[0], 0xa9);
    assert_eq!(g.hit(V(360., 1286.)), None);
    assert_eq!(g.save.coins, 20);
}

#[test]
fn upward_stride_keeps_boot_depth_bounded_through_fast_turns() {
    let mut w = boots::Walk::default();
    let mut at = START;
    let mut contacts = 0;
    for i in 0..950 {
        let v = V(
            (i as f32 * 0.3).sin() * 0.045,
            if i % 312 < 156 { -1. } else { 1. },
        );
        at = at + v * (STEP * (230. + (i % 350) as f32));
        if w.step(at, STEP).is_some() {
            contacts += 1
        }
        for pt in w.joints(at) {
            assert!(pt.flat().1.abs() <= 12.51 && pt.0.abs() < 30. && pt.2 >= 0.);
        }
    }
    assert!(contacts > 41);
}
#[test]
fn the_two_new_starters_have_distinct_rhythms_without_shoving_the_kid() {
    let s = Save::default();
    assert_eq!(s.owned & 97, 97);
    for id in [5, 6] {
        let mut f = fresh(1, id);
        f.pending = 0;
        expose(&mut f);
        f.foes[0].hp = 800.;
        f.foes[0].max = 800.;
        f.foes[0].wait = 10.;
        still(47, &mut f);
        if id == 6 {
            assert_eq!(f.fired, 3)
        } else {
            assert!(f.fired >= 5);
        }
        assert_eq!(f.hero, START);
        let n = f.fired;
        for _ in 0..65 {
            f.update(V(0., -1.));
        }
        assert_eq!(n, f.fired);
    }
}
#[test]
fn harvest_is_once_per_body_and_bounty_doubles_after_dark() {
    for (clock, reward) in [(0, 2), (5200, 4)] {
        let mut f = fresh(1, 0);
        f.t.clock = clock;
        f.next = 100.;
        expose(&mut f);
        f.foes[0].hp = 0.;
        f.cool = 50.;
        still(1, &mut f);
        assert_eq!(f.bag.coins, reward);
        assert_eq!(f.t.xp, 5);
        f.hero = f.falls[0].at - plant::BOOTS;
        still(99, &mut f);
        assert!(f.falls[0].claimed);
        assert_eq!(f.t.xp, 12);
        let old = f.g.dmg;
        f.award(38);
        assert!(f.g.dmg > old);
        still(912, &mut f);
        assert!(f.falls.is_empty());
        assert_eq!(f.t.xp, 50);
    }
}
#[test]
fn regular_caches_yield_all_four_keepsakes_or_cash_once() {
    let mut found = 0;
    for seed in 1..=140 {
        let mut f = fresh(1, 0);
        f.t.seed = seed;
        f.hero = START + V(314., -9.) - plant::BOOTS;
        trail::scavenge(&mut f, STEP);
        let k = f.bag.reveal;
        found |= 1 << k;
        assert_eq!(f.bag.coins > 0, k == 0);
        assert_eq!(f.t.xp, 5);
        if k > 0 {
            assert_eq!(f.t.trinkets, 1 << (k - 1));
        }
        trail::scavenge(&mut f, STEP);
        assert_eq!(f.t.xp, 5);
        assert_eq!(f.bag.opened.len(), 1);
    }
    assert_eq!(found, 31);
}
#[test]
fn gold_only_deposit_works_at_every_wave_and_leaves_gear_in_bag() {
    for wave in 1..=11 {
        let mut g = Game::new(Save::default(), 22);
        g.act(Key::Ride);
        g.f.t.wave = wave;
        g.f.done = 1.;
        let bank = g.save.coins;
        g.f.bag.parts = 4;
        g.f.bag.coins = 28;
        g.goto(Scene::Choice);
        g.act(Key::Deposit);
        g.act(Key::Deposit);
        assert_eq!(g.scene, Scene::Choice);
        assert_eq!(g.save.coins, bank + 28);
        assert_eq!(g.f.bag.coins, 0);
        assert_eq!(g.f.bag.parts, 4);
    }
}
#[test]
fn each_ranch_suspends_and_restores_a_wounded_boss_then_releases_once() {
    for (i, gate) in prairie::RANCH.into_iter().enumerate() {
        let mut g = Game::new(Save::default(), 2);
        g.act(Key::Ride);
        g.f = fresh(5, 0);
        g.f.pending = 0;
        g.f.spawn(7);
        let boss = &mut g.f.foes[0];
        boss.hp = boss.max * 0.4;
        boss.injured = 1;
        boss.brood_call = 1;
        let hp = boss.hp;
        g.f.spawn(6);
        g.f.foes[1].breed = Breed::Hopper;
        g.f.hero = gate - plant::BOOTS - V(0., 186.);
        g.f.camera = g.f.hero;
        g.f.t.xp = 152;
        g.f.t.trinkets = 12;
        g.f.shield = 1;
        g.f.bag.coins = 93;
        g.f.bag.opened.insert((-2, 3, 1));
        g.update(0.03);
        assert_eq!(g.scene, Scene::Ranch);
        assert_eq!(g.ranch, i);
        let time = g.f.t.clock;
        g.update(0.1);
        assert_eq!(g.f.t.clock, time);
        let bank = g.save.coins;
        g.act(Key::Rest);
        assert_eq!(g.scene, Scene::Cover);
        let data = g.save.encode();
        assert!(Save::decode(&data).is_some());
        let mut h = Game::new(Save::decode(&data).unwrap(), 333);
        h.act(Key::Ride);
        assert_eq!(h.scene, Scene::Ranch);
        assert_eq!(h.save.coins, bank + 93);
        assert_eq!(h.f.t.xp, 152);
        assert_eq!(h.f.t.trinkets, 12);
        assert_eq!(h.f.shield, 1);
        assert!(h.f.bag.opened.contains(&(-2, 3, 1)));
        assert_eq!(h.f.foes.len(), 2);
        assert_eq!(h.f.foes[0].hp, hp);
        assert_eq!(h.f.foes[0].brood_call, 1);
        assert_eq!(h.f.foes[1].breed, Breed::Hopper);
        assert_eq!(h.f.pending, 0);
        h.act(Key::Shop);
        h.save.equip = 6;
        h.act(Key::Back);
        assert_eq!(h.scene, Scene::Ranch);
        h.act(Key::Ride);
        h.update(0.048);
        assert_eq!(h.scene, Scene::Play);
        assert_eq!(h.f.t.gun, 6);
        assert_eq!(h.f.foes.len(), 2);
        h.f.foes[0].hp *= 0.5;
        h.update(0.048);
        assert_eq!(h.f.foes.len(), 5);
    }
}
#[test]
fn three_specialists_spawn_and_only_a_close_shade_is_exposed() {
    let mut f = fresh(3, 0);
    for _ in 0..6 {
        f.spawn(0);
    }
    for k in [Breed::Matron, Breed::Weaver, Breed::Hopper] {
        assert!(f.foes.iter().any(|e| e.breed == k));
    }
    let mut f = fresh(1, 0);
    f.t.clock = 5500;
    f.next = 8.;
    f.spawn(0);
    f.spawn(0);
    let e = &f.foes[1];
    assert_eq!(e.breed, Breed::Shade);
    assert!(e.lurk > 0. && !e.active());
    f.hero = e.p - V(219., 0.);
    still(1, &mut f);
    assert_eq!(f.foes[1].lurk, 0.);
    still(80, &mut f);
    assert!(f.foes[1].active());
}

#[test]
fn map_tap_opens_a_safe_chart_and_returns_directly() {
    let mut g = Game::new(Save::default(), 6);
    g.act(Key::Ride);
    g.update(0.08);
    let at = V(622., 177.);
    g.down(at);
    g.up(at);
    assert_eq!(g.scene, Scene::Pack);
    assert_eq!(g.bag_page, 2);
    let clock = g.f.t.clock;
    g.update(0.14);
    Page::new().draw(&mut Canvas::new(720, 1600), &mut g);
    let key = V(537., 1430.);
    g.down(key);
    g.up(key);
    assert_eq!(g.scene, Scene::Play);
    assert_eq!(g.f.t.clock, clock);
}
#[test]
fn injured_leg_on_a_live_foe_and_higher_critical_exposure() {
    for critical in [true, false] {
        let mut f = fresh(1, 0);
        f.pending = 0;
        expose(&mut f);
        f.foes[0].hp = 35.;
        f.foes[0].max = 45.;
        f.foes[0].wait = 10.;
        f.fired = if critical { 5 } else { 0 };
        if critical {
            f.g.dmg = 12.5;
        }
        for _ in 0..60 {
            f.update(ZERO);
            if f.foes[0].injured > 0 {
                break;
            }
        }
        let e = &f.foes[0];
        assert_ne!(e.injured, 0);
        assert!(e.stagger > 0. && e.fury > 0.6);
        assert_eq!(e.critical, critical);
        assert_eq!(e.flare > 0.13, critical);
    }
}
#[test]
fn launched_attack_has_a_windup_and_silk_expires() {
    for (breed, k) in [(Breed::Weaver, 2), (Breed::Hopper, 6)] {
        let mut f = fresh(1, 0);
        f.pending = 0;
        f.cool = 12.;
        expose(&mut f);
        let e = &mut f.foes[0];
        e.breed = breed;
        e.k = k;
        e.wait = 0.;
        e.dir = (START - e.p).unit();
        let start = e.p;
        still(3, &mut f);
        assert!(f.foes[0].wind > 0.);
        assert!((f.foes[0].p - start).len() < 18.);
        still(105, &mut f);
        if k == 6 {
            assert!((f.foes[0].p - start).len() > 90.)
        } else {
            assert!(!f.nests.is_empty() && f.silk > 0.);
            f.foes.clear();
            f.pending = 2;
            f.next = 12.;
            still(494, &mut f);
            assert!(f.nests.is_empty() && f.silk <= 0.);
        }
    }
}

#[test]
fn cabins_have_cover_and_their_entrances_are_reachable_from_both_sides() {
    for seed in 0..24 {
        let t = Save::default().fresh(seed);
        for gate in prairie::RANCH {
            let mut field = monument::Terrain::default();
            field.refresh(gate, &t, land::field(seed, 1));
            assert!(field
                .trace(gate - V(0., 244.), gate + V(0., 93.), 0.)
                .is_some());
            let middle = gate - plant::BOOTS;
            assert_ne!(middle, field.rider(middle));
            for dy in [-192., 176.] {
                let entry = middle + V(0., dy);
                assert!(prairie::gate(entry + plant::BOOTS).is_some());
                assert_eq!(entry, field.rider(entry));
            }
        }
    }
}

#[test]
fn ash_north_up_selection_and_unpin_when_searching() {
    let mut g = Game::new(Save::default(), 99);
    g.act(Key::Start);
    g.down(V(622., 177.));
    g.up(V(622., 177.));
    g.update(0.2);
    let mut c = Canvas::new(720, 1600);
    let mut page = Page::new();
    page.draw(&mut c, &mut g);
    for k in [4, 6, 5, 3, 1, 2, 0] {
        let b = g
            .buttons
            .iter()
            .find(|b| matches!(b.key,Key::Pin(_,_,n) if n==k))
            .unwrap();
        let pos = b.origin;
        let Key::Pin(x, y, _) = b.key else {
            unreachable!()
        };
        g.down(pos);
        g.up(pos);
        let target = trail::closest(&g.f).1 + g.f.hero + plant::BOOTS;
        assert!((target - V(x as f32, y as f32)).len() < 1.);
    }
    let d = trail::closest(&g.f).1;
    g.f.hero = g.f.hero + d;
    trail::scavenge(&mut g.f, 0.);
    assert!(g.f.bag.pin.is_none());
    assert!(trail::closest(&g.f).1.len() > 85.);
}
#[test]
fn ash_grade_and_wind_on_the_same_paper() {
    let mut g = Game::new(Save::default(), 73);
    g.act(Key::Start);
    let mut c = Canvas::new(720, 1600);
    let mut page = Page::new();
    for scene in [
        Scene::Play,
        Scene::Cover,
        Scene::Store,
        Scene::Ranch,
        Scene::Options,
        Scene::Pack,
    ] {
        g.goto(scene);
        page.draw(&mut c, &mut g);
        let mut tint = 0;
        for (idx, &pixel) in c.px.iter().enumerate() {
            if scene == Scene::Options && pulse::pigment(pixel) {
                assert!((738..815).contains(&(idx / 720)), "tint at {}", idx / 720);
                tint += 1;
            } else {
                assert_eq!((pixel >> 16) & 255, (pixel >> 8) & 255);
                assert!((pixel & 255).abs_diff((pixel >> 8) & 255) <= 2);
            }
        }
        assert_eq!(tint > 0, scene == Scene::Options);
    }
    let mut render = |t: f32| {
        c.px.fill(0xffffffff);
        g.f.time = t;
        let mut q = ink::Pen::new(&mut c);
        land::wind(&mut q, &g.f);
        c.px.to_vec()
    };
    let a = render(0.);
    let b = render(0.51);
    assert!(a.iter().zip(b).filter(|(l, r)| **l != *r).count() > 1600);
}
#[test]
fn ash_two_sides_of_both_rails_and_pole_reaction() {
    let f = fresh(1, 0);
    let mut f2 = fresh(1, 0);
    for i in [0, 1] {
        let a = homestead::post(i, 0);
        assert_ne!(f.terrain.rider(a), a);
        let contact = f.terrain.trace(a - V(60., 0.), a + V(60., 0.), 1.).unwrap();
        assert!((contact - a).len() < 18.);
        f2.camera = a;
        let mut c = Canvas::new(720, 1600);
        let paint = |c: &mut Canvas, f: &Fight| {
            c.px.fill(0xffaaaaaa);
            let mut q = ink::Pen::new(c);
            homestead::pole(&mut q.at(360. - a.0, 800. - a.1, 1.), f, i, 0)
        };
        paint(&mut c, &f2);
        let old = c.px.to_vec();
        f2.fx.push(Fx {
            a: Art::Chip,
            p: contact,
            d: V(-1., 0.),
            time: 0.041,
            life: 0.29,
            salt: 3,
        });
        paint(&mut c, &f2);
        assert!(
            old[..720 * 540]
                .iter()
                .zip(&c.px)
                .filter(|(l, r)| l != r)
                .count()
                > 300
        );
        // Edge antialiasing can change by a few pixels while the base stays in place.
        let mask = |data: &[u32]| {
            data[720 * 800..]
                .iter()
                .filter(|px| **px & 255 < 128)
                .count()
        };
        assert!(mask(&old).abs_diff(mask(&c.px)) <= 4);
    }
}
#[test]
fn ash_riders_and_hunters_share_the_pasture() {
    for at in prairie::RANCH {
        let mut f = fresh(1, 0);
        f.hero = at + V(0., 319.) - plant::BOOTS;
        f.camera = f.hero;
        f.terrain.refresh(f.hero, &f.t, f.ground);
        f.hunt.build(f.hero, &f.t, f.ground, true);
        let path = at + V(0., 517.);
        assert!(prairie::gate(f.hero + plant::BOOTS).is_none());
        assert!(f.hunt.trace(path, f.hero, 28.).is_none());
        assert!(f.terrain.trace(path, f.hero, 28.).is_none());
        assert!(f.terrain.trace(f.hero, at - V(0., 222.), 1.).is_some());
        assert!(prairie::gate(at + V(0., 140.)).is_some());
    }
}
#[test]
fn ash_last_support_gives_way_without_a_lingering_body() {
    let mut f = fresh(1, 0);
    f.next = 200.;
    f.cool = 200.;
    expose(&mut f);
    let e = &mut f.foes[0];
    e.hp = e.max * 0.57;
    assert_eq!(e.wounds(), 1);
    e.hp = e.max * 0.35;
    assert_eq!(e.wounds(), 2);
    e.hp = e.max * 0.15;
    assert_eq!(e.wounds(), 3);
    assert!(e.drag_factor() < 0.26);
    e.wait = 30.;
    e.injured = 1;
    still(600, &mut f);
    assert!(f.foes.is_empty());
    assert_eq!(f.falls.len(), 1);
    assert!(f.falls[0].life() < 2.25);
    assert!(f.cues.iter().any(|c| matches!(c, Cue::Rupture(_))));
    still(273, &mut f);
    assert!(f.falls.is_empty());
}
#[test]
fn ash_flight_persists_only_to_the_first_solid() {
    let mut f = fresh(1, 0);
    f.next = 500.;
    f.cool = 500.;
    let pole = homestead::post(0, 0);
    f.camera = pole;
    let origin = pole + V(61., 0.);
    f.shots.push(Shot {
        track: Default::default(),
        p: origin,
        origin,
        v: V(-1250., 0.),
        power: 1.,
        crit: false,
        left: 1,
        bounce: 0,
        life: 2.,
        hits: vec![],
    });
    still(6, &mut f);
    let mark =
        f.fx.iter()
            .find(|v| matches!(v.a, Art::Wake(_, false)))
            .unwrap();
    assert!((mark.p - mark.d - origin).len() < 0.05);
    assert!(mark.p.0 > pole.0 && mark.p.0 < pole.0 + 19.);
    assert!(f.shots.is_empty());
    still(12, &mut f);
    assert!(f.fx.iter().all(|v| !matches!(v.a, Art::Wake(..))));
}

#[test]
fn flint_option_pairs_survive_a_cold_start() {
    let mut g = Game::new(Save::default(), 491);
    g.act(Key::Options);
    for m in 0..5 {
        for h in 0..3 {
            g.act(Key::Flame(m));
            g.act(Key::Ink(h));
            let mut next = Game::new(Save::decode(&g.save.encode()).unwrap(), 931);
            next.act(Key::Start);
            assert_eq!((next.f.muzzle, next.f.style), (m, h))
        }
    }
}
#[test]
fn flint_exposures_are_distinct_and_short() {
    let mut c = Canvas::new(240, 160);
    let mut seen = std::collections::HashSet::new();
    for m in 0..5 {
        for t in [0.013, 0.085] {
            c.px.fill(0xff303035);
            cast::flame(&mut ink::Pen::new(&mut c).at(64., 80., 1.8), m, t);
            if t < 0.02 {
                assert!(c.px[80 * 240 + 66] & 255 > 205);
                assert!(seen.insert(c.px.to_vec()));
            } else {
                assert!(c.px.iter().all(|&p| p == 0xff303035))
            }
        }
    }
}
#[test]
fn flint_responses_change_the_attacker_without_extra_damage() {
    let mut pushes = [0.; 3];
    for style in 0..3 {
        let mut f = fresh(1, 0);
        f.next = 300.;
        f.cool = 90.;
        f.style = style;
        expose(&mut f);
        let e = &mut f.foes[0];
        e.max = 500.;
        e.hp = 500.;
        e.wind = 0.45;
        e.lurk = 0.;
        let dir = (e.p - f.hero).unit();
        f.shots.push(Shot {
            track: Default::default(),
            origin: f.hero,
            p: e.p - dir * 4.,
            v: dir * 2700.,
            power: 9.,
            crit: false,
            left: 0,
            bounce: 0,
            life: 0.32,
            hits: vec![],
        });
        f.update(ZERO);
        let e = &f.foes[0];
        assert_eq!(e.hp, 491.);
        assert_eq!(e.response, style);
        assert_eq!(e.wind <= 0., style == 0);
        pushes[style as usize] = e.knock.len();
        assert_eq!(e.second > 0., style == 1);
        if style == 1 {
            still(26, &mut f);
            assert!(f.cues.iter().any(|v| matches!(v, Cue::Weight(1))));
            assert_eq!(f.foes[0].hp, 491.);
        }
    }
    assert!(pushes[0] < pushes[1] && pushes[1] < pushes[2])
}
#[test]
fn flint_large_death_has_one_delayed_ground_contact() {
    for k in [7, 8, 9] {
        let mut f = fresh(5, 0);
        f.next = 90.;
        f.cool = 90.;
        f.spawn(k);
        let e = f.foes.last_mut().unwrap();
        e.p = START + V(176., -160.);
        e.hp = 0.;
        e.born = 0.;
        f.update(ZERO);
        assert!(f.falls[0].large() && f.falls[0].contact() > 0.2);
        let mut count = 0;
        for _ in 0..180 {
            f.update(ZERO);
            for c in f.cues.drain(..) {
                if matches!(c, Cue::Groundfall) {
                    let body = &f.falls[0];
                    assert!((body.age - body.contact()).abs() <= STEP + 0.0001);
                    count += 1;
                }
            }
        }
        assert_eq!(count, 1);
    }
}
#[test]
fn flint_pasture_action_is_optional_across_every_field() {
    for (id, a) in prairie::RANCH.into_iter().enumerate() {
        for d in [V(0., 643.), V(-428., 357.), V(410., 223.), V(159., -273.)] {
            let mut g = Game::new(Save::default(), 421);
            g.act(Key::Start);
            g.f.hero = a + d - plant::BOOTS;
            assert_eq!(g.shelter(), Some(id));
            let key = V(360., 1372.);
            g.down(key);
            g.up(key);
            assert_eq!(g.scene, Scene::Ranch);
            assert_eq!(g.ranch, id);
            let clock = g.f.t.clock;
            g.update(0.2);
            assert_eq!(clock, g.f.t.clock);
            g.act(Key::Ride);
            assert_eq!(g.scene, Scene::Play);
            assert!(!g.sheltered);
        }
    }
    assert_eq!(prairie::pasture(START + plant::BOOTS), None);
}
#[test]
fn flint_town_streets_have_room_and_one_claim() {
    for (id, &(i, j, name)) in homestead::TOWNS.iter().enumerate() {
        let mut f = fresh(1, 0);
        let at = homestead::centre(id);
        f.bag.focus = id as u8 + 5;
        assert_eq!(trail::closest(&f).0, name);
        f.hero = at - plant::BOOTS;
        f.terrain.refresh(f.hero, &f.t, f.ground);
        f.hunt.build(f.hero, &f.t, f.ground, true);
        for map in [&f.terrain, &f.hunt] {
            assert!(
                map.trace(at - V(369., 0.), at + V(369., 0.), 28.).is_none(),
                "{name}"
            );
            let mut lots = 0;
            homestead::visible(at, |l| {
                assert!(
                    map.trace(l.at + V(0., 57.), l.at - V(0., 69.), 1.)
                        .is_some(),
                    "{name}"
                );
                lots += 1
            });
            assert!(lots >= 4)
        }
        trail::scavenge(&mut f, STEP);
        assert!(f.bag.opened.contains(&(i, j, 40 + id as u8)));
        let earned = f.bag.coins;
        assert!(earned > 0);
        trail::scavenge(&mut f, STEP);
        assert_eq!(earned, f.bag.coins)
    }
}

#[test]
fn flint_back_lane_reveals_ink_without_moving_the_building() {
    let at = prairie::RANCH[0];
    let mut f = fresh(1, 0);
    f.camera = at - V(0., 230.);
    f.hero = at - V(0., 213.) - plant::BOOTS;
    f.terrain.refresh(f.hero, &f.t, f.ground);
    let collision = f.terrain.trace(at + V(0., 130.), at - V(0., 222.), 1.);
    let render = |f: &Fight| {
        let mut c = Canvas::new(720, 800);
        c.px.fill(0xffadadae);
        homestead::cabin(
            &mut ink::Pen::new(&mut c).at(360. - at.0, 610. - at.1, 1.),
            f,
            0,
        );
        c.px.to_vec()
    };
    let rear = render(&f);
    f.hero = at + V(0., 269.);
    let front = render(&f);
    let tone = |a: &[u32]| {
        a[720 * 258..720 * 390]
            .iter()
            .map(|p| (p >> 8) & 255)
            .sum::<u32>()
    };
    assert!(tone(&rear) > tone(&front));
    assert_eq!(&front[720 * 551..], &rear[720 * 551..]);
    assert!(collision.is_some());
    assert_eq!(
        collision,
        f.terrain.trace(at + V(0., 130.), at - V(0., 222.), 1.)
    )
}

#[test]
fn gallows_rider_arsenal_and_muzzle_save_independently() {
    assert_eq!(GUNS.len(), 13);
    for k in 7..13 {
        let mut s = Save::default();
        s.coins = 5000;
        s.rider = (k % 4) as u8;
        s.muzzle = 5 + s.rider;
        assert!(s.buy(k));
        let t = Save::decode(&s.encode()).unwrap();
        assert_eq!((t.equip, t.rider, t.muzzle), (k, s.rider, s.muzzle));
        assert_ne!(t.owned & (1 << k), 0);
    }
}
#[test]
fn gallows_new_flash_shapes_are_visible_different_and_brief() {
    let mut c = Canvas::new(440, 300);
    let mut shapes = std::collections::HashSet::new();
    for m in 5..9 {
        c.px.fill(0xff787878);
        cast::flame(&mut ink::Pen::new(&mut c).at(76., 150., 1.9), m, 0.023);
        assert!(c.px.iter().filter(|&&v| v & 255 > 226).count() > 300);
        assert!(shapes.insert(c.px.to_vec()));
        c.px.fill(0xff787878);
        cast::flame(&mut ink::Pen::new(&mut c).at(76., 150., 1.9), m, 0.135);
        assert!(c.px.iter().all(|&v| v == 0xff787878));
    }
}
#[test]
fn gallows_small_packs_dominate_the_day_and_night() {
    for night in [0, 40] {
        let mut small = 0;
        for wave in 1..10 {
            let mut f = fresh(wave, 0);
            f.t.clock = 120 * night;
            for _ in 0..15 {
                f.spawn(0)
            }
            small += f.foes.iter().filter(|e| e.scale() < 1.3).count();
        }
        assert!(small > 90, "{small} of 135");
    }
}
#[test]
fn gallows_gang_at_farm_keeps_roles_and_damage_after_rest() {
    let mut s = Save::default();
    s.rider = 3;
    let mut g = Game::new(s, 42);
    g.act(Key::Ride);
    g.f.t.wave = 2;
    g.f.pending = 0;
    g.f.gang();
    assert_eq!(g.f.foes.len(), 3);
    assert!(g.f.foes.iter().all(|e| !e.p.on_screen(g.f.camera, 136.)));
    for i in 4..=6 {
        g.f.turned(i)
    }
    g.f.foes[1].hp = 32.;
    g.f.hero = prairie::RANCH[4] - plant::BOOTS - V(0., 186.);
    g.f.camera = g.f.hero;
    g.update(0.03);
    assert_eq!(g.scene, Scene::Ranch);
    g.act(Key::Rest);
    let mut next = Game::new(Save::decode(&g.save.encode()).unwrap(), 2);
    next.act(Key::Ride);
    assert_eq!(next.f.rider, 3);
    assert_eq!(
        next.f.foes.iter().map(|e| e.outlaw).collect::<Vec<_>>(),
        vec![1, 2, 3, 4, 5, 6]
    );
    assert_eq!(next.f.foes[1].hp, 32.);
}
#[test]
fn gallows_blood_lingers_after_the_pose_and_pickup_are_gone() {
    for man in [0, 1] {
        let mut f = fresh(2, 0);
        f.next = 200.;
        f.cool = 90.;
        expose(&mut f);
        f.foes[0].outlaw = man;
        f.foes[0].hp = 0.;
        f.update(ZERO);
        assert_eq!(f.falls.len(), 1);
        assert!(f.stains.is_empty());
        still(310, &mut f);
        assert!(f.falls.is_empty());
        assert_eq!(f.stains.len(), 1);
        still(680, &mut f);
        assert_eq!(f.stains.len(), 1);
        still(532, &mut f);
        assert!(f.stains.is_empty());
    }
}
#[test]
fn gallows_directional_camera_settles_and_motion_toggle_works() {
    let mut f = fresh(1, 0);
    f.next = 99.;
    f.cool = 999.;
    f.beat_left = 0.138;
    f.pulse = V(-10., 4.);
    let a = dirt::offset(&f, false);
    assert!((dirt::offset(&f, true) - a).0 > 8.);
    still(24, &mut f);
    assert_eq!(dirt::offset(&f, true), dirt::offset(&f, false));
}

#[test]
fn gallows_hopper_rounds_the_shale_on_the_left_approach() {
    let mut t = Save::default().fresh(6);
    t.wave = 4;
    for side in [-1., 1.] {
        let mut f = Fight::new(t.clone());
        f.pending = 0;
        f.next = 120.;
        f.spawn(6);
        let e = &mut f.foes[0];
        e.breed = Breed::Hopper;
        e.p = V(-152.71207, 974.1548);
        e.side = side;
        e.born = 0.;
        for _ in 0..900 {
            f.update(ZERO);
            if f.foes.is_empty() {
                break;
            }
        }
        assert!(f.foes.is_empty(), "unreachable from {side}");
    }
}

#[test]
fn nightfall_contact_is_ink_first_pool_later() {
    for kill in [false, true] {
        let mut f = fresh(1, 0);
        f.next = 99.;
        f.cool = 99.;
        expose(&mut f);
        f.foes[0].hp = if kill { 4. } else { 38. };
        f.foes[0].max = 38.;
        let point = f.foes[0].p;
        let dir = (point - f.hero).unit();
        f.shots.push(Shot {
            track: Default::default(),
            origin: f.hero,
            p: point - dir * 4.,
            v: dir * 1500.,
            power: 9.,
            crit: false,
            left: 0,
            bounce: 0,
            life: 0.32,
            hits: vec![],
        });
        f.update(ZERO);
        assert!(f.fx.iter().any(|z| matches!(z.a, Art::Impact(_, false))));
        assert!(f
            .fx
            .iter()
            .any(|z| matches!(z.a,Art::Spray(dead,_) if dead==kill)));
        assert!(f.pulse.len() <= 2.61);
        assert_eq!(f.falls.len(), kill as usize);
        assert!(f.stains.is_empty());
        assert!(f.frozen > 0.);
        let time = f.time;
        f.update(ZERO);
        assert_eq!(time, f.time);
        assert!(f
            .fx
            .iter()
            .any(|z| matches!(z.a, Art::Spray(..)) && z.time > 0.));
        if kill {
            still(144, &mut f);
            assert_eq!(f.stains.len(), 1);
            assert!(!f.fx.iter().any(|z| matches!(z.a, Art::Spray(..))));
        }
    }
}

#[test]
fn nightfall_towns_boss_and_dread_override_sunlight() {
    let mut f = fresh(1, 0);
    assert_eq!(f.dread(), 0.);
    let open = f.light_radius();
    for i in 3..homestead::TOWNS.len() {
        f.hero = homestead::centre(i) - plant::BOOTS;
        assert_eq!(f.dread(), 1.);
        assert!(f.light_radius() < open);
        f.hero.0 += 760.;
        assert!(f.dread() > 0. && f.dread() < 1.);
    }
    for wave in [5, 10, 15, 20] {
        assert_eq!(fresh(wave, 0).dread(), 1.)
    }
    let mut g = Game::new(Save::default(), 1234);
    g.act(Key::Dread);
    g.act(Key::Marker(3));
    let mut g = Game::new(Save::decode(&g.save.encode()).unwrap(), 32);
    g.act(Key::Ride);
    assert_eq!((g.f.marker, g.f.muzzle, g.f.dread()), (3, 9, 1.));
    g.act(Key::Sky(false));
    g.act(Key::Start);
    assert_eq!((g.f.marker, g.f.dread()), (3, 0.));
}

#[test]
fn nightfall_turned_warn_then_reach_and_can_be_dodged() {
    for role in 4..=6 {
        for dodge in [false, true] {
            let mut f = fresh(1, 0);
            f.turned(role);
            let mut e = f.foes.pop().unwrap();
            e.p = f.hero + V(75., 0.);
            e.wait = 0.;
            e.born = 0.;
            f.safe = 0.;
            let health = f.t.hp;
            f.shamble(&mut e, STEP, STEP, 1.);
            assert!(e.wind > 0.);
            assert_eq!(f.t.hp, health);
            if dodge {
                f.hero.1 += 190.;
            }
            for _ in 0..145 {
                f.shamble(&mut e, STEP, STEP, 1.)
            }
            assert_eq!(
                f.t.hp,
                if dodge { health } else { health - 1 },
                "role {role} dodge {dodge}"
            );
            if !dodge {
                assert_eq!(f.last, 16 + role as usize)
            }
        }
    }
}

#[test]
fn nightfall_crew_waits_for_a_gap_in_the_volley() {
    let mut f = fresh(2, 0);
    f.gang();
    let mut e = f.foes.pop().unwrap();
    e.p = f.hero + V(205., 0.);
    e.born = 0.;
    e.wait = 0.;
    f.foes[0].wind = 0.41;
    f.gunslinger(&mut e, STEP, STEP, 1.);
    assert_eq!(e.wind, 0.);
    f.foes[0].wind = 0.;
    f.gunslinger(&mut e, STEP, STEP, 1.);
    assert!(e.wind > 1.);
    e.stagger = 0.19;
    f.gunslinger(&mut e, STEP, STEP, 1.);
    assert_eq!(e.wind, 0.);
    assert!(f.incoming.is_empty());
}

#[test]
fn nightfall_marker_exposures_and_sound_are_distinct() {
    let mut c = Canvas::new(200, 200);
    let mut samples = std::collections::HashSet::new();
    let z = Fx {
        a: Art::Impact(1, false),
        time: 0.084,
        life: 0.25,
        p: ZERO,
        d: V(1., 0.),
        salt: 88,
    };
    for i in 0..pulse::MARKERS.len() {
        c.px.fill(0xff8e8e8e);
        pulse::contact(
            &mut ink::Pen::new(&mut c).at(100., 100., 1.4),
            &z,
            i as u8,
            false,
        );
        assert!(samples.insert(c.px.to_vec()));
    }
    let ring = |cue| {
        let mut m = Music::new();
        m.cue(cue);
        let mut buf = vec![0i16; 9600];
        m.render(&mut buf, 2);
        assert!(buf.iter().filter(|v| v.unsigned_abs() > 128).count() > 320);
        buf
    };
    assert_ne!(ring(Cue::Hit), ring(Cue::Crit))
}

#[test]
fn nightfall_flight_follows_a_bend_and_breaks_on_a_bounce() {
    let mut c = Canvas::new(280, 230);
    let mut marks = std::collections::HashSet::new();
    let mut f = fresh(1, 0);
    let mut track = pulse::Track::default();
    for j in 0..10 {
        let d = j as f32 - 6.;
        track.push(V(40. + j as f32 * 17., 60. + d * d * 2.8));
    }
    f.shots.push(Shot {
        track,
        origin: V(40., 160.),
        p: V(210., 105.),
        v: V(1150., 850.),
        power: 6.,
        crit: false,
        left: 0,
        bounce: 0,
        life: 0.38,
        hits: vec![],
    });
    for i in 0..GUNS.len() {
        f.t.gun = i;
        c.px.fill(0xff8e8e8e);
        pulse::flight(&mut ink::Pen::new(&mut c), &f);
        assert!(marks.insert(c.px.to_vec()), "flight {i}");
        assert!((52..73).any(|y| c.px[y * 280 + 139..y * 280 + 151]
            .iter()
            .any(|&v| v != 0xff8e8e8e)));
    }
    for trail in 0..5 {
        f.print.trail = trail;
        c.px.fill(0xffacacac);
        pulse::flight(&mut ink::Pen::new(&mut c), &f);
        assert!(c.px.iter().any(|&x| x == 0xffffffff));
        assert!(
            c.px.iter().all(|&x| (x & 255) >= 165),
            "dark tracer {trail}"
        );
    }
    f.shots[0].track.clear();
    f.shots[0].origin = f.shots[0].p;
    c.px.fill(0xff8e8e8e);
    pulse::flight(&mut ink::Pen::new(&mut c), &f);
    assert!(c.px.iter().all(|&v| v == 0xff8e8e8e));
}

#[test]
fn whiteout_settings_round_trip_and_live_fight() {
    for dye in 0..4 {
        for trail in 0..5 {
            for hold in 0..3 {
                let mut s = Save::default();
                s.print = Print { dye, trail, hold };
                s.muzzle = 11;
                assert_eq!(Save::decode(&s.encode()), Some(s.clone()));
                let mut g = Game::new(s.clone(), 317);
                g.act(Key::Start);
                assert_eq!(g.f.print, s.print);
                assert_eq!(g.f.muzzle, 11);
            }
        }
    }
}
#[test]
fn whiteout_pigment_and_connected_sheets() {
    let mut c = Canvas::new(512, 512);
    let bg = 0xffbababa;
    let mut cells = std::collections::HashSet::new();
    for dye in 0..4 {
        for kill in [false, true] {
            c.px.fill(bg);
            let z = Fx {
                a: Art::Spray(kill, true),
                time: 0.093,
                life: 0.8,
                salt: 123,
                p: ZERO,
                d: V(1., 0.),
            };
            pulse::spray(
                &mut ink::Pen::new(&mut c).at(200., 256., 1.),
                &z,
                kill,
                true,
                dye,
            );
            let n = c.px.iter().filter(|&&x| x != bg).count();
            assert!(n > if kill { 2400 } else { 500 }, "coverage {n}");
            assert_eq!(c.px.iter().any(|&x| pulse::pigment(x)), dye != 0);
            assert!(cells.insert(c.px.to_vec()));
        }
    }
}
#[test]
fn whiteout_hold_extends_only_the_light() {
    let render = |k, hold, age| {
        let mut c = Canvas::new(368, 300);
        c.px.fill(0xff777777);
        cast::firing(
            &mut ink::Pen::new(&mut c).at(54., 156., 1.),
            0,
            0.,
            0,
            0.,
            k,
            hold,
            age,
        );
        c.px.to_vec()
    };
    let still = render(0, 0, 1.);
    for k in 0..12 {
        for (h, d) in [(0, 0.093), (1, 0.155), (2, 0.236)] {
            assert!(render(k, h, d * 0.69) != still, "flash {k} hold {h}");
            assert!(render(k, h, d + 0.005) == still);
        }
    }
}
#[test]
fn whiteout_turned_role_and_stagger_cels() {
    let mut f = fresh(3, 0);
    let mut cells = std::collections::HashSet::new();
    for role in 4..=6 {
        f.turned(role);
        let mut e = f.foes.pop().unwrap();
        e.p = V(160., 166.);
        e.dir = V(1., 0.);
        for hit in [0., 0.5, 0.86] {
            e.hit = hit;
            let mut c = Canvas::new(320, 320);
            revenant::draw(&mut ink::Pen::new(&mut c), &e, 1.05);
            assert!(cells.insert(c.px.to_vec()));
        }
    }
}

#[test]
fn sound_in_play_is_on_by_default_and_remembers_taps() {
    let mut g = Game::new(Save::default(), 748);
    g.scene = Scene::Play;
    assert!(g.save.audio);
    let speaker = V(66., if cfg!(target_os = "macos") { 185. } else { 231. });
    g.down(speaker);
    g.up(speaker);
    assert!(!g.save.audio && g.dirty && g.scene == Scene::Play);
    g.down(speaker);
    g.up(speaker);
    assert!(g.save.audio && g.scene == Scene::Play);
}
