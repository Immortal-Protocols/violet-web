#!/bin/sh
# Standalone Rust -> wasm. Only the original Violet software rasterizer is needed.
set -eu
mkdir -p build
OUT="$PWD/build/actors"
mkdir -p "$OUT/src"
src=${OUTLANDS_SRC:-rust/apps/highmoon/src}
sdk=${VIOLET_CANVAS:-"/Applications/Violet Agent.app/Contents/Resources/violet-runtime/apps/lib/violet/src/canvas.rs"}
cp -R "$src/." "$OUT/src/"
cp "$sdk" "$OUT/canvas.rs"
# Omit the native runtime and town seeding. All character modules stay unchanged.
python3 - "$OUT/src" <<'PY'
from pathlib import Path
import sys
src=Path(sys.argv[1])
m=(src/'main.rs').read_text().split('use book::Save;')[0]
(src/'web.rs').write_text(m + '\n'.join(Path('tools/'+file+'.rs').read_text() for file in ('actors','hunt','ride','menu')))
path=src/'range.rs'
s=path.read_text()
s=s[:s.index('        f.hunt.build(START')] + s[s.index('        f.acting.advance(0., f.aim.1);'):]
path.write_text(s)
path=src/'hunger.rs'
path.write_text(path.read_text()+"""
impl Meal {
 pub fn grab(h:&Enemy, prey:Option<Enemy>, hero:V) -> Meal {
  let target=prey.map_or(hero,|e|e.p);
  Meal{hunter:h.id,prey:prey.map_or(u32::MAX,|e|e.id),age:0.,fatal:prey.is_none(),start:h.p,target,
  role:prey.map_or(1,|e|e.outlaw),badge:prey.map_or(0,|e|e.badge),side:(target-h.p).side()}
 }
}
""")
path=src/'dusk.rs' 
s=path.read_text()
assert s.count("    spectre(p, t);")==1
path.write_text(s.replace('    spectre(p, t);',''))
# Expose the original paper tiles and the wooden mast independently of town generation.
path=src/'land.rs'
s=path.read_text().replace('fn tone(', 'pub fn tone(').replace('fn relief(', 'pub fn relief(')
path.write_text(s)
path=src/'homestead.rs'
s=path.read_text()
mast=s[s.index('    for j in 0..8 {',s.index('pub fn pole(')):s.index('fn windmill(')]
path.write_text(s+'''
pub fn standing(p:&mut Pen,at:V,eye:V,h:f32,bend:f32){
    let v=View{base:at,eye,turn:0.42,bend,sketch:false};
    let top=h-24.;
'''+mast)
with (src/'monument.rs').open('a') as f: f.write(Path('tools/posts.rs').read_text())
PY
if [ "${PREP_ONLY:-}" = yes ]; then exit; fi
compile(){
  if [ -n "${WASM_SYSROOT:-}" ]; then set -- --sysroot "$WASM_SYSROOT" "$@"; fi
  "${RUSTC:-rustc}" --remap-path-prefix "$OUT=outlands" --target wasm32-unknown-unknown --edition=2021 -C opt-level=3 -C panic=abort -A dead_code -A unused_imports "$@"
}
compile --crate-name violet --crate-type rlib "$OUT/canvas.rs" -o "$OUT/libviolet.rlib"
compile --crate-name outlands --crate-type cdylib -C lto=fat -C codegen-units=1 -C strip=symbols --extern violet="$OUT/libviolet.rlib" "$OUT/src/web.rs" -o "$OUT/actors.wasm"
node --input-type=module -e 'import fs from "node:fs";let b=fs.readFileSync("build/actors/actors.wasm");fs.writeFileSync("moon/actors-data.js","export default "+JSON.stringify(b.toString("base64"))+"\n");console.log(b.length+" bytes")'

