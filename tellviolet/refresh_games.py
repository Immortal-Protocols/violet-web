"""Import browser editions from the pinned Violet Games tree with games.patch applied."""
import base64
from pathlib import Path
import hashlib
import json
import re
import subprocess
import sys

HERE = Path(__file__).resolve().parent
REVISION = '7fd046398623c7f090586a19f7a64ec59065c679'
GAMES = {
    'arrakis':'arrakis', 'arrakis-ink':'arrakis-ink',
    'madmax':'mad-max', 'mulholland':'mulholland-drive',
    'mulholland-dunes':'mulholland-drive-dunes',
    'nightshift':'night-shift', 'nightshift-ink':'night-shift-ink',
    'deadair':'hurl-ink', 'deadair-blue':'hurl-ink/editions/blue',
    'sunslip':'sunslip', 'sandwake':'sandwake', 'undercroft':'undercroft',
    'chess':'chess/standalone', 'midnight-chess':'midnight-chess/standalone',
    'hop':'roadkill/standalone', 'highmoon':'dead-west/standalone',
}


def refresh(root):
    head = subprocess.check_output(['git','rev-parse','HEAD'],cwd=root,text=True).strip()
    if head != REVISION:
        raise ValueError('Check the release revision and demo hooks before refreshing')
    index = {}
    for name, folder in GAMES.items():
        original = root / folder / 'index.html'
        data = original.read_bytes()
        if name.startswith(('arrakis','nightshift')) or name in ('sunslip','sandwake'):
            subprocess.run([sys.executable, 'build.py', 'web'],cwd=root/folder,check=True)
            # Retain the published sound control and replace just the engine.
            binary = 'sand.wasm' if name == 'sandwake' else 'game.wasm'
            built = (root / folder / 'build' / binary).read_bytes()
            pattern = rb'AGFzbQ[A-Za-z0-9+/]+=*'
            wasm = base64.b64encode(built)
            if b'gallery' not in built:
                raise ValueError('Apply games.patch first')
            data, count = re.subn(pattern, wasm, data)
            assert count == 1
        (HERE/'arcade'/f'{name}.html').write_bytes(data)
        index[name] = {'source':str(original.relative_to(root)), 'sha256':hashlib.sha256(data).hexdigest()}
    (HERE/'games.json').write_text(json.dumps(index, indent=2)+'\n')


if __name__ == '__main__':
    refresh(Path(sys.argv[1]).resolve())
