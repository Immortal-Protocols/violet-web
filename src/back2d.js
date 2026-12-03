// The back of the handset drawn flat, for the small pictures: the plate with its drawing (lasered in as far as p),
// the camera bump with its two rings, and the line of the laser where it is writing.
export function back2d(c, cx, cy, h, design, p = 1, hot = '#ff4a00') {
  const w = h * (7.5 / 16.4), x = cx - w / 2, y = cy - h / 2, k = w / 7.5, r = 1.02 * k, b = 0.24 * k, pw = w - 2 * b, ph = h - 2 * b;
  c.save();
  const edge = c.createLinearGradient(x, y, x + w, y + h); edge.addColorStop(0, '#3a3a3e'); edge.addColorStop(0.35, '#141416'); edge.addColorStop(1, '#262629');
  c.beginPath(); c.roundRect(x, y, w, h, r); c.fillStyle = edge; c.fill();
  c.save(); c.beginPath(); c.roundRect(x + b, y + b, pw, ph, r - b); c.clip();
  c.fillStyle = '#18181a'; c.fillRect(x, y, w, h);
  if (design) { if (p >= 1) c.drawImage(design, x + b, y + b, pw, ph); else if (p > 0) c.drawImage(design, 0, 0, design.width, design.height * p, x + b, y + b, pw, ph * p); }
  const sheen = c.createLinearGradient(x, y, x + w, y + h * 0.6); sheen.addColorStop(0, 'rgba(255,255,255,0.07)'); sheen.addColorStop(0.5, 'rgba(255,255,255,0)'); c.fillStyle = sheen; c.fillRect(x, y, w, h);
  if (p > 0 && p < 1) { const ly = y + b + ph * p, g = c.createLinearGradient(0, ly - 26 * k / 10, 0, ly); g.addColorStop(0, 'rgba(255,90,20,0)'); g.addColorStop(1, 'rgba(255,90,20,0.28)'); c.fillStyle = g; c.fillRect(x, ly - 2.6 * k, w, 2.6 * k); c.fillStyle = hot; c.fillRect(x, ly - 1, w, 2); c.fillStyle = '#fff'; c.fillRect(x + w * (0.5 + 0.5 * Math.sin(p * 190)) - 2 * k * 0.2, ly - 2, 0.5 * k, 4); }
  c.restore();
  // the camera's island: raised out of the back at the corner (the drawing runs over it), the camera above and the lamp below
  const bx = x + 1.54 * k, by = y + 2.345 * k, ix = x + b + 3.12 * k, iy = y + b + 4.44 * k;
  c.save(); c.beginPath(); c.roundRect(x + b, y + b, pw, ph, r - b); c.clip();
  const lip = c.createLinearGradient(ix - 0.5 * k, 0, ix, 0); lip.addColorStop(0, 'rgba(255,255,255,0.05)'); lip.addColorStop(1, 'rgba(0,0,0,0.3)'); c.strokeStyle = lip; c.lineWidth = 0.14 * k;
  c.beginPath(); c.moveTo(ix, y); c.lineTo(ix, iy - 0.8 * k); c.arcTo(ix, iy, ix - 0.8 * k, iy, 0.8 * k); c.lineTo(x, iy); c.strokeStyle = 'rgba(0,0,0,0.42)'; c.stroke();
  c.lineWidth = 0.05 * k; c.strokeStyle = 'rgba(255,255,255,0.07)'; c.beginPath(); c.moveTo(ix - 0.1 * k, y); c.lineTo(ix - 0.1 * k, iy - 0.86 * k); c.arcTo(ix - 0.1 * k, iy - 0.1 * k, ix - 0.86 * k, iy - 0.1 * k, 0.76 * k); c.lineTo(x, iy - 0.1 * k); c.stroke(); c.restore();
  for (const dy of [-0.885, 0.885]) { c.beginPath(); c.arc(bx, by + dy * k, 0.75 * k, 0, 7); c.fillStyle = '#030304'; c.fill(); c.lineWidth = Math.max(1, 0.1 * k); c.strokeStyle = '#4a4a50'; c.stroke(); }
  c.beginPath(); c.arc(bx, by - 0.885 * k, 0.3 * k, 0, 7); c.fillStyle = '#10121c'; c.fill();
  c.beginPath(); c.roundRect(bx - 0.17 * k, by + 0.885 * k - 0.17 * k, 0.34 * k, 0.34 * k, 0.06 * k); c.fillStyle = '#ded8c8'; c.fill();
  c.restore();
}
