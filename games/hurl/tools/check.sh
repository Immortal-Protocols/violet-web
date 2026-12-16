#!/bin/sh
set -eu
cd "$(dirname "$0")/.."
compiler="${RUSTC:-rustc}"
if ! command -v "$compiler" >/dev/null; then
  compiler="${VIOLET_RESOURCES:-/Applications/Violet Agent.app/Contents/Resources}/toolchain/bin/rustc"
fi
mkdir -p target
"$compiler" --edition=2021 --test -O apps/hurl/src/main.rs -o target/hurl-check
target/hurl-check
"$compiler" --edition=2021 -O tools/playthrough.rs -o target/playthrough
for title in Hurl Creature; do
  variant=--pistol
  opening=opening
  if [ "$title" = Creature ]; then variant=--creature; opening=creature; fi
  target/playthrough "$variant" 2>"target/$title-route.log" || { tail "target/$title-route.log"; exit 1; }
  grep 'completed' "target/$title-route.log" | sed "s/^/$title /"
  if [ "${1:-}" = --video ]; then
    mkdir -p dist
    target/playthrough "$variant" --touch --video 2>"target/$title-touch.log" | ffmpeg -loglevel error -y -f rawvideo -pix_fmt bgra -s 1080x2400 -r 60 -i - -c:v libx264 -threads 4 -crf 14 -preset veryfast -pix_fmt yuv420p "target/$title-picture.mp4"
    ffmpeg -loglevel error -y -i "target/$title-picture.mp4" -f s16le -ar 48000 -ac 2 -i "target/$title.pcm" -c:v copy -c:a aac -b:a 192k -af "afade=t=out:st=16.74:d=0.11" -movflags +faststart "dist/$title.mp4"
    ffmpeg -loglevel error -y -f rawvideo -pix_fmt bgra -s 1080x2400 -i "target/$opening.bgra" -frames:v 1 "dist/$title.png"
  else
    target/playthrough "$variant" --touch 2>"target/$title-touch.log"
  fi
  grep -q 'Map 3 completed' "target/$title-touch.log"
  grep 'completed' "target/$title-touch.log" | sed "s/^/$title touch /"
done
