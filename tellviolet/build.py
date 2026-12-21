"""Build a static overlay for the December tellviolet.com homepage."""
import argparse
import json
from hashlib import sha256
from pathlib import Path

HERE = Path(__file__).resolve().parent
ASSETS = Path('violet-site/assets')


def replace(text, original, updated):
    if text.count(original) != 1:
        raise ValueError(f'Expected one occurrence of {original!r}. Check the homepage version.')
    return text.replace(original, updated)


def enable_audio(data):
    """Replace the shared silent frame adapter, preserving each game’s own audio settings."""
    text = data.decode()
    start = text.index('const Context=window.AudioContext||window.webkitAudioContext')
    end = text.index('const capture=Element.prototype.setPointerCapture', start)
    if 'class SilentGameAudio' not in text[start:end] or 'this.muted=true' not in text[start:end]:
        raise ValueError('Unexpected game audio adapter')
    text = text[:start] + text[end:]
    text = text.replace(' Keep game audio disconnected while preserving the clock for gameplay.', '')
    text = replace(text, "if(!type||!type.startsWith('pointer')||(manual&&type!=='pointercancel'))return",
                   """const forwarded = e.data?.galleryInput === true
 if(!type||!type.startsWith('pointer')||(manual&&!forwarded&&type!=='pointercancel'))return
 if(forwarded && type==='pointerdown')take()""")
    # Register after the frame's existing input and visibility listeners.
    marker = "addEventListener('load',()=>raf(()=>raf(()=>send({loaded:true}))))"
    return replace(text, marker, (HERE / 'game-audio.js').read_text() + marker).encode()


def build(root, output):
    index = (root / 'index.html').read_text()
    home = (root / ASSETS / 'home-1331d0188cd7.js').read_text()
    direct = (root / ASSETS / 'direct-4ab07a8dfa84.txt').read_text()
    files = {}

    def asset(path, data):
        digest = sha256(data).hexdigest()[:12]
        target = path.with_name(f'{path.stem}-{digest}{path.suffix}')
        files[target] = data
        return target.name

    frame_script = '<script data-phone-viewport>' + (HERE / 'phone-frame.js').read_text() + '</script>'
    hero_path = Path('violet-site/three-ph/hero2/violet-hero-1ba342781bda.js')
    hero = (root / hero_path).read_text()
    hero = replace(hero, 'L.srcdoc=_0;', 'L.srcdoc=_0+' + json.dumps(frame_script) + ';')
    hero_file = asset(hero_path.with_name('violet-hero.js'), hero.encode())
    if index.count(hero_path.name) != 2:
        raise ValueError('Expected matching hero preload and script')
    index = index.replace(hero_path.name, hero_file)

    # Keep the original app shell. Hook into its frame lifecycle and messages.
    for name in ('arrakis-dcf41ef07e.html', 'madmax-5a1e6249bc.html',
                 'mulholland-8a7369eaa0.html', 'deadair-45c93c4d06.html',
                 'nightshift-bac716f645.html', 'sandwake-7e20d6a1e0.html',
                 'sunslip-50ee1613c1.html', 'undercroft-9f3c13d16a.html'):
        game = Path('arcade') / name
        data = enable_audio((root / game).read_bytes())
        if name.startswith('sunslip-'):
            # This build also short-circuits its own sound initializer.
            data = replace(data, b'function enable(){return;', b'function enable(){')
        direct = replace(direct, name, asset(game.with_name(name.split('-')[0] + '.html'), data + frame_script.encode()))
    gallery = (HERE / 'gallery.js').read_text()
    for app in sorted((HERE / 'arcade').glob('*.html')):
        data = app.read_bytes()
        if b'SilentGameAudio' in data:
            data = enable_audio(data)
        name = asset(Path('arcade') / app.name, data + frame_script.encode())
        gallery = replace(gallery, '"'+app.name+'"', '"'+name+'"')
    frames = (HERE / 'frames.js').read_text()
    direct = replace(direct, 'M.galleryRobot&&I?.contentWindow?.postMessage({type:i,x:M.clientX,y:M.clientY},"*")',
                     '''(M.galleryRobot||M.isTrusted&&I?.hasAttribute("data-viewport-adjusted"))&&
                     I?.contentWindow?.postMessage({type:i,x:M.clientX,y:M.clientY,galleryInput:M.isTrusted},"*")''')
    direct = replace(direct, 'function C(i){if(!I||i.source!==I.contentWindow)return;',
                     frames + 'function C(i){if(inactiveFrame(i))return;')
    direct = replace(direct, 'return{snapshot(){return g},restoreState(i)',
                     'return{setInk,snapshot(){return g},restoreState(i)')
    direct = replace(direct, 'I?.remove(),I=null,delete q.dataset.loaded',
                     'I?.remove(),ink?.remove(),classic?.remove(),I=ink=classic=null,delete q.dataset.inkGame,delete q.dataset.loaded')
    direct = replace(direct, 'function x(R){return R.querySelector("iframe")',
                     'function x(R){if(R.hasAttribute("data-ink-game"))return false;return R.querySelector("iframe")')
    direct = replace(direct, 'function FE(A,V){', gallery + 'function FE(A,V){')
    direct = replace(direct, 'Q.api.onClose?.(),Q.host.hidden=!0', 'closeMod()||Q.api.onClose?.(),Q.host.hidden=!0')
    direct = replace(direct, 'FE(V.sample,V.neighbors)',
                     '(FE(V.sample,V.neighbors),showGalleryMod(V.sample,V.mod));if(V?.modApp===UV&&UV)showGalleryMod(UV,V.mod)')
    home = replace(home, 'direct-4ab07a8dfa84.txt', asset(ASSETS / 'direct.txt', direct.encode()))

    # Create the button beside Share and keep the shared URL in sync.
    button = (HERE / 'button.js').read_text()
    home = replace(home, 'function lA(e,n){', button + '\nfunction lA(e,n){')
    home = replace(home, 'e.append(o);const i=o.querySelector("span");let t,a;',
                   'e.append(o);const showMod=makeModButton(e,o),i=o.querySelector("span");let t,a;')
    home = replace(home, 't={title:"Open source and free",url:r.href}',
                   'showMod(A,s,r),t={title:"Open source and free",get url(){return r.href}}')
    home = replace(home, 'function La(e,n,o,i=null){',
                   'function La(e,n,o,i=null){if(i)e.addEventListener("gallery-mod",event=>v(event.detail));')
    home = replace(home, 'v({sample:n,neighbors:', 'v({sample:n,mod:currentMod(n),neighbors:')
    index = replace(index, 'home-1331d0188cd7.js', asset(ASSETS / 'home.js', home.encode()))
    for original in ('chapter-9f4a3d00565a.js', 'chapter-f684bc41fe02.css'):
        path = Path('chapter' + Path(original).suffix)
        data = (HERE / path).read_bytes()
        if path.suffix == '.js':
            data = (HERE / 'phone-frame.js').read_bytes() + b';\n' + data
        index = replace(index, original, asset(ASSETS / path, data))

    # Write the entry point last, after all version checks have passed.
    files[Path('index.html')] = index.encode()
    for path, data in files.items():
        target = output / path
        target.parent.mkdir(exist_ok=True, parents=True)
        target.write_bytes(data)


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('root', type=Path, help='Original static homepage directory')
    parser.add_argument('output', type=Path, help='Separate output directory')
    args = parser.parse_args()
    if args.root.resolve() == args.output.resolve():
        parser.error('Use a separate output directory')
    build(args.root, args.output)
