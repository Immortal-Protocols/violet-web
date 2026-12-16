//! The four magic seals. All locations live in the illustration's space.
//! Dragged marks preview there. Spending always takes a separate press.
use crate::{
    book::*,
    dusk::{stroke, BONE, EMBER, FOG, PITCH},
    game::Key as B,
    graphite::smooth,
    ink::*,
    range::V,
    ui::Ui,
};
const LABELS: [V; 4] = [V(521., 389.), V(157., 783.), V(529., 783.), V(174., 389.)];
const SILVER: u32 = 0xffc4c3b6;
const GRAY: u32 = 0xff555653;
const IRON: u32 = 0xff28292a;
pub fn accepts(p: V, i: usize) -> bool {
    ((p.0 - 360.) / 291.).powi(2) + ((p.1 - 574.) / 161.).powi(2) < 1.12 || (p - LABELS[i]).len() < 69.
}
fn spots(id: usize) -> [V; 4] {
    match id {
        7..=12 => [V(80., -49.), V(-167., 52.), V(4., 33.), V(-83., -19.)],
        0 => [V(94., -45.), V(-179., 103.), V(68., 43.), V(-71., -17.)],
        1 => [V(136., -32.), V(-212., 61.), V(49., 26.), V(-48., -3.)],
        2 => [V(75., -58.), V(-128., 81.), V(6., 75.), V(-108., -54.)],
        3 => [V(28., -65.), V(-224., 49.), V(66., 19.), V(-81., -1.)],
        5 => [V(123., -38.), V(-173., 68.), V(6., 69.), V(-90., -14.)],
        6 => [V(110., -43.), V(-153., 84.), V(33., 32.), V(-68., -21.)],
        _ => [V(79., -44.), V(-157., 75.), V(39., 39.), V(-96., -31.)],
    }
}
fn emblem(q: &mut Pen, i: usize, c: u32) {
    // Raised intaglio on the dark bench and on the illustrated piece.
    match i {
        0 | 1 => {
            q.path("-35 0 Q 0 -40 35 -1 Q -1 35 -35 0 Z", PITCH, 2.5, c);
            q.oval(0., -1., 14., 15., c, 1., c);
            if i == 0 {
                q.dot(0., -1., 8., PITCH);
                q.dot(3., -4., 2.5, c);
            } else {
                q.solid("0 -17 6 0 0 13 -6 0 Z", PITCH);
                q.stroke("-9 -20 -14 -33 M 0 -21 0 -37 M 10 -20 15 -34", 1.9, c);
            }
            for j in 0..6 {
                let x = j as f32 * 8. - 20.;
                let y = 18. - 0.017 * x * x;
                stroke(q, (x, y), (x * 1.41, y + 10.), 2.1, 0., c);
            }
        }
        2 => {
            q.path(
                "-14 -26 Q 13 -44 20 -19 C 23 -4 15 23 -15 38 C -6 12 -18 2 -14 -26 Z",
                c,
                2.4,
                PITCH,
            );
            q.solid("-11 -13 Q -12 10 -10 25 5 16 10 -16 Z", GRAY);
            q.stroke(
                "-17 -24 21 -14 M -19 -18 20 -9 M -16 -13 17 -5 M 0 3 -7 20",
                3.,
                PITCH,
            );
            q.stroke("-14 -15 18 -7 M -18 -22 22 -12", 1.4, c);
            q.ring(0., -31., 6., 2., c)
        }
        3 => {
            q.star(0., 0., 36., 10, 0.54, 0., c, 0.);
            q.dot(0., 0., 15., IRON);
            q.ring(0., 0., 10., 1.6, c);
            q.dot(0., 0., 4., c);
        }
        4 => {
            q.path(
                "-26 -20 -17 -28 18 -28 26 -18 28 20 Q 11 36 -25 24 Z",
                IRON,
                2.4,
                c,
            );
            q.path("-29 -19 29 -19 22 2 1 11 -22 4 Z", PITCH, 2.1, c);
            q.dot(0., 0., 4., c);
            q.stroke(
                "-19 11 -18 20 -7 22 M 13 22 21 19 22 8 M -24 -13 22 -14",
                1.4,
                c,
            );
        }
        5 => {
            q.ring(0., 1., 27., 2.4, c);
            q.ring(0., 1., 23., 0.96, c);
            q.stroke("-9 -32 8 -32 M 0 -14 0 2 12 7", 3., c);
            q.dot(0., 1., 3.6, c);
            for i in 0..12 {
                let mut m = q.pose(0., 1., 1., 1., i as f32 * 0.5236);
                m.l(0., 17., 0., 21., 2.1, c);
            }
        }
        6 => {
            q.solid(
                "-24 -4 Q -21 -41 5 -31 Q 29 -26 26 1 13 9 8 26 -4 19 -20 34 -14 12 Z",
                c,
            );
            q.solid(
                "-17 -10 -4 -5 -9 4 -17 1 Z M 17 -11 5 -6 7 2 15 0 Z M 0 0 -4 10 3 10 Z",
                PITCH,
            );
            for i in 0..4 {
                let x = -10. + 6. * i as f32;
                q.l(x, 13., x - 4., 26., 2.5, PITCH)
            }
        }
        _ => {
            for j in 0..6 {
                let mut m = q.pose(0., 0., 1., 1., 1.0472 * j as f32);
                stroke(&mut m, (0., 0.), (0., -37.), 5., 0., c);
                m.stroke("-9 -23 0 -16 9 -23 M -6 -28 0 -21 5 -27", 1.8, c);
            }
            q.dot(0., 0., 5., PITCH);
            q.ring(0., 0., 8., 1., c);
        }
    }
}
fn relic(p: &mut Pen, id: usize) {
    // A larger pen drawing specifically for the workbench.
    if id >= 7 {
        crate::cast::charm(
            &mut p.at(-87., 6., if id == 9 { 7.5 } else { 9. }),
            id,
            0.,
            true,
        );
        return;
    }
    if id == 0 {
        p.path("-242 105 Q -226 71 -212 35 Q -209 13 -187 -13 -209 -38 -205 -55 -177 -45 -156 -21 -130 -24 -129 -55 5 -54 23 -43 209 -44 216 -58 231 -59 235 -43 247 -41 247 -2 235 0 226 17 33 18 11 35 -123 35 Q -150 44 -153 95 -159 124 -230 120 Z",PITCH,3.,SILVER);
        p.path(
            "-234 102 Q -201 20 -174 16 -129 24 -139 39 Q -165 68 -164 112 -220 112 Z",
            IRON,
            2.,
            SILVER,
        );
        for i in 0..10 {
            let x = -200. + 4.8 * i as f32;
            p.quad((x + 11., 25.), (x - 13., 77.), (x - 17., 98.), 0.61, SILVER);
        }
        p.stroke("-217 104 -169 106 M -229 111 -160 117 M -192 -41 -170 -20 M -156 -10 -66 -12 M 15 -38 235 -37 M 38 -29 213 -28 M 229 -38 228 0 M 234 -37 233 1 M 25 -4 220 -5 M 73 12 222 12 M 82 6 211 6",1.7,SILVER);
        p.solid("-130 -46 -1 -48 12 -41 3 16 -18 27 -121 22 Z", IRON);
        p.stroke(
            "-119 23 -121 -44 -5 -45 3 12 -8 21 -118 22 M -110 -34 -10 -34 M -108 15 0 15",
            2.,
            BONE,
        );
        for j in 0..3 {
            let x = -100. + 34. * j as f32;
            let mut q = p.at(x, 1., 1.);
            q.path("-9 -27 9 -26 9 4 Q 1 13 -10 4 Z", PITCH, 1.6, SILVER);
            q.l(-5., -23., -6., 4., 1.4, GRAY);
        }
        p.stroke("-121 27 Q -103 83 -40 63 Q -19 57 -27 23 M -125 33 Q -110 81 -52 67 M -94 27 Q -96 48 -74 53",5.,PITCH);
        p.stroke(
            "-118 33 Q -100 78 -43 61 M -184 1 Q -152 -3 -130 22",
            1.4,
            BONE,
        );
        for &(x, y) in &[(-184., 66.), (-161., -1.), (21., -12.), (44., 7.)] {
            p.dot(x, y, 6., PITCH);
            p.ring(x, y, 4., 1.6, SILVER);
            p.l(x - 3., y + 2., x + 2., y - 2., 1., BONE);
        }
        // The little saddle ring keeps the lower seal tied to the silhouette.
        p.stroke("44 10 Q 47 44 68 43 Q 90 44 93 13", 6., PITCH);
        p.stroke("42 11 Q 45 47 69 46 Q 90 46 95 13", 1.65, SILVER);
    } else if id == 1 {
        // Salt Lick. A dust-caked whale jaw with the tide scratched in it.
        p.path("-249 92 -242 29 -172 8 -105 -33 -92 -47 11 -48 26 -35 205 -35 221 -50 246 -47 251 11 205 16 120 13 87 28 -97 22 -151 54 -233 99 Z",PITCH,3.,SILVER);
        p.path(
            "-239 87 -234 38 -158 11 -114 -18 -99 19 -162 49 Z",
            IRON,
            1.7,
            SILVER,
        );
        p.stroke("-227 42 Q -210 48 -157 23 M -232 72 Q -161 27 -136 26 M -108 -29 -90 17 M -84 18 -92 -39 6 -38 20 16 M 6 -43 26 12 M 27 -24 241 -24 M 30 -18 241 -17 M 36 2 226 1 M 217 -40 222 9 M 229 -40 232 6",2.,SILVER);
        for j in 0..7 {
            let x = j as f32 * 10. - 77.;
            p.quad((x, -28.), (x + 18., -16.), (x + 9., 10.), 1.8, GRAY);
        }
        p.stroke(
            "-87 22 Q -69 58 -17 47 Q 0 42 -5 20 M -65 22 Q -63 34 -49 36",
            5.,
            PITCH,
        );
        p.stroke("-83 22 Q -70 55 -18 45 M 11 16 87 21 106 13", 1.6, SILVER);
    } else if id == 2 {
        // A pair of long glass wings fans behind a black sun.
        p.path("-226 -41 -193 -67 -111 -50 -48 -28 153 -34 208 -18 212 11 119 23 31 18 25 72 -9 81 -38 27 -97 19 -118 98 -171 89 -150 18 -205 18 Z",IRON,2.8,SILVER);
        p.stroke("-162 78 -125 85 -108 21 M -28 33 19 29 M -21 47 19 41 M -16 57 20 51 M 90 -23 200 -12 M 90 -6 200 0 M 87 12 192 8 M 165 -24 166 11",2.,SILVER);
        for d in [-1., 1.] {
            let mut w = p.pose(-31., -20., d, 1., -0.03 * d);
            w.path(
                "0 -5 Q 95 -142 190 -73 178 -47 Q 103 -34 40 -13 Z",
                PITCH,
                2.5,
                SILVER,
            );
            w.stroke("27 -22 Q 95 -80 172 -73 M 53 -30 162 -56 M 91 -45 134 -83 M 121 -48 149 -70 M 145 -51 164 -69",1.6,SILVER);
        }
        p.dot(-49., -6., 52., PITCH);
        p.ring(-49., -6., 50., 2.4, SILVER);
        p.ring(-49., -6., 41., 1.2, GRAY);
        for j in 0..13 {
            let d = V::dir(j as f32 * 0.483);
            p.l(
                -49. + d.0 * 20.,
                -6. + d.1 * 20.,
                -49. + d.0 * 37.,
                -6. + d.1 * 37.,
                2.,
                SILVER,
            );
        }
        p.dot(-49., -6., 11., SILVER);
    } else if id == 3 {
        // A chapel spire with a tiny stained-glass window.
        p.path("-258 76 -247 5 -221 -2 -121 -19 -111 -40 26 -36 63 -18 239 -20 246 -29 257 -28 259 8 104 9 80 23 -100 25 -134 19 -199 55 Z",PITCH,2.6,SILVER);
        p.path(
            "-245 59 -238 12 -124 -10 -131 12 -204 43 Z",
            IRON,
            1.5,
            SILVER,
        );
        p.stroke("-237 47 Q -211 26 -137 8 M -235 32 -160 3 M -115 -6 -98 18 72 16 84 9 M -100 -28 19 -26 39 -11 -71 -11 M 68 -11 247 -13 M 104 1 252 1 M 191 -13 191 3 M 203 -14 203 3",1.9,SILVER);
        p.path("-66 -31 -63 -83 -32 -80 -22 -72 36 -72 51 -83 77 -81 78 -49 38 -54 25 -34 16 -36 16 -57 -30 -55 -39 -33 Z",IRON,2.,SILVER);
        p.stroke(
            "-47 -78 -45 -46 M 49 -75 50 -59 M 59 -80 60 -55 M 67 -81 68 -54 M -26 -67 28 -67",
            1.7,
            SILVER,
        );
        p.stroke("-77 24 Q -52 86 -13 23 M -54 24 Q -53 36 -43 38", 6., PITCH);
        p.stroke("-74 25 Q -52 78 -15 23", 1.55, SILVER);
    } else if id == 5 {
        p.path("-252 72 -246 -23 -152 -12 -120 -44 19 -52 146 -42 158 -28 244 -26 247 2 169 6 134 18 46 16 -62 20 -124 18 -155 83 -201 79 -183 18 Z",PITCH,3.,SILVER);
        p.path(
            "-100 -45 -46 -87 32 -86 65 -49 39 -47 22 -69 -39 -69 -65 -46 Z",
            IRON,
            2.,
            BONE,
        );
        p.stroke("-240 56 -239 -14 -138 -3 M -109 -37 15 -43 20 -7 -117 -1 M 64 -28 140 -26 M 162 -19 238 -17 M 158 -13 241 -10 M 158 -5 242 -4 M -168 26 -185 66 M -223 18 -219 36",1.9,SILVER);
        for j in 0..7 {
            let x = 66. + 11. * j as f32;
            p.l(x, -16., x - 2., 4., 4., SILVER);
        }
        p.dot(6., 28., 60., PITCH);
        for r in [58., 53., 31., 13.] {
            p.ring(6., 28., r, 2., SILVER);
        }
        for i in 0..27 {
            let d = V::dir(i as f32 * 0.23271);
            p.l(
                6. + d.0 * 33.,
                28. + d.1 * 33.,
                6. + d.0 * 49.,
                28. + d.1 * 49.,
                1.,
                SILVER,
            );
        }
        p.star(6., 28., 24., 6, 0.38, 0., SILVER, 0.);
    } else if id == 6 {
        p.path("-198 97 -186 24 -158 -8 -201 -53 -119 -25 -105 -51 59 -52 131 -79 213 -74 240 -43 235 1 146 2 88 30 -13 39 -111 19 -128 97 Z",PITCH,2.7,SILVER);
        p.path("-182 85 -166 31 -126 14 -144 82 Z", IRON, 1.4, BONE);
        p.stroke("-118 -39 Q 13 -138 146 -65 M -104 -41 Q 21 -117 122 -65 M -99 -34 51 -35 M -101 12 12 24 M 104 3 212 -7 M 128 -54 213 -63 229 -43 135 -34 M 131 -26 228 -37 224 -14 143 -9 Z",2.,SILVER);
        for i in 0..3 {
            let x = -22. + 43. * i as f32;
            p.ring(x, -9., 18., 2., BONE);
            p.star(x, -9., 13., 4, 0.46, 0., SILVER, 0.)
        }
        p.stroke("-98 18 Q -89 86 -14 34 M -72 21 Q -74 41 -55 44", 4., PITCH);
    } else {
        // Moon Milk. A crescent cradling an eclipse.
        p.path("-204 103 Q -179 44 -189 -18 Q -186 -93 -43 -83 Q 25 -91 77 -48 159 -60 211 -31 246 -27 227 -12 146 -14 94 1 Q 170 23 237 10 Q 184 62 68 32 -32 63 -116 15 -143 94 Z",PITCH,2.6,SILVER);
        p.stroke("-182 86 Q -146 37 -162 -5 Q -176 -36 -124 -56 M -166 83 Q -135 34 -149 7 M 104 -42 Q 161 -52 204 -28 M 106 14 Q 146 29 205 22 M -114 8 Q -61 43 7 36",2.4,SILVER);
        for j in 0..11 {
            let mut w = p.pose(-26., -22., 1., 1., j as f32 * 0.571);
            w.path("35 9 Q 58 28 79 16 Q 48 24 41 -4 Z", IRON, 1.4, SILVER);
        }
        p.dot(-26., -22., 42., PITCH);
        p.ring(-26., -22., 40., 1.9, SILVER);
        p.solid("-57 -37 Q -32 -8 5 -36 Q -17 13 -57 -37 Z", SILVER);
        p.dot(157., 0., 13., PITCH);
        p.ring(157., 0., 11., 1.5, SILVER);
    }
    // Cross-grain and chipped highlights, clipped to the illustrated silhouette.
    for j in 0..1850 {
        let x = rnd(j * 19) * 509. - 256.;
        let y = rnd(j * 43) * 264. - 137.;
        let (u, v) = p.pt(x, y);
        let k = v.round() as usize * 720 + u.round() as usize;
        if k >= p.c.px.len() {
            continue;
        }
        let col = p.c.px[k];
        if [PITCH, IRON, GRAY, SILVER, 0xff87837c, 0xff171819].contains(&col) {
            let c = if j % 7 == 0 {
                0xff9f9988
            } else if col == SILVER || col == 0xff87837c {
                GRAY
            } else {
                0xff414141
            };
            stroke(
                p,
                (x, y),
                (x + 2. + rnd(j) * 6., y - 5. - rnd(839 * j) * 6.),
                1. + rnd(523 * j) * 0.63,
                0.1,
                c,
            )
        }
    }
}
fn seal(p: &mut Pen, i: usize, s: f32) {
    let mut q = p.at(0., 0., s);
    q.dot(0., 0., 29., PITCH);
    q.ring(0., 0., 28., 1.8, EMBER);
    emblem(&mut q.at(0., 0., 0.66), i, EMBER)
}

pub fn show(ui: &mut Ui, p: &mut Pen) {
    ui.round(p, B::Back, 77., 141., -1.);
    p.word(360., 139., 31., 313., "ARMORY", FOG);
    let coin = &mut p.at(564., 138., 1.);
    coin.ring(0., 0., 15., 1.9, EMBER);
    coin.star(0., 0., 10., 5, 0.52, 0.2, EMBER, 0.);
    p.left(592., 139., 25., 95., &ui.g.save.coins.to_string(), BONE);
    let id = ui.g.sel;
    let item = GUNS[id];
    let equipped = id == ui.g.save.equip;
    let load = ui.g.save.load[id];
    let slot = ui.g.slot;
    let clock = if ui.g.save.motion { ui.g.t } else { 0. };
    let flip = if ui.g.save.motion {
        ui.g.flip.powi(2) * ui.g.flip.signum()
    } else {
        0.
    };
    let drag = ui.g.drag_part.filter(|(_, a, b)| (*a - *b).len() > 16.);
    let chosen = drag
        .map(|(i, _, _)| i)
        .or(ui.g.preview)
        .or_else(|| (2 * slot..2 * slot + 2).find(|i| load & (1 << i) != 0));
    let demo = match chosen {
        Some(i) if load & (1 << i) == 0 => switch(load, i),
        _ => load,
    };
    ui.round(p, B::Left, 79., 260., -1.);
    ui.round(p, B::Right, 641., 260., 1.);
    p.text(
        360. + flip * 35.,
        257.,
        50.,
        420.,
        item.name,
        BONE,
        0.,
        1.65,
    );
    for i in 0..GUNS.len() {
        let x = 240. + 20. * i as f32;
        if i == id {
            p.star(x, 320., 6., 4, 0.45, 0., EMBER, 0.)
        } else {
            p.dot(x, 320., 2.5, 0xff7d7c72)
        }
    }
    let mut q = p.pose(360. + flip * 93., 565., 1., 1., -0.145 + 0.04 * flip);
    relic(&mut q, id);
    let at = spots(id).map(|v| {
        let (x, y) = q.pt(v.0, v.1);
        V(x, y)
    });
    if equipped {
        for i in 0..4 {
            let loc = LABELS[i];
            let target = at[i];
            let on = i == slot;
            let color = if on { EMBER } else { BONE };
            let item = (2 * i..2 * i + 2).find(|j| demo & (1 << j) != 0);
            let sg = (target.1 - loc.1).signum();
            let sc = ui.zone(B::Slot(i), loc.0, loc.1, 219., 120.);
            let hitw = if i == 3 { 79. } else { 98. };
            ui.g.buttons.push(crate::game::Button {
                origin: target,
                size: V(hitw, 91.),
                key: B::Slot(i),
            });
            let mid = V(loc.0 + (target.0 - loc.0) * 0.34, loc.1 + sg * 55.);
            let dir = (target - mid).unit();
            let v = target - dir * (if item.is_some() { 23. } else { 11. });
            p.l(loc.0, loc.1 + sg * 22., mid.0, mid.1, 1.6, color);
            p.l(mid.0, mid.1, v.0, v.1, 1.6, color);
            if on && drag.is_some() {
                p.ring(
                    target.0,
                    target.1,
                    32. + 5. * (clock * 7.).sin(),
                    1.75,
                    EMBER,
                );
            }
            if let Some(bit) = item {
                if i == 1 {
                    p.l(
                        target.0 - 8.,
                        target.1 - 30.,
                        target.0,
                        target.1,
                        2.6,
                        EMBER,
                    );
                }
                if let Some((n, source, t)) = ui.g.snap.filter(|x| x.0 == bit) {
                    let f = smooth(0., 0.21, t);
                    let mut v = source + (target - source) * f;
                    v.1 -= (f * 3.14159).sin() * 112.;
                    let amt = (1. - smooth(0.21, 0.32, t)) * smooth(0.17, 0.21, t);
                    seal(&mut p.at(v.0, v.1, 1.), n, 1.2 - 0.4 * f + amt * 0.19);
                    if amt > 0.1 {
                        for a in 0..7 {
                            let d = V::dir(a as f32 * 0.8976);
                            let u = target + d * 30.;
                            let v = u + d * (amt * 18.);
                            stroke(p, (u.0, u.1), (v.0, v.1), 2.5, 0., BONE);
                        }
                    }
                } else {
                    seal(&mut p.at(target.0, target.1, 1.), bit, 0.80);
                }
            } else {
                p.dot(target.0, target.1, 12., PITCH);
                p.ring(
                    target.0,
                    target.1,
                    if on { 14. + (clock * 3.).sin() } else { 11. },
                    1.7,
                    color,
                );
                p.l(target.0 - 5., target.1, target.0 + 5., target.1, 2., color);
                p.l(target.0, target.1 - 5., target.0, target.1 + 5., 2., color);
            }
            p.word(
                loc.0,
                loc.1,
                if on { 32. * sc } else { 27. * sc },
                170.,
                SLOTS[i],
                color,
            );
            if on {
                stroke(
                    p,
                    (loc.0 - 62., loc.1 + 26.),
                    (loc.0 + 62., loc.1 + 22.),
                    3.8,
                    0.73,
                    BONE,
                );
            }
        }
        let total = points(demo);
        let col = if total > 100 { 0xfff6836f } else { FOG };
        p.word(
            360.,
            888.,
            23.,
            446.,
            &format!("{}   /   100 POINTS", total),
            col,
        );
        for j in 0..20 {
            let x = 213. + 15. * j as f32;
            let c = if j * 5 >= total {
                0xff424546
            } else if total > 100 {
                col
            } else if j * 5 >= points(load) {
                EMBER
            } else {
                BONE
            };
            p.l(x, 925., x + 3., 915., 4.6, c);
        }
        for j in 0..2 {
            let i = slot * 2 + j;
            let v = &PARTS[i];
            let x = if j == 0 { 196. } else { 524. };
            let sc = ui.zone(B::Try(i), x, 1065., 306., 242.);
            let fitted = load & (1 << i) != 0;
            let own = ui.g.save.parts & (1 << i) != 0;
            let active = chosen == Some(i);
            let c = if active { EMBER } else { BONE };
            if active {
                stroke(p, (x - 87., 959.), (x + 102., 959.), 2., 0., c);
                p.stroke(if j==0 {"54 1006 54 961 104 958 M 285 956 335 961 334 1002 M 51 1160 55 1210 113 1212 M 274 1214 337 1210 337 1159"}else{"382 1006 383 961 433 958 M 613 956 663 961 662 1002 M 379 1160 383 1210 441 1212 M 602 1214 665 1210 665 1159"},2.2,BONE);
            }
            if drag.map(|v| v.0) != Some(i) {
                emblem(&mut p.at(x, 1014., sc * 1.04), i, c);
            }
            p.word(x, 1083., 30., 270., v.0, c);
            p.word(x, 1133., 22., 291., v.1, BONE);
            let cost = if fitted {
                "FITTED".to_string()
            } else if own {
                "OWNED".to_string()
            } else {
                format!("{} GOLD", v.2)
            };
            p.word(
                x,
                1177.,
                21.,
                264.,
                &format!("{cost}   /   {} PT", v.3),
                FOG,
            );
        }
        if let Some(i) = chosen {
            let v = &PARTS[i];
            let fitted = load & (1 << i) != 0;
            let own = ui.g.save.parts & (1 << i) != 0;
            let allowed = total <= 100 && (own || ui.g.save.coins >= v.2);
            let label = if total > 100 {
                "OVER POINT LIMIT".to_string()
            } else if fitted {
                "REMOVE".to_string()
            } else if own {
                "FIT".to_string()
            } else if !allowed {
                format!("NEED {} MORE GOLD", v.2 - ui.g.save.coins)
            } else {
                format!("BUY AND FIT   /   {} GOLD", v.2)
            };
            let sc = if allowed {
                ui.zone(B::Part(i), 360., 1286., 566., 128.)
            } else {
                1.
            };
            action(p, 1286., &label, allowed, sc);
        } else {
            p.word(360., 1284., 25., 573., "TAP A PART TO PREVIEW IT", FOG);
        }
    } else {
        p.word(360., 816., 26., 473., item.class, EMBER);
        p.word(360., 911., 27., 605., item.flavor, BONE);
        let mut t = ui.g.save.fresh(1);
        t.gun = id;
        t.mods = load;
        let g = t.stat();
        for (j, (name, v)) in [
            (
                "DAMAGE",
                if g.pellets > 1 {
                    format!("{} X {}", g.dmg, g.pellets)
                } else {
                    format!("{:.0}", g.dmg)
                },
            ),
            ("SHOTS", g.cap.to_string()),
            ("RELOAD", format!("{:.2} S", g.reload)),
        ]
        .iter()
        .enumerate()
        {
            let x = 167. + 193. * j as f32;
            p.word(x, 1046., 35., 169., v, BONE);
            p.word(x, 1107., 22., 164., name, FOG);
        }
        let own = ui.g.save.owned & (1 << id) != 0;
        let allowed = own || ui.g.save.coins >= item.price;
        let label = if own || item.price == 0 {
            "EQUIP".into()
        } else if !allowed {
            format!("NEED {} MORE GOLD", item.price - ui.g.save.coins)
        } else {
            format!("BUY AND EQUIP   /   {} GOLD", item.price)
        };
        let sc = if allowed {
            ui.zone(B::Buy, 360., 1286., 586., 139.)
        } else {
            1.
        };
        action(p, 1286., &label, allowed, sc);
    }
    let sc = ui.zone(B::Back, 360., 1422., 439., 119.);
    p.word(360., 1422., 28. * sc, 354., "DONE", FOG);
    if let Some((i, _, pos)) = drag {
        let mut q = p.at(pos.0, pos.1 - 41., 1.48);
        q.dot(0., 0., 39., PITCH);
        emblem(&mut q, i, EMBER);
    }
}
fn action(p: &mut Pen, y: f32, s: &str, active: bool, sc: f32) {
    if active {
        let mut q = p.at(360., y, sc);
        crate::ui::swipe(&mut q, (191. + s.len() as f32 * 22.).min(570.), 93.);
        q.text(0., 0., 38., 462., s, PITCH, 0., 1.77);
    } else {
        p.word(360., y, 28., 502., s, FOG)
    }
}
