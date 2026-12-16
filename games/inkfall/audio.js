/* Ink foley. Render little one-shot buffers on demand and reuse them.
   The random stream is separate so the mix never affects enemy behaviour. */
(() => {
  'use strict';
  const rate = 24000, tau = 2 * Math.PI;
  let seed = 1931;
  function rand() {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  }
  // Buffer length, peak level, maximum pitch variation, retrigger interval.
  const cues = {
    slash:   [.40,.50,.14,.046], heavy:  [.64,.65,.08,.070],
    dash:    [.37,.39,.10,.070], jump:   [.32,.30,.10,.060],
    land:    [.25,.34,.12,.080], hit:    [.32,.63,.12,.038],
    kill:    [.64,.52,.10,.070], hurt:   [.76,.66,.06,.090],
    parry:   [1.1,.56,.04,.110], special:[1.6,.72,.02,.200],
    charge:  [.69,.30,.03,.200], start:  [1.6,.53,  0,.300],
    wave:    [1.3,.45,  0,.300], over:   [2.5,.54,  0,.300],
    ui:      [.12,.22,.05,.045], heal:   [1.1,.29,  0,.150]
  };
  let ctx, bus, room, playing = false, muted = false, paused = false;
  const cache = new Map(), last = new Map(), voices = new Map();

  function render(name) {
    if (cache.has(name)) return cache.get(name);
    const [length, peak] = cues[name];
    const buffer = ctx.createBuffer(1, Math.ceil(length*rate), rate);
    const data = buffer.getChannelData(0);
    // An exponentially falling membrane or an inharmonic metallic partial.
    function ring(at, sec, level, hz, end=hz, attack=.0015) {
      const off = Math.floor(at*rate), n = Math.min(sec*rate | 0, data.length-off);
      const pole = Math.exp(-6/n), step = tau/rate;
      let phase = 0, fall = 1;
      for (let i=0;i<n;i++,fall*=pole) {
        phase += step * (end + (hz-end)*fall);
        data[i+off] += level * Math.sin(phase) * fall * Math.min(1,i/(rate*attack));
      }
    }
    // Brush strokes: noise through a moving resonator, with an asymmetric envelope.
    function air(at, sec, level, from, to, attack=.14, q=1.45) {
      const off = Math.floor(at*rate), n = Math.min(sec*rate | 0, data.length-off);
      const rise = n*attack, step = Math.pow(to/from,1/n);
      let a=0,b=0,c=0,hz=from,p=0,r=0,u=0,v=0;
      for (let i=0;i<n;i++,hz*=step) {
        if (!(i&15)) {
          const pole = Math.exp(-Math.PI*hz/(rate*q));
          a = pole*2*Math.cos(tau*hz/rate);
          b = pole*pole;
          c = Math.sqrt(1-b);
        }
        const x = rand()*2-1, y = c*(x-v)+a*p-b*r;
        r=p; p=y; v=u; u=x;
        const env = i<rise ? i/rise : (n-i)/(n-rise);
        data[i+off] += level*y*env*env;
      }
    }
    function splinters(at, sec, amount, level) {
      for (let i=0;i<amount;i++) {
        const x=(i+rand())/amount;
        air(at+x*x*sec,.006+rand()*.03,level*(1-x),1400+rand()*4700,650,.09,2);
      }
    }
    function bell(at, sec, level, hz) {
      ring(at,sec,level,hz,hz,.004);
      ring(at,sec*.76,.58*level,hz*1.008);
      ring(at,sec*.59,.39*level,hz*2.64);
      ring(at,sec*.36,.24*level,hz*4.09);
    }
    function thump(at, sec, level, hz) {
      ring(at,sec,level,4*hz,hz);
      ring(at,sec*.64,level*.37,3.2*hz,1.53*hz);
      air(at,sec*.46,level*.63,hz*9,hz*1.8,.035);
    }
    function cut(at, sec, level) {
      air(at,sec,level,1920,180,.24,2);
      air(at+.04*sec,sec*.46,level*.85,5700,1170,.43,2.4);
      air(at+.14*sec,sec*.7,level*.7,870,110,.12,3);
      splinters(at+.18*sec,sec*.48,6,.56*level);
      ring(at+.19*sec,sec*1.35,.19*level,1943,1344);
    }
    switch (name) {
      case 'slash':
        cut(0,.245,1); air(.005,.084,.51,260,2200,.59);
        break;
      case 'heavy':
        cut(.011,.39,.83); thump(.083,.44,1.32,56);
        air(0,.17,.87,188,690,.44); bell(.083,.41,.22,617);
        break;
      case 'dash':
        air(0,.31,1.1,1470,110,.21); air(0,.095,.63,110,2800,.61);
        splinters(.026,.21,16,.47); break;
      case 'jump':
        air(0,.18,.95,126,980,.46); air(.02,.27,.5,980,320,.25);
        splinters(0,.077,5,.58); break;
      case 'land':
        thump(0,.21,.87,82); air(0,.14,.46,1500,230,.09);
        splinters(.008,.18,10,.61); break;
      case 'hit':
        thump(0,.27,1,72); air(.001,.055,.86,3650,310,.085);
        ring(.012,.071,.4,670,250); splinters(.004,.105,9,.82); break;
      case 'kill':
        air(0,.13,.88,3250,530,.09); air(.015,.5,.63,880,112,.13,3.1);
        splinters(0,.42,31,.84); ring(.018,.48,.58,143,42); break;
      case 'hurt':
        thump(0,.63,1.12,48); thump(.092,.52,.7,51);
        air(0,.15,.69,1230,81,.04); air(.016,.55,.49,419,116,.24,6);
        splinters(0,.18,11,.62); break;
      case 'parry':
        air(0,.093,.76,4860,670,.067); thump(0,.24,.92,105);
        bell(.003,.85,.53,1423); bell(.02,1.05,.25,937); break;
      case 'special':
        air(0,.28,.8,140,2700,.58,3.7); cut(.022,.21,.72);
        thump(.124,.85,1.6,49); cut(.13,.32,.91); cut(.255,.41,.57);
        bell(.144,1.36,.34,880); splinters(.14,.84,36,.76);
        air(.166,1.13,.42,689,77,.06,2.2); break;
      case 'charge':
        air(0,.58,.56,90,1470,.82,3.8); air(0,.65,.29,320,3700,.8);
        bell(.44,.23,.37,1318.51); break;
      case 'start':
      case 'wave':
        thump(.003,.78,1,59); air(.006,.64,.27,450,124,.18);
        bell(.017,1.18,.21,293.66);
        if (name==='start') {
          cut(.162,.31,.5); bell(.23,1.28,.24,440);
        } else thump(.164,.52,.72,86);
        break;
      case 'over':
        thump(0,.98,1,56); air(.006,1.81,.37,412,67,.09);
        bell(.017,2.3,.31,220); bell(.32,2.1,.28,146.83); break;
      case 'ui':
        ring(0,.084,.88,925,679); air(0,.049,.65,2700,780,.06); break;
      case 'heal':
        bell(0,.74,.61,659.25); bell(.1,.93,.49,880);
        air(.015,.43,.21,1300,3700,.36); break;
    }
    let max = .0001;
    for (let i=0;i<data.length;i++) max=Math.max(max,Math.abs(data[i]));
    for (let i=0;i<data.length;i++) data[i]*=peak/max*Math.min(1,(data.length-i-1)/240);
    cache.set(name,buffer);
    return buffer;
  }

  // Soft air with a low, slowly beating open fifth. An integer number of
  // periods and a crossfade at each seam keep the tiny loop continuous.
  function bed() {
    if (cache.has('bed')) return cache.get('bed');
    const sr=8000, n=sr*8, b=ctx.createBuffer(1,n,sr), d=b.getChannelData(0);
    let high=0,low=0;
    for (let i=-sr;i<n;i++) {
      high += .265*(rand()-.5-high);
      low += .082*(high-low);
      const t=tau*i/n, edge=i<0 ? (i+sr)/sr : Math.min(1,(n-i)/sr);
      const noise=(high-low)*(.054+.02*Math.cos(3*t)+.014*Math.sin(7*t));
      d[(i+n)%n]+=noise*edge;
      if (i>=0) d[i]+=.0055*Math.sin(587*t)+.004*Math.sin(589*t)+
                        .003*Math.cos(880*t)+.0019*Math.sin(1175*t);
    }
    cache.set('bed',b);
    return b;
  }
  function quiet() { return muted || paused || document.hidden; }
  function sync() {
    if (!ctx || !bus) return;
    const now=ctx.currentTime;
    const silent=quiet();
    bus.gain.setTargetAtTime(silent ? 0 : .8,now,.008);
    if (!silent && playing && !room) {
      const src=ctx.createBufferSource(), amp=ctx.createGain();
      src.buffer=bed(); src.loop=true;
      amp.gain.value=0; amp.gain.setTargetAtTime(1,now,.38);
      src.onended=()=>{ src.disconnect(); amp.disconnect(); };
      src.connect(amp); amp.connect(bus); src.start();
      room={src,amp};
    } else if (room && (silent || !playing)) {
      room.amp.gain.setTargetAtTime(0,now,.042);
      room.src.stop(now+.28); room=null;
    }
    if (silent) {
      for (const v of voices.keys()) v.stop(now+.045);
      last.clear();
    }
  }
  function unlock() {
    const Context=window.AudioContext || window.webkitAudioContext;
    if (!Context) return;
    try {
      if (!ctx || ctx.state==='closed') {
        ctx=new Context();
        bus=ctx.createGain(); bus.gain.value=0;
        const limit=ctx.createDynamicsCompressor();
        limit.threshold.value=-9; limit.knee.value=6; limit.ratio.value=8;
        limit.attack.value=.002; limit.release.value=.13;
        // Leave headroom for several attacks panned to the same side.
        const out=ctx.createGain(); out.gain.value=.77;
        bus.connect(limit); limit.connect(out); out.connect(ctx.destination);
        voices.clear(); last.clear();
        room=null;
        sync();
      }
      if (ctx.state!=='running' && ctx.resume) ctx.resume()?.catch(()=>{});
    } catch (_) { /* Audio may be unavailable in an embedded browser. */ }
  }
  function play(name, intensity=1, pan=0) {
    if (!Object.prototype.hasOwnProperty.call(cues,name)) return;
    const started=name==='start' || name==='wave', ended=name==='over';
    if (started || ended) { playing=started; sync(); }
    if (!ctx || !bus || quiet() || !(intensity>0)) return;
    const now=ctx.currentTime, [, , jitter,interval]=cues[name];
    if (now-(last.get(name) ?? -1)<interval) return;
    last.set(name,now);
    if (voices.size>=19) {
      const oldest = voices.keys().next().value;
      voices.get(oldest).gain.setTargetAtTime(0,now,.004);
      oldest.stop(now+.024); voices.delete(oldest);
    }
    const src=ctx.createBufferSource(), gain=ctx.createGain();
    src.buffer=render(name);
    src.playbackRate.value=1+jitter*(rand()*2-1);
    gain.gain.value=Math.min(1.32,intensity)*(.93+rand()*.07);
    src.connect(gain);
    let spatial;
    if (pan && ctx.createStereoPanner) {
      spatial=ctx.createStereoPanner();
      spatial.pan.value=Math.max(-.72,Math.min(.72,pan));
      gain.connect(spatial); spatial.connect(bus);
    } else gain.connect(bus);
    src.onended=()=>{
      voices.delete(src); src.disconnect(); gain.disconnect(); spatial?.disconnect();
    };
    voices.set(src,gain);
    src.start();
  }
  window.InkAudio={unlock,play,
    setMuted(value){ muted=!!value; sync(); },
    pause(value){ paused=!!value; sync(); }
  };
  document.addEventListener('visibilitychange',sync);
})();
