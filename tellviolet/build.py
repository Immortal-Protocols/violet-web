"""Update the phone renderer and browser games on the static tellviolet.com homepage."""
import argparse
import base64
import subprocess
import re
import json
from hashlib import sha256
from pathlib import Path

HERE = Path(__file__).resolve().parent
ASSETS = Path('violet-site/assets')


def replace(text, original, updated):
    if text.count(original) != 1:
        raise ValueError(f'Expected one occurrence of {original!r}. Check the homepage version.')
    return text.replace(original, updated)


def game_frame(name, text):
    """Keep the released game intact and attach the gallery lifecycle before input."""
    bridge = replace((HERE / 'game-frame.js').read_text(), '/* GAME_AUDIO */',
                     (HERE / 'game-audio.js').read_text())
    if name.startswith('arrakis'):
        text = replace(text, 'try{navigator.vibrate?.(', 'try{if(navigator.userActivation?.hasBeenActive)navigator.vibrate?.(')
        marker = 'const {instance:{exports:g}}=await WebAssembly.instantiate(wasm);'
        text = replace(text, marker, marker + """
 window.galleryObserve=()=>({mode:g.status(0),scene:g.status(27),threat:g.status(20),bearing:g.galleryBearing()});""")
    elif name.startswith('nightshift'):
        marker = 'const {instance:{exports:game}}=await WebAssembly.instantiate(blob,{});'
        text = replace(text, marker, marker + """
 window.galleryObserve=()=>({mode:game.status(0),floor:game.status(1),downed:game.status(4),
 tracked:game.status(10),victim:game.status(11),needed:game.status(12),x:game.galleryTarget(0),y:game.galleryTarget(1)});""")
    elif name == 'sandwake':
        marker = 'const {instance:{exports:g}}=await WebAssembly.instantiate(bytes)'
        text = replace(text, marker, marker + """;
 window.galleryObserve=()=>({mode:g.status(0),beast:g.status(4),x:g.galleryRoute(0),z:g.galleryRoute(1),
 catchIn:g.galleryRoute(2),canRide:g.status(6),preparing:g.galleryRoute(3),knocked:g.status(14),planting:g.status(15),
 plant:g.galleryRoute(4),aim:g.galleryRoute(3)});""")
    elif name == 'sunslip':
        marker = "state=()=>g.status(0);"
        text = replace(text, marker, marker + """
 window.galleryObserve=()=>{
   const id=state()===4?8:state()===5?3:1
   return {mode:state(),x:g.status(2),z:g.status(3),target:g.galleryRoute(0),vx:g.galleryRoute(1),button:g.bounds(id,1)+g.bounds(id,3)*.5}
 };""")
    elif name in ('madmax', 'mulholland'):
        text = driving_demo(name, text)
    if name.startswith('deadair'):
        # Carousel frames can first lay out inside a hidden app with a 0x0 viewport.
        text = replace(text, '360*innerHeight/innerWidth', '360*(innerHeight||800)/(innerWidth||360)')
        text = replace(text, 'Math.min(innerWidth/360,innerHeight/height)',
                       'Math.min((innerWidth||360)/360,(innerHeight||800)/height)')
    return text.replace('<script', '<script>' + bridge + '</script><script', 1)


def driving_demo(name, text):
    # These bindings are specific to the minified release pinned in refresh_games.py.
    if name == 'madmax':
        hook = """window.galleryObserve=()=>{
 const hero=NV, sin=Math.sin(zq), cos=Math.cos(zq);
 return {mode:Tq,speed:oe,stopped:on,charge:or,boost:Ae,cooldown:_a,width:hero?.W,
 cars:nt.filter(c=>hero && Math.hypot(c.x-hero.x,c.z-hero.z)<45).map(c=>({
   x:(c.x-hero.x)*cos+(c.z-hero.z)*sin,z:(c.x-hero.x)*sin-(c.z-hero.z)*cos,
   vx:(c.dx-hero.dx)*cos+(c.dz-hero.dz)*sin,vz:(c.dx-hero.dx)*sin-(c.dz-hero.dz)*cos,width:c.W
 }))};
};"""
    else:
        hook = """window.galleryObserve=()=>{
 const [mode,hero,heading,speed,nearest,roads,wrap,police,traffic]=[Ie,Mt,Lt,bt,OA,Zs,Fe,Fi,Pi];
 if(mode!=='play')return {mode};
 const i=nearest(hero.x,hero.z,heading);
 if(!i)return {mode,road:null};
 const ahead=i.r.ux*Math.sin(heading)-i.r.uz*Math.cos(heading)>0;
 const end=ahead?i.r.B:i.r;
 let corner=null;
 if(Math.hypot(end.x-hero.x,end.z-hero.z)<Math.max(7,speed*.62)){
  for(const r of roads)if(r!==i.r)for(const [p,a] of [[r,r.a],[r.B,r.a+Math.PI]]){
   if(Math.hypot(p.x-end.x,p.z-end.z)>2.5)continue;
   const turn=wrap(a-heading);
   if(Math.abs(turn)<Math.abs(corner??2.7))corner=turn;
  }
 }
 const sin=Math.sin(heading),cos=Math.cos(heading);
 const cars=[...police,...traffic].filter(c=>!c.dead&&Math.hypot(c.x-hero.x,c.z-hero.z)<32).map(c=>({
   x:(c.x-hero.x)*cos+(c.z-hero.z)*sin,z:(c.x-hero.x)*sin-(c.z-hero.z)*cos
 }));
 return {mode,heading,speed,cars,road:{angle:i.a,lateral:i.l,width:i.r.w,corner,error:wrap(i.a-heading)}};
};"""
    end = '})();\n/*! Bundled license information:'
    return replace(text, end, hook + end)


def west_assets(asset):
    folder = HERE / 'dead-west'
    def encoded(name):
        return base64.b64encode((folder / name).read_bytes()).decode('ascii')

    media = {'actors': encoded('actors.wasm')}
    for key, name in [('swipe', 'buttons.webp'), ('title', 'title.png'),
                      ('veil', 'veil.webp'), ('ridge', 'ridge.webp')]:
        media[key] = 'data:image/' + name.split('.')[1] + ';base64,' + encoded(name)
    assets = Path('violet-site/three-ph/hero2')
    return (asset(assets / 'dead-west.json', json.dumps(media).encode()),
            asset(assets / 'dead-west.mp3', (folder / 'samples.mp3').read_bytes()))


def west_bundle():
    return subprocess.check_output([
        str(HERE.parent / 'node_modules/.bin/esbuild'), 'dead-west/index.js',
        '--bundle', '--minify', '--target=es2020', '--global-name=DeadWest',
    ], cwd=HERE, text=True)


def install_west(source, bundle, entry, bridge):
    # Bind the new renderer to each phone's existing asset channel. The
    # opening phone is embedded inside a JS template, the gallery is HTML.
    start = source.index('function ' + entry + '(A){let ', 0, source.index('className="high-moon"'))
    end = source.index('}}}', source.index('restoreState(', start)) + 3
    mount = 'var westFile=' + bridge + ';' + bundle + 'function ' + entry + '(host){return DeadWest.highmoon(host)}'
    if entry == 'FQ':
        mount = mount.replace('\\', '\\\\').replace('`', '\\`').replace('${', '\\${')
    return replace(source, source[start:end], mount)


def github_label(home):
    # Pn is the same hand-drawn caption renderer used by both Mod subtitles.
    # Its 226-unit default viewBox clips a line longer than twelve letters.
    return replace(home, '${wa}GitHub${Ba}',
                   """${wa}${Pn("Open source on GitHub").replace("0 0 226 63","-87 18 400 45")
                   .replace('class="writing"', 'class="writing" style="width:min(52vw,220px);height:auto;stroke-width:2.25"')}${Ba}""")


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
    game, audio = west_assets(asset)
    west = west_bundle()
    hero = install_west((root / hero_path).read_text(), west, 'FQ', 'KI')
    hero = replace(hero, 'dead-west-fbb8f921c76dea2a.wasm', game)
    hero = replace(hero, 'dead-west-ec0a4837f0ef0181.mp3', audio)
    direct = install_west(direct, west, 'HC', 'DI')
    home = github_label(home)
    hero = replace(hero, 'L.srcdoc=_0;', 'L.srcdoc=_0+' + json.dumps(frame_script) + ';')
    hero_file = asset(hero_path.with_name('violet-hero.js'), hero.encode())
    if index.count(hero_path.name) != 2:
        raise ValueError('Expected matching hero preload and script')
    index = index.replace(hero_path.name, hero_file)

    direct = replace(direct, '...hg,hop:dg,highmoon:HC,', '...hg,highmoon:HC,')
    # Roadkill has no separate loading poster in the phone assets.
    direct = replace(direct, 'q.style.background=\'center / cover no-repeat', 'q.style.background=A==="hop"?"#121212":\'center / cover no-repeat')
    # The loading screen and adjacent carousel phone are separate from the game iframe.
    poster = asset(Path('arcade/madmax.webp'), (HERE / 'arcade/madmax.webp').read_bytes())
    neighbor = asset(ASSETS / 'madmax.webp', (HERE / 'arcade/madmax-neighbor.webp').read_bytes())
    direct = replace(direct, 'new URL("arcade/"+A+".webp",document.baseURI)',
                     f'new URL(A==="madmax"?"arcade/{poster}":"arcade/"+A+".webp",document.baseURI)')
    home = replace(home, 'madmax-Czt7w91q.webp', neighbor)
    games = json.loads((HERE / 'games.json').read_text())
    gallery = (HERE / 'gallery.js').read_text()
    for app in ('synth', 'sketch'):
        path = Path('arcade') / (app + '.html')
        name = asset(path, (HERE / path).read_bytes() + frame_script.encode())
        gallery = replace(gallery, '"' + path.name + '"', '"' + name + '"')
    alternate = {'arrakis-ink', 'nightshift-ink', 'deadair-blue', 'mulholland-dunes'}
    for key, release in games.items():
        path = Path('arcade') / (key + '.html')
        data = (HERE / path).read_bytes()
        if sha256(data).hexdigest() != release['sha256']:
            raise ValueError('Release checksum mismatch: ' + path.name)
        if key in ('chess', 'midnight-chess'):
            embed = '<script>' + (HERE / 'embed.js').read_text() + '</script>'
            text = replace(data.decode(), '</body>', embed + '</body>')
            name = asset(path, (text + frame_script).encode())
            gallery = replace(gallery, '"' + path.name + '"', '"' + name + '"')
            continue

        text = replace(data.decode(), "+(script.dataset.top || 4)",
                       "Math.max(21, +(script.dataset.top || 4))")
        name = asset(path, (game_frame(key, text) + frame_script).encode())
        if key in alternate:
            gallery = replace(gallery, '"' + path.name + '"', '"' + name + '"')
        elif key == 'hop':
            direct = replace(direct, 'var lg={', 'var lg={' + key + ':"' + name + '",')
        else:
            old, = re.findall(r'"(' + key + r'-[a-f0-9]{10}\.html)"', direct)
            direct = replace(direct, old, name)
    direct = replace(direct, 'M.galleryRobot&&I?.contentWindow?.postMessage({type:i,x:M.clientX,y:M.clientY},"*")',
                     '''(M.galleryRobot||M.isTrusted&&I?.hasAttribute("data-viewport-adjusted"))&&
                     I?.contentWindow?.postMessage({type:i,x:M.clientX,y:M.clientY,galleryInput:M.isTrusted},"*")''')
    frames = (HERE / 'frames.js').read_text()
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
    mod_css = asset(ASSETS / 'mod.css', (HERE / 'mod.css').read_bytes())
    index = replace(index, '</head>', f'<link rel="stylesheet" href="/{ASSETS}/{mod_css}"></head>')

    # Install the parent listener before any phones mount. Leave the chapter assets intact.
    home = (HERE / 'phone-frame.js').read_bytes() + b';\n' + home.encode()
    index = replace(index, 'home-1331d0188cd7.js', asset(ASSETS / 'home.js', home))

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
