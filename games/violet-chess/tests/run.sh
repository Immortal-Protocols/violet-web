#!/bin/sh
set -eu
cd "$(dirname "$0")/.."
out=$(mktemp -d)
cc -O3 tests/perft.c apps/chess/rules.c -o "$out/perft"
"$out/perft"
cc -std=c11 -O2 -Wall -Wextra -Iapps/chess tests/check.c apps/chess/actors.c apps/chess/board.c apps/chess/engine.c apps/chess/game.c apps/chess/interface.c apps/chess/pixel.c apps/chess/rules.c apps/chess/scene.c apps/chess/sound.c -o "$out/check"
"$out/check"
