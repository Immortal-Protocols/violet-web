//! Original indexed pixel figures. Coordinates are in dots at twice panel pitch.
//! # is outline, + is a metal glint, o the house colour, x its inverse, : half tone.
use crate::ink::*;
use crate::stage::Spot;
use violet::Rect;
#[derive(Clone, Copy, Default)]
pub struct Pose {
    pub step: f32,
    pub walk: f32,
    pub ready: f32,
    pub swing: f32,
    pub guard: f32,
    pub hit: f32,
    pub down: f32,
    pub fade: f32,
    pub lift: f32,
    pub colour: bool,
    pub view: i8, // 1 faces us, -1 faces the far rank, 0 is a profile
}
const W0: i32 = 168;
const X: i32 = 80;
const Y: i32 = 88;
pub fn scratch() -> Page {
    Page::new(W0, 116)
}
struct Sprite<'a> {
    p: &'a mut Page,
    body: u8,
    trim: u8,
}
impl Sprite<'_> {
    fn set(&mut self, x: i32, y: i32, rows: &[&str]) {
        for (j, row) in rows.iter().enumerate() {
            for (i, a) in row.bytes().enumerate() {
                let c = match a {
                    b'#' => B,
                    b'+' => P,
                    b'o' => self.body,
                    b'x' => self.trim,
                    b':' => {
                        if (i + j) % 2 == 0 {
                            B
                        } else {
                            P
                        }
                    }
                    b'=' => {
                        if (i + 2 * j) % 4 == 0 {
                            self.trim
                        } else {
                            self.body
                        }
                    }
                    _ => continue,
                };
                self.p.dot(X + x + i as i32, Y + y + j as i32, c);
            }
        }
    }
    fn line(&mut self, a: (i32, i32), b: (i32, i32), w: i32, c: u8) {
        self.p.line(X + a.0, Y + a.1, X + b.0, Y + b.1, w, c)
    }
    fn boots(&mut self, q: Pose, knight: bool) {
        let n = (q.step * 4.).round() as i32;
        let long = if knight { 4 } else { 0 };
        for s in [-1, 1] {
            let i = (n + if s == 1 { 4 } else { 0 }).rem_euclid(8) as usize;
            let dx = ([0., 3., 5., 3., 0., -3., -5., -3.][i] * q.walk) as i32;
            let up = ([3., 2., 0., 0., 0., 0., 0., 2.][i] * q.walk) as i32;
            let x = s * (4 + (q.swing * 3.) as i32) + dx;
            let y = -up;
            let knee = (x + up / 2, y - 6 - long / 2);
            self.line((s * 4, -12 - long), knee, 6, B);
            self.line((s * 4, -12 - long), knee, 4, self.body);
            self.line((s * 4 - 1, -12 - long), (knee.0 - 1, knee.1), 1, self.trim);
            self.line(knee, (x, y - 2), 5, B);
            self.line(knee, (x, y - 2), 3, self.body);
            self.line((x - 1, knee.1), (x - 1, y - 2), 1, P);
            self.set(
                knee.0 - 3,
                knee.1 - 2,
                &[".#####.", "#++oo:#", "#ooox:#", ".#:::##", "..###"],
            );
            self.set(
                x - 3,
                y - 3,
                if q.view == 0 {
                    &[".####..", "#oo++#.", "#oooo##", "########"]
                } else {
                    &[".####.", "#oooo#", "#++o:#", "######"]
                },
            );
        }
    }
    fn soldier(&mut self, q: Pose, h: i32, knight: bool) {
        let back = q.view < 0;
        let side = q.view == 0;
        self.boots(q, knight);
        let y = h - if knight { 35 } else { 28 };
        if knight {
            for j in 0..6 {
                self.line((-8, y + 11 + j), (9, y + 11 + j), 1, self.body)
            }
            self.set(
                -10,
                y + 13,
                &[
                    ".##################.",
                    "#=ooo#ooo#ooo#ooo==#",
                    "#=oo#oooo#oooo#oo==#",
                    "#=oo#ooo#x#ooo#oo==#",
                    "####o###ooo###o####",
                    "....#...###...#",
                ],
            );
        }
        self.set(
            -11,
            y,
            &[
                "...######...######...",
                ".##++oooo###ooooo+##.",
                "#+oo#xxoooooooxx#oo+#",
                "#+o=#ooxxxxxxxoo#=oo#",
                "#::##ooooooooooo##::#",
                ".##o#ooooooooooo#o##.",
                ".#+o#=ooooooooo=#o+#.",
                ".#x##=ooooooooo=##x#.",
                ".#o##ooooooooooo##o#.",
                "#oo#xxooooooooxxx#oo#",
                "#::#++###+++###++#::#",
                ".###xx###+++###xx###.",
                "...#==ooooooooo==#...",
                "...#o==ooooooo==o#...",
                "...##o=========o##...",
                ".....###########.....",
            ],
        );
        if back {
            self.set(
                -5,
                y + 4,
                &[
                    "xooooooooox",
                    "oxoooooooxo",
                    "ooxoooooxoo",
                    "oooxoooxooo",
                    "ooooxoxoooo",
                    "oooooxooooo",
                ],
            )
        } else {
            self.set(
                -3,
                y + 4,
                &["..xxx..", "..xox..", "xxxoxxx", ".xooox.", "..xxx..", "...x..."],
            )
        }
        if knight {
            self.set(
                -7,
                y - 16,
                &[
                    ".......###",
                    ".....##+++##",
                    "....#+ooooo:#",
                    "...#+ooooooo:#",
                    "..#+ooooooooo:#",
                    ".#+ooo=======o:#",
                    ".#oo##ooooooo###",
                    ".###++#######++#",
                    ".#+o+++++++++o:#",
                    ".#oo+++++++++o:#",
                    "..#oooooooooo:#",
                    "..#oooooooooo:#",
                    "..#=ooooooooo=#",
                    "..#:=ooooooo=:#",
                    "...##:=====:##",
                    ".....#######",
                ],
            );
            if !back {
                self.set(
                    -4,
                    y - 9,
                    &[
                        "###########",
                        "#+#######++",
                        "oooxxxooo#o",
                        "xoxoxoxoxo#",
                        "xoxoxoxoxo#",
                        "xoxoxoxoxo#",
                        "ooxoxoxoxo#",
                    ],
                )
            }
            self.set(
                -13,
                y - 21,
                &[
                    "..######",
                    "##+oo:oo###",
                    "#oo:#ooo=o:##",
                    "#o:#.##oo=:oo#",
                    "###....##oo::#",
                    ".........#o:#",
                    "..........##",
                ],
            );
        } else {
            self.set(
                -7,
                y - 12,
                &[
                    "......###",
                    "....##+oo##",
                    "...#+oooooo#",
                    "..#+oooooooo#",
                    ".#+ooooooooo:#",
                    "##oooooooooo:##",
                    "#++oooooooooo:#",
                    ".#############.",
                    "..#=oooooooo#",
                    "..#=ooooooo:#",
                    "...#=======#",
                    "....#######",
                ],
            );
            if !back {
                self.set(
                    -4,
                    y - 5,
                    if side {
                        &["#########", "=oooo####", "=oooo+#+#", "oo==o+#+#", "oo==####"]
                    } else {
                        &["#########", "+#######+", "+#++#++#+", "o#++#++#o", "o#######o"]
                    },
                )
            }
            self.set(-2, y - 16, &[".###.", "#+oo#", "#oo:#", ".#:#.", "..#.."]);
        }
        // Three-quarter turn. A projecting visor and a bent forward arm read
        // separately from the breastplate even at one-bit depth.
        if side {
            let z = if knight { y - 11 } else { y - 9 };
            self.set(
                -2,
                z,
                &[
                    "ooooo#####..",
                    "oooo#++++##.",
                    "o===#######.",
                    "oooo#++#+++#",
                    "ooo##+#+#++#",
                    "=oo##+#+#++#",
                    "#==o#+#++##.",
                    "####o####...",
                ],
            );
            if knight {
                let wave = (q.walk * (q.step * std::f32::consts::PI).sin() * 2. - q.ready * 3.) as i32;
                for j in 0..10 {
                    let by = y - 20 + j * wave / 7 + j * j / 14;
                    self.line((-11 - j, by), (-11 - j, by + 3), 1, B);
                    self.line((-11 - j, by + 1), (-11 - j, by + 2), 1, self.body);
                }
            }
        }
        let hand = (
            10 + (q.swing * 9. - q.guard * 3.) as i32,
            y + 9 - (q.ready * 7. + q.swing * 4.) as i32,
        );
        if side {
            self.line((6, y + 5), hand, 6, B);
            self.line((6, y + 5), hand, 4, self.body);
            self.line((6, y + 3), (hand.0, hand.1 - 2), 1, self.trim);
        }
        let angle = 0.04 + 1.46 * q.swing - 0.8 * q.ready - 0.3 * q.guard;
        let (sin, cos) = angle.sin_cos();
        let axis = |l: i32, n: i32| {
            (
                hand.0 + (l as f32 * sin + n as f32 * cos).round() as i32,
                hand.1 + (-l as f32 * cos + n as f32 * sin).round() as i32,
            )
        };
        let end = if knight { 29 } else { 28 };
        let base = if knight { -5 } else { -18 };
        self.line(axis(base, 0), axis(end, 0), 3, B);
        self.line(axis(base + 1, 0), axis(end, 0), 1, P);
        if knight {
            self.line(axis(5, -6), axis(5, 6), 3, B);
            self.line(axis(5, -5), axis(5, 5), 1, P);
            self.line(axis(7, 1), axis(27, 1), 3, B);
            self.line(axis(7, 1), axis(27, 1), 1, P)
        } else {
            self.line(axis(end, -2), axis(end, 2), 1, B);
            self.line(axis(end, -2), axis(end + 6, 0), 1, B);
            self.line(axis(end + 6, 0), axis(end, 2), 1, B);
            self.line(axis(end + 1, 0), axis(end + 3, 0), 1, P)
        }
        self.set(
            hand.0 - 2,
            hand.1 - 2,
            &[".####", "#++o:#", "#ooox#", "#++o:#", ".####"],
        );
        if knight {
            self.set(
                -15 + (q.guard * 5.) as i32,
                y + 2 - (q.guard * 4.) as i32,
                &[
                    "...#########",
                    "###++ooooo++###",
                    "#+ooooooooooo+#",
                    "#oooxoooooxooo#",
                    "#ooxoxoxoxoxoo#",
                    "#ooxxxoxoxxxoo#",
                    ".#ooooxxxoooo#",
                    ".#oooxxxxxooo#",
                    ".#oooooxooooo#",
                    "..#oooxxxooo#",
                    "..#ooxoxoxoo#",
                    "...#oooxooo#",
                    "....#ooooo#",
                    ".....#o=o#",
                    "......#:#",
                    ".......#",
                ],
            );
        }
    }
    fn court(&mut self, k: u8, q: Pose, h: i32) {
        let y = h - 39;
        let back = q.view < 0;
        let king = k == b'k';
        let bishop = k == b'b';
        let wave = [0, 1, 2, 1, 0, -1, -2, -1][((q.step * 4.) as usize) % 8];
        // Folds broaden toward the hem, lit from the left.
        for j in 0i32..40 {
            let w = if king {
                12 + j / 7
            } else if bishop {
                9 + j / 14
            } else {
                7 + (j - 13).abs() / 4
            };
            let d = if j > 22 { wave * (j - 22) / 13 } else { 0 };
            for x in -w..=w {
                let a = x.abs();
                let z = if a == w || j == 39 {
                    B
                } else if a == w - 1 {
                    P
                } else if king && (a > w - 5 || j > 35) {
                    if (x + j * 3).rem_euclid(7) == 0 {
                        B
                    } else {
                        P
                    }
                } else if (a * 16 / w == 8 || a * 16 / w == 9) && j > 14 {
                    self.trim
                } else if a > w - 5 && (x + j) % 2 == 0 {
                    self.trim
                } else {
                    self.body
                };
                self.p.dot(X + x + d, Y + y + j, z);
            }
        }
        self.set(
            -13,
            y,
            &[
                "....#################....",
                "..##++oo#ooooooo#oo++##..",
                ".#o=oooox#ooooo#xoooo=o#.",
                "#+ooooooxx#ooo#xxooooooo#",
                "#ooo=ooooxx#o#xxooooo=oo#",
                "#oo:#oooooxx#xxooooo#:oo#",
                "####oooooooxxxooooooo####",
                ".#=#ooooooooxooooooo#==#.",
                ".#o#oooooooooooooooo#oo#.",
                ".#:#oooooooooooooooo#::#.",
                ".###oooooooooooooooo####.",
            ],
        );
        if !back {
            self.set(
                -6,
                y + 8,
                &[
                    "xooooo+ooooox",
                    "oxooo+++oooxo",
                    "ooxooo+oooxoo",
                    "oooxoooooxooo",
                    "ooooxoooxoooo",
                    "oooooxxxooooo",
                    "oooooo+oooooo",
                ],
            );
            if king {
                self.set(
                    -7,
                    y + 10,
                    &[
                        "#++##.....##++#",
                        "#++oo#####oo++#",
                        ".#ooo#+++#ooo#.",
                        "..###+++++###..",
                        ".....##+##.....",
                    ],
                )
            }
            if bishop {
                self.set(
                    -4,
                    y + 16,
                    &[
                        "xoooxooox",
                        "xoooxooox",
                        "xoxxxxxox",
                        "xoooxooox",
                        "xoooxooox",
                        "xoooxooox",
                    ],
                )
            }
        }
        if !king && !bishop {
            self.set(
                -8,
                y + 14,
                &[".xxxxxxxxxxxxxx.", "xooooooxxoooooox", ".xxxxxxooxxxxxx."],
            );
            for j in 0..5 {
                self.set(-7 + j * 3, y + 34, &[".x.", "xox", ".x."])
            }
        }
        self.set(
            -8,
            y - 12,
            &[
                "....#########...",
                "..##ooooooooo##.",
                ".#oooo++++++ooo#",
                "#oooo++++++++oo#",
                "#ooo++++++++++o#",
                "#ooo++++++++++o#",
                "#ooo++++++++++o#",
                "#ooo++++++++++o#",
                "#o:o++++++++++o#",
                "#ooo+++++++++oo#",
                "#=ooo+++++++oo=#",
                ".#oo########oo#.",
                "..###+ooooo###..",
            ],
        );
        if back {
            self.set(
                -6,
                y - 10,
                &[
                    "=ooooooooooo=",
                    "ooo=ooooo=ooo",
                    "ooo=ooooo=ooo",
                    "ooo=ooooo=ooo",
                    "ooo=ooooo=ooo",
                    "ooo=ooooo=ooo",
                    "=oo=ooooo=oo=",
                    "=oo=ooooo=oo=",
                    "==ooooooo===o",
                    "oo==========o",
                    "ooooooo=ooooo",
                ],
            );
        } else {
            self.set(
                if q.view == 0 { -2 } else { -4 },
                y - 8,
                &[
                    "##+++++##",
                    "++#+++#++",
                    "++++#++++",
                    "+++##++++",
                    "+++++++++",
                    "+++###+++",
                ],
            );
            if king || bishop {
                self.set(
                    -5,
                    y - 4,
                    &[
                        "#++#####++#",
                        "#:#++#++#:#",
                        "#:+#####++#",
                        ".#+:+:+:+#.",
                        ".#:++:+:+#.",
                        "..#:+:+:#..",
                        "...#:+:#...",
                        "....###....",
                    ],
                )
            }
        }
        if bishop {
            self.set(
                -8,
                y - 23,
                &[
                    "........#",
                    ".......#+#",
                    "......#ooo#",
                    ".....#ooxoo#",
                    "....#oooxooo#",
                    "...#ooxxxxxoo#",
                    "..#oooooxooooo#",
                    ".#ooooooxoooooo#",
                    "#oooooooxooooooo#",
                    "#==ooooooooooo==#",
                    "#oo===========oo#",
                    ".#ooooooooooooo#.",
                    ".###############.",
                ],
            );
        } else if king {
            self.set(
                -10,
                y - 25,
                &[
                    "..........#",
                    ".........#+#",
                    "........##+##",
                    ".........#+#",
                    "......####+####",
                    "...###ooo#o#ooo###",
                    "..#+ooooo#o#ooooo+#",
                    ".#++ooooo#o#ooooo++#",
                    "#++oooooo#o#oooooo++#",
                    "#+ooooooo#o#ooooooo+#",
                    ".#+oo====#o#====oo+#.",
                    "..#oooooo#o#oooooo#..",
                    "..#################..",
                    "...#+o+o++#++o+o+#...",
                    "...###############...",
                ],
            );
        } else {
            self.set(
                -10,
                y - 21,
                &[
                    "..........#..",
                    "....#....#+#....#",
                    "#..#+#...###...#+#..#",
                    "+#..##...#o#...##..#+",
                    "##..#o#.#ooo#.#o#..##",
                    ".#oo#oo#ooxo#ooo#oo#.",
                    "..#ooooooxxxoooooo#..",
                    "..#oxoooxoxoxoooxo#..",
                    "...###############...",
                    "...#+o+o++#++o+o+#...",
                    "....#############....",
                ],
            );
        }
        if q.view == 0 {
            let d = (q.swing * 8. + q.guard * 3.) as i32;
            self.set(
                4,
                y - 9,
                &["++####", "+++++#", "++##+#", "+++#++#", "++++###", "+++++#", "++###"],
            );
            self.line((-8, y + 7), (-6, y + 15), 7, B);
            self.line((-8, y + 7), (-6, y + 15), 5, self.body);
            self.line((-6, y + 15), (7 + d, y + 13 - d), 6, B);
            self.line((-6, y + 15), (7 + d, y + 13 - d), 4, self.body);
            self.set(5 + d, y + 11 - d, &[".####.", "#++++#", "#+:+:#", ".####."]);
        }
        let hand = (
            14 + (q.swing * 10.) as i32,
            y + 15 - (q.ready * 10. + q.swing * 6.) as i32,
        );
        self.line((10, y + 6), hand, 5, B);
        self.line((10, y + 6), hand, 3, self.body);
        let end = (
            hand.0 + (q.swing * 20. - q.ready * 7.) as i32,
            hand.1 - 23 + (q.swing * 16.) as i32,
        );
        self.line((hand.0, hand.1 + if bishop { 21 } else { 6 }), end, 3, B);
        self.line(hand, end, 1, P);
        if bishop {
            self.set(
                end.0 - 2,
                end.1 - 8,
                &[
                    "..#####.", ".#+++++#", "#+####+#", "#+#..#+#", "#+#.#++#", "#+#..##.", "#+#.....",
                    ".##.....", "..#.....",
                ],
            )
        } else if king {
            self.set(
                end.0 - 4,
                end.1 - 6,
                &[
                    "....#....",
                    "#..#+#..#",
                    "##.#o#.##",
                    "#o#ooo#o#",
                    ".#o=o=o#.",
                    "..#####..",
                ],
            )
        } else {
            self.set(
                end.0 - 3,
                end.1 - 6,
                &[
                    "...#...", ".#####.", "#+o=o+#", "#o=oo=#", "#oo=o=#", ".#oo:#.", "..###..",
                ],
            )
        }
        self.set(hand.0 - 2, hand.1 - 1, &[".###.", "#+++#", "#+:+#", ".###."]);
    }
    fn keep(&mut self, q: Pose, h: i32) {
        let y = h - 43;
        // The portcullis lifts and the masonry unfolds into two gauntlets.
        if q.view == 0 {
            let reach = q.ready + q.swing + q.guard + q.walk * 0.5;
            if reach > 0.05 {
                for s in [-1, 1] {
                    let n = if s == 1 { (q.swing * 23.) as i32 } else { 0 };
                    let end = (
                        s * (11 + (reach * 9.) as i32 + n),
                        y + 25 - (q.ready * 18. + q.swing * 7.) as i32,
                    );
                    self.line((s * 9, y + 15), end, 9, B);
                    self.line((s * 9, y + 15), end, 6, self.body);
                    self.line((s * 9, y + 12), (end.0, end.1 - 3), 1, self.trim);
                    self.set(
                        end.0 - 5,
                        end.1 - 6,
                        &[
                            ".########.",
                            "#ooo#oo#o#",
                            "#o=o#oo#o#",
                            "#oooxoooo#",
                            "#o======o#",
                            "##oooooo##",
                            ".########.",
                        ],
                    );
                }
            }
        }
        for j in 0i32..42 {
            let w = if j < 9 {
                14
            } else if j > 33 {
                11 + (j - 33) / 2
            } else {
                11
            };
            for i in -w..=w {
                let c = if i.abs() == w || j == 41 {
                    B
                } else if i == -w + 1 {
                    P
                } else if j % 5 == 2 || (i + j / 5 * 4) % 9 == 0 {
                    self.trim
                } else if i > 5 && (i + j) % 2 == 0 {
                    self.trim
                } else {
                    self.body
                };
                self.p.dot(X + i, Y + y + j, c);
            }
        }
        for x in [-15, -7, 1, 9] {
            self.set(x, y - 4, &["#######", "#+oooo#", "#+oooo#", "#ooooo#", "#ooooo#"])
        }
        self.set(
            -15,
            y + 5,
            &[
                "###############################",
                "#++ooo=ooo=ooo=ooo=ooo=ooo====#",
                ".#############################.",
                ".#oo##oooo##ooooooo##oooo##oo#.",
                "..###o####oo#######oo####o###..",
            ],
        );
        self.set(
            -7,
            y + 13,
            &[
                "#o##ooo#ooo##o#",
                "#o##oo#+#oo##o#",
                "#o##o#+++#o##o#",
                "#ooo#+#o#+#ooo#",
                ".###o#ooo#o###.",
                "...##ooooo##...",
                ".....#####.....",
            ],
        );
        self.set(
            -6,
            y + 23,
            &[
                "....#####...",
                "..##:+++:#..",
                ".#:#######:#",
                "#:#++#+#++#:#",
                "#+#++#+#++#+#",
            ],
        );
        for j in 0..13 {
            let z = y + 28 + j;
            self.line((-5, z), (5, z), 1, B);
            if j < 12 - (q.ready * 12.) as i32 {
                for x in [-3, 0, 3] {
                    self.line((x, z), (x, z), 1, P)
                }
            }
        }
    }
}
pub fn draw(p: &mut Page, tmp: &mut Page, c: u8, f: Spot, dir: i32, q: Pose) -> Rect {
    let k = c.to_ascii_lowercase();
    let (body, trim) = if c.is_ascii_uppercase() { (P, B) } else { (B, P) };
    tmp.data.fill(0);
    let h = (q.walk * (q.step * std::f32::consts::PI).sin().abs() * 2. - q.hit * 3. - q.guard * 2.).round() as i32;
    let mut sprite = Sprite { p: tmp, body, trim };
    match k {
        b'p' | b'n' => sprite.soldier(q, -h, k == b'n'),
        b'r' => sprite.keep(q, -h),
        _ => sprite.court(k, q, -h),
    }
    let (x, y) = (f.x / 2 * 2, (f.y - q.lift as i32) / 2 * 2);
    let scale = (f.w as f32 / 110.).clamp(0.2, 1.0);
    let sx = if q.view == 0 {
        dir
    } else if c.is_ascii_uppercase() {
        1
    } else {
        -1
    };
    let (sin, cos) = (-q.down * 1.53).sin_cos();
    let lean = q.swing * 0.11 - q.ready * 0.08 - q.hit * 0.16;
    let r = if k == b'p' { 24 } else { 33 };
    if q.fade < 0.88 {
        if q.colour {
            p.ellipse(x + 6, f.y, r, 5, 2)
        } else {
            p.ellipse(x, f.y, r, 4, P);
            p.ellipse(x, f.y, r - 2, 3, B);
        }
    }
    // Sample at integer dot centres. Even when tumbling, a dot covers exactly 2 x 2 pixels.
    let fade = (q.fade * 16.) as i32;
    let (l, u, lo, hi) = if q.down > 0. {
        (-79, 55, -81, 24)
    } else {
        (-54, 72, -83, 6)
    };
    for j in lo..=hi {
        let v = y + j * 2;
        if v < 58 || v >= H - 1 {
            continue;
        }
        for i in l..=u {
            let t = x + i * 2 * sx;
            if t < 0 || t >= W - 1 || fade > 0 && (i * 7 + j * 11 + (i ^ j) * 3).rem_euclid(17) < fade {
                continue;
            }
            let a = (cos * i as f32 + sin * j as f32) / scale;
            let b = (-sin * i as f32 + cos * j as f32) / scale;
            let xx = X + (a + b * lean).round() as i32;
            let yy = Y + b.round() as i32;
            if xx <= 0 || xx >= W0 - 1 || yy <= 0 || yy >= tmp.h - 1 {
                continue;
            }
            let k = (yy * W0 + xx) as usize;
            let n = tmp.data[k];
            let col = if n != 0 {
                n
            } else if tmp.data[k - 1] | tmp.data[k + 1] | tmp.data[k - W0 as usize] | tmp.data[k + W0 as usize]
                != 0
            {
                P
            } else {
                continue;
            };
            let col = if q.colour {
                if n == 0 {
                    continue;
                }
                let px = xx - X;
                let py = yy - Y + h;
                let own = if c.is_ascii_uppercase() { 12 } else { 16 };
                let cloth = |n: u8| {
                    if n == body {
                        own + if px < -4 {
                            3
                        } else if px < 4 {
                            2
                        } else {
                            1
                        }
                    } else {
                        own
                    }
                };
                let steel = |px: i32| match (px + 11).rem_euclid(8) {
                    0 | 1 => 27,
                    2..=4 => 26,
                    5 | 6 => 25,
                    _ => 24,
                };
                let shade = if px < -2 {
                    23
                } else if px < 6 {
                    22
                } else {
                    21
                };
                let outline = n == B
                    && (tmp.data[k - 1] == 0
                        || tmp.data[k + 1] == 0
                        || tmp.data[k - W0 as usize] == 0
                        || tmp.data[k + W0 as usize] == 0);
                if outline {
                    2
                } else if c.to_ascii_lowercase() == b'r' {
                    if py > -15 && px.abs() < 6 {
                        if n == B {
                            2
                        } else {
                            21
                        }
                    } else if (-29..=-24).contains(&py) && px.abs() < 6 {
                        if n == P {
                            shade
                        } else {
                            own
                        }
                    } else if n == body {
                        own + if px < -6 {
                            3
                        } else if px < 5 {
                            2
                        } else {
                            1
                        }
                    } else {
                        own
                    }
                } else if b"pn".contains(&c.to_ascii_lowercase()) {
                    let mounted = c.eq_ignore_ascii_case(&b'n');
                    let a = py + if mounted { 35 } else { 28 };
                    if q.view >= 0 && (-10..=-4).contains(&a) && px.abs() < 7 {
                        if n == B {
                            2
                        } else {
                            26
                        }
                    } else if px >= 9 && a < 7 {
                        if n == P {
                            27
                        } else {
                            25
                        }
                    } else if a < if mounted { -14 } else { -11 } && px.abs() <= 13 {
                        cloth(n)
                    } else if mounted && px < -4 && (2..=17).contains(&a) {
                        if n == body {
                            own + 2
                        } else {
                            shade
                        }
                    } else if (10..=15).contains(&a) && px.abs() <= 8 {
                        if a == 10 {
                            shade
                        } else {
                            cloth(n)
                        }
                    } else if (4..=9).contains(&a) && px.abs() < 6 {
                        if n == body {
                            own + 2
                        } else {
                            22
                        }
                    } else if n == body {
                        steel(px)
                    } else if n == P {
                        27
                    } else {
                        24
                    }
                } else if py < -49 && px.abs() < 13 {
                    if c.eq_ignore_ascii_case(&b'b') && n == body {
                        own + 2
                    } else if n == body {
                        shade
                    } else if n == B {
                        21
                    } else {
                        23
                    }
                } else if py < -40 && px.abs() < 8 && q.view >= 0 {
                    if n == B {
                        if py < -45 {
                            2
                        } else {
                            28
                        }
                    } else if px < 0 {
                        31
                    } else {
                        30
                    }
                } else if px >= 12 && py < -18 {
                    if n == P {
                        23
                    } else {
                        21
                    }
                } else if n == body {
                    cloth(n)
                } else if py < -21 || py >= -4 {
                    shade
                } else if n == P {
                    27
                } else {
                    own
                }
            } else {
                col
            };
            p.span(t, t + 1, v, col);
            p.span(t, t + 1, v + 1, col)
        }
    }
    Rect::new(x - 164, y - 170, x + 166, (y + 54).max(f.y + 7)).intersect(FIELD)
}
