// Violet phone edition of Meld. Original game: github.com/wonderdawg/violetos-meld
const motion = {get reduced(){return matchMedia('(prefers-reduced-motion: reduce)').matches}}
const haptic = type => navigator.vibrate?.(type==='tick'?5:12)
const M = {
    vessel: { width: 314, height: 526, line: 41, hold: 25 },
    tiers: [['Seed', 12, 2], ['Berry', 16, 6], ['Apricot', 20.5, 12], ['Citron', 25.5, 20], ['Matcha', 31, 30], ['Lagoon', 37, 45], ['Cobalt', 43.5, 65], ['Iris', 51, 90], ['Rose', 59, 120], ['Moonstone', 68, 160], ['Solaris', 78, 250]],
    hands: [[0, [39, 36, 25]], [3, [33, 30, 23, 14]], [5, [28, 27, 22, 15, 8]]],
    gravity: 890, restitution: 0.2, damp: 0.9975, substeps: 4, iterations: 6, cooldown: 0.36,
    chain: { time: 1.15, most: 6 },
    supernova: 1000,
    line: { settle: 0.9, ends: 2.2, forgives: 2.5 },
    colours: [['#F6F1E6', '#E6DDCB', '#D2C7B0', 0], ['#F6D3C8', '#EBAE9B', '#DC8B74', 0], ['#FFC59A', '#FF9A57', '#F47A2C', 0], ['#F6E59A', '#EBCB52', '#D9AE22', 0], ['#D5DDA6', '#AEBE72', '#879C4C', 0], ['#B9DCD5', '#7DB9B1', '#4C968E', 0], ['#9DB6F8', '#5C84EE', '#2F5BDD', 0], ['#C8BEEF', '#9684DA', '#6C57C2', 0], ['#E3A9BB', '#C46C89', '#9C3F60', 0], ['#F2F3F4', '#D5DAE0', '#B1B9C4', 0.12], ['#FFE08A', '#FFA838', '#FF5A14', 0.3]],
    look: { across: 0.85, grain: { cell: 0.6, light: 0.06, dark: 0.05 }, glow: 1.3 },
    impact: { gather: 0.07, hold: [0, 0, 0, 0], pop: { from: 0.5, speed: 7, stiffness: 320, damping: 19 }, flash: 0, ring: { from: 0.85, to: 1.95, time: 0.38, width: 0.2 }, nudge: { reach: 2.8, speed: [110, 22, 30], stiffness: 340, damping: 24 }, shake: [1.4, 0.9, 1.2, 8], drops: [8, 2, 3, 28] },
    sound: { high: 392, steps: [0, 2, 4, 7, 9, 12], from: 1.7, falls: 0.05, time: 0.26, gain: 0.16 },
    feel: { drop: 'press', land: 'tick', meld: 'commit', chain: 'success', fresh: 'success', line: 'warning', end: 'error' },
  }
const T = M.tiers, TOP = T.length - 1;
const fmt = (n) => Math.round(n).toLocaleString('en-US');
const LOOK = M.look, HIT = M.impact, TAU = 6.2832;

export default {
  id: 'meld', name: 'Meld', icon: 'meld', game: true,
  mount(host, os) {
    host.innerHTML = `<style>
      .ml { flex: 1; min-height: 0; display: flex; flex-direction: column; gap: var(--fp-seam); padding: var(--fp-space-8) var(--fp-margin) 0; }
      .ml-head { flex: none; display: grid; grid-template-columns: minmax(0, 1fr); align-items: end; gap: var(--fp-space-8); padding: 0 var(--fp-space-4) var(--fp-space-4) var(--fp-pad); }
      .ml-score { display: grid; gap: var(--fp-space-2); min-width: 0; }
      /* the vessel: a well cut into the casing. Everything in it is drawn (the canvas takes its inks from here) */
      .ml-vessel { position: relative; flex: 1; min-height: 0; border-radius: var(--fp-shape-tile); background: var(--fp-recess); overflow: hidden; touch-action: none; cursor: grab; --ml-ink: var(--fp-ink-1); --ml-light: var(--fp-key); --ml-line: var(--fp-ink-3); --ml-stop: var(--fp-fault); }
      .ml-vessel canvas { position: absolute; inset: 0; width: 100%; height: 100%; }
      .ml-end { display: grid; gap: var(--fp-space-4); padding: var(--fp-pad-lg); border-radius: var(--fp-shape-key); background: var(--fp-key); color: var(--fp-ink-1); }
      .ml-say { position: absolute; left: var(--fp-pad); top: var(--fp-space-8); display: inline-flex; align-items: center; gap: var(--fp-space-8); font: var(--fp-type-caption); color: var(--fp-ink-1); opacity: 0; transition: opacity var(--fp-duration-quick) var(--fp-ease-standard); pointer-events: none; }
      .ml-say[data-on] { opacity: 1; }
      /* the eleven kinds in a row, small: the ones this run has reached in their colour, the rest faint, a mark under the largest */
      .ml-ladder { flex: none; display: flex; align-items: center; justify-content: space-between; height: var(--fp-size-control-md); padding: 0 var(--fp-pad); border-radius: var(--fp-shape-key); background: var(--fp-key); }
      .ml-ladder i { position: relative; flex: none; border-radius: var(--fp-shape-round); background: var(--fp-line-strong); transition: background-color var(--fp-duration-base) var(--fp-ease-standard), scale var(--fp-spring-snap-duration) var(--fp-spring-snap); }
      .ml-ladder i[data-on] { background: radial-gradient(circle at 34% 30%, var(--_hi), var(--_c) 58%, var(--_lo) 130%); }
      .ml-ladder i[data-top] { scale: 1.18; }
      .ml-ladder i[data-top]::after { content: ''; position: absolute; left: 50%; bottom: calc(var(--fp-space-4) * -1 - var(--fp-space-2)); width: var(--fp-space-2); height: var(--fp-space-2); margin-left: calc(var(--fp-space-2) / -2); border-radius: var(--fp-shape-round); background: var(--fp-ink-1); }
    </style>
    <fp-screen no-scroll><div class="ml">
      <div class="ml-head">
        <div class="ml-score"><span class="app-lg" data-score>0</span><span class="app-fine" data-best>best 0</span></div>
      </div>
      <div class="ml-vessel" data-vessel role="application" aria-label="The vessel. Slide to aim, let go to drop"><canvas data-stage></canvas><div class="ml-say" data-say><fp-lamp state="now"></fp-lamp><span></span></div></div>
      <div class="ml-ladder" data-ladder aria-hidden="true">${T.map(([, r], i) => `<i style="width:${(6 + r * 0.2).toFixed(1)}px;height:${(6 + r * 0.2).toFixed(1)}px;--_hi:${M.colours[i][0]};--_c:${M.colours[i][1]};--_lo:${M.colours[i][2]}"></i>`).join('')}</div>
    </div>
      <fp-sheet label="The vessel is full" modal data-over><div class="ml-end" data-box data-end><span class="app-lg" data-end-score>0</span><span class="app-fine" data-end-line>the vessel is full</span></div><fp-button shape="block" size="key" variant="strong" icon="refresh" data-retry>Again</fp-button></fp-sheet>
    </fp-screen>`;
    const $ = (s) => host.querySelector(s), vessel = $('[data-vessel]'), cv = $('[data-stage]'), g = cv.getContext('2d'), nextCv = null, say = $('[data-say]'), ladder = [...$('[data-ladder]').children];
    let W = 0, H = 0, k = 1, dpr = 1, ink = {};
    const KEY = 'faceplate-meld', saved = (() => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch { return {}; } })();
    let best = saved.best || 0, bestTier = saved.tier || 0;
    // ---------- the run
    let balls, rings, sparks, pops, ghosts, flashes, hold, score, shown, top, cur, next, dropX, aiming, cool, combo, comboT, shake, danger, over, id = 1, seed = (Date.now() & 0xffffff) || 7, sayT = 0, raf = 0, last = 0, wasDanger = false;
    const rnd = () => { seed ^= seed << 13; seed >>>= 0; seed ^= seed >>> 17; seed ^= seed << 5; seed >>>= 0; return seed / 4294967296; };
    const hand = (reached) => { const row = [...M.hands].reverse().find(([from]) => reached >= from)[1], roll = rnd() * 100; let sum = 0; for (let i = 0; i < row.length; i++) { sum += row[i]; if (roll < sum) return i; } return 0; };
    const R = (tier) => T[tier][1] * k, floor = () => H, left = () => 0, right = () => W, lineY = () => H - (M.vessel.height - M.vessel.line) * k, holdY = () => Math.max(R(4) + 4, lineY() - (M.vessel.line + M.vessel.hold) * k);
    const clampX = (x, tier = cur) => Math.min(right() - R(tier) - 2, Math.max(left() + R(tier) + 2, x));
    const ball = (tier, x, y, vx, vy, melded) => ({ id: id++, tier, x, y, vx, vy, a: rnd() * 6.28, w: 0, age: 0, over: 0, pop: melded ? HIT.pop.from : 0.92, popV: melded ? HIT.pop.speed : 1.4, sq: melded ? -0.12 : 0, sqV: 0, ox: 0, oy: 0, ovx: 0, ovy: 0, gone: false, hot: melded ? 1 : 0 });
    function reset() { balls = []; rings = []; sparks = []; pops = []; ghosts = []; flashes = []; hold = 0; score = 0; shown = 0; top = 0; cur = hand(0); next = hand(0); dropX = W / 2; aiming = false; cool = 0; combo = 0; comboT = 0; shake = 0; danger = 0; over = false; wasDanger = false; hud(); drawNext(); $('[data-over]').hide?.(); }
    const tell = (text, ms = 1500) => { say.lastElementChild.textContent = text; say.setAttribute('data-on', ''); sayT = ms; };
    function hud() { $('[data-best]').textContent = `best ${fmt(Math.max(best, score))} · ${T[Math.max(bestTier, top)][0].toLowerCase()}`; ladder.forEach((el, i) => { el.toggleAttribute('data-on', i <= top && balls.length + score > 0); el.toggleAttribute('data-top', i === top && score > 0); }); }
    function keep() { if (score > best || top > bestTier) { best = Math.max(best, score); bestTier = Math.max(bestTier, top); try { localStorage.setItem(KEY, JSON.stringify({ best, tier: bestTier })); } catch {} } }
    function drop() {
      if (over || cool > 0) return;
      balls.push(ball(cur, clampX(dropX), holdY(), (rnd() - 0.5) * 2 * k, 30 * k, false)); cur = next; next = hand(top); dropX = clampX(dropX); cool = M.cooldown; haptic(M.feel.drop); drawNext();
    }
    // where the held sphere will first touch the floor or another sphere
    function landing(x, r) { let y = floor() - r; for (const b of balls) { const dx = b.x - x, rr = r + R(b.tier); if (Math.abs(dx) < rr) y = Math.min(y, b.y - Math.sqrt(rr * rr - dx * dx)); } return y; }
    // one soft note for a meld: lower for a larger kind, a step higher for every step of a chain
    let audio = null;
    function note(tier, chain) {
      const S = M.sound, vol = (os.state?.volume ?? 70) / 100; if (!vol) return;
      try { audio = audio || new (window.AudioContext || window.webkitAudioContext)(); if (audio.state === 'suspended') audio.resume(); const t = audio.currentTime, f = S.high * 2 ** (-tier / TOP) * 2 ** (S.steps[Math.min(S.steps.length, Math.max(1, chain)) - 1] / 12), o = audio.createOscillator(), a = audio.createGain();
        o.type = 'sine'; o.frequency.setValueAtTime(f * S.from, t); o.frequency.exponentialRampToValueAtTime(f, t + S.falls); a.gain.setValueAtTime(0.0001, t); a.gain.exponentialRampToValueAtTime(S.gain * vol, t + 0.006); a.gain.exponentialRampToValueAtTime(0.0001, t + S.time); o.connect(a).connect(window.violetSound ? window.violetSound.output(audio) : audio.destination); o.start(t); o.stop(t + S.time + 0.02); } catch {}
    }
    // what a meld does (interactions.meld.impact): `a` and `b` are the two that met, (x, y) where, `tier` what they became
    function melded(x, y, tier, pts, chain, nova, a, b) {
      const r = nova ? 70 * k : R(tier), still = motion.reduced ? 0 : Math.min(HIT.hold[3], HIT.hold[0] + tier * HIT.hold[1] + (chain - 1) * HIT.hold[2]) * (nova ? 1.6 : 1), old = nova ? TOP : tier - 1;
      hold = Math.max(hold, still);
      if (a && b && !motion.reduced) ghosts.push({ ax: a.x, ay: a.y, bx: b.x, by: b.y, x, y, tier: old, aa: a.a, ba: b.a, t: 0, d: Math.max(HIT.gather, still) });
      if (HIT.flash || nova) flashes.push({ x, y, r: r * (nova ? 2.4 : 1.25), t: 0, d: (HIT.flash || 0.2) + still });
      rings.push({ x, y, r0: r * HIT.ring.from, r1: r * (nova ? 3.4 : HIT.ring.to), w: r * HIT.ring.width, t: -still, d: nova ? 0.7 : HIT.ring.time, c: M.colours[tier][0] });
      if (tier >= 5 || chain >= 3 || nova) rings.push({ x, y, r0: r * 0.6, r1: r * (nova ? 2.6 : 1.7), w: r * 0.12, t: -still - 0.07, d: 0.5, c: M.colours[tier][1] });
      const n = motion.reduced ? 0 : nova ? 44 : Math.min(HIT.drops[3], HIT.drops[0] + tier * HIT.drops[1] + Math.min(4, chain) * HIT.drops[2]);
      for (let i = 0; i < n; i++) { const an = rnd() * TAU, v = (90 + rnd() * 210) * k * (nova ? 1.6 : 1) * (1 + tier * 0.05); sparks.push({ x: x + Math.cos(an) * r * 0.5, y: y + Math.sin(an) * r * 0.5, vx: Math.cos(an) * v, vy: Math.sin(an) * v - 60 * k, t: -still, d: 0.4 + rnd() * 0.35, s: (1.4 + rnd() * 2.6) * k * (1 + tier * 0.06), c: M.colours[i % 3 ? tier : old][i % 2] }); }
      // every sphere near is pushed aside, and comes back (drawn only)
      if (!motion.reduced) { const reach = r * HIT.nudge.reach * (nova ? 1.5 : 1), sp = (HIT.nudge.speed[0] + tier * HIT.nudge.speed[1] + (chain - 1) * HIT.nudge.speed[2]) * k; for (const o of balls) { if (o.gone) continue; const dx = o.x - x, dy = o.y - y, d = Math.hypot(dx, dy); if (d < 1 || d > reach) continue; const f = (1 - d / reach) * sp; o.ovx += (dx / d) * f; o.ovy += (dy / d) * f; } }
      pops.push({ x, y: y - r * 0.4, text: `+${fmt(pts)}`, t: -still, d: chain >= 2 || nova ? 1.05 : 0.72, big: chain >= 2 || tier >= 6 || nova });
      if (nova) shake = 10; else if (tier >= 3 || chain >= 2) shake = Math.max(shake, Math.min(HIT.shake[3], HIT.shake[0] + Math.max(0, tier - 2) * HIT.shake[1] + (chain - 1) * HIT.shake[2]));
      note(tier, chain);
    }
    function step(dt) {
      cool = Math.max(0, cool - dt); shown += (score - shown) * Math.min(1, dt * 12); if (Math.abs(score - shown) < 0.5) shown = score;
      if (comboT > 0) { comboT -= dt; if (comboT <= 0) combo = 0; }
      shake *= Math.exp(-dt * 16); if (shake < 0.15) shake = 0;
      if (sayT > 0) { sayT -= dt * 1000; if (sayT <= 0) say.removeAttribute('data-on'); }
      for (const a of [rings, sparks, pops, ghosts, flashes]) for (let i = a.length - 1; i >= 0; i--) { const o = a[i]; o.t += dt; if (a === sparks && o.t > 0) { o.x += o.vx * dt; o.y += o.vy * dt; o.vy += 520 * k * dt; o.vx *= 0.985; } if (o.t >= o.d) a.splice(i, 1); }
      // the push a meld gives the spheres near it: drawn only, and it comes back
      for (const b of balls) { if (!b.ox && !b.oy && !b.ovx && !b.ovy) continue; b.ovx += (-b.ox * HIT.nudge.stiffness - b.ovx * HIT.nudge.damping) * dt; b.ovy += (-b.oy * HIT.nudge.stiffness - b.ovy * HIT.nudge.damping) * dt; b.ox += b.ovx * dt; b.oy += b.ovy * dt; if (Math.abs(b.ox) + Math.abs(b.oy) + Math.abs(b.ovx) + Math.abs(b.ovy) < 0.05) b.ox = b.oy = b.ovx = b.ovy = 0; }
      if (over) return;
      if (hold > 0) { hold -= dt; return; }   // (the moment a meld holds the vessel still)
      const sub = dt / M.substeps, G = M.gravity * k, e = M.restitution; let landed = 0;
      for (let s = 0; s < M.substeps; s++) {
        for (const b of balls) { b.age += sub; b.vy += G * sub; b.vx *= M.damp; b.vy *= M.damp; b.w *= 0.985; b.x += b.vx * sub; b.y += b.vy * sub; b.a += b.w * sub; }
        const merges = [];
        for (let it = 0; it < M.iterations; it++) {
          for (let i = 0; i < balls.length; i++) { const a = balls[i]; if (a.gone) continue;
            for (let j = i + 1; j < balls.length; j++) { const b = balls[j]; if (b.gone) continue;
              const dx = b.x - a.x, dy = b.y - a.y, min = R(a.tier) + R(b.tier), d2 = dx * dx + dy * dy;
              if (it === 0 && a.tier === b.tier && d2 <= (min + 1.5 * k) ** 2) { a.gone = b.gone = true; merges.push([a, b]); break; }
              if (d2 >= min * min || d2 === 0) continue;
              const d = Math.sqrt(d2), nx = dx / d, ny = dy / d, ma = 1 / R(a.tier) ** 2, mb = 1 / R(b.tier) ** 2, pen = (min - d) / (ma + mb);
              a.x -= nx * pen * ma; a.y -= ny * pen * ma; b.x += nx * pen * mb; b.y += ny * pen * mb;
              const vn = (b.vx - a.vx) * nx + (b.vy - a.vy) * ny;
              if (vn < 0) { const jn = (-(1 + e) * vn) / (ma + mb); a.vx -= jn * ma * nx; a.vy -= jn * ma * ny; b.vx += jn * mb * nx; b.vy += jn * mb * ny;
                const vt = (b.vx - a.vx) * -ny + (b.vy - a.vy) * nx; a.w += (vt / R(a.tier)) * 0.04; b.w -= (vt / R(b.tier)) * 0.04; // (they turn one another as they slide past)
                if (vn < -260 * k) { const hit = Math.min(0.16, -vn / (3000 * k)); for (const o of [a, b]) if (o.age > 0.05 && Math.abs(o.sq) < 0.04) { o.sq = hit; o.sqV = 0; } landed = Math.max(landed, -vn); } }
            }
          }
          for (const b of balls) { if (b.gone) continue; const r = R(b.tier);
            if (b.x < left() + r) { b.x = left() + r; if (b.vx < 0) b.vx *= -e; } else if (b.x > right() - r) { b.x = right() - r; if (b.vx > 0) b.vx *= -e; }
            if (b.y > floor() - r) { b.y = floor() - r; if (b.vy > 0) { if (it === 0 && b.vy > 260 * k) { b.sq = Math.min(0.16, b.vy / (3000 * k)); b.sqV = 0; landed = Math.max(landed, b.vy); } b.vy *= -e; if (Math.abs(b.vy) < 12 * k) b.vy = 0; } b.w += ((b.vx / r) - b.w) * 0.2; } // (on the floor it rolls)
          }
        }
        if (merges.length) {
          const blasts = [];
          for (const [a, b] of merges) {
            const mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2; combo++; comboT = M.chain.time;
            if (a.tier < TOP) { const t2 = a.tier + 1, r = R(t2), pts = T[t2][2] * Math.min(M.chain.most, combo); score += pts;
              balls.push(ball(t2, Math.min(right() - r, Math.max(left() + r, mx)), Math.min(floor() - r, my), (a.vx + b.vx) * 0.38, Math.min(40 * k, Math.max(-130 * k, (a.vy + b.vy) * 0.35 - 47 * k)), true));
              const fresh = t2 > top; if (fresh) { top = t2; tell(`new · ${T[t2][0].toLowerCase()}`, 1700); } else if (combo >= 2) tell(`chain × ${combo}`, 1150);
              melded(mx, my, t2, pts, combo, false, a, b); haptic(fresh ? M.feel.fresh : combo >= 3 ? M.feel.chain : M.feel.meld);
            } else { const pts = M.supernova * Math.min(4, combo); score += pts; top = TOP; blasts.push([mx, my]); melded(mx, my, TOP, pts, combo, true, a, b); tell('supernova', 2400); haptic(M.feel.fresh); }
          }
          balls = balls.filter((b) => !b.gone);
          for (const [bx, by] of blasts) for (const b of balls) { const dx = b.x - bx, dy = b.y - by, d = Math.max(10 * k, Math.hypot(dx, dy)); if (d < 210 * k) { const push = (1 - d / (210 * k)) * 260 * k; b.vx += (dx / d) * push; b.vy += (dy / d) * push - 70 * k; } }
          keep(); hud();
        }
      }
      if (landed > 320 * k) haptic(M.feel.land);
      // the springs of a ball (it springs up when it is made, and is flattened when it lands), and the line
      let most = 0;
      for (const b of balls) {
        b.popV += ((1 - b.pop) * HIT.pop.stiffness - b.popV * HIT.pop.damping) * dt; b.pop = Math.min(1.4, Math.max(0.3, b.pop + b.popV * dt));
        b.sqV += (-b.sq * 290 - b.sqV * 20) * dt; b.sq = Math.min(0.18, Math.max(-0.18, b.sq + b.sqV * dt)); b.hot = Math.max(0, b.hot - dt * 4.5);
        if (b.age > M.line.settle && b.y - R(b.tier) < lineY()) { b.over += dt; most = Math.max(most, b.over); } else b.over = Math.max(0, b.over - dt * M.line.forgives);
      }
      danger = Math.min(1, most / M.line.ends);
      if (danger > 0.02 !== wasDanger) { wasDanger = danger > 0.02; if (wasDanger) haptic(M.feel.line); }
      if (most >= M.line.ends) { over = true; aiming = false; keep(); hud(); haptic(M.feel.end); $('[data-end-score]').textContent = fmt(score); $('[data-end-line]').textContent = `the vessel is full · best ${fmt(best)} · ${T[Math.max(bestTier, top)][0].toLowerCase()}`; setTimeout(() => $('[data-over]').show(), 500); }
    }
    // ---------- drawing: a sphere is a circle with one gradient and a grain. Both are made once for each kind
    const sprites = new Map();
    function sprite(tier) {
      const r = T[tier][1] * k, key = `${tier}:${r.toFixed(2)}:${dpr}`; let s = sprites.get(key); if (s) return s;
      const [hi, base, lo] = M.colours[tier], half = Math.ceil(r) + 1, px = Math.round(half * 2 * dpr), body = document.createElement('canvas'); body.width = body.height = px;
      const c = body.getContext('2d'); c.setTransform(dpr, 0, 0, dpr, 0, 0); const o = r * LOOK.across * 0.7071, gr = c.createLinearGradient(half - o, half - o, half + o, half + o);
      gr.addColorStop(0, hi); gr.addColorStop(0.5, base); gr.addColorStop(1, lo); c.fillStyle = gr; c.beginPath(); c.arc(half, half, r, 0, TAU); c.fill();
      // the grain: a speck for every cell, lighter or darker by chance, cut round. It is drawn turned, over the body
      const n = Math.max(4, Math.round((half * 2) / LOOK.grain.cell)), grain = document.createElement('canvas'); grain.width = grain.height = n; const gc = grain.getContext('2d'), im = gc.createImageData(n, n), d = im.data; let sd = (tier + 1) * 2654435761 >>> 0;
      const rr = (r / LOOK.grain.cell - 0.5) ** 2, mid = (n - 1) / 2;
      for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { sd ^= sd << 13; sd >>>= 0; sd ^= sd >>> 17; sd ^= sd << 5; sd >>>= 0; const v = sd / 4294967296 * 2 - 1, i = (y * n + x) * 4, inside = (x - mid) ** 2 + (y - mid) ** 2 <= rr; const w = v > 0 ? 255 : 0; d[i] = d[i + 1] = d[i + 2] = w; d[i + 3] = inside ? Math.round(Math.abs(v) ** 1.5 * (v > 0 ? LOOK.grain.light : LOOK.grain.dark) * 255) : 0; }
      gc.putImageData(im, 0, 0);
      s = { r, half, body, grain, hi, base, glow: M.colours[tier][3] }; sprites.set(key, s); return s;
    }
    function sphere(c, tier, x, y, r, angle, sx, sy, heat = 0) {
      const s = sprite(tier), q = r / s.r, al = c.globalAlpha;
      if (s.glow) { const gl = c.createRadialGradient(x, y, r * 0.9, x, y, r * LOOK.glow); gl.addColorStop(0, s.hi); gl.addColorStop(1, 'rgba(255,255,255,0)'); c.globalAlpha = al * Math.min(1, s.glow * 1.6); c.fillStyle = gl; c.beginPath(); c.arc(x, y, r * LOOK.glow, 0, TAU); c.fill(); c.globalAlpha = al; }
      c.save(); c.translate(x, y); c.scale(sx * q, sy * q); c.drawImage(s.body, -s.half, -s.half, s.half * 2, s.half * 2);
      c.rotate(angle); c.drawImage(s.grain, -s.half, -s.half, s.half * 2, s.half * 2);
      if (heat > 0.02) { c.globalAlpha = al * Math.min(0.3, heat * 0.3); c.fillStyle = '#fff'; c.beginPath(); c.arc(0, 0, s.r, 0, TAU); c.fill(); }
      c.restore(); c.globalAlpha = al;
    }
    function draw(now) {
      g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, W, H);
      const sh = shake ? [Math.sin(now / 23) * shake * 0.5, Math.cos(now / 17) * shake * 0.5] : [0, 0]; g.translate(sh[0], sh[1]);
      // the line: a hairline; red and beating while a sphere stands over it
      const ly = lineY(), beat = danger > 0.02 ? 0.45 + 0.55 * Math.abs(Math.sin((now / 1000) * (6 + danger * 10))) : 0;
      g.fillStyle = danger > 0.02 ? ink.stop : ink.line; g.globalAlpha = danger > 0.02 ? 0.4 + 0.6 * beat : 0.4; g.fillRect(0, ly - (danger > 0.02 ? 1 : 0.5), W, danger > 0.02 ? 2 : 1); g.globalAlpha = 1;
      // the sphere in the hand, and where it will come to rest
      if (!over) { const r = R(cur), x = clampX(dropX), y = holdY(), to = landing(x, r), ready = cool <= 0 ? 1 : 0.35;
        if (aiming && to - r > y + r + 4) { const gl = g.createLinearGradient(0, y + r, 0, to - r); gl.addColorStop(0, 'rgba(0,0,0,0)'); gl.addColorStop(1, M.colours[cur][1]); g.fillStyle = gl; g.globalAlpha = 0.55; g.fillRect(x - 0.75, y + r + 4, 1.5, to - r - (y + r + 4)); g.globalAlpha = 0.3; sphere(g, cur, x, to, r, 0, 1, 1); g.globalAlpha = 1; }
        g.globalAlpha = ready; sphere(g, cur, x, y, r, 0, 1, 1); g.globalAlpha = 1; }
      // the two that met, sliding into one another
      for (const o of ghosts) { const u = Math.min(1, o.t / o.d), e = 1 - (1 - u) ** 2, r = R(o.tier) * (1 - 0.5 * e); g.globalAlpha = 1 - e; sphere(g, o.tier, o.ax + (o.x - o.ax) * e, o.ay + (o.y - o.ay) * e, r, o.aa, 1, 1); sphere(g, o.tier, o.bx + (o.x - o.bx) * e, o.by + (o.y - o.by) * e, r, o.ba, 1, 1); g.globalAlpha = 1; }
      for (const b of balls) { const r = R(b.tier) * b.pop; sphere(g, b.tier, b.x + b.ox, b.y + b.oy + R(b.tier) * b.sq * 0.6, r, b.a, 1 + b.sq, 1 - b.sq, b.hot); }
      for (const o of flashes) { const u = o.t / o.d, gl = g.createRadialGradient(o.x, o.y, 0, o.x, o.y, o.r * (0.7 + 0.5 * u)); gl.addColorStop(0, 'rgba(255,255,255,1)'); gl.addColorStop(0.55, 'rgba(255,255,255,0.75)'); gl.addColorStop(1, 'rgba(255,255,255,0)'); g.globalAlpha = (1 - u) ** 2; g.fillStyle = gl; g.beginPath(); g.arc(o.x, o.y, o.r * (0.7 + 0.5 * u), 0, TAU); g.fill(); g.globalAlpha = 1; }
      // what a meld throws: a ring of its light that runs out and thins away, drops of both colours, and its points
      for (const o of rings) { if (o.t < 0) continue; const u = o.t / o.d, e = 1 - Math.exp(-u * 5.2), r = o.r0 + (o.r1 - o.r0) * e; g.strokeStyle = o.c; g.lineWidth = Math.max(0.5, o.w * (1 - e)); g.globalAlpha = (1 - u) ** 1.4; g.beginPath(); g.arc(o.x, o.y, r, 0, TAU); g.stroke(); }
      for (const o of sparks) { if (o.t < 0) continue; const u = o.t / o.d; g.globalAlpha = 1 - u * u; g.fillStyle = o.c; g.beginPath(); g.arc(o.x, o.y, o.s * (1 - u * 0.5), 0, TAU); g.fill(); }
      g.textAlign = 'center'; g.textBaseline = 'middle';
      for (const o of pops) { if (o.t < 0) continue; const u = o.t / o.d; g.globalAlpha = u < 0.75 ? 1 : (1 - u) * 4; g.font = o.big ? ink.fontBig : ink.font; const x = Math.min(W - 26, Math.max(26, o.x)), y = o.y - 34 * k * (1 - (1 - u) ** 2); g.fillStyle = ink.ink; g.fillText(o.text, x, y + 0.5); }
      g.globalAlpha = 1;
    }
    function drawNext() { if (!nextCv) return; const c = nextCv.getContext('2d'), s = nextCv.clientWidth || 48; nextCv.width = nextCv.height = Math.round(s * dpr); c.setTransform(dpr, 0, 0, dpr, 0, 0); c.clearRect(0, 0, s, s); if (ink.ink) sphere(c, next, s / 2, s / 2, Math.min(s * 0.42, T[next][1] * 0.62), 0, 1, 1); }
    function size() {
      const r = vessel.getBoundingClientRect(), sc = r.width / vessel.offsetWidth || 1; dpr = window.devicePixelRatio || 1; const w = vessel.clientWidth, h = vessel.clientHeight; if (!w || !h) return;
      const old = W; W = w; H = h; k = W / M.vessel.width; cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
      const cs = getComputedStyle(vessel), v = (n) => cs.getPropertyValue(n).trim();
      sprites.clear(); ink = { ink: v('--ml-ink'), light: v('--ml-light'), line: v('--ml-line'), stop: v('--ml-stop'), font: getComputedStyle($('[data-best]')).font.replace(/\d+(\.\d+)?px/, '13px'), fontBig: getComputedStyle($('[data-best]')).font.replace(/\d+(\.\d+)?px/, '16px') };
      if (!balls) reset(); else if (old && old !== W) for (const b of balls) { b.x *= W / old; } drawNext(); void sc;
    }
    new ResizeObserver(size).observe(vessel);
    // ---------- the hand: slide anywhere in the vessel to aim, let go to drop
    const at = (e) => { const r = vessel.getBoundingClientRect(); return ((e.clientX - r.left) / r.width) * W; };
    vessel.addEventListener('pointerdown', (e) => { if (over) return; try { vessel.setPointerCapture(e.pointerId); } catch {} aiming = true; dropX = at(e); });
    vessel.addEventListener('pointermove', (e) => { if (aiming) dropX = at(e); });
    vessel.addEventListener('pointerup', (e) => { if (!aiming) return; dropX = at(e); aiming = false; drop(); });
    vessel.addEventListener('pointercancel', () => { aiming = false; });
    $('[data-retry]').addEventListener('click', () => { haptic('commit'); reset(); });

    const tick = (now) => {
      raf = requestAnimationFrame(tick); if (!W) return; const dt = Math.min(0.033, Math.max(0.001, (now - last) / 1000 || 0.016)); last = now;
      step(dt); draw(now); const s = fmt(shown), el = $('[data-score]'); if (el.textContent !== s) el.textContent = s;
    };
    const start = () => { cancelAnimationFrame(raf); last = performance.now(); size(); raf = requestAnimationFrame(tick); };



    host.meld = { get state() { return { score, top, balls: balls.length, over, danger, combo, cur, next }; }, drop: (x) => { dropX = x * W; drop(); }, step: (n = 60) => { for (let i = 0; i < n; i++) step(0.016); } };
    start();
    return { onOpen: start, onClose() { cancelAnimationFrame(raf); } };
  },
};
