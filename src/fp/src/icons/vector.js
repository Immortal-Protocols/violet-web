// Vector icons (round 38 g; the owner, of the block icons: "meh, I don't like them, they don't look tasteful, merely okay;
// create three new sets"). Three sets, each one strict rule, drawn as lines and shapes on 24 × 24 (not pixels), ink only:
//
//   glyph  one line, as thick as the stroke of the type (1.5), round ends and joins: the icons read as letters of the face,
//          as the Analogue Pocket draws its ↩ in the same hand as its words
//   mark   solid shapes, bold and geometric (after the pictograms of Otl Aicher): what a thing is made of is cut out of the
//          solid, never drawn on it
//   type   no picture: two letters and an index, set in the system's own face in a square, as elements in a table or the
//          labels on a Teenage Engineering instrument
//
//   import { vectorIcon, VECTOR_SETS, VECTOR_NAMES } from './vector.js'   vectorIcon('music', 'glyph') → SVG markup (viewBox 24)
// In the markup: plain elements are stroked; class "f" is filled; in a mark, `<mask>` cuts the parts out of the solid.

import { wavingPath } from './flag.js';
export const VECTOR_SETS = ['glyph', 'mark', 'type'];
const cut = (solid, holes) => `<mask id="k"><rect width="24" height="24" fill="#fff"/><g fill="#000" stroke="#000" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">${holes}</g></mask><g class="f" mask="url(#k)">${solid}</g>`;
const gear = (cx, cy, r0, r1, n, rot = 0) => { let d = ''; for (let i = 0; i < n * 4; i++) { const k = i % 4, a = ((i - (k === 0 ? 0.15 : k === 1 ? -0.15 : k === 2 ? 0.15 : -0.15)) / (n * 4)) * Math.PI * 2 + rot, r = k === 1 || k === 2 ? r1 : r0; d += `${i ? 'L' : 'M'}${(cx + Math.cos(a) * r).toFixed(2)} ${(cy + Math.sin(a) * r).toFixed(2)}`; } return d + 'Z'; };
const rays = (cx, cy, r0, r1, n, a0 = 0) => Array.from({ length: n }, (_, i) => { const a = a0 + (i / n) * Math.PI * 2; return `M${(cx + Math.cos(a) * r0).toFixed(2)} ${(cy + Math.sin(a) * r0).toFixed(2)}L${(cx + Math.cos(a) * r1).toFixed(2)} ${(cy + Math.sin(a) * r1).toFixed(2)}`; }).join('');

// ---------- glyph: one line, the weight of the type
const G = {
  // (round 41, the owner: "the store still has the old icons") the store's own applications, drawn in the set's line
  moonlander: '<path d="M7 12.5a5 5 0 0 1 10 0v1.5H7z"/><path d="M8.5 14 6 19.5M15.5 14 18 19.5M4.5 19.5h3M16.5 19.5h3"/><path d="M12 16.5v2"/><circle cx="12" cy="10.5" r="1.2"/>',
  hypernova: '<circle class="f" cx="12" cy="12" r="1.8"/><path d="' + rays(12, 12, 3.5, 10.5, 4) + rays(12, 12, 3.5, 6.5, 4, Math.PI / 4) + '"/>', // a burst: four long rays and four short
  stack: '<rect x="8" y="3.5" width="8" height="5" rx="1"/><rect x="5" y="10" width="14" height="5" rx="1"/><rect x="2.5" y="16.5" width="19" height="4.5" rx="1"/>',
  orbit: '<circle cx="12" cy="12" r="3.5"/><ellipse cx="12" cy="12" rx="9.5" ry="4" transform="rotate(-25 12 12)"/><circle class="f" cx="19.6" cy="7.6" r="1.2"/>',
  bastion: '<path d="M6 21V9h12v12"/><path d="M6 9V4.5h2.5V7h2V4.5h3V7h2V4.5H18V9"/><path d="M10 21v-4a2 2 0 0 1 4 0v4"/><path d="M4 21h16"/>',
  skybreak: '<path d="M12 4 5 20l7-3.5 7 3.5z"/><path d="M4 4.5l1.5 2M19.5 3.5 18 6M12 1.5v1.5"/>',
  violetcity: '<path d="M3.5 21v-9h4v9M10 21V4h4v17M16.5 21V9h4v12M2 21h20"/>',
  scorekeeper: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M12 5v14"/><path d="M6.5 9.5h2.5v5H6.5zM15 9.5h2.5v5"/>',
  music: '<circle cx="7" cy="17.5" r="2.5"/><circle cx="17" cy="15.5" r="2.5"/><path d="M9.5 17.5V6.5L19.5 4.5V15.5"/><path d="M9.5 10L19.5 8"/>',
  recorder: '<rect x="8.5" y="2.5" width="7" height="12" rx="3.5"/><path d="M5.5 11a6.5 6.5 0 0 0 13 0M12 17.5v4M8.5 21.5h7"/>',
  calculator: '<path d="M6 4.5v5M3.5 7h5M15.5 7h5M4 15l4 4M8 15l-4 4M15.5 15.5h5M15.5 18.5h5"/>',
  compass: '<circle cx="12" cy="12" r="9.5"/><path d="M15.5 8.5L13.2 13.2 8.5 15.5 10.8 10.8Z"/><path class="f" d="M15.5 8.5L13.2 13.2 10.8 10.8Z"/>',
  notes: '<path d="M5.5 2.5h9l4 4v15h-13z"/><path d="M14.5 2.5v4h4M8.5 11.5h7M8.5 15h7M8.5 18.5h4"/>',
  maps: '<path d="M12 21.5s-6.5-6.4-6.5-11.5a6.5 6.5 0 0 1 13 0c0 5.1-6.5 11.5-6.5 11.5z"/><circle cx="12" cy="10" r="2.2"/>',
  arcade: '<circle cx="12" cy="6" r="3.5"/><path d="M12 9.5v6M4 15.5h16a1.5 1.5 0 0 1 1.5 1.5v2a2 2 0 0 1-2 2h-15a2 2 0 0 1-2-2v-2a1.5 1.5 0 0 1 1.5-1.5z"/>',
  chess: '<circle cx="12" cy="5.5" r="3"/><path d="M9.5 9.5h5M10.5 9.5l-1.5 8M13.5 9.5l1.5 8M7 17.5h10l1 4H6z"/>',
  meld: '<circle cx="9" cy="14" r="7"/><circle cx="16.5" cy="8.5" r="4.5"/>',
  health: '<path d="M12 20.5S3.5 15 3.5 9a4.5 4.5 0 0 1 8.5-2 4.5 4.5 0 0 1 8.5 2c0 6-8.5 11.5-8.5 11.5z"/>',
  pixels: '<rect x="3.5" y="3.5" width="7" height="7" rx="1"/><rect x="13.5" y="3.5" width="7" height="7" rx="1"/><rect x="3.5" y="13.5" width="7" height="7" rx="1"/><rect class="f" x="13" y="13" width="8" height="8" rx="1.5"/>',
  store: '<path d="M4.5 8.5h15l-1 13h-13z"/><path d="M8.5 8.5V7a3.5 3.5 0 0 1 7 0v1.5"/>',
  settings: '<path d="M7 3v18M17 3v18"/><rect class="f" x="4.5" y="13" width="5" height="3" rx="1"/><rect class="f" x="14.5" y="6.5" width="5" height="3" rx="1"/>',
  community: '<circle cx="8.5" cy="7.5" r="3"/><circle cx="16.5" cy="9" r="2.5"/><path d="M2.5 20.5a6 6 0 0 1 12 0M14 14.6a5 5 0 0 1 7.5 4.4"/>',
  browser: '<circle cx="12" cy="12" r="9.5"/><ellipse cx="12" cy="12" rx="4" ry="9.5"/><path d="M2.5 12h19"/>',
  weather: `<circle cx="12" cy="12" r="4.5"/><path d="${rays(12, 12, 7.5, 10, 8)}"/>`,
  camera: '<path d="M3.5 7.5h4l1.5-2.5h6l1.5 2.5h4a1 1 0 0 1 1 1v11a1 1 0 0 1-1 1h-17a1 1 0 0 1-1-1v-11a1 1 0 0 1 1-1z"/><circle cx="12" cy="13.5" r="4"/>',
  clock: '<circle cx="12" cy="12" r="9.5"/><path d="M12 6.5V12l3.5 2.5"/>',
  messages: '<path d="M4.5 4.5h15a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H10l-4.5 3.5v-3.5h-1a2 2 0 0 1-2-2v-9a2 2 0 0 1 2-2z"/>',
  calendar: '<rect x="3.5" y="5" width="17" height="16" rx="2"/><path d="M3.5 10h17M8 3v4M16 3v4"/><rect class="f" x="13.5" y="14" width="3.5" height="3.5" rx="0.5"/>',
  dice: '<rect x="3.5" y="3.5" width="17" height="17" rx="3.5"/><circle class="f" cx="8.5" cy="8.5" r="1.5"/><circle class="f" cx="12" cy="12" r="1.5"/><circle class="f" cx="15.5" cy="15.5" r="1.5"/>',
  missions: `<path d="M6 21.5V3"/><path d="M3.5 21.5h5"/>${wavingPath({ x0: 6, x1: 19.5, top: 4.5, bottom: 13 })}`, // (round 39) a flag; (round 40) its cloth always in the wind
  plant: '<path d="M7 16.5h10l-1.5 5h-7z"/><path d="M12 16.5V7"/><path d="M12 12c0-2.5 2-4.5 5-4.5 0 2.8-2 4.5-5 4.5zM12 9.5c0-2.5-2-4-4.5-4 0 2.5 2 4 4.5 4z"/>',
};

// ---------- mark: solid, the parts cut out
const M = {
  // (round 41) the store's own applications, solid with the parts cut out
  moonlander: cut('<path d="M6.5 13a5.5 5.5 0 0 1 11 0v1.5h-11z"/><path d="M7 14.5 4.5 20h2l2-5.5zM17 14.5l2.5 5.5h-2l-2-5.5z"/><rect x="3" y="19.5" width="18" height="2" rx="1"/>', '<circle cx="12" cy="11" r="1.6"/>'),
  hypernova: '<circle class="f" cx="12" cy="12" r="4.5"/><path d="' + rays(12, 12, 7, 10.5, 8) + '" stroke-width="2.2"/>',
  stack: '<g class="f"><rect x="8" y="3" width="8" height="5.5" rx="1"/><rect x="5" y="10" width="14" height="5.5" rx="1"/><rect x="2.5" y="17" width="19" height="4.5" rx="1"/></g>',
  orbit: '<circle class="f" cx="12" cy="12" r="4.5"/><ellipse cx="12" cy="12" rx="10" ry="4.2" transform="rotate(-25 12 12)" stroke-width="2"/><circle class="f" cx="20" cy="7.4" r="1.6"/>',
  bastion: cut('<path d="M5.5 21.5V9h13v12.5z"/><path d="M5.5 9.5V4h3v2.5h2V4h3v2.5h2V4h3v5.5z"/>', '<path d="M10 22v-4.5a2 2 0 0 1 4 0V22z"/>'),
  skybreak: '<path class="f" d="M12 3 4.5 21l7.5-4 7.5 4z"/>',
  violetcity: '<g class="f"><rect x="3" y="11" width="5" height="11" rx=".8"/><rect x="9.5" y="3" width="5" height="19" rx=".8"/><rect x="16" y="8" width="5" height="14" rx=".8"/></g>',
  scorekeeper: cut('<rect x="2.5" y="4.5" width="19" height="15" rx="2.5"/>', '<path d="M12 4v16M6.5 9.5h2.5v5H6.5zM15 9.5h2.5v5"/>'),
  music: '<path class="f" d="M8 4.8L20 2.5V16a3.2 3.2 0 1 1-2.6-3.1V8.6L10.6 9.9V18a3.2 3.2 0 1 1-2.6-3.1z"/>',
  recorder: cut('<rect x="7.5" y="1.5" width="9" height="14" rx="4.5"/><rect x="10.5" y="17" width="3" height="3.5"/><rect x="6.5" y="20" width="11" height="2.5" rx="1"/>', '<path d="M8 6h8M8 9h8M8 12h8"/>'),
  calculator: cut('<rect x="3.5" y="2" width="17" height="20" rx="3"/>', '<path d="M7 7.5h10M7.5 12.5h2M11.5 12.5h1M14.5 12.5h2M7.5 16.5h2M11.5 16.5h1M14.5 16.5h2"/>'),
  compass: cut('<circle cx="12" cy="12" r="10"/>', '<path d="M16.5 7.5L13.5 13.5 7.5 16.5 10.5 10.5Z" fill="#000"/>') + '<path class="f" d="M16.5 7.5L13.5 13.5 10.5 10.5Z"/>',
  notes: cut('<path d="M4.5 1.5h10l5 5v16h-15z"/>', '<path d="M14.5 1.5v5h5" fill="none"/><path d="M8 11h8M8 14.5h8M8 18h5"/>'),
  maps: cut('<path d="M12 22.5S4 15.4 4 9.5a8 8 0 0 1 16 0c0 5.9-8 13-8 13z"/>', '<circle cx="12" cy="9.5" r="2.8" fill="#000"/>'),
  arcade: '<g class="f"><circle cx="12" cy="5.5" r="4"/><rect x="10.7" y="8" width="2.6" height="8"/><rect x="2" y="15" width="20" height="7" rx="2.5"/></g>',
  chess: '<g class="f"><circle cx="12" cy="5" r="3.5"/><path d="M8.5 9.5h7l-1.2 7.5h-4.6z"/><path d="M6.5 17.5h11l1.5 5h-14z"/></g>',
  meld: cut('<circle cx="9" cy="14.5" r="7.5"/><circle cx="17" cy="7.5" r="5"/>', '<circle cx="17" cy="7.5" r="5" fill="none"/>'),
  health: '<path class="f" d="M12 21.5S2.5 15.6 2.5 8.8A5 5 0 0 1 12 6.4a5 5 0 0 1 9.5 2.4C21.5 15.6 12 21.5 12 21.5z"/>',
  pixels: '<g class="f"><rect x="2.5" y="2.5" width="8.5" height="8.5" rx="1.5"/><rect x="13" y="13" width="8.5" height="8.5" rx="1.5"/></g><rect x="13.8" y="3.3" width="6.9" height="6.9" rx="1" stroke-width="1.6"/><rect x="3.3" y="13.8" width="6.9" height="6.9" rx="1" stroke-width="1.6"/>',
  store: cut('<path d="M3.5 8h17l-1.2 14.5H4.7z"/>', '<circle cx="8.5" cy="11.5" r="1" fill="#000"/><circle cx="15.5" cy="11.5" r="1" fill="#000"/>') + '<path d="M8.5 11.5V7a3.5 3.5 0 0 1 7 0v4.5" stroke-width="2"/>',
  settings: cut(`<path d="${gear(12, 12, 8.2, 11, 8)}"/>`, '<circle cx="12" cy="12" r="3.3" fill="#000"/>'),
  community: '<g class="f"><circle cx="8" cy="7" r="3.8"/><path d="M1.5 21.5a6.5 6.5 0 0 1 13 0z"/><circle cx="17.5" cy="8.5" r="3"/><path d="M15.5 21.5h7a5 5 0 0 0-7.6-4.3c.4 1.3.6 2.8.6 4.3z"/></g>',
  browser: cut('<circle cx="12" cy="12" r="10"/>', '<ellipse cx="12" cy="12" rx="4.2" ry="10" fill="none"/><path d="M2 12h20M3.5 7h17M3.5 17h17"/>'),
  weather: `<circle class="f" cx="12" cy="12" r="5.5"/><path d="${rays(12, 12, 8, 10.8, 8)}" stroke-width="2.4"/>`,
  camera: cut('<path d="M2.5 7h4.5L9 4h6l2 3h4.5a1 1 0 0 1 1 1v12.5a1 1 0 0 1-1 1h-19a1 1 0 0 1-1-1V8a1 1 0 0 1 1-1z"/>', '<circle cx="12" cy="13.8" r="4.8" fill="none"/>') + '<circle class="f" cx="12" cy="13.8" r="2.2"/>',
  clock: cut('<circle cx="12" cy="12" r="10"/>', '<path d="M12 5.5V12l4.2 3" stroke-width="2.2"/>'),
  messages: cut('<path d="M4.5 3.5h15a2.5 2.5 0 0 1 2.5 2.5v9.5a2.5 2.5 0 0 1-2.5 2.5H10.5L5 22.5V18h-.5A2.5 2.5 0 0 1 2 15.5V6a2.5 2.5 0 0 1 2.5-2.5z"/>', '<circle cx="7.5" cy="10.8" r="1.3" fill="#000"/><circle cx="12" cy="10.8" r="1.3" fill="#000"/><circle cx="16.5" cy="10.8" r="1.3" fill="#000"/>'),
  calendar: cut('<rect x="2.5" y="4" width="19" height="18" rx="2.5"/><rect x="6.5" y="1.5" width="2.5" height="5" rx="1"/><rect x="15" y="1.5" width="2.5" height="5" rx="1"/>', '<path d="M2.5 9.5h19"/><rect x="13.5" y="13.5" width="4" height="4" rx="0.5" fill="#000" stroke="none"/>'),
  dice: cut('<rect x="2.5" y="2.5" width="19" height="19" rx="4"/>', '<circle cx="7.5" cy="7.5" r="1.8" fill="#000" stroke="none"/><circle cx="12" cy="12" r="1.8" fill="#000" stroke="none"/><circle cx="16.5" cy="16.5" r="1.8" fill="#000" stroke="none"/>'),
  missions: `<g class="f">${wavingPath({ x0: 6.8, x1: 20.3, top: 4.5, bottom: 13 })}<path d="M3.5 20.5h5.5v1.5H3.5z"/></g><path d="M6 21V3" stroke-width="2"/>`, // (round 39) a flag
  plant: '<g class="f"><path d="M5.5 16h13l-2 6.5h-9z"/><path d="M12 13.5c0-4 3-7 7.5-7 0 4.2-3 7-7.5 7zM12 10c0-3.6-2.8-6.5-6.5-6.5 0 3.7 2.8 6.5 6.5 6.5z"/></g><path d="M12 16V6.5" stroke-width="2"/>',
};

// ---------- type: two letters and an index, in the system's face
const CODES = { music: ['Mu', 1], recorder: ['Rc', 2], calculator: ['Ca', 3], compass: ['Co', 4], notes: ['No', 5], maps: ['Mp', 6], arcade: ['Ar', 7], chess: ['Ch', 8], meld: ['Ml', 9], health: ['He', 10], pixels: ['Ic', 11], store: ['St', 12], settings: ['Se', 13], community: ['Cy', 14], browser: ['Br', 15], weather: ['We', 16], camera: ['Cm', 17], clock: ['Cl', 18], messages: ['Ms', 19], calendar: ['Cd', 20], dice: ['Di', 21], missions: ['Mi', 22] };
CODES.plant = CODES.missions;
CODES.moonlander = ['Mo', 23]; CODES.hypernova = ['Hy', 24]; CODES.stack = ['Sk', 25]; CODES.orbit = ['Or', 26]; CODES.bastion = ['Ba', 27]; CODES.skybreak = ['Sb', 28]; CODES.violetcity = ['Vc', 29]; CODES.scorekeeper = ['Sc', 30]; // (round 41) the store's own applications // (round 39) open and build keep their own entry in the type set too
const T = Object.fromEntries(Object.entries(CODES).map(([n, [c, i]]) => [n, `<rect x="1.5" y="1.5" width="21" height="21" rx="2.5" stroke-width="1.2"/><text class="t i" x="19.6" y="7.4" text-anchor="end" font-size="4.6">${i}</text><text class="t c" x="4" y="19.6" font-size="10" letter-spacing="-0.3">${c}</text>`]));

const SETS = { glyph: G, mark: M, type: T };
export const VECTOR_NAMES = Object.keys(G);
export const VECTOR_ALIAS = { 'notes-pencil': 'notes', 'notes-nib': 'notes', 'notes-caret': 'notes', 'notes-quill': 'notes', globe: 'browser', open: 'plant', build: 'plant' }; // (round 39: open and build keep the plant; Missions is a flag)
export function vectorIcon(name, set) { const S = SETS[set]; if (!S) return null; return S[VECTOR_ALIAS[name] || name] || null; }
