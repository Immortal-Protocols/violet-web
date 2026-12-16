from pathlib import Path
import argparse, json, os, subprocess
root=Path(__file__).resolve().parent
sdk_code=root.parent/'breakwater'/'native'
parser=argparse.ArgumentParser(); parser.add_argument('--host',action='store_true')
arg=parser.parse_args()
edition=root/'ink'
obj=edition/('obj-host' if arg.host else 'obj-moto');obj.mkdir(exist_ok=True)
if not arg.host and 'VIOLET_WORK' not in os.environ:
 parser.error('Set VIOLET_WORK to the directory containing VioletOS-faceplate and android-ndk-r28c.')
prior=Path(os.environ.get('VIOLET_WORK','.'))
sdk=prior/'VioletOS-faceplate/build/open-toolchain/aarch64'
ndk=None if arg.host else next((prior/'android-ndk-r28c/toolchains/llvm/prebuilt').glob('*/bin'))
vendor=sdk_code/'quickjs-2025-09-13'
flags=['-O2','-fno-strict-aliasing','-fwrapv','-D_GNU_SOURCE','-DCONFIG_VERSION="2025-09-13"','-I'+str(obj),'-I'+str(root),'-I'+str(vendor),'-I'+str(sdk_code)]
cc='cc' if arg.host else str(ndk/'clang')
if not arg.host:
 flags += ['-I'+str(sdk_code/'clang-musl'),'--target=aarch64-linux-musl','-mcpu=cortex-a53','-mno-outline-atomics','--sysroot='+str(sdk/'sysroot'),'-isystem',str(sdk/'sysroot/include'),'-fPIE','-ffunction-sections','-fdata-sections']
indices=json.loads((edition/'samples-native.json').read_text())
(obj/'sound-index.h').write_text('#define WW_CLIPS %d\n'%len(indices)+''.join('static const int sound_%s[]={%s};\n'%(key,','.join(str(v[i]) for v in indices.values())) for i,key in enumerate(['offset','length','bytes','frame'])))
audiojs=(root/'sound.js').read_text().replace('/*SAMPLE_TABLE*/',json.dumps(indices,separators=(',',':')))
art=('ink/native.js','ink/render.js')
scripts=[(sdk_code/'canvas.js').read_text(),audiojs]+[(root/n).read_text() for n in (*art,'game.js','launch.js')]
source=('/*'+(vendor/'LICENSE').read_text()+'*/\n'+'\n'.join(scripts)+'\0').encode()
(obj/'embedded.h').write_text('static const unsigned char game_source[]={\n'+',\n'.join(','.join(map(str,source[i:i+32])) for i in range(0,len(source),32))+'};\n')
asm=obj/'graphics-data.S'
section='.section __TEXT,__const' if arg.host else '.section .rodata'
symbol='_ww_ink_bank' if arg.host else 'ww_ink_bank'
asm.write_text(f'{section}\n.p2align 4\n.global {symbol}\n{symbol}:\n.incbin "{edition/"packed.bin"}"\n')
flags+=['-DINK_CIRCUIT']
visual_sources=[edition/'bank.c']
audio_symbol='_ww_audio_bank' if arg.host else 'ww_audio_bank'
with asm.open('a') as fh:
 fh.write(f'.p2align 4\n.global {audio_symbol}\n{audio_symbol}:\n .incbin "{edition/"audio-native.bin"}"\n')
sources=[root/'bridge.c',*visual_sources,root/'audio.c',sdk_code/'raster.c',asm,root/('host-test.c' if arg.host else 'handset.c')]
obs=[]
for s in sources:
 o=obj/(s.stem+'.o');subprocess.run([cc,*flags,'-c',str(s),'-o',str(o)],check=True);obs.append(str(o))
for name in ['quickjs','libregexp','libunicode','dtoa','cutils']:
 o=(sdk_code/('obj-host' if arg.host else 'obj-moto')/(name+'.o'))
 if not o.exists():
  o=obj/(name+'.o')
  if not o.exists():subprocess.run([cc,*flags,'-c',str(vendor/(name+'.c')),'-o',str(o)],check=True)
 obs.append(str(o))
if arg.host:
 subprocess.run([cc,*obs,'-lz','-lm','-o',str(edition/'host-test')],check=True)
else:
 lib=sdk/'sysroot/lib';builtins=next(ndk.parent.glob('lib/clang/*/lib/linux/libclang_rt.builtins-aarch64-android.a'))
 output=edition/('inkcircuit.violet')
 subprocess.run([cc,*flags,'-static-pie','-nostdlib','-fuse-ld=lld','-Wl,-z,text,-z,relro,-z,max-page-size=65536,--gc-sections,-s',str(lib/'rcrt1.o'),str(lib/'crti.o'),str(sdk/'relro-seal.o'),*obs,'-L'+str(lib),'-lz','-lc','-lm',str(builtins),str(lib/'crtn.o'),'-o',str(output)],check=True)
 manifest=b'caps: audio-out\n'
 with output.open('ab') as f:f.write(manifest+len(manifest).to_bytes(2,'little')+b'VMF1')
 subprocess.run(['python3',str(prior/'VioletOS-faceplate/tools/elf_check.py'),str(output)],check=True)
