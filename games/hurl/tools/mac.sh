#!/bin/sh
set -eu
cd "$(dirname "$0")/.."
rustc="${RUSTC:-/Applications/Violet Agent.app/Contents/Resources/toolchain/bin/rustc}"
# Sign outside iCloud Drive, which can add Finder metadata during linking.
build="$(mktemp -d "${TMPDIR:-/tmp}/hurl.XXXXXX")"
mkdir -p target outputs
"$rustc" --crate-type staticlib --edition=2021 -C opt-level=3 -C panic=abort tools/mac/core.rs -o target/libhurl.a
for title in Hurl Creature; do
    bundle="$build/$title.app/Contents"
    mkdir -p "$bundle/MacOS"
    creature=0
    if [ "$title" = Creature ]; then creature=1; fi
    sed "s/Hurl/$title/g;s/local.violet.hurl/local.violet.hurl$creature/g" tools/mac/Info.plist | sed 's/hurl0/hurl/' >"$bundle/Info.plist"
    clang -O3 -DCREATURE="$creature" -fobjc-arc tools/mac/Hurl.m target/libhurl.a -framework Cocoa -framework QuartzCore -framework AudioToolbox -o "$bundle/MacOS/$title"
    codesign --force --sign - "$build/$title.app"
    codesign --verify --strict "$build/$title.app"
    ditto "$build/$title.app" "$title.app"
    codesign --verify "$title.app"
    ditto -c -k --keepParent "$build/$title.app" "outputs/$title-Mac.zip"
done
