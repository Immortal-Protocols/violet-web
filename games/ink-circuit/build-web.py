from pathlib import Path
import base64, json
root = Path(__file__).resolve().parent
target = root/'dist'/'Ink-Circuit.html'
target.parent.mkdir(parents=True, exist_ok=True)
edition = root/'ink'
samples = json.loads((edition / 'samples.json').read_text())
INK_MODULES = (
    'ink/config.js',
    'ink/buntstift.js',
    'ink/stage-art.js',
    'ink/stages.js',
    'ink/manga-fx.js',
    'ink/ai.js',
    'ink/progression.js',
    'ink/levels.js',
    'ink/training.js',
    'ink/ui.js',
    'ink/vector-render.js',
)
art = INK_MODULES
scripts = [(root / name).read_text() for name in ('sound.js',*art,'game.js','browser.js')]
scripts[0] = scripts[0].replace('/*SAMPLE_TABLE*/',json.dumps(samples,separators=(',',':')))
sfx_bank_path = root / 'ink/sfx-bank.js'
use_ink_foley = sfx_bank_path.exists()
sfx_bank_tag = ('<script id="ww-sfx-bank">\n' + sfx_bank_path.read_text() + '\n</script>\n') if use_ink_foley else ''
bank = '' if use_ink_foley else base64.b64encode((edition / 'audio.bin').read_bytes()).decode()
content = '<script id="ww-audio" type="application/octet-stream">'+bank+'</script>\n<script>\n'+'\n'.join(scripts)+'\n</script>'
shell=(root / 'game.html').read_text()
# Fonts are optional in the source edition.
fonts_css = ''
for name, filename in [('InkRye','Rye-Regular.ttf'),('InkCondensed','BarlowCondensed-Bold.ttf')]:
    font = edition/'source'/'fonts'/filename
    if font.is_file():
        data = base64.b64encode(font.read_bytes()).decode()
        fonts_css += '@font-face{font-family:"'+name+'";src:url(data:font/ttf;base64,'+data+');font-weight:400 900}'
shell=shell.replace('/*WW_FONTS*/',fonts_css)
shell=shell.replace('<!--WW_SFX_BANK-->\n',sfx_bank_tag).replace('<!--WW_SFX_BANK-->',sfx_bank_tag)
target.write_text(shell.replace('<!--WW_SCRIPTS-->',content))
