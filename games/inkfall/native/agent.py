"""Export an offline Cargo app and optionally check it with Violet Agent."""
import os,sys,shutil,subprocess
from pathlib import Path
root=Path(__file__).resolve().parent
app=root/'dist/inkfall'
src=app/'csrc'
build=root/'build'
agent=Path(os.environ.get('VIOLET_AGENT_APP','/Applications/Violet Agent.app'))/'Contents/Resources'
tc=agent/'toolchain'
runtime=agent/'violet-runtime'
for d in (src,app/'src'):d.mkdir(parents=True,exist_ok=True)
(app/'Cargo.toml').write_text('[package]\nname = "inkfall"\nversion = "1.0.0"\nedition = "2021"\n\n[dependencies]\n')
(app/'app.txt').write_text('Inkfall\n')
(app/'manifest.txt').write_text('caps: audio-out\n')
(app/'src/main.rs').write_text('extern "C" { fn inkfall_run() -> i32; }\nfn main() { std::process::exit(unsafe { inkfall_run() }); }\n')
shutil.copyfile(root/'agent-template.rs',app/'build.rs')
for file in ('ink-bridge.c','ink-raster.c','ink-raster.h','handset.c','sound.c','brush.h'):
    shutil.copy2(root/file,src/file)
for file in ('atlas.h','type.h','assets.bin'):
    shutil.copy2(build/file,src/file)
shutil.copytree(root/'quickjs',src/'quickjs',dirs_exist_ok=True)
(src/'game.js').write_bytes((build/'game.js').read_bytes().rstrip(b'\0'))
(src/'content.S').write_text('.section .rodata\n.p2align 4\n.global game_source\ngame_source:\n.incbin "game.js"\n.byte 0\n.p2align 4\n.global assets\nassets:\n.incbin "assets.bin"\n')
if '--check' in sys.argv:
    ws=build/'verification'
    (ws/'apps').mkdir(parents=True,exist_ok=True)
    (ws/'Cargo.toml').write_text((runtime/'tools/agent-workspace/Cargo.toml').read_text().replace('@VIOLET@',str(runtime/'apps/lib/violet')))
    shutil.copytree(app,ws/'apps/inkfall',dirs_exist_ok=True)
    env=dict(os.environ,PYTHONDONTWRITEBYTECODE='1',VIOLET_TOOLCHAIN_DIR=str(tc),VIOLET_ARCH='aarch64',VIOLET_RUNTIME_ROOT=str(runtime),CARGO_NET_OFFLINE='true',TMPDIR=str(build/'tmp'))
    subprocess.run([sys.executable,str(runtime/'tools/agent_build.py'),'build','inkfall',str(ws)],cwd=ws,env=env,check=True)
