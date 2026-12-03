// The back of the handset drawn flat, for the small pictures: the plate with its drawing (lasered in as far as p),
// the camera bump with its two rings, and the line of the laser where it is writing.
export function back2d(c, cx, cy, h, design, p = 1, hot = '#ff4a00') {
  const w = h * (7.5 / 16.4), x = cx - w / 2, y = cy - h / 2, k = w / 7.5, r = 1.05 * k, b = 0.26 * k, pw = w - 2 * b, ph = h - 2 * b;
  c.save();
  const edge = c.createLinearGradient(x, y, x + w, y + h); edge.addColorStop(0, '#3a3a3e'); edge.addColorStop(0.35, '#141416'); edge.addColorStop(1, '#262629');
  c.beginPath(); c.roundRect(x, y, w, h, r); c.fillStyle = edge; c.fill();
  c.save(); c.beginPath(); c.roundRect(x + b, y + b, pw, ph, r - b); c.clip();
  c.fillStyle = '#18181a'; c.fillRect(x, y, w, h);
  if (design) { if (p >= 1) c.drawImage(design, x + b, y + b, pw, ph); else if (p > 0) c.drawImage(design, 0, 0, design.width, design.height * p, x + b, y + b, pw, ph * p); }
  const sheen = c.createLinearGradient(x, y, x + w, y + h * 0.6); sheen.addColorStop(0, 'rgba(255,255,255,0.07)'); sheen.addColorStop(0.5, 'rgba(255,255,255,0)'); c.fillStyle = sheen; c.fillRect(x, y, w, h);
  if (p > 0 && p < 1) { const ly = y + b + ph * p, g = c.createLinearGradient(0, ly - 26 * k / 10, 0, ly); g.addColorStop(0, 'rgba(255,90,20,0)'); g.addColorStop(1, 'rgba(255,90,20,0.28)'); c.fillStyle = g; c.fillRect(x, ly - 2.6 * k, w, 2.6 * k); c.fillStyle = hot; c.fillRect(x, ly - 1, w, 2); c.fillStyle = '#fff'; c.fillRect(x + w * (0.5 + 0.5 * Math.sin(p * 190)) - 2 * k * 0.2, ly - 2, 0.5 * k, 4); }
  c.restore();
  // the camera bump: moulded out of the back, the camera above and the flash below
  const bx = x + b + 1.62 * k, by = y + b + 2.62 * k;
  c.shadowColor = 'rgba(0,0,0,0.5)'; c.shadowBlur = 0.5 * k; c.shadowOffsetY = 0.12 * k;
  c.beginPath(); c.roundRect(bx - 1.37 * k, by - 2.27 * k, 2.74 * k, 4.54 * k, 1.14 * k); c.fillStyle = '#1c1c1f'; c.fill(); c.shadowColor = 'transparent';
  for (const dy of [-0.98, 0.98]) { c.beginPath(); c.arc(bx, by + dy * k, 0.76 * k, 0, 7); c.fillStyle = '#030304'; c.fill(); c.lineWidth = Math.max(1, 0.06 * k); c.strokeStyle = '#6f6f75'; c.stroke(); }
  c.beginPath(); c.arc(bx, by - 0.98 * k, 0.34 * k, 0, 7); c.fillStyle = '#101016'; c.fill();
  c.beginPath(); c.arc(bx, by + 0.98 * k, 0.27 * k, 0, 7); c.fillStyle = '#ded8c8'; c.fill();
  c.restore();
}
