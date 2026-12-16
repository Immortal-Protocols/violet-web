#!/bin/sh
set -eu
root="$PWD"
cd rust
RES="/Applications/Violet Agent.app/Contents/Resources"
mkdir -p .build
test -e .build/violet || ln -s "$RES/violet-runtime/apps/lib/violet" .build/violet
export CARGO_HOME="$root/rust/.build/cargo" CARGO_TARGET_DIR="$root/rust/.build/target" RUSTC="$RES/toolchain/bin/rustc"
if [ ! -e "$CARGO_HOME/registry" ];then mkdir -p "$CARGO_HOME"; cp -R "$RES/toolchain/cargo-home/registry" "$CARGO_HOME/";fi
f=apps/highmoon/src/proof.rs
cp "$f" .build/proof-original.rs
trap 'cp .build/proof-original.rs "$f"' EXIT
if ! grep -q 'fn nightwire' "$f";then
sed -i '' '/^pub fn preview() {/a\
    if std::env::var_os("NW").is_some(){ return nightwire(); }
' "$f"
cat ../tools/samples.rs >>"$f"
fi
"$RES/toolchain/bin/cargo" build --features proof --offline --locked -p highmoon
NW=yes .build/target/debug/highmoon --proof > sounds
ffmpeg -v error -y -f s16le -ar 48000 -ac 1 -i mix.raw -ar 24000 -b:a 56k -map_metadata -1 mix.mp3
node --input-type=module -e 'import {readFileSync,writeFileSync} from "node:fs";const table={};for(const line of readFileSync("sounds","utf8").trim().split("\n")){const [id,t,d]=line.split(" ");(table[id]??=[]).push([t/1000,d/1000])}writeFileSync("../moon/samples.js","export const times="+JSON.stringify(table)+",mp3="+JSON.stringify(readFileSync("mix.mp3").toString("base64")))'
ls -lh ../moon/samples.js
