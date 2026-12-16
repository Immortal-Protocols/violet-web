(() => {
  'use strict';

  const WIDTH = 384, HEIGHT = 216, FLOOR = 182, STEP = 1000 / 60;
  const NAMES = ['VELA', 'BRASS'];
  const ACCENTS = ['#64e2d6', '#ffa159'];
  const MOVES = Object.freeze({
    jab:       { pose: 'punch', start: 3, active: 3, end:  9, reach: 42, height: 42, dmg: 6,  stun: 12, shove:  3 },
    lowJab:    { pose: 'punch', start: 4, active: 3, end:  8, reach: 39, height: 23, dmg: 5,  stun: 11, shove:  2, low: true },
    airJab:    { pose: 'punch', start: 3, active: 5, end: 11, reach: 42, height: 34, dmg: 7,  stun: 12, shove:  3, air: true },
    kick:      { pose: 'kick',  start: 7, active: 4, end: 15, reach: 55, height: 35, dmg: 11, stun: 17, shove:  6 },
    sweep:     { pose: 'kick',  start: 7, active: 5, end: 18, reach: 56, height: 13, dmg: 10, stun: 19, shove:  7, low: true },
    airKick:   { pose: 'kick',  start: 5, active: 7, end: 14, reach: 52, height: 20, dmg: 10, stun: 16, shove:  5, air: true },
    flare:     { pose: 'special', start: 9, active: 1, end: 23, reach: 0, height: 34, dmg: 13, stun: 19, shove: 9 }
  });
  const clamp = (n, low, high) => Math.min(high, Math.max(low, n));
  const inputState = () => ({ left: false, right: false, up: false, down: false, punch: false, kick: false, special: false });

  // Bitmap glyphs keep the HUD sharp at the arena's native resolution. Each
  // colour is rasterized once; labels and numbers share the same small atlas.
  const glyphs = {
    A:'01110 10001 10001 11111 10001 10001 10001', B:'11110 10001 10001 11110 10001 10001 11110',
    C:'01111 10000 10000 10000 10000 10000 01111', D:'11110 10001 10001 10001 10001 10001 11110',
    E:'11111 10000 10000 11110 10000 10000 11111', F:'11111 10000 10000 11110 10000 10000 10000',
    G:'01111 10000 10000 10111 10001 10001 01111', H:'10001 10001 10001 11111 10001 10001 10001',
    I:'11111 00100 00100 00100 00100 00100 11111', J:'00111 00010 00010 00010 00010 10010 01100',
    K:'10001 10010 10100 11000 10100 10010 10001', L:'10000 10000 10000 10000 10000 10000 11111',
    M:'10001 11011 10101 10101 10001 10001 10001', N:'10001 11001 11001 10101 10011 10011 10001',
    O:'01110 10001 10001 10001 10001 10001 01110', P:'11110 10001 10001 11110 10000 10000 10000',
    Q:'01110 10001 10001 10001 10101 10010 01101', R:'11110 10001 10001 11110 10100 10010 10001',
    S:'01111 10000 10000 01110 00001 00001 11110', T:'11111 00100 00100 00100 00100 00100 00100',
    U:'10001 10001 10001 10001 10001 10001 01110', V:'10001 10001 10001 10001 10001 01010 00100',
    W:'10001 10001 10001 10101 10101 11011 10001', X:'10001 10001 01010 00100 01010 10001 10001',
    Y:'10001 10001 01010 00100 00100 00100 00100', Z:'11111 00001 00010 00100 01000 10000 11111',
    '0':'01110 10001 10011 10101 11001 10001 01110', '1':'00100 01100 00100 00100 00100 00100 01110',
    '2':'01110 10001 00001 00110 01000 10000 11111', '3':'11110 00001 00001 01110 00001 00001 11110',
    '4':'00010 00110 01010 10010 11111 00010 00010', '5':'11111 10000 10000 11110 00001 00001 11110',
    '6':'01110 10000 10000 11110 10001 10001 01110', '7':'11111 00001 00010 00100 00100 01000 01000',
    '8':'01110 10001 10001 01110 10001 10001 01110', '9':'01110 10001 10001 01111 00001 00001 01110',
    '!':'00100 00100 00100 00100 00100 00000 00100', '.':'00000 00000 00000 00000 00000 00000 00100',
    '-':'00000 00000 00000 11111 00000 00000 00000', ' ':'00000 00000 00000 00000 00000 00000 00000'
  };
  const atlasByColor = new Map();
  function lettering(g, str, x, y, color, scale = 1, anchor = 'left') {
    let atlas = atlasByColor.get(color);
    if (!atlas) {
      atlas = document.createElement('canvas');
      atlas.width = 96 * 6; atlas.height = 7;
      const pen = atlas.getContext('2d');
      pen.fillStyle = color;
      for (const [letter, data] of Object.entries(glyphs)) {
        const left = (letter.charCodeAt(0) - 32) * 6;
        data.split(' ').forEach((row, r) => {
          for (let c = 0; c < 5; c++) if (row[c] === '1') pen.fillRect(left + c, r, 1, 1);
        });
      }
      atlasByColor.set(color, atlas);
    }
    const width = (str.length * 6 - 1) * scale;
    let dx = Math.round(x - (anchor === 'middle' ? width / 2 : anchor === 'right' ? width : 0));
    for (let i = 0; i < str.length; i++, dx += 6 * scale) {
      g.drawImage(atlas, (str.charCodeAt(i) - 32) * 6, 0, 5, 7, dx, y, 5 * scale, 7 * scale);
    }
  }

  function makeFighter(id) {
    return {
      id, x: id ? 257 : 127, y: FLOOR, vx: 0, vy: 0, facing: id ? -1 : 1,
      hp: 100, trailHp: 100, meter: 40, grounded: true, crouch: false, guard: false,
      move: null, age: 0, connected: false, stun: 0, guardingHit: false,
      key: inputState(), buffer: [], lastDown: -100, lastDiagonal: -100, lastForward: -100,
      brain: 0, hitCount: 0, comboAge: 0, combo: 0, knock: 0
    };
  }

  class Game {
    constructor(canvas, callbacks = {}) {
      this.canvas = canvas;
      canvas.width = WIDTH; canvas.height = HEIGHT;
      this.g = canvas.getContext('2d', { alpha: false });
      this.g.imageSmoothingEnabled = false;
      this.callbacks = callbacks;
      this.phase = 'attract';
      this.tick = 0; this.frames = 0; this.clock = 0; this.lastFrame = null;
      this.rng = 91; this.demo = false; this.round = 1; this.wins = [0,0];
      this.resetRound();
    }

    resetRound() {
      this.fighters = [makeFighter(0), makeFighter(1)];
      this.shots = []; this.sparks = []; this.stopTicks = 0;
      this.secondsTicks = 60 * 60; this.phaseAge = 0; this.world = 0;
      this.winner = -1; this.finish = ''; this.shake = 0;
    }

    setPhase(phase) {
      this.phase = phase;
      this.phaseAge = 0;
      if (this.callbacks.onPhase) this.callbacks.onPhase(phase, this);
    }
    sound(cue) { if (this.callbacks.onSound) this.callbacks.onSound(cue); }
    random() {
      this.rng = (Math.imul(this.rng, 1664525) + 1013904223) >>> 0;
      return this.rng / 4294967296;
    }
    start({demo = false} = {}) {
      this.demo = demo;
      this.rng = demo ? 40329 : ((Date.now() >>> 0) || 91);
      this.wins = [0,0]; this.round = 1;
      this.resetRound();
      this.setPhase('intro');
      this.sound('round');
    }
    attract() {
      this.demo = false; this.wins = [0,0]; this.round = 1;
      this.resetRound(); this.setPhase('attract');
    }
    pause() {
      if (!['intro','fight','roundover'].includes(this.phase)) return;
      this.beforePause = this.phase; this.beforePauseAge = this.phaseAge;
      this.releaseAll(); this.setPhase('paused');
    }
    resume() {
      if (this.phase !== 'paused') return;
      this.setPhase(this.beforePause); this.phaseAge = this.beforePauseAge;
      this.clock = 0; this.lastFrame = null;
    }
    releaseAll() {
      for (const f of this.fighters) {
        f.key = inputState(); f.buffer.length = 0;
        f.lastDown = f.lastDiagonal = f.lastForward = -100;
      }
    }

    input(action, pressed) {
      if (this.demo || !['intro','fight'].includes(this.phase)) return;
      this.control(this.fighters[0], action, !!pressed);
    }
    control(f, action, pressed) {
      if (!Object.prototype.hasOwnProperty.call(f.key, action) || f.key[action] === pressed) return;
      f.key[action] = pressed;
      const forward = f.key[f.facing === 1 ? 'right' : 'left'];
      if (f.key.down && !forward) f.lastDown = this.tick;
      if (f.key.down && forward) f.lastDiagonal = this.tick;
      if (!f.key.down && forward && f.lastDiagonal >= f.lastDown && this.tick - f.lastDown <= 22) f.lastForward = this.tick;
      if (!pressed || !['punch','kick','special','up'].includes(action)) return;
      if (action === 'punch' && this.tick - f.lastForward <= 8 && f.meter >= 35) {
        action = 'special'; f.lastForward = f.lastDiagonal = f.lastDown = -100;
      }
      f.buffer.push({ action, until: this.tick + (action === 'special' ? 12 : 8) });
      if (f.buffer.length > 5) f.buffer.shift();
    }
    brain(f, other) {
      if (--f.brain > 0) return;
      f.brain = 7 + Math.floor(this.random() * 9);
      const gap = Math.abs(f.x - other.x), r = this.random();
      const front = f.facing > 0 ? 'right' : 'left', back = f.facing > 0 ? 'left' : 'right';
      const threat = other.move || this.shots.some(p => p.owner !== f.id && Math.abs(p.x - f.x) < 83);
      f.key.left = f.key.right = f.key.down = false;
      if (threat && r < .48) {
        f.key[back] = true; f.key.down = other.crouch;
        return;
      }
      if (gap > 64) {
        f.key[front] = true;
        if (gap > 100 && r < .21 && f.meter >= 35) this.request(f, 'special');
        else if (r > .81 && gap < 145) this.request(f, 'up');
      } else if (gap > 43 && r > .31) {
        f.key[front] = true;
        if (r > .56) this.request(f, 'kick');
      } else if (r < .17) {
        f.key[back] = true;
      } else {
        f.key.down = r < .39 && f.grounded;
        if (gap > 38 && r < .56) f.key[front] = true;
        this.request(f, r > .55 ? 'punch' : 'kick');
      }
    }
    request(f, action) {
      this.control(f,action,true); this.control(f,action,false);
    }

    newMove(f, action) {
      if (action === 'special') {
        if (!f.grounded || f.meter < 35) return false;
        f.meter -= 35; f.move = MOVES.flare; f.crouch = false;
      } else if (action === 'kick') f.move = !f.grounded ? MOVES.airKick : f.key.down ? MOVES.sweep : MOVES.kick;
      else f.move = !f.grounded ? MOVES.airJab : f.key.down ? MOVES.lowJab : MOVES.jab;
      f.age = 0; f.connected = false; f.guard = false;
      this.sound(f.move === MOVES.flare ? 'charge' : 'swing');
      return true;
    }

    advance(f, other) {
      if (f.comboAge > 0) f.comboAge--;
      if (f.stun > 0) f.stun--;
      if (f.move) {
        f.age++;
        if (f.age >= f.move.start + f.move.active + f.move.end) f.move = null;
      }
      if (!f.move && !f.stun && Math.abs(other.x - f.x) > 2) f.facing = other.x >= f.x ? 1 : -1;
      const axis = Number(f.key.right) - Number(f.key.left);
      f.crouch = f.grounded && (f.move ? !!f.move.low : f.key.down);
      f.guard = !f.move && !f.stun && f.grounded && axis === -f.facing;
      let consumed = false;
      for (let i = 0; i < f.buffer.length;) {
        const item = f.buffer[i], action = item.action;
        if (item.until < this.tick) { f.buffer.splice(i,1); continue; }
        const cancel = action === 'special' && f.move && f.move !== MOVES.flare && f.connected && f.age < f.move.start + f.move.active + 6;
        if (!consumed && !f.stun && (!f.move || cancel)) {
          if (action === 'up' && f.grounded) {
            f.vy = -5.65; f.vx = axis * 1.72; f.grounded = false; f.crouch = false; f.guard = false;
            this.sound('jump'); consumed = true;
          } else if (action !== 'up') consumed = this.newMove(f, action);
          if (consumed) { f.buffer.splice(i,1); continue; }
        }
        i++;
      }
      if (f.grounded) {
        f.vx = (!f.stun && !f.move && !f.crouch) ? axis * (axis === f.facing ? 1.57 : .98) : 0;
      } else {
        f.vy += .32;
        f.y += f.vy;
        if (f.y >= FLOOR && f.vy > 0) {
          f.y = FLOOR; f.vy = 0; f.grounded = true;
          if (f.move && f.move.air) f.move = null;
        }
      }
      f.x = clamp(f.x + f.vx + f.knock, 17, WIDTH-17);
      f.knock *= .63;
      if (Math.abs(f.knock) < .09) f.knock = 0;
      if (f.move === MOVES.flare && f.age === f.move.start) {
        this.shots.push({ x: f.x + f.facing * 24, y: f.y - 34, dir: f.facing, owner: f.id });
        this.sound('bolt');
      }
      f.meter = Math.min(100, f.meter + .021);
    }

    separate(a,b) {
      if (Math.abs(a.y - b.y) > 44) return;
      const delta = b.x - a.x, overlap = 23 - Math.abs(delta);
      if (overlap <= 0) return;
      const sign = delta >= 0 ? 1 : -1;
      a.x = clamp(a.x - sign * overlap / 2, 17, WIDTH-17);
      b.x = clamp(a.x + sign * 23, 17, WIDTH-17);
      a.x = b.x - sign * 23;
    }
    melee(a,b) {
      const m = a.move;
      if (!m || m === MOVES.flare || a.connected || a.age < m.start || a.age >= m.start + m.active) return null;
      const reach = (b.x - a.x) * a.facing;
      const y = a.y - m.height;
      if (reach < -4 || reach > m.reach + 6 || y < b.y - (b.crouch ? 40 : 65) - 3 || y > b.y + 2) return null;
      a.connected = true;
      return { a, b, m, dir: a.facing, y, x: b.x - a.facing * 7 };
    }

    impact({a,b,m,dir,x,y,projectile = false}) {
      const guarding = (b.guard || (b.stun && b.guardingHit)) && b.key[dir === 1 ? 'right' : 'left'];
      const blocked = guarding && (!m.low || b.key.down) && (!m.air || !b.key.down);
      const damage = blocked ? (projectile ? 2 : 0) : m.dmg;
      const chaining = b.stun > 0 && !b.guardingHit;
      b.hp = Math.max(0, b.hp - damage);
      b.move = null; b.stun = blocked ? 8 : m.stun; b.guardingHit = !!blocked;
      b.knock = dir * (blocked ? m.shove * .3 : m.shove * .59);
      if (b.x < 23 || b.x > WIDTH - 23) a.knock = -dir * m.shove * .4;
      b.meter = Math.min(100, b.meter + (blocked ? 3 : 6));
      a.meter = Math.min(100, a.meter + (projectile ? 0 : blocked ? 3 : 7));
      if (!blocked) {
        a.hitCount++; a.combo = chaining ? a.combo + 1 : 1;
        a.comboAge = a.combo > 1 ? 46 : 0;
      }
      this.shake = blocked ? 1 : m.dmg >= 10 ? 3 : 2;
      this.stopTicks = Math.max(this.stopTicks, blocked ? 2 : m.dmg >= 10 ? 5 : 3);
      this.sparks.push({x, y, tick: 0, blocked});
      this.sound(blocked ? 'block' : m.dmg >= 10 ? 'heavy' : 'hit');
    }

    finishRound() {
      const [a,b] = this.fighters;
      this.winner = a.hp === b.hp ? -1 : a.hp > b.hp ? 0 : 1;
      this.finish = a.hp <= 0 || b.hp <= 0 ? 'K.O.' : 'TIME';
      if (this.winner !== -1) this.wins[this.winner]++;
      this.shots.length = 0; this.sparks.length = 0;
      this.releaseAll(); this.setPhase('roundover'); this.sound('ko');
    }
    step() {
      this.tick++;
      if (this.phase === 'paused') return;
      this.phaseAge++;
      if (this.phase === 'attract') { this.world++; return; }
      if (this.phase === 'matchover') {
        if (this.demo && this.phaseAge >= 80) this.start({demo:true});
        return;
      }
      if (this.phase === 'roundover') {
        this.world++;
        for (const f of this.fighters) f.y = Math.min(FLOOR, f.y + 2.5);
        if (this.phaseAge >= 110) {
          if (Math.max(...this.wins) >= 2) this.setPhase('matchover');
          else {
            if (this.winner !== -1) this.round++;
            this.resetRound(); this.setPhase('intro'); this.sound('round');
          }
        }
        return;
      }
      if (this.phase === 'intro') {
        this.world++;
        if (this.phaseAge >= 58) { this.setPhase('fight'); this.sound('fight'); }
        return;
      }
      if (this.stopTicks > 0) { this.stopTicks--; return; }
      this.world++; this.secondsTicks--;
      const [a,b] = this.fighters;
      if (this.demo) this.brain(a,b);
      this.brain(b,a);
      this.advance(a,b); this.advance(b,a); this.separate(a,b);
      for (const f of this.fighters) {
        if (f.trailHp > f.hp && !f.stun) f.trailHp = Math.max(f.hp, f.trailHp - 1);
      }
      if (this.shake > 0) this.shake--;
      for (let i = this.sparks.length - 1; i >= 0; i--) {
        if (++this.sparks[i].tick > 7) this.sparks.splice(i,1);
      }
      const hitA = this.melee(a,b), hitB = this.melee(b,a);
      if (hitA) this.impact(hitA);
      if (hitB) this.impact(hitB);
      for (let i = this.shots.length - 1; i >= 0; i--) {
        const p = this.shots[i];
        p.x += p.dir * 3.75;
        const target = this.fighters[1 - p.owner];
        if (Math.abs(p.x - target.x) <= 16 && p.y >= target.y - (target.crouch ? 40 : 65) && p.y <= target.y + 2) {
          this.impact({a:this.fighters[p.owner],b:target,m:MOVES.flare,dir:p.dir,x:p.x,y:p.y,projectile:true});
          this.shots.splice(i,1);
        } else if (p.x < -12 || p.x > WIDTH+12) this.shots.splice(i,1);
      }
      if (a.hp <= 0 || b.hp <= 0 || this.secondsTicks <= 0) this.finishRound();
    }
    frame(timestampMs) {
      if (!Number.isFinite(timestampMs)) return;
      if (this.lastFrame === null) this.lastFrame = timestampMs;
      this.clock += clamp(timestampMs - this.lastFrame, 0, STEP * 5);
      this.lastFrame = timestampMs;
      while (this.clock + .00001 >= STEP) { this.step(); this.clock -= STEP; }
      this.render(); this.frames++;
    }

    pose(f) {
      const phase = this.phase === 'paused' ? this.beforePause : this.phase;
      if (phase === 'roundover' || phase === 'matchover') return f.id === this.winner ? 'win' : this.winner === -1 ? 'idle' : 'ko';
      if (f.stun) return f.guardingHit ? 'block' : 'hit';
      if (f.move) return f.move.pose;
      if (!f.grounded) return 'jump';
      if (f.crouch) return 'crouch';
      if (Math.abs(f.vx) > .2) return 'walk';
      return 'idle';
    }
    posePhase(f, pose = this.pose(f)) {
      // The most extended sprite coincides with active collision frames.
      let fraction = (this.world % 36) / 35;
      if (f.move) {
        const m = f.move;
        fraction = f.age < m.start ? .37 * f.age / m.start : f.age < m.start + m.active
          ? .42 + .19 * (f.age - m.start) / m.active : .62 + .38 * (f.age - m.start - m.active) / m.end;
      } else if (pose === 'ko' || pose === 'win') fraction = clamp((this.phase === 'matchover' ? 110 : this.phaseAge) / 22, 0, 1);
      else if (pose === 'jump') fraction = clamp((f.vy + 5.65) / 11.3, 0, 1);
      return fraction;
    }
    drawFighter(f) {
      const pose = this.pose(f), fraction = this.posePhase(f,pose);
      // Keep the feet planted while compressing low strike silhouettes.
      const lowAttack = f.move && f.move.low && !f.stun;
      if (lowAttack) {
        this.g.save(); this.g.translate(0,Math.round(f.y)); this.g.scale(1,.70);
        window.Art.fighter(this.g,Math.round(f.x),0,f.facing,f.id,pose,fraction,this.world); this.g.restore();
      } else window.Art.fighter(this.g,Math.round(f.x),Math.round(f.y),f.facing,f.id,pose,fraction,this.world);
    }
    effects() {
      const g = this.g;
      for (const p of this.shots) {
        const x = Math.round(p.x), y = Math.round(p.y);
        g.save(); g.translate(x,y); g.scale(p.dir,1);
        g.fillStyle = p.owner ? '#a74239' : '#167698';
        g.fillRect(-15,-2,23,5); g.fillRect(-9,-5,13,11);
        g.fillStyle = ACCENTS[p.owner]; g.fillRect(-11,-1,18,3); g.fillRect(-6,-4,11,9); g.fillRect(-3,-6,6,13);
        g.fillStyle = '#fff4cd'; g.fillRect(0,-3,5,7); g.fillRect(4,-1,4,3);
        g.fillRect(-12-((this.world>>1)%4),-4,5,1);
        g.restore();
      }
      for (const s of this.sparks) {
        const x = Math.round(s.x), y = Math.round(s.y), d = 2 + s.tick;
        const light = s.blocked ? '#85ecf1' : '#ffd45b';
        g.fillStyle = light;
        g.fillRect(x-3*d,y,2*d,2); g.fillRect(x+d,y-2,2*d,2);
        g.fillRect(x,y-2*d,2,d); g.fillRect(x+1,y+d,2,d);
        for (const sign of [-1,1]) {
          g.fillRect(x+sign*d-1,y-d,3,2); g.fillRect(x-sign*d-1,y+d,3,2);
        }
        if (s.tick < 4) {
          g.fillStyle = '#fff7ce'; g.fillRect(x-4,y-1,9,3); g.fillRect(x-1,y-5,3,11);
        }
      }
    }
    hud() {
      const g = this.g;
      for (const f of this.fighters) {
        const right = f.id === 1, ox = right ? 220 : 31, w = 133;
        const px = right ? 356 : 4;
        g.fillStyle = '#131722'; g.fillRect(px-1,3,26,28);
        g.fillStyle = ACCENTS[f.id]; g.fillRect(px-1,3,26,1);
        window.Art.portrait(g,px,4,f.id,1);
        g.fillStyle = '#121621'; g.fillRect(ox-1,5,w+2,14);
        g.fillStyle = '#e5d7a8'; g.fillRect(ox,6,w,1); g.fillRect(ox,16,w,1);
        g.fillStyle = '#422e3c'; g.fillRect(ox,7,w,9);
        const hp = Math.ceil(w*f.hp/100), lost = Math.ceil(w*f.trailHp/100);
        g.fillStyle = '#e15838'; g.fillRect(right ? ox : ox+w-lost,7,lost,9);
        const hx = right ? ox : ox+w-hp;
        g.fillStyle = f.hp < 24 ? '#e85c51' : '#f6c452'; g.fillRect(hx,7,hp,9);
        g.fillStyle = f.hp < 24 ? '#ff9980' : '#fff0a2'; g.fillRect(hx,7,hp,2);
        g.fillStyle = f.hp < 24 ? '#ad3840' : '#bb7737'; g.fillRect(hx,14,hp,2);
        const nameX = right ? ox+w : ox, anchor = right ? 'right' : 'left';
        lettering(g,NAMES[f.id],nameX+1,21,'#181620',1,anchor);
        lettering(g,NAMES[f.id],nameX,20,'#fff0ce',1,anchor);
        for (let j=0;j<2;j++) {
          const dx = right ? ox + j*8 : ox+w-5-j*8;
          g.fillStyle = '#151923'; g.fillRect(dx-1,21,7,6);
          g.fillStyle = this.wins[f.id] > j ? '#ffd15f' : '#62616b';
          g.fillRect(dx,22,5,3); g.fillRect(dx+1,21,3,5);
        }
        const meterX = right ? 294 : 5, mw = 85;
        g.fillStyle='#111922'; g.fillRect(meterX-1,202,mw+2,10);
        g.fillStyle = '#40404c'; g.fillRect(meterX,204,mw,6);
        const fill = Math.floor(mw*f.meter/100);
        g.fillStyle = ACCENTS[f.id]; g.fillRect(right ? meterX+mw-fill : meterX,204,fill,6);
        g.fillStyle = '#fff0c5'; g.fillRect(right ? meterX+mw-fill : meterX,204,fill,1);
        for (let j=1;j<=2;j++) { const off = Math.round(mw*.35*j); g.fillStyle='#111922'; g.fillRect(meterX + (right ? mw-off : off),204,1,6); }
        if (f.comboAge > 0) lettering(g,f.combo+' HIT',right ? 346 : 38,38,'#ffebaa',1,right?'right':'left');
      }
      g.fillStyle = '#101522'; g.fillRect(171,3,42,24); g.fillRect(174,2,36,26);
      g.fillStyle = '#bc8059'; g.fillRect(177,2,30,1); g.fillRect(177,26,30,1);
      const seconds = Math.ceil(this.secondsTicks/60);
      lettering(g,String(seconds).padStart(2,'0'),192,8,seconds <= 10 ? '#ff7966' : '#ffdb79',2,'middle');
    }
    banner(text,sub) {
      const g = this.g, scale = text.length > 8 ? 2 : 3;
      const w = Math.max((text.length * 6 - 1)*scale+18, (sub.length*6)-1+16), x = Math.round((WIDTH-w)/2);
      g.fillStyle = '#101522'; g.fillRect(x,66,w,41);
      g.fillStyle = '#b87548'; g.fillRect(x+3,66,w-6,1); g.fillRect(x+3,106,w-6,1);
      const ty = scale === 3 ? 70 : 74;
      lettering(g,text,193,ty+1,'#8c513f',scale,'middle');
      lettering(g,text,192,ty,'#ffe7a4',scale,'middle');
      lettering(g,sub,192,96,'#e2d7ca',1,'middle');
    }
    render() {
      const g = this.g;
      window.Art.stage(g,this.world);
      const shake = this.shake > 0 && this.stopTicks > 0;
      if (shake) { g.save(); g.translate((this.stopTicks % 2 ? 1 : -1)*Math.min(2,this.shake),0); }
      this.drawFighter(this.fighters[0]); this.drawFighter(this.fighters[1]);
      this.effects();
      if (shake) g.restore();
      if (this.phase !== 'attract') this.hud();
      if (this.phase === 'intro') this.banner('ROUND '+this.round,'FIRST TO TWO');
      else if (this.phase === 'fight' && this.phaseAge < 22) this.banner('FIGHT!','');
      else if (this.phase === 'roundover') {
        if (this.phaseAge < 36) this.banner(this.finish,'');
        else this.banner(this.winner < 0 ? 'DRAW' : NAMES[this.winner]+' WINS', this.winner < 0 ? 'REPLAY ROUND' : 'ROUND '+this.round);
      }
    }
    stats() {
      return {
        phase:this.phase, demo:this.demo, ticks:this.tick, frames:this.frames, round:this.round,
        wins:[...this.wins], seconds:Math.ceil(this.secondsTicks/60), winner:this.winner,
        hp:this.fighters.map(f=>f.hp), meter:this.fighters.map(f=>Math.round(f.meter)),
        x:this.fighters.map(f=>Math.round(f.x)), y:this.fighters.map(f=>Math.round(f.y)),
        pose:this.fighters.map(f=>this.pose(f)), hits:this.fighters.map(f=>f.hitCount), projectiles:this.shots.length
      };
    }
  }
  window.Game = Game;
})();
