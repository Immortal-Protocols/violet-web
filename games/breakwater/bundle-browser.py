from pathlib import Path
import os
base=Path(__file__).resolve().parent
out=base/'dist'/'Breakwater.html'
# Hand-lettered 1990s arcade marquee, cut from solid angular strokes.
forms={
'B':(34,'M0 0H26L33 7V18L29 22L33 26V39L26 46H0ZM10 9V18H21L23 16V11L21 9ZM10 27V37H21L23 35V29L21 27Z'),
'R':(35,'M0 0H26L33 7V22L26 29L35 46H23L15 30H10V46H0ZM10 9V21H20L23 18V12L20 9Z'),
'E':(30,'M0 0H30V9H10V18H26V27H10V37H30V46H0Z'),
'A':(37,'M10 0H26L37 46H26L24 36H12L10 46H0ZM14 27H22L18 9Z'),
'K':(36,'M0 0H10V19L23 0H36L20 22L35 46H22L11 28L10 30V46H0Z'),
'W':(48,'M0 0H11L14 28L19 8H28L33 28L36 0H47L40 46H28L23 27L19 46H7Z'),
'T':(34,'M0 0H34V10H22V46H12V10H0Z')}
bevel=[];x=0
for c in 'BREAKWATER':
 w,d=forms[c];bevel.append(f'<path transform="translate({x} 0)" d="{d}"/>');x+=w+2
paths=''.join(bevel)
logo=f'''<svg class="marquee" role="img" aria-label="Breakwater" viewBox="-13 -4 {x+21} 66" xmlns="http://www.w3.org/2000/svg"><defs><linearGradient id="metal" x2="0" y2="1" gradientUnits="objectBoundingBox"><stop stop-color="#fff9db"/><stop offset=".45" stop-color="#ffdf80"/><stop offset=".46" stop-color="#ffc657"/><stop offset="1" stop-color="#efa03e"/></linearGradient><g id="letters" fill-rule="evenodd">{paths}</g></defs><g transform="skewX(-10)"><path d="M7 53H{x-8}L{x-33} 58H24Z" fill="#ef9a40" stroke="#273034" stroke-width="2"/><use href="#letters" transform="translate(0 4)" fill="#ae5136" stroke="#202b30" stroke-width="5" stroke-linejoin="round"/><use href="#letters" fill="url(#metal)" stroke="#6b4636" stroke-width="1.5" paint-order="stroke fill"/></g></svg>'''
text=(base/'shell.html').read_text().replace('<!--WORDMARK-->',logo)
for token,name in [('ART','art.js'),('ENGINE','engine.js'),('SHELL','browser.js')]:
 text=text.replace('/*__'+token+'__*/',(base/name).read_text())
out.parent.mkdir(exist_ok=True)
out.write_text(text)
print(out.name, out.stat().st_size,'bytes')
