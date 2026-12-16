"""Offline release builder. No pairing, network calls or writes in Violet Agent."""
from pathlib import Path
import argparse, os, plistlib, shutil, struct, subprocess, sys, tempfile
sys.dont_write_bytecode=True
root=Path(__file__).resolve().parent
os.chdir(root)
res=Path(os.environ.get('VIOLET_RESOURCES','/Applications/Violet Agent.app/Contents/Resources'))
sdk=res/'violet-runtime'
chain=res/'toolchain'
cache=root/'.build'
app=root/'apps'/'highmoon'
out=root/'release'
parser=argparse.ArgumentParser()
parser.add_argument('action',nargs='?',choices=['all','test','mac','phone'],default='all')
args=parser.parse_args()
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
    ident='moonshade'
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
def icon(dest):
    # Store the program's own ten PNG encodings in an ICNS container.
    run([cargo,'build','--offline','--locked','-p','highmoon','--features','proof'])
    run([cache/'target/debug/highmoon','--icon'],cwd=cache)
    run(['clang','-O2','-framework','Foundation','-framework','CoreGraphics','-framework','ImageIO','icon.m','-o',cache/'icon'])
    (cache/'Moon.iconset').mkdir(exist_ok=True)
    run([cache/'icon'],cwd=cache)
    def chunk(tag,b):
        return tag.encode('ascii')+struct.pack('>I',len(b)+8)+b
    parts=[]
    for width,standard,retina in [(16,'icp4','ic11'),(32,'icp5','ic12'),(128,'ic07','ic13'),(256,'ic08','ic14'),(512,'ic09','ic10')]:
        for suffix,tag in [('',standard),('@2x',retina)]:
            parts.append(chunk(tag,(cache/'Moon.iconset'/f'icon_{width}x{width}{suffix}.png').read_bytes()))
    dest.write_bytes(chunk('icns',b''.join(parts)))
def build_mac():
    run([cargo,'build','--offline','--locked','-p','highmoon','--release'])
    # Build on a local volume before copying to a possibly synced directory.
    with tempfile.TemporaryDirectory() as scratch:
        mac=Path(scratch)/'High Moon Nightfall.app'
        assemble(mac)
        dest=out/mac.name
        shutil.copytree(mac, dest, copy_function=shutil.copy, dirs_exist_ok=True)
        run(['codesign','--verify','--deep',dest])

def assemble(mac):
    contents=mac/'Contents'
    for folder in ['MacOS','Resources']:
        (contents/folder).mkdir(exist_ok=True,parents=True)
    shutil.copy(cache/'target/release/highmoon',contents/'MacOS/HighMoon')
    meta={'CFBundleName':'High Moon Nightfall','CFBundleDisplayName':'High Moon Nightfall','CFBundleIdentifier':'games.highmoon.nightfall',
          'CFBundleVersion':'14','CFBundleShortVersionString':'2.3','CFBundlePackageType':'APPL','CFBundleIconFile':'Moon.icns',
          'CFBundleExecutable':'HighMoon','LSMinimumSystemVersion':'13.0','NSHighResolutionCapable':True,
          'LSApplicationCategoryType':'public.app-category.action-games'}
    (contents/'Info.plist').write_bytes(plistlib.dumps(meta))
    icon(contents/'Resources/Moon.icns')
    run(['codesign','--force','--sign','-','--timestamp=none',mac])
    run(['codesign','--verify','--deep','--strict',mac])
if args.action in ('all','test'):
    run([cargo,'test','--locked','--offline','-p','highmoon'])
if args.action in ('all','phone'):
    build_phone()
if args.action in ('all','mac'):
    build_mac()
print('High Moon /',args.action,'OK')
