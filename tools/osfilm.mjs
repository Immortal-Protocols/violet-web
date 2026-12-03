// A film of the system in use, for the handset's screen on the site: drives the reference (Faceplate, localhost:4410)
// in headless Chrome at 720 × 1600. A still takes about 50 ms to take, so the page's clocks are slowed K times while
// it is filmed and the stills are named by the system's own time: the film then has about 60 pictures a second.  node tools/osfilm.mjs  →  research/osfilm/*.jpg
// then:  swift tools/encode.swift research/osfilm public/film/os.mp4 30
import { spawn } from 'node:child_process';
import { writeFile, mkdir, rm } from 'node:fs/promises';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { tmpdir } from 'node:os';
const out = resolve(dirname(fileURLToPath(import.meta.url)), '..', 'research', 'osfilm'); await rm(out, { recursive: true, force: true }); await mkdir(out, { recursive: true });
const PORT = 9930, CHROME = process.env.CHROME || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const chrome = spawn(CHROME, ['--headless=new', `--remote-debugging-port=${PORT}`, '--window-size=360,800', '--hide-scrollbars', '--no-first-run', '--autoplay-policy=no-user-gesture-required', `--user-data-dir=${resolve(tmpdir(), 'violet-osfilm')}`, 'about:blank'], { stdio: 'ignore' });
const K = 3, wait = (ms) => new Promise((r) => setTimeout(r, ms)), sleep = (ms) => wait(ms * (slow ? K : 1)); let slow = false;
let tabs; for (let i = 0; i < 60; i++) { try { tabs = await (await fetch(`http://127.0.0.1:${PORT}/json`)).json(); break; } catch { await sleep(250); } }
const ws = new WebSocket(tabs.find((t) => t.type === 'page').webSocketDebuggerUrl); await new Promise((r) => (ws.onopen = r));
let id = 0, n = 0, t0 = 0, rec = false; const pending = new Map(), writes = [];
const send = (method, params = {}) => new Promise((r) => { const i = ++id; pending.set(i, r); ws.send(JSON.stringify({ id: i, method, params })); });
ws.onmessage = (e) => { const m = JSON.parse(e.data); if (m.id && pending.has(m.id)) { pending.get(m.id)(m.result || m); pending.delete(m.id); }
  if (m.method === 'Page.screencastFrame') { send('Page.screencastFrameAck', { sessionId: m.params.sessionId }); if (!rec) return; const ts = m.params.metadata.timestamp * 1000; if (!t0) t0 = ts; writes.push(writeFile(resolve(out, `${String(Math.round(ts - t0)).padStart(6, '0')}.jpg`), Buffer.from(m.params.data, 'base64'))); n++; } };
const run = (expression) => send('Runtime.evaluate', { expression, awaitPromise: true });
const click = (sel, i = 0) => run(`document.querySelectorAll(${JSON.stringify(sel)})[${i}]?.click()`);
const esc = () => run(`window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true })); document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }))`);
await send('Page.enable'); await send('Runtime.enable'); await send('Emulation.setFocusEmulationEnabled', { enabled: true });
await send('Emulation.setDeviceMetricsOverride', { width: 360, height: 800, deviceScaleFactor: 2, mobile: true });
await send('Page.addScriptToEvaluateOnNewDocument', { source: `if (navigator.mediaDevices) navigator.mediaDevices.getUserMedia = () => Promise.reject(new Error("no microphone"));
  (() => { const K = ${K}, pn = performance.now.bind(performance), p0 = pn(), dn = Date.now.bind(Date), d0 = dn(), raf = requestAnimationFrame.bind(window), st = setTimeout.bind(window), si = setInterval.bind(window);
    performance.now = () => p0 + (pn() - p0) / K; window.requestAnimationFrame = (cb) => raf(() => cb(performance.now())); window.setTimeout = (fn, ms = 0, ...a) => st(fn, ms * K, ...a); window.setInterval = (fn, ms = 0, ...a) => si(fn, ms * K, ...a); })();` });
await send('Animation.enable'); await send('Animation.setPlaybackRate', { playbackRate: 1 / K });
await send('Page.navigate', { url: 'http://localhost:4410/os/?frame=1' }); await wait(9000);
slow = true; rec = true; const start = performance.now();
const loop = (async () => { while (rec) { const t = (performance.now() - start) / K, shot = await send('Page.captureScreenshot', { format: 'jpeg', quality: 86, optimizeForSpeed: true }); writes.push(writeFile(resolve(out, `${String(Math.round(t)).padStart(6, '0')}.jpg`), Buffer.from(shot.data, 'base64'))); n++; } })();
// the film opens with Home's tiles arriving one after another: a short rise and growth on the system's own ease-out
await run(`(() => { const st = document.createElement('style'); st.id = 'vin'; st.textContent = '@keyframes vin { from { opacity: 0; transform: translateY(38px) scale(.88); } } fp-app { animation: vin 620ms cubic-bezier(.2,0,0,1) both; }'; document.head.append(st); [...document.querySelectorAll('fp-app')].forEach((el, i) => { el.style.animationDelay = (80 + i * 60) + 'ms'; }); })()`);
await sleep(2100); await run(`document.getElementById('vin')?.remove(); document.querySelectorAll('fp-app').forEach((el) => { el.style.animationDelay = ''; })`);
await click('fp-app[data-id="music"]'); await sleep(1700);
await click('.os-app [data-genre]', 3); await sleep(1500);
await esc(); await sleep(1100);
await click('fp-app[data-id="store"]'); await sleep(1500);
await click('.os-app .st-item[data-id="weather"] [data-key]'); await sleep(2300);
await esc(); await sleep(1100);
await click('fp-app[data-id="calculator"]'); await sleep(1300);
for (const k of ['7', '×', '6', '=']) { await run(`[...document.querySelectorAll('.os-app fp-button, .os-app button')].find((b) => (b.textContent || b.getAttribute('label') || '').trim() === ${JSON.stringify(k)})?.click()`); await sleep(260); }
await sleep(700); await esc(); await sleep(1200);
rec = false; await loop; await Promise.all(writes);
console.log(n, 'frames in', ((performance.now()) | 0), 'ms; span', Math.round((await import('node:fs')).readdirSync(out).sort().pop().slice(0, 6) / 1000), 's');
ws.close(); chrome.kill();
