"""Update the phone renderer and browser games on the static tellviolet.com homepage."""
import argparse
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

    # Keep the homepage's Dead West renderer, eight-gun rack and robot controls.
    # This shell is specific to the gallery. The build-a-game phone owns its title.
    direct = replace(direct, '...hg,hop:dg,highmoon:HC,', '...hg,highmoon:HC,')
    direct = replace(direct, 'J=qC(B.cue),T=!0,k&&TA()',
                     'J=qC(B.cue),J.action(1),T=!0,k&&TA()')
    # Leaving the carousel blurs the canvas and pauses the engine. Continue the
    # same ride on re-entry without changing pause behavior on the active card.
    direct = replace(direct, 'function Uq(){k||(k=!0,aq(),Y(),r.observe(V),N(),',
                     'function Uq(){k||(k=!0,aq(),Y(),r.observe(V),N(),T&&L()==="pause"&&J.action(9),')
    # Let visitor gestures unlock the original soundtrack. Robot actions stay silent.
    direct = replace(direct, 'document.querySelector("[data-gallery-apps]")||globalThis.__galleryRobotActive',
                     'globalThis.__heroAway||document.hidden||globalThis.__galleryRobotActive')
    direct = replace(direct, 'BA.preventDefault(),q.focus({preventScroll:!0}),BA.isTrusted&&q.setPointerCapture(BA.pointerId)',
                     'BA.preventDefault(),BA.isTrusted&&(q.focus({preventScroll:!0}),q.setPointerCapture(BA.pointerId))')
    # Roadkill has no separate loading poster in the phone assets.
    direct = replace(direct, 'q.style.background=\'center / cover no-repeat', 'q.style.background=A==="hop"?"#121212":\'center / cover no-repeat')
    games = json.loads((HERE / 'games.json').read_text())
    standalone = {'arrakis-ink', 'chess', 'midnight-chess', 'nightshift-ink',
                  'deadair-blue', 'mulholland-dunes'}
    for key, release in games.items():
        path = Path('arcade') / (key + '.html')
        data = (HERE / path).read_bytes()
        if sha256(data).hexdigest() != release['sha256']:
            raise ValueError('Release checksum mismatch: ' + path.name)
        if key in standalone:
            # Keep alternate releases playable outside the phone with their own controls.
            asset(path, data)
            continue

        text = replace(data.decode(), "+(script.dataset.top || 4)",
                       "Math.max(21, +(script.dataset.top || 4))")
        name = asset(path, (game_frame(key, text) + frame_script).encode())
        if key == 'hop':
            direct = replace(direct, 'var lg={', 'var lg={' + key + ':"' + name + '",')
        else:
            old, = re.findall(r'"(' + key + r'-[a-f0-9]{10}\.html)"', direct)
            direct = replace(direct, old, name)
    direct = replace(direct, 'M.galleryRobot&&I?.contentWindow?.postMessage({type:i,x:M.clientX,y:M.clientY},"*")',
                     '''(M.galleryRobot||M.isTrusted&&I?.hasAttribute("data-viewport-adjusted"))&&
                     I?.contentWindow?.postMessage({type:i,x:M.clientX,y:M.clientY,galleryInput:M.isTrusted},"*")''')
    home = replace(home, 'direct-4ab07a8dfa84.txt', asset(ASSETS / 'direct.txt', direct.encode()))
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
