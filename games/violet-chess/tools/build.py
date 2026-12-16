"""Build a fully embedded local HTML game with the Android NDK's LLVM."""
import base64,subprocess,os,sys
from pathlib import Path
os.chdir(Path(__file__).resolve().parents[1])
subprocess.run([sys.executable,'tools/sheets.py'],check=True)
ndk=Path(os.getenv('ANDROID_NDK_HOME',Path.home()/'Library/Android/sdk/ndk/28.2.13676358'))
clang=next(ndk.glob('toolchains/llvm/prebuilt/*/bin/clang'))
files=[str(p) for p in sorted(Path('apps/chess').glob('*.c')) if p.name!='main.c']
Path('dist').mkdir(exist_ok=True)
exports='init layout tap hover screen wave samples tick action arrow enter stateOf pieceAt point keyAction buttonAt target'.split()
subprocess.run([clang,'--target=wasm32','-O3','-Wall','-Wextra','-fno-builtin','-nostdlib','-Iapps/chess','-Wl,--no-entry','-Wl,--strip-all',*['-Wl,--export='+x for x in exports],'-Wl,-z,stack-size=262144',*files,'tools/web.c','-o','dist/game.wasm'],check=True)
source=Path('tools/player.html')
if source.exists():
    data=base64.b64encode(Path('dist/game.wasm').read_bytes()).decode()
    Path('Violet Chess.html').write_text(source.read_text().replace('WASM_GAME',data))
