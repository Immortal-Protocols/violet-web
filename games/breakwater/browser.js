(() => {
  'use strict';
  const $ = id => document.getElementById(id);
  const machine = $('machine'), menu = $('menu'), moves = $('moves');
  const actions = ['left','right','up','down','punch','kick','special'];
  const keys = { ArrowLeft:'left',KeyA:'left',ArrowRight:'right',KeyD:'right',ArrowUp:'up',KeyW:'up',ArrowDown:'down',KeyS:'down',KeyJ:'punch',KeyK:'kick',KeyL:'special' };
  const held = new Map(actions.map(action => [action,new Set()]));
  const buttons = new Map([...document.querySelectorAll('[data-action]')].map(b=>[b.dataset.action,b]));
  const dirIcons = new Map([...document.querySelectorAll('[data-dir]')].map(d=>[d.dataset.dir,d]));
  let audio, bus, noise, beat=0, nextBeat=0, wasPlaying=false;
  let audible = true;
  try {audible=localStorage.getItem('breakwater-sound')!=='off';} catch {}
  function audioState() {
    $('sound').setAttribute('aria-pressed',String(audible));
    $('sound').setAttribute('aria-label',audible?'Mute sound':'Enable sound');
    if(bus) bus.gain.setTargetAtTime(audible?.32:0,audio.currentTime,.025);
  }
  function unlockAudio(){
    if(!audible)return;
    const C=window.AudioContext||window.webkitAudioContext;
    if(!C)return;
    if(!audio) {
      try {
        audio=new C();bus=audio.createGain();bus.gain.value=.32;bus.connect(audio.destination);
        noise=audio.createBuffer(1,Math.ceil(audio.sampleRate*.14),audio.sampleRate);
        const data=noise.getChannelData(0);let seed=173;
        for(let i=0;i<data.length;i++){seed=(Math.imul(seed,1664525)+1013904223)>>>0; data[i]=seed/2147483648-1;}
      } catch {return;}
    }
    if(audio.state==='suspended')audio.resume().catch(()=>{});
  }
  function tone(t,f,end,duration,type,amp){
    if(!bus||!audible||audio.state!=='running')return;
    const o=audio.createOscillator(),v=audio.createGain();
    o.type=type;o.frequency.setValueAtTime(f,t);o.frequency.exponentialRampToValueAtTime(end,t+duration);
    v.gain.setValueAtTime(.0003,t);v.gain.exponentialRampToValueAtTime(amp,t+.005);v.gain.exponentialRampToValueAtTime(.0003,t+duration);
    o.connect(v);v.connect(bus);o.start(t);o.stop(t+duration+.008);
    o.onended=()=>{o.disconnect();v.disconnect();};
  }
  function hiss(t,length,amp,cutoff){
    if(!bus||!audible||audio.state!=='running')return;
    const n=audio.createBufferSource(),v=audio.createGain(),filter=audio.createBiquadFilter();n.buffer=noise;
    filter.type='lowpass';filter.frequency.value=cutoff;v.gain.setValueAtTime(amp,t);v.gain.exponentialRampToValueAtTime(.0003,t+length);
    n.connect(filter);filter.connect(v);v.connect(bus);n.start(t);n.stop(t+length);
    n.onended=()=>{n.disconnect();filter.disconnect();v.disconnect();};
  }
  function cue(name){
    if(!bus||!audible||audio.state!=='running')return;
    const t=audio.currentTime;
    switch(name){
      case 'round': tone(t,330,330,.09,'square',.085);tone(t+.12,495,495,.15,'triangle',.19);break;
      case 'fight': tone(t,250,500,.13,'square',.1);break;
      case 'swing':hiss(t,.055,.13,2400);break;
      case 'jump':tone(t,130,256,.09,'triangle',.14);break;
      case 'hit':hiss(t,.085,.48,4200);tone(t,130,55,.085,'triangle',.62);break;
      case 'heavy':hiss(t,.13,.54,3700);tone(t,172,40,.15,'triangle',.72);break;
      case 'block':hiss(t,.055,.22,3800);tone(t,390,208,.07,'square',.11);break;
      case 'charge':tone(t,160,370,.14,'sawtooth',.09);break;
      case 'bolt':tone(t,615,113,.24,'square',.1);break;
      case 'ko':tone(t,366,92,.42,'sawtooth',.15);tone(t+.20,218,73,.53,'triangle',.28);break;
    }
  }
  const bass=[98,98,0,147,98,0,110,123.47,87.31,87.31,0,130.81,87.31,0,92.5,110];
  function soundtrack(){
    if(!audio||!audible||audio.state!=='running'||game.phase!=='fight'||moves.open)return;
    const t=audio.currentTime;
    if(nextBeat<t-.05) nextBeat=t+.015;
    while(nextBeat<t+.10) {
      if(bass[beat%16])tone(nextBeat,bass[beat%16],bass[beat%16]*.99,.16,'triangle',.15);
      if(beat%4===0)tone(nextBeat,99,47,.11,'sine',.23);
      if(beat%4===2)hiss(nextBeat,.057,.095,1900);
      if(beat%2)hiss(nextBeat,.024,.055,7100);
      nextBeat+=.215;beat++;
    }
  }
  function phase(p,g) {
    machine.dataset.phase=p;
    menu.hidden=p!=='attract';$('paused').hidden=p!=='paused';$('ended').hidden=p!=='matchover';
    $('pause').disabled=!['intro','fight','paused','roundover'].includes(p);
    $('pause').setAttribute('aria-label',p==='paused'?'Resume game':'Pause game');
    if(p==='matchover'){$('result').textContent=g.winner===0?'Vela wins':'Brass wins';$('rematch').focus({preventScroll:true});}
    if(p==='paused'&&!moves.open)$('resume').focus({preventScroll:true});
    if(p==='intro'){beat=0;nextBeat=0;}
    $('status').textContent=({attract:'Ready to play',intro:'Round '+g.round,fight:'Vela vs Brass',roundover:g.winner<0?'Draw':(g.winner===0?'Vela':'Brass')+' takes round '+g.round,matchover:'Match complete',paused:'Paused'})[p]||'';
  }
  const game=new Game($('arena'),{onPhase:phase,onSound:cue});
  window.breakwater=game;
  function signal(action,source,down){
    const sources=held.get(action);if(!sources)return;
    const previous=sources.size;
    if(down)sources.add(source);else sources.delete(source);
    if(!!previous===!!sources.size)return;
    game.input(action,!!sources.size);
    (buttons.get(action)||dirIcons.get(action))?.classList.toggle('held',!!sources.size);
  }
  function clear(){
    for(const [action,sources] of held) {
      sources.clear();
      (buttons.get(action)||dirIcons.get(action))?.classList.remove('held');
    }
    game.releaseAll();
  }
  function start(){clear();unlockAudio();game.start();}
  function pauseToggle(){
    if(moves.open)return;
    clear();
    if(game.phase==='paused'){unlockAudio();game.resume();}
    else game.pause();
  }
  function toggleSound(){
    audible=!audible;if(audible)unlockAudio();audioState();
    try{localStorage.setItem('breakwater-sound',audible?'on':'off');}catch{}
  }
  window.violetSound?.bind(()=>audible,toggleSound);
  $('start').addEventListener('click',start);$('rematch').addEventListener('click',start);
  $('pause').addEventListener('click',pauseToggle);$('resume').addEventListener('click',pauseToggle);$('sound').addEventListener('click',toggleSound);
  $('help').addEventListener('click',()=>{
    clear();wasPlaying=['intro','fight','roundover'].includes(game.phase);
    moves.showModal();if(wasPlaying)game.pause();
  });
  $('closeMoves').addEventListener('click',()=>moves.close());
  moves.addEventListener('click',e=>{if(e.target===moves){const r=moves.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)moves.close();}});
  moves.addEventListener('close',()=>{if(wasPlaying&&game.phase==='paused'&&!document.hidden)game.resume();wasPlaying=false;});
  if(!document.documentElement.requestFullscreen)$('full').hidden=true;
  $('full').addEventListener('click',async()=>{
    try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen();}catch{}
  });
  window.addEventListener('keydown',e=>{
    if(moves.open || e.altKey || e.ctrlKey || e.metaKey)return;
    if(e.code==='KeyM'){if(!e.repeat)toggleSound();return;}
    if(e.code==='KeyP'||e.code==='Escape'){e.preventDefault();if(!e.repeat)pauseToggle();return;}
    if(e.code==='Enter' && game.phase==='attract' && (document.activeElement===document.body||document.activeElement===$('start'))){e.preventDefault();if(!e.repeat)start();return;}
    const action=keys[e.code];if(action&&['intro','fight'].includes(game.phase)){e.preventDefault();if(!e.repeat)signal(action,e.code,true);}
  });
  window.addEventListener('keyup',e=>{if(keys[e.code])signal(keys[e.code],e.code,false);});
  function brushPad(e){
    const r=$('pad').getBoundingClientRect(),x=(e.clientX-r.left)/r.width*2-1,y=(e.clientY-r.top)/r.height*2-1;
    const ax=Math.abs(x),ay=Math.abs(y),live=Math.max(ax,ay)>.17;
    const horiz=live&&ax>ay*.39,vert=live&&ay>ax*.39,id='pad'+e.pointerId;
    // Update horizontal directions before jump to capture a diagonal launch on a single touch.
    signal('left',id,horiz&&x<0);signal('right',id,horiz&&x>0);signal('down',id,vert&&y>0);signal('up',id,vert&&y<0);
  }
  function wireSurface(el,down,move,up) {
    const active=new Set();
    el.addEventListener('pointerdown',e=>{if(e.button!==0||moves.open)return;e.preventDefault();active.add(e.pointerId);el.setPointerCapture(e.pointerId);down(e);});
    el.addEventListener('pointermove',e=>{if(active.has(e.pointerId)){e.preventDefault();move?.(e);}});
    const release=e=>{if(active.delete(e.pointerId))up(e);};
    for(const type of ['pointerup','pointercancel','lostpointercapture'])el.addEventListener(type,release);
    el.addEventListener('contextmenu',e=>e.preventDefault());
  }
  wireSurface($('pad'),brushPad,brushPad,e=>['left','right','down','up'].forEach(a=>signal(a,'pad'+e.pointerId,false)));
  for(const [action,b] of buttons) {
    wireSurface(b,e=>signal(action,'touch'+e.pointerId,true),null,e=>signal(action,'touch'+e.pointerId,false));
    b.addEventListener('click',e=>{if(e.detail===0){game.input(action,true);game.input(action,false);}});
  }
  function interrupt(){clear();if(['intro','fight','roundover'].includes(game.phase))game.pause();nextBeat=0;}
  window.addEventListener('blur',interrupt);
  document.addEventListener('visibilitychange',()=>{if(document.hidden)interrupt();});
  audioState();phase('attract',game);
  function paint(t){game.frame(t);soundtrack();requestAnimationFrame(paint);}
  requestAnimationFrame(paint);
})();
