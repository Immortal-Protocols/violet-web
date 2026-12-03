// A film of an app being made, for the handset's screen on the site (the same way of filming as osfilm.mjs): drives the reference (Faceplate, localhost:4410)
// in headless Chrome at 720 × 1600. A still takes about 50 ms to take, so the page's clocks are slowed K times while
// it is filmed and the stills are named by the system's own time: the film then has about 60 pictures a second.  node tools/osfilm.mjs  →  research/osfilm/*.jpg
// then:  swift tools/encode.swift research/osfilm public/film/os.mp4 30
import { spawn } from 'node:child_process';
import { writeFile, mkdir, rm } from 'node:fs/promises';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { tmpdir } from 'node:os';
const [ID = 'scorekeeper', TEXT = 'Make me a simple scorekeeper', NAME = 'Scorekeeper', DIR = 'buildfilm'] = process.argv.slice(2);
const out = resolve(dirname(fileURLToPath(import.meta.url)), '..', 'research', DIR); await rm(out, { recursive: true, force: true }); await mkdir(out, { recursive: true });
const PORT = 9931 + Math.floor(Math.random() * 40), CHROME = process.env.CHROME || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const chrome = spawn(CHROME, ['--headless=new', `--remote-debugging-port=${PORT}`, '--window-size=360,800', '--hide-scrollbars', '--no-first-run', '--autoplay-policy=no-user-gesture-required', `--user-data-dir=${resolve(tmpdir(), 'violet-buildfilm-' + Date.now())}`, 'about:blank'], { stdio: 'ignore' });
const K = 3, wait = (ms) => new Promise((r) => setTimeout(r, ms)), sleep = (ms) => wait(ms * (slow ? K : 1)); let slow = false;
let tabs; for (let i = 0; i < 60; i++) { try { tabs = await (await fetch(`http://127.0.0.1:${PORT}/json`)).json(); break; } catch { await sleep(250); } }
const ws = new WebSocket(tabs.find((t) => t.type === 'page').webSocketDebuggerUrl); await new Promise((r) => (ws.onopen = r));
let id = 0, n = 0, t0 = 0, rec = false; const pending = new Map(), writes = [];
const send = (method, params = {}) => new Promise((r) => { const i = ++id; pending.set(i, r); ws.send(JSON.stringify({ id: i, method, params })); });
ws.onmessage = (e) => { const m = JSON.parse(e.data); if (m.id && pending.has(m.id)) { pending.get(m.id)(m.result || m); pending.delete(m.id); }
  if (m.method === 'Fetch.requestPaused') { (async () => { const r = await send('Fetch.getResponseBody', { requestId: m.params.requestId }), src = (r.base64Encoded ? Buffer.from(r.body, 'base64').toString('utf8') : r.body) + '\n;try { window.__os = os; window.__agent = agent; } catch (e) { console.log(e); }\n'; await send('Fetch.fulfillRequest', { requestId: m.params.requestId, responseCode: 200, responseHeaders: [{ name: 'content-type', value: 'text/javascript' }], body: Buffer.from(src).toString('base64') }); })(); }
  if (m.method === 'Page.screencastFrame') { send('Page.screencastFrameAck', { sessionId: m.params.sessionId }); if (!rec) return; const ts = m.params.metadata.timestamp * 1000; if (!t0) t0 = ts; writes.push(writeFile(resolve(out, `${String(Math.round(ts - t0)).padStart(6, '0')}.jpg`), Buffer.from(m.params.data, 'base64'))); n++; } };
const run = (expression) => send('Runtime.evaluate', { expression, awaitPromise: true });
const click = (sel, i = 0) => run(`document.querySelectorAll(${JSON.stringify(sel)})[${i}]?.click()`);
const esc = () => run(`window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true })); document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }))`);
await send('Page.enable'); await send('Runtime.enable'); await send('Emulation.setFocusEmulationEnabled', { enabled: true });
await send('Emulation.setDeviceMetricsOverride', { width: 360, height: 800, deviceScaleFactor: 2, mobile: true });
await send('Page.addScriptToEvaluateOnNewDocument', { source: `if (navigator.mediaDevices) navigator.mediaDevices.getUserMedia = () => Promise.reject(new Error("no microphone"));
  (() => { const K = ${K}, pn = performance.now.bind(performance), p0 = pn(), dn = Date.now.bind(Date), d0 = dn(), raf = requestAnimationFrame.bind(window), st = setTimeout.bind(window), si = setInterval.bind(window);
    performance.now = () => p0 + (pn() - p0) / K; window.requestAnimationFrame = (cb) => raf(() => cb(performance.now())); window.setTimeout = (fn, ms = 0, ...a) => st(fn, ms * K, ...a); window.setInterval = (fn, ms = 0, ...a) => si(fn, ms * K, ...a); })();` });
await send('Fetch.enable', { patterns: [{ urlPattern: '*/os/shell.js*', requestStage: 'Response' }] });
await send('Animation.enable'); await send('Animation.setPlaybackRate', { playbackRate: 1 / K });
await send('Page.navigate', { url: 'http://localhost:4410/os/?frame=1' }); await wait(9000);
const has = (await send('Runtime.evaluate', { expression: 'typeof window.__os + " " + typeof window.__agent', returnByValue: true })).result?.value; console.log('handles:', has);
slow = true; rec = true; const start = performance.now();
const loop = (async () => { while (rec) { const t = (performance.now() - start) / K, shot = await send('Page.captureScreenshot', { format: 'jpeg', quality: 86, optimizeForSpeed: true }); writes.push(writeFile(resolve(out, `${String(Math.round(t)).padStart(6, '0')}.jpg`), Buffer.from(shot.data, 'base64'))); n++; } })();
await sleep(900);
// the request is made in words; the agent takes it and works (it is held at its work for as long as a build takes)
await run(`window.__agent.ask(${JSON.stringify(TEXT)}); setTimeout(() => { window.__let = window.__agent.work(); }, 700)`); await sleep(12600);
await run(`window.__let && window.__let()`); await sleep(350); await esc(); await sleep(900);
// it is installed: its tile arrives on Home
await run(`window.__os.install(${JSON.stringify(ID)}); window.__os.notify && window.__os.notify({ heading: ${JSON.stringify(NAME)}, message: 'is on Home', duration: 2600 })`); await sleep(7200);
rec = false; await loop; await Promise.all(writes);
console.log(n, 'frames; span', Math.round((await import('node:fs')).readdirSync(out).sort().pop().slice(0, 6) / 1000), 's');
ws.close(); chrome.kill();
