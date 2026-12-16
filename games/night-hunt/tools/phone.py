"""Offline release builder. No pairing, network calls or writes in Violet Agent."""
from pathlib import Path
import os, shutil, subprocess, sys, tempfile
sys.dont_write_bytecode=True
root=Path(__file__).resolve().parents[1]/'build'/'device'
os.chdir(root)
res=Path(os.environ.get('VIOLET_RESOURCES','/Applications/Violet Agent.app/Contents/Resources'))
sdk=res/'violet-runtime'
chain=res/'toolchain'
cache=root/'.build'
app=root/'apps'/'highmoon'
out=root/'release'
if not (sdk/'apps/lib/violet/Cargo.toml').exists():
    sys.exit('Violet Agent SDK missing. Set VIOLET_RESOURCES to its Contents/Resources folder.')
os.environ.update(VIOLET_ARCH='aarch64',CARGO_NET_OFFLINE='true',PYTHONDONTWRITEBYTECODE='1')
sys.path.insert(0,str(sdk/'tools'))
import agent_build, build_initfs, elf_check, vbundle
cache.mkdir(exist_ok=True)
out.mkdir(exist_ok=True)
if not (cache/'violet').exists():
    (cache/'violet').symlink_to(sdk/'apps/lib/violet',target_is_directory=True)
if not (cache/'cargo/registry').exists():
    shutil.copytree(chain/'cargo-home/registry',cache/'cargo/registry',dirs_exist_ok=True)
cargo=chain/'bin/cargo'
env=dict(os.environ,CARGO_HOME=str(cache/'cargo'),CARGO_TARGET_DIR=str(cache/'target'),RUSTC=str(chain/'bin/rustc'))
def run(cmd,environment=env,cwd=root):
    subprocess.run(cmd,cwd=cwd,env=environment,check=True)
def build_phone():
    # VioletOS appstore::NEW_NAME limits installed bundle names to 12 ASCII bytes.
    ident='moonhunt'
    if len(ident.encode('ascii')) > 12:
        raise ValueError("VioletOS identifier too long")
    cargo,settings,arch=agent_build.environment(cache,target_flags=True)
    settings['CARGO_HOME']=str(cache/'cargo')
    target=build_initfs.ARCHES[arch]['target']
    run([cargo,'build','--locked','--offline','--release','--target',target,'-p','highmoon'],settings)
    raw=(cache/'target'/target/'release/highmoon').read_bytes()
    packed=agent_build.with_manifest(app,raw)
    for elf in [raw,packed]:
        elf_check.check({'highmoon':elf},allow_fixed=False,arch=arch)
    exe=out/'agent/highmoon'
    exe.parent.mkdir(exist_ok=True)
    exe.write_bytes(packed)
    exe.chmod(0o755)
    with tempfile.TemporaryDirectory(dir=cache) as tree:
        program=Path(tree)/'bin'/ident
        program.parent.mkdir(exist_ok=True)
        program.write_bytes(raw)
        program.chmod(0o755)
        bundle=vbundle.pack_bundle(Path(tree),f'bin/{ident}',(app/'manifest.txt').read_text())
    (out/f'{ident}.vbdl').write_bytes(bundle)
    run([sys.executable,sdk/'tools/vbundle.py','--inspect',out/f'{ident}.vbdl'])
build_phone()
