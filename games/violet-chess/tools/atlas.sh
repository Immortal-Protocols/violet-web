#!/bin/sh
set -eu
cd "$(dirname "$0")/.."
out=$(mktemp -d)
cc -O2 -Iapps/chess tools/atlas.c apps/chess/actors.c apps/chess/board.c apps/chess/engine.c apps/chess/game.c apps/chess/interface.c apps/chess/pixel.c apps/chess/rules.c apps/chess/scene.c apps/chess/sound.c -o "$out/atlas"
"$out/atlas" > "$out/cast.pgm"
"${FFMPEG:-ffmpeg}" -loglevel error -y -i "$out/cast.pgm" -vf scale=1080:828:flags=neighbor -frames:v 1 art/Cast.png
