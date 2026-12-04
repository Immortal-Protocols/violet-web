// "$99. Compare that.": Violet beside an iPhone and an Android phone, six facts. Four layouts, each a different idea:
//   a  ledger    one table set in type; our column stands on one plate
//   b  lines     each fact said large for Violet, the others small at the right end of its line
//   c  dots      a matrix of discs: filled is yes, a ring is no, half is in part
//   d  to scale  three bars whose heights are the prices to one scale, and our six facts beside them
import './compare.css';
import { CMP } from '../content.js';
import { $$, css, fit } from '../kit.js';

const NAMES = CMP.cols.map((c) => c[0]), PRICES = CMP.cols.map((c) => c[1]), NOTE = CMP.cols[0][2];
const SHORT = ['Violet', 'iPhone', 'Android'];
const head = `<header class="sec-head keyed"><h2 class="compare-h">${CMP.head}</h2><div class="layouts" data-layouts="compare"></div></header>`;

// ── a: the ledger
function ledger() {
  const cell = ([v, n], i) => `<div role="cell"${i ? '' : ' class="compare-us"'}><i>${SHORT[i]}</i><b>${v}</b>${n ? `<span>${n}</span>` : ''}</div>`;
  return `${head}
  <div class="compare-a rise" role="table" aria-label="Violet beside an iPhone and an Android phone">
    <div class="compare-a-plate" aria-hidden="true"></div>
    <div class="compare-a-row compare-a-names" role="row"><span role="columnheader"></span>${NAMES.map((n, i) => `<p role="columnheader"${i ? '' : ' class="compare-us"'}>${n}</p>`).join('')}</div>
    <div class="compare-a-row compare-a-prices" role="row"><span class="print" role="rowheader"></span>${PRICES.map((p, i) => cell([p, i ? '' : NOTE], i)).join('')}</div>
    ${CMP.rows.map(([name, ...cells]) => `<div class="compare-a-row compare-a-fact" role="row"><span class="print" role="rowheader">${name}</span>${cells.map(cell).join('')}</div>`).join('')}
  </div>`;
}

// ── b: ours large, theirs small
function lines() {
  const one = (v) => v.filter(Boolean).join(', ');
  const rows = CMP.rows.map(([name, v, ...others]) => [name, name === 'the back' ? v[1] : one(v), others.map(one)]);
  rows.push(['price', PRICES[0], PRICES.slice(1)]);
  return `${head}
  <ul class="compare-b">${rows.map(([name, ours, theirs], i) => `
    <li class="rise${i === rows.length - 1 ? ' compare-b-price' : ''}" style="--d:${i * 40}ms"><span class="print">${name}</span><p class="compare-b-ours">${ours}</p>
      <p class="compare-b-theirs">${theirs.map((t, j) => `<span><i>${SHORT[j + 1]}:</i> <em>${t}</em></span>`).join('')}</p></li>`).join('')}
  </ul>`;
}

// ── c: dots (1 yes, 0 no, 0.5 in part)
const MATRIX = [['proven kernel', 1, 0, 0], ['all of it open source', 1, 0, 0.5], ['a new app by asking', 1, 0, 0], ['an LLM defending it live', 1, 0, 0], ['your own design on the back', 1, 0, 0], ['under $100', 1, 0, 0.5]];
const WORD = { 1: 'yes', 0: 'no', 0.5: 'in part' }, KIND = { 1: 'compare-yes', 0: 'compare-no', 0.5: 'compare-part' };
const dot = (v, us) => `<i class="compare-dot ${KIND[v]}${us ? ' compare-us' : ''}" role="img" aria-label="${WORD[v]}"></i>`;
function dots() {
  return `${head}
  <div class="compare-c">
    <ul class="compare-c-prices">${NAMES.map((n, i) => `<li${i ? '' : ' class="compare-us"'}><span>${n}</span><b>${PRICES[i]}</b></li>`).join('')}</ul>
    <div class="compare-c-grid rise" role="table" aria-label="What each phone has">
      <div class="compare-c-row compare-c-head" role="row"><span role="columnheader"></span>${NAMES.map((n, i) => `<p role="columnheader"${i ? '' : ' class="compare-us"'}><span>${n}</span><i>${SHORT[i]}</i><b>${PRICES[i]}</b></p>`).join('')}</div>
      ${MATRIX.map(([name, ...v]) => `<div class="compare-c-row" role="row"><p role="rowheader">${name}</p>${v.map((x, i) => `<span role="cell">${dot(x, !i)}</span>`).join('')}</div>`).join('')}
    </div>
    <p class="print compare-c-key" aria-hidden="true"><i class="compare-dot compare-yes"></i>yes<i class="compare-dot compare-part"></i>in part<i class="compare-dot compare-no"></i>no</p>
  </div>`;
}

// ── d: the price, to scale
const DOLLARS = [99, 799, 1300];
function scale() {
  return `${head}
  <div class="compare-d">
    <figure class="compare-d-chart rise" aria-label="The three prices as bars to one scale: $99, from $799, and up to $1,300">
      ${NAMES.map((n, i) => `<div class="compare-d-col${i ? '' : ' compare-us'}" style="--h:${(DOLLARS[i] / DOLLARS[2]).toFixed(4)}"><p class="compare-d-price">${PRICES[i]}</p><div class="compare-d-bar"><canvas${i ? '' : ' data-us="1"'} aria-hidden="true"></canvas></div><p class="compare-d-name">${n}</p></div>`).join('')}
    </figure>
    <ul class="compare-d-facts">${CMP.rows.map(([name, [v, n]], i) => `<li class="rise" style="--d:${i * 40}ms"><span class="print">${name}</span><p><b>${v}</b><span>${n}</span></p><i class="compare-dot compare-yes" aria-hidden="true"></i></li>`).join('')}</ul>
  </div>`;
}

const BUILD = { a: ledger, b: lines, c: dots, d: scale };

export default {
  id: 'compare',
  layouts: ['a', 'b', 'c', 'd'],
  mount(el, ctx) {
    let watch = null;
    // the bars of layout d: fine hatching for the others, ours solid; drawn at device pixels, colours read from the page
    function bars() {
      const ink = css('--ink-2', el), hot = css('--accent', el);
      $$('.compare-d-bar canvas', el).forEach((cv) => {
        const { w, h, d } = fit(cv); if (!w || !h) return; const c = cv.getContext('2d'); c.clearRect(0, 0, w, h);
        if (cv.dataset.us) { c.fillStyle = hot; c.fillRect(0, 0, w, h); return; }
        const step = Math.round(6 * d); c.strokeStyle = ink; c.lineWidth = Math.max(1, Math.round(d / 2)); c.beginPath();
        for (let x = -Math.ceil(h / step) * step; x < w; x += step) { c.moveTo(x, h); c.lineTo(x + h, 0); }   // 45°, anchored on the foot
        c.stroke();
      });
    }
    ctx.onLayout((v) => {
      if (watch) { watch.disconnect(); watch = null; }
      el.innerHTML = BUILD[v]();
      if (v === 'd') { watch = new ResizeObserver(bars); $$('.compare-d-bar', el).forEach((b) => watch.observe(b)); bars(); }
    });
    ctx.onLook(() => requestAnimationFrame(bars));
  },
};
