/* Ink Circuit — Crisp Hand-Drawn Manga Frame-by-Frame Ring-Out Exit Animation
 * Exports: window.WWMangaFX
 *
 * Authentic black-and-white Japanese manga explosion plume right at the blast edge:
 * 100% OPAQUE solid ink (#111111), solid graphite hatch (#646058), and solid white
 * paper core (#FFFFFF) — razor-sharp tapered spike crown, fine directional manga
 * hatching, curling scalloped base smoke plumes, and spinning angular ink shards.
 * ZERO semi-transparent stroke overlaps, ZERO screen-filling cartoon bubbles,
 * ZERO red rubber stamps, ZERO checkerboard screentones.
 */
(function (root) {
  'use strict';

  const INK = '#111111';
  const INK_HATCH = '#635F58';
  const INK_LIGHT = '#9B978E';
  const WHITE = '#FFFFFF';
  const PAPER = '#FAF8F2';

  // 9 discrete held sakuga cels over 40 frames (~0.67s — breathes cleanly during KO pause!)
  const CEL_STOPS = Object.freeze([0, 2, 5, 9, 14, 19, 25, 31, 36, 41]);

  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
  const lerp = (a, b, t) => a + (b - a) * t;

  function h1(n) {
    let x = Math.imul((n | 0) ^ 0x9e3779b9, 0x85ebca6b);
    x = Math.imul(x ^ (x >>> 13), 0xc2b2ae35);
    return ((x ^ (x >>> 16)) >>> 0) / 4294967296;
  }

  function getCelIndex(elapsed) {
    for (let i = 0; i < CEL_STOPS.length - 1; i++) {
      if (elapsed < CEL_STOPS[i + 1]) return i;
    }
    return CEL_STOPS.length - 2;
  }

  // Sharp tapered solid-ink manga needle wedge (100% opaque — never muddy!)
  function drawTaperedSpike(g, x0, y0, x1, y1, baseHalfW, col) {
    const dx = x1 - x0, dy = y1 - y0;
    const len = Math.hypot(dx, dy);
    if (len < 1) return;
    const nx = -dy / len, ny = dx / len;
    g.fillStyle = col || INK;
    g.beginPath();
    g.moveTo(x0 + nx * baseHalfW, y0 + ny * baseHalfW);
    g.lineTo(x1, y1);
    g.lineTo(x0 - nx * baseHalfW, y0 - ny * baseHalfW);
    g.closePath();
    g.fill();
  }

  // Opaque white-filled scalloped manga smoke petal with crisp solid ink contour & inner hatch!
  function drawSmokeBillow(g, cx, cy, rx, ry, rot, seed, outlineCol, hatchCol, hatchCount) {
    g.save();
    g.translate(cx, cy);
    g.rotate(rot);
    // Build a single continuous scalloped cloud-billow polygon (5 asymmetric lobes — ZERO crossing lines!)
    const lobes = 5;
    const pts = [];
    for (let i = 0; i < lobes; i++) {
      const a0 = (i / lobes) * Math.PI * 2;
      const a1 = ((i + 1) / lobes) * Math.PI * 2;
      const am = (a0 + a1) * 0.5;
      const rBump = 0.92 + h1(seed + i * 17) * 0.34;
      const rVal = 0.68 + h1(seed + i * 29) * 0.14;
      pts.push({
        vx: Math.cos(a0) * rx * rVal,
        vy: Math.sin(a0) * ry * rVal,
        cx: Math.cos(am) * rx * rBump * 1.25,
        cy: Math.sin(am) * ry * rBump * 1.25
      });
    }
    g.beginPath();
    g.moveTo(pts[0].vx, pts[0].vy);
    for (let i = 0; i < lobes; i++) {
      const next = pts[(i + 1) % lobes];
      g.quadraticCurveTo(pts[i].cx, pts[i].cy, next.vx, next.vy);
    }
    g.closePath();
    g.fillStyle = WHITE;
    g.fill();
    g.strokeStyle = outlineCol || INK;
    g.lineWidth = 1.45;
    g.lineJoin = 'round';
    g.lineCap = 'round';
    g.stroke();

    // Clean interior manga contour hatching (strictly inside billow, 100% opaque solid grey!)
    if (hatchCount > 0) {
      g.strokeStyle = hatchCol || INK_HATCH;
      g.lineWidth = 0.85;
      g.beginPath();
      for (let h = 0; h < hatchCount; h++) {
        const u = (h / Math.max(1, hatchCount - 1)) - 0.5;
        const hx = u * rx * 0.95;
        const hy = ry * 0.12 + Math.abs(u) * ry * 0.18;
        const hl = ry * (0.42 - Math.abs(u) * 0.22);
        g.moveTo(hx, hy);
        g.quadraticCurveTo(hx - 1.2, hy + hl * 0.5, hx - 2.2, hy + hl);
      }
      g.stroke();
    }
    g.restore();
  }

  // Opaque spiky manga explosion crown (matching classic B&W anime/manga explosion silhouettes!)
  function drawSpikyCrown(g, scale, reachMul, seed, outlineCol, showHatch) {
    // 11 asymmetric dramatic spikes spanning -162°..-18° (pointing inward from blast edge!)
    const spikeProfile = [
      { ang: -2.88, len: 0.44, val: 0.20 },
      { ang: -2.62, len: 0.78, val: 0.28 },
      { ang: -2.35, len: 0.56, val: 0.30 },
      { ang: -2.10, len: 0.96, val: 0.32 },
      { ang: -1.86, len: 0.62, val: 0.34 },
      { ang: -1.57, len: 1.18, val: 0.36 }, // Towering hero central spike!
      { ang: -1.28, len: 0.66, val: 0.34 },
      { ang: -1.04, len: 0.92, val: 0.32 },
      { ang: -0.78, len: 0.58, val: 0.28 },
      { ang: -0.52, len: 0.76, val: 0.24 },
      { ang: -0.26, len: 0.42, val: 0.18 }
    ];
    const baseR = 98 * scale * reachMul;
    const verts = [];
    verts.push([-baseR * 0.56, 6]);
    for (let i = 0; i < spikeProfile.length; i++) {
      const sp = spikeProfile[i];
      const jitterA = (h1(seed + i * 19) - 0.5) * 0.08;
      const jitterL = 0.90 + h1(seed + i * 31) * 0.22;
      const a = sp.ang + jitterA;
      const tipR = baseR * sp.len * jitterL;
      verts.push([Math.cos(a) * tipR, Math.sin(a) * tipR]);
      if (i < spikeProfile.length - 1) {
        const nextSp = spikeProfile[i + 1];
        const midA = (sp.ang + nextSp.ang) * 0.5 + (h1(seed + i * 47) - 0.5) * 0.05;
        const valR = baseR * sp.val * (0.88 + h1(seed + i * 53) * 0.24);
        verts.push([Math.cos(midA) * valR, Math.sin(midA) * valR]);
      }
    }
    verts.push([baseR * 0.56, 6]);

    // 100% Opaque solid white burst core + razor-sharp solid ink silhouette!
    g.beginPath();
    g.moveTo(verts[0][0], verts[0][1]);
    for (let i = 1; i < verts.length; i++) g.lineTo(verts[i][0], verts[i][1]);
    g.closePath();
    g.fillStyle = WHITE;
    g.fill();
    g.strokeStyle = outlineCol || INK;
    g.lineWidth = Math.max(1.1, 1.75 * scale);
    g.lineJoin = 'miter';
    g.miterLimit = 6;
    g.stroke();

    // Fine directional manga speed-hatching radiating inside the burst core (100% opaque!)
    if (showHatch) {
      g.strokeStyle = INK_HATCH;
      g.lineWidth = 0.85;
      g.lineCap = 'round';
      g.beginPath();
      for (let i = 0; i < spikeProfile.length; i++) {
        const sp = spikeProfile[i];
        const a = sp.ang + (h1(seed + i * 19) - 0.5) * 0.06;
        const r0 = baseR * 0.16;
        const r1 = baseR * sp.len * 0.62;
        g.moveTo(Math.cos(a - 0.04) * r0, Math.sin(a - 0.04) * r0);
        g.lineTo(Math.cos(a - 0.02) * r1, Math.sin(a - 0.02) * r1);
        if (sp.len > 0.72) {
          g.moveTo(Math.cos(a + 0.05) * (r0 * 1.2), Math.sin(a + 0.05) * (r0 * 1.2));
          g.lineTo(Math.cos(a + 0.03) * (r1 * 0.82), Math.sin(a + 0.03) * (r1 * 0.82));
        }
      }
      g.stroke();
    }
  }

  function drawBlastKO(g, bb, view, W, H, reduced) {
    if (!bb || bb.frames <= 0) return;
    W = Number.isFinite(W) && W > 0 ? W : 384;
    H = Number.isFinite(H) && H > 0 ? H : 224;
    const total = bb.max || 40;
    const elapsed = clamp(total - bb.frames, 0, total);
    const cel = getCelIndex(elapsed); // 0..8
    const edge = bb.edge || 'right';
    const seed = (bb.seed || 17) | 0;
    const z = (view && view.zoom) || 0.62;
    const fx = (view && Number.isFinite(view.focusX)) ? view.focusX : W * 0.5;
    const fy = (view && Number.isFinite(view.focusY)) ? view.focusY : H * 0.5;
    const sxProj = (W * 0.5) + ((bb.x != null ? bb.x : W * 0.5) - fx) * z;
    const syProj = (H * 0.5) + ((bb.y != null ? bb.y : H * 0.5) - fy) * z;

    g.save();
    g.setTransform(view.s || 1, 0, 0, view.s || 1, view.ox || 0, view.oy || 0);
    g.globalAlpha = 1.0;

    if (edge === 'top') {
      // === TOP STAR-KO: TUMBLING SILHOUETTE -> CRISP OPAQUE 4-POINT MANGA GLEAM STAR ===
      const ox0 = clamp(sxProj, 54, W - 54);
      const starX = ox0 + Math.sin(seed) * 16;
      const starY = 42;
      if (cel <= 3) {
        const u = clamp(elapsed / 15, 0, 1);
        const px = lerp(ox0, starX, u);
        const py = lerp(8, starY, u);
        const sc = lerp(0.46, 0.10, u);
        g.save();
        g.translate(px, py);
        g.rotate(u * 2.8);
        g.scale(sc, sc);
        g.strokeStyle = INK; g.fillStyle = PAPER; g.lineWidth = 2.4; g.lineCap = 'round';
        g.beginPath(); g.arc(0, -13, 7, 0, Math.PI * 2); g.fill(); g.stroke();
        g.beginPath();
        g.moveTo(0, -6); g.lineTo(0, 9);
        g.moveTo(-10, -2); g.lineTo(0, -3); g.lineTo(10, -6);
        g.moveTo(-8, 19); g.lineTo(0, 9); g.lineTo(8, 18);
        g.stroke();
        g.restore();
      }
      if (cel >= 2 && cel <= 7) {
        const tStar = clamp((cel - 2) / 5, 0, 1);
        const r = lerp(24, 5, tStar);
        const inner = r * 0.22;
        const col = cel <= 5 ? INK : INK_LIGHT;
        g.save();
        g.translate(starX, starY);
        g.beginPath();
        for (let i = 0; i < 8; i++) {
          const a = (i * Math.PI) / 4;
          const rad = i % 2 === 0 ? r : inner;
          if (i === 0) g.moveTo(Math.cos(a) * rad, Math.sin(a) * rad);
          else g.lineTo(Math.cos(a) * rad, Math.sin(a) * rad);
        }
        g.closePath();
        g.fillStyle = WHITE;
        g.fill();
        g.strokeStyle = col;
        g.lineWidth = 1.45;
        g.lineJoin = 'miter';
        g.stroke();
        g.restore();
      }
      g.restore();
      return;
    }

    // === LEFT / RIGHT / BOTTOM BLAST-ZONE: ICONIC HAND-INKED MANGA KABUFF PLUME ===
    let ox0 = W * 0.5, oy0 = H, rotAng = 0;
    if (edge === 'bottom') {
      ox0 = clamp(sxProj, 64, W - 64);
      oy0 = H + 4;
      rotAng = 0;
    } else if (edge === 'left') {
      ox0 = -4;
      oy0 = clamp(syProj, 54, H - 44);
      rotAng = Math.PI * 0.5;
    } else {
      ox0 = W + 4;
      oy0 = clamp(syProj, 54, H - 44);
      rotAng = -Math.PI * 0.5;
    }

    g.save();
    g.translate(ox0, oy0);
    g.rotate(rotAng);

    // 1. Spiky White-Hot Manga Explosion Crown (Cels 0..4, snappy growth -> crisp dissipation!)
    if (cel <= 4) {
      const crownScale = [0.62, 1.02, 1.12, 0.96, 0.68][cel];
      const reachMul   = [0.85, 1.08, 1.14, 1.02, 0.82][cel];
      const outlineCol = cel <= 3 ? INK : INK_HATCH;
      drawSpikyCrown(g, crownScale, reachMul, seed + cel * 7, outlineCol, cel >= 1 && cel <= 3);
    }

    // 2. Razor-Sharp Tapered Manga Speed-Wedges shooting inward (Cels 0..5 — pure solid ink!)
    if (cel <= 5) {
      const rayIn  = [ 16, 26, 44, 66, 86, 102][cel];
      const rayOut = [ 82, 128, 146, 148, 134, 120][cel];
      const col    = cel <= 3 ? INK : (cel === 4 ? INK_HATCH : INK_LIGHT);
      const count  = cel <= 2 ? 9 : 6;
      for (let i = 0; i < count; i++) {
        const u = (i / Math.max(1, count - 1)) - 0.5;
        const ang = -Math.PI * 0.5 + u * 2.08 + (h1(seed + i * 23) - 0.5) * 0.12;
        const lenM = (i % 2 === 0 ? 1.0 : 0.72) * (0.86 + h1(seed + i * 37) * 0.28);
        const r0 = rayIn * (0.82 + h1(seed + i * 41) * 0.35);
        const r1 = rayOut * lenM;
        if (r1 <= r0 + 5) continue;
        drawTaperedSpike(
          g,
          Math.cos(ang) * r0, Math.sin(ang) * r0,
          Math.cos(ang) * r1, Math.sin(ang) * r1,
          (i % 2 === 0 ? 2.1 : 1.2) * (1 - cel * 0.12),
          col
        );
      }
    }

    // 3. Hand-Inked Opaque Base Smoke Plume Billows (Cels 1..7 — curl outward & shrink cleanly!)
    if (cel >= 1 && cel <= 7) {
      const grow = [0, 0.72, 1.00, 1.08, 1.02, 0.82, 0.58, 0.34][cel];
      const spread = [0, 18, 28, 38, 48, 56, 64, 70][cel];
      const lift = [0, 10, 16, 23, 30, 36, 42, 46][cel];
      const outCol = cel <= 4 ? INK : (cel <= 6 ? INK_HATCH : INK_LIGHT);
      const hatCol = cel <= 4 ? INK_HATCH : INK_LIGHT;
      const hc = cel <= 5 ? 4 : 2;
      // Draw outer billows first, center front billow last (clean painter's-order opaque occlusion!)
      drawSmokeBillow(g, -spread * 1.05, -lift * 0.55, 22 * grow, 16 * grow, -0.35, seed + 101, outCol, hatCol, hc);
      drawSmokeBillow(g,  spread * 1.05, -lift * 0.58, 21 * grow, 15 * grow,  0.32, seed + 107, outCol, hatCol, hc);
      if (cel <= 5) {
        drawSmokeBillow(g, -spread * 0.42, -lift * 1.05, 19 * grow, 15 * grow, -0.18, seed + 113, outCol, hatCol, hc);
        drawSmokeBillow(g,  spread * 0.46, -lift * 1.02, 18 * grow, 14 * grow,  0.22, seed + 119, outCol, hatCol, hc);
      }
      if (cel <= 4) {
        drawSmokeBillow(g, 0, -lift * 0.52, 24 * grow, 17 * grow, 0.05, seed + 127, outCol, hatCol, hc + 1);
      }
    }

    // 4. Spinning Angular Manga Ink Shards & Detached Drift Flecks (Cels 1..8 — 100% opaque!)
    if (cel >= 1) {
      const distBase = 34 + cel * 14;
      const col = cel <= 4 ? INK : (cel <= 6 ? INK_HATCH : INK_LIGHT);
      g.fillStyle = WHITE;
      g.strokeStyle = col;
      g.lineWidth = 1.15;
      for (let i = 0; i < 8; i++) {
        if (cel >= 7 && i % 2 === 1) continue;
        const ang = -Math.PI * 0.5 + ((i / 7) - 0.5) * 2.15 + (h1(seed + i * 67) - 0.5) * 0.16;
        const d = distBase * (0.64 + h1(seed + i * 79) * 0.52);
        const sx = Math.cos(ang) * d;
        const sy = Math.sin(ang) * d;
        const sz = (3.4 + h1(seed + i * 89) * 2.6) * clamp(1.1 - cel * 0.10, 0.35, 1.0);
        g.save();
        g.translate(sx, sy);
        g.rotate(ang + cel * 0.45 + i);
        if (i % 3 === 0) {
          // Sharp angular manga rock/ink shard triangle
          g.beginPath();
          g.moveTo(-sz, sz * 0.45);
          g.lineTo(sz * 0.9, -sz * 0.25);
          g.lineTo(0, -sz * 0.85);
          g.closePath();
          g.fill();
          g.stroke();
        } else {
          // Solid ink impact fleck
          g.fillStyle = col;
          g.beginPath();
          g.ellipse(0, 0, sz * 0.65, sz * 0.32, 0, 0, Math.PI * 2);
          g.fill();
          g.fillStyle = WHITE;
        }
        g.restore();
      }
    }

    g.restore();
    g.restore();
  }

  root.WWMangaFX = Object.freeze({
    drawBlastKO,
    getCelIndex,
    CEL_COUNT: CEL_STOPS.length - 1
  });
})(typeof window !== 'undefined' ? window : globalThis);
