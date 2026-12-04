# Violet site: the design system (round eight)

Taken from the owner's reference pages, measured in the browser on 4 Dec 2026, and set in our own type and colours.
Nothing of their code, pictures or words is used.

## What each reference gives

| Page | Measured | What we take |
| --- | --- | --- |
| 1x.tech/neo | ground white, panels `rgba(0,0,0,.03)` and `#f7f7f7`; cards radius 24 px, padding 24 px; large pictures radius 80 px; pills radius 9999 px at 31, 36, 53, 56 px high; type 14 / 20 / 24 / 56 px only; gaps 8, 16, 24, 32 px | the component feel: everything sits in a soft container; one large rounded picture per idea with a pill laid over it; three short facts in a row under a picture; questions as cards; a dark pill as the one action |
| gentle.systems | ground `#f6f6f6`, chips `#eeeeee` (radius 40 px, 26 px high, 12.6 px type); only three type sizes (12.6, 21.6, 41.4 px); gaps 6 and 12 px | softness: low contrast, small chips as labels and as bars, very few type sizes, a great deal of air |
| yuriroga.com | white; cards with a very large radius (76 px on cards about 340 px wide); chips 30 px high, 10 px type; a grid of tall cards 10 px apart | the tall, very round card; close gaps between cards |
| oem.care | ground `#fafafa`; pill keys 13 px type on 10 % ink, radius 100 px, about 32 px high; a note card of radius 15 px | the quiet pill key; a pill label lying on a picture |
| apple.com iPhone pages | a row of large rounded cards moved sideways with two round paddles; a bold lead-in and a grey sentence under each; a value with a word under it | the row of cards and its paddles; the lead-in caption |
| teenage engineering | lowercase small print; the cart | the cart; lowercase keys |

## Tokens (in `src/styles.css`, `:root`)

| Token | Value | Use |
| --- | --- | --- |
| `--r` | 24 px | every container (a box of words, a row, a card of a list) |
| `--r-media` | `clamp(28px, 3.2vw, 48px)` | a card that holds a picture or a live view |
| `--r-pill` | 9999 px | keys, chips, paddles |
| `--pad` | `clamp(18px, 1.7vw, 24px)` | padding inside a container |
| `--seam` | 8 px | between containers that belong together |
| `--soft` | ink at 5 % over the ground | the fill of a container |
| `--soft-2` | ink at 9 % | a container that is on, a chip, a quiet key |
| type | 12 px mono or sans (chips, print) · 15 px (text in containers) · 20 to 24 px (names in containers, weight 300) · `clamp(38px, 4.8vw, 76px)` (a section's headline, weight 300, tracking -0.045em; the sentence under it 17 to 21 px) · the opening's name larger | no other sizes |
| spacing | 8, 16, 24, 32 px inside sections; `clamp(96px, 11vw, 168px)` between sections | |

Colours stay the look's own variables (`--ground --ink --ink-2 --ink-3 --accent --on-accent`). `--box` and `--box-2`
remain for older parts; new work uses `--soft` and `--soft-2`, which follow every look by themselves.

## Components (classes in `src/styles.css`)

- **`.cbox`**: a container. Fill `--soft`, radius `--r`, padding `--pad`. No border, no shadow, no hairline. When it
  is the one that is on: `.cbox.on` (fill `--soft-2`). Things are separated by being in containers of their own,
  8 px apart, never by lines.
- **`.media`**: a card for a picture or a live view. Radius `--r-media`, fill `--soft`, `overflow: hidden`.
- **`.chip`**: a small label or a small choice. 28 px high, 12 px type, fill `--soft-2`, radius `--r-pill`;
  `.chip.on` / `[aria-pressed="true"]` is ink on ground reversed. Chips name things (what a container is about, which
  card is shown) and replace dots, numbers and rules.
- **`.key`**: the action. A pill, 44 px high (`.small` 36, `.big` 56); the one that matters most is `.key.hot`
  (accent) or the plain one (ink reversed); a second action is `.key.quiet` (fill `--soft-2`).
- **`.paddle`**: a round key of 56 px with an arrow drawn in two strokes, fill `--soft-2`; disabled at 35 %.
- **A row of cards**: `.media` cards side by side, moved sideways (scroll-snap, drag, arrow keys), the next one
  showing at the edge; under the row at the left a line of `.chip`s naming the cards (the one in view is on;
  pressing one goes there), at the right two `.paddle`s.
- **A list of facts or questions**: one `.cbox` each, 8 px apart; the name in 20 to 24 px light, the text in 15 px
  `--ink-2`; what opens does so inside its own container.

## Rules kept from earlier rounds

Nothing above a headline; nothing numbered; no capitals for labels and keys; a headline in one colour and never
broken short; no borders, no drop shadows, no glow; one ease `cubic-bezier(0.2, 0, 0, 1)`, `transform` and `opacity`
only; things composed on thirds and the golden section; plain words.
