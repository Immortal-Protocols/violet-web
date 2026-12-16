#!/usr/bin/env python3
"""Build a self-contained VioletOS AArch64 game or the macOS native test."""
import argparse, concurrent.futures, os, json, shutil, subprocess, sys, tempfile
from pathlib import Path
sys.dont_write_bytecode=True
root=Path(__file__).resolve().parent
src=root.parent
os.chdir(root)
build=root/'build'
dist=root/'dist'
for p in [build,dist,build/'tmp']:p.mkdir(exist_ok=True)
os.environ.update(TMPDIR=str(build/'tmp'), CLANG_MODULE_CACHE_PATH=str(build/'cache'))
agent=Path(os.environ.get('VIOLET_AGENT_APP','/Applications/Violet Agent.app'))/'Contents/Resources'
tools=agent/'violet-runtime/tools'
tc=agent/'toolchain'
sysroot=tc/'sysroot/aarch64-unknown-linux-musl'
qjs=root/'quickjs'
args=argparse.ArgumentParser(description=__doc__)
args.add_argument('--host',action='store_true',help='Build macOS host test instead of the Violet app')
args.add_argument('--engine',action='store_true',help='Only compile the engine')
args.add_argument('--refresh',action='store_true',help='Force re-inking the cels and synthesizing audio')
opt=args.parse_args()
host=opt.host
obj=build/('host' if host else 'aarch64')
obj.mkdir(exist_ok=True)
def run(*argv):
    subprocess.run(list(map(str,argv)),check=True)
def changed(out,*files):
    return not out.is_file() or any(src.stat().st_mtime>out.stat().st_mtime for src in files)
flags=['-O2','-fno-strict-aliasing','-fwrapv','-D_GNU_SOURCE','-DCONFIG_VERSION="2025-09-13"','-DINK_NATIVE_W=764','-DINK_NATIVE_H=360','-I.','-Iquickjs','-Ibuild']
if host:
    cc='cc'
    flags+=['-DINK_HOST','-DINK_STORE_PATH="'+str(build/'scores.json')+'"']
else:
    cc=tc/'bin/clang'
    flags+=['--target=aarch64-linux-musl','-march=armv8-a','-mcpu=cortex-a53','-mno-outline-atomics','--sysroot='+str(sysroot),'-isystem',str(sysroot/'include'),'-fPIE','-ffunction-sections','-fdata-sections']
def compile(path):
    out=obj/(path.stem+'.o')
    if path.parent!=qjs or changed(out,path,*qjs.glob('*.h'),root/'quickjs'/'LICENSE'):
        run(cc,*flags,'-c',path,'-o',out)
    return out
def bootstrap():
    sources=[qjs/(n+'.c') for n in ('quickjs','libregexp','libunicode','dtoa','cutils')]
    with concurrent.futures.ThreadPoolExecutor(3) as pool:
        objects=list(pool.map(compile,sources))
    if not host:
        seal=obj/'seal.o'
        if changed(seal,tools/'relro_seal.rs'):
            run(tc/'bin/rustc','--edition=2021','--crate-type=lib','--emit=obj','-C','opt-level=2','-C','panic=abort','-C','relocation-model=pic','-C','codegen-units=1','--target','aarch64-unknown-linux-musl',tools/'relro_seal.rs','-o',seal)
        objects.append(seal)
    return objects
objects=bootstrap()
if opt.engine:sys.exit(0)
art=['ink','poses','hero','shadows','art','audio']
if opt.refresh or changed(build/'assets.bin',root/'bake.cjs',*[src/(name+'.js') for name in art]) or not (build/'atlas.js').exists():
    run('node','bake.cjs')
js=[root/'ink-canvas.js',build/'atlas.js',root/'environment.js']+[src/(name+'.js') for name in ['ink','poses','hero','shadows','art','game','screen','input']]+[root/'launch.js']
def native_source(p):
    text=p.read_text()
    if p.name=='ink.js':
        a=text.index(' function line(')
        b=text.index(' function dot(',a)
        return text[:a]+(root/'brush.js').read_text()+text[b:]
    return text
script=('/*'+(qjs/'LICENSE').read_text()+'*/\n'+'\n;\n'.join(native_source(p) for p in js)+'\n\0').encode()
(build/'game.js').write_bytes(script)
(build/'embedded.h').write_text(f'extern const unsigned char game_source[{len(script)}];\n')
section='.section __TEXT,__const' if host else '.section .rodata'
asm=obj/'content.S'
prefix='_' if host else ''
asm.write_text(section+'\n'+''.join(f'.p2align 4\n.global {prefix}{name}\n{prefix}{name}:\n.incbin "build/{file}"\n' for name,file in [('game_source','game.js'),('assets','assets.bin')]))
with concurrent.futures.ThreadPoolExecutor(3) as pool:
    objects+=list(pool.map(compile,[root/'ink-raster.c',root/'ink-bridge.c',root/'sound.c',root/'handset.c',asm]))
if host:
    run(cc,*objects,'-lm','-o',build/'host-test')
    run(build/'host-test')
    sys.exit(0)
lib=sysroot/'lib'
builtins=tc/'lib/clang/19/lib/linux/libclang_rt.builtins-aarch64.a'
app=dist/'inkfall.violet'
run(cc,*flags,'-static-pie','-nostdlib','-fuse-ld='+str(tc/'bin/ld.lld'),'-Wl,-z,text,-z,relro,-z,max-page-size=65536,--gc-sections,-s',lib/'rcrt1.o',lib/'crti.o',*objects,'-L'+str(lib),'-lc','-lm',builtins,lib/'crtn.o','-o',app)
run(sys.executable,tools/'elf_check.py',app)
manifest='caps: audio-out\n'
with app.open('ab') as f:f.write(manifest.encode()+len(manifest).to_bytes(2,'little')+b'VMF1')
run(sys.executable,tools/'elf_check.py',app)
sys.path.insert(0,str(tools))
import vbundle
with tempfile.TemporaryDirectory(dir=build) as tmp:
    shutil.copy2(app,Path(tmp)/'inkfall')
    data=vbundle.pack_bundle(Path(tmp),'inkfall',manifest)
    if len(data)>8*1024*1024:raise ValueError('Bundle larger than 8 MiB')
    package=dist/'Inkfall.vbdl'
    package.write_bytes(data)
    vbundle.inspect_bundle(package)
print(f'{app.name} {app.stat().st_size} bytes, {package.name} {package.stat().st_size} bytes')
