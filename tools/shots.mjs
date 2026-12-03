// The stills of the handset for the page: opens the studio (studio.html) once for each and keeps what it renders.
// node tools/shots.mjs [name …]   →  public/shots/<name>.webp   (the dev server must be running on 4420)
import { spawn } from 'node:child_process';
import { writeFile, mkdir } from 'node:fs/promises';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { tmpdir } from 'node:os';
const names = process.argv.slice(2).length ? process.argv.slice(2) : ['back', 'front', 'agent', 'inside', 'apart', 'scan', 'camera', 'edge'];
const out = resolve(dirname(fileURLToPath(import.meta.url)), '..', 'public', 'shots'); await mkdir(out, { recursive: true });
const PORT = 9500 + Math.floor(Math.random() * 300), CHROME = process.env.CHROME || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const chrome = spawn(CHROME, ['--headless=new', `--remote-debugging-port=${PORT}`, '--window-size=800,1000', '--hide-scrollbars', '--no-first-run', '--enable-unsafe-swiftshader', `--user-data-dir=${resolve(tmpdir(), 'violet-studio-' + PORT)}`, 'about:blank'], { stdio: 'ignore' });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let tabs; for (let i = 0; i < 60; i++) { try { tabs = await (await fetch(`http://127.0.0.1:${PORT}/json`)).json(); break; } catch { await sleep(250); } }
const ws = new WebSocket(tabs.find((t) => t.type === 'page').webSocketDebuggerUrl); await new Promise((r) => (ws.onopen = r));
let id = 0; const pending = new Map(), errors = [];
ws.onmessage = (e) => { const m = JSON.parse(e.data); if (m.id && pending.has(m.id)) { pending.get(m.id)(m.result || m); pending.delete(m.id); } if (m.method === 'Runtime.exceptionThrown') errors.push(m.params.exceptionDetails.exception?.description || m.params.exceptionDetails.text); };
const send = (method, params = {}) => new Promise((r) => { const i = ++id; pending.set(i, r); ws.send(JSON.stringify({ id: i, method, params })); });
await send('Page.enable'); await send('Runtime.enable');
for (const n of names) {
  await send('Page.navigate', { url: `http://localhost:4420/studio.html?shot=${n}` }); let data = null;
  for (let i = 0; i < 120 && !data; i++) { await sleep(500); data = (await send('Runtime.evaluate', { expression: 'window.__shot || null', returnByValue: true })).result?.value; }
  if (!data) { console.log(n, 'did not finish', errors.slice(-2).join(' | ')); continue; }
  const buf = Buffer.from(data.split(',')[1], 'base64'); await writeFile(resolve(out, `${n}.webp`), buf); console.log(n, Math.round(buf.length / 1024), 'kB');
}
ws.close(); chrome.kill();
