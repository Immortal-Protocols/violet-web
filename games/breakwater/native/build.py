"""Build the VioletOS AArch64 game using the local VioletOS musl SDK and QuickJS."""
import argparse
import concurrent.futures
import os
from pathlib import Path
import subprocess

parser = argparse.ArgumentParser()
parser.add_argument('--runtime-only', action='store_true')
parser.add_argument('--host', action='store_true')
args = parser.parse_args()
native = Path(__file__).resolve().parent
work = native.parent
vendor = native / 'quickjs-2025-09-13'
objects = native / ('obj-host' if args.host else 'obj-moto')
objects.mkdir(exist_ok=True)
prior = Path(os.environ.get('VIOLET_WORK', '.'))
(work/'dist').mkdir(exist_ok=True)
sdk = prior / 'VioletOS-faceplate/build/open-toolchain/aarch64'
ndk = None if args.host else next((prior/'android-ndk-r28c/toolchains/llvm/prebuilt').glob('*/bin'))
compiler = 'cc' if args.host else str(ndk/'clang')
flags = ['-O2', '-fno-strict-aliasing', '-fwrapv', '-D_GNU_SOURCE', '-DCONFIG_VERSION="2025-09-13"', '-I'+str(vendor), '-I'+str(native)]
if not args.host:
    flags += ['-I'+str(native/'clang-musl'),'--target=aarch64-linux-musl', '-mcpu=cortex-a53', '-mno-outline-atomics','--sysroot='+str(sdk/'sysroot'), '-isystem', str(sdk/'sysroot/include'), '-fPIE', '-ffunction-sections','-fdata-sections']
sources = [vendor/(n+'.c') for n in ['quickjs','dtoa','libregexp','libunicode','cutils']]
if not args.runtime_only:
    sources += [native/'bridge.c', native/'raster.c', native/'audio.c', native/'host.c' if args.host else work/'device/handset.c']
    scripts = [native/'canvas.js',work/'art.js',work/'engine.js',native/'launch.js']
    license_text = (vendor/'LICENSE').read_bytes()
    source = b'/*'+license_text+b'*/\n'+b'\n'.join(p.read_bytes() for p in scripts)+b'\0'
    header = ('static const unsigned char game_source[] = {\n'+',\n'.join(','.join(map(str,source[i:i+32])) for i in range(0,len(source),32))+'};\n').encode()
    out = native/'embedded.h'
    if not out.exists() or header != out.read_bytes():
        out.write_bytes(header)

def compile_one(source):
    dest = objects/(source.stem+'.o')
    dependencies = [source, Path(__file__)]
    if source.name == 'bridge.c':
        dependencies.append(native/'embedded.h')
    if source.parent != vendor:
        dependencies.extend(native.glob('*.h'))
    if not dest.exists() or any(p.stat().st_mtime > dest.stat().st_mtime for p in dependencies):
        subprocess.run([compiler,*flags,'-c',str(source),'-o',str(dest)],check=True)
    return str(dest)
with concurrent.futures.ThreadPoolExecutor(max_workers=5) as pool:
    obs = list(pool.map(compile_one,sources))
if not args.runtime_only:
    if args.host:
        subprocess.run([compiler,*obs,'-lm','-o',str(native/'host-test')],check=True)
    else:
        lib=sdk/'sysroot/lib'
        builtins=next(ndk.parent.glob('lib/clang/*/lib/linux/libclang_rt.builtins-aarch64-android.a'))
        subprocess.run([compiler,*flags,'-static-pie','-nostdlib','-fuse-ld=lld','-Wl,-z,text,-z,relro,-z,max-page-size=65536,--gc-sections,-s',str(lib/'rcrt1.o'),str(lib/'crti.o'),str(sdk/'relro-seal.o'),*obs,'-L'+str(lib),'-lc','-lm',str(builtins),str(lib/'crtn.o'),'-o',str(work/'dist/Breakwater.violet')],check=True)

        # Installed VioletOS programs declare audio playback in a VMF1 trailer.
        game_path=work/'dist/Breakwater.violet'
        manifest=b'caps: audio-out\n'
        with game_path.open('ab') as output:
            output.write(manifest+len(manifest).to_bytes(2,'little')+b'VMF1')
