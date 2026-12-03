// Study a reference page: viewport pictures while scrolling, and a measured summary of its type, colour, radii and motion.
//
//   node tools/refs.mjs <name> <url> [--size 1440x900] [--max 14]
//
// Writes research/refs/<name>/NN.jpg and research/refs/<name>/styles.json. Reads public pages only; nothing is sent.
import { spawn } from 'node:child_process';
import { writeFile, mkdir } from 'node:fs/promises';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { tmpdir } from 'node:os';

const a = process.argv.slice(2), name = a[0], url = a[1];
const opt = (n, d) => { const i = a.indexOf(`--${n}`); return i >= 0 ? a[i + 1] : d; };
const [W, H] = opt('size', '1440x900').split('x').map(Number), MAX = +opt('max', 14);
const root = resolve(dirname(fileURLToPath(import.meta.url)), '..', 'research', 'refs', name);
await mkdir(root, { recursive: true });
const PORT = 9400 + Math.floor(Math.random() * 300), CHROME = process.env.CHROME || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const chrome = spawn(CHROME, ['--headless=new', `--remote-debugging-port=${PORT}`, `--window-size=${W},${H}`, '--hide-scrollbars', '--no-first-run', `--user-data-dir=${resolve(tmpdir(), 'violet-refs-chrome-' + PORT)}`, 'about:blank'], { stdio: 'ignore' });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let tabs; for (let i = 0; i < 60; i++) { try { tabs = await (await fetch(`http://127.0.0.1:${PORT}/json`)).json(); break; } catch { await sleep(250); } }
const ws = new WebSocket(tabs.find((t) => t.type === 'page').webSocketDebuggerUrl); await new Promise((r) => (ws.onopen = r));
let id = 0; const pending = new Map(); ws.onmessage = (e) => { const m = JSON.parse(e.data); if (m.id && pending.has(m.id)) { pending.get(m.id)(m.result || m); pending.delete(m.id); } };
const send = (method, params = {}) => new Promise((r) => { const i = ++id; pending.set(i, r); ws.send(JSON.stringify({ id: i, method, params })); });
const run = async (expression) => { const r = await send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true }); if (r.exceptionDetails) console.log('in the page:', r.exceptionDetails.exception?.description || r.exceptionDetails.text); return r.result?.value; };
await send('Page.enable'); await send('Runtime.enable'); await send('Emulation.setFocusEmulationEnabled', { enabled: true });
await send('Emulation.setDeviceMetricsOverride', { width: W, height: H, deviceScaleFactor: 1, mobile: false });
await send('Page.navigate', { url }); await sleep(6000);

const total = await run('Math.max(document.documentElement.scrollHeight, document.body.scrollHeight)');
const steps = Math.min(MAX, Math.max(1, Math.ceil(total / H)));
const stride = steps > 1 ? (total - H) / (steps - 1) : 0;
for (let i = 0; i < steps; i++) {
  await run(`window.scrollTo(0, ${Math.round(i * stride)})`); await sleep(1400);
  const shot = await send('Page.captureScreenshot', { format: 'jpeg', quality: 62 });
  await writeFile(resolve(root, String(i).padStart(2, '0') + '.jpg'), Buffer.from(shot.data, 'base64'));
}
await run('window.scrollTo(0,0)');

const styles = await run(`(() => {
  const vis = (el) => { const r = el.getBoundingClientRect(); return r.width > 0 && r.height > 0; };
  const text = {}, fam = {}, radii = {}, bgs = {}, inks = {};
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  let n; while ((n = walker.nextNode())) {
    const t = n.nodeValue.trim(); if (t.length < 2) continue; const el = n.parentElement; if (!el || !vis(el)) continue;
    const s = getComputedStyle(el); if (s.visibility === 'hidden' || s.display === 'none') continue;
    const key = [s.fontFamily.split(',')[0].replace(/"/g, ''), s.fontSize, s.fontWeight, s.lineHeight, s.letterSpacing, s.textTransform].join(' | ');
    (text[key] ||= { n: 0, chars: 0, sample: t.slice(0, 60), tag: el.tagName.toLowerCase() }); text[key].n++; text[key].chars += t.length;
    fam[s.fontFamily] = (fam[s.fontFamily] || 0) + t.length; inks[s.color] = (inks[s.color] || 0) + t.length;
  }
  for (const el of document.querySelectorAll('body *')) {
    if (!vis(el)) continue; const s = getComputedStyle(el), r = el.getBoundingClientRect();
    if (s.borderRadius !== '0px' && r.width > 30) radii[s.borderRadius] = (radii[s.borderRadius] || 0) + 1;
    if (s.backgroundColor !== 'rgba(0, 0, 0, 0)' && r.width * r.height > 40000) bgs[s.backgroundColor] = (bgs[s.backgroundColor] || 0) + Math.round(r.width * r.height / 1000);
  }
  const eases = {}, durs = {}, kf = [], media = new Set();
  for (const sh of document.styleSheets) { let rules; try { rules = sh.cssRules; } catch { continue; }
    const visit = (rs) => { for (const r of rs) {
      if (r.cssRules && r.media) { media.add(r.media.mediaText); visit(r.cssRules); continue; }
      if (r.type === 7) { kf.push(r.name); continue; }
      if (r.cssRules) { visit(r.cssRules); continue; }
      const st = r.style; if (!st) continue;
      for (const p of ['transition', 'transition-timing-function', 'animation', 'animation-timing-function']) { const v = st.getPropertyValue(p); if (!v) continue;
        for (const m of v.match(/cubic-bezier\\([^)]*\\)|ease-in-out|ease-out|ease-in|linear|ease/g) || []) eases[m] = (eases[m] || 0) + 1;
        for (const m of v.match(/[\\d.]+m?s/g) || []) durs[m] = (durs[m] || 0) + 1; }
    } }; visit(rules); }
  const top = (o, k = 14) => Object.entries(o).sort((x, y) => (y[1].chars ?? y[1]) - (x[1].chars ?? x[1])).slice(0, k);
  const bodyS = getComputedStyle(document.body);
  return { title: document.title, height: document.documentElement.scrollHeight, body: { bg: bodyS.backgroundColor, color: bodyS.color, font: bodyS.fontFamily },
    text: top(text, 26), families: top(fam, 6), inks: top(inks, 8), backgrounds: top(bgs, 10), radii: top(radii, 10), eases: top(eases, 12), durations: top(durs, 12),
    keyframes: kf.slice(0, 40), media: [...media].slice(0, 30),
    libs: { gsap: !!window.gsap, three: !!window.THREE, lenis: !!window.Lenis || !!document.querySelector('.lenis'), canvas: document.querySelectorAll('canvas').length, video: document.querySelectorAll('video').length, sticky: [...document.querySelectorAll('body *')].filter((e) => getComputedStyle(e).position === 'sticky').length },
    sections: [...document.querySelectorAll('section, main > div, main > *')].slice(0, 40).map((s) => { const r = s.getBoundingClientRect(); return [s.tagName.toLowerCase() + (s.className && typeof s.className === 'string' ? '.' + s.className.split(' ').slice(0, 2).join('.') : ''), Math.round(r.height), getComputedStyle(s).backgroundColor, (s.querySelector('h1,h2,h3')?.textContent || '').trim().slice(0, 50)]; }) };
})()`);
await writeFile(resolve(root, 'styles.json'), JSON.stringify(styles, null, 1));
console.log(name, 'height', total, 'shots', steps);
ws.close(); chrome.kill();
