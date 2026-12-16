#!/bin/sh
set -eu
PREP_ONLY=yes sh tools/actors.sh
out=build/device
mkdir -p "$out/apps/highmoon/src" "$out/.build"
cp rust/Cargo.* "$out/"
cp rust/apps/highmoon/app.txt rust/apps/highmoon/manifest.txt rust/apps/highmoon/Cargo.toml rust/apps/highmoon/build.rs "$out/apps/highmoon/"
printf 'High Moon\n' > "$out/apps/highmoon/app.txt"
cp -R build/actors/src/. "$out/apps/highmoon/src/"
cat build/actors/src/web.rs tools/device.rs >"$out/apps/highmoon/src/main.rs"
if [ "${HOST_CHECK:-}" = yes ];then
 R=${RUSTC:-rustc}
 "$R" --edition=2021 --crate-name violet --crate-type rlib -A warnings -O build/actors/canvas.rs -o build/actors/libhost.rlib
 "$R" --edition=2021 -C opt-level=2 -A warnings --extern violet=build/actors/libhost.rlib "$out/apps/highmoon/src/main.rs" -o "$out/host"
 "$out/host"
else
 python3 tools/phone.py
fi
