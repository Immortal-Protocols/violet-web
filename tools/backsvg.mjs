// A back drawing as an SVG: node tools/backsvg.mjs ridges  →  exports/back-ridges.svg
// Runs the drawing's own code against a pen that writes paths instead of pixels.
import { writeFileSync } from 'node:fs';
import { DESIGNS, TW, TH, PLATE, RINGS } from '../src/model.js';
const id = process.argv[2] || 'ridges', d = DESIGNS.find((x) => x.id === id); if (!d) throw new Error('no drawing ' + id);
const out = []; let path = '', f = (n) => +n.toFixed(2);
const c = { lineWidth: 1, strokeStyle: '#fff', fillStyle: '#000', lineCap: 'butt', lineJoin: 'miter', font: '', save() {}, restore() {}, setLineDash() {}, translate() {}, rotate() {},
  beginPath() { path = ''; }, moveTo(x, y) { path += `M${f(x)} ${f(y)}`; }, lineTo(x, y) { path += `L${f(x)} ${f(y)}`; }, closePath() { path += 'Z'; },
  arc(x, y, r) { path += `M${f(x + r)} ${f(y)}A${f(r)} ${f(r)} 0 1 0 ${f(x - r)} ${f(y)}A${f(r)} ${f(r)} 0 1 0 ${f(x + r)} ${f(y)}Z`; },
  fill() { out.push(`<path d="${path}" fill="${this.fillStyle}"/>`); }, stroke() { out.push(`<path d="${path}" fill="none" stroke="${this.strokeStyle}" stroke-width="${this.lineWidth}" stroke-linejoin="round" stroke-linecap="round"/>`); },
  fillRect(x, y, w, h) { out.push(`<rect x="${f(x)}" y="${f(y)}" width="${f(w)}" height="${f(h)}" fill="${this.fillStyle}"/>`); }, strokeRect() {}, fillText() {}, ellipse() {} };
d.draw(c);
const R = 62, rings = RINGS.map((k) => `<circle cx="${f(k.x)}" cy="${f(k.y)}" r="${f(k.r)}" fill="#0c0c0d"/>`).join('');
const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${TW} ${TH}" width="${TW}" height="${TH}">
<defs><clipPath id="plate"><rect width="${TW}" height="${TH}" rx="${R}"/></clipPath></defs>
<g clip-path="url(#plate)"><rect width="${TW}" height="${TH}" fill="${PLATE}"/>
<g id="drawing">${out.join('\n')}</g>
<g id="camera">${rings}</g>
<g id="wordmark"><rect x="${TW / 2 - 70}" y="${TH - 118}" width="140" height="46" fill="${PLATE}"/><text x="${TW / 2}" y="${TH - 86}" text-anchor="middle" font-family="Space Grotesk, sans-serif" font-weight="500" font-size="31" letter-spacing="-1" fill="rgba(236,234,226,0.5)">violet</text></g></g>
</svg>`;
writeFileSync(new URL(`../exports/back-${id}.svg`, import.meta.url), svg); console.log(`exports/back-${id}.svg`, Math.round(svg.length / 1024), 'kB', out.length, 'shapes');
