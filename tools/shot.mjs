// Pictures of the site at chosen places: node tools/shot.mjs <name> [--size 1440x900] [--at "q0,q1,q2.5,#proof,#order"] [--wait 1600] [--scale 1]
// A number is a place in the story (0 = opening, 1 = first chapter…); #id is a section. Writes research/shots/<name>-NN.jpg and a sheet.
import { spawn, execFileSync } from 'node:child_process';
import { writeFile, mkdir } from 'node:fs/promises';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { tmpdir } from 'node:os';
const a = process.argv.slice(2), name = a[0], opt = (n, d) => { const i = a.indexOf(`--${n}`); return i >= 0 ? a[i + 1] : d; };
const [W, H] = opt('size', '1440x900').split('x').map(Number), wait = +opt('wait', 1600), at = ((v) => v.split(v.includes('|') ? '|' : ','))(opt('at', '0,1,2,3,4,5')), scale = +opt('scale', 1), url = opt('url', 'http://localhost:4420/') + (opt('look', '') ? '?' + opt('look', '') : '');
const root = resolve(dirname(fileURLToPath(import.meta.url)), '..', 'research', 'shots'); await mkdir(root, { recursive: true });
const PORT = 9700 + Math.floor(Math.random() * 200), CHROME = process.env.CHROME || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const chrome = spawn(CHROME, ['--headless=new', `--remote-debugging-port=${PORT}`, `--window-size=${W},${H}`, '--hide-scrollbars', '--no-first-run', '--enable-unsafe-swiftshader', `--user-data-dir=${resolve(tmpdir(), 'violet-shot-' + PORT)}`, 'about:blank'], { stdio: 'ignore' });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let tabs; for (let i = 0; i < 60; i++) { try { tabs = await (await fetch(`http://127.0.0.1:${PORT}/json`)).json(); break; } catch { await sleep(250); } }
const ws = new WebSocket(tabs.find((t) => t.type === 'page').webSocketDebuggerUrl); await new Promise((r) => (ws.onopen = r));
let id = 0; const pending = new Map(), errors = [];
ws.onmessage = (e) => { const m = JSON.parse(e.data); if (m.id && pending.has(m.id)) { pending.get(m.id)(m.result || m); pending.delete(m.id); } if (m.method === 'Runtime.exceptionThrown') errors.push(m.params.exceptionDetails.exception?.description || m.params.exceptionDetails.text); if (m.method === 'Runtime.consoleAPICalled' && m.params.type === 'error') errors.push(m.params.args.map((x) => x.value || x.description).join(' ')); };
const send = (method, params = {}) => new Promise((r) => { const i = ++id; pending.set(i, r); ws.send(JSON.stringify({ id: i, method, params })); });
const run = async (expression) => (await send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true })).result?.value;
await send('Page.enable'); await send('Runtime.enable'); await send('Emulation.setFocusEmulationEnabled', { enabled: true });
await send('Emulation.setDeviceMetricsOverride', { width: W, height: H, deviceScaleFactor: scale, mobile: W < 700 });
await send('Page.navigate', { url }); await sleep(3200);
const files = [];
for (let i = 0; i < at.length; i++) {
  const p = at[i];
  if (p.startsWith('!')) await run(p.slice(1));
  else if (p.startsWith('#')) await run(`document.querySelector('${p}').scrollIntoView({ behavior: 'instant', block: 'start' })`);
  else await run(`(() => { const s = document.querySelector('#story'), n = s.querySelectorAll('[data-ch]').length; scrollTo({ top: s.offsetTop + (${+p} / (n - 1)) * (s.offsetHeight - innerHeight), behavior: 'instant' }); })()`);
  await sleep(wait); await run(`document.querySelectorAll('vite-error-overlay').forEach((e) => e.remove())`);
  const shot = await send('Page.captureScreenshot', { format: 'jpeg', quality: 78 }), f = resolve(root, `${name}-${String(i).padStart(2, '0')}.jpg`);
  await writeFile(f, Buffer.from(shot.data, 'base64')); files.push(f);
}
if (errors.length) console.log('errors in the page:\n' + errors.join('\n'));
ws.close(); chrome.kill();
const cols = +opt('cols', W < 700 ? 6 : 2);
execFileSync('python3', ['-c', `
import sys
from PIL import Image
fs=sys.argv[2:]; cols=int(sys.argv[1]); ims=[Image.open(f) for f in fs]; w=${W < 700 ? 300 : 720}; h=int(ims[0].height*w/ims[0].width); rows=-(-len(ims)//cols)
sheet=Image.new('RGB',(cols*w+(cols-1)*6, rows*h+(rows-1)*6),(255,0,80))
for i,im in enumerate(ims): sheet.paste(im.resize((w,h),Image.LANCZOS),((i%cols)*(w+6),(i//cols)*(h+6)))
sheet.save(fs[0].rsplit('-',1)[0]+'-sheet.jpg',quality=80)
`, String(cols), ...files]);
console.log(name, files.length, 'pictures');
